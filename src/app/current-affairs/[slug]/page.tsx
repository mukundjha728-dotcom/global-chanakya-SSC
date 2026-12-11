import type { Metadata } from "next";
import Link from "next/link";
import { FileDown } from "lucide-react";
import {
  getArticleBySlug,
  getDailyArticles,
  getMonthlyArticlesAndQuestions,
} from "@/lib/data/repository";
import { getServerEnv } from "@/lib/env";
import { DigestListClient } from "@/components/digest/DigestListClient";
import { ArticleCard } from "@/components/digest/ArticleCard";

const MONTHS = [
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

function parseDailyDateSlug(slug: string): string | null {
  // Matches DD-month-YYYY-ssc-notes (e.g. 12-december-2026-ssc-notes)
  const match = slug.match(/^(\d{2})-([a-z]+)-(\d{4})-ssc-notes$/);
  if (!match) return null;
  const monthIdx = MONTHS.indexOf(match[2]);
  if (monthIdx === -1) return null;
  return `${match[3]}-${String(monthIdx + 1).padStart(2, "0")}-${match[1]}`;
}

function parseMonthlyHubSlug(slug: string): string | null {
  // Matches month-YYYY-pdf-and-mcqs (e.g. december-2026-pdf-and-mcqs)
  const match = slug.match(/^([a-z]+)-(\d{4})-pdf-and-mcqs$/);
  if (!match) return null;
  const monthIdx = MONTHS.indexOf(match[1]);
  if (monthIdx === -1) return null;
  return `${match[2]}-${String(monthIdx + 1).padStart(2, "0")}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");

  const dailyDate = parseDailyDateSlug(slug);
  if (dailyDate) {
    const title = `SSC Current Affairs Notes for ${dailyDate}`;
    return {
      title,
      description: `Bilingual daily SSC CGL, CHSL, MTS & CPO Current Affairs digest, Static GK links, and 10 MCQs for ${dailyDate}.`,
      alternates: { canonical: `${siteUrl}/current-affairs/${slug}` },
      openGraph: {
        title,
        images: [`${siteUrl}/api/og?title=${encodeURIComponent(title)}`],
      },
    };
  }

  const yearMonth = parseMonthlyHubSlug(slug);
  if (yearMonth) {
    const title = `SSC Monthly Current Affairs PDF & MCQs (${yearMonth})`;
    return {
      title,
      description: `Download free ${yearMonth} SSC Current Affairs revision PDF with Static GK and practice MCQs.`,
      alternates: { canonical: `${siteUrl}/current-affairs/${slug}` },
      openGraph: {
        title,
        images: [`${siteUrl}/api/og?title=${encodeURIComponent(title)}`],
      },
    };
  }

  const article = await getArticleBySlug(slug);
  const title = article?.headline_en || "SSC Current Affairs Brief";
  return {
    title,
    alternates: { canonical: `${siteUrl}/current-affairs/${slug}` },
  };
}

export default async function CurrentAffairsDynamicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dailyDate = parseDailyDateSlug(slug);
  const yearMonth = parseMonthlyHubSlug(slug);

  if (yearMonth) {
    const { articles, questions } = await getMonthlyArticlesAndQuestions(yearMonth);
    const faqJsonLd = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: `Is the ${yearMonth} GlobalChhanakya SSC Current Affairs PDF free?`,
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes, every monthly revision PDF and MCQ answer key on GlobalChhanakya is 100% free with no paywall.",
          },
        },
      ],
    };

    return (
      <div className="space-y-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h1 className="text-2xl font-extrabold">
              Monthly Compilation Hub ({yearMonth})
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {articles.length} Current Affairs briefs &bull; {questions.length} MCQs with Answer Keys
            </p>
          </div>
          <a
            href={`/api/monthly-pdf?month=${yearMonth}`}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <FileDown className="h-4 w-4" />
            <span>Download Free Revision PDF</span>
          </a>
        </div>

        <DigestListClient articles={articles} />
      </div>
    );
  }

  if (dailyDate) {
    const { articles, usingSampleData } = await getDailyArticles(dailyDate);
    const newsJsonLd = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: `SSC Current Affairs & Static GK Notes — ${dailyDate}`,
      datePublished: dailyDate,
      publisher: {
        "@type": "Organization",
        name: "GlobalChhanakya",
      },
    };

    return (
      <div className="space-y-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(newsJsonLd) }}
        />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">
            SSC Current Affairs — {dailyDate}
          </h1>
          <Link
            href="/daily-quiz"
            className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
          >
            Attempt Daily 10 Quiz →
          </Link>
        </div>
        <DigestListClient articles={articles} usingSampleData={usingSampleData} />
      </div>
    );
  }

  const singleArticle = await getArticleBySlug(slug);
  if (!singleArticle) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold">Digest Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-500">
          Browse today&apos;s latest Current Affairs &amp; Static GK briefs instead.
        </p>
        <Link
          href="/current-affairs"
          className="mt-4 inline-block rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950"
        >
          Go to Daily Digest
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link
        href="/current-affairs"
        className="inline-block text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
      >
        ← Back to Daily Digest
      </Link>
      <ArticleCard article={singleArticle} />
    </div>
  );
}
