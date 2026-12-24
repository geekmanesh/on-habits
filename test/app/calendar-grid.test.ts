import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  monthGrid,
  startOfWeek,
  weekDays,
  weekdayIndex,
  weekTitle,
} from "../../app/calendar-grid";

describe("calendar grid (Saturday start)", () => {
  it("treats Saturday as the first weekday", () => {
    expect(weekdayIndex("2026-12-12")).toBe(0); // Saturday
    expect(weekdayIndex("2026-12-17")).toBe(5); // Thursday
    expect(startOfWeek("2026-12-17")).toBe("2026-12-12");
  });

  it("builds a 7-day week around the anchor", () => {
    expect(weekDays("2026-12-17")).toEqual([
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
    ]);
  });

  it("pads December 2026 to six Saturday-start weeks", () => {
    const grid = monthGrid("2026-12-17");
    expect(grid).toHaveLength(42);
    expect(grid[0]).toBe("2026-11-28");
    expect(grid[3]).toBe("2026-12-01");
    expect(grid[41]).toBe("2027-01-08");
  });

  it("steps months without overflowing the day of month", () => {
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("labels a week that stays in one month", () => {
    expect(weekTitle("2026-12-17")).toBe("Dec 12 – 18, 2026");
  });
});
