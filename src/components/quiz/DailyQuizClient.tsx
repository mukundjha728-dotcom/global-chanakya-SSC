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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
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
      <div className="space-y-4">
        {/* Shareable Scorecard optimized for WhatsApp Status & Instagram Stories */}
        <div
          ref={scorecardRef}
          className="mx-auto max-w-md rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950 p-6 text-white shadow-xl"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
              Daily 10 Challenge
            </span>
            <span className="text-xs text-slate-300">{quizDate}</span>
          </div>

          <div className="my-6 text-center">
            <Trophy className="mx-auto mb-2 h-10 w-10 text-amber-400" />
            <div className="text-4xl font-extrabold">
              {submittedResult.score} / {submittedResult.totalQuestions}
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Accuracy: <strong className="text-white">{submittedResult.accuracy}%</strong> • Time: {elapsedSec}s
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white/10 p-3 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-lg font-bold text-amber-400">
                <Flame className="h-4 w-4" /> {streakCount}d
              </div>
              <div className="text-[11px] text-slate-300">Current Streak</div>
            </div>
            <div>
              <div className="text-lg font-bold text-emerald-400">
                +{submittedResult.gamification?.xpEarned ?? submittedResult.score * 10 + 20} XP
              </div>
              <div className="text-[11px] text-slate-300">Earned Today</div>
            </div>
          </div>

          {submittedResult.gamification?.unlockedFreeze && (
            <div className="mt-3 rounded-xl bg-emerald-500/20 px-3 py-2 text-center text-xs font-semibold text-emerald-200">
              7-Day Milestone Reached! +1 Streak Freeze Unlocked
            </div>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-slate-400">
            <span className="font-semibold text-amber-300">GlobalChhanakya</span>
            <span>Free SSC & Govt Exam Prep</span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={handleDownloadScorecard}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            <Download className="h-4 w-4" /> Save Scorecard PNG
          </button>
          <button
            type="button"
            onClick={handleShareScorecard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <RotateCcw className="h-4 w-4" /> Retry
          </button>
        </div>

        {!submittedResult.savedToProfile && (
          <div className="mx-auto max-w-md rounded-2xl border border-amber-300 bg-amber-50 p-4 text-center text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            Sign in free with Google or Email to save your streak, unlock 7-day Streak Freezes, and view your Weak-Topic Analytics.{" "}
            <Link href="/auth" className="font-bold underline">
              Sign in now
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span>
          Question {currentIdx + 1} of {questions.length} •{" "}
          <span className="text-amber-600 dark:text-amber-400">
            {currentQ.subject}
          </span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" /> {elapsedSec}s
        </span>
      </div>

      {/* Progress bar */}
      <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full bg-amber-500 transition-all"
          style={{
            width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%`,
          }}
        />
      </div>

      <h3 className="text-base font-bold leading-relaxed text-slate-900 dark:text-white">
        {qText}
      </h3>

      <div className="mt-4 space-y-2.5">
        {options.map((opt, idx) => {
          const isPicked = selectedOption === idx;
          const isCorrect = idx === currentQ.correct_index;

          let styleClass =
            "border-slate-200 bg-white text-slate-800 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100";
          if (hasAnsweredCurrent) {
            if (isCorrect) {
              styleClass =
                "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
            } else if (isPicked) {
              styleClass =
                "border-red-500 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200";
            } else {
              styleClass =
                "border-slate-200 bg-slate-50 opacity-60 dark:border-slate-800 dark:bg-slate-900";
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={hasAnsweredCurrent}
              onClick={() => handleSelectOption(idx)}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${styleClass}`}
            >
              <span>
                <span className="mr-2 font-bold">
                  {String.fromCharCode(65 + idx)}.
                </span>
                {opt}
              </span>
              {hasAnsweredCurrent && isCorrect && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              )}
              {hasAnsweredCurrent && isPicked && !isCorrect && (
                <XCircle className="h-4 w-4 shrink-0 text-red-600" />
              )}
            </button>
          );
        })}
      </div>

      {hasAnsweredCurrent && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm dark:border-slate-700 dark:bg-slate-800/60">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Explanation
          </p>
          <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
            {explanation}
          </p>

          {selectedOption !== currentQ.correct_index && (
            <button
              type="button"
              onClick={() =>
                openAskDrawer({
                  initialQuery: "Why is my selected option wrong, and how do I remember the right answer quickly?",
                  mode: "doubt",
                  context: {
                    questionText: qText,
                    selectedOption: options[selectedOption],
                    correctOption: options[currentQ.correct_index],
                  },
                })
              }
              className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
            >
              <Bot className="h-3.5 w-3.5" /> Ask Chanakya why
            </button>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
        >
          Previous
        </button>

        {currentIdx < questions.length - 1 ? (
          <button
            type="button"
            disabled={!hasAnsweredCurrent}
            onClick={() => setCurrentIdx((i) => i + 1)}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 dark:bg-amber-500 dark:text-slate-950"
          >
            Next Question
          </button>
        ) : (
          <button
            type="button"
            disabled={!hasAnsweredCurrent || submitting}
            onClick={handleFinishQuiz}
            className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
          >
            {submitting ? "Submitting..." : "Finish & View Scorecard"}
          </button>
        )}
      </div>
    </div>
  );
}
