import { describe, expect, it } from "vitest";
import { nextDayKey } from "../../src/domain/calendar/day-key";
import { buildMemberCalendar } from "../../src/domain/services/member-calendar";
import { daysEnding, doneOn, habit, mark, tehranDayStamp, TODAY, TZ } from "./support";

describe("member calendar history", () => {
  const brush = habit({ id: 1, title: "Brush Teeth", createdAt: tehranDayStamp("2026-12-14") });
  const book = habit({ id: 2, title: "Book", createdAt: tehranDayStamp("2026-12-16") });

  it("walks each calendar day from the first due day through today", () => {
    const calendar = buildMemberCalendar([brush], doneOn(1, daysEnding("2026-12-16", 3)), TODAY, TZ);
    expect(calendar.todayKey).toBe(TODAY);
    expect(calendar.days.map((d) => d.dayKey)).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
    ]);
  });

  it("lists habits that were due and marks missing check-ins as not done", () => {
    const calendar = buildMemberCalendar(
      [brush, book],
      [...doneOn(1, ["2026-12-16"]), mark(2, "2026-12-16", false)],
      TODAY,
      TZ,
    );
    const day = calendar.days.find((d) => d.dayKey === "2026-12-16");
    expect(day).toMatchObject({ due: 2, done: 1, goodDay: false });
    expect(day?.habits).toEqual([
      { id: 1, title: "Brush Teeth", emoji: null, done: true },
      { id: 2, title: "Book", emoji: null, done: false },
    ]);
  });

  it("does not list a habit before its creation day", () => {
    const calendar = buildMemberCalendar([brush, book], [], TODAY, TZ);
    const beforeBook = calendar.days.find((d) => d.dayKey === "2026-12-15");
    expect(beforeBook?.habits.map((h) => h.id)).toEqual([1]);
    expect(beforeBook?.due).toBe(1);
  });

  it("keeps an archived habit on days it was still due", () => {
    const archived = habit({
      id: 3,
      title: "Walk",
      createdAt: tehranDayStamp("2026-12-14"),
      archivedAt: tehranDayStamp("2026-12-16"),
    });
    const calendar = buildMemberCalendar(
      [brush, archived],
      doneOn(3, ["2026-12-14", "2026-12-15"]),
      TODAY,
      TZ,
    );
    expect(calendar.days.find((d) => d.dayKey === "2026-12-15")?.habits.map((h) => h.id)).toEqual([
      1, 3,
    ]);
    expect(calendar.days.find((d) => d.dayKey === "2026-12-16")?.habits.map((h) => h.id)).toEqual([1]);
  });

  it("marks a good day only when every due habit is done", () => {
    const calendar = buildMemberCalendar(
      [brush],
      doneOn(1, ["2026-12-14", "2026-12-15", "2026-12-16"]),
      TODAY,
      TZ,
    );
    expect(calendar.days.find((d) => d.dayKey === "2026-12-16")?.goodDay).toBe(true);
    expect(calendar.days.find((d) => d.dayKey === TODAY)?.goodDay).toBe(false);
  });
});

describe("nextDayKey", () => {
  it("steps forward across month and year boundaries", () => {
    expect(nextDayKey("2026-12-31")).toBe("2027-01-01");
    expect(nextDayKey("2026-11-30")).toBe("2026-12-01");
    expect(nextDayKey("2024-02-28")).toBe("2024-02-29");
  });
});
