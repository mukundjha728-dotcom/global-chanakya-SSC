"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Flame,
  LogOut,
  Mail,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  Zap,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  LANGUAGES,
  TARGET_EXAMS,
  type LanguageCode,
  type TargetExam,
} from "@/lib/schemas/content";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

export default function AuthPage() {
  const router = useRouter();
  const { profile, refreshProfile, setLang } = useAppPreferences();

  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [targetExam, setTargetExam] = useState<TargetExam>(
    profile?.target_exam ?? "CGL"
  );
  const [preferredLang, setPreferredLang] = useState<LanguageCode>(
    profile?.preferred_lang ?? "EN"
  );
  const [editName, setEditName] = useState(profile?.name ?? "");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{
    type: "error" | "success" | "info";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const supabase = getSupabaseBrowserClient();

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setStatusMsg({
        type: "error",
        text: "Supabase URL/Anon Key are not configured in .env.local.",
      });
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        setStatusMsg({ type: "error", text: error.message });
        return;
      }
      await refreshProfile();
      router.push("/analytics");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setStatusMsg({
        type: "error",
        text: "Supabase URL/Anon Key are not configured in .env.local.",
      });
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          targetExam,
          preferredLang,
          consentAccepted,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatusMsg({
          type: "error",
          text: data.error || "Sign up failed. Please check your details.",
        });
        if (res.status === 409) setTab("signin");
        return;
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (signInErr) {
        setStatusMsg({ type: "error", text: signInErr.message });
        return;
      }
      setLang(preferredLang);
      await refreshProfile();
      router.push("/analytics");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!supabase) {
      setStatusMsg({
        type: "error",
        text: "Supabase URL/Anon Key are not configured in .env.local.",
      });
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/analytics`,
      },
    });
    if (error) {
      setStatusMsg({
        type: "error",
        text: error.message.toLowerCase().includes("provider")
          ? "Google OAuth is not enabled in Supabase Dashboard yet. Use Email + Password Sign Up below — it works instantly!"
          : error.message,
      });
    }
    setLoading(false);
  };

  const handleMagicLink = async () => {
    if (!supabase) return;
    if (!email.trim()) {
      setStatusMsg({ type: "error", text: "Enter your email above first." });
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/analytics`,
      },
    });
    setStatusMsg(
      error
        ? { type: "error", text: error.message }
        : {
            type: "success",
            text: "Magic sign-in link sent! Check your inbox/spam folder.",
          }
    );
    setLoading(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: (editName || profile?.name || "SSC Aspirant").trim(),
          target_exam: targetExam,
          preferred_lang: preferredLang,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setStatusMsg({ type: "error", text: err.error || "Update failed." });
        return;
      }
      setLang(preferredLang);
      await refreshProfile();
      setStatusMsg({ type: "success", text: "Profile preferences saved!" });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setLoading(true);
    await supabase.auth.signOut();
    await refreshProfile();
    setStatusMsg({ type: "info", text: "Signed out successfully." });
    setLoading(false);
    router.refresh();
  };

  const handleDeleteAccount = async () => {
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/delete-account", { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setStatusMsg({
          type: "error",
          text: data.error || "Could not delete account.",
        });
        return;
      }
      if (supabase) await supabase.auth.signOut().catch(() => undefined);
      await refreshProfile();
      setConfirmDelete(false);
      setStatusMsg({
        type: "success",
        text:
          data.message ||
          "Your account and all personal data have been permanently deleted.",
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  if (profile) {
    return (
      <div className="mx-auto max-w-lg space-y-5 rounded-3xl border border-[#e7e1d6] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Signed In (Free Account)
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold">
              {profile.name || "SSC Aspirant"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {profile.email}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e7e1d6] px-3 py-2 text-xs font-bold text-slate-700 hover:border-rose-400 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#efeae1] bg-[#faf8f5] p-3 text-center dark:border-slate-800 dark:bg-slate-800/70">
            <div className="flex items-center justify-center gap-1 font-display text-lg font-extrabold text-orange-500 tabular-nums">
              <Flame className="h-4 w-4" /> {profile.current_streak}d
            </div>
            <div className="text-[11px] text-slate-500">Streak</div>
          </div>
          <div className="rounded-2xl border border-[#efeae1] bg-[#faf8f5] p-3 text-center dark:border-slate-800 dark:bg-slate-800/70">
            <div className="flex items-center justify-center gap-1 font-display text-lg font-extrabold text-sky-500 tabular-nums">
              <Shield className="h-4 w-4" /> {profile.streak_freezes}
            </div>
            <div className="text-[11px] text-slate-500">Freezes</div>
          </div>
          <div className="rounded-2xl border border-[#efeae1] bg-[#faf8f5] p-3 text-center dark:border-slate-800 dark:bg-slate-800/70">
            <div className="flex items-center justify-center gap-1 font-display text-lg font-extrabold text-amber-500 tabular-nums">
              <Zap className="h-4 w-4" /> {profile.xp_points}
            </div>
            <div className="text-[11px] text-slate-500">XP</div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold">Display Name</label>
            <input
              type="text"
              value={editName || profile.name}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold">Target SSC Exam</label>
              <select
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value as TargetExam)}
                className="mt-1 w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                {TARGET_EXAMS.map((exam) => (
                  <option key={exam} value={exam}>
                    SSC {exam}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold">Language</label>
              <select
                value={preferredLang}
                onChange={(e) => setPreferredLang(e.target.value as LanguageCode)}
                className="mt-1 w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l === "EN" ? "English" : "Hindi / Hinglish"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-400"
          >
            {loading ? "Saving..." : "Save Profile"}
          </button>
        </form>

        <div className="flex gap-2.5 pt-1">
          <Link
            href="/analytics"
            className="flex-1 rounded-xl border border-[#e7e1d6] py-2.5 text-center text-xs font-bold hover:border-amber-400 dark:border-slate-700"
          >
            Weak-Topic Analytics &rarr;
          </Link>
          <Link
            href="/daily-quiz"
            className="flex-1 rounded-xl bg-slate-900 py-2.5 text-center text-xs font-bold text-white dark:bg-slate-800"
          >
            Take Daily 10 Quiz &rarr;
          </Link>
        </div>

        {/* DPDP Act 2023 Data Controls (Access & Erasure) */}
        <div className="space-y-3 rounded-2xl border border-[#e7e1d6] bg-[#faf8f5] p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Your Data Rights (DPDP Act, 2023)
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/auth/export-data"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e7e1d6] bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <Download className="h-3.5 w-3.5 text-amber-500" />
              <span>Download My Data (JSON)</span>
            </a>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Account &amp; Data</span>
              </button>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-400 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
                <span className="font-semibold">
                  Permanently erase profile, quiz history &amp; AI chat logs?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleDeleteAccount}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700"
                  >
                    {loading ? "Deleting..." : "Confirm Permanent Delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {statusMsg.text}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-5 rounded-3xl border border-[#e7e1d6] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300">
          <Sparkles className="h-3 w-3" /> 100% Free Forever • No Paywalls
        </span>
        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight">
          {tab === "signin" ? "Welcome Back, Aspirant" : "Create Free Aspirant Account"}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Save daily streaks, unlock 7-day Streak Freezes, Weak-Topic Analytics &amp; 25 Ask Chanakya queries/day.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="grid grid-cols-2 rounded-2xl border border-[#e7e1d6] bg-[#faf8f5] p-1 text-xs font-bold dark:border-slate-800 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => {
            setTab("signin");
            setStatusMsg(null);
          }}
          className={`rounded-xl py-2 transition ${
            tab === "signin"
              ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("signup");
            setStatusMsg(null);
          }}
          className={`rounded-xl py-2 transition ${
            tab === "signup"
              ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          Create Account
        </button>
      </div>

      {tab === "signin" ? (
        <form onSubmit={handlePasswordSignIn} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aspirant@example.com"
              className="mt-1 w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold">Password</label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3.5 py-2.5 pr-10 text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-sm font-extrabold text-slate-950 shadow-sm hover:brightness-105 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleMagicLink}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#e7e1d6] py-2 text-xs font-bold text-slate-600 hover:border-amber-400 dark:border-slate-700 dark:text-slate-300"
          >
            <Mail className="h-3.5 w-3.5" /> Or email me a 1-click sign-in link
          </button>
        </form>
      ) : (
        <form onSubmit={handleSignUp} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mukund Jha"
              className="mt-1 w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aspirant@example.com"
              className="mt-1 w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold">
              Create Password (min 6 chars)
            </label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3.5 py-2.5 pr-10 text-sm focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold">Target Exam</label>
              <select
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value as TargetExam)}
                className="mt-1 w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                {TARGET_EXAMS.map((exam) => (
                  <option key={exam} value={exam}>
                    SSC {exam}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold">Language</label>
              <select
                value={preferredLang}
                onChange={(e) => setPreferredLang(e.target.value as LanguageCode)}
                className="mt-1 w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] px-3 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="EN">English</option>
                <option value="HI">Hindi / Hinglish</option>
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#e7e1d6] bg-[#faf8f5] p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
            <input
              type="checkbox"
              required
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-amber-500"
            />
            <span>
              I agree to the{" "}
              <Link href="/privacy" className="font-bold text-amber-700 underline dark:text-amber-300">
                DPDP Privacy Notice
              </Link>{" "}
              and{" "}
              <Link href="/terms" className="font-bold text-amber-700 underline dark:text-amber-300">
                Terms
              </Link>{" "}
              for processing my study profile, quiz scores &amp; doubt history (and confirm parent/guardian consent if under 18).
            </span>
          </label>

          <button
            type="submit"
            disabled={loading || !consentAccepted}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-sm font-extrabold text-slate-950 shadow-sm hover:brightness-105 disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            <span>{loading ? "Creating Account..." : "Create Free Account"}</span>
          </button>
        </form>
      )}

      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-[#e7e1d6] dark:bg-slate-800" />
        <span>or</span>
        <span className="h-px flex-1 bg-[#e7e1d6] dark:bg-slate-800" />
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={handleGoogleSignIn}
        className="w-full rounded-xl border border-[#e7e1d6] bg-[#faf8f5] py-2.5 text-sm font-bold text-slate-800 transition hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
      >
        Continue with Google
      </button>

      <p className="text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        By signing in, you acknowledge our{" "}
        <Link href="/privacy" className="font-semibold underline hover:text-amber-600">
          DPDP Privacy Notice
        </Link>{" "}
        &amp;{" "}
        <Link href="/terms" className="font-semibold underline hover:text-amber-600">
          Terms of Use
        </Link>
        . Zero ads or data selling.
      </p>

      {statusMsg && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            statusMsg.type === "error"
              ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
              : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
          }`}
        >
          {statusMsg.text}
        </div>
      )}
    </div>
  );
}
