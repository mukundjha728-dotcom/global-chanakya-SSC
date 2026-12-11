"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toPng } from "html-to-image";
import {
  Bot,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import type { QuestionRecord } from "@/lib/data/types";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

export function DailyQuizClient({
  questions,
  quizDate,
  quizType = "daily_10",
}: {
  questions: QuestionRecord[];
  quizDate: string;
  quizType?: "daily_10" | "capsule" | "topic_practice";
}) {
  const { lang, openAskDrawer, profile, refreshProfile } = useAppPreferences();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submittedResult, setSubmittedResult] = useState<{
    score: number;
    totalQuestions: number;
    accuracy: number;
    savedToProfile: boolean;
    gamification?: {
      currentStreak: number;
      xpEarned: number;
      unlockedFreeze: boolean;
    };
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const scorecardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (submittedResult) return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [submittedResult]);

  const currentQ = questions[currentIdx];
  if (!currentQ) {
    return (
      <div className="rounded-2xl border border-[#e7e1d6] bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        No quiz questions available yet.
      </div>
    );
  }

  const selectedOption = answers[currentQ.id];
  const hasAnsweredCurrent = selectedOption !== undefined;
  const qText = lang === "HI" ? currentQ.question_hi : currentQ.question_en;
  const options =
    lang === "HI" ? currentQ.options_json.hi : currentQ.options_json.en;
  const explanation =
    lang === "HI" ? currentQ.explanation_hi : currentQ.explanation_en;

  const handleSelectOption = (optIdx: number) => {
    if (hasAnsweredCurrent || submittedResult) return;
    setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }));
  };

  const handleFinishQuiz = async () => {
    setSubmitting(true);
    try {
      const payload = {
        quizDate,
        quizType,
        timeTakenSec: Math.max(1, elapsedSec),
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedIndex: answers[q.id] ?? 0,
        })),
      };
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setSubmittedResult(data);
      if (data.savedToProfile) {
        void refreshProfile();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadScorecard = async () => {
    if (!scorecardRef.current) return;
    const dataUrl = await toPng(scorecardRef.current, { pixelRatio: 2 });
    const link = document.createElement("a");
    link.download = `globalchhanakya-score-${quizDate}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handleShareScorecard = async () => {
    if (!submittedResult) return;
    const text = `I scored ${submittedResult.score}/${submittedResult.totalQuestions} (${submittedResult.accuracy}%) in today's GlobalChhanakya SSC Daily 10 Challenge!`;
    if (navigator.share) {
      await navigator.share({
        title: "GlobalChhanakya Daily 10 Scorecard",
        text,
        url: window.location.href,
      });
    } else {
      await navigator.clipboard?.writeText(`${text} ${window.location.href}`);
    }
  };

  if (submittedResult) {
    const streakCount =
      submittedResult.gamification?.currentStreak ??
      profile?.current_streak ??
      1;
    return (
      <div className="space-y-5">
        {/* Studio-Grade Shareable Scorecard */}
        <div
          ref={scorecardRef}
          className="relative mx-auto max-w-md overflow-hidden rounded-3xl border border-amber-500/30 bg-[#0b1221] bg-gradient-to-br from-[#0b1221] via-[#131d35] to-[#422006] p-6 text-white shadow-2xl"
        >
          <div
            aria-hidden="true"
            className="bg-grid-pattern-dark pointer-events-none absolute inset-0"
          />
          <div className="relative">
            <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">
              <Sparkles className="h-3 w-3" /> Daily 10 Challenge
            </span>
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              {quizDate}
            </span>
          </div>

          <div className="my-7 text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 ring-1 ring-amber-400/40">
              <Trophy className="h-8 w-8 text-amber-400" />
            </div>
            <div className="font-display text-5xl font-extrabold tracking-tight tabular-nums">
              {submittedResult.score}
              <span className="text-2xl font-bold text-slate-400">
                /{submittedResult.totalQuestions}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              Accuracy:{" "}
              <strong className="font-mono text-white tabular-nums">
                {submittedResult.accuracy}%
              </strong>{" "}
              &bull; Time:{" "}
              <span className="font-mono tabular-nums">{elapsedSec}s</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-center backdrop-blur">
            <div>
              <div className="flex items-center justify-center gap-1 font-display text-xl font-extrabold text-amber-400 tabular-nums">
                <Flame className="h-4 w-4" /> {streakCount}d
              </div>
              <div className="text-[11px] font-medium text-slate-300">
                Current Streak
              </div>
            </div>
            <div>
              <div className="font-display text-xl font-extrabold text-emerald-400 tabular-nums">
                +{submittedResult.gamification?.xpEarned ?? submittedResult.score * 10 + 20} XP
              </div>
              <div className="text-[11px] font-medium text-slate-300">
                Earned Today
              </div>
            </div>
          </div>

          {submittedResult.gamification?.unlockedFreeze && (
            <div className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-500/20 px-3 py-2 text-center text-xs font-bold text-emerald-200">
              7-Day Milestone Reached! +1 Streak Freeze Unlocked
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-3.5 text-[11px] text-slate-300">
            <span className="font-display font-bold tracking-tight text-amber-300">
              GlobalChhanakya
            </span>
            <span>Free SSC &amp; Govt Exam Prep</span>
          </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadScorecard}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400"
          >
            <Download className="h-4 w-4" /> Save Scorecard PNG
          </button>
          <button
            type="button"
            onClick={handleShareScorecard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e7e1d6] bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <Share2 className="h-4 w-4" /> Share
          </button>
          <button
            type="button"
            onClick={() => {
              setAnswers({});
              setCurrentIdx(0);
              setElapsedSec(0);
              setSubmittedResult(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e7e1d6] bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <RotateCcw className="h-4 w-4" /> Retry
          </button>
        </div>

        {!submittedResult.savedToProfile && (
          <div className="mx-auto max-w-md rounded-2xl border border-amber-300/80 bg-amber-50 p-4 text-center text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            Sign in free with Google or Email to save your streak, unlock 7-day Streak Freezes, and view Weak-Topic Analytics.{" "}
            <Link href="/auth" className="font-extrabold underline">
              Sign in now
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#e7e1d6] bg-white p-5 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mb-4 flex items-center justify-between text-xs font-bold">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
            {currentIdx + 1} / {questions.length}
          </span>
          <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-700 dark:text-amber-300">
            {currentQ.subject}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-mono text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
          <Clock className="h-3.5 w-3.5 text-amber-500" /> {elapsedSec}s
        </span>
      </div>

      {/* Step progress bar */}
      <div className="mb-6 grid grid-cols-10 gap-1">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIdx;
          const isDone = answers[q.id] !== undefined;
          return (
            <span
              key={q.id}
              className={`h-1.5 rounded-full transition-all ${
                isCurrent
                  ? "bg-amber-500"
                  : isDone
                    ? "bg-emerald-500/80"
                    : "bg-slate-200 dark:bg-slate-800"
              }`}
            />
          );
        })}
      </div>

      <h3 className="font-display text-lg font-bold leading-relaxed text-slate-900 dark:text-white">
        {qText}
      </h3>

      <div className="mt-5 space-y-2.5">
        {options.map((opt, idx) => {
          const isPicked = selectedOption === idx;
          const isCorrect = idx === currentQ.correct_index;
          const letter = String.fromCharCode(65 + idx);

          let styleClass =
            "border-[#e7e1d6] bg-[#faf8f5]/60 text-slate-800 hover:border-amber-400 hover:bg-amber-50/40 dark:border-slate-700/90 dark:bg-slate-800/60 dark:text-slate-100 dark:hover:border-amber-500";
          let keycapClass =
            "bg-white border-[#e7e1d6] text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300";

          if (hasAnsweredCurrent) {
            if (isCorrect) {
              styleClass =
                "border-emerald-500 bg-emerald-50/90 text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-100";
              keycapClass =
                "bg-emerald-500 border-emerald-500 text-white";
            } else if (isPicked) {
              styleClass =
                "border-rose-500 bg-rose-50/90 text-rose-950 dark:bg-rose-950/50 dark:text-rose-100";
              keycapClass =
                "bg-rose-500 border-rose-500 text-white";
            } else {
              styleClass =
                "border-slate-200 bg-slate-50 opacity-55 dark:border-slate-800 dark:bg-slate-900";
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={hasAnsweredCurrent}
              onClick={() => handleSelectOption(idx)}
              className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition ${styleClass}`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${keycapClass}`}
                >
                  {letter}
                </span>
                <span className="leading-snug">{opt}</span>
              </span>
              {hasAnsweredCurrent && isCorrect && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {hasAnsweredCurrent && isPicked && !isCorrect && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {hasAnsweredCurrent && (
        <div className="mt-5 rounded-2xl border border-[#e7e1d6] border-l-4 border-l-amber-500 bg-[#faf8f5] p-4 text-sm dark:border-slate-800 dark:border-l-amber-400 dark:bg-slate-800/60">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Solution &amp; Key Takeaway
          </p>
          <p className="mt-1.5 leading-relaxed text-slate-700 dark:text-slate-200">
            {explanation}
          </p>

          {selectedOption !== currentQ.correct_index && (
            <button
              type="button"
              onClick={() =>
                openAskDrawer({
                  initialQuery:
                    "Why is my selected option wrong, and how do I remember the right answer quickly?",
                  mode: "doubt",
                  autoSend: true,
                  context: {
                    questionText: qText,
                    selectedOption: options[selectedOption],
                    correctOption: options[currentQ.correct_index],
                  },
                })
              }
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-600 dark:bg-amber-500 dark:text-slate-950"
            >
              <Bot className="h-3.5 w-3.5" /> Ask Chanakya why
            </button>
          )}
        </div>
      )}

      <div className="mt-6 flex items-center justify-between border-t border-[#efeae1] pt-4 dark:border-slate-800">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          className="rounded-xl border border-[#e7e1d6] px-4 py-2 text-xs font-bold text-slate-600 transition hover:border-slate-400 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
        >
          Previous
        </button>

        {currentIdx < questions.length - 1 ? (
          <button
            type="button"
            disabled={!hasAnsweredCurrent}
            onClick={() => setCurrentIdx((i) => i + 1)}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-40 dark:bg-amber-500 dark:text-slate-950"
          >
            Next Question &rarr;
          </button>
        ) : (
          <button
            type="button"
            disabled={!hasAnsweredCurrent || submitting}
            onClick={handleFinishQuiz}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm transition hover:brightness-105 disabled:opacity-40"
          >
            {submitting ? "Submitting..." : "Finish & View Scorecard"}
          </button>
        )}
      </div>
    </div>
  );
}
