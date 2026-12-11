import type { MetadataRoute } from "next";
import { getServerEnv } from "@/lib/env";
import { getDailyArticles } from "@/lib/data/repository";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const { articles } = await getDailyArticles();

  const staticRoutes = [
    "",
    "/current-affairs",
    "/daily-quiz",
    "/ask-chanakya",
    "/capsules",
    "/pyq-bank",
    "/exam-alerts",
    "/tools",
    "/tools/ssc-photo-signature-resizer",
    "/tools/ssc-age-calculator",
    "/analytics",
    "/leaderboard",
    "/privacy",
    "/terms",
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: route === "" ? 1.0 : 0.8,
  }));

  const uniqueDates = Array.from(new Set(articles.map((a) => a.publish_date)));
  const dailyDateRoutes = uniqueDates.map((d) => ({
    url: `${siteUrl}/current-affairs/${formatDateSlug(d)}`,
    lastModified: new Date(d),
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  const uniqueMonths = Array.from(
    new Set(articles.map((a) => a.publish_date.slice(0, 7)))
  );
  const monthlyRoutes = uniqueMonths.map((ym) => ({
    url: `${siteUrl}/current-affairs/${formatMonthSlug(ym)}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  return [...staticRoutes, ...dailyDateRoutes, ...monthlyRoutes];
}

function formatDateSlug(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const months = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
  ];
  return `${String(d).padStart(2, "0")}-${months[(m - 1) % 12]}-${y}-ssc-notes`;
}

function formatMonthSlug(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const months = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
  ];
  return `${months[(m - 1) % 12]}-${y}-pdf-and-mcqs`;
}
