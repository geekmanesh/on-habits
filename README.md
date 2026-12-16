# on-habits

Open-source Telegram **Mini App** for a **single group** to track habits and see each other’s **day streaks** and **habit streaks**. Your deployment is private to one Telegram group; the codebase is fork-friendly (configurable group chat and timezone).

**This instance:** ~3 people, one group, timezone default `Asia/Tehran` (override via `GROUP_TIMEZONE`).

**Status:** repository scaffold only — Telegram bot not created yet, no application code.

## Stack

| Layer | Technology |
|--------|------------|
| Runtime / API | [Cloudflare Workers](https://developers.cloudflare.com/workers/) |
| Database | [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite at the edge) |
| Frontend | Telegram [Mini App](https://core.telegram.org/bots/webapps) in `public/` — primary UI (not bot commands for habits) |
| Bot platform | [Telegram Bot API](https://core.telegram.org/bots/api) (webhook → Worker) |
| Source & CI | GitHub repository; GitHub Actions (deploy wiring commented until secrets exist) |

## Repository layout

```text
on-habits/
├── .github/workflows/   # CI (and future CD to Cloudflare)
├── migrations/          # D1 SQL migrations (wrangler d1 migrations)
├── public/              # Frontend static files
├── src/                 # Worker entry and handlers (empty until implementation)
├── AGENTS.md            # Product rules, domain model, open questions (for humans + agents)
├── wrangler.toml        # Worker + D1 + assets configuration
├── package.json
└── tsconfig.json
```

## Prerequisites (for later)

- [Node.js](https://nodejs.org/) 20+
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) (`npm i -g wrangler` or use `npx wrangler`)
- Cloudflare account with Workers and D1 enabled
- GitHub repo connected for CI/CD
- Telegram bot token from [@BotFather](https://t.me/BotFather) (not set up yet)

## Local development (when code exists)

1. `npm install` (devDependencies will be added with the first implementation PR).
2. Copy `.dev.vars.example` → `.dev.vars` and set `TELEGRAM_BOT_TOKEN`.
3. Create D1 database and uncomment `[[d1_databases]]` in `wrangler.toml`.
4. `npm run db:migrate:local` then `npm run dev`.
5. Point Telegram webhook at your tunnel URL or deployed Worker `/webhook` path.

## Deployment (outline)

1. Configure GitHub secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
2. Uncomment the deploy job in `.github/workflows/ci.yml` (or add a dedicated `deploy.yml`).
3. `wrangler secret put TELEGRAM_BOT_TOKEN` on the production Worker.
4. Register webhook URL with Telegram after deploy.

## Configuration & secrets

| Name | Where | Notes |
|------|--------|--------|
| `TELEGRAM_BOT_TOKEN` | Wrangler secret / `.dev.vars` | From BotFather |
| D1 `database_id` | `wrangler.toml` | From `wrangler d1 create on-habits` |
| `TELEGRAM_GROUP_CHAT_ID` | Wrangler var / secret | Only this group may use the app |
| `GROUP_TIMEZONE` | `wrangler.toml` `[vars]` | IANA zone for days/streaks (default `Asia/Tehran`) |

## Docs for collaborators

- **[AGENTS.md](./AGENTS.md)** — intended features, business logic, constraints, and decisions still to make. Start there before implementing.

## License

Private personal project; no public license unless you add one.