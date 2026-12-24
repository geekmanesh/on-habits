/** Saturday-start weeks, matching the group’s Asia/Tehran calendar. */
export const WEEK_START = 6; // Date#getUTCDay: 0 Sun … 6 Sat

export type CalendarViewMode = "week" | "month";

export type DayParts = { year: number; month: number; day: number };

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDayKey(value: string): boolean {
  return DAY_KEY.test(value);
}

export function parseDayKey(dayKey: string): DayParts {
  const match = DAY_KEY.exec(dayKey);
  if (!match) throw new Error(`invalid_day_key:${dayKey}`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

export function formatDayKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function utcDate(dayKey: string): Date {
  const { year, month, day } = parseDayKey(dayKey);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(dayKey: string, amount: number): string {
  const dt = utcDate(dayKey);
  dt.setUTCDate(dt.getUTCDate() + amount);
  return dt.toISOString().slice(0, 10);
}

/** 0 = Saturday … 6 = Friday. */
export function weekdayIndex(dayKey: string): number {
  const sundayBased = utcDate(dayKey).getUTCDay();
  return (sundayBased - WEEK_START + 7) % 7;
}

export function startOfWeek(dayKey: string): string {
  return addDays(dayKey, -weekdayIndex(dayKey));
}

export function weekDays(anchor: string): string[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function startOfMonth(dayKey: string): string {
  const { year, month } = parseDayKey(dayKey);
  return formatDayKey(year, month, 1);
}

export function addMonths(dayKey: string, amount: number): string {
  const { year, month, day } = parseDayKey(dayKey);
  const dt = new Date(Date.UTC(year, month - 1 + amount, 1));
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  return formatDayKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, Math.min(day, last));
}

/** Six Saturday-start weeks covering the month of `anchor`, including adjacent days. */
export function monthGrid(anchor: string): string[] {
  const first = startOfMonth(anchor);
  const gridStart = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
}

export function sameMonth(dayKey: string, anchor: string): boolean {
  const a = parseDayKey(dayKey);
  const b = parseDayKey(anchor);
  return a.year === b.year && a.month === b.month;
}

export function compareDayKeys(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function clampDayKey(dayKey: string, min: string | null, max: string): string {
  if (min && dayKey < min) return min;
  if (dayKey > max) return max;
  return dayKey;
}

export function weekdayLabels(): string[] {
  return ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
}

export function monthTitle(dayKey: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate(startOfMonth(dayKey)));
}

export function weekTitle(anchor: string): string {
  const days = weekDays(anchor);
  const start = utcDate(days[0]!);
  const end = utcDate(days[6]!);
  const sameMonthRange = start.getUTCMonth() === end.getUTCMonth();
  const startFmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const endFmt = new Intl.DateTimeFormat("en-US", {
    ...(sameMonthRange ? {} : { month: "short" as const }),
    day: "numeric",
    ...(start.getUTCFullYear() === end.getUTCFullYear() ? {} : { year: "numeric" as const }),
    timeZone: "UTC",
  });
  const year =
    start.getUTCFullYear() === end.getUTCFullYear() ? `, ${start.getUTCFullYear()}` : "";
  return `${startFmt.format(start)} – ${endFmt.format(end)}${year}`;
}

export function longDayTitle(dayKey: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(utcDate(dayKey));
}

export function localDayKey(now: Date = new Date()): string {
  return formatDayKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
