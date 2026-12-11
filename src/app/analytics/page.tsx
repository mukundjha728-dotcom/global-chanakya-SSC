import type { Metadata } from "next";
import Link from "next/link";
import { Bot, Flame, Shield, TrendingUp, Zap } from "lucide-react";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { computeWeakTopicsFromAttempts } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Weak-Topic Analytics Dashboard (100% Free)",
  description:
    "Identify your lowest-accuracy SSC subjects and launch targeted Ask Chanakya revision sessions in one click.",
};

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const supabase = await getSupabaseServerClient();
  let userId: string | null = null;
  let profile: {
    name: string;
    target_exam: string;
    current_streak: number;
    longest_streak: number;
    streak_freezes: number;
    xp_points: number;
  } | null = null;
  let weakTopics: ReturnType<typeof computeWeakTopicsFromAttempts> = [];

  if (supabase) {
    const { data: userData } = await supabase.auth.getUser();
    userId = userData.user?.id ?? null;
    if (userId) {
      const [{ data: prof }, { data: attempts }] = await Promise.all([
        supabase
          .from("users")
          .select(
            "name, target_exam, current_streak, longest_streak, streak_freezes, xp_points"
          )
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("quiz_attempts")
          .select("subject_breakdown_json")
          .eq("user_id", userId)
          .order("completed_at", { ascending: false })
          .limit(50),
      ]);
      profile = prof;
      weakTopics = computeWeakTopicsFromAttempts(
        (attempts ?? []) as Array<{
          subject_breakdown_json: Record<
            string,
            { attempted: number; correct: number }
          >;
        }>
      );
    }
  }

  if (!userId) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
        <TrendingUp className="mx-auto h-8 w-8 text-amber-500" />
        <h1 className="mt-3 text-xl font-extrabold">
          Free Weak-Topic Analytics Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Sign in free with Google or Email to track subject-wise accuracy across Polity, Economy, Geography, Current Affairs, English, Quant &amp; Reasoning.
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-block rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          Sign In Free
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Weak-Topic Analytics &amp; Habit Stats
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Target Exam: {profile?.target_exam || "CGL"} &bull; 100% Free Analytics
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Flame className="h-4 w-4 text-orange-500" /> Current Streak
          </div>
          <div className="mt-1 text-2xl font-extrabold">
            {profile?.current_streak ?? 0}d
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Shield className="h-4 w-4 text-sky-500" /> Streak Freezes
          </div>
          <div className="mt-1 text-2xl font-extrabold">
            {profile?.streak_freezes ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Zap className="h-4 w-4 text-amber-500" /> Total XP
          </div>
          <div className="mt-1 text-2xl font-extrabold">
            {profile?.xp_points ?? 0}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold">Subject-Wise Accuracy Breakdown</h2>
        {weakTopics.length === 0 ? (
          <div className="mt-3 text-sm text-slate-500">
            Complete your first{" "}
            <Link href="/daily-quiz" className="font-bold text-amber-600 underline">
              Daily 10 Quiz
            </Link>{" "}
            to unlock weak-topic insights.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {weakTopics.map((stat) => (
              <div
                key={stat.subject}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
              >
                <div className="min-w-[160px] flex-1">
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span>{stat.subject}</span>
                    <span
                      className={
                        stat.accuracyPercent < 60
                          ? "text-red-600 dark:text-red-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }
                    >
                      {stat.accuracyPercent}% ({stat.correctCount}/{stat.totalAttempted})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full ${
                        stat.accuracyPercent < 60 ? "bg-red-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${stat.accuracyPercent}%` }}
                    />
                  </div>
                </div>

                <Link
                  href={`/ask-chanakya?topic=${encodeURIComponent(stat.subject)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950"
                >
                  <Bot className="h-3.5 w-3.5" />
                  <span>Revise Weak Topic with Ask Chanakya</span>
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
