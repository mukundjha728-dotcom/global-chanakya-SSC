"use client";

import React, { useState } from "react";
import { ARTICLE_CATEGORIES } from "@/lib/schemas/content";
import type { DailyArticleRecord } from "@/lib/data/types";
import { ArticleCard } from "@/components/digest/ArticleCard";

export function DigestListClient({
  articles,
  usingSampleData,
}: {
  articles: DailyArticleRecord[];
  usingSampleData?: boolean;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const filtered =
    selectedCategory === "ALL"
      ? articles
      : articles.filter((a) => a.category === selectedCategory);

  return (
    <div className="space-y-4">
      {usingSampleData && (
        <div className="rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          Showing starter SSC briefs. Connect Supabase and trigger{" "}
          <code className="rounded bg-amber-200/60 px-1.5 py-0.5 font-mono dark:bg-amber-900/60">
            /api/cron/daily
          </code>{" "}
          to load live 5:00 AM IST news digests.
        </div>
      )}

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory("ALL")}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            selectedCategory === "ALL"
              ? "bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
              : "border border-[#e7e1d6] bg-white text-slate-600 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          }`}
        >
          All ({articles.length})
        </button>
        {ARTICLE_CATEGORIES.map((cat) => {
          const count = articles.filter((a) => a.category === cat).length;
          if (count === 0) return null;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === cat
                  ? "bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                  : "border border-[#e7e1d6] bg-white text-slate-600 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid gap-4">
        {filtered.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    </div>
  );
}
