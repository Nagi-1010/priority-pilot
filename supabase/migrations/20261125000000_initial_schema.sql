-- ============================================================================
-- موجّه الأولويات (Priority Pilot) — initial schema
-- Tables: profiles, projects, tasks, task_dependencies (all with RLS).
-- Run once in the Supabase SQL Editor (safe to re-run).
-- ============================================================================


-- ----------------------------------------------------------------------------
-- Helpers
-- ----------------------------------------------------------------------------

-- Keeps updated_at current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ----------------------------------------------------------------------------
-- profiles: one row per auth user, created automatically on sign-up
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  created_at  timestamptz not null default now()
);

-- Copies full_name from the sign-up metadata (options.data.full_name).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any users who signed up before this migration ran.
insert into public.profiles (id, full_name)
select u.id, nullif(trim(u.raw_user_meta_data ->> 'full_name'), '')
from auth.users u
on conflict (id) do nothing;


-- ----------------------------------------------------------------------------
-- projects
-- ----------------------------------------------------------------------------

create table if not exists public.projects (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name           text not null check (char_length(trim(name)) > 0),
  goal           text,
  delivery_date  date,
  created_at     timestamptz not null default now()
);

create index if not exists projects_owner_id_idx on public.projects (owner_id);


-- ----------------------------------------------------------------------------
-- tasks
-- ----------------------------------------------------------------------------

create table if not exists public.tasks (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id      uuid references public.projects (id) on delete cascade,
  title           text not null check (char_length(trim(title)) > 0),
  description     text,
  assignee_name   text,
  impact          smallint not null default 3 check (impact between 1 and 5),
  effort          smallint not null default 3 check (effort between 1 and 5),
  due_date        date,
  status          text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  blocks_others   boolean not null default false,
  priority_score  numeric(6, 2),   -- computed in Step 3
  ai_reason       text,            -- "why this task first", filled by Claude in Step 4
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists tasks_owner_id_idx   on public.tasks (owner_id);
create index if not exists tasks_project_id_idx on public.tasks (project_id);
-- Supports the "today" list: open tasks per user ordered by deadline.
create index if not exists tasks_owner_status_due_idx on public.tasks (owner_id, status, due_date);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();


-- ----------------------------------------------------------------------------
-- task_dependencies: task_id cannot start until depends_on_task_id is done
-- ----------------------------------------------------------------------------

create table if not exists public.task_dependencies (
  task_id             uuid not null references public.tasks (id) on delete cascade,
  depends_on_task_id  uuid not null references public.tasks (id) on delete cascade,
  primary key (task_id, depends_on_task_id),
  constraint task_dependencies_not_self check (task_id <> depends_on_task_id)
);

create index if not exists task_dependencies_depends_on_idx
  on public.task_dependencies (depends_on_task_id);


-- ----------------------------------------------------------------------------
-- Grants (explicit, in case the project doesn't expose new tables by default)
-- ----------------------------------------------------------------------------

grant select, update                 on public.profiles          to authenticated;
grant select, insert, update, delete on public.projects          to authenticated;
grant select, insert, update, delete on public.tasks             to authenticated;
grant select, insert, delete         on public.task_dependencies to authenticated;


-- ----------------------------------------------------------------------------
-- Row Level Security: every user only sees and edits their own data
-- (select auth.uid()) is evaluated once per query instead of once per row.
-- ----------------------------------------------------------------------------

alter table public.profiles          enable row level security;
alter table public.projects          enable row level security;
alter table public.tasks             enable row level security;
alter table public.task_dependencies enable row level security;

-- profiles (rows are inserted by the trigger, never by the client)
drop policy if exists "profiles: select own" on public.profiles;
create policy "profiles: select own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- projects
drop policy if exists "projects: select own" on public.projects;
create policy "projects: select own" on public.projects
  for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "projects: insert own" on public.projects;
create policy "projects: insert own" on public.projects
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "projects: update own" on public.projects;
create policy "projects: update own" on public.projects
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "projects: delete own" on public.projects;
create policy "projects: delete own" on public.projects
  for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- tasks (a task may only point at a project the same user owns)
drop policy if exists "tasks: select own" on public.tasks;
create policy "tasks: select own" on public.tasks
  for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "tasks: insert own" on public.tasks;
create policy "tasks: insert own" on public.tasks
  for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and (
      project_id is null
      or exists (
        select 1 from public.projects p
        where p.id = project_id and p.owner_id = (select auth.uid())
      )
    )
  );

drop policy if exists "tasks: update own" on public.tasks;
create policy "tasks: update own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check (
    (select auth.uid()) = owner_id
    and (
      project_id is null
      or exists (
        select 1 from public.projects p
        where p.id = project_id and p.owner_id = (select auth.uid())
      )
    )
  );

drop policy if exists "tasks: delete own" on public.tasks;
create policy "tasks: delete own" on public.tasks
  for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- task_dependencies (both tasks must belong to the user)
drop policy if exists "task_dependencies: select own" on public.task_dependencies;
create policy "task_dependencies: select own" on public.task_dependencies
  for select to authenticated
  using (
    exists (select 1 from public.tasks t where t.id = task_id and t.owner_id = (select auth.uid()))
    and exists (select 1 from public.tasks t where t.id = depends_on_task_id and t.owner_id = (select auth.uid()))
  );

drop policy if exists "task_dependencies: insert own" on public.task_dependencies;
create policy "task_dependencies: insert own" on public.task_dependencies
  for insert to authenticated
  with check (
    exists (select 1 from public.tasks t where t.id = task_id and t.owner_id = (select auth.uid()))
    and exists (select 1 from public.tasks t where t.id = depends_on_task_id and t.owner_id = (select auth.uid()))
  );

drop policy if exists "task_dependencies: delete own" on public.task_dependencies;
create policy "task_dependencies: delete own" on public.task_dependencies
  for delete to authenticated
  using (
    exists (select 1 from public.tasks t where t.id = task_id and t.owner_id = (select auth.uid()))
  );
