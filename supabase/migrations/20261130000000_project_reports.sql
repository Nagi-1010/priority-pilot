-- v2 (08.2): «تقرير المشروع» written by Claude, saved so it opens instantly and prints as PDF.
-- Additive only (the live site shares this database): one NEW table, nothing existing is changed.
-- One report per project (regenerating replaces it). The numbers are computed by the app and kept in
-- `stats` as they were when the text was written; Claude only writes `summary`.
-- RLS: only the owner of the project can read or write its report.

create table if not exists public.project_reports (
  project_id  uuid primary key references public.projects (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  locale      text not null default 'ar' check (locale in ('ar', 'en')),
  summary     text not null check (char_length(summary) between 1 and 4000),
  stats       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists project_reports_user_id_idx on public.project_reports (user_id);

drop trigger if exists project_reports_set_updated_at on public.project_reports;
create trigger project_reports_set_updated_at
  before update on public.project_reports
  for each row execute function public.set_updated_at();

grant select, insert, update, delete on public.project_reports to authenticated;

alter table public.project_reports enable row level security;

drop policy if exists "project_reports: own" on public.project_reports;
create policy "project_reports: own" on public.project_reports
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())
    )
  );
