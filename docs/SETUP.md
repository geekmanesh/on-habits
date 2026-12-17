# Setup: Cloudflare Worker + D1 + Telegram Mini App

> **Contributor hub:** [CONTRIBUTING.md](./CONTRIBUTING.md) — overview and links back here for full Telegram/Cloudflare steps.

Follow this once per deployment. Config lives in **`wrangler.jsonc`** (Cloudflare’s recommended format for new projects; supports automatic D1 provisioning and config write-back).

## 1. Cloudflare account & Wrangler

```bash
npm install
npx wrangler login
npx wrangler whoami
```

Confirm the account ID shown matches what you’ll use in CI (`CLOUDFLARE_ACCOUNT_ID`).

## 2. D1 database

You can **either** let Wrangler create D1 on first deploy **or** create it manually.

### Option A — Automatic provisioning (recommended)

`wrangler.jsonc` already declares a D1 binding **without** `database_id`. On first deploy:

```bash
npm run build:app
npx wrangler deploy
```

Wrangler creates the `on-habits` database and should write `database_id` into `wrangler.jsonc`. Commit that id so CI and teammates use the same database.

Local dev still uses a local D1:

```bash
npm run db:migrate:local
npm run dev
```

### Option B — Manual create

```bash
npx wrangler d1 create on-habits
```

Copy `database_id` from the command output into `wrangler.jsonc` under `d1_databases[0].database_id`, then:

```bash
npm run db:migrate:local   # local SQLite
npm run db:migrate:remote  # production D1
```

## 3. Secrets and local dev

Production secrets (never commit):

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_GROUP_CHAT_ID
```

Local development — copy the example file and fill values:

```bash
cp .dev.vars.example .dev.vars
```

`wrangler.jsonc` lists both keys under `secrets.required`, so Wrangler validates them on `dev` / `deploy`.

Non-secret settings stay in `wrangler.jsonc` → `vars` (`GROUP_TIMEZONE`).

## 4. Telegram bot (BotFather)

1. Open [@BotFather](https://t.me/BotFather).
2. Send `/newbot`, pick a **name** (display) and **username** (must end in `bot`).
3. Save the **HTTP API token** → `TELEGRAM_BOT_TOKEN`.

You do **not** create a separate “Telegram app” product for a Mini App. The **bot** hosts the Mini App via a menu button (or link) pointing at your Worker URL.

### 4.1 Deploy the Worker first (for a real HTTPS URL)

```bash
npm run deploy
```

Note the URL, e.g. `https://on-habits.<your-subdomain>.workers.dev`.

### 4.2 Mini App URL (`WEBAPP_URL`)

In `wrangler.jsonc` → `vars`, set **`WEBAPP_URL`** to the same HTTPS origin as `/health` (no trailing slash), e.g. `https://on-habits.geekmanesh.workers.dev`. Redeploy after changing.

### 4.3 Opening the app **in your group** (important)

Telegram’s **menu button** (BotFather → Menu Button) appears only in a **private chat with the bot**, not inside a group. That is normal API behavior.

In the **group**, use one of these:

1. Send **`/habits`** or **`/start`** — the bot replies with an **inline “Open habits”** button (after you deploy the webhook handler).
2. Share a **direct Mini App link** in the group: `https://t.me/<YourBotUsername>?startapp` (opens the app in the group context).
3. **Optional:** BotFather menu button still helps when someone opens the bot in DM (`/start` there).

Optional: **Bot Settings** → **Domain** — whitelist your Worker hostname if BotFather asks.

### 4.4 Add the bot to your group

1. Create or open your **single** group chat (supergroup recommended).
2. Add the bot as a member (admin not required for basic use; admin helps if you post daily summaries).
3. Send a message in the group so the chat is active.

### 4.5 Get `TELEGRAM_GROUP_CHAT_ID`

Supergroup ids usually look like `-1001234567890`.

**Easy way:** forward any message from the group to [@userinfobot](https://t.me/userinfobot) or [@getidsbot](https://t.me/getidsbot) and read the chat id.

**API way** (after webhook is set — step 5): temporarily remove webhook, call `getUpdates`, message the group, read `message.chat.id`, then set webhook again.

Put that value in `.dev.vars` and:

```bash
npx wrangler secret put TELEGRAM_GROUP_CHAT_ID
```

## 5. Telegram webhook

Point Telegram at the Worker (replace token and host):

```bash
curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
  -d "url=https://on-habits.<your-subdomain>.workers.dev/webhook/telegram"
```

Check:

```bash
curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/getWebhookInfo"
```

## 6. Verify end-to-end

| Check | How |
|--------|-----|
| Worker | `curl https://on-habits.<subdomain>.workers.dev/health` → `ok` |
| D1 migrations (prod) | `npm run db:migrate:remote` |
| Mini App | Group → bot menu button → app loads |
| API auth | Toggle a habit (uses `initData` from Telegram) |
| Summary | Posts at 23:58, 06:00, 12:00, 18:00 in `GROUP_TIMEZONE`, or trigger cron manually in dashboard |

## 7. GitHub CI/CD

**CI** (`.github/workflows/ci.yml`) runs on every push/PR to `main`: typecheck, test, build — no deploy.

**Production deploy** (`.github/workflows/release.yml`) runs only when you push a version tag (`v*`). Add repository secrets:

- `CLOUDFLARE_API_TOKEN` — [API token](https://dash.cloudflare.com/profile/api-tokens) with Workers + D1 edit.
- `CLOUDFLARE_ACCOUNT_ID`

The release workflow applies remote D1 migrations, then `npm run deploy`, then publishes the GitHub Release. Set Worker secrets (`TELEGRAM_*`) with `wrangler secret put` before the first tagged deploy.

Commit `database_id` in `wrangler.jsonc` ([automatic provisioning](https://developers.cloudflare.com/changelog/post/2025-10-24-automatic-resource-provisioning/) from CI does not write the id back to the repo).

## Troubleshooting

- **401 on API in browser** — Mini App must be opened from Telegram (valid `initData`), not a normal browser tab.
- **Empty group board** — each person must open the app once (`POST /api/session` creates their member row).
- **Summary not posted** — bot needs `TELEGRAM_GROUP_CHAT_ID`, token set, bot in group; cron runs every minute and fires when local time is 23:58, 06:00, 12:00, or 18:00 in `GROUP_TIMEZONE`.
- **Wrangler complains about secrets** — fill `.dev.vars` for local; use `wrangler secret put` for production.