import type { CheckIn } from "../entities/check-in";
import type { Habit } from "../entities/habit";
import { nextDayKey } from "../calendar/day-key";
import { isGoodDay } from "../value-objects/day-completion";
import { completionForDay, earliestDueDay, isHabitDueOnDay } from "./streaks";

export type CalendarHabitView = {
  id: number;
  title: string;
  emoji: string | null;
  done: boolean;
};

export type CalendarDayView = {
  dayKey: string;
  due: number;
  done: number;
  goodDay: boolean;
  habits: CalendarHabitView[];
};

export type MemberCalendarView = {
  todayKey: string;
  days: CalendarDayView[];
};

/**
 * Read-only history for the calendar UI.
 *
 * Each day lists habits that were due that day and whether they were done.
 * Scoring reuses the same due window and good-day rule as streaks; this
 * function does not change check-ins or streak math.
 */
export function buildMemberCalendar(
  habits: Habit[],
  checkIns: CheckIn[],
  todayKey: string,
  timeZone: string,
): MemberCalendarView {
  const earliest = earliestDueDay(habits, timeZone);
  if (!earliest) return { todayKey, days: [] };

  const days: CalendarDayView[] = [];
  let key = earliest;
  for (let guard = 0; guard < 4000; guard++) {
    if (key > todayKey) break;
    days.push(calendarDay(habits, checkIns, key, timeZone));
    key = nextDayKey(key);
  }
  return { todayKey, days };
}

function calendarDay(
  habits: Habit[],
  checkIns: CheckIn[],
  dayKey: string,
  timeZone: string,
): CalendarDayView {
  const completion = completionForDay(habits, checkIns, dayKey, timeZone);
  const dueHabits: CalendarHabitView[] = [];
  for (const habit of habits) {
    if (!isHabitDueOnDay(habit.createdAt, habit.archivedAt, dayKey, timeZone)) continue;
    const row = checkIns.find((c) => c.habitId === habit.id && c.dayKey === dayKey);
    dueHabits.push({
      id: habit.id,
      title: habit.title,
      emoji: habit.emoji,
      done: row?.done ?? false,
    });
  }
  return {
    dayKey,
    due: completion.due,
    done: completion.done,
    goodDay: isGoodDay(completion),
    habits: dueHabits,
  };
}
