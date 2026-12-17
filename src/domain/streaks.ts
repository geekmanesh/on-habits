import { dayKeyFromStoredDatetime, previousDayKey } from "../time/group-day";

export type DayCompletion = {
  dayKey: string;
  /** Habits due that day */
  due: number;
  /** Habits marked done that day */
  done: number;
};

/** A good day: all due habits done (e.g. 3/3). Zero due habits → not a streak day. */
export function isGoodDay(c: DayCompletion): boolean {
  return c.due > 0 && c.done === c.due;
}

/** Habit counts toward a calendar day only after creation and before archive (group timezone). */
export function isHabitDueOnDay(
  createdAt: string,
  archivedAt: string | null,
  dayKey: string,
  timeZone: string,
): boolean {
  const firstDay = dayKeyFromStoredDatetime(createdAt, timeZone);
  if (dayKey < firstDay) return false;
  if (archivedAt) {
    const archiveDay = dayKeyFromStoredDatetime(archivedAt, timeZone);
    if (dayKey >= archiveDay) return false;
  }
  return true;
}

export function computeDayStreak(
  completionsByDay: Map<string, DayCompletion>,
  fromDayKey: string,
): number {
  let streak = 0;
  let key = fromDayKey;
  for (let guard = 0; guard < 4000; guard++) {
    const c = completionsByDay.get(key);
    if (!c || !isGoodDay(c)) break;
    streak += 1;
    key = previousDayKey(key);
  }
  return streak;
}

/** Per-habit streak ending at fromDayKey; miss once resets (done=0 or missing row). */
export function computeHabitStreak(
  doneByDay: Map<string, boolean>,
  fromDayKey: string,
): number {
  let streak = 0;
  let key = fromDayKey;
  for (let guard = 0; guard < 4000; guard++) {
    if (!doneByDay.get(key)) break;
    streak += 1;
    key = previousDayKey(key);
  }
  return streak;
}