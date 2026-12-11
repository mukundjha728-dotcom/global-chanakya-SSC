"use client";

import React, { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { TARGET_EXAMS, type TargetExam } from "@/lib/schemas/content";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

export default function AuthPage() {
  const { profile, refreshProfile } = useAppPreferences();
  const [email, setEmail] = useState("");
  const [targetExam, setTargetExam] = useState<TargetExam>(
    profile?.target_exam ?? "CGL"
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabase = getSupabaseBrowserClient();

  const handleGoogleSignIn = async () => {
    if (!supabase) {
      setStatusMsg(
        "Supabase URL/Anon Key are not configured in .env.local yet."
      );
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/analytics`,
      },
    });
    if (error) setStatusMsg(error.message);
    setLoading(false);
  };

  const handleEmailMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setStatusMsg(
        "Supabase URL/Anon Key are not configured in .env.local yet."
      );
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/analytics`,
      },
    });
    setStatusMsg(
      error
        ? error.message
        : "Check your email inbox for your free GlobalChhanakya sign-in link!"
    );
    setLoading(false);
  };

  const handleSaveTargetExam = async () => {
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target_exam: targetExam }),
    });
    if (res.ok) {
      await refreshProfile();
      setStatusMsg("Profile updated!");
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    await refreshProfile();
    setStatusMsg("Signed out.");
  };

  return (
    <div className="mx-auto max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <h1 className="text-xl font-extrabold">
          {profile ? "Your Aspirant Profile" : "Free Aspirant Sign-In"}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Unlock daily streaks, 7-day Streak Freezes, Weak-Topic Analytics, and 25 Ask Chanakya queries/day — always 100% free.
        </p>
      </div>

      {profile ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800">
            Signed in as <strong>{profile.email}</strong>
          </div>

          <div>
            <label className="block text-xs font-semibold">Target SSC Exam</label>
            <div className="mt-1.5 flex gap-2">
              <select
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value as TargetExam)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {TARGET_EXAMS.map((exam) => (
                  <option key={exam} value={exam}>
                    SSC {exam}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleSaveTargetExam}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950"
              >
                Save
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
          >
            Sign Out
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950"
          >
            Continue with Google
          </button>

          <div className="text-center text-xs text-slate-400">or via Email</div>

          <form onSubmit={handleEmailMagicLink} className="space-y-2.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aspirant@example.com"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl border border-slate-300 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Send Free Sign-In Link
            </button>
          </form>
        </div>
      )}

      {statusMsg && (
        <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {statusMsg}
        </div>
      )}
    </div>
  );
}
