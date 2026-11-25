-- ============================================================================
-- One-off data fix (NOT a migration): rename the demo persona to "محمد عبدالله".
-- Updates both places the app reads the display name from:
--   1. public.profiles.full_name
--   2. auth.users.raw_user_meta_data ->> 'full_name'
-- Targets any user whose name starts with "سارة". Safe to re-run.
-- Run in the Supabase SQL Editor.
-- ============================================================================

begin;

update public.profiles p
set full_name = 'محمد عبدالله'
from auth.users u
where p.id = u.id
  and (p.full_name like 'سارة%' or u.raw_user_meta_data ->> 'full_name' like 'سارة%');

update auth.users
set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
                         || jsonb_build_object('full_name', 'محمد عبدالله')
where raw_user_meta_data ->> 'full_name' like 'سارة%';

commit;

-- Check the result:
select u.email, p.full_name, u.raw_user_meta_data ->> 'full_name' as metadata_name
from auth.users u
left join public.profiles p on p.id = u.id;
