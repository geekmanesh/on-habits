# AGENTS.md — on-habits

Instructions for humans and coding agents working in this repo. **No implementation yet**; use this file to align on product, rules, and architecture before writing code.

## Mission

Help a **fixed friend group** build and maintain habits via a **Telegram Mini App** (day one): create habits in the app, check in, and see everyone’s habits, **day streaks**, and **per-habit streaks**. The bot exists mainly to open the app and handle webhooks—not as the primary UI for managing habits.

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

## Glossary (draft)

| Term | Meaning |
|------|--------|
| **Member** | A Telegram user allowed to use the bot (in the allowlist or in an allowed chat). |
| **Habit** | Something a member commits to track (name, schedule, optional target). |
| **Check-in** | A logged completion (or partial/failed state) for a habit on a given day/period. |
| **Day streak** | Consecutive calendar days (in group timezone) where the member met their habit rules aggregate definition — details TBD. |
| **Habit streak** | Consecutive periods where a specific habit was satisfied — details TBD. |
| **Group view** | All members see all members’ habits and both streak types (no per-habit hiding). |

## Access control (decided)

- **Single group chat ID** — `TELEGRAM_GROUP_CHAT_ID` (or equivalent). Mini App + API only for users who are members of that chat.
- **Members** — anyone in that Telegram group who opens the Mini App; optional explicit member rows in D1 synced on first `initData` login.
- **Non-members** — reject API and webhook actions outside the group context; bot may reply briefly that the app is private (copy TBD).

**Open:** Must the bot ignore DMs entirely, or only show a “open from our group” + Menu button?

## Core features (backlog — not built)

### Habits (Mini App only — no bot commands for CRUD)

- [ ] Create / edit / archive a habit per member in the Mini App.
- [ ] Habit metadata: title, emoji/icon, frequency (daily / weekdays / N times per week).
- [ ] Optional numeric target (e.g. “30 min”, “8 glasses”) vs simple done/not-done.

### Check-ins

- [ ] Log today’s check-in in the Mini App (bot may offer a menu button / deep link only).
- [ ] Edit or undo within a time window (e.g. same calendar day only).
- [ ] Reminders (cron via [Workers Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)?) — who gets reminded when?

### Social / accountability

- [ ] See every member’s habits, today’s status, **day streaks**, and **habit streaks** (full mutual visibility within the group).
- [ ] Optional reactions or lightweight “nudge” later (must stay non-spammy).

### Reporting

- [ ] Personal streak and completion rate.
- [ ] Group summary (e.g. “4/5 checked in today”) in Telegram chat or on demand.

### Frontend

- [x] **Telegram Mini App** in `public/` from day one — primary UX for habits and check-ins.
- [ ] Auth: validate Telegram `initData` on the Worker; verify user is in the configured group chat when required by Telegram APIs.

## Business rules (to define)

Document decisions here as we agree on them.

### Visibility

- **All habits visible to all group members.** No per-habit privacy or hide-from-group mode for v1.

### Time & locale

- **One group timezone** for calendar days, check-in windows, and streak boundaries.
- **Configurable** via env (e.g. `GROUP_TIMEZONE` in `wrangler.toml` / Wrangler vars) so forks are not hard-coded to Tehran.
- **Default for this deployment:** `Asia/Tehran` (Iran). Day boundary = midnight in that zone (IANA timezone).

### Streaks & misses

- Does one miss break the streak immediately?
- Grace / “cheat days” per week?
- How are partial completions counted?

### Data retention

- Keep all history forever in D1, or prune old check-ins?

## Technical shape (planned)

```text
Telegram ──webhook──► Worker (src/)
                         ├── validate update + member access
                         ├── minimal bot handlers (menu, webhook)
                         ├── Mini App static assets + API
                         └── D1 (members, habits, check_ins, …)
```

### Worker surface (draft routes)

| Route | Purpose |
|-------|---------|
| `POST /webhook/telegram` | Bot updates |
| `GET/POST /api/...` | Mini App or future REST (auth via Telegram initData) |
| `GET /health` | Health check for CI/monitoring |

### D1 tables (draft — names only)

- `members` — telegram_user_id, display_name, joined_at (no per-user timezone; use group setting)
- `habits` — owner_member_id, title, schedule_json, archived_at (visibility not needed — all shared in group)
- `check_ins` — habit_id, member_id, period_key (date or week), status, payload_json, created_at

**Open:** Shared habits vs one row per member? Normalization for schedules?

### CI/CD

- **CI:** install, typecheck, lint (when added) on every PR.
- **CD:** `wrangler deploy` + `d1 migrations apply --remote` on merge to default branch; secrets in GitHub.

## Conventions (for future code)

- **Commits:** `feat|docs|ci|chore|style|refactor: <short description>` (Conventional Commits subset; no scope required).
- TypeScript on the Worker; strict `tsconfig`.
- SQL migrations only under `migrations/`; never hand-edit production schema without a migration.
- Small modules: `telegram/`, `db/`, `auth/`, `habits/` under `src/` when we start.
- Prefer explicit error types and logging safe for Workers (no PII in logs).

## Open product questions

1. **Day streak vs habit streak** — exact rules when a member has multiple habits (all must pass vs any)?
2. Streak misses — break immediately, or grace days per week?
3. Partial completions — count toward streak or not?
4. Bot posting daily summaries in the group chat — wanted or app-only?
5. UI languages — English only, Persian, or both?
6. Honor system only, or photo proof later?

## How agents should work here

1. Read this file and `README.md` before implementing.
2. Do not widen scope to public multi-tenant without updating **Hard constraints**.
3. Propose schema and UX changes in PR descriptions or by editing this file first when logic is ambiguous.
4. Minimize diff scope; match existing structure once code exists.

## Changelog (decisions)

| Date | Decision |
|------|----------|
| 2025-12-16 | Repo scaffold: Worker + D1 + `public/` + GitHub CI skeleton; no bot, no app code. |
| 2025-12-16 | Product: one Telegram group; Mini App day one (no command-based habit CRUD); full mutual visibility; streaks (day + per-habit); `GROUP_TIMEZONE` default `Asia/Tehran`. |