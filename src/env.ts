export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_GROUP_CHAT_ID: string;
  GROUP_TIMEZONE: string;
  /** Public HTTPS origin of this Worker, no trailing path (for Telegram Web App buttons). */
  WEBAPP_URL: string;
  /** t.me bot deep link to open the Mini App in Telegram (e.g. https://t.me/onhabits_bot?startapp). */
  TELEGRAM_STARTAPP_URL: string;
  /** Set to "true" in .dev.vars only — skips Telegram initData on local dev requests */
  DEV_BYPASS_AUTH?: string;
}