import type { CheckIn } from "../entities/check-in";
import type { Habit } from "../entities/habit";
import type { Member } from "../entities/member";
import { previousDayKey } from "../calendar/day-key";
import { isGoodDay } from "../value-objects/day-completion";
import { completionForDay, computeDayStreak, computeHabitStreak } from "./streaks";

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

/**
 * Board snapshot for one member.
 *
 * `habits` should include archived rows. They stay in the day-streak history
 * for days they were due, and they are omitted from the visible list.
 * Today counts toward a streak only when it is already a good day. Otherwise
 * the streak ends yesterday, so an in-progress or undone today cannot wipe it.
 */
export function buildMemberBoardView(
  member: Member,
  habits: Habit[],
  checkIns: CheckIn[],
  todayKey: string,
  timeZone: string,
): MemberBoardView {
  const todayCompletion = completionForDay(habits, checkIns, todayKey, timeZone);
  const dayStreakEnd = isGoodDay(todayCompletion) ? todayKey : previousDayKey(todayKey);
  const active = habits.filter((h) => h.archivedAt == null);

  const habitToday: HabitTodayView[] = active.map((habit) => {
    const row = checkIns.find((c) => c.habitId === habit.id && c.dayKey === todayKey);
    const done = row?.done ?? false;
    const habitStreakEnd = done ? todayKey : previousDayKey(todayKey);
    return {
      id: habit.id,
      title: habit.title,
      emoji: habit.emoji,
      done,
      habitStreak: computeHabitStreak(habit, checkIns, habitStreakEnd, timeZone),
    };
  });

  return {
    memberId: member.id,
    displayName: member.displayName,
    today: { done: todayCompletion.done, total: todayCompletion.due },
    dayStreak: computeDayStreak(habits, checkIns, dayStreakEnd, timeZone),
    habits: habitToday,
  };
}

export function sortMemberBoards(boards: MemberBoardView[]): MemberBoardView[] {
  return [...boards].sort(
    (a, b) => b.dayStreak - a.dayStreak || a.displayName.localeCompare(b.displayName),
  );
}
