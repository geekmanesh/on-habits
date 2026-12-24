# Changelog

Notable changes to on-habits. Each GitHub release is the matching `## [vX.Y.Z]` section, published when that tag is pushed to `main`.

## [v0.1.2] - 2026-12-24

Week/month calendar and signed-in name in the Mini App header.

### Added

- Read-only week and month calendar on **My habits**. A day is completed only when it is a good day; otherwise it is not completed.
- `GET /api/calendar` returns the signed-in member’s check-in history for that calendar.
- The signed-in member’s display name sits on the right of the **On Habits** title.

### Changed

- Calendar weeks start on Saturday. Check-ins stay today-only; streak rules are unchanged.

## [v0.1.1] - 2026-12-17

Documentation, branding, and tag-based production deploy.

### Added

- Centered On Habits wordmark in the README (`docs/logo-light.png`, `docs/logo-dark.png`) and a refresh-icon **O** in the Mini App header.
- [MIT License](./LICENSE) and contributor guide at [docs/CONTRIBUTING.md](./docs/CONTRIBUTING.md); README trimmed to intro, overview, and getting started.
- Production deploy via GitHub Actions on **`v*` tags only** (remote D1 migrations, then `npm run deploy`, then GitHub Release).

### Changed

- Default branch and docs use **`main`**; CI validates every push/PR without deploying to Cloudflare.
- GitHub Actions use **Node 22.19+** for Wrangler; `package.json` `engines` updated.
- **AGENTS.md**, **docs/DEV.md**, and **docs/SETUP.md** point contributors to `docs/CONTRIBUTING.md`.

## [v0.1.0] - 2026-12-17

First release of the group's Telegram habit Mini App.

### Added

- One Cloudflare Worker, one D1 database, and a dark Mini App for a single Telegram group. Strangers and other chats are out of scope.
- Members are registered from Mini App `initData`. Habits are daily, visible to the whole group, and checked in as done or not-done.
- The group board shows every member's habits, day streak, and per-habit streak, sorted by day streak.
- A good day is every habit that was due that day marked done. A habit streak resets on one miss. Today counts only when it is already complete, so an in-progress or undone today keeps a finished streak.
- Streaks walk calendar days in `GROUP_TIMEZONE` (default `Asia/Tehran`). Adding a habit later does not rescore earlier days. Archiving a habit keeps the days it was due.
- A group summary posts at 06:00, 12:00, 18:00, and 23:58 local time. Each person shows 🔥 and their day streak, or 🪵 when the streak is 0, then each habit as ✅ or ❌, plus a link back to the Mini App.
- The bot opens the app from the group. Direct messages send people back to the group.
- English copy lives in `locales/en.json` and is shared by the Worker and the Mini App.
- Vitest coverage for the calendar, streak rules, group board, and summary text.

### Changed

- Worker code is split into domain, application, infrastructure, and interfaces.
- The end-of-day summary runs at 23:58 instead of midnight, so the message still belongs to the day that just finished.
