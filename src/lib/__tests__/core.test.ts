import { beforeEach, describe, expect, it } from "vitest";
import {
  askChanakyaRequestSchema,
  dailyBatchResponseSchema,
} from "@/lib/schemas/content";
import { deduplicateCandidates } from "@/lib/pipeline/dedupe";
import {
  checkAndIncrementAiQuota,
  getCachedAnswer,
  hashIdentifier,
  normalizeAskQuery,
  resetMemoryStoresForTests,
  setCachedAnswer,
} from "@/lib/redis/client";
import { computeStreakAndXpUpdate } from "@/lib/gamification/streaks";
import { calculateSscAgeEligibility } from "@/lib/tools/ssc-age";
import { buildMonthlyRevisionPdf } from "@/lib/pdf/monthly-pdf";
import { SAMPLE_ARTICLES, SAMPLE_QUESTIONS } from "@/lib/data/seed-data";
import { heuristicClassifyQuery } from "@/lib/ai/groq";
import { getGroqApiKeys, resetServerEnvForTests } from "@/lib/env";

describe("PRD Zod Contracts", () => {
  it("accepts a valid daily batch item matching PRD Section 5.2", () => {
    const valid = dailyBatchResponseSchema.safeParse({
      items: [
        {
          date: "2026-12-12",
          category: "Economy & Banking",
          slug: "rbi-monetary-policy-repo-rate-update-dec-2026",
          headline_en: "RBI Keeps Policy Repo Rate Unchanged in Monetary Review",
          headline_hi: "RBI ने मौद्रिक नीति समीक्षा में रेपो रेट अपरिवर्तित रखा",
          exam_bullets_en: [
            "MPC voted to keep the repo rate unchanged.",
            "CPI inflation projection was reviewed.",
          ],
          exam_bullets_hi: [
            "MPC ने रेपो रेट को अपरिवर्तित रखने का निर्णय लिया।",
            "CPI मुद्रास्फीति अनुमान की समीक्षा की गई।",
          ],
          static_gk_link: {
            topic: "Reserve Bank of India (RBI)",
            facts_en: ["Established: 1 April 1935", "Headquarters: Mumbai"],
            facts_hi: ["स्थापना: 1 अप्रैल 1935", "मुख्यालय: मुंबई"],
          },
          mcq: {
            question_en: "Where is the headquarters of the Reserve Bank of India located?",
            question_hi: "भारतीय रिजर्व बैंक का मुख्यालय कहाँ स्थित है?",
            options_en: ["New Delhi", "Mumbai", "Kolkata", "Chennai"],
            options_hi: ["नई दिल्ली", "मुंबई", "कोलकाता", "चेन्नई"],
            correct_index: 1,
            explanation_en: "RBI headquarters is located in Mumbai since 1937.",
            explanation_hi: "RBI का मुख्यालय 1937 से मुंबई में स्थित है।",
          },
          source_name: "PIB / RBI",
          source_url: "https://pib.gov.in/test-release",
        },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it("rejects Ask Chanakya queries exceeding 400 characters", () => {
    const tooLong = "a".repeat(401);
    const res = askChanakyaRequestSchema.safeParse({ query: tooLong });
    expect(res.success).toBe(false);
  });
});

describe("Pipeline Deduplication", () => {
  it("drops URLs with tracking params and similar headlines from last 3 days", () => {
    const deduped = deduplicateCandidates(
      [
        {
          title: "RBI Monetary Policy Repo Rate Update",
          url: "https://rbi.org.in/press/123?utm_source=rss",
          summary: "Summary",
          sourceName: "RBI",
        },
        {
          title: "New ISRO LVM3 Satellite Launch Announcement",
          url: "https://isro.gov.in/lvm3-news",
          summary: "Summary 2",
          sourceName: "ISRO",
        },
      ],
      [
        {
          headline_en: "RBI Monetary Policy Repo Rate Update",
          source_url: "https://rbi.org.in/press/123",
        },
      ]
    );
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.sourceName).toBe("ISRO");
  });
});

describe("Redis Fair-Use Quotas & Caching", () => {
  beforeEach(() => {
    resetMemoryStoresForTests();
  });

  it("enforces 5 queries/day for guest IPs", async () => {
    for (let i = 0; i < 5; i++) {
      const check = await checkAndIncrementAiQuota({
        identifier: "1.2.3.4",
        isAuthenticated: false,
      });
      expect(check.allowed).toBe(true);
    }
    const sixth = await checkAndIncrementAiQuota({
      identifier: "1.2.3.4",
      isAuthenticated: false,
    });
    expect(sixth.allowed).toBe(false);
    expect(sixth.remaining).toBe(0);
  });

  it("caches normalized static SSC answers", async () => {
    const key = normalizeAskQuery("Explain Article 19!", "EN", "doubt");
    await setCachedAnswer(key, "Article 19 guarantees six fundamental freedoms.");
    const hit = await getCachedAnswer(
      normalizeAskQuery("explain article 19", "EN", "doubt")
    );
    expect(hit).toBe("Article 19 guarantees six fundamental freedoms.");
  });
});

describe("Ask Chanakya Intent Guardrail Heuristic", () => {
  it("redirects off-topic coding prompts and flags live current-affairs queries", () => {
    const offTopic = heuristicClassifyQuery("Debug my Python script for sorting");
    expect(offTopic.inScope).toBe(false);

    const live = heuristicClassifyQuery("Who is the current Chief Election Commissioner?");
    expect(live.inScope).toBe(true);
    expect(live.needsWebSearch).toBe(true);
  });
});

describe("Gamification Streaks & 7-Day Freeze", () => {
  it("unlocks a Streak Freeze on day 7 and consumes it on a 1-day miss", () => {
    const day7 = computeStreakAndXpUpdate({
      currentStreak: 6,
      longestStreak: 6,
      streakFreezes: 0,
      xpPoints: 500,
      lastActiveDate: "2026-12-06",
      todayDate: "2026-12-07",
      score: 10,
      totalQuestions: 10,
    });
    expect(day7.currentStreak).toBe(7);
    expect(day7.streakFreezes).toBe(1);
    expect(day7.unlockedFreeze).toBe(true);

    // Miss 2026-12-08, return on 2026-12-09 (gap = 2 days)
    const afterMiss = computeStreakAndXpUpdate({
      currentStreak: day7.currentStreak,
      longestStreak: day7.longestStreak,
      streakFreezes: day7.streakFreezes,
      xpPoints: day7.xpPoints,
      lastActiveDate: day7.lastActiveDate,
      todayDate: "2026-12-09",
      score: 8,
      totalQuestions: 10,
    });
    expect(afterMiss.currentStreak).toBe(8);
    expect(afterMiss.streakFreezes).toBe(0);
  });
});

describe("SSC Age Eligibility Calculator", () => {
  it("calculates exact age and applies OBC +3 years relaxation", () => {
    const res = calculateSscAgeEligibility({
      dobIso: "1997-08-01",
      cutoffIso: "2026-08-01",
      bandId: "CGL_18_27",
      category: "OBC",
    });
    expect(res.validInput).toBe(true);
    expect(res.ageYears).toBe(29);
    expect(res.effectiveMaxAge).toBe(30);
    expect(res.eligible).toBe(true);
  });
});

describe("Monthly Revision PDF Generator", () => {
  it("outputs a valid PDF 1.4 byte stream with GlobalChhanakya branding", () => {
    const pdfBytes = buildMonthlyRevisionPdf({
      monthLabel: "2026-12",
      articles: SAMPLE_ARTICLES,
      questions: SAMPLE_QUESTIONS,
    });
    const text = Buffer.from(pdfBytes).toString("utf8");
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text.includes("GlobalChhanakya")).toBe(true);
    expect(text.trim().endsWith("%%EOF")).toBe(true);
  });
});

describe("Groq Multi-Key Rotation Pool", () => {
  it("collects and deduplicates GROQ_API_KEY and GROQ_API_KEY_1..4", () => {
    const prev = { ...process.env };
    try {
      process.env.GROQ_API_KEY = "gsk_a";
      process.env.GROQ_API_KEY_1 = "gsk_b";
      process.env.GROQ_API_KEY_2 = "gsk_a";
      process.env.GROQ_API_KEY_3 = "gsk_c";
      delete process.env.GROQ_API_KEY_4;
      resetServerEnvForTests();
      expect(getGroqApiKeys()).toEqual(["gsk_a", "gsk_b", "gsk_c"]);
    } finally {
      process.env = prev;
      resetServerEnvForTests();
    }
  });
});

describe("DPDP Privacy & Anonymization", () => {
  it("hashes guest IP addresses before rate-limit storage", () => {
    const rawIp = "203.0.113.42";
    const hashed = hashIdentifier(rawIp);
    expect(hashed).not.toContain("203.0.113");
    expect(hashed).toHaveLength(32);
    expect(hashIdentifier(rawIp)).toBe(hashed);
  });
});
