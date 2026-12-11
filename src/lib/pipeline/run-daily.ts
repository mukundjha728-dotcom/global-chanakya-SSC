import { revalidatePath } from "next/cache";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { ingestDailySources } from "@/lib/pipeline/ingest";
import { deduplicateCandidates, type ExistingArticleRef } from "@/lib/pipeline/dedupe";
import { generateDailyContentBatch } from "@/lib/pipeline/generate";
import {
  broadcastDailyTelegramDigest,
  sendAdminFailureAlert,
} from "@/lib/notifications/telegram";
import { sendDailyWebPush } from "@/lib/notifications/onesignal";
import type { DailyArticleContract } from "@/lib/schemas/content";

export function getIstDateString(date = new Date()): string {
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(date.getTime() + istOffsetMs);
  return ist.toISOString().slice(0, 10);
}

export interface DailyPipelineSummary {
  publishDate: string;
  ingestedCount: number;
  dedupedCount: number;
  publishedCount: number;
  tokensUsed: number;
  telegramSent: boolean;
  webPushSent: boolean;
  warnings: string[];
}

export async function runDailyContentPipeline(): Promise<DailyPipelineSummary> {
  const publishDate = getIstDateString();
  const admin = getSupabaseAdminClient();
  if (!admin) {
    throw new Error(
      "Supabase Service Role credentials are missing; cannot persist daily pipeline output."
    );
  }

  try {
    const { candidates, warnings } = await ingestDailySources();

    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const { data: recentRows, error: recentErr } = await admin
      .from("daily_articles")
      .select("headline_en, source_url")
      .gte("publish_date", threeDaysAgo);

    if (recentErr) {
      throw new Error(`Failed reading recent articles: ${recentErr.message}`);
    }

    const deduped = deduplicateCandidates(
      candidates,
      (recentRows ?? []) as ExistingArticleRef[]
    );

    if (deduped.length === 0) {
      throw new Error("All ingested news items were duplicates or empty.");
    }

    const { items, tokensUsed } = await generateDailyContentBatch({
      publishDate,
      candidates: deduped,
    });

    await persistDailyItems(admin, publishDate, items);

    try {
      revalidatePath("/");
      revalidatePath("/current-affairs");
      revalidatePath("/daily-quiz");
      revalidatePath("/sitemap.xml");
    } catch {
      // Safe no-op when executed from CLI / GitHub Actions outside Next.js server runtime
    }

    let telegramSent = false;
    let webPushSent = false;
    try {
      telegramSent = await broadcastDailyTelegramDigest(publishDate, items);
    } catch (err) {
      warnings.push(`Telegram broadcast error: ${String(err)}`);
    }
    try {
      webPushSent = await sendDailyWebPush(publishDate);
    } catch (err) {
      warnings.push(`Web push error: ${String(err)}`);
    }

    return {
      publishDate,
      ingestedCount: candidates.length,
      dedupedCount: deduped.length,
      publishedCount: items.length,
      tokensUsed,
      telegramSent,
      webPushSent,
      warnings,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await sendAdminFailureAlert(
      `Date: ${publishDate}\nPipeline failed: ${message}`
    );
    throw error;
  }
}

async function persistDailyItems(
  admin: NonNullable<ReturnType<typeof getSupabaseAdminClient>>,
  publishDate: string,
  items: DailyArticleContract[]
): Promise<void> {
  for (const item of items) {
    const { data: insertedArticle, error: articleErr } = await admin
      .from("daily_articles")
      .upsert(
        {
          publish_date: publishDate,
          slug: item.slug,
          category: item.category,
          headline_en: item.headline_en,
          headline_hi: item.headline_hi,
          bullets_json: {
            en: item.exam_bullets_en,
            hi: item.exam_bullets_hi,
          },
          static_gk_json: item.static_gk_link,
          source_name: item.source_name,
          source_url: item.source_url,
          is_published: true,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();

    if (articleErr || !insertedArticle) {
      throw new Error(
        `Failed inserting article (${item.slug}): ${articleErr?.message}`
      );
    }

    const { error: questionErr } = await admin.from("questions").insert({
      article_id: insertedArticle.id,
      subject: "CA",
      topic: item.category,
      difficulty: "Moderate",
      question_en: item.mcq.question_en,
      question_hi: item.mcq.question_hi,
      options_json: {
        en: item.mcq.options_en,
        hi: item.mcq.options_hi,
      },
      correct_index: item.mcq.correct_index,
      explanation_en: item.mcq.explanation_en,
      explanation_hi: item.mcq.explanation_hi,
      is_pyq: false,
      exam_tag: "SSC Daily 10",
    });

    if (questionErr) {
      throw new Error(
        `Failed inserting MCQ for (${item.slug}): ${questionErr.message}`
      );
    }
  }
}
