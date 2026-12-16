import type { Env } from "../env";
import { t } from "../i18n";
import { buildGroupBoard, type HabitToday } from "../db/board";
import { groupDayKey, groupLocalHm, groupLocalHourMinute } from "../time/group-day";
import { sendMessage } from "../telegram/bot-api";

/** Posts at 00:00, 06:00, 12:00, 18:00 in GROUP_TIMEZONE (midnight-aligned). */
const SUMMARY_LOCAL_HOURS = [0, 6, 12, 18] as const;

export function shouldRunSummary(now: Date, env: Env): boolean {
  const { hour, minute } = groupLocalHourMinute(now, env.GROUP_TIMEZONE);
  return minute === 0 && (SUMMARY_LOCAL_HOURS as readonly number[]).includes(hour);
}

function formatHabitLine(h: HabitToday): string {
  const mark = h.done ? "✅" : "❌";
  const label = h.emoji ? `${h.emoji} ${h.title}` : h.title;
  return `  ${mark} ${label}`;
}

export async function postDailySummary(env: Env, now: Date = new Date()): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_GROUP_CHAT_ID) {
    console.warn("summary_skipped_missing_telegram_config");
    return;
  }

  const date = groupDayKey(now, env.GROUP_TIMEZONE);
  const time = groupLocalHm(now, env.GROUP_TIMEZONE);
  const board = await buildGroupBoard(env.DB, env.GROUP_TIMEZONE, now);

  const blocks: string[] = [t("bot.summaryTitle", { date, time }), ""];

  for (const member of board) {
    blocks.push(member.displayName);
    if (member.habits.length === 0) {
      blocks.push(`  ${t("bot.summaryNoHabits")}`);
    } else {
      for (const h of member.habits) {
        blocks.push(formatHabitLine(h));
      }
    }
    blocks.push("");
  }

  blocks.push(t("bot.summaryFooter"));

  await sendMessage(env.TELEGRAM_BOT_TOKEN, env.TELEGRAM_GROUP_CHAT_ID, blocks.join("\n"));
}

export async function handleScheduled(env: Env, now: Date = new Date()): Promise<void> {
  if (shouldRunSummary(now, env)) {
    await postDailySummary(env, now);
  }
}