"use client";

import React, { useMemo, useState } from "react";
import { Bot, Search } from "lucide-react";
import type { QuestionRecord } from "@/lib/data/types";
import { QUESTION_SUBJECTS } from "@/lib/schemas/content";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

export function PyqBankClient({ questions }: { questions: QuestionRecord[] }) {
  const { lang, openAskDrawer } = useAppPreferences();
  const [subject, setSubject] = useState<string>("ALL");
  const [search, setSearch] = useState("");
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
        (q.exam_tag ?? "").toLowerCase().includes(needle)
      );
    });
  }, [questions, subject, search]);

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
            className="w-full rounded-2xl border border-[#e7e1d6] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-2xl border border-[#e7e1d6] bg-white px-4 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Subjects</option>
          {QUESTION_SUBJECTS.map((subj) => (
            <option key={subj} value={subj}>
              {subj}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3.5">
        {filtered.map((q) => {
          const isOpen = Boolean(revealed[q.id]);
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
                {opts.map((opt, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
                      isOpen && idx === q.correct_index
                        ? "border-emerald-500 bg-emerald-50 font-bold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                        : "border-[#efeae1] bg-[#faf8f5] text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300"
                    }`}
                  >
                    <span className="mr-1.5 font-mono font-bold">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt}
                  </div>
                ))}
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#efeae1] pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    setRevealed((prev) => ({ ...prev, [q.id]: !isOpen }))
                  }
                  className="text-xs font-bold text-slate-800 hover:text-amber-600 dark:text-slate-200"
                >
                  {isOpen ? "Hide Answer" : "Show Answer & Explanation"}
                </button>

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
    </div>
  );
}
