-- v3.0 (17 Dec 2026): AI & ML features
-- Adds one on/off switch per committee for the "AI Insights" section
-- (payment-risk prediction, member groups, chatbot). Safe to run again.

alter table public.committee_settings
  add column if not exists ai_enabled boolean not null default true;

comment on column public.committee_settings.ai_enabled is
  'Show the AI Insights page, dashboard risk card and chatbot. Owner can switch it off in Settings.';
