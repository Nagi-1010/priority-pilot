-- v2 (08.2, To Do behaviour): start date, reminder, repeat, manual order; list colour + icon.
-- Additive only (the live site shares this database): new nullable/defaulted columns, one index.
-- RLS is unchanged: the existing owner-only policies on todos / todo_lists already cover these columns.

-- ── todos ───────────────────────────────────────────────────────────────────

alter table public.todos add column if not exists start_date   date;
alter table public.todos add column if not exists remind_at    timestamptz;
-- Repeat rule: every `repeat_every` × `repeat_unit`; for weeks, on `repeat_days` (0 = Sunday … 6 = Saturday).
alter table public.todos add column if not exists repeat_unit  text;
alter table public.todos add column if not exists repeat_every smallint not null default 1;
alter table public.todos add column if not exists repeat_days  smallint[];
-- Manual order (drag to reorder); null = never moved (newest first).
alter table public.todos add column if not exists position     double precision;
-- The repeating to-do this one was created from when it was completed. One per source and user,
-- so a double click or done → undo → done never creates the next one twice (no FK on purpose:
-- the key is scoped to the user, so another user's id can never block or reveal anything).
alter table public.todos add column if not exists repeat_source_id uuid;

alter table public.todos drop constraint if exists todos_repeat_unit_check;
alter table public.todos add constraint todos_repeat_unit_check
  check (repeat_unit is null or repeat_unit in ('day', 'week', 'month', 'year'));

alter table public.todos drop constraint if exists todos_repeat_every_check;
alter table public.todos add constraint todos_repeat_every_check
  check (repeat_every between 1 and 99);

alter table public.todos drop constraint if exists todos_repeat_days_check;
alter table public.todos add constraint todos_repeat_days_check
  check (repeat_days is null
         or (cardinality(repeat_days) between 1 and 7 and repeat_days <@ '{0,1,2,3,4,5,6}'::smallint[]));

create unique index if not exists todos_repeat_source_uidx
  on public.todos (user_id, repeat_source_id)
  where repeat_source_id is not null;

-- Reminders that are due soon (the open app polls them).
create index if not exists todos_user_remind_idx
  on public.todos (user_id, remind_at)
  where remind_at is not null and done = false;

-- ── todo_lists ──────────────────────────────────────────────────────────────

alter table public.todo_lists add column if not exists color text not null default 'brand';
alter table public.todo_lists add column if not exists icon  text;

alter table public.todo_lists drop constraint if exists todo_lists_color_check;
alter table public.todo_lists add constraint todo_lists_color_check
  check (color in ('brand', 'violet', 'success', 'warning', 'info', 'danger'));

alter table public.todo_lists drop constraint if exists todo_lists_icon_check;
alter table public.todo_lists add constraint todo_lists_icon_check
  check (icon is null or char_length(icon) <= 8);
