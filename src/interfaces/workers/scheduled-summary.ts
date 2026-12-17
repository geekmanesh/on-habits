import { getGroupBoard } from "../../application/use-cases/get-group-board";
import { createApplicationContext } from "../../composition/create-application-context";
import type { Env } from "../../env";
import {
  groupDayKey,
  groupLocalHm,
  groupLocalHourMinute,
} from "../../domain/calendar/day-key";
import type { HabitTodayView } from "../../domain/services/group-board";
import { t } from "../../infrastructure/i18n";
import { sendMessage } from "../../infrastructure/telegram/bot-api";

/** Local wall-clock slots in GROUP_TIMEZONE. End-of-day is 23:58 so the day has not rolled yet (00:00 shows everyone not done). */
const SUMMARY_LOCAL_SLOTS: ReadonlyArray<{ hour: number; minute: number }> = [
  { hour: 23, minute: 58 },
  { hour: 6, minute: 0 },
  { hour: 12, minute: 0 },
  { hour: 18, minute: 0 },
];

export function shouldRunSummary(now: Date, env: Env): boolean {
  const { hour, minute } = groupLocalHourMinute(now, env.GROUP_TIMEZONE);
  return SUMMARY_LOCAL_SLOTS.some((s) => s.hour === hour && s.minute === minute);
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatHabitLine(h: HabitTodayView): string {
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

export async function postGroupSummary(env: Env, now: Date = new Date()): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_GROUP_CHAT_ID) {
    console.warn("summary_skipped_missing_telegram_config");
    return;
  }

  const ctx = createApplicationContext(env);
  const date = groupDayKey(now, env.GROUP_TIMEZONE);
  const time = groupLocalHm(now, env.GROUP_TIMEZONE);
  const { members: board } = await getGroupBoard(ctx, now);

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
    await postGroupSummary(env, now);
  }
}