import { FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcrypt';
import { getOrgsByKeyPrefix, type Org } from '../db/queries/orgs';
import { extractKeyPrefix } from '../lib/keys';

// ─── Type Augmentation ────────────────────────────────────────────────────────
// Makes request.org available in all authenticated routes (TypeScript-safe).

declare module 'fastify' {
  interface FastifyRequest {
    org: Org;
  }
}

// ─── Authenticate ─────────────────────────────────────────────────────────────

/**
 * Fastify preHandler hook — validates the x-karma-key header.
 *
 * Auth flow:
 * 1. Extract the key from x-karma-key header
 * 2. Parse the 8-char prefix for fast DB lookup
 * 3. Load candidate orgs by prefix (usually exactly 1)
 * 4. bcrypt.compare the submitted key against each candidate's stored hash
 * 5. Attach the matched org to request.org, or return 401
 */
export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const rawKey = request.headers['x-karma-key'];

  if (!rawKey || typeof rawKey !== 'string') {
    return reply.status(401).send({
      error: 'Authentication required. Include x-karma-key header.',
      code: 'MISSING_API_KEY',
    });
  }

  const prefix = extractKeyPrefix(rawKey);
  if (!prefix) {
    return reply.status(401).send({
      error: 'Invalid API key format. Expected: sk-karma-{32 chars}',
      code: 'INVALID_KEY_FORMAT',
    });
  }

  // Fast lookup: find candidate orgs by prefix (indexed column, O(1))
  const candidates = await getOrgsByKeyPrefix(prefix);

  let matched: Org | null = null;
  for (const org of candidates) {
    const ok = await bcrypt.compare(rawKey, org.api_key_hash);
    if (ok) {
      matched = org;
      break;
    }
  }

  if (!matched) {
    return reply.status(401).send({
      error: 'Invalid API key.',
      code: 'INVALID_API_KEY',
    });
  }

  request.org = matched;
}
