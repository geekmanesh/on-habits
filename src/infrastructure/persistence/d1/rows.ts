export type MemberRow = {
  id: number;
  telegram_user_id: string;
  display_name: string;
};

export type HabitRow = {
  id: number;
  member_id: number;
  title: string;
  emoji: string | null;
  schedule_json: string;
  archived_at: string | null;
  created_at: string;
};

export type CheckInRow = {
  habit_id: number;
  day_key: string;
  done: number;
};