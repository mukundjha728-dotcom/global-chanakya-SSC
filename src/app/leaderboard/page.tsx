import type { Metadata } from "next";
import { Flame, Trophy } from "lucide-react";
import { getWeeklyLeaderboard } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Weekly SSC Leaderboard & Streak Champions",
  description:
    "Compete free with fellow SSC aspirants on daily accuracy, completion speed, XP points, and streak consistency.",
};

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const leaders = await getWeeklyLeaderboard();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Weekly Leaderboard
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Earn XP from Daily 10 accuracy &amp; speed. Complete a 7-day streak to unlock a Streak Freeze!
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {leaders.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            No leaderboard entries yet. Sign in and finish today&apos;s Daily 10 Challenge to claim Rank #1!
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {leaders.map((user, idx) => (
              <li
                key={user.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/15 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                    {idx === 0 ? <Trophy className="h-4 w-4" /> : `#${idx + 1}`}
                  </span>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {user.name || "SSC Aspirant"}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Target: {user.target_exam}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold">
                  <span className="inline-flex items-center gap-1 text-orange-500">
                    <Flame className="h-3.5 w-3.5" /> {user.current_streak}d
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {user.xp_points} XP
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
