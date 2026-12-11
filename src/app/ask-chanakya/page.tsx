import type { Metadata } from "next";
import { AskChanakyaPanel } from "@/components/ai/AskChanakyaClient";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Ask Chanakya — 24x7 AI SSC Mentor & Doubt Solver",
  description:
    "Instant step-by-step SSC doubt resolution, Hinglish mnemonics, exam short tricks, and custom mini-quizzes powered by Groq.",
};

export const dynamic = "force-dynamic";

export default async function AskChanakyaPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await getSupabaseServerClient();
  let recentLogs: Array<{
    id: string;
    query_text: string;
    response_text: string;
    is_bookmarked: boolean;
  }> = [];

  if (supabase) {
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      const { data } = await supabase
        .from("ask_chanakya_logs")
        .select("id, query_text, response_text, is_bookmarked")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: false })
        .limit(8);
      recentLogs = (data ?? []) as typeof recentLogs;
    }
  }

  const initialPayload = sp.topic
    ? {
        initialQuery: `Give me a crisp 3-minute revision summary and 3 practice MCQs on weak topic: ${sp.topic}`,
        mode: "weak_topic" as const,
      }
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Ask Chanakya — AI SSC Mentor
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Free fair-use: 5 queries/day for guests, up to 25/day when signed in free &bull; Grounded with live search for recent events
        </p>
      </div>

      <AskChanakyaPanel initialPayload={initialPayload} />

      {recentLogs.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold">Your Recent Doubt History</h2>
          <div className="space-y-2.5">
            {recentLogs.map((log) => (
              <details
                key={log.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <summary className="cursor-pointer font-semibold text-slate-800 dark:text-slate-100">
                  {log.query_text}
                </summary>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {log.response_text}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
