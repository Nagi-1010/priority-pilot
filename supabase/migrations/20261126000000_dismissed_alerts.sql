-- ============================================================================
-- Step 5: alerts the user marked «تمت المراجعة».
-- An alert key is "type:task_id:date", so a dismissed alert comes back on its own
-- when the task's due date changes (the new key has no row here).
-- Run once in the Supabase SQL Editor (safe to re-run).
-- ============================================================================

create table if not exists public.dismissed_alerts (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  alert_key   text not null check (char_length(alert_key) between 1 and 300),
  created_at  timestamptz not null default now(),
  primary key (user_id, alert_key)
);

grant select, insert, delete on public.dismissed_alerts to authenticated;

alter table public.dismissed_alerts enable row level security;

drop policy if exists "dismissed_alerts: select own" on public.dismissed_alerts;
create policy "dismissed_alerts: select own" on public.dismissed_alerts
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "dismissed_alerts: insert own" on public.dismissed_alerts;
create policy "dismissed_alerts: insert own" on public.dismissed_alerts
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "dismissed_alerts: delete own" on public.dismissed_alerts;
create policy "dismissed_alerts: delete own" on public.dismissed_alerts
  for delete to authenticated
  using ((select auth.uid()) = user_id);
