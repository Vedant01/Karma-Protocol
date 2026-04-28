import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { authenticate } from '../middleware/auth';
import { agentBelongsToOrg } from '../db/queries/agents';
import { getLatestScore, getScoreHistory } from '../db/queries/scores';

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function scoresRoutes(fastify: FastifyInstance): Promise<void> {
  const preHandler = [authenticate];

  /**
   * GET /v1/scores/:kaid
   * Get the current (live-decayed) score + 90-day score history for an agent.
   *
   * The current score has real-time decay applied (not the stored raw composite).
   * The history returns raw stored scores for the chart (decay is applied at display time).
   */
  fastify.get<{ Params: { kaid: string }; Querystring: { days?: string } }>(
    '/scores/:kaid',
    { preHandler },
    async (request, reply) => {
      const { kaid } = request.params;
      const rawDays = parseInt(request.query.days ?? '90', 10);
      if (isNaN(rawDays) || rawDays < 1) {
        return reply.status(400).send({ error: 'days must be a positive integer', code: 'VALIDATION_ERROR' });
      }
      const days = Math.min(rawDays, 365);

      if (!(await agentBelongsToOrg(kaid, request.org.id))) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }

      // current score has real-time decay baked in (computed on read)
      const [currentScore, history] = await Promise.all([
        getLatestScore(kaid),
        getScoreHistory(kaid, days),
      ]);

      if (!currentScore) {
        return reply.send({
          kaid,
          currentScore: null,
          history: [],
          message: 'No evaluations submitted yet',
        });
      }

      return reply.send({
        kaid,
        currentScore,
        history,
        historyDays: days,
      });
    },
  );
}
