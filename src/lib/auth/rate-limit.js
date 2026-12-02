import "server-only";

import IORedis from "ioredis";
import { AppError, ERROR_CODES } from "@/lib/errors";

const buckets = new Map();
let redisClient;

export const RATE_LIMITS = {
  login: { limit: 8, windowMs: 15 * 60 * 1000 },
  register: { limit: 3, windowMs: 60 * 60 * 1000 },
  contact: { limit: 5, windowMs: 60 * 60 * 1000 },
  inquiry: { limit: 10, windowMs: 60 * 60 * 1000 },
  upload: { limit: 20, windowMs: 60 * 60 * 1000 },
};

/** Fallback lokal untuk development tanpa Redis. */
export function consume(key, { limit, windowMs }) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  current.count += 1;
  if (current.count > limit) {
    return { ok: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
  }
  return { ok: true, remaining: Math.max(0, limit - current.count), retryAfterSeconds: 0 };
}

function getRedis() {
  if (redisClient) return redisClient;
  const url = process.env.REDIS_URL;
  if (!url) return null;
  redisClient = new IORedis(url, { maxRetriesPerRequest: 1, enableReadyCheck: true, lazyConnect: true });
  return redisClient;
}

/**
 * Rate limit lintas instance Vercel menggunakan Redis. Di development tanpa
 * Redis memakai fallback memori; production wajib menyediakan REDIS_URL.
 */
export async function consumeShared(key, { limit, windowMs }) {
  const redis = getRedis();
  if (!redis) {
    if (process.env.NODE_ENV === "production") {
      throw new AppError(ERROR_CODES.NOT_CONFIGURED, "REDIS_URL wajib dikonfigurasi untuk rate limiting production.", { status: 503 });
    }
    return consume(key, { limit, windowMs });
  }

  try {
    if (redis.status === "wait") await redis.connect();
    const result = await redis.eval(
      "local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]); end; local ttl = redis.call('PTTL', KEYS[1]); return {count, ttl}",
      1,
      `sang:rate:${key}`,
      String(windowMs),
    );
    const count = Number(result?.[0] ?? 0);
    const ttl = Number(result?.[1] ?? windowMs);
    return {
      ok: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: count <= limit ? 0 : Math.max(1, Math.ceil(ttl / 1000)),
    };
  } catch (error) {
    if (process.env.NODE_ENV === "production") {
      throw new AppError(ERROR_CODES.NOT_CONFIGURED, "Layanan rate limiting tidak dapat dihubungi. Coba lagi nanti.", { status: 503, cause: error });
    }
    return consume(key, { limit, windowMs });
  }
}


export async function resetShared(key) {
  buckets.delete(key);
  const redis = getRedis();
  if (!redis) return;
  try {
    if (redis.status === "wait") await redis.connect();
    await redis.del(`sang:rate:${key}`);
  } catch {
    // Reset hanya kenyamanan setelah login/registrasi berhasil; expiry tetap berlaku.
  }
}
