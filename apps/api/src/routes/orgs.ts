import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcrypt';
import { createOrg, emailExists } from '../db/queries/orgs';
import { generateApiKey } from '../lib/keys';

// ─── POST /v1/orgs — Register Organization ────────────────────────────────────

interface RegisterOrgBody {
  name: string;
  email: string;
  plan?: 'free' | 'pro' | 'enterprise';
}

export async function orgsRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * POST /v1/orgs
   * Register a new organization. Returns plaintext API key (shown ONCE).
   * No authentication required — this is the bootstrap endpoint.
   */
  fastify.post(
    '/orgs',
    async (request: FastifyRequest<{ Body: RegisterOrgBody }>, reply: FastifyReply) => {
      const { name, email, plan } = request.body ?? {};

      // Validate required fields
      if (!name?.trim() || !email?.trim()) {
        return reply.status(400).send({
          error: 'name and email are required',
          code: 'VALIDATION_ERROR',
        });
      }

      // Basic email format check
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return reply.status(400).send({
          error: 'Invalid email format',
          code: 'INVALID_EMAIL',
        });
      }

      // Check for duplicate email
      if (await emailExists(email)) {
        return reply.status(409).send({
          error: 'An organization with this email is already registered',
          code: 'EMAIL_EXISTS',
        });
      }

      // Generate API key
      const { plaintext, prefix } = generateApiKey();
      const apiKeyHash = await bcrypt.hash(plaintext, 10);

      // Create org
      const org = await createOrg({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        apiKeyHash,
        apiKeyPrefix: prefix,
        plan: plan ?? 'free',
      });

      return reply.status(201).send({
        org: {
          id: org.id,
          name: org.name,
          email: org.email,
          plan: org.plan,
          createdAt: org.created_at,
        },
        // Plaintext key returned ONCE — not stored in DB
        apiKey: plaintext,
        warning: "Save this API key — it won't be shown again. Pass it as the x-karma-key header.",
      });
    },
  );
}
