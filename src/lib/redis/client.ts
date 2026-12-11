import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";
import { getServerEnv, isRedisConfigured } from "@/lib/env";

/** One-way SHA-256 hash so raw guest IP addresses are never stored in Redis or memory. */
export function hashIdentifier(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

export const GUEST_DAILY_AI_LIMIT = 5;
export const AUTH_DAILY_AI_LIMIT = 25;
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days for static SSC queries

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

// Local in-memory fallback used only when Upstash Redis env vars are not configured (e.g. local dev/tests).
const memoryStore = new Map<string, MemoryEntry>();
const memoryCounters = new Map<string, { count: number; expiresAt: number }>();

let redisClient: Redis | null = null;

function getRedisClient(): Redis | null {
  if (!isRedisConfigured()) return null;
  if (!redisClient) {
    const env = getServerEnv();
    redisClient = new Redis({
      url: env.UPSTASH_REDIS_REST_URL!,
      token: env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }
  return redisClient;
}

/** Normalizes static SSC queries so equivalent phrasing hits the cache. */
export function normalizeAskQuery(query: string, language: "EN" | "HI", mode: string): string {
  const cleaned = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `ask_cache:${language}:${mode}:${cleaned}`;
}

export async function getCachedAnswer(key: string): Promise<string | null> {
  const redis = getRedisClient();
  if (redis) {
    const hit = await redis.get<string>(key);
    return hit ?? null;
  }
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
}

export async function setCachedAnswer(key: string, value: string): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    await redis.set(key, value, { ex: CACHE_TTL_SECONDS });
    return;
  }
  memoryStore.set(key, {
    value,
    expiresAt: Date.now() + CACHE_TTL_SECONDS * 1000,
  });
}

export interface QuotaCheckResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
}

function secondsUntilNextUtcMidnight(): number {
  const now = new Date();
  const tomorrow = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0
  );
  return Math.max(60, Math.floor((tomorrow - now.getTime()) / 1000));
}

/** Enforces daily Ask Chanakya fair-use limits (5/day guest IP, 25/day logged-in user). */
export async function checkAndIncrementAiQuota(params: {
  identifier: string;
  isAuthenticated: boolean;
  dryRun?: boolean;
}): Promise<QuotaCheckResult> {
  const limit = params.isAuthenticated ? AUTH_DAILY_AI_LIMIT : GUEST_DAILY_AI_LIMIT;
  const dateKey = new Date().toISOString().slice(0, 10);
  const key = `quota:ask:${params.isAuthenticated ? "user" : "ip"}:${params.identifier}:${dateKey}`;
  const ttl = secondsUntilNextUtcMidnight();

  const redis = getRedisClient();
  if (redis) {
    const current = (await redis.get<number>(key)) ?? 0;
    if (current >= limit) {
      return { allowed: false, used: current, limit, remaining: 0 };
    }
    if (params.dryRun) {
      return { allowed: true, used: current, limit, remaining: limit - current };
    }
    const next = await redis.incr(key);
    if (next === 1) {
      await redis.expire(key, ttl);
    }
    if (next > limit) {
      return { allowed: false, used: next, limit, remaining: 0 };
    }
    return { allowed: true, used: next, limit, remaining: Math.max(0, limit - next) };
  }

  const now = Date.now();
  const existing = memoryCounters.get(key);
  const activeCount = existing && now < existing.expiresAt ? existing.count : 0;
  if (activeCount >= limit) {
    return { allowed: false, used: activeCount, limit, remaining: 0 };
  }
  if (params.dryRun) {
    return { allowed: true, used: activeCount, limit, remaining: limit - activeCount };
  }
  const nextCount = activeCount + 1;
  memoryCounters.set(key, { count: nextCount, expiresAt: now + ttl * 1000 });
  return {
    allowed: true,
    used: nextCount,
    limit,
    remaining: Math.max(0, limit - nextCount),
  };
}

export function resetMemoryStoresForTests(): void {
  memoryStore.clear();
  memoryCounters.clear();
}
