import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Bot,
  Calculator,
  FileDown,
  Flame,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  getDailyArticles,
  getDailySubjectCapsules,
  getExamAlerts,
} from "@/lib/data/repository";
import { DigestListClient } from "@/components/digest/DigestListClient";

export const revalidate = 1800;

export default async function HomePage() {
  const [{ articles, usingSampleData }, capsules, alerts] = await Promise.all([
    getDailyArticles(),
    Promise.resolve(getDailySubjectCapsules()),
    getExamAlerts(),
  ]);

  const currentMonth = new Date().toISOString().slice(0, 7);

  return (
    <div className="space-y-8">
      {/* Mobile-First Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950 p-6 text-white shadow-lg sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>100% Free Access • SSC CGL, CHSL, MTS, CPO, Steno & GD</span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
          Finish Today&apos;s SSC Current Affairs &amp; 10 MCQs in 5 Minutes.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Crisp bilingual exam briefs with auto-linked Static GK, instant doubt solving with{" "}
          <strong className="text-amber-300">Ask Chanakya</strong>, free monthly revision PDFs, and daily streaks — zero paywalls.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/daily-quiz"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Target className="h-4 w-4" />
            <span>Start Daily 10 Quiz</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/ask-chanakya"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            <Bot className="h-4 w-4 text-amber-300" />
            <span>Ask Chanakya AI</span>
          </Link>
          <a
            href={`/api/monthly-pdf?month=${currentMonth}`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <FileDown className="h-4 w-4 text-emerald-400" />
            <span>Free Monthly PDF</span>
          </a>
        </div>
      </section>

      {/* Quick Action Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/capsules"
          className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <Layers className="h-5 w-5 text-amber-500" />
          <h2 className="mt-2 text-sm font-bold">Subject Capsules</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Vocab, Quant, Reasoning &amp; Computer
          </p>
        </Link>

        <Link
          href="/pyq-bank"
          className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <BookOpen className="h-5 w-5 text-emerald-500" />
          <h2 className="mt-2 text-sm font-bold">PYQ Bank</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Searchable topic-wise SSC PYQs
          </p>
        </Link>

        <Link
          href="/analytics"
          className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <TrendingUp className="h-5 w-5 text-sky-500" />
          <h2 className="mt-2 text-sm font-bold">Weak-Topic Stats</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Track accuracy &amp; revise with AI
          </p>
        </Link>

        <Link
          href="/leaderboard"
          className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <Flame className="h-5 w-5 text-orange-500" />
          <h2 className="mt-2 text-sm font-bold">Weekly Rank</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Streaks, XP &amp; 7-Day Freeze
          </p>
        </Link>
      </section>

      {/* Today's Digest */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Daily Current Affairs &amp; Static GK Hub
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Toggle EN / HI in the top bar for instant bilingual study notes
            </p>
          </div>
          <Link
            href="/current-affairs"
            className="text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
          >
            View All &amp; PDFs →
          </Link>
        </div>

        <DigestListClient
          articles={articles.slice(0, 6)}
          usingSampleData={usingSampleData}
        />
      </section>

      {/* Daily Capsules Preview + Micro-Tools & Alerts */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Today&apos;s Subject Capsules</h2>
            <Link
              href="/capsules"
              className="text-xs font-semibold text-amber-600 dark:text-amber-400"
            >
              Open Capsules →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {capsules.map((cap) => (
              <div
                key={cap.subject}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70"
              >
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  {cap.subject}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {cap.items.length} rapid items
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold">Free Browser-Based SSC Tools</h2>
            <div className="mt-3 grid gap-2.5">
              <Link
                href="/tools/ssc-photo-signature-resizer"
                className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold hover:border-amber-400 dark:border-slate-700"
              >
                <ImageIcon className="h-4 w-4 text-amber-500" />
                <span>SSC Photo &amp; Signature Resizer (Zero Upload)</span>
              </Link>
              <Link
                href="/tools/ssc-age-calculator"
                className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold hover:border-amber-400 dark:border-slate-700"
              >
                <Calculator className="h-4 w-4 text-emerald-500" />
                <span>SSC Age Eligibility Calculator (CGL/CHSL/MTS/CPO/GD)</span>
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-1.5 text-base font-bold">
                <Bell className="h-4 w-4 text-amber-500" /> Exam Alerts Radar
              </h2>
              <Link
                href="/exam-alerts"
                className="text-xs font-semibold text-amber-600 dark:text-amber-400"
              >
                Timeline →
              </Link>
            </div>
            <ul className="mt-3 space-y-2 text-xs">
              {alerts.slice(0, 3).map((alert) => (
                <li
                  key={alert.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/70"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-100">
                    {alert.exam_name}: {alert.title}
                  </span>
                  <span className="shrink-0 rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                    {alert.event_type}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
