import { dayKeyFromStoredDatetime, previousDayKey } from "../calendar/day-key";
import { isGoodDay, type DayCompletion } from "../value-objects/day-completion";

export { isGoodDay, type DayCompletion };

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