import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { orgsRoutes } from './routes/orgs';
import { agentsRoutes } from './routes/agents';
import { evalsRoutes } from './routes/evals';
import { scoresRoutes } from './routes/scores';
import { publicRoutes } from './routes/public';

// ─── Bootstrap ───────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  // ─── App ───────────────────────────────────────────────────────────────────

  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
      ...(process.env.NODE_ENV === 'development' && {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'HH:MM:ss' },
        },
      }),
    },
  });

  // ─── CORS ───────────────────────────────────────────────────────────────────

  const corsOrigins = process.env.CORS_ORIGINS ?? '*';
  await app.register(cors, {
    origin:
      corsOrigins === '*'
        ? true
        : corsOrigins.split(',').map((s) => s.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-karma-key'],
  });

  // ─── Error Handler ──────────────────────────────────────────────────────────

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);

    if (error.validation) {
      return reply.status(400).send({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: error.validation,
      });
    }

    const status = error.statusCode ?? 500;
    return reply.status(status).send({
      error: error.message ?? 'Internal server error',
      code: (error as NodeJS.ErrnoException).code ?? 'INTERNAL_ERROR',
    });
  });

  // ─── Health Check ───────────────────────────────────────────────────────────

  app.get('/health', async () => ({
    status: 'ok',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
  }));

  // ─── Routes ─────────────────────────────────────────────────────────────────

  await app.register(orgsRoutes, { prefix: '/v1' });
  await app.register(agentsRoutes, { prefix: '/v1' });
  await app.register(evalsRoutes, { prefix: '/v1' });
  await app.register(scoresRoutes, { prefix: '/v1' });
  await app.register(publicRoutes); // no prefix — /public/...

  // ─── 404 Handler ────────────────────────────────────────────────────────────

  app.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({ error: 'Route not found', code: 'NOT_FOUND' });
  });

  // ─── Start ──────────────────────────────────────────────────────────────────

  const PORT = parseInt(process.env.API_PORT ?? '3001', 10);
  const HOST = '0.0.0.0';

  await app.listen({ port: PORT, host: HOST });

  console.log(`
  ✦ KARMA Protocol API
  ─────────────────────────────────────────
  → Local:     http://localhost:${PORT}
  → Health:    http://localhost:${PORT}/health
  → Orgs:      POST http://localhost:${PORT}/v1/orgs
  → Agents:    POST http://localhost:${PORT}/v1/agents
  → Evals:     POST http://localhost:${PORT}/v1/evals
  → Badge:     GET  http://localhost:${PORT}/public/agents/:kaid/badge
  `);

  const shutdown = async (signal: string) => {
    app.log.info(`${signal} received — shutting down`);
    await app.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
