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
- Icons: **lucide-react** (v1 names, e.g. `TriangleExclamationPoint`, `ChartColumn`, `CircleCheck`)
- Deploy target: **Vercel**

## Run

```bash
cp .env.example .env.local         # then paste the Supabase URL + anon key
npm run dev                         # http://localhost:3000
npm run lint && npm test && npm run build   # all three must pass before committing (run one at a time)
```

`npm test` runs `src/**/*.test.ts` with Node's built-in runner (no test library): Node strips the types and
`scripts/test-hooks.mjs` resolves `@/…` and extensionless imports. Keep tested modules pure (no Next/React imports).

`.claude/launch.json` also has `prod-preview` (`next start -p 3100`) for checking a fresh build
when a dev server from another session already holds port 3000.
The project lives on the G: drive (slow filesystem): `npm run build` takes ~2 min, so run checks one at a time.

Database: run `supabase/migrations/*.sql` in order in the Supabase SQL Editor.
`supabase/scripts/*.sql` are one-off data fixes (not migrations), run by hand when needed.

## Folder map

```
src/
  proxy.ts                  # Next 16's "middleware": refreshes session, guards /dashboard
  app/
    layout.tsx              # <html lang="ar" dir="rtl">, font, metadata, <Toaster />
    icon.svg                # favicon (the Logo's three bars); not-found.tsx (Arabic 404), error.tsx
    (auth)/                 # split layout (form + brand panel); /login, /signup + server actions
    dashboard/
      layout.tsx            # app shell: Sidebar + TopBar (static; user bits stream in via Suspense)
      page.tsx              # overview: KPIs, hero, today, matrix, upcoming, alerts, projects, AI card
      actions.ts            # Server Actions: save/delete project & task, setTaskStatus, dismissAlerts, seedDemoData (dev only)
      error.tsx, loading.tsx (+ one loading.tsx per page, skeletons in shell/PageSkeletons.tsx)
      ai-actions.ts         # Server Actions: explainTaskAction (saves ai_reason + priority_score), analyzeConflictsAction
      tasks/                # "كل المهام": list + filters (?q, ?project, ?status), edit/delete/quick status
      projects/             # project cards with progress, create/edit/delete
      priorities/           # project select + «افحص التعارضات», ConflictsPanel (+AI), impact × urgency matrix,
                            # open tasks by score with «اشرح بالذكاء الاصطناعي» per task (?project=<id>|none)
      alerts/               # AlertsBoard grouped by severity, «تمت المراجعة» / «مراجعة الكل»
      today/                # «مهام اليوم»: planToday() plan (overdue → due today → best ready tasks up to 6 h),
                            # effort vs capacity, done today, «تنتظر مهام أخرى»; quick status + ExplainPanel per task
      settings/             # read-only: account + «كيف نحسب درجة الأولوية» (from the score/conflict constants),
                            # the 5 conflict rules, Claude's role
      reports/              # "قريبًا" placeholder (<ComingSoon>), hidden from the nav (reachable only by URL)
  components/
    ui/                     # Button, Card, Badge, PriorityBadge, StatusBadge, Avatar, Skeleton,
                            # EmptyState, ProgressBar, IconButton, Input, Alert, Logo, Spinner,
                            # Dialog (native <dialog>), ConfirmDialog, Select, Textarea, SegmentedControl, Switch,
                            # Toast (`toast("…")` from any client component + <Toaster> in the root layout)
    shell/                  # nav.ts (single nav config), Sidebar, MobileNav (drawer), TopBar,
                            # PageTitle, SearchField, NotificationBell + BellMenu (top-5 dropdown), UserMenu,
                            # ComingSoon, PageSkeletons, StatusScreen + ErrorView (404/error pages)
    alerts/                 # AlertsBoard (optimistic dismiss), alertStyle (icon per type, look per severity)
    dashboard/              # one file per dashboard section + DashboardSkeleton
    ai/                     # ExplainPanel (tone dark = hero, light = lists); ConflictsPanel lives in dashboard/
    priorities/             # PriorityTaskList (ranked open tasks + reasons + ExplainPanel)
    today/                  # TodayPlanList (grouped plan) + WaitingList
    auth/                   # LoginForm, SignupForm, useClientValidation (generic, reused by task/project forms)
    tasks/                  # TaskForm, TaskDialog, NewTaskButton, NewTaskLauncher (top bar), TaskList,
                            # TaskActions (StatusSelect, edit/delete), TaskFilters, SeedButton
    projects/               # ProjectDialog (form, NewProjectButton, ProjectCardButtons)
  lib/
    supabase/               # client.ts (browser), server.ts (RSC/actions), proxy.ts, env.ts
    auth/                   # validation.ts, errors.ts (Arabic messages), user.ts (getCurrentUser)
    dashboard/              # queries.ts (getDashboardData, getOverdueCount), metrics.ts (pure KPI
                            # / matrix / upcoming / project math), dates.ts (Asia/Riyadh, Arabic formats),
                            # today.ts: pure planToday() (+ today.test.ts)
    tasks/                  # validation.ts (project/task validators + Arabic labels), queries.ts
                            # (getTaskFormOptions, getTasksPage, parseTaskFilters), seed.ts (demo data)
    priority/               # score.ts: pure scoreTask() → { score 0–100, level, reasons[] }, weights as
                            # constants; withPriority() (scores a list + `blocked`), byPriority sort
                            # conflicts.ts: pure detectConflicts() (5 rule types, Arabic message + suggestion)
    alerts/                 # alerts.ts: pure computeAlerts() (+ alerts.test.ts), queries.ts: getAlerts() (minus dismissed)
    ai/                     # SERVER ONLY. client.ts (key, model, 20s timeout, Arabic failure notices),
                            # explain.ts (why-first prompt), conflicts.ts (JSON schema + validation/merge)
supabase/migrations/        # SQL schema: profiles, projects, tasks, task_dependencies + RLS
supabase/scripts/           # one-off data fixes (rename_test_user.sql, seed_demo_mohammed.sql,
                            # reset_demo_dates.sql: re-dates محمد's demo data to the run day, restores statuses, deletes nothing)
docs/demo-script.md         # live demo script (3–4 min, Arabic) + pre-demo checklist
```

