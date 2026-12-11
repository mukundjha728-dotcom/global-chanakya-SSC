import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, Image as ImageIcon } from "lucide-react";

export const metadata: Metadata = {
  title: "Free SSC Utility Tools — Photo/Signature Resizer & Age Calculator",
  description:
    "100% browser-based SSC Photo & Signature Resizer and SSC Age Eligibility Calculator with zero server uploads.",
};

export default function ToolsHubPage() {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          100% Client-Side Utilities
        </span>
        <h1 className="font-display text-2xl font-extrabold tracking-tight">
          SSC Utility Micro-Tools
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Fast, privacy-first tools running entirely inside your browser
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link
          href="/tools/ssc-photo-signature-resizer"
          className="group rounded-3xl border border-[#e7e1d6] bg-white p-6 shadow-2xs transition hover:-translate-y-0.5 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <ImageIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-extrabold">
            SSC Photo &amp; Signature Resizer
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Crop and compress passport photos and signatures to exact SSC pixel and KB specs without uploading files to any server.
          </p>
        </Link>

        <Link
          href="/tools/ssc-age-calculator"
          className="group rounded-3xl border border-[#e7e1d6] bg-white p-6 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Calculator className="h-5 w-5" />
          </span>
          <h2 className="mt-4 font-display text-lg font-extrabold">
            SSC Age Eligibility Calculator
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Check eligibility for SSC CGL, CHSL, CPO, MTS &amp; GD based on date of birth, category relaxation, and official cut-off dates.
          </p>
        </Link>
      </div>
    </div>
  );
}
