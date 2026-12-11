# GlobalChhanakya — Step-by-Step Implementation Plan

This plan decomposes [PRD.md](file:///c:/Users/mukun/OneDrive/Desktop/Global%20Chanakya%20SSC/PRD.md) into sequential, verifiable build steps across **Foundation**, **Phase 1 (MVP & Core Automation)**, **Phase 2 (Retention, Bilingual, Tools & Distribution)**, **Phase 3 (Study Depth, Analytics & Auto-PDFs)**, and **Hardening & Launch**.

> **Anti-Hallucination & Accuracy Rules**
> 1. **No invented facts or specifications:** Official SSC photo/signature pixel & KB limits, age-cut-off rules, and RSS feed URLs must be verified against official SSC notifications and publisher feeds at implementation time rather than guessed.
> 2. **Strict PRD scope:** No billing tables, no payment gateways (Razorpay/Stripe), and no paywalls.
> 3. **Verify every step:** Each step ends with an explicit verification gate (typecheck, schema check, unit test, or end-to-end test) before moving to the next.

---

## Step 0: Environment, Credentials & Project Architecture Setup

1. **Initialize Next.js App Router Project**
   * Scaffold Next.js (TypeScript, App Router, Tailwind CSS, ESLint).
   * Configure clean mobile-first typography (system/variable fonts), Tailwind dark mode (`class` strategy), and lightweight SVG icon setup.
2. **Environment Variable Contract (`.env.example` & server-only validation)**
   * Define required server-only secrets (never exposed to `NEXT_PUBLIC_*`):
     * `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
     * `GROQ_API_KEY`
     * `SEARCH_API_KEY` (Tavily / Serper.dev / Brave Search)
     * `FALLBACK_LLM_API_KEY` (Gemini Flash / OpenRouter — optional fallback for 429/5xx)
     * `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
     * `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`, `TELEGRAM_ADMIN_CHAT_ID`
     * `ONESIGNAL_APP_ID`, `ONESIGNAL_REST_API_KEY`
     * `CRON_SECRET`
3. **Verification Gate**
   * App boots locally (`npm run dev`), TypeScript compiles cleanly, and env validation fails loudly if required server keys are missing in production mode.

---

## Step 1: Database Schema, Migrations & Row-Level Security (Supabase PostgreSQL)

Implement the exact 6 tables defined in Section 7 of [PRD.md](file:///c:/Users/mukun/OneDrive/Desktop/Global%20Chanakya%20SSC/PRD.md) with zero billing tables:

1. **`users`** — `id` (UUID, PK), `name`, `email`, `target_exam` (`CGL`, `CHSL`, `MTS`, `CPO`, `GD`), `preferred_lang` (`EN`, `HI`), `current_streak`, `longest_streak`, `streak_freezes`, `xp_points`, `daily_ai_queries_used`, `last_active_date`, `created_at`.
2. **`daily_articles`** — `id` (UUID, PK), `publish_date` (indexed), `slug` (unique, indexed), `category`, `headline_en`, `headline_hi`, `bullets_json`, `static_gk_json`, `source_name`, `source_url`, `error_reports_count`, `is_published`, `created_at`.
3. **`questions`** — `id` (UUID, PK), `article_id` (UUID, FK nullable), `subject` (`CA`, `Polity`, `History`, `Geography`, `Economy`, `Science`, `English`, `Quant`, `Reasoning`, `Computer`), `topic`, `difficulty`, `question_en`, `question_hi`, `options_json`, `correct_index`, `explanation_en`, `explanation_hi`, `is_pyq`, `exam_tag`, `created_at`.
4. **`quiz_attempts`** — `id` (UUID, PK), `user_id` (UUID, FK), `quiz_date`, `quiz_type` (`daily_10`, `capsule`, `topic_practice`), `score`, `total_questions`, `time_taken_sec`, `subject_breakdown_json`, `wrong_question_ids_json`, `completed_at`.
5. **`ask_chanakya_logs`** — `id` (UUID, PK), `user_id` (UUID, FK nullable), `session_id`, `query_text`, `response_text`, `used_web_search`, `is_bookmarked`, `tokens_used`, `created_at`.
6. **`exam_alerts`** — `id` (UUID, PK), `exam_name`, `title`, `event_type` (`Notification`, `Admit Card`, `Exam Date`, `Result`), `start_date`, `last_date`, `official_link`, `is_active`, `updated_at`.
7. **Indexes & Row-Level Security (RLS)**
   * Enable RLS on all user tables (`users`, `quiz_attempts`, `ask_chanakya_logs`) so authenticated users only read/write their own rows.
   * Allow public read access only to published `daily_articles`, `questions`, and active `exam_alerts`.
   * Restrict cron/admin writes to the server-side Supabase Service Role client.
8. **Verification Gate**
   * SQL migrations run cleanly; RLS policies tested for anonymous vs. authenticated vs. service-role access.

---

## Step 2: Zod Contracts, Groq Client & Caching/Rate-Limit Layer

1. **Shared Zod Schemas (`src/lib/schemas/`)**
   * Enforce the exact Groq structured JSON output contract from Section 5.2 of [PRD.md](file:///c:/Users/mukun/OneDrive/Desktop/Global%20Chanakya%20SSC/PRD.md):
     * `date`, `category` (one of the 9 PRD categories), `slug`, `headline_en`, `headline_hi`, `exam_bullets_en`, `exam_bullets_hi`, `static_gk_link` (`topic`, `facts_en`, `facts_hi`), `mcq` (`question_en`, `question_hi`, `options_en` [4], `options_hi` [4], `correct_index` [0–3], `explanation_en`, `explanation_hi`), `source_name`, `source_url`.
   * Validate all API inputs (400-character max cap on Ask Chanakya queries, sanitized strings).
2. **Groq Client with Retry & Fallback (`src/lib/ai/`)**
   * Primary batch/mentor model: Llama 3.3 70B on Groq (`response_format: { type: "json_object" }` for pipelines, streaming for chat).
   * Lightweight 8B router model on Groq for intent classification and live-search routing.
   * Exponential backoff retry (up to 2 automatic retries on Zod validation failure; retry/fallback to secondary LLM endpoint on 429/5xx).
3. **Upstash Redis Layer (`src/lib/redis/`)**
   * Fair-use quota tracker:
     * Guest (IP-based): max 5 Ask Chanakya queries/day.
     * Logged-in user: max 20–25 Ask Chanakya queries/day.
   * Normalized query cache for common static SSC questions (Constitutional Articles, Grammar rules, common Static GK tricks) to return answers without consuming LLM tokens.
4. **Verification Gate**
   * Unit tests verify Zod schema rejects malformed JSON, accepts valid PRD contract JSON, enforces 400-char limit, and triggers rate-limit responses at thresholds.

---

## Step 3: Automated 5:00 AM IST Daily Content Pipeline (Phase 1 Core)

Build the end-to-end pipeline described in Section 5.1 of [PRD.md](file:///c:/Users/mukun/OneDrive/Desktop/Global%20Chanakya%20SSC/PRD.md):

1. **Self-Search & RSS Ingestion (`src/lib/pipeline/ingest.ts`)**
   * Fetch official RSS feeds (verified PIB, RBI, major national dailies, SSC portal updates) via `rss-parser`.
   * Run targeted web search queries (India current affairs, PIB releases, RBI updates, awards, sports, appointments) via Tavily / Serper.dev / Brave Search API.
2. **Deduplication & Noise Filtering (`src/lib/pipeline/dedupe.ts`)**
   * Compare incoming headlines and URLs against the last 3 days of `daily_articles` in PostgreSQL and drop duplicates.
3. **Search-Grounded AI Generation (`src/lib/pipeline/generate.ts`)**
   * Pass only fetched RSS/Search excerpts as factual grounding (never generate current affairs from model memory; enforce original rewritten bullets rather than verbatim publisher prose).
   * Select top 8–12 (target 10) SSC-relevant items across the 9 categories, generate bilingual notes (`EN` + `HI`), Static GK auto-connectors, and 10 MCQs.
   * Validate with Zod (auto-retry up to 2 times on malformed JSON).
4. **Persistence, ISR & Failure Alerts (`src/app/api/cron/daily/route.ts` + GitHub Actions / Vercel Cron)**
   * Protected by `CRON_SECRET`.
   * Insert verified records into `daily_articles` and `questions`.
   * Trigger Next.js On-Demand ISR revalidation (`revalidatePath` / `revalidateTag`) so new SEO pages go live immediately.
   * Send automated failure alert to admin via Telegram Bot / email on any exception or validation failure.
5. **Verification Gate**
   * Dry-run test with mock RSS/search fixtures validates dedupe, Zod validation, DB insertion, and admin failure alert behavior on simulated failure.

---

## Step 4: Phase 1 UI — Homepage, Daily Digest, Static GK & Daily 10 Quiz

1. **App Shell & Mobile-First Reading Experience**
   * Clean, distraction-free layout optimized for 6-inch Android screens on 4G (no pop-ups, blinking banners, or auto-playing videos).
   * Persistent one-tap **Dark Mode** toggle.
   * Basic language preference state (prepares for full Phase 2 toggle).
2. **Daily Current Affairs & Static GK Hub (`/`, `/current-affairs`, `/current-affairs/[slug]`)**
   * Displays today's 8–12 exam-relevant cards grouped/filterable by the 9 PRD categories.
   * Each card shows: headline, crisp exam bullets, **Static GK Auto-Connector** block, primary `source_name` + external `source_url`, **"Ask Chanakya about this"** button, and **"Report Error"** button (increments `error_reports_count`).
3. **Interactive Daily 10 Challenge (`/daily-quiz`)**
   * Timed 10-question MCQ quiz playable **without login**.
   * Instant feedback per question with crisp explanation and direct **"Ask Chanakya why"** link on wrong answers.
   * Post-quiz summary screen prompting optional free sign-in to save streaks and XP.
4. **Verification Gate**
   * Mobile viewport check (360px width), zero horizontal overflow, dark mode works across all cards, guest can complete Daily 10 quiz end-to-end.

---

## Step 5: "Ask Chanakya" v1 — Streaming AI Mentor & Guardrails (Phase 1)

1. **Streaming API Endpoint (`/api/ask-chanakya`)**
   * Enforces CORS, input sanitization, 400-character limit, and Upstash Redis quota check (5/day guest IP, 20–25/day authenticated).
   * Checks Redis normalized cache first; returns cached response immediately if hit.
   * Runs lightweight 8B intent classifier:
     * Out of SSC/govt exam scope -> returns polite redirect without calling primary 70B model.
     * In scope -> streams structured bulleted mentor response from primary Groq model (with short trick / mnemonic / mini-quiz formatting).
   * Logs query, response, `tokens_used`, and `session_id` to `ask_chanakya_logs`.
2. **Mobile-First Chat UI (`/ask-chanakya` + contextual drawer/modal)**
   * Pre-built **Prompt Chips** above the input bar:
     * *"Give short trick"*
     * *"Explain in simple Hinglish"*
     * *"Show PYQ angle"*
     * *"Make 5 MCQs"*
   * Supports pre-filled context from **"Ask Chanakya about this"** (news card -> probable exam angles + 2 practice questions) and **"Ask Chanakya why"** (wrong quiz answer).
3. **Verification Gate**
   * Test off-topic prompt rejection, >400-char rejection, streaming response rendering, Redis cache hit on repeat static query, and quota enforcement on the 6th guest request.

---

## Step 6: Phase 1 Foundational SEO

1. **Programmatic Daily Pages**
   * Route structure matching `/current-affairs/[date]-ssc-notes` (e.g., `/current-affairs/12-december-2026-ssc-notes`) with ISR, canonical URLs, dynamic meta titles/descriptions, and dynamic Open Graph images.
2. **Structured Data & Crawling**
   * Inject `NewsArticle`, `FAQPage`, and `Quiz` JSON-LD schema markup.
   * Auto-updating `/sitemap.xml` and `/robots.txt`.
3. **Verification Gate**
   * Inspect rendered HTML for canonical tags, OG metadata, valid JSON-LD, and `sitemap.xml` output.

---

## Step 7: Phase 2 — Auth, Streaks, Gamification, Bilingual Toggle & Shareable Scorecard

1. **Supabase Auth (Google One-Tap / Email)**
   * Onboarding profile selection: `target_exam` (`CGL`, `CHSL`, `MTS`, `CPO`, `GD`) and `preferred_lang` (`EN`, `HI`).
   * Post-quiz guest-to-user claim flow so a guest's just-completed Daily 10 score isn't lost on sign-in.
2. **Habit & Gamification Engine**
   * Daily Streak Counter (`current_streak`, `longest_streak`).
   * **Streak Freeze** reward automatically unlocked upon completing a 7-day streak (`streak_freezes`).
   * **XP Points** and **Weekly Leaderboard** ranked by accuracy and completion speed (`time_taken_sec`).
3. **Full One-Click Bilingual Toggle (`EN` ↔ `HI/Hinglish`)**
   * Switches headlines, exam bullets, Static GK facts, quiz questions, options, and explanations seamlessly across the site.
4. **Shareable Scorecard Generator**
   * Generates a clean downloadable/shareable image card (`html-to-image` or Next.js OG image route) showing score, accuracy, current streak, and subtle `GlobalChhanakya` watermark sized for WhatsApp Status & Instagram Stories.
5. **Verification Gate**
   * Test 7-day streak freeze unlock logic, leaderboard sorting tie-breakers (accuracy + speed), bilingual toggle across all components, and scorecard PNG generation.

---

## Step 8: Phase 2 — Automated Distribution (Telegram Bot & Web Push) + PWA

1. **Telegram Broadcast Integration**
   * Extend the daily pipeline / 7:00 AM IST trigger to post formatted morning summary to the official Telegram channel: top 3 exam headlines, 1 native Telegram MCQ poll, and direct links to the full digest and Daily 10 quiz.
2. **OneSignal Web Push Notifications**
   * Opt-in prompt (non-intrusive, after value delivery) + morning push notification (*"Today's 10 SSC Current Affairs MCQs are live — protect your streak"*).
3. **PWA Support**
   * Valid `manifest.webmanifest`, app icons, and lightweight service worker caching for *"Add to Home Screen"* offline-resilient shell.
4. **Verification Gate**
   * Test Telegram message + poll formatting against a test channel/bot; validate PWA manifest and service worker registration in Lighthouse/DevTools.

---

## Step 9: Phase 2 — Client-Side SSC Utility Micro-Tools & Exam Alerts Radar

1. **SSC Photo & Signature Resizer (`/tools/ssc-photo-signature-resizer`)**
   * 100% browser-based (HTML5 Canvas API + JS, zero server upload/compute).
   * Verify official SSC pixel dimensions and KB limits before locking presets; include custom dimension/KB controls as fallback.
2. **SSC Age Eligibility Calculator (`/tools/ssc-age-calculator`)**
   * 100% client-side calculation across **CGL, CHSL, CPO, MTS, and GD** using DOB, category relaxation rules, and official cut-off dates (verified against current official SSC notices).
3. **Automated Exam Alerts Radar (`/exam-alerts`)**
   * Ingestion script polling official SSC feeds / verified govt exam portals into `exam_alerts`.
   * Filterable timeline UI by `event_type` (`Notification`, `Admit Card`, `Exam Date`, `Result`) showing `start_date`, `last_date`, and `official_link`.
4. **Verification Gate**
   * Test image resize output exact pixel dimensions & KB ceiling client-side; unit-test age eligibility edge cases (leap years, boundary dates, categories); verify zero network upload during image resize.

---

## Step 10: Phase 3 — Subject Capsules, PYQ Bank & Ask Chanakya v2 (Live Search RAG)

1. **Rotating Daily Subject Capsules**
   * Automated daily micro-sets in `questions`:
     * **English:** 5 PYQ-style Vocabulary, Idioms & Phrases, or One-Word Substitutions.
     * **Quant:** 3 shortcut formulas or quick-solve problems.
     * **Reasoning:** 3 high-frequency pattern/series or analogy drills.
     * **GA & Computer:** 5 rapid-fire Static GK and Computer Knowledge pointers.
2. **Searchable Topic-Wise PYQ Bank (`/pyq-bank`)**
   * Filter by `subject`, `topic`, `difficulty`, and `exam_tag` (`is_pyq = true`), with bilingual toggle and **"Ask Chanakya"** integration.
3. **Ask Chanakya v2 Upgrade**
   * **Live Search Grounding (RAG):** When the 8B router detects a time-sensitive query (current appointments, latest stats, recent events), fetch snippets via Tavily/Serper and inject as grounded context into the 70B prompt (`used_web_search = true`).
   * **Saved Doubt Bookmarks:** Logged-in users can bookmark and revisit past Q&As (`is_bookmarked = true`).
   * **Interactive In-Chat Mini-Quizzes:** Structured interactive MCQ cards rendered inside chat when the user requests topic quizzes.
4. **Verification Gate**
   * Verify static query hits cache / skips web search, while time-sensitive query triggers search grounding and logs `used_web_search = true`; test bookmark persistence.

---

## Step 11: Phase 3 — Free Monthly Auto-PDF Compiler & Weak-Topic Analytics

1. **Automated Monthly PDF Compiler**
   * Month-end GitHub Actions job using `@react-pdf/renderer` or Playwright to compile the month's `daily_articles`, Static GK blocks, and `questions` + answer keys into a lightweight PDF with subtle `GlobalChhanakya` headers/footers.
   * Upload to Supabase Storage / Cloudflare R2 and publish on SEO hub `/current-affairs/[month-year]-pdf-and-mcqs`.
2. **Free Weak-Topic Analytics Dashboard (`/analytics`)**
   * Aggregates logged-in user's `quiz_attempts` (`subject_breakdown_json`, `wrong_question_ids_json`) across Polity, Economy, Geography, Current Affairs, English, and Quant.
   * Surfaces lowest-accuracy topics with a one-click **"Revise Weak Topic with Ask Chanakya"** button that launches a targeted study/quiz session.
3. **Verification Gate**
   * Generate a sample monthly PDF from seeded month data and verify file size, bilingual/clean rendering, and answer key accuracy; verify analytics accuracy math against known quiz attempts.

---

## Step 12: Performance, Security Audit & Launch Readiness

1. **Performance Target Verification**
   * Test mobile 4G throttling for **sub-2-second First Contentful Paint (FCP)**.
   * Confirm zero heavy unoptimized images and clean Lighthouse PWA/SEO scores.
2. **Security & Abuse Verification**
   * Confirm no secret keys in client bundle.
   * Verify RLS policies, `/api/ask-chanakya` rate limiting, CORS headers, and input sanitization.
   * Verify `"Report Error"` workflow and cron failure alert delivery.
3. **Domain & Search Console**
   * Point custom domain (`globalchhanakya.com` / `.in`), submit `sitemap.xml` to Google Search Console, and verify live production cron run.
