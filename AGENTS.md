# AGENTS.md — on-habits

Instructions for humans and coding agents working in this repo.

## Mission

Help a **fixed friend group** build and maintain habits via a **Telegram Mini App** (day one): create habits in the app, check in (done / not-done), and see everyone’s habits, **day streaks**, and **per-habit streaks**. The bot opens the app, handles webhooks, and posts a **daily group summary** at a fixed local time.

## Hard constraints

- **One Telegram group.** The app works only in a single configured group chat; strangers and other chats are out of scope.
- **Not multi-tenant.** One deployment serves your group only; others must be blocked or ignored.
- **Single deployment.** One Worker, one D1 database, one bot — tuned for your group’s rules.
- **Secrets never in git.** Bot token and Cloudflare credentials via Wrangler secrets and GitHub Actions secrets only.
- **Edge-first.** Prefer Worker + D1; avoid separate servers unless we explicitly decide otherwise.

## Non-goals (unless we change this doc)

- Public signup, app store distribution, or marketing landing pages.
- Billing, subscriptions, or per-tenant admin consoles.
- Heavy social network features (feeds, DMs between users via our app, etc.).
- Photo/audio proof for check-ins (honor system only for v1).

## Glossary

| Term | Meaning |
|------|--------|
| **Member** | A Telegram user in the group who has opened the Mini App at least once. |
| **Habit** | A daily habit owned by a member (v1 schedule: `{ "type": "daily" }`). |
| **Check-in** | Done (1) or not-done (0) for a habit on a calendar **day_key** in `GROUP_TIMEZONE`. |
| **Good day** | All active habits for that member are **done** that day (e.g. 3/3 → counts toward **day streak**). |
| **Day streak** | Consecutive **good days** walked on the calendar (not only days that have a check-in row). Today counts only when already good. An in-progress or undone today leaves the streak ending yesterday. |
| **Habit streak** | Consecutive days a single habit is done; **one miss resets**. Display uses yesterday as the streak end if today is not done yet. |
| **Group view** | All members see all members’ habits and both streak types. |

## Access control (decided)

- **Single group chat ID** — `TELEGRAM_GROUP_CHAT_ID`. API uses Telegram `initData` validation; group membership enforcement can be tightened with Bot API checks in a follow-up.
- **Members** — upserted on `POST /api/session` from Mini App `initData`.
- **DMs** — bot replies with localized `bot.openInGroup` (no habit management in chat).

## Business rules (decided)

### Visibility

- **All habits visible to all group members.** No per-habit privacy in v1.

### Time & copy

- **One group timezone** (`GROUP_TIMEZONE`, default `Asia/Tehran`) for `day_key`, streaks, and summary time.
- **Group summary** four times per day in `GROUP_TIMEZONE`: **23:58** (end-of-day recap—avoids 00:00 when `day_key` just rolled and check-ins look empty), **06:00**, **12:00**, **18:00**. Each member’s name is followed by **🔥** and their **day streak** (or **🪵** when the streak is 0), then their habits with ✅/❌ and optional habit emoji. Cron wakes **every minute** UTC; Worker matches local hour+minute (needed for the :58 slot).
- **English only.** Source of truth: `locales/en.json`. Worker and Mini App use the same file; Mini App loads `GET /api/i18n` (or bundled copy under `public/locales` after build).

### Mini App UI (decided)

- **Dark mode only.** The Mini App is always dark-themed. Do not add light mode, theme toggles, or `prefers-color-scheme` branching. Do not suggest or revisit this decision in PRs or UX copy.
- **Calendar.** My habits shows a read-only week/month calendar of the member’s own day completions. Weeks start on Saturday. A day is completed only when it is a good day (every habit due that day is done); otherwise it is not completed. There is no partial or per-habit calendar state. Check-ins stay today-only.

### Streaks & check-ins

- **Good day:** all habits that were **due** that day are done (from `created_at` through the day before `archived_at`). Adding a habit later does not rescore past days. Archiving does not drop those past days from history, and does not erase a miss on a day the habit was still due. No check-in row and `done = 0` are the same miss.
- **Day streak display:** today counts only when it is already a good day. Undoing today, or leaving a habit added today not-done, keeps the streak through yesterday.
- **Habit streak:** miss once = reset (no grace days). Same due window as the day streak. Undoing today does not wipe earlier done days.
- **Check-ins:** boolean done / not-done only.
- **Schedules:** v1 daily only; extend `schedule_json` later.

### Data retention

- Keep full check-in history in D1 unless we add pruning later.

## Core features

| Area | Status |
|------|--------|
| D1 schema (`members`, `habits`, `check_ins`) | Done |
| Mini App shell (my habits, group board, add habit, toggle done) | Done |
| API + `initData` auth | Done |
| Day / habit streak logic | Done |
| Daily group summary cron | Done (needs Telegram secrets + real D1 id) |
| BotFather bot + webhook + Menu Button URL | Not done |
| CI deploy + migrations on push | Template only |

## Technical shape

```text
Telegram ──webhook──► Worker (src/index.ts)
                         ├── interfaces/ HTTP + Telegram + cron
                         ├── application/ use cases
                         ├── domain/ entities, streak rules, repository ports
                         ├── infrastructure/ D1 repos, Telegram client, i18n
                         ├── ASSETS → public/ (Vite build from app/)
                         └── D1
```

### Layered architecture & DDD (required)

Worker code under `src/` follows **layered architecture** and lightweight **DDD**. Dependencies point **inward only**: interfaces → application → domain; infrastructure implements domain ports.

