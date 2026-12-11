-- Grant schema and table privileges for Supabase API roles (anon, authenticated, service_role)
-- RLS policies from 001_initial_schema.sql continue to enforce row-level isolation.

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
