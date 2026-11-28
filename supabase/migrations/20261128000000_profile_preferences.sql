-- v2 (08.1): remember each user's theme and language across devices.
-- Additive only (the live site shares this database): two nullable columns, no change to existing
-- data or policies. "profiles: update own" already lets a user update their own row.
-- NULL means "not chosen yet": the app falls back to the cookie, then to system theme / Arabic.

alter table public.profiles
  add column if not exists theme text
    check (theme in ('light', 'dark', 'system')),
  add column if not exists locale text
    check (locale in ('ar', 'en'));
