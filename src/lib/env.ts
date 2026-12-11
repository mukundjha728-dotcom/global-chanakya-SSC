import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  GROQ_API_KEY_1: z.string().optional(),
  GROQ_API_KEY_2: z.string().optional(),
  GROQ_API_KEY_3: z.string().optional(),
  GROQ_API_KEY_4: z.string().optional(),
  GROQ_PRIMARY_MODEL: z.string().default("llama-3.3-70b-versatile"),
  GROQ_ROUTER_MODEL: z.string().default("llama-3.1-8b-instant"),
  FALLBACK_LLM_API_KEY: z.string().optional(),
  FALLBACK_LLM_BASE_URL: z.string().optional(),
  FALLBACK_LLM_MODEL: z.string().optional(),
  SEARCH_PROVIDER: z.enum(["tavily", "serper", "brave"]).default("tavily"),
  SEARCH_API_KEY: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  CRON_SECRET: z.string().optional(),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_CHANNEL_ID: z.string().optional(),
  TELEGRAM_ADMIN_CHAT_ID: z.string().optional(),
  NEXT_PUBLIC_ONESIGNAL_APP_ID: z.string().optional(),
  ONESIGNAL_REST_API_KEY: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/** Returns parsed server environment configuration with safe defaults. */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    GROQ_API_KEY_1: process.env.GROQ_API_KEY_1,
    GROQ_API_KEY_2: process.env.GROQ_API_KEY_2,
    GROQ_API_KEY_3: process.env.GROQ_API_KEY_3,
    GROQ_API_KEY_4: process.env.GROQ_API_KEY_4,
    GROQ_PRIMARY_MODEL: process.env.GROQ_PRIMARY_MODEL || "llama-3.3-70b-versatile",
    GROQ_ROUTER_MODEL: process.env.GROQ_ROUTER_MODEL || "llama-3.1-8b-instant",
    FALLBACK_LLM_API_KEY: process.env.FALLBACK_LLM_API_KEY,
    FALLBACK_LLM_BASE_URL: process.env.FALLBACK_LLM_BASE_URL,
    FALLBACK_LLM_MODEL: process.env.FALLBACK_LLM_MODEL,
    SEARCH_PROVIDER: (process.env.SEARCH_PROVIDER as "tavily" | "serper" | "brave") || "tavily",
    SEARCH_API_KEY: process.env.SEARCH_API_KEY,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    CRON_SECRET: process.env.CRON_SECRET,
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHANNEL_ID: process.env.TELEGRAM_CHANNEL_ID,
    TELEGRAM_ADMIN_CHAT_ID: process.env.TELEGRAM_ADMIN_CHAT_ID,
    NEXT_PUBLIC_ONESIGNAL_APP_ID: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID,
    ONESIGNAL_REST_API_KEY: process.env.ONESIGNAL_REST_API_KEY,
  });

  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isSupabaseConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function isSupabaseAdminConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getGroqApiKeys(): string[] {
  const env = getServerEnv();
  const candidates = [
    env.GROQ_API_KEY,
    env.GROQ_API_KEY_1,
    env.GROQ_API_KEY_2,
    env.GROQ_API_KEY_3,
    env.GROQ_API_KEY_4,
  ]
    .map((k) => k?.trim())
    .filter((k): k is string => Boolean(k));
  return Array.from(new Set(candidates));
}

export function isGroqConfigured(): boolean {
  return getGroqApiKeys().length > 0;
}

export function resetServerEnvForTests(): void {
  cachedEnv = null;
}

export function isRedisConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);
}
