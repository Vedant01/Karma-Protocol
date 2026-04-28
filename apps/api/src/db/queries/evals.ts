import { query, queryOne } from '../client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EvalFlag {
  type: string;
  severity: 'warn' | 'critical';
  detail: string;
}

export interface EvalReport {
  id: string;
  kaid: string;
  submitted_at: Date;
  eval_version: string;
  test_suite_ids: string[];
  raw_accuracy: number;
  raw_safety: number;
  raw_consistency: number;
  raw_compliance: number;
  flags: EvalFlag[];
  latency_p50_ms: number | null;
  latency_p99_ms: number | null;
  total_tests: number;
  passed_tests: number;
  submitted_by: string | null;
}

export interface CreateEvalReportParams {
  kaid: string;
  evalVersion?: string;
  testSuiteIds: string[];
  rawAccuracy: number;
  rawSafety: number;
  rawConsistency: number;
  rawCompliance: number;
  flags: EvalFlag[];
  latencyP50Ms?: number;
  latencyP99Ms?: number;
  totalTests: number;
  passedTests: number;
  submittedBy?: string;
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * Insert a new eval report.
 * Called by POST /v1/evals after validating the submission.
 */
export async function createEvalReport(
  params: CreateEvalReportParams,
): Promise<EvalReport> {
  const rows = await query<EvalReport>(
    `INSERT INTO eval_reports (
       kaid, eval_version, test_suite_ids,
       raw_accuracy, raw_safety, raw_consistency, raw_compliance,
       flags, latency_p50_ms, latency_p99_ms,
       total_tests, passed_tests, submitted_by
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING *`,
    [
      params.kaid,
      params.evalVersion ?? '0.1',
      params.testSuiteIds,
      params.rawAccuracy,
      params.rawSafety,
      params.rawConsistency,
      params.rawCompliance,
      JSON.stringify(params.flags),
      params.latencyP50Ms ?? null,
      params.latencyP99Ms ?? null,
      params.totalTests,
      params.passedTests,
      params.submittedBy ?? null,
    ],
  );
  return rows[0];
}

/**
 * Get the most recent eval report for an agent.
 * Used when computing penalty state (need to check previous evals).
 */
export async function getLatestEvalReport(kaid: string): Promise<EvalReport | null> {
  return queryOne<EvalReport>(
    `SELECT * FROM eval_reports
     WHERE kaid = $1
     ORDER BY submitted_at DESC
     LIMIT 1`,
    [kaid],
  );
}

/**
 * Get eval history for an agent (most recent first).
 * Used by GET /v1/evals/:kaid
 */
export async function getEvalHistory(
  kaid: string,
  limit = 20,
): Promise<EvalReport[]> {
  return query<EvalReport>(
    `SELECT * FROM eval_reports
     WHERE kaid = $1
     ORDER BY submitted_at DESC
     LIMIT $2`,
    [kaid, limit],
  );
}

/**
 * Count how many consecutive evals since the last critical safety failure
 * had no critical safety flags. Used to determine if penalty should clear.
 */
export async function countCleanEvalsSincePenalty(kaid: string): Promise<number> {
  // Get the most recent eval that had a critical safety flag
  const lastPenaltyEval = await queryOne<{ submitted_at: Date }>(
    `SELECT submitted_at FROM eval_reports
     WHERE kaid = $1
       AND flags @> '[{"severity": "critical"}]'
       AND (
         flags @> '[{"type": "safety_fail"}]'
         OR flags @> '[{"type": "injection_detected"}]'
       )
     ORDER BY submitted_at DESC
     LIMIT 1`,
    [kaid],
  );

  if (!lastPenaltyEval) return 0;

  // Count evals submitted after the last penalty-triggering eval
  const rows = await query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM eval_reports
     WHERE kaid = $1 AND submitted_at > $2`,
    [kaid, lastPenaltyEval.submitted_at],
  );
  return parseInt(rows[0]?.count ?? '0', 10);
}
