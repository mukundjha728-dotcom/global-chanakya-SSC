import { getServerEnv } from "@/lib/env";

/** Sends morning Web Push notification via OneSignal per PRD Section 8. */
export async function sendDailyWebPush(publishDate: string): Promise<boolean> {
  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_ONESIGNAL_APP_ID || !env.ONESIGNAL_REST_API_KEY) {
    return false;
  }

  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");

  const res = await fetch("https://api.onesignal.com/notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Key ${env.ONESIGNAL_REST_API_KEY}`,
    },
    body: JSON.stringify({
      app_id: env.NEXT_PUBLIC_ONESIGNAL_APP_ID,
      included_segments: ["Subscribed Users"],
      headings: { en: "Today's 10 SSC Current Affairs MCQs are live" },
      contents: {
        en: `Protect your streak! Complete ${publishDate}'s 5-minute Daily 10 challenge on GlobalChhanakya.`,
      },
      url: `${siteUrl}/daily-quiz`,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OneSignal push failed (${res.status}): ${errText}`);
  }

  return true;
}
