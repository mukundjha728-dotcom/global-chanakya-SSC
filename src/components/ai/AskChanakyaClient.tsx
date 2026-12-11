"use client";

import React, { useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import {
  useAppPreferences,
  type AskContextPayload,
} from "@/components/providers/AppPreferencesProvider";

let turnSeq = 0;
function nextTurnId(prefix: string): string {
  turnSeq += 1;
  return `${prefix}-${turnSeq}`;
}

const PROMPT_CHIPS: Array<{
  label: string;
  mode: AskContextPayload["mode"];
  suffix: string;
}> = [
  { label: "Give short trick", mode: "trick", suffix: "Give me the fastest SSC short trick for this." },
  { label: "Explain in simple Hinglish", mode: "hinglish", suffix: "Explain this in simple Hinglish." },
  { label: "Show PYQ angle", mode: "pyq", suffix: "What is the SSC PYQ angle here?" },
  { label: "Make 5 MCQs", mode: "mini_quiz", suffix: "Make 5 SSC exam-level MCQs on this topic." },
];

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  usedWebSearch?: boolean;
}

export function AskChanakyaPanel({
  initialPayload,
  compact = false,
}: {
  initialPayload?: AskContextPayload | null;
  compact?: boolean;
}) {
  const { lang } = useAppPreferences();
  const [query, setQuery] = useState(initialPayload?.initialQuery ?? "");
  const [mode, setMode] = useState<AskContextPayload["mode"]>(
    initialPayload?.mode ?? "doubt"
  );
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [quotaRemaining, setQuotaRemaining] = useState<string | null>(null);

  const sendQuery = async (overrideQuery?: string, overrideMode?: AskContextPayload["mode"]) => {
    const finalQuery = (overrideQuery ?? query).trim();
    const activeMode = overrideMode ?? mode;
    if (finalQuery.length < 2 || streaming) return;
    if (finalQuery.length > 400) {
      setErrorMsg("Please keep your query within 400 characters.");
      return;
    }

    setErrorMsg(null);
    setStreaming(true);
    const userTurn: ChatTurn = {
      id: nextTurnId("u"),
      role: "user",
      content: finalQuery,
    };
    const assistantId = nextTurnId("a");
    setTurns((prev) => [
      ...prev,
      userTurn,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    if (!overrideQuery) setQuery("");

    try {
      const res = await fetch("/api/ask-chanakya", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: finalQuery,
          language: lang,
          mode: activeMode,
          context: initialPayload?.context,
        }),
      });

      const remainingHeader = res.headers.get("X-Quota-Remaining");
      if (remainingHeader !== null) setQuotaRemaining(remainingHeader);
      const usedSearch = res.headers.get("X-Used-Web-Search") === "true";

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || `Request failed (${res.status})`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response stream available.");
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        setTurns((prev) =>
          prev.map((t) =>
            t.id === assistantId
              ? { ...t, content: t.content + chunk, usedWebSearch: usedSearch }
              : t
          )
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setErrorMsg(msg);
      setTurns((prev) => prev.filter((t) => t.id !== assistantId));
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Bot className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Ask Chanakya
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              24x7 SSC AI Mentor • Short Tricks, Mnemonics & PYQs
            </p>
          </div>
        </div>
        {quotaRemaining !== null && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {quotaRemaining} left today
          </span>
        )}
      </div>

      {initialPayload?.context?.articleHeadline && (
        <div className="border-b border-amber-200/70 bg-amber-50/70 px-4 py-2 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="font-semibold">Context:</span>{" "}
          {initialPayload.context.articleHeadline}
        </div>
      )}

      <div
        className={`flex-1 space-y-3 overflow-y-auto p-4 ${
          compact ? "max-h-[45vh]" : "min-h-[320px] max-h-[58vh]"
        }`}
      >
        {turns.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              Ask any SSC doubt in English or Hinglish:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-500 dark:text-slate-400">
              <li>&ldquo;Give me a Hinglish mnemonic for all 12 Constitutional Schedules&rdquo;</li>
              <li>&ldquo;Short trick for compound interest difference for 3 years&rdquo;</li>
              <li>&ldquo;Give me 5 SSC CGL Tier-2 level MCQs on Modern Indian History&rdquo;</li>
            </ul>
          </div>
        )}

        {turns.map((turn) => (
          <div
            key={turn.id}
            className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                turn.role === "user"
                  ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                  : "border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
              }`}
            >
              {turn.usedWebSearch && (
                <span className="mb-1 inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" /> Grounded with Live Search
                </span>
              )}
              <div>{turn.content || (streaming ? "Thinking..." : "")}</div>
            </div>
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="mx-4 mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Mobile-first Prompt Chips */}
      <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-4 pt-3 dark:border-slate-800">
        {PROMPT_CHIPS.map((chip) => (
          <button
            key={chip.mode}
            type="button"
            disabled={streaming}
            onClick={() => {
              setMode(chip.mode);
              if (query.trim().length >= 2) {
                void sendQuery(`${query.trim()} (${chip.label})`, chip.mode);
              } else {
                setQuery(chip.suffix);
              }
            }}
            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-500"
          >
            {chip.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuery();
        }}
        className="flex items-end gap-2 p-4 pt-2"
      >
        <div className="relative flex-1">
          <textarea
            rows={2}
            maxLength={400}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Paste a Quant/English/GK doubt or ask for 5 MCQs..."
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <span className="absolute bottom-1.5 right-2.5 text-[10px] text-slate-400">
            {query.length}/400
          </span>
        </div>
        <button
          type="submit"
          disabled={streaming || query.trim().length < 2}
          aria-label="Send query"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

export function GlobalAskDrawer() {
  const { askDrawerPayload, closeAskDrawer } = useAppPreferences();
  if (!askDrawerPayload) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4">
      <div className="relative w-full max-w-xl rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl dark:bg-slate-900">
        <button
          type="button"
          onClick={closeAskDrawer}
          aria-label="Close Ask Chanakya"
          className="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
        <AskChanakyaPanel
          key={`${askDrawerPayload.mode}:${askDrawerPayload.initialQuery}`}
          initialPayload={askDrawerPayload}
          compact
        />
      </div>
    </div>
  );
}
