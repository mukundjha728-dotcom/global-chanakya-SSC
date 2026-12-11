import { runDailyContentPipeline } from "@/lib/pipeline/run-daily";

async function main() {
  const summary = await runDailyContentPipeline();
  console.log("Daily pipeline complete:", JSON.stringify(summary, null, 2));

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const cronSecret = process.env.CRON_SECRET;

  if (siteUrl && cronSecret && !siteUrl.includes("localhost")) {
    const res = await fetch(`${siteUrl}/api/revalidate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cronSecret}` },
    });
    console.log("ISR revalidate status:", res.status, await res.text());
  }
}

main().catch((err) => {
  console.error("Daily cron script failed:", err);
  process.exit(1);
});
