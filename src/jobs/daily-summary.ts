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

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatHabitLine(h: HabitToday): string {
  const mark = h.done ? "✅" : "❌";
  const title = escapeHtml(h.title);
  const label = h.emoji ? `${h.emoji} ${title}` : title;
  return `  ${mark} ${label}`;
}

function formatAppLink(env: Env): string {
  const url = env.TELEGRAM_STARTAPP_URL?.trim();
  if (!url) return "";
  const label = escapeHtml(t("bot.summaryAppLink"));
  return `🔗 <a href="${escapeHtml(url)}">${label}</a>`;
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
    blocks.push(escapeHtml(member.displayName));
    if (member.habits.length === 0) {
      blocks.push(`  ${t("bot.summaryNoHabits")}`);
    } else {
      for (const h of member.habits) {
        blocks.push(formatHabitLine(h));
      }
    }
    blocks.push("");
  }

  const appLink = formatAppLink(env);
  if (appLink) {
    blocks.push("");
    blocks.push(appLink);
  }

  await sendMessage(env.TELEGRAM_BOT_TOKEN, env.TELEGRAM_GROUP_CHAT_ID, blocks.join("\n"), {
    parseMode: "HTML",
  });
}

export async function handleScheduled(env: Env, now: Date = new Date()): Promise<void> {
  if (shouldRunSummary(now, env)) {
    await postDailySummary(env, now);
  }
}