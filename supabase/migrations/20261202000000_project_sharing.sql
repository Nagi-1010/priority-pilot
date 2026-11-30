-- ============================================================================
-- v2 (08.3): project sharing — members, invites, chat, files.
--
-- ADDITIVE ONLY (the live site on `main` shares this database):
--   * 5 NEW tables, NEW functions, ONE new trigger on tasks, NEW policies, ONE new Storage bucket.
--   * No existing table, column, row or policy is dropped, renamed or changed.
--   * The only `drop … if exists` lines remove objects created by THIS file, so it is safe to re-run.
--   * A user who shares nothing sees exactly what they saw before: the old "own" policies stay,
--     the new policies only add access for members, and the new tasks trigger writes the value
--     the owner already had (a task in a project always belongs to the project's owner).
--
-- Roles: the project owner is projects.owner_id (never a row in project_members).
--        Members are viewer | commenter | editor.
--   view (read project, tasks, chat, files) ........ viewer, commenter, editor, owner
--   comment (write in chat, upload files) .......... commenter, editor, owner
--   edit tasks (add, change, delete, dependencies) . editor, owner
--   owner only: edit/delete the project, invite, change roles, remove members.
--
-- Run once in the Supabase SQL Editor.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

-- Who is in a project, and with which role. Rows are added only by accept_project_invite().
create table if not exists public.project_members (
  project_id  uuid not null references public.projects (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  role        text not null check (role in ('viewer', 'commenter', 'editor')),
  invited_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index if not exists project_members_user_id_idx on public.project_members (user_id);

-- Invites by email. Created only by create_project_invite(); accepted/declined only by the
-- invitee through accept_/decline_project_invite() (the email must match a CONFIRMED account).
create table if not exists public.project_invites (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references public.projects (id) on delete cascade,
  email         text not null check (
                  email = lower(trim(email))
                  and char_length(email) <= 254
                  and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
                ),
  role          text not null check (role in ('viewer', 'commenter', 'editor')),
  invited_by    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at    timestamptz not null default now(),
  responded_at  timestamptz
);
-- One open invite per email per project.
create unique index if not exists project_invites_pending_uniq
  on public.project_invites (project_id, email) where status = 'pending';
create index if not exists project_invites_email_pending_idx
  on public.project_invites (email) where status = 'pending';

-- Project chat (text only). Live updates via Supabase Realtime (section 7).
create table if not exists public.project_messages (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body        text not null check (char_length(trim(body)) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index if not exists project_messages_project_created_idx
  on public.project_messages (project_id, created_at desc);

-- File metadata; the bytes live in the private Storage bucket "project-files" at `<project_id>/<…>`.
create table if not exists public.project_files (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects (id) on delete cascade,
  uploaded_by  uuid default auth.uid() references auth.users (id) on delete set null,
  path         text not null unique check (starts_with(path, project_id::text || '/')),
  name         text not null check (char_length(trim(name)) between 1 and 255),
  size         bigint not null check (size between 1 and 10485760),   -- 10 MB
  mime_type    text not null check (char_length(mime_type) between 1 and 255),
  created_at   timestamptz not null default now()
);
create index if not exists project_files_project_created_idx
  on public.project_files (project_id, created_at desc);

-- When each person last opened a project's chat (for the "new messages" alert). Own rows only.
create table if not exists public.project_reads (
  project_id    uuid not null references public.projects (id) on delete cascade,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  last_read_at  timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index if not exists project_reads_user_id_idx on public.project_reads (user_id);


-- ----------------------------------------------------------------------------
-- 2. Permission helpers (SECURITY DEFINER, fixed search_path; used by every policy)
--    They read projects/project_members without RLS, so policies never recurse.
-- ----------------------------------------------------------------------------

-- The caller's role in a project: 'owner' | 'editor' | 'commenter' | 'viewer' | null (no access).
create or replace function public.project_role(p_project uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_project is null or (select auth.uid()) is null then null
    when exists (
      select 1 from public.projects p
      where p.id = p_project and p.owner_id = (select auth.uid())
    ) then 'owner'
    else (
      select m.role from public.project_members m
      where m.project_id = p_project and m.user_id = (select auth.uid())
    )
  end
$$;

create or replace function public.can_view_project(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.project_role(p_project) is not null
$$;

create or replace function public.can_comment_project(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.project_role(p_project) in ('owner', 'editor', 'commenter'), false)
$$;

create or replace function public.can_edit_project(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.project_role(p_project) in ('owner', 'editor'), false)
$$;

-- The project id at the start of a Storage path ("<uuid>/file.pdf"), or null if it isn't a uuid.
create or replace function public.storage_project_id(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then split_part(p_name, '/', 1)::uuid
  end
$$;


-- ----------------------------------------------------------------------------
-- 3. Tasks always belong to their project's owner
--    (so an editor's new task shows up in the owner's dashboard, alerts and priorities).
--    For a user working alone this writes the value they already had.
-- ----------------------------------------------------------------------------

create or replace function public.tasks_owner_from_project()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.project_id is not null then
    new.owner_id := coalesce(
      (select p.owner_id from public.projects p where p.id = new.project_id),
      new.owner_id
    );
  end if;
  -- A task never moves from one owner to another (e.g. an editor moving a shared task into
  -- their own project). The app never does this today.
  if tg_op = 'UPDATE' then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'task_owner_change' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists tasks_owner_from_project on public.tasks;
create trigger tasks_owner_from_project
  before insert or update on public.tasks
  for each row execute function public.tasks_owner_from_project();


-- ----------------------------------------------------------------------------
-- 4. Grants (writes to members/invites go through the functions in section 6)
-- ----------------------------------------------------------------------------

grant select, delete              on public.project_members  to authenticated;
grant update (role)               on public.project_members  to authenticated;  -- only the role column
grant select, delete              on public.project_invites  to authenticated;
grant select, insert, delete      on public.project_messages to authenticated;
grant select, insert, delete      on public.project_files    to authenticated;
grant select, insert, update      on public.project_reads    to authenticated;

revoke all on function public.project_role(uuid)          from public, anon;
revoke all on function public.can_view_project(uuid)      from public, anon;
revoke all on function public.can_comment_project(uuid)   from public, anon;
revoke all on function public.can_edit_project(uuid)      from public, anon;
revoke all on function public.storage_project_id(text)    from public, anon;
grant execute on function public.project_role(uuid)        to authenticated;
grant execute on function public.can_view_project(uuid)    to authenticated;
grant execute on function public.can_comment_project(uuid) to authenticated;
grant execute on function public.can_edit_project(uuid)    to authenticated;
grant execute on function public.storage_project_id(text)  to authenticated;


-- ----------------------------------------------------------------------------
-- 5. Row Level Security
-- ----------------------------------------------------------------------------

alter table public.project_members  enable row level security;
alter table public.project_invites  enable row level security;
alter table public.project_messages enable row level security;
alter table public.project_files    enable row level security;
alter table public.project_reads    enable row level security;

-- 5a. EXISTING tables: new policies that only ADD access for members.
--     Postgres combines policies with OR, so the old "own" policies keep working unchanged.

drop policy if exists "projects: select as member" on public.projects;
create policy "projects: select as member" on public.projects
  for select to authenticated
  using (public.can_view_project(id));
-- (no new update/delete policy: editing or deleting a project stays owner-only)

drop policy if exists "tasks: select as member" on public.tasks;
create policy "tasks: select as member" on public.tasks
  for select to authenticated
  using (project_id is not null and public.can_view_project(project_id));

drop policy if exists "tasks: insert as editor" on public.tasks;
create policy "tasks: insert as editor" on public.tasks
  for insert to authenticated
  with check (
    project_id is not null
    and public.can_edit_project(project_id)
    and owner_id = (select p.owner_id from public.projects p where p.id = project_id)
  );

drop policy if exists "tasks: update as editor" on public.tasks;
create policy "tasks: update as editor" on public.tasks
  for update to authenticated
  using (project_id is not null and public.can_edit_project(project_id))
  with check (
    project_id is not null
    and public.can_edit_project(project_id)
    and owner_id = (select p.owner_id from public.projects p where p.id = project_id)
  );

drop policy if exists "tasks: delete as editor" on public.tasks;
create policy "tasks: delete as editor" on public.tasks
  for delete to authenticated
  using (project_id is not null and public.can_edit_project(project_id));

-- A dependency is visible when both of its tasks are visible (tasks RLS applies inside).
drop policy if exists "task_dependencies: select as member" on public.task_dependencies;
create policy "task_dependencies: select as member" on public.task_dependencies
  for select to authenticated
  using (
    exists (select 1 from public.tasks t where t.id = task_id)
    and exists (select 1 from public.tasks t where t.id = depends_on_task_id)
  );

-- An editor may link two tasks of the SAME shared project.
drop policy if exists "task_dependencies: insert as editor" on public.task_dependencies;
create policy "task_dependencies: insert as editor" on public.task_dependencies
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.tasks a
      join public.tasks b on b.project_id = a.project_id
      where a.id = task_id
        and b.id = depends_on_task_id
        and a.project_id is not null
        and public.can_edit_project(a.project_id)
    )
  );

drop policy if exists "task_dependencies: delete as editor" on public.task_dependencies;
create policy "task_dependencies: delete as editor" on public.task_dependencies
  for delete to authenticated
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_id and t.project_id is not null and public.can_edit_project(t.project_id)
    )
  );

-- 5b. NEW tables

-- Members: everyone in the project sees the list; the owner changes roles (role column only,
-- see the grant) and removes members; a member may leave on their own. No direct insert.
drop policy if exists "project_members: select" on public.project_members;
create policy "project_members: select" on public.project_members
  for select to authenticated
  using (public.can_view_project(project_id));

drop policy if exists "project_members: owner updates role" on public.project_members;
create policy "project_members: owner updates role" on public.project_members
  for update to authenticated
  using (public.project_role(project_id) = 'owner')
  with check (public.project_role(project_id) = 'owner');

drop policy if exists "project_members: owner removes or member leaves" on public.project_members;
create policy "project_members: owner removes or member leaves" on public.project_members
  for delete to authenticated
  using (public.project_role(project_id) = 'owner' or user_id = (select auth.uid()));

-- Invites: only the owner sees and cancels them. Invitees use my_pending_invites().
drop policy if exists "project_invites: owner selects" on public.project_invites;
create policy "project_invites: owner selects" on public.project_invites
  for select to authenticated
  using (public.project_role(project_id) = 'owner');

drop policy if exists "project_invites: owner cancels" on public.project_invites;
create policy "project_invites: owner cancels" on public.project_invites
  for delete to authenticated
  using (public.project_role(project_id) = 'owner');

-- Chat: every member reads; commenter+ writes as themselves; author or owner deletes. No edit.
drop policy if exists "project_messages: select" on public.project_messages;
create policy "project_messages: select" on public.project_messages
  for select to authenticated
  using (public.can_view_project(project_id));

drop policy if exists "project_messages: insert" on public.project_messages;
create policy "project_messages: insert" on public.project_messages
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_comment_project(project_id));

drop policy if exists "project_messages: delete" on public.project_messages;
create policy "project_messages: delete" on public.project_messages
  for delete to authenticated
  using (
    (user_id = (select auth.uid()) and public.can_view_project(project_id))
    or public.project_role(project_id) = 'owner'
  );

-- Files (metadata): every member reads; commenter+ adds as themselves; uploader or owner deletes.
drop policy if exists "project_files: select" on public.project_files;
create policy "project_files: select" on public.project_files
  for select to authenticated
  using (public.can_view_project(project_id));

drop policy if exists "project_files: insert" on public.project_files;
create policy "project_files: insert" on public.project_files
  for insert to authenticated
  with check (uploaded_by = (select auth.uid()) and public.can_comment_project(project_id));

drop policy if exists "project_files: delete" on public.project_files;
create policy "project_files: delete" on public.project_files
  for delete to authenticated
  using (
    (uploaded_by = (select auth.uid()) and public.can_comment_project(project_id))
    or public.project_role(project_id) = 'owner'
  );

-- Read markers: own rows, only for projects you can see.
drop policy if exists "project_reads: own" on public.project_reads;
create policy "project_reads: own" on public.project_reads
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.can_view_project(project_id));


-- ----------------------------------------------------------------------------
-- 6. Functions the app calls (RPC). Errors are short codes the app translates.
-- ----------------------------------------------------------------------------

-- Owner invites an email with a role. Refuses: not owner, bad role/email, own email,
-- already a member, already invited (pending).
create or replace function public.create_project_invite(p_project uuid, p_email text, p_role text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := (select auth.uid());
  v_email text := lower(trim(coalesce(p_email, '')));
  v_id    uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if public.project_role(p_project) is distinct from 'owner' then
    raise exception 'invite_not_owner' using errcode = 'P0001';
  end if;
  if p_role is null or p_role not in ('viewer', 'commenter', 'editor') then
    raise exception 'invite_bad_role' using errcode = 'P0001';
  end if;
  if char_length(v_email) > 254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invite_bad_email' using errcode = 'P0001';
  end if;
  if exists (select 1 from auth.users u where u.id = v_uid and lower(u.email) = v_email) then
    raise exception 'invite_self' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.project_members m
    join auth.users u on u.id = m.user_id
    where m.project_id = p_project and lower(u.email) = v_email
  ) then
    raise exception 'invite_already_member' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.project_invites i
    where i.project_id = p_project and i.email = v_email and i.status = 'pending'
  ) then
    raise exception 'invite_already_pending' using errcode = 'P0001';
  end if;
  if (select count(*) from public.project_invites i
      where i.project_id = p_project and i.status = 'pending') >= 50 then
    raise exception 'invite_limit' using errcode = 'P0001';
  end if;

  insert into public.project_invites (project_id, email, role, invited_by)
  values (p_project, v_email, p_role, v_uid)
  returning id into v_id;
  return v_id;
end;
$$;

-- The caller's open invites (only when their email is CONFIRMED). Shows the project name and the
-- inviter's name, nothing else about the project.
create or replace function public.my_pending_invites()
returns table (
  id            uuid,
  project_id    uuid,
  project_name  text,
  role          text,
  inviter_name  text,
  created_at    timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.project_id, p.name, i.role, pr.full_name, i.created_at
  from public.project_invites i
  join public.projects p on p.id = i.project_id
  left join public.profiles pr on pr.id = i.invited_by
  where i.status = 'pending'
    and i.email = (
      select lower(u.email) from auth.users u
      where u.id = (select auth.uid()) and u.email_confirmed_at is not null
    )
    and p.owner_id <> (select auth.uid())
    and not exists (
      select 1 from public.project_members m
      where m.project_id = i.project_id and m.user_id = (select auth.uid())
    )
  order by i.created_at desc
$$;

-- Accept: the invite must be pending and its email must equal the caller's CONFIRMED email.
-- Returns the project id. The same checks apply when the invite is opened from a copied link.
create or replace function public.accept_project_invite(p_invite uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := (select auth.uid());
  v_email  text;
  v_invite public.project_invites%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  select lower(u.email) into v_email
  from auth.users u
  where u.id = v_uid and u.email_confirmed_at is not null;
  if v_email is null then
    raise exception 'invite_unconfirmed' using errcode = 'P0001';
  end if;

  select * into v_invite
  from public.project_invites i
  where i.id = p_invite and i.status = 'pending'
  for update;
  if not found or v_invite.email <> v_email then
    raise exception 'invite_not_found' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.projects p where p.id = v_invite.project_id and p.owner_id = v_uid) then
    raise exception 'invite_self' using errcode = 'P0001';
  end if;

  insert into public.project_members (project_id, user_id, role, invited_by)
  values (v_invite.project_id, v_uid, v_invite.role, v_invite.invited_by)
  on conflict (project_id, user_id) do nothing;

  update public.project_invites
  set status = 'accepted', responded_at = now()
  where id = v_invite.id;

  return v_invite.project_id;
end;
$$;

-- Decline: same email checks as accept.
create or replace function public.decline_project_invite(p_invite uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := (select auth.uid());
  v_email text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  select lower(u.email) into v_email
  from auth.users u
  where u.id = v_uid and u.email_confirmed_at is not null;
  if v_email is null then
    raise exception 'invite_unconfirmed' using errcode = 'P0001';
  end if;

  update public.project_invites
  set status = 'declined', responded_at = now()
  where id = p_invite and status = 'pending' and email = v_email;
  if not found then
    raise exception 'invite_not_found' using errcode = 'P0001';
  end if;
end;
$$;

-- People in the given projects (owner first, then members), with name and email.
-- Only rows for projects the caller can see; other ids are silently skipped.
create or replace function public.project_people(p_projects uuid[])
returns table (
  project_id  uuid,
  user_id     uuid,
  full_name   text,
  email       text,
  role        text,
  joined_at   timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.owner_id, pr.full_name, u.email::text, 'owner', p.created_at
  from public.projects p
  join auth.users u on u.id = p.owner_id
  left join public.profiles pr on pr.id = p.owner_id
  where p.id = any (p_projects) and public.can_view_project(p.id)
  union all
  select m.project_id, m.user_id, pr.full_name, u.email::text, m.role, m.created_at
  from public.project_members m
  join auth.users u on u.id = m.user_id
  left join public.profiles pr on pr.id = m.user_id
  where m.project_id = any (p_projects) and public.can_view_project(m.project_id)
  order by 1, 6
$$;

-- Unread chat messages per project (from others, after your last visit or after you joined).
-- SECURITY INVOKER: RLS limits it to projects you can see.
create or replace function public.my_unread_messages()
returns table (project_id uuid, unread bigint, last_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select m.project_id, count(*), max(m.created_at)
  from public.project_messages m
  left join public.project_reads r
    on r.project_id = m.project_id and r.user_id = (select auth.uid())
  left join public.project_members pm
    on pm.project_id = m.project_id and pm.user_id = (select auth.uid())
  where m.user_id <> (select auth.uid())
    and m.created_at > coalesce(r.last_read_at, pm.created_at, '-infinity'::timestamptz)
  group by m.project_id
$$;

revoke all on function public.create_project_invite(uuid, text, text) from public, anon;
revoke all on function public.my_pending_invites()                     from public, anon;
revoke all on function public.accept_project_invite(uuid)              from public, anon;
revoke all on function public.decline_project_invite(uuid)             from public, anon;
revoke all on function public.project_people(uuid[])                   from public, anon;
revoke all on function public.my_unread_messages()                     from public, anon;
grant execute on function public.create_project_invite(uuid, text, text) to authenticated;
grant execute on function public.my_pending_invites()                     to authenticated;
grant execute on function public.accept_project_invite(uuid)              to authenticated;
grant execute on function public.decline_project_invite(uuid)             to authenticated;
grant execute on function public.project_people(uuid[])                   to authenticated;
grant execute on function public.my_unread_messages()                     to authenticated;


-- ----------------------------------------------------------------------------
-- 7. Storage: private bucket "project-files", paths "<project_id>/<random>-<name>"
--    10 MB per file; PDF, images (no SVG), Word, Excel, PowerPoint, text/CSV.
--    No update policy: a file can't be overwritten, only deleted and uploaded again.
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-files',
  'project-files',
  false,
  10485760,
  array[
    'application/pdf',
    'image/png', 'image/jpeg', 'image/gif', 'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain', 'text/csv'
  ]
)
on conflict (id) do nothing;

drop policy if exists "project-files: members download" on storage.objects;
create policy "project-files: members download" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'project-files'
    and public.can_view_project(public.storage_project_id(name))
  );

drop policy if exists "project-files: commenters upload" on storage.objects;
create policy "project-files: commenters upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'project-files'
    and public.can_comment_project(public.storage_project_id(name))
  );

drop policy if exists "project-files: uploader or owner deletes" on storage.objects;
create policy "project-files: uploader or owner deletes" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'project-files'
    and (
      (owner_id = (select auth.uid())::text
        and public.can_comment_project(public.storage_project_id(name)))
      or public.project_role(public.storage_project_id(name)) = 'owner'
    )
  );


-- ----------------------------------------------------------------------------
-- 8. Realtime: stream new chat messages (Realtime applies the select policy per subscriber).
-- ----------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'project_messages'
  ) then
    alter publication supabase_realtime add table public.project_messages;
  end if;
end
$$;
