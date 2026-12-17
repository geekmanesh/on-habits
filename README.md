<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png">
    <img alt="On Habits" src="docs/logo-light.png" height="48">
  </picture>
</p>

<h3 align="center">Daily habits &amp; streaks for one Telegram group — Mini App on a Cloudflare Worker + D1, free to run ($0).</h3>

On Habits is an open-source Telegram **Mini App** for a **single friend group**: each person adds daily habits, checks in (done / not done), and sees everyone’s habits plus **day streaks** and **per-habit streaks** on a shared board. The bot opens the app, handles webhooks, and posts a periodic habit summary in the group.

One deployment = one configured Telegram group (not multi-tenant). Fork the repo, set your group id and timezone, and run on Cloudflare’s free tier.

## Overview

| | |
|--|--|
| **Users** | Everyone in one Telegram group |
| **UI** | Dark-only Mini App (my habits + group board, swipe between tabs) |
| **Streaks** | “Good day” when all your habits are done; one miss resets a habit streak |
| **Summaries** | Group message at 23:58, 06:00, 12:00, and 18:00 in `GROUP_TIMEZONE` (default `Asia/Tehran`) |
| **Stack** | Cloudflare Worker + D1, Vite Mini App, Telegram Bot API webhook |

## Getting started (deploy)

You need Node 22.19+, a [Cloudflare](https://dash.cloudflare.com/) account, and a bot from [@BotFather](https://t.me/BotFather).

1. **Clone and install**
   ```bash
   git clone https://github.com/geekmanesh/on-habits.git
   cd on-habits
   npm install
   npx wrangler login
   ```

2. **Telegram bot** — `/newbot` in BotFather; save the **token**. Add the bot to your **group** and read the group **chat id** (e.g. forward a group message to [@userinfobot](https://t.me/userinfobot); supergroups usually look like `-100…`).

3. **Secrets** (production)
   ```bash
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   npx wrangler secret put TELEGRAM_GROUP_CHAT_ID
   ```

4. **Deploy** (builds the Mini App and publishes the Worker; first deploy can auto-create D1 — commit `database_id` in `wrangler.jsonc` if Wrangler writes it back)
   ```bash
   npm run deploy
   npm run db:migrate:remote
   ```

5. **Mini App URL** — In `wrangler.jsonc` → `vars`, set `WEBAPP_URL` to your Worker HTTPS origin (same host as `/health`, no trailing slash). Optionally set `TELEGRAM_STARTAPP_URL` to `https://t.me/<YourBotUsername>?startapp`. Redeploy: `npm run deploy`.

6. **Webhook**
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
     -d "url=https://<your-worker-host>/webhook/telegram"
   ```

7. **Try it** — In the group, send `/habits` or `/start` and tap **Open habits**. Each member must open the app once so their row appears on the board.

Local UI without Telegram: `npm run dev:ui` → http://localhost:5173 (mock data). For full setup, env vars, CI, and releases, see **[docs/CONTRIBUTING.md](./docs/CONTRIBUTING.md)**.

## Contributing

Developers and contributors: setup, local dev, build, deploy, CI/CD, releases, and tests are documented in **[docs/CONTRIBUTING.md](./docs/CONTRIBUTING.md)**. Product rules and domain behaviour live in **[AGENTS.md](./AGENTS.md)**.

## License

This project is released under the [MIT License](./LICENSE). Inter UI files in `app/fonts/inter/` are under the [SIL Open Font License](./app/fonts/inter/LICENSE).