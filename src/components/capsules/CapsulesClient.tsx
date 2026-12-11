"use client";

import React from "react";
import { Bot } from "lucide-react";
import type { SubjectCapsule } from "@/lib/data/types";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

export function CapsulesClient({ capsules }: { capsules: SubjectCapsule[] }) {
  const { lang, openAskDrawer } = useAppPreferences();

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {capsules.map((cap) => (
        <section
          key={cap.subject}
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300">
              {cap.subject}
            </span>
            <button
              type="button"
              onClick={() =>
                openAskDrawer({
                  initialQuery: `Give me 5 practice SSC questions on ${cap.subject} (${cap.title_en})`,
                  mode: "mini_quiz",
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
            >
              <Bot className="h-3.5 w-3.5" /> Practice with AI
            </button>
          </div>

          <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
            {lang === "HI" ? cap.title_hi : cap.title_en}
          </h2>

          <ul className="mt-3 space-y-2.5">
            {cap.items.map((item, idx) => (
              <li
                key={idx}
                className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {lang === "HI" ? item.prompt_hi : item.prompt_en}
                  </span>
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    {item.tag}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {lang === "HI" ? item.answer_hi : item.answer_en}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
