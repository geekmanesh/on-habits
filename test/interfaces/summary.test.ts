import { describe, expect, it } from "vitest";
import type { MemberBoardView } from "../../src/domain/services/group-board";
import { formatGroupSummary } from "../../src/interfaces/workers/scheduled-summary";

function member(partial: Partial<MemberBoardView> & Pick<MemberBoardView, "displayName" | "dayStreak">): MemberBoardView {
  return {
    memberId: partial.memberId ?? 1,
    displayName: partial.displayName,
    today: partial.today ?? { done: 0, total: 0 },
    dayStreak: partial.dayStreak,
    habits: partial.habits ?? [],
  };
}

describe("group summary message", () => {
  it("puts each member's day streak next to their name", () => {
    const text = formatGroupSummary(
      [
        member({
          displayName: "-ᴇʀғᴀɴ",
          dayStreak: 14,
          today: { done: 2, total: 2 },
          habits: [
            { id: 2, title: "Run", emoji: "🏃", done: true, habitStreak: 14 },
            { id: 3, title: "Read", emoji: "📚", done: true, habitStreak: 14 },
          ],
        }),
        member({
          memberId: 2,
          displayName: "Hamid <Geek>",
          dayStreak: 0,
          today: { done: 0, total: 1 },
          habits: [{ id: 9, title: "Water", emoji: null, done: false, habitStreak: 0 }],
        }),
      ],
      "2026-12-17",
      "18:00",
    );

    expect(text).toBe(
      [
        "📋 2026-12-17 · 18:00",
        "",
        "-ᴇʀғᴀɴ 🔥 14",
        "  ✅ 🏃 Run",
        "  ✅ 📚 Read",
        "",
        "Hamid &lt;Geek&gt; 🪵",
        "  ❌ Water",
        "",
      ].join("\n"),
    );
  });

  it("keeps a member with no habits and still shows the streak", () => {
    const text = formatGroupSummary(
      [member({ displayName: "Nila", dayStreak: 0 })],
      "2026-12-17",
      "06:00",
    );

    expect(text).toContain("Nila 🪵");
    expect(text).toContain("  — no habits");
  });
});
