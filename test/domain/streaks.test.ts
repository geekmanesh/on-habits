import { describe, expect, it } from "vitest";
import { isGoodDay } from "../../src/domain/value-objects/day-completion";
import {
  completionForDay,
  computeDayStreak,
  computeHabitStreak,
  isHabitDueOnDay,
} from "../../src/domain/services/streaks";
import { daysEnding, doneOn, habit, mark, tehranDayStamp, TODAY, TZ } from "./support";

const createdDec1 = tehranDayStamp("2026-12-01");

describe("isHabitDueOnDay", () => {
  it("starts on the Tehran creation day and stops the day before archive", () => {
    expect(isHabitDueOnDay(createdDec1, null, "2026-11-30", TZ)).toBe(false);
    expect(isHabitDueOnDay(createdDec1, null, "2026-12-01", TZ)).toBe(true);
    expect(isHabitDueOnDay(createdDec1, tehranDayStamp("2026-12-10"), "2026-12-09", TZ)).toBe(true);
    expect(isHabitDueOnDay(createdDec1, tehranDayStamp("2026-12-10"), "2026-12-10", TZ)).toBe(false);
  });

  it("is never due when created and archived on the same Tehran day", () => {
    const stamp = tehranDayStamp("2026-12-16");
    expect(isHabitDueOnDay(stamp, stamp, "2026-12-16", TZ)).toBe(false);
  });

  it("uses the UTC offset so a late UTC timestamp is the next Tehran day", () => {
    // 2026-12-02 21:00 UTC = 2026-12-03 00:30 Asia/Tehran.
    expect(isHabitDueOnDay("2026-12-02 21:00:00", null, "2026-12-02", TZ)).toBe(false);
    expect(isHabitDueOnDay("2026-12-02 21:00:00", null, "2026-12-03", TZ)).toBe(true);
  });
});

describe("isGoodDay", () => {
  it("requires every due habit done and ignores empty days", () => {
    expect(isGoodDay({ dayKey: TODAY, due: 2, done: 2 })).toBe(true);
    expect(isGoodDay({ dayKey: TODAY, due: 2, done: 1 })).toBe(false);
    expect(isGoodDay({ dayKey: TODAY, due: 0, done: 0 })).toBe(false);
  });
});

describe("computeDayStreak", () => {
  const brush = habit({ id: 1, title: "Brush Teeth", createdAt: createdDec1 });

  it("counts a run of fully done days and stops on a calendar gap with no row", () => {
    const days = daysEnding("2026-12-16", 4);
    const checkIns = doneOn(1, days);
    expect(computeDayStreak([brush], checkIns, "2026-12-16", TZ)).toBe(4);

    const withGap = doneOn(1, ["2026-12-14", "2026-12-16"]);
    expect(computeDayStreak([brush], withGap, "2026-12-16", TZ)).toBe(1);
  });

  it("treats an explicit not-done the same as a missing row", () => {
    const checkIns = [...doneOn(1, ["2026-12-14", "2026-12-16"]), mark(1, "2026-12-15", false)];
    expect(computeDayStreak([brush], checkIns, "2026-12-16", TZ)).toBe(1);
  });

  it("does not count check-ins from before the habit existed", () => {
    const late = habit({ id: 1, createdAt: tehranDayStamp("2026-12-16") });
    const checkIns = doneOn(1, daysEnding("2026-12-16", 14));
    expect(computeDayStreak([late], checkIns, "2026-12-16", TZ)).toBe(1);
  });

  it("breaks when one of several due habits is missed", () => {
    const book = habit({ id: 2, title: "Book", createdAt: createdDec1 });
    const days = daysEnding("2026-12-16", 4);
    const checkIns = [...doneOn(1, days), ...doneOn(2, days.slice(0, 3))];
    expect(completionForDay([brush, book], checkIns, "2026-12-16", TZ)).toEqual({
      dayKey: "2026-12-16",
      due: 2,
      done: 1,
    });
    expect(computeDayStreak([brush, book], checkIns, "2026-12-16", TZ)).toBe(0);
    expect(computeDayStreak([brush, book], checkIns, "2026-12-15", TZ)).toBe(3);
  });

  it("keeps past good days when a habit is added later", () => {
    const book = habit({ id: 2, title: "Book", createdAt: tehranDayStamp(TODAY) });
    const past = daysEnding("2026-12-16", 4);
    const checkIns = doneOn(1, past);
    expect(computeDayStreak([brush, book], checkIns, "2026-12-16", TZ)).toBe(4);
    expect(completionForDay([brush, book], checkIns, TODAY, TZ)).toEqual({
      dayKey: TODAY,
      due: 2,
      done: 0,
    });
  });

  it("keeps a finished run after the habit is archived, and still sees a miss", () => {
    const archived = habit({
      id: 1,
      createdAt: createdDec1,
      archivedAt: tehranDayStamp(TODAY),
    });
    const done = doneOn(1, daysEnding("2026-12-16", 5));
    expect(computeDayStreak([archived], done, "2026-12-16", TZ)).toBe(5);

    const missed = [...doneOn(1, ["2026-12-14", "2026-12-16"]), mark(1, "2026-12-15", false)];
    expect(computeDayStreak([archived], missed, "2026-12-16", TZ)).toBe(1);
  });
});

describe("computeHabitStreak", () => {
  const brush = habit({ id: 1, title: "Brush Teeth", createdAt: createdDec1 });

  it("counts done days and resets on one miss", () => {
    const days = daysEnding("2026-12-16", 4);
    expect(computeHabitStreak(brush, doneOn(1, days), "2026-12-16", TZ)).toBe(4);

    const missed = [...doneOn(1, ["2026-12-14", "2026-12-16"]), mark(1, "2026-12-15", false)];
    expect(computeHabitStreak(brush, missed, "2026-12-16", TZ)).toBe(1);
  });

  it("does not grow from check-ins before creation or on the archive day", () => {
    const archived = habit({
      id: 1,
      createdAt: tehranDayStamp("2026-12-10"),
      archivedAt: tehranDayStamp("2026-12-14"),
    });
    const checkIns = doneOn(1, daysEnding("2026-12-16", 14));
    expect(computeHabitStreak(archived, checkIns, "2026-12-16", TZ)).toBe(4);
  });
});
