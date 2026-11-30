-- v2 (08.2): personal to-dos (Microsoft To Do style) and habits (Notion style).
-- Additive only (the live site shares this database): five NEW tables, nothing existing is changed.
-- Every row carries user_id; RLS lets each user see and change only their own rows.
-- Child rows (steps, habit logs) must also point at a parent the same user owns.

-- ── Tables ──────────────────────────────────────────────────────────────────

create table if not exists public.todo_lists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 60),
  created_at  timestamptz not null default now()
);
create index if not exists todo_lists_user_id_idx on public.todo_lists (user_id);

create table if not exists public.todos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  list_id     uuid references public.todo_lists (id) on delete cascade,   -- null = «المهام» (default list)
  title       text not null check (char_length(trim(title)) between 1 and 200),
  note        text check (note is null or char_length(note) <= 2000),
  done        boolean not null default false,
  done_at     timestamptz,
  important   boolean not null default false,
  my_day      date,                                                     -- in «يومي» when = today (Riyadh)
  due_date    date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists todos_user_id_idx on public.todos (user_id);
create index if not exists todos_list_id_idx on public.todos (list_id);

drop trigger if exists todos_set_updated_at on public.todos;
create trigger todos_set_updated_at
  before update on public.todos
  for each row execute function public.set_updated_at();

create table if not exists public.todo_steps (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  todo_id     uuid not null references public.todos (id) on delete cascade,
  title       text not null check (char_length(trim(title)) between 1 and 200),
  done        boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists todo_steps_todo_id_idx on public.todo_steps (todo_id);
create index if not exists todo_steps_user_id_idx on public.todo_steps (user_id);

create table if not exists public.habits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 60),
  icon        text not null default '✅' check (char_length(icon) <= 8),
  color       text not null default 'brand'
                check (color in ('brand', 'violet', 'success', 'warning', 'info', 'danger')),
  -- Days it is due: 0 = Sunday … 6 = Saturday.
  days        smallint[] not null default '{0,1,2,3,4,5,6}'
                check (cardinality(days) between 1 and 7 and days <@ '{0,1,2,3,4,5,6}'::smallint[]),
  minutes     smallint check (minutes is null or minutes between 1 and 600),
  created_at  timestamptz not null default now()
);
create index if not exists habits_user_id_idx on public.habits (user_id);

create table if not exists public.habit_logs (
  habit_id    uuid not null references public.habits (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day         date not null,
  created_at  timestamptz not null default now(),
  primary key (habit_id, day)
);
create index if not exists habit_logs_user_day_idx on public.habit_logs (user_id, day);

-- ── Grants ──────────────────────────────────────────────────────────────────

grant select, insert, update, delete on public.todo_lists to authenticated;
grant select, insert, update, delete on public.todos      to authenticated;
grant select, insert, update, delete on public.todo_steps to authenticated;
grant select, insert, update, delete on public.habits     to authenticated;
grant select, insert, delete         on public.habit_logs to authenticated;

-- ── Row Level Security: owner only ─────────────────────────────────────────

alter table public.todo_lists enable row level security;
alter table public.todos      enable row level security;
alter table public.todo_steps enable row level security;
alter table public.habits     enable row level security;
alter table public.habit_logs enable row level security;

-- todo_lists
drop policy if exists "todo_lists: own" on public.todo_lists;
create policy "todo_lists: own" on public.todo_lists
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- todos (a list, when set, must be the user's own)
drop policy if exists "todos: own" on public.todos;
create policy "todos: own" on public.todos
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (list_id is null or exists (
      select 1 from public.todo_lists l where l.id = list_id and l.user_id = (select auth.uid())
    ))
  );

-- todo_steps (the parent to-do must be the user's own)
drop policy if exists "todo_steps: own" on public.todo_steps;
create policy "todo_steps: own" on public.todo_steps
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.todos t where t.id = todo_id and t.user_id = (select auth.uid()))
  );

-- habits
drop policy if exists "habits: own" on public.habits;
create policy "habits: own" on public.habits
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- habit_logs (the habit must be the user's own)
drop policy if exists "habit_logs: own" on public.habit_logs;
create policy "habit_logs: own" on public.habit_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = (select auth.uid()))
  );
