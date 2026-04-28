import 'dotenv/config';
import { Pool, PoolClient, QueryResult } from 'pg';

// ─── Validation ───────────────────────────────────────────────────────────────

if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL is not set. Copy .env.example to .env and configure a database connection.',
  );
}

// ─── Pool ─────────────────────────────────────────────────────────────────────

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Allow self-signed certs in production (Supabase, Neon, etc.)
  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected error on idle client:', err.message);
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Run a parameterized query and return typed rows.
 *
 * @example
 * const rows = await query<Agent>('SELECT * FROM agents WHERE org_id = $1', [orgId]);
 */
export async function query<T extends object = Record<string, unknown>>(
  text: string,
  params?: unknown[],
): Promise<T[]> {
  const result: QueryResult<T> = await pool.query<T>(text, params);
  return result.rows;
}

/**
 * Run a query and return just the first row, or null if no rows matched.
 */
export async function queryOne<T extends object = Record<string, unknown>>(
  text: string,
  params?: unknown[],
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/**
 * Get a dedicated pool client for transactions.
 * Always call `client.release()` in a finally block.
 *
 * @example
 * const client = await getClient();
 * try {
 *   await client.query('BEGIN');
 *   // ... multiple queries
 *   await client.query('COMMIT');
 * } catch (e) {
 *   await client.query('ROLLBACK');
 *   throw e;
 * } finally {
 *   client.release();
 * }
 */
export async function getClient(): Promise<PoolClient> {
  return pool.connect();
}
