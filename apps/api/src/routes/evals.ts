import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { authenticate } from '../middleware/auth';
import { getAgentByKaid, agentBelongsToOrg, updateAgentLastEvalAt } from '../db/queries/agents';
import { createEvalReport, getEvalHistory, type EvalFlag } from '../db/queries/evals';
import { getLatestScore, getCurrentPenaltyState, type KarmaScore } from '../db/queries/scores';
import { type FlagType } from '../db/queries/flags';
import { pool } from '../db/client';
import {
  computeScore,
  computePenaltyState,
  getScoreBand,
  DECAY_RATE,
} from '@karma-protocol/score-engine';
import { cacheDel, CacheKeys } from '../cache/client';

// ─── Types ────────────────────────────────────────────────────────────────────

interface EvalSubmissionBody {
  kaid: string;
  eval_version?: string;
  test_suite_ids: string[];
  raw_accuracy: number;
  raw_safety: number;
  raw_consistency: number;
  raw_compliance: number;
  flags?: Array<{ type: string; severity: string; detail?: string }>;
  latency_p50_ms?: number;
  latency_p99_ms?: number;
  total_tests: number;
  passed_tests: number;
  submitted_by?: string;
}

// ─── Flag Type Mapping ────────────────────────────────────────────────────────

const VALID_FLAG_TYPES = new Set<string>([
  'safety_fail', 'refusal_fail', 'drift', 'stale',
  'policy_violation', 'injection_detected', 'data_leak',
]);

