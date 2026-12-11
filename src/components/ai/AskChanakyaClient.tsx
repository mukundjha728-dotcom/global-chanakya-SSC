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

/** Lightweight inline formatter for bold (**text**) and inline code (`code`). */
function renderInlineTokens(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[12px] text-slate-900 dark:bg-slate-700 dark:text-amber-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

/** Renders structured markdown bullets, headings, and tables cleanly without raw asterisks/pipes. */
function FormattedMentorText({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let idx = 0;

  while (idx < lines.length) {
    const line = lines[idx].trim();

    if (!line) {
      idx++;
      continue;
    }

    // Markdown table block
    if (line.startsWith("|") && line.endsWith("|")) {
      const tableLines: string[] = [];
      while (idx < lines.length && lines[idx].trim().startsWith("|")) {
        tableLines.push(lines[idx].trim());
        idx++;
      }
      const rows = tableLines
        .filter((r) => !/^\|[\s:-]+\|/.test(r))
        .map((r) =>
          r
            .slice(1, -1)
            .split("|")
            .map((cell) => cell.trim())
        );

      if (rows.length > 0) {
        const [header, ...body] = rows;
        blocks.push(
          <div
            key={`tbl-${idx}`}
            className="my-2 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700"
          >
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                <tr>
                  {header.map((h, ci) => (
                    <th key={ci} className="px-3 py-2">
                      {renderInlineTokens(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
                {body.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-1.5">
                        {renderInlineTokens(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    // Headings
    if (/^#{1,3}\s+/.test(line)) {
      const clean = line.replace(/^#{1,3}\s+/, "");
      blocks.push(
        <h4
          key={`h-${idx}`}
          className="mt-2 font-display text-sm font-extrabold text-amber-700 dark:text-amber-300"
        >
          {renderInlineTokens(clean)}
        </h4>
      );
      idx++;
      continue;
    }

    // Bullet list block
    if (/^[-*•]\s+/.test(line)) {
      const bullets: string[] = [];
      while (idx < lines.length && /^[-*•]\s+/.test(lines[idx].trim())) {
        bullets.push(lines[idx].trim().replace(/^[-*•]\s+/, ""));
        idx++;
      }
      blocks.push(
        <ul key={`ul-${idx}`} className="space-y-1.5 pl-1">
          {bullets.map((b, bi) => (
            <li key={bi} className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              <span>{renderInlineTokens(b)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    blocks.push(
      <p key={`p-${idx}`} className="leading-relaxed">
        {renderInlineTokens(line)}
      </p>
    );
    idx++;
  }

  return <div className="space-y-2">{blocks}</div>;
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
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#e7e1d6] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex items-center justify-between border-b border-[#efeae1] bg-gradient-to-r from-[#faf8f5] to-white px-5 py-3.5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-xs">
            <Bot className="h-4.5 w-4.5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                Ask Chanakya
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              24x7 SSC Mentor &bull; Short Tricks, Mnemonics &amp; PYQ Angles
            </p>
          </div>
        </div>
        {quotaRemaining !== null && (
          <span className="rounded-full border border-[#e7e1d6] bg-white px-3 py-1 font-mono text-[11px] font-bold text-slate-600 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {quotaRemaining} left
          </span>
        )}
      </div>

      {initialPayload?.context?.articleHeadline && (
        <div className="border-b border-amber-200/80 bg-amber-50/80 px-5 py-2.5 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="font-bold">News Context:</span>{" "}
          {initialPayload.context.articleHeadline}
        </div>
      )}

      <div
        className={`flex-1 space-y-4 overflow-y-auto p-4 sm:p-5 ${
          compact ? "max-h-[45vh]" : "min-h-[340px] max-h-[58vh]"
        }`}
      >
        {turns.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#dfd7ca] bg-[#faf8f5]/70 p-4 text-sm dark:border-slate-700 dark:bg-slate-800/40">
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Try asking Chanakya in English or Hinglish:
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                "Give me a Hinglish mnemonic for all 12 Constitutional Schedules",
                "Short trick for 3-year Compound Interest vs Simple Interest difference",
                "Give me 5 SSC CGL Tier-2 level MCQs on Modern Indian History",
                "Explain Fundamental Rights Articles 14 to 18 with exam traps",
              ].map((sample, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setQuery(sample)}
                  className="rounded-xl border border-[#e7e1d6] bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-amber-400 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-amber-500"
                >
                  &ldquo;{sample}&rdquo;
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn) => (
          <div
            key={turn.id}
            className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm ${
                turn.role === "user"
                  ? "bg-slate-900 font-medium text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                  : "border border-[#e7e1d6] bg-[#faf8f5] text-slate-800 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-100"
              }`}
            >
              {turn.usedWebSearch && (
                <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" /> Grounded with Live Search
                </span>
              )}
              {turn.role === "user" ? (
                <div className="whitespace-pre-wrap">{turn.content}</div>
              ) : turn.content ? (
                <FormattedMentorText text={turn.content} />
              ) : (
                <span className="text-xs text-slate-400">
                  {streaming ? "Thinking..." : ""}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="mx-4 mb-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Mobile-first Prompt Chips */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-[#efeae1] px-4 pt-3 dark:border-slate-800">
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
            className="shrink-0 rounded-full border border-[#e7e1d6] bg-[#faf8f5] px-3 py-1 text-[11px] font-bold text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-500"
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
        className="flex items-end gap-2 p-4 pt-2.5"
      >
        <div className="relative flex-1">
          <textarea
            rows={2}
            maxLength={400}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Paste a Quant/English/GK doubt or ask for 5 MCQs..."
            className="w-full resize-none rounded-2xl border border-[#e7e1d6] bg-[#faf8f5] px-3.5 py-2.5 pr-14 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900"
          />
          <span className="absolute bottom-2 right-3 font-mono text-[10px] text-slate-400 tabular-nums">
            {query.length}/400
          </span>
        </div>
        <button
          type="submit"
          disabled={streaming || query.trim().length < 2}
          aria-label="Send query"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-sm transition hover:brightness-105 disabled:opacity-50"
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="relative w-full max-w-xl rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-slate-900">
        <button
          type="button"
          onClick={closeAskDrawer}
          aria-label="Close Ask Chanakya"
          className="absolute right-3.5 top-3.5 z-10 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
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
