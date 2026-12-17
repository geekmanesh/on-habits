import {
  computeDayStreak,
  computeHabitStreak,
  isGoodDay,
  isHabitDueOnDay,
  type DayCompletion,
} from "../domain/streaks";
import type { MemberRow } from "./members";
import { listMembers } from "./members";
import { listAllActiveHabits, type HabitRow } from "./habits";
import { getCheckInsForMember } from "./check-ins";
import { groupDayKey, previousDayKey } from "../time/group-day";

export type HabitToday = {
  id: number;
  title: string;
  emoji: string | null;
  done: boolean;
  habitStreak: number;
};

export type MemberBoard = {
  memberId: number;
  displayName: string;
  today: { done: number; total: number };
  dayStreak: number;
  habits: HabitToday[];
};

type CheckInRow = { habit_id: number; day_key: string; done: number };

function dayCompletion(
  habits: HabitRow[],
  checkIns: CheckInRow[],
  dayKey: string,
  timeZone: string,
): DayCompletion {
  let due = 0;
  let done = 0;
  for (const h of habits) {
    if (!isHabitDueOnDay(h.created_at, h.archived_at, dayKey, timeZone)) continue;
    due += 1;
    const row = checkIns.find((c) => c.habit_id === h.id && c.day_key === dayKey);
    if (row?.done === 1) done += 1;
  }
  return { dayKey, due, done };
}

function buildDayCompletions(
  habits: HabitRow[],
  checkIns: CheckInRow[],
  timeZone: string,
): Map<string, DayCompletion> {
  const habitIds = new Set(habits.map((h) => h.id));
  const dayKeys = new Set<string>();
  for (const ci of checkIns) {
    if (habitIds.has(ci.habit_id)) dayKeys.add(ci.day_key);
  }
  const byDay = new Map<string, DayCompletion>();
  for (const dayKey of dayKeys) {
    byDay.set(dayKey, dayCompletion(habits, checkIns, dayKey, timeZone));
  }
  return byDay;
}

function habitDoneMap(
  habitId: number,
  checkIns: { habit_id: number; day_key: string; done: number }[],
): Map<string, boolean> {
  const map = new Map<string, boolean>();
  for (const ci of checkIns) {
    if (ci.habit_id === habitId) map.set(ci.day_key, ci.done === 1);
  }
  return map;
}

export async function buildGroupBoard(
  db: D1Database,
  timeZone: string,
  now: Date = new Date(),
): Promise<MemberBoard[]> {
  const todayKey = groupDayKey(now, timeZone);
  const members = await listMembers(db);
  const allHabits = await listAllActiveHabits(db);
  const habitsByMember = new Map<number, HabitRow[]>();
  for (const h of allHabits) {
    const list = habitsByMember.get(h.member_id) ?? [];
    list.push(h);
    habitsByMember.set(h.member_id, list);
  }

  const boards: MemberBoard[] = [];

  for (const member of members) {
    const habits = habitsByMember.get(member.id) ?? [];
    const checkIns = await getCheckInsForMember(db, member.id);
    const dayCompletions = buildDayCompletions(habits, checkIns, timeZone);

    const todayCompletion = dayCompletion(habits, checkIns, todayKey, timeZone);
    const dayStreakEnd = isGoodDay(todayCompletion)
      ? todayKey
      : previousDayKey(todayKey);

    const habitToday: HabitToday[] = habits.map((h) => {
      const row = checkIns.find((c) => c.habit_id === h.id && c.day_key === todayKey);
      const done = row?.done === 1;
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

    boards.push({
      memberId: member.id,
      displayName: member.display_name,
      today: { done: todayCompletion.done, total: todayCompletion.due },
      dayStreak: computeDayStreak(dayCompletions, dayStreakEnd),
      habits: habitToday,
    });
  }

  boards.sort(
    (a, b) =>
      b.dayStreak - a.dayStreak || a.displayName.localeCompare(b.displayName),
  );

  return boards;
}
