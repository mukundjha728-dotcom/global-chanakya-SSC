import type { Metadata } from "next";
import { getExamAlerts } from "@/lib/data/repository";
import { ExamAlertsClient } from "@/components/alerts/ExamAlertsClient";

export const metadata: Metadata = {
  title: "SSC & Govt Exam Alerts Radar — Notifications, Admit Cards & Results",
  description:
    "Clean, filterable timeline of active SSC CGL, CHSL, MTS, CPO, GD notifications, admit card releases, exam dates, and official links.",
};

export const dynamic = "force-dynamic";

export default async function ExamAlertsPage() {
  const alerts = await getExamAlerts();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Exam Alerts Radar
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Notifications, application deadlines, admit cards, and official SSC result links
        </p>
      </div>
      <ExamAlertsClient alerts={alerts} />
    </div>
  );
}
