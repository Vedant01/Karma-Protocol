import { query, queryOne } from '../client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Org {
  id: string;
  name: string;
  email: string;
  api_key_hash: string;
  api_key_prefix: string;
  plan: 'free' | 'pro' | 'enterprise';
  created_at: Date;
}

export interface CreateOrgParams {
  name: string;
  email: string;
  apiKeyHash: string;
  apiKeyPrefix: string;
  plan?: 'free' | 'pro' | 'enterprise';
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * Register a new organization.
 * apiKeyHash = bcrypt(plaintext_key)
 * apiKeyPrefix = first 8 chars of plaintext key (for fast lookup during auth)
 */
export async function createOrg(params: CreateOrgParams): Promise<Org> {
  const rows = await query<Org>(
    `INSERT INTO organizations (name, email, api_key_hash, api_key_prefix, plan)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [params.name, params.email, params.apiKeyHash, params.apiKeyPrefix, params.plan ?? 'free'],
  );
  return rows[0];
}

/**
 * Find an org by its email address.
 */
export async function getOrgByEmail(email: string): Promise<Org | null> {
  return queryOne<Org>(
    'SELECT * FROM organizations WHERE email = $1',
    [email],
  );
}

/**
 * Find an org by its ID.
 */
export async function getOrgById(id: string): Promise<Org | null> {
  return queryOne<Org>(
    'SELECT * FROM organizations WHERE id = $1',
    [id],
  );
}

/**
 * Find orgs by API key prefix.
 * Used in auth middleware: take prefix from submitted key → look up candidate orgs
 * → bcrypt.compare against each candidate's hash.
 *
 * In practice there will be exactly 1 match (prefix is derived from a unique key).
 */
export async function getOrgsByKeyPrefix(prefix: string): Promise<Org[]> {
  return query<Org>(
    'SELECT * FROM organizations WHERE api_key_prefix = $1',
    [prefix],
  );
}

/**
 * Check whether an email is already registered.
 */
export async function emailExists(email: string): Promise<boolean> {
  const rows = await query<{ exists: boolean }>(
    'SELECT EXISTS(SELECT 1 FROM organizations WHERE email = $1) AS exists',
    [email],
  );
  return rows[0]?.exists ?? false;
}
