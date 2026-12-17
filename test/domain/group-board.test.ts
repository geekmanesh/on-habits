import { describe, expect, it } from "vitest";
import { buildMemberBoardView, sortMemberBoards } from "../../src/domain/services/group-board";
import { daysEnding, doneOn, habit, mark, member, tehranDayStamp, TODAY, TZ } from "./support";

/**
 * These cases are the ones that showed up in the group:
 * a finished streak must survive adding a habit, undoing today, and archiving.
 * Today is 2026-12-17. Yesterday is the streak end whenever today is not a good day.
 */
describe("member board streaks", () => {
  const me = member(1, "Hamid Geekmanesh");
  const brush = habit({ id: 1, title: "Brush Teeth", createdAt: tehranDayStamp("2026-12-01") });
  const past4 = daysEnding("2026-12-16", 4);

  it("shows the 4-day streak when today is not finished yet", () => {
    const board = buildMemberBoardView(me, [brush], doneOn(1, past4), TODAY, TZ);
    expect(board.dayStreak).toBe(4);
    expect(board.today).toEqual({ done: 0, total: 1 });
    expect(board.habits[0]?.habitStreak).toBe(4);
    expect(board.habits[0]?.done).toBe(false);
  });

  it("includes today once every due habit is done", () => {
    const board = buildMemberBoardView(
      me,
      [brush],
      doneOn(1, [...past4, TODAY]),
      TODAY,
      TZ,
    );
    expect(board.dayStreak).toBe(5);
    expect(board.habits[0]?.habitStreak).toBe(5);
  });

  it("keeps the old day streak when a new habit is added today and left not-done", () => {
    const book = habit({ id: 2, title: "Book", createdAt: tehranDayStamp(TODAY) });
    // Final row is what the API stores after done then not-done. History of the toggle is not kept.
    const leftNotDone = [...doneOn(1, past4), mark(2, TODAY, false)];
    const board = buildMemberBoardView(me, [brush, book], leftNotDone, TODAY, TZ);

    expect(board.dayStreak).toBe(4);
    expect(board.habits.map((h) => [h.title, h.done, h.habitStreak])).toEqual([
      ["Brush Teeth", false, 4],
      ["Book", false, 0],
    ]);
  });

  it("does not zero history when today is marked done and then not-done", () => {
    const undone = [...doneOn(1, past4), mark(1, TODAY, false)];
    const board = buildMemberBoardView(me, [brush], undone, TODAY, TZ);
    expect(board.dayStreak).toBe(4);
    expect(board.habits[0]?.habitStreak).toBe(4);
    expect(board.habits[0]?.done).toBe(false);
  });

  it("drops only the current run when yesterday was missed", () => {
    const checkIns = [...doneOn(1, daysEnding("2026-12-15", 4)), mark(1, "2026-12-16", false)];
    const board = buildMemberBoardView(me, [brush], checkIns, TODAY, TZ);
    expect(board.dayStreak).toBe(0);
    expect(board.habits[0]?.habitStreak).toBe(0);
  });

  it("keeps the habit that was done yesterday when the other miss breaks the day streak", () => {
    const book = habit({ id: 2, title: "Book", createdAt: tehranDayStamp("2026-12-01") });
    const checkIns = [
      ...doneOn(1, past4),
      ...doneOn(2, daysEnding("2026-12-15", 3)),
      mark(2, "2026-12-16", false),
    ];
    const board = buildMemberBoardView(me, [brush, book], checkIns, TODAY, TZ);
    expect(board.dayStreak).toBe(0);
    // Book's miss is yesterday, so its current streak is 0. Brush was done yesterday, so its 4 remains.
    expect(board.habits.map((h) => [h.title, h.habitStreak])).toEqual([
      ["Brush Teeth", 4],
      ["Book", 0],
    ]);
  });

  it("keeps a finished day streak after archive and hides the archived habit", () => {
    const archived = habit({
      ...brush,
      archivedAt: tehranDayStamp(TODAY),
    });
    const board = buildMemberBoardView(me, [archived], doneOn(1, past4), TODAY, TZ);
    expect(board.habits).toEqual([]);
    expect(board.today).toEqual({ done: 0, total: 0 });
    expect(board.dayStreak).toBe(4);
  });

  it("sorts the group by day streak, then by name", () => {
    const sorted = sortMemberBoards([
      { memberId: 2, displayName: "Hesam", today: { done: 0, total: 1 }, dayStreak: 3, habits: [] },
      { memberId: 1, displayName: "Hamid Geekmanesh", today: { done: 0, total: 0 }, dayStreak: 14, habits: [] },
      { memberId: 6, displayName: "-erfan", today: { done: 0, total: 2 }, dayStreak: 14, habits: [] },
    ]);
    expect(sorted.map((m) => m.displayName)).toEqual(["-erfan", "Hamid Geekmanesh", "Hesam"]);
  });
});
