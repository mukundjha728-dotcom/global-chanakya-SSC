"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bot,
  Flame,
  Home,
  Moon,
  Sun,
  Target,
  Wrench,
} from "lucide-react";
import { useAppPreferences } from "@/components/providers/AppPreferencesProvider";

const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/current-affairs", label: "Digest", icon: BookOpen },
  { href: "/daily-quiz", label: "Daily 10", icon: Target },
  { href: "/ask-chanakya", label: "Ask AI", icon: Bot },
  { href: "/tools", label: "Tools", icon: Wrench },
];

export function Navbar() {
  const pathname = usePathname();
  const { lang, setLang, theme, toggleTheme, profile } = useAppPreferences();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#e7e1d6]/90 bg-[#faf8f5]/85 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#070b14]/85">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 font-display text-sm font-extrabold tracking-tight text-slate-950 shadow-sm ring-1 ring-amber-300/60 transition group-hover:scale-105">
              GC
            </span>
            <div className="leading-none">
              <span className="block font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                Global<span className="text-amber-600 dark:text-amber-400">Chhanakya</span>
              </span>
              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Free SSC Prep
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-[#e7e1d6] bg-white/80 p-1 shadow-2xs md:flex dark:border-slate-800 dark:bg-slate-900/80">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/pyq-bank"
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                pathname.startsWith("/pyq-bank")
                  ? "bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              PYQs
            </Link>
            <Link
              href="/exam-alerts"
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                pathname.startsWith("/exam-alerts")
                  ? "bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              Alerts
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {/* Bilingual Segmented Pill */}
            <div
              role="group"
              aria-label="Language switcher"
              className="flex items-center rounded-full border border-[#e7e1d6] bg-white p-0.5 text-[11px] font-bold dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setLang("EN")}
                className={`rounded-full px-2 py-1 transition ${
                  lang === "EN"
                    ? "bg-amber-500 text-slate-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("HI")}
                className={`rounded-full px-2 py-1 transition ${
                  lang === "HI"
                    ? "bg-amber-500 text-slate-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                हिं
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Dark Mode"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e7e1d6] bg-white text-slate-700 transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>

            <Link
              href={profile ? "/analytics" : "/auth"}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-slate-900 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              {profile ? (
                <>
                  <Flame className="h-3.5 w-3.5 text-amber-400 dark:text-slate-950" />
                  <span className="tabular-nums">{profile.current_streak}d</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile-first fixed bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#e7e1d6] bg-white/95 pb-safe backdrop-blur-xl md:hidden dark:border-slate-800 dark:bg-[#070b14]/95"
      >
        {NAV_LINKS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center py-2.5 text-[11px] font-semibold transition ${
                active
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {active && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-amber-500" />
              )}
              <Icon className="mb-1 h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
