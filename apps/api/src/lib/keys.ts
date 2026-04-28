import crypto from 'crypto';

// ─── API Key Generation ───────────────────────────────────────────────────────

/**
 * Generate a new KARMA API key.
 *
 * Format: sk-karma-{32 URL-safe alphanumeric chars}
 * Total length: 41 chars
 *
 * The first 8 chars of the random segment are stored as a plaintext prefix
 * in the DB for fast lookup during auth (prefix → bcrypt.compare candidate).
 */
export function generateApiKey(): { plaintext: string; prefix: string } {
  // crypto.randomBytes gives us strong randomness; base64url is URL-safe alphanumeric
  const random = crypto.randomBytes(24).toString('base64url').slice(0, 32);
  const plaintext = `sk-karma-${random}`;
  const prefix = random.slice(0, 8);
  return { plaintext, prefix };
}

/**
 * Extract the 8-char lookup prefix from a submitted API key.
 * Returns null if the key has an invalid format.
 */
export function extractKeyPrefix(apiKey: string): string | null {
  if (typeof apiKey !== 'string') return null;
  if (!apiKey.startsWith('sk-karma-')) return null;
  const randomPart = apiKey.slice(9); // everything after "sk-karma-"
  if (randomPart.length < 8) return null;
  return randomPart.slice(0, 8);
}
