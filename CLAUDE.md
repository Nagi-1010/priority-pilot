@AGENTS.md

# موجّه الأولويات — Priority Pilot

An Arabic-first web app (hackathon project) that helps project managers instantly rank tasks by
**impact** and **deadline**, and uses Claude to explain *"why this task first"* and to detect
conflicts (dependency clashes, overloaded assignees, impossible deadlines). Arabic (RTL, default) and English (LTR),
light / dark / system theme.

## Stack

- **Next.js 16** (App Router, Turbopack, `cacheComponents: true`) + **React 19** + **TypeScript**
- **Tailwind CSS v4**: design tokens live in `@theme` in `src/app/[lang]/globals.css` (no tailwind.config)
- **Supabase** (Postgres + Auth) via `@supabase/ssr`
- Fonts: **IBM Plex Sans Arabic** + **IBM Plex Sans** (English) via `next/font/google`
- Icons: **lucide-react** (v1 names, e.g. `TriangleExclamationPoint`, `ChartColumn`, `CircleCheck`)
- i18n and theming: **no library** (own tiny translator, cookie + inline script)
- Deploy target: **Vercel**

## Run

```bash
cp .env.example .env.local         # then paste the Supabase URL + anon key
npm run dev                         # http://localhost:3000
npm run lint && npm test && npm run build   # all three must pass before committing (run one at a time)
```

`npm test` runs `src/**/*.test.ts` with Node's built-in runner (no test library): Node strips the types and
`scripts/test-hooks.mjs` resolves `@/…` and extensionless imports. Keep tested modules pure (no Next/React imports);
tests that need text use `testTranslator("ar" | "en")` from `src/i18n/testing.ts` (reads the real message files).

`.claude/launch.json` also has `prod-preview` (`next start -p 3100`) for checking a fresh build
when a dev server from another session already holds port 3000. Stop the dev server before `npm run build`.
The project lives on the G: drive (slow filesystem): `npm run build` takes ~2 min, so run checks one at a time.
After moving/adding routes run `npx next typegen` (route types for `PageProps<"/[lang]/…">` and `next/root-params`).

Database: run `supabase/migrations/*.sql` in order in the Supabase SQL Editor.
`supabase/scripts/*.sql` are one-off data fixes (not migrations), run by hand when needed.

## Folder map

