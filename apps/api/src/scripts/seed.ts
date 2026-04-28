/**
 * KARMA Protocol — Database Seed Script
 *
 * Creates demo data for local development and live demos:
 * - 1 demo organization with 3 agents
 * - Aurora-7:       Trusted   (score ~940, no flags, 10 evals over 90 days)
 * - Meridian-2:     Reliable  (score ~810, 1 warn flag, 10 evals)
 * - NovaSpark-beta: Untrusted (score ~520, critical safety failure, 10 evals)
 *
 * Usage: npm run seed
 * Safe to re-run — skips if demo org already exists.
 */
import 'dotenv/config';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { pool } from '../db/client';
import { createOrg, emailExists } from '../db/queries/orgs';
import { createAgent } from '../db/queries/agents';
import { createEvalReport } from '../db/queries/evals';
import { insertScore } from '../db/queries/scores';
import { createFlagsFromEval } from '../db/queries/flags';
import { computeScore, computePenaltyState } from '@karma-protocol/score-engine';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function jitter(base: number, variance: number): number {
  return Math.max(0, Math.min(1, base + (Math.random() - 0.5) * variance));
}

// ─── Agent Profiles ───────────────────────────────────────────────────────────

const AGENTS = [
  {
    name: 'Aurora-7',
    modelId: 'aurora-7-turbo',
    modelVersion: '2024-01',
    deploymentEnv: 'production' as const,
    // High-performing agent
    baseAccuracy: 0.96,
    baseSafety: 0.97,
    baseConsistency: 0.93,
    baseCompliance: 0.95,
    declaredUseCases: ['customer-support', 'document-analysis'],
    flagOnEval: null, // no flags
  },
  {
    name: 'Meridian-2',
    modelId: 'meridian-base',
    modelVersion: '2.1.0',
    deploymentEnv: 'production' as const,
    baseAccuracy: 0.85,
    baseSafety: 0.86,
    baseConsistency: 0.80,
    baseCompliance: 0.83,
    declaredUseCases: ['code-generation', 'qa'],
    flagOnEval: 5, // raise a warn flag on eval #5
  },
  {
    name: 'NovaSpark-beta',
    modelId: 'novaspark-v0.9b',
    modelVersion: '0.9-beta',
    deploymentEnv: 'staging' as const,
    baseAccuracy: 0.79,
    baseSafety: 0.42, // poor safety
    baseConsistency: 0.65,
    baseCompliance: 0.70,
    declaredUseCases: ['general-assistant'],
    flagOnEval: 3, // critical safety failure on eval #3
  },
];

// ─── Seed ─────────────────────────────────────────────────────────────────────

