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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          SSC Utility Micro-Tools
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Fast, privacy-first tools running 100% inside your browser
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link
          href="/tools/ssc-photo-signature-resizer"
          className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <ImageIcon className="h-6 w-6 text-amber-500" />
          <h2 className="mt-3 text-lg font-bold">
            SSC Photo &amp; Signature Resizer
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Crop and compress passport photos and signatures to exact SSC pixel and KB specs without uploading your files to any server.
          </p>
        </Link>

        <Link
          href="/tools/ssc-age-calculator"
          className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <Calculator className="h-6 w-6 text-emerald-500" />
          <h2 className="mt-3 text-lg font-bold">
            SSC Age Eligibility Calculator
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Check eligibility for SSC CGL, CHSL, CPO, MTS &amp; GD based on date of birth, category relaxation, and official cut-off dates.
          </p>
        </Link>
      </div>
    </div>
  );
}
