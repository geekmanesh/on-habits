import type { CheckIn } from "../entities/check-in";
import type { Habit } from "../entities/habit";
import { dayKeyFromStoredDatetime, previousDayKey } from "../calendar/day-key";
import { isGoodDay, type DayCompletion } from "../value-objects/day-completion";

export { isGoodDay, type DayCompletion };

/**
 * A habit is due on `dayKey` from its creation calendar day (group timezone)
 * through the day before `archived_at`. The archive day itself is not due.
 */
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

/** Earliest calendar day any of these habits (including archived) was due. */
export function earliestDueDay(habits: Habit[], timeZone: string): string | null {
  let earliest: string | null = null;
  for (const habit of habits) {
    const first = dayKeyFromStoredDatetime(habit.createdAt, timeZone);
    if (!earliest || first < earliest) earliest = first;
  }
  return earliest;
}

/** Due and done counts for one calendar day. Missing check-in rows count as not done. */
export function completionForDay(
  habits: Habit[],
  checkIns: CheckIn[],
  dayKey: string,
  timeZone: string,
): DayCompletion {
  let due = 0;
  let done = 0;
  for (const habit of habits) {
    if (!isHabitDueOnDay(habit.createdAt, habit.archivedAt, dayKey, timeZone)) continue;
    due += 1;
    const row = checkIns.find((c) => c.habitId === habit.id && c.dayKey === dayKey);
    if (row?.done) done += 1;
  }
  return { dayKey, due, done };
}

/**
 * Consecutive good days ending at `fromDayKey`, walking every calendar day
 * back to the first day a habit was due.
 *
 * A day breaks the streak when it has habits due and they are not all done
 * (no row and `done = 0` are the same miss). Days before the first habit
 * are not visited, so they cannot wipe a streak. Archived habits still count
 * on days they were due, so archiving does not erase a finished run or a miss.
 */
export function computeDayStreak(
  habits: Habit[],
  checkIns: CheckIn[],
  fromDayKey: string,
  timeZone: string,
): number {
  const earliest = earliestDueDay(habits, timeZone);
  if (!earliest) return 0;

  let streak = 0;
  let key = fromDayKey;
  for (let guard = 0; guard < 4000; guard++) {
    if (key < earliest) break;
    const completion = completionForDay(habits, checkIns, key, timeZone);
    if (!isGoodDay(completion)) break;
    streak += 1;
    key = previousDayKey(key);
  }
  return streak;
}

/**
 * Consecutive due days this habit is done, ending at `fromDayKey`.
 * One miss (missing row or `done = 0`) resets. Days before creation are
 * ignored. Days on or after archive are skipped so a later anchor can still
 * see the run that ended the day before archive.
 */
export function computeHabitStreak(
  habit: Habit,
  checkIns: CheckIn[],
  fromDayKey: string,
  timeZone: string,
): number {
  const doneDays = new Set(
    checkIns.filter((c) => c.habitId === habit.id && c.done).map((c) => c.dayKey),
  );
  const firstDay = dayKeyFromStoredDatetime(habit.createdAt, timeZone);

  let streak = 0;
  let key = fromDayKey;
  for (let guard = 0; guard < 4000; guard++) {
    if (key < firstDay) break;
    if (!isHabitDueOnDay(habit.createdAt, habit.archivedAt, key, timeZone)) {
      key = previousDayKey(key);
      continue;
    }
    if (!doneDays.has(key)) break;
    streak += 1;
    key = previousDayKey(key);
  }
  return streak;
}
