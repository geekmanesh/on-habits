# Contributing to On Habits

Thank you for improving On Habits. This guide covers local development, production setup, build and deploy commands, CI/CD, and releases. The README stays a short introduction; everything operational lives here.

For product scope, streak rules, and architecture constraints, read **[AGENTS.md](../AGENTS.md)** before changing behaviour.

## Prerequisites

- [Node.js](https://nodejs.org/) **20+**
- [Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/) (`npx wrangler` from this repo is enough)
- Cloudflare account with **Workers** and **D1**
- Telegram **bot token** ([@BotFather](https://t.me/BotFather))
- (Optional) GitHub repo with Actions secrets for automated deploy

## Repository layout

```text
on-habits/
├── .github/workflows/   # CI on main; release on v* tags
├── app/                   # Mini App source (Vite)
├── docs/                  # CONTRIBUTING.md, DEV.md, SETUP.md
├── locales/en.json        # English copy (Worker + Mini App)
├── migrations/            # D1 SQL migrations
├── public/                # Built Mini App (generated — do not edit by hand)
├── scripts/               # e.g. release-notes.mjs for changelog → GitHub Release
├── src/                   # Worker (domain, application, infrastructure, interfaces)
├── wrangler.jsonc         # Worker, D1, assets, vars, cron
├── AGENTS.md              # Product rules
└── CHANGELOG.md           # Release notes source
```

Worker config is **`wrangler.jsonc`** only (not TOML).

## Configuration and secrets

| Name | Where | Purpose |
|------|--------|---------|
| `TELEGRAM_BOT_TOKEN` | Wrangler secret / `.dev.vars` | BotFather HTTP API token |
| `TELEGRAM_GROUP_CHAT_ID` | Wrangler secret / `.dev.vars` | Only this group may use the app |
| D1 `database_id` | `wrangler.jsonc` | Same DB for prod and CI; commit after first deploy |
| `GROUP_TIMEZONE` | `wrangler.jsonc` → `vars` | IANA zone for `day_key`, streaks, summaries (default `Asia/Tehran`) |
| `WEBAPP_URL` | `wrangler.jsonc` → `vars` | HTTPS origin of the Worker (no trailing slash) |
| `TELEGRAM_STARTAPP_URL` | `wrangler.jsonc` → `vars` | e.g. `https://t.me/<bot>?startapp` for summary link |

Local development:

```bash
cp .dev.vars.example .dev.vars
# fill TELEGRAM_BOT_TOKEN, TELEGRAM_GROUP_CHAT_ID
```

`wrangler.jsonc` lists required secrets so `wrangler dev` and `wrangler deploy` validate them. **Never** commit `.dev.vars` or tokens.

For UI-only work without a real bot, you can use mock mode (below) or optional:

```env
DEV_BYPASS_AUTH=true
TELEGRAM_BOT_TOKEN=local-dev-only
TELEGRAM_GROUP_CHAT_ID=0
```

**Never set `DEV_BYPASS_AUTH` in production.**

---

## Local development

### UI only (fastest)

**Inter** is bundled under `app/fonts/` (no CDN). Layout and UX iteration without Worker or secrets:

```bash
npm run dev:ui
```

Open **http://localhost:5173**. Mock data loads automatically when Telegram `initData` is absent. Edit `app/` and `app/styles.css` — Vite hot-reloads.

Do **not** use http://127.0.0.1:8787 for UI work; that serves a production build without mock mode or HMR.

### Full stack (API + local D1)

```bash
npm run db:migrate:local
npm run dev
```

- Mini App with HMR and live API: **http://localhost:5173?live=1** (Vite proxies `/api` to the Worker)
- Worker alone: http://127.0.0.1:8787

### Telegram / `initData` testing

Telegram requires **HTTPS**. Use a deployed Worker (`npm run deploy`) or a tunnel to your local Worker for real Mini App auth.

More detail: **[DEV.md](./DEV.md)**.

---

## Setup and production deploy

End-to-end Cloudflare + Telegram steps (troubleshooting, menu button vs group entry, webhook checks): **[SETUP.md](./SETUP.md)**.

Short production path (same as README):

1. `npm install` and `npx wrangler login`
2. `wrangler secret put` for bot token and group chat id
3. `npm run deploy` then `npm run db:migrate:remote`
4. Set `WEBAPP_URL` (and optional `TELEGRAM_STARTAPP_URL`) in `wrangler.jsonc` → redeploy
5. `setWebhook` to `https://<host>/webhook/telegram`
6. Verify: `curl https://<host>/health` → `ok`; open app from group via `/habits`

### D1

- **Automatic:** `wrangler.jsonc` can omit `database_id`; first `wrangler deploy` may create D1 and write the id back — commit it.
- **Manual:** `npx wrangler d1 create on-habits`, paste `database_id`, run `db:migrate:local` / `db:migrate:remote`.

### Telegram UX notes

- BotFather **menu button** works in **private** chat with the bot, not inside the group.
- In the **group**, use `/habits`, `/start`, or `t.me/<bot>?startapp`.

---

## Build, test, and scripts

| Command | Description |
|---------|-------------|
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm test` | Vitest — domain calendar, streaks, board, release-notes |
| `npm run build:app` | Vite build → `public/`; copies `locales/` |
| `npm run deploy` | `build:app` + `wrangler deploy` |
| `npm run dev` | Worker + Vite concurrently |
| `npm run dev:ui` | Vite only (mock UI) |
| `npm run db:migrate:local` | Apply migrations to local D1 |
| `npm run db:migrate:remote` | Apply migrations to production D1 |

Streak and calendar tests use fixed “today” in `test/domain/support.ts`; no Worker or Telegram required.

### Copy / i18n

1. Edit **`locales/en.json`** (`app.*` for Mini App, `bot.*` for Telegram).
2. Use dotted keys and `{placeholders}` for interpolation.
3. Run **`npm run build:app`** so `public/locales` stays in sync before deploy.

---

## CI/CD

### Continuous integration (`.github/workflows/ci.yml`)

On every **push** and **pull request** to `main`:

- `npm ci`
- `npm run typecheck`
- `npm run build:app`

### Deploy from GitHub (optional)

When ready, add repository secrets:

- `CLOUDFLARE_API_TOKEN` — [API token](https://dash.cloudflare.com/profile/api-tokens) with Workers + D1 edit
- `CLOUDFLARE_ACCOUNT_ID`

Uncomment the **`deploy`** job in `.github/workflows/ci.yml`. It runs on push to `main`, applies **`npm run db:migrate:remote`**, then **`npx wrangler deploy`**.

Prefer committing **`database_id`** in `wrangler.jsonc` after the first successful deploy so CI targets a stable database ([Cloudflare automatic provisioning](https://developers.cloudflare.com/changelog/post/2025-10-24-automatic-resource-provisioning/) may not write the id back to the repo).

Production secrets (`TELEGRAM_*`) remain on the Worker via `wrangler secret put`, not GitHub, unless you add them as GitHub secrets yourself.

---

## Releases

Default branch: **`main`**.

1. Add a **`## [vX.Y.Z]`** section to **[CHANGELOG.md](../CHANGELOG.md)** and bump **`package.json`** `version` to match.
2. Commit on `main`.
3. Create and push an **annotated** tag:
   ```bash
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

**`.github/workflows/release.yml`** runs on tags `v*`: typecheck, test, build app, extract that changelog section with `node scripts/release-notes.mjs`, and publish a **GitHub Release** via `gh release create`.

---

## Commit conventions

Use short prefixes: `feat:`, `fix:`, `docs:`, `ci:`, `chore:`, `style:`, `refactor:`.

SQL migrations live only under **`migrations/`**. Do not hand-edit **`public/`**.

---

## Troubleshooting

| Symptom | What to check |
|---------|----------------|
| API 401 in browser | Open the Mini App from Telegram (`initData`), not a normal tab |
| Empty group board | Each member must open the app once (`POST /api/session`) |
| Summary not posted | Bot in group; secrets set; cron checks local 23:58 / 06:00 / 12:00 / 18:00 in `GROUP_TIMEZONE` |
| Wrangler secret errors | `.dev.vars` locally; `wrangler secret put` in production |

Full list: **[SETUP.md](./SETUP.md#troubleshooting)**.

---

## Questions

Open an issue or PR on GitHub. For behaviour changes, update **AGENTS.md** first when the product rule is new or ambiguous.