export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_GROUP_CHAT_ID: string;
  GROUP_TIMEZONE: string;
  /** Local time HH:mm (24h) in GROUP_TIMEZONE for the group summary message */
  GROUP_SUMMARY_LOCAL_TIME: string;
  /** Public HTTPS origin of this Worker, no trailing path (for Telegram Web App buttons). */
  WEBAPP_URL: string;
  /** Set to "true" in .dev.vars only — skips Telegram initData on local dev requests */
  DEV_BYPASS_AUTH?: string;
}