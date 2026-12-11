import { getGroqApiKeys, getServerEnv, isGroqConfigured } from "@/lib/env";

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

let groqKeyCursor = 0;

function getRotatedGroqKeys(): string[] {
  const keys = getGroqApiKeys();
  if (keys.length <= 1) return keys;
  const start = groqKeyCursor % keys.length;
  groqKeyCursor = (groqKeyCursor + 1) % keys.length;
  return [...keys.slice(start), ...keys.slice(0, start)];
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmCompletionOptions {
  messages: ChatMessage[];
  model?: string;
  jsonMode?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface LlmCompletionResult {
  content: string;
  tokensUsed: number;
  provider: "groq" | "fallback";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callOpenAiCompatible(
  url: string,
  apiKey: string,
  body: Record<string, unknown>
): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
}

/**
 * Calls Groq Chat Completions with exponential backoff on 429/5xx,
 * falling back to configured secondary endpoint if Groq remains unavailable.
 */
export async function completeWithGroq(
  options: LlmCompletionOptions
): Promise<LlmCompletionResult> {
  const env = getServerEnv();
  const keys = getRotatedGroqKeys();
  if (keys.length === 0) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  const model = options.model || env.GROQ_PRIMARY_MODEL;
  const payload: Record<string, unknown> = {
    model,
    messages: options.messages,
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens ?? 2048,
  };
  if (options.jsonMode) {
    payload.response_format = { type: "json_object" };
  }

  let lastError: Error | null = null;
  const maxAttempts = Math.max(3, keys.length);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const apiKey = keys[attempt % keys.length];
    try {
      const response = await callOpenAiCompatible(GROQ_CHAT_URL, apiKey, payload);
      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: { total_tokens?: number };
        };
        const content = data.choices?.[0]?.message?.content ?? "";
        return {
          content,
          tokensUsed: data.usage?.total_tokens ?? 0,
          provider: "groq",
        };
      }

      const errText = await response.text();
      lastError = new Error(`Groq API error (${response.status}): ${errText}`);

      if (
        response.status === 429 ||
        response.status === 401 ||
        response.status === 403 ||
        response.status >= 500
      ) {
        await sleep(300 * Math.pow(2, Math.min(attempt, 2)));
        continue;
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      await sleep(300 * Math.pow(2, Math.min(attempt, 2)));
    }
  }

  // Fallback LLM endpoint (OpenRouter / Gemini OpenAI-compatible endpoint) if configured
  if (env.FALLBACK_LLM_API_KEY && env.FALLBACK_LLM_BASE_URL) {
    const fallbackUrl = `${env.FALLBACK_LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`;
    const fallbackPayload: Record<string, unknown> = {
      ...payload,
      model: env.FALLBACK_LLM_MODEL || model,
    };
    const fallbackRes = await callOpenAiCompatible(
      fallbackUrl,
      env.FALLBACK_LLM_API_KEY,
      fallbackPayload
    );
    if (fallbackRes.ok) {
      const data = (await fallbackRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { total_tokens?: number };
      };
      return {
        content: data.choices?.[0]?.message?.content ?? "",
        tokensUsed: data.usage?.total_tokens ?? 0,
        provider: "fallback",
      };
    }
  }

  throw lastError ?? new Error("LLM request failed.");
}

