"use client";

import React, { useMemo, useState } from "react";
import { Bot, CheckCircle2, RotateCcw, Search, XCircle } from "lucide-react";
import type { QuestionRecord } from "@/lib/data/types";
import { QUESTION_SUBJECTS } from "@/lib/schemas/content";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

export function PyqBankClient({ questions }: { questions: QuestionRecord[] }) {
  const { lang, openAskDrawer } = useAppPreferences();
  const [subject, setSubject] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (subject !== "ALL" && q.subject !== subject) return false;
      if (!needle) return true;
      return (
        q.question_en.toLowerCase().includes(needle) ||
        q.question_hi.toLowerCase().includes(needle) ||
        q.topic.toLowerCase().includes(needle) ||
        q.subject.toLowerCase().includes(needle) ||
        (q.exam_tag ?? "").toLowerCase().includes(needle)
      );
    });
  }, [questions, subject, search]);

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (selectedAnswers[questionId] !== undefined) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
    setRevealed((prev) => ({ ...prev, [questionId]: true }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PYQ topic, keyword, or exam tag (e.g. CGL, Article 280)..."
            className="w-full rounded-2xl border border-[#e7e1d6] bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-2xl border border-[#e7e1d6] bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="ALL">All Subjects ({questions.length})</option>
          {QUESTION_SUBJECTS.map((subj) => {
            const count = questions.filter((q) => q.subject === subj).length;
            return (
              <option key={subj} value={subj}>
                {subj} ({count})
              </option>
            );
          })}
        </select>
      </div>

      {/* Quick Subject Filter Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSubject("ALL")}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
            subject === "ALL"
              ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
              : "border border-[#e7e1d6] bg-white text-slate-600 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          }`}
        >
          All ({questions.length})
        </button>
        {QUESTION_SUBJECTS.map((subj) => {
          const count = questions.filter((q) => q.subject === subj).length;
          if (count === 0) return null;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => setSubject(subj)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                subject === subj
                  ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                  : "border border-[#e7e1d6] bg-white text-slate-600 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {subj} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#e7e1d6] bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="font-display text-base font-bold text-slate-900 dark:text-white">
            No matching questions found in the local bank
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Generate custom SSC PYQ-style practice questions immediately with Ask Chanakya, or reset your filters.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                openAskDrawer({
                  initialQuery: `Give me 5 SSC PYQ-style MCQs on: ${search.trim() || subject}`,
                  mode: "mini_quiz",
                  autoSend: true,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
            >
              <Bot className="h-4 w-4" />
              <span>Ask Chanakya for 5 MCQs</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubject("ALL");
                setSearch("");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e7e1d6] px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((q) => {
            const pickedIdx = selectedAnswers[q.id];
            const hasPicked = pickedIdx !== undefined;
            const isOpen = Boolean(revealed[q.id]) || hasPicked;
            const qText = lang === "HI" ? q.question_hi : q.question_en;
            const opts = lang === "HI" ? q.options_json.hi : q.options_json.en;
            const exp = lang === "HI" ? q.explanation_hi : q.explanation_en;

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[#e7e1d6] bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="rounded-full bg-amber-500/15 px-3 py-0.5 font-bold text-amber-800 dark:text-amber-300">
                    {q.subject} &bull; {q.topic}
                  </span>
                  <span className="font-mono text-slate-400">
                    {q.exam_tag || "SSC PYQ"} &bull; {q.difficulty}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold leading-relaxed text-slate-900 dark:text-white">
                  {qText}
                </h3>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {opts.map((opt, idx) => {
                    const isCorrect = idx === q.correct_index;
                    const isPicked = pickedIdx === idx;

                    let optClass =
                      "border-[#efeae1] bg-[#faf8f5] text-slate-700 hover:border-amber-400 hover:bg-amber-50/40 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-amber-500";
                    if (isOpen) {
                      if (isCorrect) {
                        optClass =
                          "border-emerald-500 bg-emerald-50 font-bold text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
                      } else if (isPicked) {
                        optClass =
                          "border-rose-500 bg-rose-50 font-bold text-rose-900 dark:bg-rose-950/50 dark:text-rose-200";
                      } else {
                        optClass =
                          "border-[#efeae1] bg-[#faf8f5] opacity-60 dark:border-slate-800 dark:bg-slate-800/40";
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={hasPicked}
                        onClick={() => handleSelectOption(q.id, idx)}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${optClass}`}
                      >
                        <span>
                          <span className="mr-1.5 font-mono font-bold">
                            {String.fromCharCode(65 + idx)}.
                          </span>
                          {opt}
                        </span>
                        {isOpen && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {isOpen && isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#efeae1] pt-3 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (hasPicked) {
                          setSelectedAnswers((prev) => {
                            const copy = { ...prev };
                            delete copy[q.id];
                            return copy;
                          });
                          setRevealed((prev) => ({ ...prev, [q.id]: false }));
                        } else {
                          setRevealed((prev) => ({ ...prev, [q.id]: !isOpen }));
                        }
                      }}
                      className="text-xs font-bold text-slate-800 hover:text-amber-600 dark:text-slate-200"
                    >
                      {hasPicked
                        ? "Try Again"
                        : isOpen
                          ? "Hide Answer"
                          : "Show Answer & Explanation"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openAskDrawer({
                        initialQuery: `Give me a short trick and 2 similar PYQs for: "${qText}"`,
                        mode: "pyq",
                        autoSend: true,
                        context: {
                          questionText: qText,
                          correctOption: opts[q.correct_index],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 dark:bg-amber-500 dark:text-slate-950"
                  >
                    <Bot className="h-3.5 w-3.5" /> Ask Chanakya
                  </button>
                </div>

                {isOpen && (
                  <p className="mt-3 rounded-xl border border-[#e7e1d6] border-l-4 border-l-emerald-500 bg-[#faf8f5] p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
                    {exp}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
