"use client";

import React from "react";
import { Bot } from "lucide-react";
import type { SubjectCapsule } from "@/lib/data/types";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

export function CapsulesClient({ capsules }: { capsules: SubjectCapsule[] }) {
  const { lang, openAskDrawer } = useAppPreferences();

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {capsules.map((cap) => (
        <section
          key={cap.subject}
          className="rounded-3xl border border-[#e7e1d6] bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900/95"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-800 dark:text-amber-300">
              {cap.subject}
            </span>
            <button
              type="button"
              onClick={() =>
                openAskDrawer({
                  initialQuery: `Give me 5 practice SSC questions on ${cap.subject} (${cap.title_en})`,
                  mode: "mini_quiz",
                  autoSend: true,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-600 dark:bg-amber-500 dark:text-slate-950"
            >
              <Bot className="h-3.5 w-3.5" /> Practice with AI
            </button>
          </div>

          <h2 className="mt-3 font-display text-base font-extrabold text-slate-900 dark:text-white">
            {lang === "HI" ? cap.title_hi : cap.title_en}
          </h2>

          <ul className="mt-4 space-y-2.5">
            {cap.items.map((item, idx) => (
              <li
                key={idx}
                className="rounded-2xl border border-[#efeae1] bg-[#faf8f5] p-3.5 text-sm dark:border-slate-800 dark:bg-slate-800/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {lang === "HI" ? item.prompt_hi : item.prompt_en}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-[#e7e1d6] dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
                    {item.tag}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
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
