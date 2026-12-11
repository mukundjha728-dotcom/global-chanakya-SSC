import type { Metadata } from "next";
import { getDailySubjectCapsules } from "@/lib/data/repository";
import { CapsulesClient } from "@/components/capsules/CapsulesClient";

export const metadata: Metadata = {
  title: "Daily Subject Capsules — English, Quant, Reasoning & Computer",
  description:
    "Short daily SSC revision capsules covering PYQ vocabulary, Quant formulas, Reasoning drills, and rapid-fire Static GK & Computer Knowledge.",
};

export default function CapsulesPage() {
  const capsules = getDailySubjectCapsules();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Rotating Daily Subject Capsules
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Bite-sized daily revision across English, Quant, Reasoning, and General Awareness &amp; Computer
        </p>
      </div>
      <CapsulesClient capsules={capsules} />
    </div>
  );
}
