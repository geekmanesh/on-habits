# Local development

> **Contributor hub:** [CONTRIBUTING.md](./CONTRIBUTING.md) — dev, build, deploy, CI, and releases.

## UI only — no bot token, no Worker (fastest)

**Inter** is bundled under `app/fonts/` — no Google Fonts or other CDN. For layout, dark UI, and UX:

```bash
npm run dev:ui
```

Open **http://localhost:5173** in your browser.

- **No** `.dev.vars` required.
- **No** `TELEGRAM_BOT_TOKEN` or group id.
- Uses **mock data** automatically when Telegram `initData` is missing.

| URL | Effect |
|-----|--------|
| http://localhost:5173 | English UI, mock habits |

Edit `app/`, `app/styles.css`, save — Vite hot-reloads.

**Do not use http://127.0.0.1:8787** for UI work. That URL serves a **production build** of the app (no mock mode, no hot reload).

---

## Full stack local (API + D1 + optional browser)

When you need real API behaviour:

```bash
cp .dev.vars.example .dev.vars
```

Minimal `.dev.vars` for Worker **without** a real bot:

```env
DEV_BYPASS_AUTH=true
TELEGRAM_BOT_TOKEN=local-dev-only
TELEGRAM_GROUP_CHAT_ID=0
```

```bash
npm run db:migrate:local
npm run dev
```

- UI with HMR: **http://localhost:5173?live=1** (calls API via proxy)
- Worker alone: http://127.0.0.1:8787

Never set `DEV_BYPASS_AUTH` in production.

---

## Telegram testing

Needs HTTPS (`initData`). Use `npm run deploy` or a Cloudflare tunnel to your local Worker.

---

## Streak tests

Domain rules (day streak, habit streak, Tehran day boundaries) are pure functions. No Worker, D1, or Telegram:

```bash
npm test
```

| File | What it locks |
|------|----------------|
| `test/domain/calendar.test.ts` | Tehran midnight, `23:58`, SQLite UTC timestamps |
| `test/domain/streaks.test.ts` | Due window, misses, archive, check-ins before creation |
| `test/domain/group-board.test.ts` | Adding a habit, undoing today, group sort |
| `test/domain/member-calendar.test.ts` | Read-only calendar days reuse due windows and check-ins |
| `test/app/calendar-grid.test.ts` | Saturday-start week and month grids |

Shared dates and fixtures live in `test/domain/support.ts`. Today in those tests is `2026-12-17`.

---

## Scripts

| Command | Use |
|---------|-----|
| `npm run dev:ui` | **Style / UX only** |
| `npm run dev` | Worker + Vite (`live=1` for API from browser) |
| `npm run deploy` | Production |
| `npm test` | Domain streak and calendar tests |