```
src/
  proxy.ts                  # Next 16's "middleware": refreshes session, guards /dashboard, and rewrites every URL to the
                            # hidden /[lang]/… segment from the `locale` cookie (visible URLs never carry /ar or /en;
                            # typed /ar/… or /en/… redirects to the clean URL)
  i18n/                     # config.ts (LOCALES ar|en, DEFAULT ar, LOCALE_COOKIE, dirOf, intlLocale),
                            # translate.ts (pure createTranslator, MessageKey, Msg/msg()), server.ts (getT, getLocale via
                            # next/root-params, getActionT for Server Actions via the cookie, pageTitle()), client.tsx
                            # (I18nProvider + useT), testing.ts (testTranslator), translate.test.ts
  messages/                 # ar.json + en.json (same keys, enforced by a test)
  app/
    preferences-actions.ts  # saveThemePreference / saveLocalePreference → profiles (silent, works signed out)
    [lang]/                 # root segment (ar|en, generateStaticParams), never visible in URLs
      layout.tsx            # <html lang dir data-theme>, both fonts, THEME_SCRIPT via <InlineScript>, I18nProvider, <Toaster/>
      globals.css           # tokens (light) + [data-theme="dark"] values, `dark:` variant, lift/lift-icon utilities
      icon.svg, page.tsx, not-found.tsx (translated 404), error.tsx
      [...rest]/page.tsx    # catch-all → notFound() so unknown URLs get the translated 404 (`instant = false`)
      (auth)/               # split layout (form + brand panel, language + theme toggles); /login, /signup + actions
                            # (login restores the saved theme/locale cookies from profiles)
      dashboard/
        layout.tsx          # app shell: Sidebar + TopBar (static; user bits stream in via Suspense)
        page.tsx            # greeting + date, «حالة المهام» card, hero + AI card, today + alerts, matrix + upcoming, projects
        actions.ts          # Server Actions: save/delete project & task, setTaskStatus, dismissAlerts, seedDemoData (dev only);
                            # errors are `Msg` (translated by the client)
        ai-actions.ts       # explainTaskAction, checkConflictsAction, analyzeConflictsAction, summarizeWeekAction
        search-actions.ts   # searchAction(q): ≤5 tasks + ≤5 projects (ILIKE, wildcards escaped) for the top-bar search
        status/             # «حالة المهام»: tabs ?tab=overdue|today|critical|done with task rows
        ai/                 # «رؤية الذكاء الاصطناعي»: top task + ExplainPanel, link to the weekly report, ConflictsPanel
        reports/            # «التقرير الأسبوعي»: this / last week (`?week=last`) numbers + completion + 3 lists + «لخّص بالذكاء الاصطناعي»
        tasks/, projects/, priorities/, alerts/, today/, settings/   # as before (settings: appearance + language too)
        error.tsx, loading.tsx (+ one loading.tsx per page, skeletons in shell/PageSkeletons.tsx)
  components/
    ui/                     # Button, Card (+ cardClasses(interactive)), Badge, PriorityBadge, StatusBadge, Avatar, Skeleton,
                            # EmptyState, ProgressBar, IconButton, Input/Textarea/Select/SegmentedControl (take error: Msg),
                            # Alert, Logo, Spinner, Dialog, ConfirmDialog, Switch, Toast
    shell/                  # nav.ts (single nav config: groups, `soon`, `hidden`), Sidebar, MobileNav, TopBar, PageTitle
                            # (section › page), SearchField (inline results), ThemeToggle (+ThemeChoice), LanguageToggle
                            # (+LanguageChoice), InlineScript, NotificationBell + BellMenu, UserMenu, PageSkeletons, StatusScreen, ErrorView
    dashboard/              # TaskStatusCard, TopTaskHero, AiInsightCard (whole card → /dashboard/ai), TodayTasksPanel,
                            # AlertsPanel, ConflictsPanel, PriorityMatrix, UpcomingTimeline, ProjectProgress, TaskRow, KpiCard, …
    reports/                # WeeklySummary (client: summarize button, copy)
    sharing/                # MembersPanel (invite, roles), ProjectChat (Realtime), ProjectFiles (Storage), InviteCard,
                            # SharedProjectsGrid, PeopleStack
    todos/                  # TodoApp (state, ops, shortcuts), QuickAdd (chips), TodoRow, TodoDetail (side panel), ListNav,
                            # pickers (date/reminder/repeat/list menus), Popover/ContextMenu (fixed, in viewport),
                            # ReminderWatcher + notifications.ts + EnableNotifications, useReorder, useSort
    ai/, alerts/, priorities/, today/, auth/, tasks/, projects/   # as before
  lib/
    preferences/            # theme.ts (THEMES, THEME_COOKIE, THEME_SCRIPT), theme-client.ts (cookie + <html data-theme>)
    dashboard/              # queries.ts, metrics.ts, dates.ts (Riyadh "today", relativeDueLabel → Msg), today.ts,
                            # status.ts: pure taskStatusGroups() (+ status.test.ts)
    reports/                # weekly.ts: pure weeklyReport() (+ weekly.test.ts)
    sharing/                # roles.ts: pure rules (can(), invites, files, chat, safeNextPath) (+ roles.test.ts);
                            # queries.ts: project access, people, invites, messages, files, unread (server)
    priority/, alerts/, tasks/, auth/, supabase/   # as before; all user-facing text is returned as `Msg`
    ai/                     # SERVER ONLY. client.ts (key, model, 20s timeout, AI_FAILURE_MESSAGES keys, replyLanguage),
                            # explain.ts, conflicts.ts, weekly.ts (summary for management)
supabase/migrations/        # schema + RLS; …profile_preferences ✅, …todos_habits ✅, …project_reports (08.2), …project_sharing ✅ (08.3)
supabase/scripts/           # one-off data fixes (seed_demo_mohammed.sql, reset_demo_dates.sql, …)
docs/v2-plan.md             # the v2 plan (sessions 08.1–08.4) — read it first
docs/demo-script.md         # live demo script (Arabic) + pre-demo checklist (still v1: update in 08.4)
claude/priority-pilot-handoff.md   # short handoff for the user (links, accounts, status)
```

