import type { CheckIn } from "../../../domain/entities/check-in";
import type { Habit } from "../../../domain/entities/habit";
import type { Member } from "../../../domain/entities/member";
import type { CheckInRow, HabitRow, MemberRow } from "./rows";

export function toMember(row: MemberRow): Member {
  return {
    id: row.id,
    telegramUserId: row.telegram_user_id,
    displayName: row.display_name,
  };
}

export function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    memberId: row.member_id,
    title: row.title,
    emoji: row.emoji,
    scheduleJson: row.schedule_json,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
  };
}

export function toCheckIn(row: CheckInRow): CheckIn {
  return {
    habitId: row.habit_id,
    dayKey: row.day_key,
    done: row.done === 1,
  };
}