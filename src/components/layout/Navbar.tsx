"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bot,
  Flame,
  Home,
  Languages,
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
  const { lang, toggleLang, theme, toggleTheme, profile } = useAppPreferences();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 font-bold text-slate-950">
              GC
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                GlobalChhanakya
              </span>
              <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Free SSC & Govt Exam Prep
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/pyq-bank"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                pathname.startsWith("/pyq-bank")
                  ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              PYQ Bank
            </Link>
            <Link
              href="/exam-alerts"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                pathname.startsWith("/exam-alerts")
                  ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              Alerts
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle English or Hindi-Hinglish"
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Languages className="h-3.5 w-3.5 text-amber-500" />
              <span>{lang === "EN" ? "EN" : "HI"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Dark Mode"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>

            <Link
              href={profile ? "/analytics" : "/auth"}
              className="flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              {profile ? (
                <>
                  <Flame className="h-3.5 w-3.5 text-amber-400 dark:text-slate-950" />
                  <span>{profile.current_streak}d</span>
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
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95"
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
              className={`flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
                active
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="mb-0.5 h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
