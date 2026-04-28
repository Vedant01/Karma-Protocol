import { query, queryOne } from '../client';
import {
  applyDecay,
  applyPenalty,
  getScoreBand,
  STALE_THRESHOLD_DAYS,
  type ScoreBand,
} from '@karma-protocol/score-engine';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface KarmaScore {
  id: string;
  kaid: string;
  composite_score: number;
  score_a: number;
  score_s: number;
  score_c: number;
  score_p: number;
  decay_factor: number;
  is_stale: boolean;
  penalty_active: boolean;
  penalty_remaining_evals: number;
  computed_at: Date;
  eval_report_id: string;
}

/** KarmaScore with real-time decay applied (computed on read, not stored) */
export interface LiveScore extends KarmaScore {
  /** Days since the most recent eval */
  days_since_eval: number;
  /** Final score after real-time decay + penalty (what users see) */
  live_score: number;
  /** Score band based on live_score */
  band: ScoreBand;
}

export interface InsertScoreParams {
  kaid: string;
  compositeScore: number;
  scoreA: number;
  scoreS: number;
  scoreC: number;
  scoreP: number;
  decayFactor: number;
  isStale: boolean;
  penaltyActive: boolean;
  penaltyRemainingEvals: number;
  evalReportId: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function daysSince(date: Date): number {
  return Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
}

function applyLiveDecay(score: KarmaScore): LiveScore {
  const days = daysSince(score.computed_at);
  const decayedScore = applyDecay(score.composite_score, days);
  const liveScore = applyPenalty(decayedScore, score.penalty_active);
  const isStale = days > STALE_THRESHOLD_DAYS;
  return {
    ...score,
    is_stale: isStale,
    days_since_eval: days,
    live_score: liveScore,
    band: getScoreBand(liveScore),
  };
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/**
 * Insert a new Karma Score row (append-only — never UPDATE).
 * Called immediately after every eval submission.
 */
export async function insertScore(params: InsertScoreParams): Promise<KarmaScore> {
  const rows = await query<KarmaScore>(
    `INSERT INTO karma_scores (
       kaid, composite_score, score_a, score_s, score_c, score_p,
       decay_factor, is_stale, penalty_active, penalty_remaining_evals,
       eval_report_id
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      params.kaid,
      params.compositeScore,
      params.scoreA,
      params.scoreS,
      params.scoreC,
      params.scoreP,
      params.decayFactor,
      params.isStale,
      params.penaltyActive,
      params.penaltyRemainingEvals,
      params.evalReportId,
    ],
  );
  return rows[0];
}

/**
 * Get the most recently computed score for an agent.
 * Applies real-time decay on read (stored score is the raw composite).
 */
export async function getLatestScore(kaid: string): Promise<LiveScore | null> {
  const score = await queryOne<KarmaScore>(
    `SELECT * FROM karma_scores
     WHERE kaid = $1
     ORDER BY computed_at DESC
     LIMIT 1`,
    [kaid],
  );
  if (!score) return null;
  return applyLiveDecay(score);
}

/**
 * Get score history for the past N days (up to 90).
 * Used for the score history chart on the agent detail page.
 * Returns raw stored scores (not decayed) in chronological order.
 */
export async function getScoreHistory(
  kaid: string,
  days = 90,
): Promise<KarmaScore[]> {
  return query<KarmaScore>(
    `SELECT * FROM karma_scores
     WHERE kaid = $1
       AND computed_at >= NOW() - ($2 || ' days')::INTERVAL
     ORDER BY computed_at ASC`,
    [kaid, days],
  );
}

/**
 * Get the penalty state from the most recent score row.
 * Used when computing the next penalty state after a new eval.
 */
export async function getCurrentPenaltyState(
  kaid: string,
): Promise<{ penaltyActive: boolean; penaltyRemainingEvals: number }> {
  const score = await queryOne<Pick<KarmaScore, 'penalty_active' | 'penalty_remaining_evals'>>(
    `SELECT penalty_active, penalty_remaining_evals
     FROM karma_scores
     WHERE kaid = $1
     ORDER BY computed_at DESC
     LIMIT 1`,
    [kaid],
  );
  return {
    penaltyActive: score?.penalty_active ?? false,
    penaltyRemainingEvals: score?.penalty_remaining_evals ?? 0,
  };
}

/**
 * Get last N scores for sparkline / trend display.
 */
export async function getRecentScores(kaid: string, limit = 10): Promise<LiveScore[]> {
  const rows = await query<KarmaScore>(
    `SELECT * FROM karma_scores
     WHERE kaid = $1
     ORDER BY computed_at DESC
     LIMIT $2`,
    [kaid, limit],
  );
  return rows.map(applyLiveDecay).reverse(); // chronological for charting
}
