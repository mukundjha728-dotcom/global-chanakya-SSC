"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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

/** Inline formatter for **bold**, *italic*, and `code` tokens. */
function renderInlineTokens(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={i} className="italic text-amber-800 dark:text-amber-300">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[12px] text-slate-900 dark:bg-slate-700 dark:text-amber-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

/** Renders structured headings, MCQ options, Answer/Trick callouts, lists, and responsive tables. */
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

    if (/^---+$/.test(line)) {
      blocks.push(
        <hr
          key={`hr-${idx}`}
          className="my-2 border-[#e7e1d6] dark:border-slate-700/80"
        />
      );
      idx++;
      continue;
    }

    // Answer / Short-Trick Callout Block (> ...)
    if (line.startsWith(">")) {
      const calloutLines: string[] = [];
      while (idx < lines.length && lines[idx].trim().startsWith(">")) {
        calloutLines.push(lines[idx].trim().replace(/^>\s?/, ""));
        idx++;
      }
      blocks.push(
        <div
          key={`qt-${idx}`}
          className="my-2 rounded-xl border border-emerald-300/70 border-l-4 border-l-emerald-500 bg-emerald-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-950 dark:border-emerald-800/70 dark:border-l-emerald-400 dark:bg-emerald-950/35 dark:text-emerald-100"
        >
          {calloutLines.map((cl, ci) => (
            <p key={ci}>{renderInlineTokens(cl)}</p>
          ))}
        </div>
      );
      continue;
    }

    // Markdown table block with clean horizontal scroll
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
            className="custom-scroll my-2.5 overflow-x-auto rounded-xl border border-[#e7e1d6] bg-white dark:border-slate-700 dark:bg-slate-900"
          >
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="bg-[#f3efe8] font-bold text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                <tr>
                  {header.map((h, ci) => (
                    <th key={ci} className="px-3 py-2.5 whitespace-nowrap">
                      {renderInlineTokens(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeae1] dark:divide-slate-800">
                {body.map((row, ri) => (
                  <tr key={ri} className="align-top">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 leading-relaxed">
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

    // Headings (### Q1...)
    if (/^#{1,3}\s+/.test(line)) {
      const clean = line.replace(/^#{1,3}\s+/, "");
      blocks.push(
        <h4
          key={`h-${idx}`}
          className="mt-3 border-t border-[#efeae1] pt-2.5 font-display text-sm font-extrabold text-amber-700 first:mt-0 first:border-t-0 first:pt-0 dark:border-slate-700/60 dark:text-amber-300"
        >
          {renderInlineTokens(clean)}
        </h4>
      );
      idx++;
      continue;
    }

    // Bullet list block (- / * / •)
    if (/^[-*•]\s+/.test(line)) {
      const bullets: string[] = [];
      while (idx < lines.length && /^[-*•]\s+/.test(lines[idx].trim())) {
        bullets.push(lines[idx].trim().replace(/^[-*•]\s+/, ""));
        idx++;
      }
      blocks.push(
        <ul key={`ul-${idx}`} className="space-y-1.5 pl-1">
          {bullets.map((b, bi) => (
            <li key={bi} className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              <span className="leading-relaxed">{renderInlineTokens(b)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list block (1. / 2.)
    if (/^\d+[.)]\s+/.test(line)) {
      const numbered: string[] = [];
      while (idx < lines.length && /^\d+[.)]\s+/.test(lines[idx].trim())) {
        numbered.push(lines[idx].trim());
        idx++;
      }
      blocks.push(
        <ol key={`ol-${idx}`} className="space-y-1.5 pl-1">
          {numbered.map((n, ni) => (
            <li key={ni} className="leading-relaxed">
              {renderInlineTokens(n)}
            </li>
          ))}
        </ol>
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
  onClose,
}: {
  initialPayload?: AskContextPayload | null;
  compact?: boolean;
  onClose?: () => void;
}) {
  const { lang } = useAppPreferences();
  const [query, setQuery] = useState(
    initialPayload?.autoSend ? "" : (initialPayload?.initialQuery ?? "")
  );
  const [mode, setMode] = useState<AskContextPayload["mode"]>(
    initialPayload?.mode ?? "doubt"
  );
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [quotaRemaining, setQuotaRemaining] = useState<string | null>(null);
  const autoSentRef = useRef(false);

  const sendQuery = useCallback(
    async (overrideQuery?: string, overrideMode?: AskContextPayload["mode"]) => {
      const finalQuery = (overrideQuery ?? query).trim();
      const activeMode = overrideMode ?? mode;
      if (finalQuery.length < 2) return;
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
    },
    [initialPayload, lang, mode, query]
  );

  useEffect(() => {
    if (initialPayload?.autoSend && initialPayload.initialQuery && !autoSentRef.current) {
      autoSentRef.current = true;
      queueMicrotask(() => {
        void sendQuery(initialPayload.initialQuery, initialPayload.mode);
      });
    }
  }, [initialPayload, sendQuery]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-t-3xl border border-[#e7e1d6] bg-white shadow-sm sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900/95">
      {/* Header with non-overlapping quota pill + optional close button */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#efeae1] bg-gradient-to-r from-[#faf8f5] to-white px-4 py-3.5 sm:px-5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-xs">
            <Bot className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-display text-sm font-extrabold text-slate-900 dark:text-white">
                Ask Chanakya
              </h2>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              24x7 SSC Mentor &bull; Short Tricks, Mnemonics &amp; PYQ Angles
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {quotaRemaining !== null && (
            <span className="rounded-full border border-[#e7e1d6] bg-white px-3 py-1 font-mono text-[11px] font-bold text-slate-600 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {quotaRemaining} left
            </span>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Ask Chanakya"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e7e1d6] bg-white text-slate-500 transition hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {initialPayload?.context?.articleHeadline && (
        <div className="shrink-0 border-b border-amber-200/80 bg-amber-50/80 px-4 py-2 text-xs text-amber-950 sm:px-5 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="font-bold">News Context:</span>{" "}
          {initialPayload.context.articleHeadline}
        </div>
      )}

      {/* Scrollable Chat Transcript */}
      <div
        className={`custom-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-5 ${
          compact ? "min-h-0" : "min-h-[340px] max-h-[60vh]"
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
              className={`rounded-2xl px-4 py-3 text-sm ${
                turn.role === "user"
                  ? "max-w-[85%] bg-slate-900 font-medium text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                  : "w-full border border-[#e7e1d6] bg-[#faf8f5] text-slate-800 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-100"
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
        <div className="mx-4 mb-2 shrink-0 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Mobile-first Prompt Chips */}
      <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-t border-[#efeae1] px-4 pt-3 dark:border-slate-800">
        {PROMPT_CHIPS.map((chip) => (
          <button
            key={chip.mode}
            type="button"
            disabled={streaming}
            onClick={() => {
              setMode(chip.mode);
              if (query.trim().length >= 2) {
                const textToSend = query.trim();
                setQuery("");
                void sendQuery(`${textToSend} (${chip.label})`, chip.mode);
              } else {
                const contextHint =
                  initialPayload?.context?.articleHeadline ||
                  initialPayload?.context?.questionText ||
                  initialPayload?.initialQuery ||
                  "this SSC topic";
                void sendQuery(
                  `${chip.suffix} Topic: ${contextHint}`.slice(0, 400),
                  chip.mode
                );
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
          if (!streaming) void sendQuery();
        }}
        className="shrink-0 p-4 pt-2.5"
      >
        <div className="flex items-end gap-2">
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
        </div>
        <p className="mt-1.5 text-[10px] text-slate-400">
          Do not enter Aadhaar, phone numbers, or sensitive personal info.
        </p>
      </form>
    </div>
  );
}

export function GlobalAskDrawer() {
  const { askDrawerPayload, closeAskDrawer } = useAppPreferences();
  if (!askDrawerPayload) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4 md:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAskDrawer();
      }}
    >
      <div className="flex h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:h-[85vh] sm:max-h-[820px] sm:w-[94vw] sm:max-w-3xl sm:rounded-3xl lg:max-w-4xl dark:bg-slate-900">
        <AskChanakyaPanel
          key={`${askDrawerPayload.mode}:${askDrawerPayload.initialQuery}`}
          initialPayload={askDrawerPayload}
          compact
          onClose={closeAskDrawer}
        />
      </div>
    </div>
  );
}
