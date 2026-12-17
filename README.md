<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png">
  <img alt="On Habits" src="docs/logo-light.png" height="48">
</picture>

# on-habits

Open-source Telegram **Mini App** for a **single group** to track habits and see each other’s **day streaks** and **habit streaks**. Your deployment is private to one Telegram group; the codebase is fork-friendly (configurable group chat and timezone).

**This instance:** ~3 people, one group, timezone default `Asia/Tehran` (override via `GROUP_TIMEZONE`).

**Status:** Worker API, D1 schema, and Mini App shell are in place. Follow **[docs/SETUP.md](./docs/SETUP.md)** to create D1, the Telegram bot, and deploy.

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
├── app/                 # Mini App source (Vite → public/)
├── locales/             # English strings (shared with Worker)
├── public/              # Built Mini App (generated)
├── src/                 # Worker (layered: domain, application, infrastructure, interfaces)
├── AGENTS.md            # Product rules, domain model, open questions (for humans + agents)
├── wrangler.jsonc       # Worker + D1 + assets (CF-recommended config)
├── docs/SETUP.md        # Step-by-step Cloudflare + Telegram setup
├── package.json
└── tsconfig.json
```

## Prerequisites (for later)

- [Node.js](https://nodejs.org/) 20+
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) (`npm i -g wrangler` or use `npx wrangler`)
- Cloudflare account with Workers and D1 enabled
- GitHub repo connected for CI/CD
- Telegram bot token from [@BotFather](https://t.me/BotFather) (not set up yet)

## Local development

See **[docs/DEV.md](./docs/DEV.md)** for fast UI iteration (`npm run dev` + Vite HMR, no deploy each time).

See **[docs/SETUP.md](./docs/SETUP.md)** for production Telegram + Cloudflare setup. Short version:

1. `npm install` and `npx wrangler login`
2. `cp .dev.vars.example .dev.vars` — bot token and group chat id
3. `npm run db:migrate:local` then `npm run dev`
4. After deploy — Mini App URL and webhook in BotFather (details in SETUP.md)

## Releases

The default branch is `main`. To publish a version:

1. Add a `## [vX.Y.Z]` section to [CHANGELOG.md](./CHANGELOG.md) and set the same version in `package.json`.
2. Commit that on `main`.
3. Push an annotated tag: `git tag -a vX.Y.Z -m "vX.Y.Z"` then `git push origin vX.Y.Z`.

GitHub Actions typechecks, tests, builds the Mini App, and publishes a GitHub Release whose notes are that changelog section.

## Deployment (outline)

1. Configure GitHub secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
2. Uncomment the deploy job in `.github/workflows/ci.yml` (or add a dedicated `deploy.yml`).
3. `wrangler secret put TELEGRAM_BOT_TOKEN` on the production Worker.
4. Register webhook URL with Telegram after deploy.

## Configuration & secrets

| Name | Where | Notes |
|------|--------|--------|
| `TELEGRAM_BOT_TOKEN` | Wrangler secret / `.dev.vars` | From BotFather |
| D1 `database_id` | `wrangler.jsonc` | Auto-written on first deploy, or from `wrangler d1 create` |
| `TELEGRAM_GROUP_CHAT_ID` | Wrangler secret / `.dev.vars` | Only this group may use the app |
| `GROUP_TIMEZONE` | `wrangler.jsonc` `vars` | IANA zone (default `Asia/Tehran`) |
## Copy

Edit `locales/en.json`. Rebuild with `npm run build:app` before deploy.

## Docs for collaborators

- **[AGENTS.md](./AGENTS.md)** — intended features, business logic, constraints, and decisions still to make. Start there before implementing.

## License

Private personal project; no public license unless you add one.