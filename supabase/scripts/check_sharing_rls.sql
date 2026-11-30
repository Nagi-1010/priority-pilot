-- ============================================================================
-- v2 (08.3) — checks the sharing permissions IN THE DATABASE (RLS + Storage policies).
--
-- CHANGES NOTHING: every write below runs inside its own sub-transaction that is always rolled
-- back (even when the database allows it). The "delete project" line is an attempt that must be
-- refused for a member; it is rolled back as well.
--
-- How: it acts as the test member (by email) inside the given project, tries each action, and
-- lists what happened next to what the member's role should allow. Then it does the same as
-- someone who was never invited. Every row should say ok = true.
--
-- Edit the two values below, then run the whole file in the Supabase SQL Editor.
-- ============================================================================

select set_config('check.member_email', 'nagi.ai2025+sara@gmail.com', false);
select set_config('check.project_name', 'تجربة المشاركة (مؤقت)', false);

drop table if exists pg_temp.sharing_check;
create temp table sharing_check (n serial, who text, action text, expected text, actual text);
grant all on pg_temp.sharing_check to authenticated;
grant usage on sequence pg_temp.sharing_check_n_seq to authenticated;

select set_config('check.member_id', (select id::text from auth.users where lower(email) = lower(current_setting('check.member_email'))), false);
select set_config('check.project_id', (select id::text from public.projects where name = current_setting('check.project_name') order by created_at desc limit 1), false);
select set_config('check.role', coalesce((
  select role from public.project_members
  where project_id = current_setting('check.project_id')::uuid and user_id = current_setting('check.member_id')::uuid
), 'none'), false);

-- Tries every action as `who` and records allowed / denied. Each write is rolled back.
create or replace function pg_temp.try_all(who text, role text) returns void
language plpgsql as $$
declare
  p uuid := current_setting('check.project_id')::uuid;
  n int;
  can_view boolean := role in ('viewer', 'commenter', 'editor');
  can_comment boolean := role in ('commenter', 'editor');
  can_edit boolean := role = 'editor';
  ok constant text := 'allowed';
  no constant text := 'denied';
  e text;
begin
  -- Reads
  select count(*) into n from public.projects where id = p;
  insert into pg_temp.sharing_check (who, action, expected, actual)
  values (who, 'see the project', case when can_view then ok else no end, case when n > 0 then ok else no end);

  select count(*) into n from public.project_members where project_id = p;
  insert into pg_temp.sharing_check (who, action, expected, actual)
  values (who, 'see the members', case when can_view then ok else no end, case when n > 0 then ok else no end);

  -- Write a chat message
  begin
    insert into public.project_messages (project_id, user_id, body) values (p, auth.uid(), 'rls check');
    e := ok; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual)
  values (who, 'write in the chat', case when can_comment then ok else no end, e);

  -- Upload a file (Storage policy) and its details row
  begin
    insert into storage.objects (bucket_id, name, owner_id) values ('project-files', p::text || '/00000000-0000-0000-0000-000000000000.txt', auth.uid()::text);
    e := ok; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual)
  values (who, 'upload a file (Storage)', case when can_comment then ok else no end, e);

  begin
    insert into public.project_files (project_id, uploaded_by, path, name, size, mime_type)
    values (p, auth.uid(), p::text || '/00000000-0000-0000-0000-000000000000.txt', 'check.txt', 1, 'text/plain');
    e := ok; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual)
  values (who, 'add a file row', case when can_comment then ok else no end, e);

  -- Add a task
  begin
    insert into public.tasks (owner_id, project_id, title) values (auth.uid(), p, 'rls check');
    e := ok; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual)
  values (who, 'add a task', case when can_edit then ok else no end, e);

  -- Owner-only actions (must be refused for every member)
  begin
    update public.projects set name = name || ' x' where id = p;
    get diagnostics n = row_count;
    e := case when n > 0 then ok else no end; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual) values (who, 'rename the project (owner only)', no, e);

  begin
    delete from public.projects where id = p;
    get diagnostics n = row_count;
    e := case when n > 0 then ok else no end; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual) values (who, 'delete the project (owner only)', no, e);

  begin
    update public.project_members set role = 'editor' where project_id = p and user_id = auth.uid();
    get diagnostics n = row_count;
    e := case when n > 0 then ok else no end; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual) values (who, 'raise own role (owner only)', no, e);

  begin
    insert into public.project_members (project_id, user_id, role) values (p, gen_random_uuid(), 'editor');
    e := ok; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual) values (who, 'add a member directly', no, e);

  begin
    perform public.create_project_invite(p, 'someone.else@example.com', 'viewer');
    e := ok; raise exception using errcode = 'P0099';
  exception when sqlstate 'P0099' then null; when others then e := no;
  end;
  insert into pg_temp.sharing_check (who, action, expected, actual) values (who, 'invite someone (owner only)', no, e);
end;
$$;
grant execute on function pg_temp.try_all(text, text) to authenticated;

-- 1) As the invited member, with their current role.
set role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', current_setting('check.member_id'), 'role', 'authenticated')::text, false);
select pg_temp.try_all('member (' || current_setting('check.role') || ')', current_setting('check.role'));

-- 2) As someone who was never invited (a random id): must see nothing and do nothing.
select set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid()::text, 'role', 'authenticated')::text, false);
select pg_temp.try_all('not invited', 'none');

reset role;
select set_config('request.jwt.claims', '', false);

select n, who, action, expected, actual, expected = actual as ok from pg_temp.sharing_check order by n;
