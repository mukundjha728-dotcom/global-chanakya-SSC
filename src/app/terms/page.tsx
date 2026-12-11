import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use & Fair-Use Policy",
  description:
    "Terms of Use, free-access fair use policy, and exam accuracy disclaimer for GlobalChhanakya.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-[#e7e1d6] bg-white p-6 shadow-2xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-[#efeae1] pb-4 dark:border-slate-800">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          Terms of Use &amp; Exam Disclaimer
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          GlobalChhanakya &bull; Open Free-Access SSC &amp; Government Exam Platform
        </p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          1. Open Free Access &amp; Fair Use
        </h2>
        <p>
          All study notes, quizzes, monthly PDFs, and Ask Chanakya mentoring are provided free of charge for individual exam preparation. Automated scraping, bot flooding, or abuse of Ask Chanakya quotas (5/day guest, 25/day signed-in) is prohibited.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          2. Official Notification &amp; AI Disclaimer
        </h2>
        <p>
          GlobalChhanakya is an independent educational tool and is <strong>not affiliated with SSC or any government body</strong>. While daily digests link to primary sources and Ask Chanakya grounds recent queries in web search, always verify official exam dates, age cut-offs, and photo/signature upload requirements on official portals (such as <span className="font-mono">ssc.gov.in</span>) before submitting exam forms.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          3. Privacy &amp; Data Protection
        </h2>
        <p>
          Your personal data is governed by our{" "}
          <Link href="/privacy" className="font-bold text-amber-700 underline dark:text-amber-300">
            India DPDP Act, 2023 Privacy Notice
          </Link>
          .
        </p>
      </section>
    </article>
  );
}
