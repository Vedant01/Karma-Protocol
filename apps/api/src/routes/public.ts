import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getAgentByKaid } from '../db/queries/agents';
import { getLatestScore } from '../db/queries/scores';
import { getActiveFlags } from '../db/queries/flags';
import { getScoreBand } from '@karma-protocol/score-engine';
import { cacheGet, cacheSet, CacheKeys } from '../cache/client';
import { generateBadgeSvg } from '../lib/report';

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function publicRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * GET /public/agents/:kaid
   * Public agent profile — no authentication required.
   * Returns: score, band badge, last eval date, stale warning, flag count.
   * Results are cached for 5 minutes in Redis.
   */
  fastify.get(
    '/public/agents/:kaid',
    async (request: FastifyRequest<{ Params: { kaid: string } }>, reply: FastifyReply) => {
      const { kaid } = request.params;
      const cacheKey = CacheKeys.publicProfile(kaid);

      // Try cache first
      const cached = await cacheGet(cacheKey);
      if (cached) {
        return reply.header('X-Cache', 'HIT').send(cached);
      }

      const agent = await getAgentByKaid(kaid);
      if (!agent || !agent.is_active) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }

      const [score, activeFlags] = await Promise.all([
        getLatestScore(kaid),
        getActiveFlags(kaid),
      ]);

      const band = score ? getScoreBand(score.live_score) : null;

      const response = {
        kaid: agent.kaid,
        name: agent.name,
        deploymentEnv: agent.deployment_env,
        createdAt: agent.created_at,
        lastEvalAt: agent.last_eval_at,
        score: score
          ? {
              liveScore: score.live_score,
              compositeScore: score.composite_score,
              daysSinceEval: score.days_since_eval,
              isStale: score.is_stale,
              penaltyActive: score.penalty_active,
              computedAt: score.computed_at,
              band,
            }
          : null,
        activeFlagCount: activeFlags.length,
        criticalFlagCount: activeFlags.filter((f) => f.severity === 'critical').length,
        profileUrl: `${process.env.API_BASE_URL ?? ''}/public/agents/${kaid}`,
        badgeUrl: `${process.env.API_BASE_URL ?? ''}/public/agents/${kaid}/badge`,
      };

      // Cache for 5 minutes
      await cacheSet(cacheKey, response);

      return reply.header('X-Cache', 'MISS').send(response);
    },
  );

  /**
   * GET /public/agents/:kaid/badge
   * Return a live SVG badge for embedding in README files.
   *
   * Usage:
   *   [![KARMA Score](https://api.karmaprotocol.io/public/agents/KA-XXXX-XXXX/badge)](https://...)
   *
   * Cached for 1 hour. Updates automatically after each new eval.
   */
  fastify.get(
    '/public/agents/:kaid/badge',
    async (request: FastifyRequest<{ Params: { kaid: string } }>, reply: FastifyReply) => {
      const { kaid } = request.params;

      const agent = await getAgentByKaid(kaid);

      // Return a "not found" badge for invalid KAIDs
      if (!agent) {
        const svg = generateBadgeSvg(0, '#6b7280', 'not found', false);
        return reply
          .type('image/svg+xml')
          .header('Cache-Control', 'public, max-age=60')
          .send(svg);
      }

      const score = await getLatestScore(kaid);

      const liveScore = score?.live_score ?? 0;
      const band = getScoreBand(liveScore);
      const isStale = score?.is_stale ?? false;
      const hasScore = score !== null;

      const svg = hasScore
        ? generateBadgeSvg(liveScore, band.color, band.label, isStale)
        : generateBadgeSvg(0, '#6b7280', 'no data', false);

      return reply
        .type('image/svg+xml')
        .header('Cache-Control', 'public, max-age=3600') // 1hr cache
        .header('ETag', `"${kaid}-${liveScore}"`)
        .send(svg);
    },
  );
}
