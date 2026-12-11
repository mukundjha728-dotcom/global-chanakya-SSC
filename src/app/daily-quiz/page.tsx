import type { Metadata } from "next";
import { getDailyQuizQuestions } from "@/lib/data/repository";
import { DailyQuizClient } from "@/components/quiz/DailyQuizClient";

export const metadata: Metadata = {
  title: "Daily 10 SSC Quiz Challenge (5-Minute Micro-Practice)",
  description:
    "Attempt today's 10 timed SSC Current Affairs & Static GK MCQs without login. Get instant bilingual explanations, streaks, and shareable scorecards.",
};

export const dynamic = "force-dynamic";

export default async function DailyQuizPage() {
  const { questions, quizDate, usingSampleData } = await getDailyQuizQuestions();

  const quizJsonLd = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    name: `GlobalChhanakya Daily 10 SSC Quiz (${quizDate})`,
    about: "SSC CGL, CHSL, MTS, CPO, GD Current Affairs & Static GK",
    educationalLevel: "Competitive Exam Preparation",
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(quizJsonLd) }}
      />

      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Daily 10 SSC Challenge
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Playable without login &bull; Bilingual EN/HI toggle in top bar &bull; Shareable scorecard at completion
        </p>
      </div>

      {usingSampleData && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Starter PYQ/Static GK quiz loaded. Live daily Current Affairs MCQs populate automatically once Supabase + daily cron run.
        </div>
      )}

      <DailyQuizClient questions={questions} quizDate={quizDate} quizType="daily_10" />
    </div>
  );
}
