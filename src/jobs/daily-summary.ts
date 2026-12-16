import type { Env } from "../env";
import { t } from "../i18n";
import { summaryLines } from "../db/board";
import { groupDayKey, groupLocalHm, parseHm } from "../time/group-day";
import { sendMessage } from "../telegram/bot-api";

export function shouldRunSummary(now: Date, env: Env): boolean {
  const target = parseHm(env.GROUP_SUMMARY_LOCAL_TIME);
  if (!target) return false;
  const local = groupLocalHm(now, env.GROUP_TIMEZONE);
  const [h, m] = local.split(":").map(Number);
  return h === target.hour && m === target.minute;
}

export async function postDailySummary(env: Env, now: Date = new Date()): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_GROUP_CHAT_ID) {
    console.warn("summary_skipped_missing_telegram_config");
    return;
  }

  const date = groupDayKey(now, env.GROUP_TIMEZONE);
  const lines = await summaryLines(env.DB, env.GROUP_TIMEZONE, now);

  const body = [
    t("bot.summaryTitle", { date }),
    "",
    ...lines.map((l) =>
      t("bot.summaryLine", {
        name: l.name,
        done: l.done,
        total: l.total,
        dayStreak: l.dayStreak,
      }),
    ),
    "",
    t("bot.summaryFooter"),
  ].join("\n");

  await sendMessage(env.TELEGRAM_BOT_TOKEN, env.TELEGRAM_GROUP_CHAT_ID, body);
}

export async function handleScheduled(env: Env, now: Date = new Date()): Promise<void> {
  if (shouldRunSummary(now, env)) {
    await postDailySummary(env, now);
  }
}