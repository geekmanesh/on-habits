import type { MemberBoard } from "./types";
import en from "../locales/en.json";

export function mockMessages() {
  return en as { app: Record<string, string> };
}

export function mockBoard(memberId: number): MemberBoard[] {
  return [
    {
      memberId,
      displayName: "You",
      today: { done: 1, total: 2 },
      dayStreak: 3,
      habits: [
        { id: 1, title: "Brush Teeth", emoji: null, done: true, habitStreak: 5 },
        { id: 2, title: "Read 10 pages", emoji: "📖", done: false, habitStreak: 0 },
      ],
    },
    {
      memberId: 2,
      displayName: "Friend",
      today: { done: 2, total: 2 },
      dayStreak: 7,
      habits: [
        { id: 3, title: "Brush Teeth", emoji: null, done: true, habitStreak: 12 },
        { id: 4, title: "Walk", emoji: "🚶", done: true, habitStreak: 4 },
      ],
    },
  ];
}

export const MOCK_MEMBER_ID = 1;