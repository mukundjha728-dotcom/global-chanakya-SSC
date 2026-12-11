"use client";

import React, { useState } from "react";
import { ExternalLink } from "lucide-react";
import type { ExamAlertRecord } from "@/lib/data/types";
import { ALERT_EVENT_TYPES } from "@/lib/schemas/content";

export function ExamAlertsClient({ alerts }: { alerts: ExamAlertRecord[] }) {
  const [filter, setFilter] = useState<string>("ALL");

  const filtered =
    filter === "ALL" ? alerts : alerts.filter((a) => a.event_type === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            filter === "ALL"
              ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
              : "border border-[#e7e1d6] bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          }`}
        >
          All
        </button>
        {ALERT_EVENT_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setFilter(type)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filter === type
                ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                : "border border-[#e7e1d6] bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#e7e1d6] bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No alerts in this category right now.
          </div>
        ) : (
          filtered.map((alert) => (
            <div
              key={alert.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7e1d6] bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    {alert.event_type}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {alert.exam_name}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                  {alert.title}
                </h3>
                {(alert.start_date || alert.last_date) && (
                  <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {alert.start_date ? `Start: ${alert.start_date}` : ""}{" "}
                    {alert.last_date ? `• Last Date: ${alert.last_date}` : ""}
                  </p>
                )}
              </div>

              <a
                href={alert.official_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-600 dark:bg-amber-500 dark:text-slate-950"
              >
                <span>Official Link</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
