import type { CheckIn } from "../entities/check-in";
import type { Habit } from "../entities/habit";
import type { Member } from "../entities/member";
import { previousDayKey } from "../calendar/day-key";
import { isGoodDay, type DayCompletion } from "../value-objects/day-completion";
import {
  computeDayStreak,
  computeHabitStreak,
  isHabitDueOnDay,
} from "./streaks";

export type HabitTodayView = {
  id: number;
  title: string;
  emoji: string | null;
  done: boolean;
  habitStreak: number;
};

export type MemberBoardView = {
  memberId: number;
  displayName: string;
  today: { done: number; total: number };
  dayStreak: number;
  habits: HabitTodayView[];
};

function dayCompletion(
  habits: Habit[],
  checkIns: CheckIn[],
  dayKey: string,
  timeZone: string,
): DayCompletion {
  let due = 0;
  let done = 0;
  for (const h of habits) {
    if (!isHabitDueOnDay(h.createdAt, h.archivedAt, dayKey, timeZone)) continue;
    due += 1;
    const row = checkIns.find((c) => c.habitId === h.id && c.dayKey === dayKey);
    if (row?.done) done += 1;
  }
  return { dayKey, due, done };
}

function buildDayCompletions(
  habits: Habit[],
  checkIns: CheckIn[],
  timeZone: string,
): Map<string, DayCompletion> {
  const habitIds = new Set(habits.map((h) => h.id));
  const dayKeys = new Set<string>();
  for (const ci of checkIns) {
    if (habitIds.has(ci.habitId)) dayKeys.add(ci.dayKey);
  }
  const byDay = new Map<string, DayCompletion>();
  for (const dayKey of dayKeys) {
    byDay.set(dayKey, dayCompletion(habits, checkIns, dayKey, timeZone));
  }
  return byDay;
}

function habitDoneMap(habitId: number, checkIns: CheckIn[]): Map<string, boolean> {
  const map = new Map<string, boolean>();
  for (const ci of checkIns) {
    if (ci.habitId === habitId) map.set(ci.dayKey, ci.done);
  }
  return map;
}

/** Pure domain snapshot for one member at a given calendar day. */
export function buildMemberBoardView(
  member: Member,
  habits: Habit[],
  checkIns: CheckIn[],
  todayKey: string,
  timeZone: string,
): MemberBoardView {
  const dayCompletions = buildDayCompletions(habits, checkIns, timeZone);
  const todayCompletion = dayCompletion(habits, checkIns, todayKey, timeZone);
  const dayStreakEnd = isGoodDay(todayCompletion) ? todayKey : previousDayKey(todayKey);

  const habitToday: HabitTodayView[] = habits.map((h) => {
    const row = checkIns.find((c) => c.habitId === h.id && c.dayKey === todayKey);
    const done = row?.done ?? false;
    const habitStreakEnd = done ? todayKey : previousDayKey(todayKey);
    const streak = computeHabitStreak(habitDoneMap(h.id, checkIns), habitStreakEnd);
    return {
      id: h.id,
      title: h.title,
      emoji: h.emoji,
      done,
      habitStreak: streak,
    };
  });

  return {
    memberId: member.id,
    displayName: member.displayName,
    today: { done: todayCompletion.done, total: todayCompletion.due },
    dayStreak: computeDayStreak(dayCompletions, dayStreakEnd),
    habits: habitToday,
  };
}

export function sortMemberBoards(boards: MemberBoardView[]): MemberBoardView[] {
  return [...boards].sort(
    (a, b) => b.dayStreak - a.dayStreak || a.displayName.localeCompare(b.displayName),
  );
}