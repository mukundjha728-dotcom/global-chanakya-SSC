import { completeWithGroq } from "@/lib/ai/groq";
import {
  ARTICLE_CATEGORIES,
  dailyBatchResponseSchema,
  type DailyArticleContract,
} from "@/lib/schemas/content";
import type { RawNewsCandidate } from "@/lib/pipeline/ingest";

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 110);
}

/**
 * Generates 8-12 structured SSC exam news briefs + Static GK + MCQs from ingested excerpts.
 * Enforces strict search-first grounding and retries automatically up to 2 times on Zod failure.
 */
export async function generateDailyContentBatch(params: {
  publishDate: string;
  candidates: RawNewsCandidate[];
}): Promise<{ items: DailyArticleContract[]; tokensUsed: number }> {
  if (params.candidates.length === 0) {
    throw new Error("No candidate news items available for AI processing.");
  }

  const boundedCandidates = params.candidates.slice(0, 30).map((c, idx) => ({
    index: idx + 1,
    title: c.title,
    summary: c.summary,
    source_name: c.sourceName,
    source_url: c.url,
  }));

  const systemPrompt = [
    "You are the automated SSC Current Affairs Editor for GlobalChhanakya.",
    "STRICT GROUNDING RULE: Use ONLY the facts present in the provided news excerpts. Do NOT invent dates, figures, appointments, or statistics from memory.",
    "COPYRIGHT RULE: Rewrite crisp, original exam-oriented bullet points in your own words; never copy publisher prose verbatim.",
    "FILTERING RULE: Select the top 8 to 10 most SSC-exam-relevant items (CGL, CHSL, MTS, CPO, GD). Strictly exclude partisan politics, crime gossip, celebrity entertainment, and opinion editorials.",
    `Allowed categories ONLY: ${ARTICLE_CATEGORIES.join(", ")}.`,
    "For EACH selected item, produce:",
    `- date: "${params.publishDate}"`,
    "- category: one of the allowed categories",
    "- slug: unique lowercase-hyphenated slug",
    "- headline_en & headline_hi (clear Hindi/Hinglish Devanagari or accessible Hinglish)",
    "- exam_bullets_en & exam_bullets_hi (2 to 4 crisp factual bullets each)",
    "- static_gk_link: { topic, facts_en (2-4 facts), facts_hi (2-4 facts) } tied directly to the entity/institution/act in the news",
    "- mcq: { question_en, question_hi, options_en (exactly 4), options_hi (exactly 4), correct_index (0-3), explanation_en, explanation_hi }",
    "- source_name & source_url copied verbatim from the source item.",
    'Return ONLY valid JSON object of the form: { "items": [ ... ] }.',
  ].join("\n");

  const userPrompt = JSON.stringify({
    publish_date: params.publishDate,
    ingested_excerpts: boundedCandidates,
  });

  let lastValidationError = "";
  let totalTokens = 0;

  // Initial attempt + up to 2 automatic retries per PRD Section 5.1
  for (let attempt = 0; attempt < 3; attempt++) {
    const retryHint =
      attempt === 0
        ? ""
        : `\nPrevious output failed schema validation (${lastValidationError}). Fix the JSON strictly to match the schema.`;

    const completion = await completeWithGroq({
      jsonMode: true,
      temperature: 0.2,
      maxTokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt + retryHint },
      ],
    });

    totalTokens += completion.tokensUsed;

    try {
      const parsedJson = JSON.parse(completion.content) as {
        items?: Array<Record<string, unknown>>;
      };

      if (Array.isArray(parsedJson?.items)) {
        parsedJson.items = parsedJson.items.map((item, idx) => ({
          ...item,
          date: params.publishDate,
          slug:
            typeof item.slug === "string"
              ? sanitizeSlug(item.slug) || `ssc-update-${params.publishDate}-${idx + 1}`
              : `ssc-update-${params.publishDate}-${idx + 1}`,
        }));
      }

      const validated = dailyBatchResponseSchema.safeParse(parsedJson);
      if (validated.success) {
        return { items: validated.data.items, tokensUsed: totalTokens };
      }

      lastValidationError = validated.error.issues
        .slice(0, 4)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch (err) {
      lastValidationError =
        err instanceof Error ? err.message : "Invalid JSON syntax";
    }
  }

  throw new Error(
    `Daily AI generation failed Zod validation after 3 attempts: ${lastValidationError}`
  );
}