## Conventions

- **Languages:** Arabic (RTL, default) and English (LTR). **Never hard-code UI text**: add the key to *both*
  `src/messages/ar.json` and `en.json` (a test fails if keys differ).
  - Server Components: `const t = await getT()`; Client Components: `const t = useT()`; Server Actions: `getActionT()`
    (root params aren't available there). Page titles: `export const generateMetadata = pageTitle("nav.x")`.
  - `t(key, values)`; `{name}` placeholders; plural leaves `{zero,one,two,few,many,other}` picked by `Intl.PluralRules`
    on `count` (Arabic needs one/two/few/many). `t.cap()` capitalizes standalone English labels; `t.date(iso, "short"|"long"|"weekday")`.
  - Pure code returns `Msg` (`msg(key, values)`), values may be nested `Msg` or `{ date, format }`; render with `t(msg)`.
  - A component that receives a function/icon prop from a Server Component must stay a Server Component (use `getT`).
  - Logical Tailwind utilities only (`ps/pe`, `ms/me`, `start/end`, `text-start/end`). Directional icons (ArrowLeft,
    ChevronLeft, PanelRight*) get `ltr:-scale-x-100`. Email/password inputs use the `ltr` prop on `<Input>`.
  - User-typed text that may be in the other language (task titles, project names) gets `dir="auto"` + the
    `auto-dir` utility (correct ellipsis side, still aligned with the page).
  - Dates: Gregorian, Latin digits (`ar-u-ca-gregory-nu-latn` / `en-US`), "today" in `Asia/Riyadh`.
  - Claude answers in the user's language (`replyLanguage(t.locale)`); prompts are English, data marked as data.
- **Theme:** light / dark / system. `theme` cookie read by `THEME_SCRIPT` in `<head>` before paint (no flash), saved to
  `profiles.theme`. Components never branch on the theme: tokens change value under `[data-theme="dark"]`.
  Shade roles: **50/100 tinted backgrounds, 200 rings/borders, 500/600 solid fills (white text), 700+ text. Never use 600
  for text.** `on-brand` = text on brand fills (white in both themes). `dark:` variant exists for the rare exception.
  All dark pairs measured ≥ 4.5:1.
- **Design (v2):** calm, Linear/Vercel-style. Cards `rounded-xl`, wide spacing (`space-y-8` between page sections).
  **Less text:** no explanatory line under numbers or titles unless needed to understand. Clickable cards use
  `cardClasses(true)` / `group lift` (hover: lift 2px + deeper shadow) and `lift-icon` on their icon;
  `prefers-reduced-motion` turns all motion off. Tokens only, never raw hex in components
  (`canvas`, `surface`, `surface-muted`, `line`, `line-strong`, `ink`, `ink-muted`, `ink-subtle`, `brand-*`, `violet-*`,
  `danger/success/warning/info-*`, `critical/high/medium/low-*` via `<PriorityBadge>`).
- **Navigation:** `components/shell/nav.ts` groups — مساحة العمل (dashboard, today, tasks, projects; `status` hidden),
  التحليل (priorities, alerts, AI insight, weekly report), المهام والعادات (todos, habits: `hidden` until 08.2),
  settings at the bottom. Pages live under `/dashboard/*` so the proxy guards them. Active item: brand bar at `start-0`.
- **Dashboard data:** real DB numbers only (zeros and empty states when empty; never fake numbers).
- **Priority:** `withPriority()` in `lib/priority/score.ts` (impact 40 + effort 15 + urgency ≤30 + blocks others 15
  − 25 if waiting on an unfinished dependency; levels `critical|high|medium|low` at 70/50/30). "Blocked" tasks are
  skipped by the hero and «مهام اليوم». «حالة المهام»: overdue, due today, critical (open), done this week (by
  `updated_at`, Riyadh, Sunday → Saturday).
- **Next 16 specifics:** middleware is `src/proxy.ts`; Cache Components on → anything reading cookies/session renders
  inside `<Suspense>`; read `node_modules/next/dist/docs/` before an unfamiliar API (`next/root-params` is stable in 16.4;
  `global-not-found` is experimental, so we use the `[...rest]` catch-all).
- **Mutations** go through Server Actions. Forms use `useActionState`, per-field errors + one `<Alert>`; shared
  validators return `Msg`. Every action calls `getCurrentUser()` (or `getDashboardData()`) and ends with `refresh()`
  when data changed. Dialog forms submit manually (`startTransition(() => formAction(fd))`). Show a `toast()` after
  every save, delete, status change and review.
- **Alerts:** rule-based `computeAlerts()`; key `type:task_id:date` stored in `dismissed_alerts`; the bell counts
  not-reviewed high + medium.
- **Claude AI:** only `lib/ai/*`, only from Server Actions/Components; `ANTHROPIC_API_KEY` (never `NEXT_PUBLIC_`),
  `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`), 20 s timeout, no retries, `effort: "low"`. Called **only on a
  button click**. Send the minimum (one task + reasons; the detected conflicts; the week's numbers + ≤5 titles per list).
  Failure → translated notice (`AI_FAILURE_MESSAGES`), rule-based output stays; never throw to the page.
- **UI polish rules:** single-column grids use `grid-cols-1`; one global `:focus-visible` outline; check 390px and 1440px.
- **Supabase:** clients only via `lib/supabase/*`, one server client per request; protect pages in the proxy and again
  with `getCurrentUser()`. RLS ON everywhere, policies use `(select auth.uid())`.
- **Database:** schema changes go in a **new** migration (`supabase/migrations/YYYYMMDDHHMMSS_name.sql`), never edit an
  applied one. **v2 shares the live database: migrations must be additive only** (no DROP/RENAME/type change; RLS may
  widen, never narrow). The user runs SQL himself; any SQL with DELETE is shown to him first.
- **Persona:** demo user **محمد عبدالله**. Never touch the account «كامل سالم».
- **Keep it simple:** no new libraries without a clear reason. Small, well-named files.

## Data model (summary)

- `profiles(id → auth.users, full_name, theme light|dark|system null, locale ar|en null, created_at)`
- `projects(id, owner_id, name, goal, delivery_date, created_at)`
- `tasks(id, owner_id, project_id, title, description, assignee_name, impact 1–5, effort 1–5,
  due_date, status todo|in_progress|done, blocks_others, priority_score, ai_reason, created_at, updated_at)`
- `task_dependencies(task_id, depends_on_task_id)`; `dismissed_alerts(user_id, alert_key, created_at)`

## Roadmap

v1 (steps 1–7) ✅ on `main`, live at https://priority-pilot-drab.vercel.app (repo github.com/Nagi-1010/priority-pilot,
private). **Deferred on purpose:** the user rotates the Claude API key the day before the demo (see `docs/demo-script.md`).

