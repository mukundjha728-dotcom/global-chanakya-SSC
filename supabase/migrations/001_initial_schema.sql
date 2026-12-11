-- GlobalChhanakya Initial PostgreSQL Schema (Supabase)
-- Free-access architecture: intentionally omits billing/subscription tables.

create extension if not exists "pgcrypto";

-- 1. users
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null unique,
  target_exam text not null default 'CGL' check (target_exam in ('CGL', 'CHSL', 'MTS', 'CPO', 'GD')),
  preferred_lang text not null default 'EN' check (preferred_lang in ('EN', 'HI')),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  streak_freezes integer not null default 0 check (streak_freezes >= 0),
  xp_points integer not null default 0 check (xp_points >= 0),
  daily_ai_queries_used integer not null default 0 check (daily_ai_queries_used >= 0),
  last_active_date date,
  created_at timestamptz not null default now()
);

-- 2. daily_articles
create table if not exists public.daily_articles (
  id uuid primary key default gen_random_uuid(),
  publish_date date not null,
  slug text not null unique,
  category text not null check (
    category in (
      'National',
      'International',
      'Economy & Banking',
      'Appointments',
      'Awards & Honours',
      'Sports',
      'Defence',
      'Science & Tech',
      'Government Schemes'
    )
  ),
  headline_en text not null,
  headline_hi text not null,
  bullets_json jsonb not null default '{"en": [], "hi": []}'::jsonb,
  static_gk_json jsonb not null default '{"topic": "", "facts_en": [], "facts_hi": []}'::jsonb,
  source_name text not null,
  source_url text not null,
  error_reports_count integer not null default 0 check (error_reports_count >= 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_daily_articles_publish_date
  on public.daily_articles (publish_date desc);

-- 3. questions
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid references public.daily_articles(id) on delete set null,
  subject text not null check (
    subject in (
      'CA',
      'Polity',
      'History',
      'Geography',
      'Economy',
      'Science',
      'English',
      'Quant',
      'Reasoning',
      'Computer'
    )
  ),
  topic text not null,
  difficulty text not null default 'Moderate' check (difficulty in ('Easy', 'Moderate', 'Hard')),
  question_en text not null,
  question_hi text not null,
  options_json jsonb not null default '{"en": [], "hi": []}'::jsonb,
  correct_index integer not null check (correct_index >= 0 and correct_index <= 3),
  explanation_en text not null,
  explanation_hi text not null,
  is_pyq boolean not null default false,
  exam_tag text,
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_article_id on public.questions (article_id);
create index if not exists idx_questions_subject_topic on public.questions (subject, topic);
create index if not exists idx_questions_is_pyq on public.questions (is_pyq) where is_pyq = true;

-- 4. quiz_attempts
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  quiz_date date not null,
  quiz_type text not null check (quiz_type in ('daily_10', 'capsule', 'topic_practice')),
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions > 0),
  time_taken_sec integer not null check (time_taken_sec >= 0),
  subject_breakdown_json jsonb not null default '{}'::jsonb,
  wrong_question_ids_json jsonb not null default '[]'::jsonb,
  completed_at timestamptz not null default now()
);

create index if not exists idx_quiz_attempts_user_date
  on public.quiz_attempts (user_id, quiz_date desc);

-- 5. ask_chanakya_logs
create table if not exists public.ask_chanakya_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  session_id text not null,
  query_text text not null,
  response_text text not null,
  used_web_search boolean not null default false,
  is_bookmarked boolean not null default false,
  tokens_used integer not null default 0 check (tokens_used >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_ask_chanakya_user_created
  on public.ask_chanakya_logs (user_id, created_at desc);

-- 6. exam_alerts
create table if not exists public.exam_alerts (
  id uuid primary key default gen_random_uuid(),
  exam_name text not null,
  title text not null,
  event_type text not null check (event_type in ('Notification', 'Admit Card', 'Exam Date', 'Result')),
  start_date date,
  last_date date,
  official_link text not null,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists idx_exam_alerts_active_updated
  on public.exam_alerts (is_active, updated_at desc);

-- Atomic helper for community "Report Error" button
create or replace function public.increment_article_error_report(target_article_id uuid)
returns void
language sql
security definer
as $$
  update public.daily_articles
  set error_reports_count = error_reports_count + 1
  where id = target_article_id and is_published = true;
$$;

-- Row-Level Security (RLS)
alter table public.users enable row level security;
alter table public.daily_articles enable row level security;
alter table public.questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.ask_chanakya_logs enable row level security;
alter table public.exam_alerts enable row level security;

-- users policies
create policy "Users can view own profile"
  on public.users for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.users for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.users for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- daily_articles policies (public read for published rows; writes via service role only)
create policy "Public can read published articles"
  on public.daily_articles for select
  using (is_published = true);

-- questions policies (public read; writes via service role only)
create policy "Public can read questions"
  on public.questions for select
  using (true);

-- quiz_attempts policies
create policy "Users can read own quiz attempts"
  on public.quiz_attempts for select
  using (auth.uid() = user_id);

create policy "Users can insert own quiz attempts"
  on public.quiz_attempts for insert
  with check (auth.uid() = user_id);

-- ask_chanakya_logs policies
create policy "Users can read own ask chanakya logs"
  on public.ask_chanakya_logs for select
  using (auth.uid() = user_id);

create policy "Users can update own bookmarks"
  on public.ask_chanakya_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- exam_alerts policies (public read for active alerts; writes via service role only)
create policy "Public can read active exam alerts"
  on public.exam_alerts for select
  using (is_active = true);

-- Schema & role privileges (RLS continues to enforce row-level isolation)
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines in schema public to service_role;
grant select on public.daily_articles to anon, authenticated;
grant select on public.questions to anon, authenticated;
grant select on public.exam_alerts to anon, authenticated;
grant select, insert, update on public.users to authenticated;
grant select, insert on public.quiz_attempts to authenticated;
grant select, update on public.ask_chanakya_logs to authenticated;
grant execute on function public.increment_article_error_report(uuid) to service_role;
