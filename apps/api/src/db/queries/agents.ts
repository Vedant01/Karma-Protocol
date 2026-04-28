import { randomBytes } from 'crypto';
import { query, queryOne, pool } from '../client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Agent {
  id: string;
  kaid: string;
  org_id: string;
  name: string;
  model_id: string | null;
  model_version: string | null;
  endpoint_url: string | null;
  deployment_env: 'production' | 'staging' | 'dev';
  declared_use_cases: string[] | null;
  owner_contact: string | null;
  is_active: boolean;
  created_at: Date;
  last_eval_at: Date | null;
}

export interface CreateAgentParams {
  orgId: string;
  name: string;
  modelId?: string;
  modelVersion?: string;
  endpointUrl?: string;
  deploymentEnv?: 'production' | 'staging' | 'dev';
  declaredUseCases?: string[];
  ownerContact?: string;
}

// ─── KAID Generation ──────────────────────────────────────────────────────────

const KAID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function randomSegment(length: number): string {
  const bytes = randomBytes(length);
  return Array.from(bytes, (b) => KAID_CHARS[b % KAID_CHARS.length]).join('');
}

/**
 * Generate a unique KAID in the format KA-XXXX-XXXX.
 * Retries up to 10 times on collision (astronomically unlikely but safe).
 */
export async function generateKaid(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const kaid = `KA-${randomSegment(4)}-${randomSegment(4)}`;
    const exists = await queryOne<{ exists: boolean }>(
      'SELECT EXISTS(SELECT 1 FROM agents WHERE kaid = $1) AS exists',
      [kaid],
    );
    if (!exists?.exists) return kaid;
  }
  throw new Error('Failed to generate unique KAID after 10 attempts');
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * Register a new agent and return it with its generated KAID.
 */
export async function createAgent(params: CreateAgentParams): Promise<Agent> {
  const kaid = await generateKaid();
  const rows = await query<Agent>(
    `INSERT INTO agents (
       kaid, org_id, name, model_id, model_version,
       endpoint_url, deployment_env, declared_use_cases, owner_contact
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      kaid,
      params.orgId,
      params.name,
      params.modelId ?? null,
      params.modelVersion ?? null,
      params.endpointUrl ?? null,
      params.deploymentEnv ?? 'production',
      params.declaredUseCases ?? null,
      params.ownerContact ?? null,
    ],
  );
  return rows[0];
}

/**
 * Find an agent by KAID.
 */
export async function getAgentByKaid(kaid: string): Promise<Agent | null> {
  return queryOne<Agent>(
    'SELECT * FROM agents WHERE kaid = $1',
    [kaid],
  );
}

/**
 * List all active agents for an organization.
 */
export async function listAgentsByOrg(orgId: string): Promise<Agent[]> {
  return query<Agent>(
    `SELECT * FROM agents
     WHERE org_id = $1 AND is_active = true
     ORDER BY created_at DESC`,
    [orgId],
  );
}

/**
 * Update the last_eval_at timestamp on an agent after an eval is submitted.
 */
export async function updateAgentLastEvalAt(kaid: string): Promise<void> {
  await pool.query(
    'UPDATE agents SET last_eval_at = NOW() WHERE kaid = $1',
    [kaid],
  );
}

/**
 * Verify that a KAID belongs to the given org (ownership check).
 */
export async function agentBelongsToOrg(kaid: string, orgId: string): Promise<boolean> {
  const rows = await query<{ exists: boolean }>(
    'SELECT EXISTS(SELECT 1 FROM agents WHERE kaid = $1 AND org_id = $2) AS exists',
    [kaid, orgId],
  );
  return rows[0]?.exists ?? false;
}

/**
 * Soft-delete (deactivate) an agent.
 */
export async function deactivateAgent(kaid: string): Promise<void> {
  await pool.query(
    'UPDATE agents SET is_active = false WHERE kaid = $1',
    [kaid],
  );
}
