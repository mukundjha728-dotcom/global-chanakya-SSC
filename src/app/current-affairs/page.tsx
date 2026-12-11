import type { Metadata } from "next";
import Link from "next/link";
import { FileDown } from "lucide-react";
import { getDailyArticles } from "@/lib/data/repository";
import { DigestListClient } from "@/components/digest/DigestListClient";

export const metadata: Metadata = {
  title: "Daily SSC Current Affairs & Static GK Digest",
  description:
    "Exam-oriented bilingual SSC Current Affairs notes with auto-connected Static GK and free monthly revision PDFs.",
};

export const revalidate = 1800;

export default async function CurrentAffairsPage() {
  const { articles, usingSampleData } = await getDailyArticles();
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const monthNames = [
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
  const monthHubSlug = `${monthNames[now.getUTCMonth()]}-${now.getUTCFullYear()}-pdf-and-mcqs`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Daily Current Affairs &amp; Static GK
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            8–12 crisp exam briefs daily with bilingual toggle and source verification
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/current-affairs/${monthHubSlug}`}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            Monthly Hub
          </Link>
          <a
            href={`/api/monthly-pdf?month=${currentMonth}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Download {currentMonth} PDF</span>
          </a>
        </div>
      </div>

      <DigestListClient articles={articles} usingSampleData={usingSampleData} />
    </div>
  );
}
