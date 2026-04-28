import { Redis } from 'ioredis';

// ─── Redis Client ─────────────────────────────────────────────────────────────
// Uses lazyConnect so the API starts even if Redis is temporarily unavailable.
// Cache is a performance optimization, not a dependency.

export const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: 3,
  retryStrategy: (times) => Math.min(times * 200, 5000),
  lazyConnect: true,
  enableOfflineQueue: false, // fail fast when Redis is down
});

redis.on('error', (err: Error) => {
  // Non-fatal — the API continues without cache
  console.warn('[Redis] Connection error (non-fatal):', err.message);
});

redis.on('ready', () => {
  console.log('[Redis] Connected');
});

// ─── Cache Helpers ─────────────────────────────────────────────────────────────

const TTL_PUBLIC_PROFILE = 300; // 5 minutes — public agent profiles

/**
 * Get a cached value. Returns null on miss or Redis unavailability.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null; // graceful degradation
  }
}

/**
 * Set a value in cache with an optional TTL.
 */
export async function cacheSet(key: string, value: unknown, ttlSeconds = TTL_PUBLIC_PROFILE): Promise<void> {
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // Non-fatal — continue without caching
  }
}

/**
 * Invalidate a cache key (e.g. after a new eval is submitted).
 */
export async function cacheDel(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch {
    // Non-fatal
  }
}

export const CacheKeys = {
  publicProfile: (kaid: string) => `public:agent:${kaid}`,
} as const;
