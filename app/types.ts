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