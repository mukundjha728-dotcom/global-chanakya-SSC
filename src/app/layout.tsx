import Link from "next/link";
import type { Metadata, Viewport } from "next";
import {
  JetBrains_Mono,
  Noto_Sans_Devanagari,
  Outfit,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { AppPreferencesProvider } from "@/components/providers/AppPreferencesProvider";
import { Navbar } from "@/components/layout/Navbar";
import { GlobalAskDrawer } from "@/components/ai/AskChanakyaClient";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "GlobalChhanakya — Free AI SSC & Govt Exam Prep",
    template: "%s | GlobalChhanakya",
  },
  description:
    "Automated bilingual SSC Current Affairs, Static GK, Daily 10 MCQs, Ask Chanakya AI Mentor, free Monthly PDFs, and SSC utility tools — 100% free access.",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#d97706",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${outfit.variable} ${devanagari.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#faf8f5] text-[#0b1221] selection:bg-amber-200 selection:text-slate-950 dark:bg-[#070b14] dark:text-slate-100 dark:selection:bg-amber-500/30 dark:selection:text-amber-200">
        <AppPreferencesProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 md:pb-12">
            {children}
          </main>
          <footer className="border-t border-[#e7e1d6] bg-white/60 px-4 pb-20 pt-6 text-center text-xs text-slate-500 backdrop-blur md:py-7 dark:border-slate-800/80 dark:bg-slate-950/60 dark:text-slate-400">
            <div>
              <span className="font-display font-bold text-slate-800 dark:text-slate-200">
                GlobalChhanakya
              </span>{" "}
              &bull; Open Free-Access SSC &amp; Government Exam Platform (CGL, CHSL, MTS, CPO, Steno, GD)
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold">
              <Link href="/privacy" className="hover:text-amber-600 hover:underline dark:hover:text-amber-400">
                Privacy Notice (DPDP Act, 2023)
              </Link>
              <Link href="/terms" className="hover:text-amber-600 hover:underline dark:hover:text-amber-400">
                Terms &amp; Exam Disclaimer
              </Link>
              <Link href="/auth" className="hover:text-amber-600 hover:underline dark:hover:text-amber-400">
                Data Export &amp; Account Deletion
              </Link>
            </div>
          </footer>
          <GlobalAskDrawer />
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
