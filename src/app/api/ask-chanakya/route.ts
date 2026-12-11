import { NextResponse } from "next/server";
import { askChanakyaRequestSchema } from "@/lib/schemas/content";
import {
  classifyAskChanakyaQuery,
  streamWithGroq,
} from "@/lib/ai/groq";
import {
  checkAndIncrementAiQuota,
  getCachedAnswer,
  hashIdentifier,
  normalizeAskQuery,
  setCachedAnswer,
} from "@/lib/redis/client";
import { searchWeb } from "@/lib/search/web-search";
import { getServerEnv, isGroqConfigured } from "@/lib/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "local-client";
}

function buildMentorSystemPrompt(
  language: "EN" | "HI",
  mode: string,
  groundedContext: string
): string {
  const langInstruction =
    language === "HI" || mode === "hinglish"
      ? "Respond in clear, simple Hindi/Hinglish tailored for SSC aspirants."
      : "Respond in crisp, direct English tailored for Indian SSC aspirants.";

  const modeInstruction: Record<string, string> = {
    doubt: "Give a structured step-by-step explanation followed by a `> **Short Trick:** ...` callout.",
    trick: "Focus primarily on the fastest SSC exam short trick/mnemonic, with a 2-line proof.",
    hinglish: "Explain in simple, friendly Hinglish with crisp bullet points.",
    pyq: "Highlight how SSC CGL/CHSL/MTS/CPO frames PYQs from this topic and list 3 high-probability traps.",
    mini_quiz: [
      "Generate exactly 5 SSC exam-level MCQs. NEVER use a markdown table for MCQs.",
      "Format EVERY question cleanly like this:",
      "### Q1. [Topic]",
      "Question statement here",
      "- **A)** Option 1",
      "- **B)** Option 2",
      "- **C)** Option 3",
      "- **D)** Option 4",
      "> **Answer:** B) Option 2 — **Trick:** crisp 1-line memory hook or shortcut.",
    ].join("\n"),
    news_analysis: [
      "Explain probable SSC General Awareness / Static GK exam angles in crisp bullets, then frame 2 practice MCQs.",
      "NEVER use a markdown table for MCQs; format each MCQ with A/B/C/D bullets and a `> **Answer:** ...` callout.",
    ].join(" "),
    weak_topic:
      "Provide a focused 3-minute revision sheet in crisp bullets followed by 3 practice MCQs formatted with A/B/C/D bullets and `> **Answer:** ...` callouts (no tables for MCQs).",
  };

  return [
    "You are 'Ask Chanakya', a sharp, no-nonsense SSC & Government Exam AI Mentor (CGL, CHSL, MTS, CPO, Stenographer, GD).",
    "STYLE & FORMATTING: Use clean headings (###), crisp bullet points, and `> **Answer:** ...` callouts. Avoid wide multi-column tables (max 2–3 short columns only if comparing facts).",
    "SCOPE GUARDRAIL: Answer ONLY Indian SSC / government exam preparation queries. Decline non-exam requests politely in 1 sentence.",
    langInstruction,
    modeInstruction[mode] ?? modeInstruction.doubt,
    groundedContext
      ? `GROUNDED LIVE SEARCH CONTEXT (use these facts strictly for recent events/data):\n${groundedContext}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function buildUserMessageWithContext(
  query: string,
  context?: {
    articleHeadline?: string;
    articleBullets?: string[];
    questionText?: string;
    selectedOption?: string;
    correctOption?: string;
  }
): string {
  if (!context) return query;
  const parts: string[] = [];
  if (context.articleHeadline) {
    parts.push(`News Headline: ${context.articleHeadline}`);
  }
  if (context.articleBullets?.length) {
    parts.push(`Key Notes:\n- ${context.articleBullets.join("\n- ")}`);
  }
  if (context.questionText) {
    parts.push(`Question: ${context.questionText}`);
    if (context.selectedOption) parts.push(`User picked: ${context.selectedOption}`);
    if (context.correctOption) parts.push(`Correct answer: ${context.correctOption}`);
  }
  parts.push(`Student Request: ${query}`);
  return parts.join("\n\n");
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = askChanakyaRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 }
    );
  }

  const { query, language, sessionId, mode, context } = parsed.data;

  // Identify user vs guest IP
  let userId: string | null = null;
  const supabase = await getSupabaseServerClient();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  }

  const identifier = userId ?? hashIdentifier(getClientIp(request));
  const quota = await checkAndIncrementAiQuota({
    identifier,
    isAuthenticated: Boolean(userId),
  });

  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: userId
          ? "You have reached today's 25 Ask Chanakya queries limit. Revise saved notes or try again tomorrow!"
          : "Guest limit reached (5 queries/day). Sign in free with Google or Email for up to 25 queries/day + saved doubt history.",
        quota,
      },
      { status: 429 }
    );
  }

  // Check Redis cache first for context-free static queries
  const hasCustomContext = Boolean(context?.articleHeadline || context?.questionText);
  const cacheKey = normalizeAskQuery(query, language, mode);
  if (!hasCustomContext) {
    const cached = await getCachedAnswer(cacheKey);
    if (cached) {
      return new Response(cached, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Cache": "HIT",
          "X-Quota-Remaining": String(quota.remaining),
        },
      });
    }
  }

  // Step 3: 8B router for domain scope + live web-search RAG decision
  const decision = await classifyAskChanakyaQuery(query);
  if (!decision.inScope) {
    const redirect =
      decision.redirectMessage ||
      "I am Ask Chanakya, built strictly for SSC & government exam prep. Ask me a Quant, Reasoning, English, GK, or Current Affairs question!";
    return new Response(redirect, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Scope": "REDIRECT",
        "X-Quota-Remaining": String(quota.remaining),
      },
    });
  }

  let groundedContext = "";
  let usedWebSearch = false;
  if (decision.needsWebSearch && getServerEnv().SEARCH_API_KEY) {
    try {
      const snippets = await searchWeb(`${query} India SSC current affairs`, 4);
      if (snippets.length > 0) {
        usedWebSearch = true;
        groundedContext = snippets
          .map((s) => `[${s.sourceName}] ${s.title}: ${s.snippet}`)
          .join("\n");
      }
    } catch {
      // Proceed gracefully if search API times out
    }
  }

  // Local fallback message when GROQ_API_KEY is not yet configured in environment
  if (!isGroqConfigured()) {
    const setupReply = [
      "**Ask Chanakya (Local Preview Mode)**",
      "",
      "- `GROQ_API_KEY` is not configured in `.env.local` yet, so live LLM streaming is paused.",
      `- Received query (${mode}, ${language}): "${query}"`,
      "- Add `GROQ_API_KEY` to `.env.local` to enable ultra-fast Llama 3.3 70B mentor responses.",
    ].join("\n");
    return new Response(setupReply, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Groq-Mode": "UNCONFIGURED",
        "X-Quota-Remaining": String(quota.remaining),
      },
    });
  }

  const systemPrompt = buildMentorSystemPrompt(language, mode, groundedContext);
  const userMessage = buildUserMessageWithContext(query, context);

  const groqStream = await streamWithGroq({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
  });

  // Tee stream so we can return chunks immediately AND persist cache + logs after completion
  const [clientStream, captureStream] = groqStream.tee();
  const activeSession = sessionId || `sess-${Date.now()}`;

  void (async () => {
    const reader = captureStream.getReader();
    const decoder = new TextDecoder();
    let fullText = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
      }
      if (fullText && decision.isStaticCacheable && !hasCustomContext) {
        await setCachedAnswer(cacheKey, fullText);
      }
      const admin = getSupabaseAdminClient();
      if (admin && fullText) {
        await admin.from("ask_chanakya_logs").insert({
          user_id: userId,
          session_id: activeSession,
          query_text: query,
          response_text: fullText,
          used_web_search: usedWebSearch,
          is_bookmarked: false,
          tokens_used: Math.ceil((userMessage.length + fullText.length) / 4),
        });
      }
    } catch {
      // Non-blocking background logging
    }
  })();

  return new Response(clientStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Used-Web-Search": String(usedWebSearch),
      "X-Quota-Remaining": String(quota.remaining),
    },
  });
}