## Conventions

- **Arabic UI, RTL layout.** All user-facing text is Arabic. Use logical Tailwind utilities
  (`ps-/pe-`, `ms-/me-`, `start-/end-`, `text-start/end`), never `left/right` margins or padding.
  Email and password inputs use the `ltr` prop on `<Input>`.
- **Design:** calm, professional (Linear/Asana style), light theme only for now. Use the tokens only,
  never raw hex colors in components:
  - neutrals (slate): `canvas`, `surface`, `surface-muted`, `line`, `line-strong`, `ink`, `ink-muted`, `ink-subtle`
  - accent: `brand-50…900` (indigo), plus `violet-500/600` for AI touches
  - feedback: `danger-*`, `success-*`, `warning-*`, `info-*`; overdue uses `danger-*`
  - priority: `critical-*` (حرجة), `high-*` (عالية), `medium-*` (متوسطة), `low-*` (منخفضة), from the computed level;
    use `<PriorityBadge level score?>` / `PRIORITY_TONE[level]` instead of re-mapping by hand
  - `shadow-card`, `shadow-card-hover`, `shadow-popover`, `shadow-brand`; `animate-fade-in`, `animate-pop-in`,
    `animate-drawer-in`, `animate-shimmer`; the `tabular` utility for numbers
  - Dates: Gregorian calendar with Latin digits (`ar-u-ca-gregory-nu-latn`), "today" in `Asia/Riyadh` (`lib/dashboard/dates.ts`).
- **Dashboard data:** sections show real DB numbers only (zeros and empty states when empty; never fake numbers).
- **Priority:** computed on the server on every request with `withPriority()` from `lib/priority/score.ts`
  (impact 40 + effort 15 + urgency ≤30 + "تعطّل مهام أخرى" 15 − 25 if waiting on an unfinished dependency;
  levels at 70/50/30); `breakdown` holds each factor's points. "Blocked" = has a not-done
  prerequisite; the hero and "مهام اليوم" (top 5) skip blocked tasks. "كل المهام" sorts by score (`?sort=due` for date),
  done tasks last. The dashboard matrix is impact (≥4) × effort (≤2); «الأولويات» uses
  `<PriorityMatrix mode="urgency">` (urgent = overdue or due within 7 days, `urgencyMatrix()` in metrics.ts).
  Add new navigation pages to `components/shell/nav.ts`, under `/dashboard/*` so the proxy guards them.
- **Persona:** the demo user is **محمد عبدالله** (use this name in copy, placeholders and seeds).
- **Next 16 specifics:**
  - The middleware file is `src/proxy.ts`, exporting `proxy()`.
  - Cache Components are on, so any component that reads cookies or the session (such as `getCurrentUser()`) must render inside `<Suspense>`.
  - Read `node_modules/next/dist/docs/` before using an unfamiliar API.
- **Mutations** go through Server Actions (`"use server"`). Forms use `useActionState` and show
  per-field errors plus one general `<Alert>`. Validators in `lib/auth/validation.ts` and `lib/tasks/validation.ts`
  are shared by the client and the server. Every action calls `getCurrentUser()` and ends with `refresh()` (`next/cache`).
  - Dialog forms submit manually (`startTransition(() => formAction(fd))` in `onSubmit`) so React doesn't reset the
    fields when the server returns an error.
  - "+ مهمة جديدة" opens a modal on any page: `TopBar` renders `<NewTaskLauncher>` (loads form options) inside `<Suspense>`.
  - The seed button ("إضافة بيانات تجريبية") and `seedDemoData()` are dev-only (`NODE_ENV !== "production"`).
  - `saveTask` replaces the task's dependency rows and rejects circular dependencies.
  - Show an Arabic `toast()` after every save, delete, status change and review (errors stay inline in forms).
