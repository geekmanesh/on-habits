import { addDays, localDayKey } from "./calendar-grid";
import type { CalendarDay, MemberBoard, MemberCalendar } from "./types";
import en from "../locales/en.json";

export function mockMessages() {
  return en as { app: Record<string, string> };
}

export function mockBoard(memberId: number): MemberBoard[] {
  return [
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
  ];
}

export const MOCK_MEMBER_ID = 1;

const MOCK_HISTORY_DAYS = 56;

export function mockCalendar(me: MemberBoard, todayKey: string = localDayKey()): MemberCalendar {
  const days: CalendarDay[] = [];
  for (let i = MOCK_HISTORY_DAYS - 1; i >= 0; i--) {
    const dayKey = addDays(todayKey, -i);
    const habits = me.habits
      .filter((habit) => dayKey === todayKey || habit.id === 1 || habit.id === 2)
      .map((habit) => ({
        id: habit.id,
        title: habit.title,
        emoji: habit.emoji,
        done: dayKey === todayKey ? habit.done : mockDone(habit.id, dayKey),
      }));
    const done = habits.filter((h) => h.done).length;
    days.push({
      dayKey,
      due: habits.length,
      done,
      goodDay: habits.length > 0 && done === habits.length,
      habits,
    });
  }
  return { todayKey, days };
}

function mockDone(habitId: number, dayKey: string): boolean {
  const n = Number(dayKey.replaceAll("-", "")) + habitId * 17;
  if (habitId === 1) return n % 7 !== 0;
  return n % 3 !== 0;
}
