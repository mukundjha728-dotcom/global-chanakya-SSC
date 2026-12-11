import type { Metadata } from "next";
import { getPyqQuestions } from "@/lib/data/repository";
import { PyqBankClient } from "@/components/pyq/PyqBankClient";

export const metadata: Metadata = {
  title: "Topic-Wise SSC PYQ Bank — CGL, CHSL, MTS, CPO & GD",
  description:
    "Searchable bilingual SSC Previous Year Questions across Polity, Economy, History, Geography, Science, English, Quant, Reasoning & Computer.",
};

export const dynamic = "force-dynamic";

export default async function PyqBankPage() {
  const questions = await getPyqQuestions();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Searchable Topic-Wise PYQ Bank
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Filter previous year SSC questions by subject, topic, or exam tag
        </p>
      </div>
      <PyqBankClient questions={questions} />
    </div>
  );
}
