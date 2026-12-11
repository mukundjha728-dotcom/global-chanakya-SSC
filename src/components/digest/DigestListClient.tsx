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
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Showing verified starter SSC briefs. Connect Supabase and trigger{" "}
          <code className="font-mono">/api/cron/daily</code> to populate live 5:00 AM IST news digests.
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory("ALL")}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
            selectedCategory === "ALL"
              ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
              : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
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
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                selectedCategory === cat
                  ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                  : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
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