/** Streams Groq chat completion SSE chunks as plain UTF-8 text tokens with key rotation. */
export async function streamWithGroq(
  options: Omit<LlmCompletionOptions, "jsonMode">
): Promise<ReadableStream<Uint8Array>> {
  const env = getServerEnv();
  const keys = getRotatedGroqKeys();
  if (keys.length === 0) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  let response: Response | null = null;
  let lastErrText = "";

  for (const apiKey of keys) {
    const attemptRes = await callOpenAiCompatible(GROQ_CHAT_URL, apiKey, {
      model: options.model || env.GROQ_PRIMARY_MODEL,
      messages: options.messages,
      temperature: options.temperature ?? 0.35,
      max_tokens: options.maxTokens ?? 900,
      stream: true,
    });
    if (attemptRes.ok && attemptRes.body) {
      response = attemptRes;
      break;
    }
    lastErrText = `${attemptRes.status}: ${await attemptRes.text()}`;
    if (
      attemptRes.status !== 429 &&
      attemptRes.status !== 401 &&
      attemptRes.status !== 403 &&
      attemptRes.status < 500
    ) {
      break;
    }
  }

  if (!response || !response.body) {
    throw new Error(`Groq stream error (${lastErrText})`);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = response.body.getReader();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (payload === "[DONE]") {
              controller.close();
              return;
            }
            try {
              const json = JSON.parse(payload) as {
                choices?: Array<{ delta?: { content?: string } }>;
              };
              const token = json.choices?.[0]?.delta?.content;
              if (token) {
                controller.enqueue(encoder.encode(token));
              }
            } catch {
              // Ignore partial SSE JSON lines until buffer completes
            }
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });
}

export interface RouterDecision {
  inScope: boolean;
  needsWebSearch: boolean;
  isStaticCacheable: boolean;
  redirectMessage?: string;
}

/** Lightweight 8B model intent & search-grounding router from PRD Section 5.3. */
export async function classifyAskChanakyaQuery(query: string): Promise<RouterDecision> {
  const env = getServerEnv();
  if (!isGroqConfigured()) {
    return heuristicClassifyQuery(query);
  }

  const systemPrompt = [
    "You are an intent router for GlobalChhanakya, an Indian SSC & Government Exam preparation mentor.",
    "Return ONLY valid JSON with boolean fields: inScope, needsWebSearch, isStaticCacheable, and optional string redirectMessage.",
    "inScope=true ONLY if query relates to SSC/government exams (Current Affairs, GK, Polity, History, Geography, Economy, Science, Quant, Reasoning, English, Computer, exam notifications/dates/eligibility, study strategy, mnemonics).",
    "inScope=false for coding homework, movies, gossip, personal chat, or unrelated tasks; provide a polite 1-sentence redirectMessage steering back to SSC prep.",
    "needsWebSearch=true ONLY if answering requires recent/current real-world data (current officeholders, latest appointments, recent awards, latest GDP/repo rates, 2025/2026 events, active SSC dates).",
    "isStaticCacheable=true if inScope=true and needsWebSearch=false and it is a general timeless exam concept/formula/article/grammar rule (not personalized to user mistakes).",
  ].join(" ");

  try {
    const result = await completeWithGroq({
      model: env.GROQ_ROUTER_MODEL,
      jsonMode: true,
      temperature: 0,
      maxTokens: 512,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: query },
      ],
    });
    const parsed = JSON.parse(result.content) as Partial<RouterDecision>;
    return {
      inScope: parsed.inScope ?? true,
      needsWebSearch: Boolean(parsed.needsWebSearch),
      isStaticCacheable: Boolean(parsed.isStaticCacheable),
      redirectMessage: parsed.redirectMessage,
    };
  } catch {
    return heuristicClassifyQuery(query);
  }
}

export function heuristicClassifyQuery(query: string): RouterDecision {
  const lower = query.toLowerCase();
  const offTopicSignals = [
    "react code",
    "python script",
    "javascript",
    "movie plot",
    "netflix",
    "write a poem about love",
    "sql query",
    "debug my code",
  ];
  if (offTopicSignals.some((sig) => lower.includes(sig))) {
    return {
      inScope: false,
      needsWebSearch: false,
      isStaticCacheable: false,
      redirectMessage:
        "I am Ask Chanakya, focused exclusively on SSC & government exam preparation (Quant, Reasoning, English, General Awareness, and Current Affairs). Ask me any exam doubt, short trick, or practice quiz!",
    };
  }

  const liveSignals = [
    "current",
    "latest",
    "today",
    "who is the",
    "new governor",
    "chief election commissioner",
    "2026",
    "2025",
    "recent",
    "repo rate",
    "budget",
    "winner",
  ];
  const needsWebSearch = liveSignals.some((sig) => lower.includes(sig));

  return {
    inScope: true,
    needsWebSearch,
    isStaticCacheable: !needsWebSearch,
  };
}
