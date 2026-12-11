import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppPreferencesProvider } from "@/components/providers/AppPreferencesProvider";
import { Navbar } from "@/components/layout/Navbar";
import { GlobalAskDrawer } from "@/components/ai/AskChanakyaClient";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "GlobalChhanakya — Free AI SSC & Govt Exam Preparation",
    template: "%s | GlobalChhanakya",
  },
  description:
    "Automated bilingual SSC Current Affairs, Static GK, Daily 10 MCQs, Ask Chanakya AI Mentor, free Monthly PDFs, and SSC utility tools — 100% free access.",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#f59e0b",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <AppPreferencesProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 md:pb-10">
            {children}
          </main>
          <footer className="hidden border-t border-slate-200 py-6 text-center text-xs text-slate-500 md:block dark:border-slate-800 dark:text-slate-400">
            GlobalChhanakya • Free Open-Access SSC & Government Exam Preparation (CGL, CHSL, MTS, CPO, Steno, GD)
          </footer>
          <GlobalAskDrawer />
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
