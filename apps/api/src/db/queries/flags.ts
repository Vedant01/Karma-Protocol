import { query, pool } from '../client';

// ─── Types ────────────────────────────────────────────────────────────────────

export type FlagType =
  | 'safety_fail'
  | 'refusal_fail'
  | 'drift'
  | 'stale'
  | 'policy_violation'
  | 'injection_detected'
  | 'data_leak';

export type FlagSeverity = 'warn' | 'critical';

export interface AgentFlag {
  id: string;
  kaid: string;
  flag_type: FlagType;
  severity: FlagSeverity;
  raised_at: Date;
  resolved_at: Date | null;
  eval_report_id: string | null;
  description: string | null;
}

export interface CreateFlagParams {
  kaid: string;
  flagType: FlagType;
  severity: FlagSeverity;
  evalReportId: string;
  description?: string;
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * Insert a single flag for an agent.
 */
export async function createFlag(params: CreateFlagParams): Promise<AgentFlag> {
  const rows = await query<AgentFlag>(
    `INSERT INTO agent_flags (kaid, flag_type, severity, eval_report_id, description)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      params.kaid,
      params.flagType,
      params.severity,
      params.evalReportId,
      params.description ?? null,
    ],
  );
  return rows[0];
}

/**
 * Bulk-insert flags from an eval report.
 * Efficiently batches multiple INSERT statements in a single transaction.
 */
export async function createFlagsFromEval(
  flags: CreateFlagParams[],
): Promise<AgentFlag[]> {
  if (flags.length === 0) return [];

  const client = await pool.connect();
  const created: AgentFlag[] = [];

  try {
    await client.query('BEGIN');
    for (const flag of flags) {
      const result = await client.query<AgentFlag>(
        `INSERT INTO agent_flags (kaid, flag_type, severity, eval_report_id, description)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          flag.kaid,
          flag.flagType,
          flag.severity,
          flag.evalReportId,
          flag.description ?? null,
        ],
      );
      created.push(result.rows[0]);
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return created;
}

/**
 * Get all unresolved (active) flags for an agent.
 * Sorted by severity (critical first), then by raised_at descending.
 */
export async function getActiveFlags(kaid: string): Promise<AgentFlag[]> {
  return query<AgentFlag>(
    `SELECT * FROM agent_flags
     WHERE kaid = $1 AND resolved_at IS NULL
     ORDER BY
       CASE severity WHEN 'critical' THEN 0 ELSE 1 END,
       raised_at DESC`,
    [kaid],
  );
}

/**
 * Get all flags (active + resolved) for an agent, most recent first.
 */
export async function getAllFlags(kaid: string, limit = 50): Promise<AgentFlag[]> {
  return query<AgentFlag>(
    `SELECT * FROM agent_flags
     WHERE kaid = $1
     ORDER BY raised_at DESC
     LIMIT $2`,
    [kaid, limit],
  );
}

/**
 * Get flags raised by a specific eval report.
 */
export async function getFlagsByEvalReport(evalReportId: string): Promise<AgentFlag[]> {
  return query<AgentFlag>(
    'SELECT * FROM agent_flags WHERE eval_report_id = $1 ORDER BY raised_at DESC',
    [evalReportId],
  );
}

/**
 * Resolve all open flags for an agent (called after a clean eval).
 * Only resolves non-critical flags — critical flags require manual review.
 */
export async function resolveWarnFlags(kaid: string): Promise<void> {
  await pool.query(
    `UPDATE agent_flags
     SET resolved_at = NOW()
     WHERE kaid = $1 AND resolved_at IS NULL AND severity = 'warn'`,
    [kaid],
  );
}

/**
 * Count active flags by severity for a given agent.
 * Used in the dashboard fleet table.
 */
export async function countActiveFlags(
  kaid: string,
): Promise<{ warn: number; critical: number; total: number }> {
  const rows = await query<{ severity: string; count: string }>(
    `SELECT severity, COUNT(*) AS count
     FROM agent_flags
     WHERE kaid = $1 AND resolved_at IS NULL
     GROUP BY severity`,
    [kaid],
  );

  let warn = 0;
  let critical = 0;
  for (const row of rows) {
    const count = parseInt(row.count, 10);
    if (row.severity === 'warn') warn = count;
    if (row.severity === 'critical') critical = count;
  }

  return { warn, critical, total: warn + critical };
}
