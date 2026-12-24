export type MemberBoard = {
  memberId: number;
  displayName: string;
  today: { done: number; total: number };
  dayStreak: number;
  habits: {
    id: number;
    title: string;
    emoji: string | null;
    done: boolean;
    habitStreak: number;
  }[];
};

export type CalendarHabit = {
  id: number;
  title: string;
  emoji: string | null;
  done: boolean;
};

export type CalendarDay = {
  dayKey: string;
  due: number;
  done: number;
  goodDay: boolean;
  habits: CalendarHabit[];
};

export type MemberCalendar = {
  todayKey: string;
  timeZone?: string;
  days: CalendarDay[];
};
