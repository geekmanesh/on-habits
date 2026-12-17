export type Habit = {
  id: number;
  memberId: number;
  title: string;
  emoji: string | null;
  scheduleJson: string;
  archivedAt: string | null;
  createdAt: string;
};

export function isHabitArchived(habit: Habit): boolean {
  return habit.archivedAt !== null;
}