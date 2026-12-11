"use client";

import React, { useState } from "react";
import { AlertTriangle, BookMarked, Bot, Check, ExternalLink } from "lucide-react";
import type { DailyArticleRecord } from "@/lib/data/types";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

const CATEGORY_STYLES: Record<string, string> = {
  National: "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30",
  International: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
  "Economy & Banking": "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  Appointments: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30",
  "Awards & Honours": "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  Sports: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30",
  Defence: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  "Science & Tech": "bg-cyan-50 text-cyan-700 ring-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-500/30",
  "Government Schemes": "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30",
};

export function ArticleCard({ article }: { article: DailyArticleRecord }) {
  const { lang, openAskDrawer } = useAppPreferences();
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);

  const headline = lang === "HI" ? article.headline_hi : article.headline_en;
  const bullets =
    lang === "HI" ? article.bullets_json.hi : article.bullets_json.en;
  const staticFacts =
    lang === "HI"
      ? article.static_gk_json.facts_hi
      : article.static_gk_json.facts_en;

  const badgeStyle =
    CATEGORY_STYLES[article.category] ??
    "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30";

  const handleReportError = async () => {
    if (reported || reporting) return;
    setReporting(true);
    try {
      await fetch("/api/articles/report-error", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId: article.id }),
      });
      setReported(true);
    } finally {
      setReporting(false);
    }
  };

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-[#e7e1d6] bg-white p-5 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-amber-400/80 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-amber-500/50">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ring-1 ring-inset ${badgeStyle}`}
        >
          {article.category}
        </span>
        <span className="font-mono text-[11px] font-medium text-slate-400 tabular-nums">
          {article.publish_date}
        </span>
      </div>

      <h3 className="font-display text-lg font-bold leading-snug tracking-tight text-slate-900 dark:text-white">
        {headline}
      </h3>

      <ul className="mt-3.5 space-y-2 text-[14px] leading-relaxed text-slate-700 dark:text-slate-300">
        {bullets.map((bullet, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      {/* Static GK Auto-Connector */}
      <div className="mt-4 rounded-xl border border-teal-200/80 border-l-4 border-l-teal-500 bg-teal-50/50 p-3.5 dark:border-teal-900/60 dark:border-l-teal-400 dark:bg-teal-950/25">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-800 dark:text-teal-300">
          <BookMarked className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
          <span>Static GK Connector &bull; {article.static_gk_json.topic}</span>
        </div>
        <ul className="space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {staticFacts.map((fact, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-bold text-teal-600 dark:text-teal-400">&rsaquo;</span>
              <span>{fact}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#efeae1] pt-3.5 dark:border-slate-800">
        <div className="flex items-center gap-3 text-xs">
          <a
            href={article.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <span>{article.source_name}</span>
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={handleReportError}
            disabled={reported || reporting}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition hover:text-rose-500 disabled:text-emerald-600 dark:disabled:text-emerald-400"
          >
            {reported ? (
              <>
                <Check className="h-3.5 w-3.5" /> Flagged
              </>
            ) : (
              <>
                <AlertTriangle className="h-3.5 w-3.5" /> Report Error
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            openAskDrawer({
              initialQuery: `Explain probable SSC exam angles and give 2 MCQs from: "${headline}"`,
              mode: "news_analysis",
              autoSend: true,
              context: {
                articleHeadline: headline,
                articleBullets: bullets,
              },
            })
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          <Bot className="h-3.5 w-3.5" />
          <span>Ask Chanakya about this</span>
        </button>
      </div>
    </article>
  );
}
