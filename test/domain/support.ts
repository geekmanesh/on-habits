import { previousDayKey } from "../../src/domain/calendar/day-key";
import type { CheckIn } from "../../src/domain/entities/check-in";
import type { Habit } from "../../src/domain/entities/habit";
import type { Member } from "../../src/domain/entities/member";

/** Group zone used by production. Noon in Tehran is 08:30 UTC, so the calendar day is unambiguous. */
export const TZ = "Asia/Tehran";

export const TODAY = "2026-12-17";

/** UTC timestamp whose Tehran calendar day is `dayKey`. */
export function tehranDayStamp(dayKey: string): string {
  return `${dayKey}T08:30:00Z`;
}

export function habit(overrides: Partial<Habit> & Pick<Habit, "id" | "createdAt">): Habit {
  return {
    memberId: 1,
    title: `Habit ${overrides.id}`,
    emoji: null,
    scheduleJson: '{"type":"daily"}',
    archivedAt: null,
    ...overrides,
  };
}

export function member(id: number, displayName: string): Member {
  return { id, telegramUserId: String(id), displayName };
}

export function mark(habitId: number, dayKey: string, done = true): CheckIn {
  return { habitId, dayKey, done };
}

/** `count` calendar days ending at `endDay`, oldest first. */
export function daysEnding(endDay: string, count: number): string[] {
  const days: string[] = [];
  let key = endDay;
  for (let i = 0; i < count; i++) {
    days.push(key);
    key = previousDayKey(key);
  }
  return days.reverse();
}

export function doneOn(habitId: number, dayKeys: string[]): CheckIn[] {
  return dayKeys.map((dayKey) => mark(habitId, dayKey, true));
}
