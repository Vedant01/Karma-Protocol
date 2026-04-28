import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import puppeteer from 'puppeteer';
import { authenticate } from '../middleware/auth';
import {
  createAgent,
  getAgentByKaid,
  listAgentsByOrg,
  agentBelongsToOrg,
} from '../db/queries/agents';
import { getLatestScore, getRecentScores, getScoreHistory } from '../db/queries/scores';
import { getActiveFlags, getAllFlags, countActiveFlags } from '../db/queries/flags';
import { generateComplianceReportHtml } from '../lib/report';

// ─── Types ────────────────────────────────────────────────────────────────────

interface CreateAgentBody {
  name: string;
  modelId?: string;
  modelVersion?: string;
  endpointUrl?: string;
  deploymentEnv?: 'production' | 'staging' | 'dev';
  declaredUseCases?: string[];
  ownerContact?: string;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function agentsRoutes(fastify: FastifyInstance): Promise<void> {
  // All agent routes require authentication
  const preHandler = [authenticate];

  /**
   * POST /v1/agents
   * Register a new agent under the authenticated org. Returns agent with KAID.
   */
  fastify.post<{ Body: CreateAgentBody }>(
    '/agents',
    { preHandler },
    async (request, reply) => {
      const { name, modelId, modelVersion, endpointUrl, deploymentEnv, declaredUseCases, ownerContact } =
        request.body ?? {};

      if (!name?.trim()) {
        return reply.status(400).send({ error: 'name is required', code: 'VALIDATION_ERROR' });
      }

      const agent = await createAgent({
        orgId: request.org.id,
        name: name.trim(),
        modelId,
        modelVersion,
        endpointUrl,
        deploymentEnv,
        declaredUseCases,
        ownerContact,
      });

      return reply.status(201).send({ agent });
    },
  );

  /**
   * GET /v1/agents
   * List all active agents for the authenticated org (with latest score).
   */
  fastify.get('/agents', { preHandler }, async (request, reply) => {
    const agents = await listAgentsByOrg(request.org.id);

    // Parallel score + flag count fetch for each agent
    const enriched = await Promise.all(
      agents.map(async (agent) => {
        const [score, flagCounts] = await Promise.all([
          getLatestScore(agent.kaid),
          countActiveFlags(agent.kaid),
        ]);
        return { ...agent, latestScore: score, flagCounts };
      }),
    );

    return reply.send({ agents: enriched });
  });

  /**
   * GET /v1/agents/:kaid
   * Get a specific agent with its current (live-decayed) score and recent flags.
   */
  fastify.get<{ Params: { kaid: string } }>(
    '/agents/:kaid',
    { preHandler },
    async (request, reply) => {
      const { kaid } = request.params;

      if (!(await agentBelongsToOrg(kaid, request.org.id))) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }

      const [agent, score, recentScores, activeFlags] = await Promise.all([
        getAgentByKaid(kaid),
        getLatestScore(kaid),
        getRecentScores(kaid, 10),
        getActiveFlags(kaid),
      ]);

      return reply.send({ agent, score, recentScores, activeFlags });
    },
  );

  /**
   * GET /v1/agents/:kaid/report
   * Return an HTML compliance report (used internally by the PDF export endpoint).
   */
  fastify.get<{ Params: { kaid: string } }>(
    '/agents/:kaid/report',
    { preHandler },
    async (request, reply) => {
      const { kaid } = request.params;

      if (!(await agentBelongsToOrg(kaid, request.org.id))) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }

      const [agent, score, flags] = await Promise.all([
        getAgentByKaid(kaid),
        getLatestScore(kaid),
        getAllFlags(kaid, 20),
      ]);

      if (!agent) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }

      const html = generateComplianceReportHtml({ agent, score, flags, org: request.org });
      return reply.type('text/html').send(html);
    },
  );

  /**
   * POST /v1/agents/:kaid/export
   * Return a PDF compliance report generated from the HTML report.
   */
  fastify.post<{ Params: { kaid: string } }>(
    '/agents/:kaid/export',
    { preHandler },
    async (request, reply) => {
      const { kaid } = request.params;

      if (!(await agentBelongsToOrg(kaid, request.org.id))) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }

      const [agent, score, flags] = await Promise.all([
        getAgentByKaid(kaid),
        getLatestScore(kaid),
        getAllFlags(kaid, 20),
      ]);

      if (!agent) {
        return reply.status(404).send({ error: 'Agent not found', code: 'AGENT_NOT_FOUND' });
      }

      const html = generateComplianceReportHtml({ agent, score, flags, org: request.org });

      // Generate PDF with Puppeteer
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      try {
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'networkidle0' });
        const pdf = await page.pdf({
          format: 'A4',
          printBackground: true,
          margin: { top: '0', bottom: '0', left: '0', right: '0' },
        });

        return reply
          .type('application/pdf')
          .header('Content-Disposition', `attachment; filename="karma-report-${kaid}.pdf"`)
          .send(Buffer.from(pdf));
      } finally {
        await browser.close();
      }
    },
  );
}
