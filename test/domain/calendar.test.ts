import { describe, expect, it } from "vitest";
import {
  dayKeyFromStoredDatetime,
  groupDayKey,
  groupLocalHm,
  groupLocalHourMinute,
  previousDayKey,
} from "../../src/domain/calendar/day-key";
import { TZ } from "./support";

describe("calendar day keys (Asia/Tehran)", () => {
  it("maps a UTC instant to the Tehran calendar day", () => {
    // 20:30 UTC is 00:00 the next calendar day in Tehran (UTC+03:30).
    expect(groupDayKey(new Date("2026-12-16T20:30:00Z"), TZ)).toBe("2026-12-17");
    expect(groupDayKey(new Date("2026-12-16T20:29:59Z"), TZ)).toBe("2026-12-16");
  });

  it("reads SQLite UTC datetimes and ISO timestamps the same way", () => {
    expect(dayKeyFromStoredDatetime("2026-12-16 20:30:00", TZ)).toBe("2026-12-17");
    expect(dayKeyFromStoredDatetime("2026-12-16T20:30:00Z", TZ)).toBe("2026-12-17");
    expect(dayKeyFromStoredDatetime("2026-12-17 08:30:00", TZ)).toBe("2026-12-17");
  });

  it("steps back across month and year boundaries", () => {
    expect(previousDayKey("2026-12-01")).toBe("2026-11-30");
    expect(previousDayKey("2026-01-01")).toBe("2025-12-31");
    expect(previousDayKey("2024-03-01")).toBe("2024-02-29");
  });

  it("reports Tehran midnight as 00:00, not 24:00", () => {
    const midnight = new Date("2026-12-16T20:30:00Z");
    expect(groupLocalHm(midnight, TZ)).toBe("00:00");
    expect(groupLocalHourMinute(midnight, TZ)).toEqual({ hour: 0, minute: 0 });
  });

  it("reports 23:58 Tehran so the end-of-day summary slot can match", () => {
    // 23:58 Tehran = 20:28 UTC.
    const slot = new Date("2026-12-17T20:28:00Z");
    expect(groupLocalHourMinute(slot, TZ)).toEqual({ hour: 23, minute: 58 });
    expect(groupDayKey(slot, TZ)).toBe("2026-12-17");
  });
});
