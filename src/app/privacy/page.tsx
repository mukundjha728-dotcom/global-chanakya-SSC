import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Notice (India DPDP Act, 2023)",
  description:
    "Itemized Privacy Notice for GlobalChhanakya under India's Digital Personal Data Protection (DPDP) Act, 2023.",
};

export default function PrivacyPage() {
  const grievanceEmail = process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL;

  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-[#e7e1d6] bg-white p-6 shadow-2xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-[#efeae1] pb-4 dark:border-slate-800">
        <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300">
          India DPDP Act, 2023 Compliance
        </span>
        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          Privacy Notice &amp; Data Protection Policy
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Effective Date: December 2026 &bull; Applicable to GlobalChhanakya (Open Free-Access Education Platform)
        </p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          1. Personal Data We Collect &amp; Specified Purpose (Section 5)
        </h2>
        <p>
          You can read Daily Current Affairs, Static GK notes, and attempt the Daily 10 Quiz <strong>without creating an account</strong>. When you choose to create a free account or use interactive features, we process only the minimum data required:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Account Details (Name, Email, Target Exam, Language):</strong> Used solely for authentication, personalizing EN/HI content, and saving streaks/XP.
          </li>
          <li>
            <strong>Quiz Attempts &amp; Scores:</strong> Used solely to calculate Weak-Topic Analytics, Streak Freezes, and Weekly Leaderboard rankings.
          </li>
          <li>
            <strong>Ask Chanakya Queries:</strong> Processed to generate exam mentoring answers and optionally save your doubt history. Guest IP addresses used for fair-use rate limiting (5 queries/day) are converted into one-way SHA-256 hashes — raw guest IP addresses are not stored.
          </li>
          <li>
            <strong>Zero-Upload Browser Tools:</strong> The <em>SSC Photo &amp; Signature Resizer</em> and <em>Age Eligibility Calculator</em> run 100% locally inside your browser. Uploaded photos, signatures, and dates of birth never leave your device.
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          2. No Data Selling &amp; Infrastructure Processors
        </h2>
        <p>
          GlobalChhanakya does <strong>not</strong> sell, rent, or share personal data with third-party data brokers or ad networks. Core infrastructure providers process requests strictly to deliver the service:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Supabase:</strong> Authentication and PostgreSQL database storage (protected by Row-Level Security).</li>
          <li><strong>Groq &amp; Tavily:</strong> AI doubt inference and live current-affairs search grounding. Please do <strong>not</strong> paste Aadhaar numbers, phone numbers, or sensitive personal identifiers into Ask Chanakya.</li>
          <li><strong>Netlify:</strong> Web application hosting and HTTPS delivery.</li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          3. Your Rights Under the DPDP Act, 2023 (Sections 6, 11 &amp; 12)
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Right to Access &amp; Summary:</strong> Export a full JSON copy of your profile, quiz history, and Ask Chanakya logs anytime from your{" "}
            <Link href="/auth" className="font-bold text-amber-700 underline dark:text-amber-300">
              Account Profile
            </Link>.
          </li>
          <li>
            <strong>Right to Correction:</strong> Update your display name, target exam, and language preference directly on{" "}
            <Link href="/auth" className="font-bold text-amber-700 underline dark:text-amber-300">
              Account Settings
            </Link>.
          </li>
          <li>
            <strong>Right to Withdraw Consent &amp; Erasure:</strong> Use the <strong>Delete Account &amp; All Data</strong> button on{" "}
            <Link href="/auth" className="font-bold text-amber-700 underline dark:text-amber-300">
              Account Settings
            </Link>{" "}
            to permanently erase your profile, quiz history, and Ask Chanakya chat logs immediately.
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          4. Children &amp; Under-18 Aspirants (Section 9)
        </h2>
        <p>
          If you are under 18 years of age, please create an account only with the knowledge and verifiable consent of a parent or legal guardian. GlobalChhanakya does not perform behavioural monitoring or serve targeted advertising to any user.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
          5. Grievance Redressal Officer (Section 13)
        </h2>
        <p>
          For any privacy question, data correction request, or grievance under the DPDP Act, 2023:
          {grievanceEmail ? (
            <>
              {" "}contact our Grievance Officer at{" "}
              <a
                href={`mailto:${grievanceEmail}`}
                className="font-bold text-amber-700 underline dark:text-amber-300"
              >
                {grievanceEmail}
              </a>.
            </>
          ) : (
            <>
              {" "}please use the self-service Export/Delete controls in{" "}
              <Link href="/auth" className="font-bold text-amber-700 underline dark:text-amber-300">
                Account Settings
              </Link>{" "}
              or reach out via the site administrator contact configured by the operator.
            </>
          )}
        </p>
      </section>
    </article>
  );
}