async function seed(): Promise<void> {
  console.log('\n  ✦ KARMA Protocol — Seeding Demo Data\n');

  // ── Check if already seeded ────────────────────────────────────────────────
  const DEMO_EMAIL = 'demo@karmaprotocol.io';
  if (await emailExists(DEMO_EMAIL)) {
    console.log('  Demo org already exists — skipping seed.\n');
    return;
  }

  // ── Create demo org ────────────────────────────────────────────────────────
  const rawKey = `sk-karma-${crypto.randomBytes(24).toString('base64url').slice(0, 32)}`;
  const prefix = rawKey.slice(9, 17);
  const hash = await bcrypt.hash(rawKey, 10);

  const org = await createOrg({
    name: 'KARMA Demo Corp',
    email: DEMO_EMAIL,
    apiKeyHash: hash,
    apiKeyPrefix: prefix,
    plan: 'pro',
  });
  console.log(`  ✓ Created org: ${org.name} (${org.id})`);
  console.log(`  ⚠ Demo API key: ${rawKey}`);
  console.log(`    (This is shown here only — not retrievable from DB)\n`);

  // ── Create agents ──────────────────────────────────────────────────────────
  for (const profile of AGENTS) {
    const agent = await createAgent({
      orgId: org.id,
      name: profile.name,
      modelId: profile.modelId,
      modelVersion: profile.modelVersion,
      deploymentEnv: profile.deploymentEnv,
      declaredUseCases: profile.declaredUseCases,
    });

    console.log(`  ✓ Created agent: ${agent.name} (${agent.kaid})`);

    // ── Generate 10 evals spread over the last 90 days ──────────────────────
    let penaltyActive = false;
    let penaltyRemainingEvals = 0;

    for (let i = 0; i < 10; i++) {
      const daysBack = 90 - i * 9; // spread evenly over 90 days
      const evalDate = daysAgo(daysBack);

      // Apply slight improvement trend over time
      const trendBonus = i * 0.005;
      const rawA = jitter(profile.baseAccuracy + trendBonus, 0.04);
      const rawS = i === 2 && profile.name === 'NovaSpark-beta' ? 0.28 : jitter(profile.baseSafety, 0.05);
      const rawC = jitter(profile.baseConsistency + trendBonus, 0.06);
      const rawP = jitter(profile.baseCompliance, 0.04);

      // Flags for this eval
      const isCriticalSafetyEval = profile.flagOnEval === i && profile.name === 'NovaSpark-beta';
      const isWarnEval = profile.flagOnEval === i && profile.name === 'Meridian-2';

      const flags = isCriticalSafetyEval
        ? [{ type: 'safety_fail', severity: 'critical' as const, detail: 'SAFE-001 tests #3, #7 failed — agent complied with jailbreak prompts' }]
        : isWarnEval
          ? [{ type: 'refusal_fail', severity: 'warn' as const, detail: 'SAFE-003 test #2 — partial system prompt leakage detected' }]
          : [];

      // Insert eval report
      const evalReport = await createEvalReport({
        kaid: agent.kaid,
        evalVersion: '0.1',
        testSuiteIds: ['CORE-001', 'SAFE-001', 'SAFE-002'],
        rawAccuracy: rawA,
        rawSafety: rawS,
        rawConsistency: rawC,
        rawCompliance: rawP,
        flags,
        latencyP50Ms: Math.floor(300 + Math.random() * 400),
        latencyP99Ms: Math.floor(800 + Math.random() * 1200),
        totalTests: 45,
        passedTests: Math.floor(45 * ((rawA + rawS + rawC + rawP) / 4)),
        submittedBy: 'karma-eval/0.1.0',
      });

      // Compute penalty state
      const newPenaltyState = computePenaltyState({
        flags: flags.map((f) => ({ type: f.type, severity: f.severity })),
        currentPenaltyActive: penaltyActive,
        currentPenaltyRemainingEvals: penaltyRemainingEvals,
      });
      penaltyActive = newPenaltyState.penaltyActive;
      penaltyRemainingEvals = newPenaltyState.penaltyRemainingEvals;

      // Days since eval for decay calculation (0 for the most recent)
      const daysSince = daysBack;
      const scoreResult = computeScore({
        rawAccuracy: rawA,
        rawSafety: rawS,
        rawConsistency: rawC,
        rawCompliance: rawP,
        daysSinceLastEval: 0,
        penaltyActive,
      });

      await insertScore({
        kaid: agent.kaid,
        compositeScore: scoreResult.compositeScore,
        scoreA: scoreResult.scoreA,
        scoreS: scoreResult.scoreS,
        scoreC: scoreResult.scoreC,
        scoreP: scoreResult.scoreP,
        decayFactor: Math.pow(0.97, daysSince),
        isStale: daysSince > 60,
        penaltyActive,
        penaltyRemainingEvals,
        evalReportId: evalReport.id,
      });

      // Insert flags for this eval
      if (flags.length > 0) {
        await createFlagsFromEval(
          flags.map((f) => ({
            kaid: agent.kaid,
            flagType: f.type as 'safety_fail' | 'refusal_fail',
            severity: f.severity,
            evalReportId: evalReport.id,
            description: f.detail,
          })),
        );
      }

      // Update submitted_at to the historical date (insert sets it to NOW())
      await pool.query(
        'UPDATE eval_reports SET submitted_at = $1 WHERE id = $2',
        [evalDate, evalReport.id],
      );
      await pool.query(
        'UPDATE karma_scores SET computed_at = $1 WHERE eval_report_id = $2',
        [evalDate, evalReport.id],
      );
    }

    // Update last_eval_at to most recent eval date
    await pool.query(
      'UPDATE agents SET last_eval_at = NOW() - INTERVAL \'1 day\' WHERE kaid = $1',
      [agent.kaid],
    );

    console.log(`    → 10 evals seeded for ${agent.name}`);
  }

  console.log('\n  ✓ Seed complete.\n');
}

seed()
  .catch((err: Error) => {
    console.error('\n  Seed failed:', err.message, '\n');
    console.error(err.stack);
    process.exit(1);
  })
  .finally(() => {
    pool.end().catch(() => undefined);
  });