| Layer | Path | Responsibility |
|--------|------|----------------|
| **Domain** | `src/domain/` | Entities (`Member`, `Habit`, `CheckIn`), value objects (`DayCompletion`), calendar helpers (`calendar/day-key`), pure services (streaks, group board assembly), **repository port interfaces** — no D1, HTTP, or Telegram imports. |
| **Application** | `src/application/` | Use cases (`register-session`, `get-group-board`, habits, check-ins), policies (`ensure-starter-habits`), `ApplicationContext` (repos + `timeZone`). Orchestrates domain + ports; no SQL or `Request` handling. |
| **Infrastructure** | `src/infrastructure/` | D1 repository implementations, Telegram Bot API + `initData` validation, locale loading. Maps DB rows ↔ domain entities in `persistence/d1/mappers.ts`. |
| **Interfaces** | `src/interfaces/` | Adapters: `http/api-routes`, `telegram/webhook`, `workers/scheduled-summary`. Parse HTTP/Telegram/cron; call use cases. |
| **Composition** | `src/composition/` | Wire `Env` → `ApplicationContext` (`create-application-context.ts`). Single place to construct adapters. |

**Rules for agents:**

1. **Business rules** live in **domain** (or product rules here in AGENTS.md). Do not hide streak or “good day” logic in SQL or route handlers.
2. **New persistence** → add/extend a port in `domain/repositories/ports.ts`, implement in `infrastructure/persistence/d1/`, use from a use case.
3. **New API or bot behavior** → thin handler in `interfaces/` + new or extended use case in `application/`.
4. **Do not** import infrastructure from domain; **do not** import interfaces from application/domain.
5. Mini App UI stays in `app/` (presentation client); it is outside this backend layering.

```text
interfaces ──► application ──► domain ◄── infrastructure (implements ports)
                     ▲
              composition (Env wiring)
```

### Routes

| Route | Purpose |
|-------|---------|
| `POST /webhook/telegram` | Bot updates |
| `POST /api/session` | Register member |
| `GET /api/board` | Group board + streaks |
| `GET /api/calendar` | Signed-in member’s check-in history for the calendar |
| `POST /api/habits` | Create habit |
| `DELETE /api/habits/:id` | Archive habit |
| `PUT /api/check-ins` | Set done/not-done for today |
| `GET /api/i18n` | English strings JSON |
| `GET /health` | Health check |

### Copy maintenance

1. Edit `locales/en.json` (`app.*` for the Mini App, `bot.*` for Telegram).
2. Use dotted keys and `{placeholders}` for interpolation.
3. Run `npm run build:app` so `public/locales` stays in sync for static serving.
4. Server-side: `t(key, vars)` in `src/infrastructure/i18n/index.ts`.

## Conventions

- **Commits:** `feat|docs|ci|chore|style|refactor: <short description>`
- **Releases:** default branch is `main`. Add `## [vX.Y.Z]` to `CHANGELOG.md`, match `package.json` `version`, commit on `main`, then push an annotated tag `vX.Y.Z`. `deploy.yml` ships to Cloudflare; `release.yml` publishes a GitHub Release from the changelog section after deploy succeeds.
- TypeScript on the Worker; strict `tsconfig`.
- SQL migrations only under `migrations/`.
- Mini App source in `app/`; build output in `public/` (do not edit `public/` by hand).
- Worker config: **`wrangler.jsonc`** only (not TOML); treat as source of truth per [Cloudflare docs](https://developers.cloudflare.com/workers/wrangler/configuration/).

## How agents should work here

1. Read this file, `README.md`, and `docs/CONTRIBUTING.md` before implementing.
2. Do not widen scope to public multi-tenant without updating **Hard constraints**.
3. Add product rule changes here before coding ambiguous behavior.
4. Minimize diff scope.

## Changelog (decisions)

| Date | Decision |
|------|----------|
| 2025-12-16 | Repo scaffold: Worker + D1 + `public/` + GitHub CI skeleton. |
| 2025-12-16 | Product: one Telegram group; Mini App day one; full visibility; `GROUP_TIMEZONE` default `Asia/Tehran`. |
| 2025-12-16 | Streaks: good day = all habits done; habit miss resets; done/not-done only; 17:00 group summary; en/fa i18n via `locales/`. |
| 2025-12-16 | Implementation: schema, API, Mini App shell, summary cron, streak domain logic. |
| 2026-12-16 | Mini App UI: dark mode only (permanent); language toggle replaces theme switch (EN/FA). |
| 2026-12-16 | Product: English-only UI and bot copy; bilingual support removed. |
| 2026-12-16 | Group summary every 6h from midnight GROUP_TIMEZONE; per-habit ✅/❌ in Telegram. |
| 2026-12-17 | End-of-day summary at 23:58 GROUP_TIMEZONE (not 00:00); 1-minute cron for :58 trigger. |
| 2026-12-17 | Worker refactor: layered architecture + DDD under `src/` (domain / application / infrastructure / interfaces). |
| 2026-12-17 | Streaks walk every calendar day; archived habits stay in history; undone today does not wipe a finished streak. |
| 2026-12-17 | Group summary shows each member’s day streak as 🔥 next to their name, or 🪵 when the streak is 0. |
| 2026-12-17 | Default branch is `main`. Pushing a `v*` tag publishes a GitHub Release from `CHANGELOG.md`. |
| 2026-12-24 | Mini App: read-only week/month calendar of due habits and check-ins on My habits. Streak and check-in rules unchanged. |
| 2026-12-24 | Calendar days show completed vs not completed only (good day / not a good day). No day-detail panel and no partial fills. |
