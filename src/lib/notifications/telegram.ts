import { getServerEnv } from "@/lib/env";
import type { DailyArticleContract } from "@/lib/schemas/content";

async function postTelegram(method: string, body: Record<string, unknown>): Promise<void> {
  const env = getServerEnv();
  if (!env.TELEGRAM_BOT_TOKEN) return;

  const res = await fetch(
    `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Telegram ${method} failed (${res.status}): ${txt}`);
  }
}

/** Broadcasts the morning digest (top 3 headlines, 1 native MCQ poll, site link) to Telegram. */
export async function broadcastDailyTelegramDigest(
  publishDate: string,
  items: DailyArticleContract[]
): Promise<boolean> {
  const env = getServerEnv();
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHANNEL_ID || items.length === 0) {
    return false;
  }

  const topThree = items.slice(0, 3);
  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const digestLines = topThree.map(
    (item, i) => `${i + 1}. [${item.category}] ${item.headline_en}`
  );

  const messageText = [
    `GlobalChhanakya Daily SSC Digest (${publishDate})`,
    "",
    ...digestLines,
    "",
    `Read all ${items.length} briefs & Static GK: ${siteUrl}/current-affairs`,
    `Take Today's 5-Min Daily 10 Quiz: ${siteUrl}/daily-quiz`,
  ].join("\n");

  await postTelegram("sendMessage", {
    chat_id: env.TELEGRAM_CHANNEL_ID,
    text: messageText,
    disable_web_page_preview: false,
  });

  const leadMcq = topThree[0].mcq;
  await postTelegram("sendPoll", {
    chat_id: env.TELEGRAM_CHANNEL_ID,
    question: leadMcq.question_en.slice(0, 295),
    options: leadMcq.options_en.map((opt) => opt.slice(0, 95)),
    type: "quiz",
    correct_option_id: leadMcq.correct_index,
    explanation: leadMcq.explanation_en.slice(0, 195),
    is_anonymous: true,
  });

  return true;
}

/** Sends automated admin failure alert when the 5:00 AM IST cron fails. */
export async function sendAdminFailureAlert(summary: string): Promise<void> {
  const env = getServerEnv();
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_ADMIN_CHAT_ID) return;

  try {
    await postTelegram("sendMessage", {
      chat_id: env.TELEGRAM_ADMIN_CHAT_ID,
      text: `[GlobalChhanakya Cron Alert]\n${summary.slice(0, 3500)}`,
    });
  } catch {
    // Avoid masking the original cron error if alert delivery itself fails
  }
}