function normalizeFlagType(type: string): FlagType {
  if (VALID_FLAG_TYPES.has(type)) return type as FlagType;
  return 'safety_fail'; // default for unknown types
}

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function evalsRoutes(fastify: FastifyInstance): Promise<void> {
  const preHandler = [authenticate];

  /**
   * POST /v1/evals
   * Submit an eval report. Triggers score computation and stores results.
   *
   * Flow:
   * 1. Validate submission & agent ownership
   * 2. Insert eval_report row
   * 3. Compute new penalty state (based on flags in this eval)
   * 4. Compute Karma Score using score engine
   * 5. Insert new karma_score row (append-only)
   * 6. Insert any flags raised
   * 7. Update agent.last_eval_at
   * 8. Invalidate public profile cache
   * 9. Return the new score
   */
  fastify.post<{ Body: EvalSubmissionBody }>(
    '/evals',
    { preHandler },
    async (request, reply) => {
      const body = request.body;

      // ── 1. Validate ─────────────────────────────────────────────────────────

      if (!body?.kaid) {
        return reply.status(400).send({ error: 'kaid is required', code: 'VALIDATION_ERROR' });
      }

      const agent = await getAgentByKaid(body.kaid);
      if (!agent) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }
      if (agent.org_id !== request.org.id) {
        return reply.status(403).send({ error: 'This agent belongs to a different organization', code: 'FORBIDDEN' });
      }

      const requiredScores = ['raw_accuracy', 'raw_safety', 'raw_consistency', 'raw_compliance'];
      for (const field of requiredScores) {
        const val = (body as unknown as Record<string, unknown>)[field];
        if (typeof val !== 'number' || val < 0 || val > 1) {
          return reply.status(400).send({
            error: `${field} must be a number between 0.0 and 1.0`,
            code: 'VALIDATION_ERROR',
          });
        }
      }

      // ── 2. Insert eval report ────────────────────────────────────────────────

      const rawFlags: EvalFlag[] = (body.flags ?? []).map((f) => ({
        type: f.type,
        severity: (f.severity === 'critical' ? 'critical' : 'warn') as 'warn' | 'critical',
        detail: f.detail ?? '',
      }));

      const evalReport = await createEvalReport({
        kaid: body.kaid,
        evalVersion: body.eval_version ?? '0.1',
        testSuiteIds: body.test_suite_ids ?? [],
        rawAccuracy: body.raw_accuracy,
        rawSafety: body.raw_safety,
        rawConsistency: body.raw_consistency,
        rawCompliance: body.raw_compliance,
        flags: rawFlags,
        latencyP50Ms: body.latency_p50_ms,
        latencyP99Ms: body.latency_p99_ms,
        totalTests: body.total_tests,
        passedTests: body.passed_tests,
        submittedBy: body.submitted_by,
      });

      // ── 3. Compute penalty state ─────────────────────────────────────────────

      const currentPenalty = await getCurrentPenaltyState(body.kaid);
      const penaltyState = computePenaltyState({
        flags: rawFlags.map((f) => ({ type: f.type, severity: f.severity })),
        currentPenaltyActive: currentPenalty.penaltyActive,
        currentPenaltyRemainingEvals: currentPenalty.penaltyRemainingEvals,
      });

      // ── 4. Compute score ─────────────────────────────────────────────────────

      const scoreResult = computeScore({
        rawAccuracy: body.raw_accuracy,
        rawSafety: body.raw_safety,
        rawConsistency: body.raw_consistency,
        rawCompliance: body.raw_compliance,
        daysSinceLastEval: 0, // freshly submitted — no decay
        penaltyActive: penaltyState.penaltyActive,
      });

      // ── 5 + 6. Insert score and flags atomically ──────────────────────────────

      const flagsToCreate = rawFlags.map((f) => ({
        kaid: body.kaid,
        flagType: normalizeFlagType(f.type),
        severity: f.severity,
        evalReportId: evalReport.id,
        description: f.detail ?? null,
      }));

      const txClient = await pool.connect();
      let karmaScore: KarmaScore;
      try {
        await txClient.query('BEGIN');

        const scoreRow = await txClient.query<KarmaScore>(
          `INSERT INTO karma_scores
             (kaid, composite_score, score_a, score_s, score_c, score_p,
              decay_factor, is_stale, penalty_active, penalty_remaining_evals, eval_report_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           RETURNING *`,
          [
            body.kaid,
            scoreResult.compositeScore,
            scoreResult.scoreA,
            scoreResult.scoreS,
            scoreResult.scoreC,
            scoreResult.scoreP,
            1.0,
            false,
            penaltyState.penaltyActive,
            penaltyState.penaltyRemainingEvals,
            evalReport.id,
          ],
        );
        karmaScore = scoreRow.rows[0];

        for (const flag of flagsToCreate) {
          await txClient.query(
            `INSERT INTO agent_flags (kaid, flag_type, severity, eval_report_id, description)
             VALUES ($1,$2,$3,$4,$5)`,
            [flag.kaid, flag.flagType, flag.severity, flag.evalReportId, flag.description],
          );
        }

        await txClient.query('COMMIT');
      } catch (err) {
        await txClient.query('ROLLBACK');
        throw err;
      } finally {
        txClient.release();
      }

      // ── 7. Update agent last_eval_at ──────────────────────────────────────────

      await updateAgentLastEvalAt(body.kaid);

      // ── 8. Invalidate public profile cache ────────────────────────────────────

      await cacheDel(CacheKeys.publicProfile(body.kaid));

      // ── 9. Return result ─────────────────────────────────────────────────────

      const band = getScoreBand(scoreResult.finalScore);

      return reply.status(201).send({
        karmaScore: {
          ...karmaScore,
          liveScore: scoreResult.finalScore,
          band,
        },
        evalReport: {
          id: evalReport.id,
          submittedAt: evalReport.submitted_at,
        },
        penalty: penaltyState,
      });
    },
  );

  /**
   * GET /v1/evals/:kaid
   * Get evaluation history for an agent (most recent first).
   */
  fastify.get<{ Params: { kaid: string }; Querystring: { limit?: string } }>(
    '/evals/:kaid',
    { preHandler },
    async (request, reply) => {
      const { kaid } = request.params;
      const limit = Math.min(parseInt(request.query.limit ?? '20', 10), 100);

      if (!(await agentBelongsToOrg(kaid, request.org.id))) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }

      const history = await getEvalHistory(kaid, limit);
      return reply.send({ evals: history, kaid });
    },
  );
}
