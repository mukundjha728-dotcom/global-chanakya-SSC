"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import {
  calculateSscAgeEligibility,
  CATEGORY_RELAXATION_YEARS,
  SSC_AGE_BANDS,
  type ReservationCategory,
} from "@/lib/tools/ssc-age";

export default function SscAgeCalculatorPage() {
  const [bandId, setBandId] = useState(SSC_AGE_BANDS[0].id);
  const [category, setCategory] = useState<ReservationCategory>("UR_EWS");
  const [dobIso, setDobIso] = useState("2002-05-15");
  const [cutoffIso, setCutoffIso] = useState("2026-08-01");

  const result = useMemo(
    () =>
      calculateSscAgeEligibility({
        dobIso,
        cutoffIso,
        bandId,
        category,
      }),
    [dobIso, cutoffIso, bandId, category]
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          SSC Age Eligibility Calculator
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Calculate exact age and category relaxation across CGL, CHSL, CPO, MTS, and GD. Verify the exact cut-off date in your official SSC notification.
        </p>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold">Exam &amp; Age Band</label>
            <select
              value={bandId}
              onChange={(e) => setBandId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {SSC_AGE_BANDS.map((band) => (
                <option key={band.id} value={band.id}>
                  {band.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold">Category</label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ReservationCategory)
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {Object.entries(CATEGORY_RELAXATION_YEARS).map(([key, val]) => (
                <option key={key} value={key}>
                  {val.label} (+{val.years} yrs)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold">Date of Birth</label>
            <input
              type="date"
              value={dobIso}
              onChange={(e) => setDobIso(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold">
              Notification Cut-Off Date
            </label>
            <input
              type="date"
              value={cutoffIso}
              onChange={(e) => setCutoffIso(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        {!result.validInput ? (
          <div className="rounded-xl bg-red-50 p-4 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {result.error}
          </div>
        ) : (
          <div
            className={`rounded-2xl border p-4 ${
              result.eligible
                ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30"
                : "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30"
            }`}
          >
            <div className="flex items-center gap-2">
              {result.eligible ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600" />
              )}
              <span className="text-base font-extrabold">
                {result.eligible ? "ELIGIBLE" : "NOT ELIGIBLE"}
              </span>
            </div>

            <p className="mt-2 text-sm font-semibold">
              Exact Age on {cutoffIso}: {result.ageYears} years, {result.ageMonths} months, {result.ageDays} days
            </p>
            <p className="mt-1 text-xs opacity-85">{result.reason}</p>
          </div>
        )}
      </div>
    </div>
  );
}
