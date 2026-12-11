"use client";

import React, { useState } from "react";
import { AlertTriangle, BookMarked, Bot, Check, ExternalLink } from "lucide-react";
import type { DailyArticleRecord } from "@/lib/data/types";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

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
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-700">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          {article.category}
        </span>
        <span className="text-[11px] text-slate-400">{article.publish_date}</span>
      </div>

      <h3 className="text-base font-bold leading-snug text-slate-900 dark:text-white">
        {headline}
      </h3>

      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {bullets.map((bullet, idx) => (
          <li key={idx}>{bullet}</li>
        ))}
      </ul>

      {/* Static GK Auto-Connector */}
      <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-700/80 dark:bg-slate-800/60">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-amber-300">
          <BookMarked className="h-3.5 w-3.5 text-amber-500" />
          <span>Static GK Link: {article.static_gk_json.topic}</span>
        </div>
        <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
          {staticFacts.map((fact, idx) => (
            <li key={idx}>• {fact}</li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <div className="flex items-center gap-3 text-xs">
          <a
            href={article.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <span>Source: {article.source_name}</span>
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={handleReportError}
            disabled={reported || reporting}
            className="inline-flex items-center gap-1 text-slate-400 hover:text-red-500 disabled:text-emerald-600"
          >
            {reported ? (
              <>
                <Check className="h-3 w-3" /> Reported
              </>
            ) : (
              <>
                <AlertTriangle className="h-3 w-3" /> Report Error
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
              context: {
                articleHeadline: headline,
                articleBullets: bullets,
              },
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          <Bot className="h-3.5 w-3.5" />
          <span>Ask Chanakya about this</span>
        </button>
      </div>
    </article>
  );
}
