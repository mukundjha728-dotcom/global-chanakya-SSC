import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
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
    <div className="space-y-9">
      {/* Editorial Command Hero (adaptive Light & Dark contrast) */}
      <section className="relative overflow-hidden rounded-3xl border border-[#e7e1d6] bg-gradient-to-br from-white via-[#fffcf5] to-amber-50 p-6 text-slate-900 shadow-lg sm:p-8 dark:border-amber-500/25 dark:bg-[#0b1221] dark:from-[#0b1221] dark:via-[#131e36] dark:to-[#3f2008] dark:text-white">
        <div
          aria-hidden="true"
          className="bg-grid-pattern pointer-events-none absolute inset-0"
        />
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl dark:bg-amber-500/20" />

        <div className="relative grid gap-6 lg:grid-cols-[1.4fr_0.9fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100/80 px-3 py-1 text-xs font-bold tracking-wide text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              <span>100% Free Forever &bull; CGL &bull; CHSL &bull; MTS &bull; CPO &bull; GD</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-950 sm:text-4xl lg:text-[42px] dark:text-white">
              Crack SSC Daily Prep in{" "}
              <span className="bg-gradient-to-r from-amber-600 via-orange-500 to-amber-500 bg-clip-text text-transparent dark:from-amber-300 dark:via-amber-400 dark:to-orange-400">
                5 Crisp Minutes.
              </span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Automated bilingual Current Affairs with Static GK links, instant short tricks from{" "}
              <strong className="font-bold text-amber-700 dark:text-amber-300">Ask Chanakya</strong>, free Monthly Revision PDFs, and daily habit streaks — zero paywalls.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/daily-quiz"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-md transition hover:brightness-105"
              >
                <Target className="h-4 w-4" />
                <span>Start Daily 10 Quiz</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/ask-chanakya"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-2xs transition hover:border-amber-500 dark:border-white/20 dark:bg-white/10 dark:text-white dark:backdrop-blur dark:hover:bg-white/20"
              >
                <Bot className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                <span>Ask Chanakya AI</span>
              </Link>
              <a
                href={`/api/monthly-pdf?month=${currentMonth}`}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20"
              >
                <FileDown className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Monthly PDF</span>
              </a>
            </div>
          </div>

          {/* Morning Habit Card */}
          <div className="rounded-2xl border border-[#e7e1d6] bg-white/90 p-5 shadow-xs backdrop-blur-md dark:border-white/12 dark:bg-white/6">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Your 5-Min Morning Routine
            </div>
            <ul className="mt-3.5 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    1. Scan {articles.length} Exam Briefs
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Bilingual notes + auto-linked Static GK facts
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    2. Solve Daily 10 MCQs
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    No login wall — get instant scorecard &amp; XP
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    3. Protect 7-Day Streak
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Unlock Streak Freezes &amp; clear doubts via AI
                  </div>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Bento Quick Action Cards */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <Link
          href="/capsules"
          className="group rounded-2xl border border-[#e7e1d6] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Layers className="h-4.5 w-4.5" />
          </span>
          <h2 className="mt-3 font-display text-sm font-extrabold">Subject Capsules</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Vocab, Quant, Reasoning &amp; Computer
          </p>
        </Link>

        <Link
          href="/pyq-bank"
          className="group rounded-2xl border border-[#e7e1d6] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <BookOpen className="h-4.5 w-4.5" />
          </span>
          <h2 className="mt-3 font-display text-sm font-extrabold">PYQ Bank</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Searchable topic-wise SSC PYQs
          </p>
        </Link>

        <Link
          href="/analytics"
          className="group rounded-2xl border border-[#e7e1d6] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-sky-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <TrendingUp className="h-4.5 w-4.5" />
          </span>
          <h2 className="mt-3 font-display text-sm font-extrabold">Weak-Topic Stats</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Track accuracy &amp; revise with AI
          </p>
        </Link>

        <Link
          href="/leaderboard"
          className="group rounded-2xl border border-[#e7e1d6] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-orange-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400">
            <Flame className="h-4.5 w-4.5" />
          </span>
          <h2 className="mt-3 font-display text-sm font-extrabold">Weekly Rank</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Streaks, XP &amp; 7-Day Freeze
          </p>
        </Link>
      </section>

      {/* Today's Digest */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Automated Daily Digest
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-tight">
              Current Affairs &amp; Static GK Hub
            </h2>
          </div>
          <Link
            href="/current-affairs"
            className="inline-flex items-center gap-1 rounded-full border border-[#e7e1d6] bg-white px-3.5 py-1.5 text-xs font-bold text-slate-800 transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>View All &amp; PDFs</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <DigestListClient
          articles={articles.slice(0, 6)}
          usingSampleData={usingSampleData}
        />
      </section>

      {/* Daily Capsules + Tools & Exam Radar */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="rounded-3xl border border-[#e7e1d6] bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold">
              Today&apos;s Subject Capsules
            </h2>
            <Link
              href="/capsules"
              className="text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
            >
              Open Capsules &rarr;
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {capsules.map((cap) => (
              <Link
                key={cap.subject}
                href="/capsules"
                className="flex items-center justify-between rounded-2xl border border-[#efeae1] bg-[#faf8f5] px-4 py-3 text-xs transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-800/70"
              >
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {cap.subject}
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 font-mono font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                  {cap.items.length} items
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-3xl border border-[#e7e1d6] bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-lg font-extrabold">
              Free Browser-Based SSC Tools
            </h2>
            <div className="mt-3.5 grid gap-2.5">
              <Link
                href="/tools/ssc-photo-signature-resizer"
                className="flex items-center gap-3 rounded-2xl border border-[#efeae1] bg-[#faf8f5] px-4 py-3 text-sm font-bold transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-800/70"
              >
                <ImageIcon className="h-4.5 w-4.5 text-amber-500" />
                <span>SSC Photo &amp; Signature Resizer</span>
              </Link>
              <Link
                href="/tools/ssc-age-calculator"
                className="flex items-center gap-3 rounded-2xl border border-[#efeae1] bg-[#faf8f5] px-4 py-3 text-sm font-bold transition hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-800/70"
              >
                <Calculator className="h-4.5 w-4.5 text-emerald-500" />
                <span>SSC Age Eligibility Calculator</span>
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-[#e7e1d6] bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-extrabold">
                <Bell className="h-4.5 w-4.5 text-amber-500" /> Exam Alerts Radar
              </h2>
              <Link
                href="/exam-alerts"
                className="text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
              >
                Timeline &rarr;
              </Link>
            </div>
            <ul className="mt-3.5 space-y-2 text-xs">
              {alerts.slice(0, 3).map((alert) => (
                <li
                  key={alert.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#efeae1] bg-[#faf8f5] px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/70"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {alert.exam_name}: {alert.title}
                  </span>
                  <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-700 dark:text-amber-300">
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
