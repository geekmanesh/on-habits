import {
  computeDayStreak,
  computeHabitStreak,
  isGoodDay,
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

function buildDayCompletions(
  habitIds: number[],
  checkIns: { habit_id: number; day_key: string; done: number }[],
): Map<string, DayCompletion> {
  const byDay = new Map<string, DayCompletion>();
  const habitSet = new Set(habitIds);
  for (const ci of checkIns) {
    if (!habitSet.has(ci.habit_id)) continue;
    const entry = byDay.get(ci.day_key) ?? { dayKey: ci.day_key, due: habitIds.length, done: 0 };
    if (ci.done === 1) entry.done += 1;
    byDay.set(ci.day_key, entry);
  }
  for (const [day, entry] of byDay) {
    entry.due = habitIds.length;
    if (!entry.done) byDay.set(day, entry);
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
    const habitIds = habits.map((h) => h.id);
    const checkIns = await getCheckInsForMember(db, member.id);
    const dayCompletions = buildDayCompletions(habitIds, checkIns);

    let todayDone = 0;
    for (const h of habits) {
      const row = checkIns.find((c) => c.habit_id === h.id && c.day_key === todayKey);
      if (row?.done === 1) todayDone += 1;
    }

    const todayCompletion: DayCompletion = {
      dayKey: todayKey,
      due: habits.length,
      done: todayDone,
    };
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
      today: { done: todayDone, total: habits.length },
      dayStreak: computeDayStreak(dayCompletions, dayStreakEnd),
      habits: habitToday,
    });
  }

  return boards;
}

export type SummaryLine = { name: string; done: number; total: number; dayStreak: number };

export async function summaryLines(
  db: D1Database,
  timeZone: string,
  now: Date = new Date(),
): Promise<SummaryLine[]> {
  const board = await buildGroupBoard(db, timeZone, now);
  return board.map((b) => ({
    name: b.displayName,
    done: b.today.done,
    total: b.today.total,
    dayStreak: b.dayStreak,
  }));
}