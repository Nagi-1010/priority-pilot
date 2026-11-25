@AGENTS.md

# موجّه الأولويات — Priority Pilot

An Arabic-first web app (hackathon project) that helps project managers instantly rank tasks by
**impact** and **deadline**, and uses Claude to explain *"why this task first"* and to detect
conflicts (dependency clashes, overloaded assignees, impossible deadlines).

## Stack

- **Next.js 16** (App Router, Turbopack, `cacheComponents: true`) + **React 19** + **TypeScript**
- **Tailwind CSS v4**: design tokens live in `@theme` in `src/app/globals.css` (no tailwind.config)
- **Supabase** (Postgres + Auth) via `@supabase/ssr`
- Font: **IBM Plex Sans Arabic** via `next/font/google`
- Deploy target: **Vercel**

## Run

```bash
cp .env.local.example .env.local   # then paste the Supabase URL + anon key
npm run dev                         # http://localhost:3000
npm run lint && npm run build       # must both pass before committing
```

Database: run `supabase/migrations/*.sql` in order in the Supabase SQL Editor.

## Folder map

```
src/
  proxy.ts                  # Next 16's "middleware": refreshes session, guards /dashboard
  app/
    layout.tsx              # <html lang="ar" dir="rtl">, font, metadata
    (auth)/                 # /login, /signup + server actions (login, signup, logout)
    dashboard/              # protected area
  components/
    ui/                     # Button, SubmitButton, Input, Alert, Logo, Spinner
    auth/                   # LoginForm, SignupForm, useClientValidation
  lib/
    supabase/               # client.ts (browser), server.ts (RSC/actions), proxy.ts, env.ts
    auth/                   # validation.ts, errors.ts (Arabic messages), user.ts (getCurrentUser)
supabase/migrations/        # SQL schema: profiles, projects, tasks, task_dependencies + RLS
```

## Conventions

- **Arabic UI, RTL layout.** All user-facing text is Arabic. Use logical Tailwind utilities
  (`ps-/pe-`, `ms-/me-`, `start-/end-`, `text-start/end`), never `left/right` margins or padding.
  Email and password inputs use the `ltr` prop on `<Input>`.
- **Design:** calm and minimal (Linear/Notion style). Use the tokens `canvas`, `surface`, `line`,
  `ink`, `ink-muted`, `ink-subtle`, `brand-*`, `danger-*`, `success-*`. Don't use raw hex colors in components.
- **Next 16 specifics:**
  - The middleware file is `src/proxy.ts`, exporting `proxy()`.
  - Cache Components are on, so any component that reads cookies or the session (such as `getCurrentUser()`) must render inside `<Suspense>`.
  - Read `node_modules/next/dist/docs/` before using an unfamiliar API.
- **Mutations** go through Server Actions (`"use server"`). Forms use `useActionState` and show
  per-field errors plus one general `<Alert>`. Validators in `lib/auth/validation.ts` are shared by the client and the server.
- **Supabase:**
  - Only create clients through `lib/supabase/*`, and create a new server client per request.
  - Protect pages in two places: in the proxy, and again on the server with `getCurrentUser()`.
- **Database:**
  - RLS stays ON for every table, and policies use `(select auth.uid())`.
  - `owner_id` defaults to `auth.uid()`, so inserts don't need to send it.
  - Schema changes go in a **new** migration file (`supabase/migrations/YYYYMMDDHHMMSS_name.sql`). Never edit an applied migration.
- **Keep it simple:** no new libraries without a clear reason. Small, well-named files.

## Data model (summary)

- `profiles(id → auth.users, full_name, created_at)`: auto-created by the `on_auth_user_created` trigger.
- `projects(id, owner_id, name, goal, delivery_date, created_at)`
- `tasks(id, owner_id, project_id, title, description, assignee_name, impact 1–5, effort 1–5,
  due_date, status todo|in_progress|done, blocks_others, priority_score, ai_reason, created_at, updated_at)`
- `task_dependencies(task_id, depends_on_task_id)`: PK on the pair; a task can't depend on itself.

## Roadmap

1. ✅ **Setup + auth**: scaffold, RTL/Arabic UI, Supabase email+password auth, protected dashboard, DB schema + RLS
2. ⬜ **Task input & display**: create/edit tasks (and projects), list them on the dashboard
3. ⬜ **Priority scoring + "today" list**: compute `priority_score` from impact, effort, deadline and blockers; show the top tasks for today
4. ⬜ **Claude AI explanations + conflict detection**: fill `ai_reason` ("why this task first") and flag conflicts
5. ⬜ **Overdue alerts + design polish**
6. ⬜ **Deploy (Vercel) + realistic demo data**
7. ⬜ **Pitch prep**