### v2 — read `docs/v2-plan.md` (section 0 = fixed rules)

- Work only on branch **`v2`** (Vercel Preview; env vars enabled for Preview ✅). Never push to `main`; merging is the
  last session, only after the user's explicit approval. Small commit + push after each phase; stop after each phase
  so the user can test; replies to the user in short Arabic.
- The user signed in to the built-in browser pane (dev server, localhost:3000): review pages with screenshots
  (1440×900 via resize_window, and mobile) instead of asking.

**Session 08.1 — new design + dark mode + English**
- أ ✅ design system (on-brand token, lift motion, rounded-xl, wider spacing, less text)
- ب ✅ dark mode (tokens by value, THEME_SCRIPT, toggles, profiles.theme; migration run ✅)
- ج ✅ English (hidden [lang] segment + proxy rewrite, messages/, Msg in pure code, Claude in the user's language)
- د ✅ sidebar groups (see Navigation)
- هـ ✅ dashboard per the user's notes: plain search with inline results, «حالة المهام» card → /dashboard/status,
  greeting + date only, simpler hero, whole AI card → /dashboard/ai (conflicts moved there from the dashboard)
- و ✅ weekly report (/dashboard/reports) + «لخّص بالذكاء الاصطناعي» (verified in Arabic with the real key)
- ز ✅ weekly report «هذا الأسبوع / الأسبوع الماضي» (`?week=last` → `weeklyReport(…, week)`: done + completion for
  that week, overdue/critical stay "now"; `summarizeWeekAction(week)`), full review of every page (fixes listed in
  `docs/v2-plan.md` §1 «حالة 08.1»). 28 tests. **08.1 is done → next is 08.2.**

**Session 08.2 — to-dos & habits ✅** (plan §2, «حالة 08.2»: also project report PDF + Claude report in `project_reports`, weekly report PDF, PWA manifest + install button; routes `/dashboard/todos`, `/dashboard/habits`, `/dashboard/projects/report?project=`; pure logic in `lib/todos/lists.ts`, `lib/habits/stats.ts`, `lib/reports/project.ts`; print via `PrintButton` + `.report` print CSS; a dynamic `[id]` segment under /dashboard breaks the static shell (usePathname), so use search params). Original brief: tables `todo_lists`, `todos`, `todo_steps`, `habits`, `habit_logs`
(additive migration, owner-only RLS), To Do–style lists (My Day, Important, Planned, custom), «انقلها إلى مشروع»,
Notion-style weekly habit grid with streak + weekly rate; habit minutes count in «مهام اليوم» hours. Unhide the
nav items (`hidden` in nav.ts). Demo data for محمد in a separate SQL file (no DELETE). Tests for streak/rate/hours.
**08.2-4 ✅ To Do behaviour** (plan «حالة 08.2-4»): migration `…todos_v2` (start, reminder, repeat, position,
`repeat_source_id` unique per user, list colour/icon); quick-add chips, row meta line + drag + right-click menu,
smart lists All/Completed + «اقتراحات», side detail panel (`TodoDetail`, `?todo=`), reminders while the app is open
(`ReminderWatcher` in the dashboard layout: bell alert type `reminder`, toast, browser notification, one tab via
Web Lock), «فعّل الإشعارات», keyboard shortcuts on `event.code` (`lib/todos/shortcuts.ts`). Closed-app push: plan only.
Demo: `seed_demo_todos_v2.sql`.

**Session 08.3 — project sharing ✅** (plan §3, «حالة 08.3»): migration `…project_sharing` ✅ (members, invites,
messages in Realtime, files + private bucket `project-files`, reads; `project_role()` helpers in every policy; new policies
only; trigger keeps a project task owned by the project owner). Roles + pure rules in `lib/sharing/roles.ts` (mirrors the
SQL, tested), reads in `lib/sharing/queries.ts`, actions in `dashboard/projects/sharing-actions.ts`, UI in
`components/sharing/`. Project page `/dashboard/projects/view?project=&tab=`, invite link `/dashboard/projects/invite?invite=`
(proxy keeps the page in the `after_login` cookie). No real email: «انسخ رابط الدعوة». **Personal pages read own rows only
(`.eq("owner_id", user.id)`)**: shared projects live on the project page and «مشاريع مشتركة معي». DB check:
`supabase/scripts/check_sharing_rls.sql` (rolls back every write). Test account «Sarah» (`nagi.ai2025+sara@gmail.com`);
«كامل سالم» accepts no invite before the merge.

**Session 08.4 — launch ✅** (plan §4, «حالة 08.4»): `v2` merged into `main` (tags `v1.0` = old main, `v2.0`), production
https://priority-pilot-drab.vercel.app runs v2; preview https://priority-pilot-git-v2-nagi-1010.vercel.app stays (judges' link):
keep `v2` equal to `main` (commit on main, then fast-forward v2). Still v1: `docs/demo-script.md`. Deferred: closed-app push.