- **Alerts (Step 5, rule-based, no AI):** `computeAlerts()` in `lib/alerts/alerts.ts` → overdue (high), due today
  (medium), due in 1–2 days (low), waiting on an overdue task (medium), high-severity conflicts except `overdue_blocker`
  (high). Key = `type:task_id:date`; «تمت المراجعة» stores it in `dismissed_alerts`, so a rescheduled task gets a new
  key and its alert comes back. The bell counts not-reviewed high + medium; the dashboard shows `<OverdueBanner>`.
  A missing `dismissed_alerts` table degrades to "nothing dismissed" with an inline notice.
- **UI polish rules:** single-column grids use `grid-cols-1` (minmax(0,1fr)) so long rows can't widen the page on
  mobile; one global `:focus-visible` outline in `globals.css` for links/buttons without their own ring;
  `ink-subtle` is slate-500 (AA contrast). Check 390px and 1440px for horizontal overflow after layout changes.
- **Claude AI (Step 4):**
  - Only `lib/ai/*` talks to Claude, only from Server Actions/Components. Env: `ANTHROPIC_API_KEY` (never
    `NEXT_PUBLIC_`), `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`). 20 s timeout, no retries, `effort: "low"`.
  - Claude is called **only on a button click** (cost). Pages show the saved `ai_reason` and the rule-based conflicts.
  - Send the minimum: one task + its score breakdown/reasons + names of tasks it blocks/depends on; for conflicts,
    only the detected list. Never the whole database. User text is wrapped and marked as data in the prompt.
  - No key / error / timeout / bad JSON → return an Arabic notice (`AI_FAILURE_MESSAGES`) and keep the rule-based
    output; never throw to the page. Buttons show a spinner and ignore repeat clicks while pending.
  - Conflict rules (`lib/priority/conflicts.ts`): due before a prerequisite, circular dependency, a day with > 6 h of
    open effort (effort 1–5 ≈ 1/2/4/6/8 h), impact ≥ 4 without a due date, overdue task that blocks others.
    Claude's JSON must keep each conflict's `type` + `task_ids`; invalid items fall back to the rule's own text.
- **Supabase:**
  - Only create clients through `lib/supabase/*`, and create a new server client per request.
  - Protect pages in two places: in the proxy, and again on the server with `getCurrentUser()`.
- **Effort & status:** effort is a 1–5 scale (سهل جدًا … كبير جدًا, `EFFORT_LABELS`), not hours; conflicts and
  «مهام اليوم» estimate 1/2/4/6/8 h (`effortHours()`, `hoursLabel()` for Arabic plurals). Status labels: للتنفيذ،
  قيد التنفيذ، منجزة (`STATUS_LABELS`).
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
- `dismissed_alerts(user_id, alert_key, created_at)`: PK on the pair; RLS select/insert/delete own rows.

## Roadmap

1. ✅ **Setup + auth**: scaffold, RTL/Arabic UI, Supabase email+password auth, protected dashboard, DB schema + RLS
1.5. ✅ **Professional redesign**: app shell (collapsible sidebar, drawer, top bar), design tokens, UI kit,
   data-ready dashboard sections, split auth pages, persona → محمد عبدالله
2. ✅ **Task input & display**: project + task CRUD (modal forms, dependencies, quick status), "كل المهام" with
   filters/search, dev seed, dashboard fed by real data (hero picks by due date + impact until Step 3)
3. ✅ **Priority scoring + "today" list**: pure `scoreTask()` (score, level, Arabic reasons), real levels in every badge,
   score sort in "كل المهام", hero + top-5 "مهام اليوم" from unblocked tasks, impact × effort matrix
4. ✅ **Claude AI explanations + conflict detection**: `@anthropic-ai/sdk` on the server, «اشرح بالذكاء الاصطناعي»
   saves `ai_reason`, rule-based conflicts + «حلّل بالذكاء الاصطناعي» (validated JSON), graceful fallbacks
5. ✅ **Overdue alerts + design polish**: rule-based alerts page + bell dropdown + dashboard banner, `dismissed_alerts`,
   unit tests, toasts, loading/error/404 pages, favicon, AA contrast, mobile overflow fixes, «التقارير» disabled
6. ✅ **Deploy (Vercel) + realistic demo data**: private repo github.com/Nagi-1010/priority-pilot, live at
   https://priority-pilot-drab.vercel.app (env vars in Vercel; Supabase Site URL + Redirect URLs set, localhost kept),
   `.env.example`, demo data via `supabase/scripts/seed_demo_mohammed.sql` (dates relative to the day it runs)
7. ✅ **Pitch prep** (hackathon «شراع»): «مهام اليوم» + «الإعدادات» built, «التقارير» hidden, Arabic plural fixes,
   `reset_demo_dates.sql`, `docs/demo-script.md`; AI failure with an invalid key verified (Arabic notice, rules stay).
   **Deferred on purpose:** the user rotates the Claude API key the day before the demo (local + Vercel + Redeploy,
   delete the old one) and tests AI on the live site, per the checklist in `docs/demo-script.md`. Don't do it earlier.
