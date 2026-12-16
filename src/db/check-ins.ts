export type CheckInRow = {
  habit_id: number;
  day_key: string;
  done: number;
};

export async function setCheckIn(
  db: D1Database,
  habitId: number,
  memberId: number,
  dayKey: string,
  done: boolean,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO check_ins (habit_id, member_id, day_key, done, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(habit_id, day_key) DO UPDATE SET
         done = excluded.done,
         updated_at = excluded.updated_at`,
    )
    .bind(habitId, memberId, dayKey, done ? 1 : 0)
    .run();
}

export async function getCheckInsForMember(
  db: D1Database,
  memberId: number,
): Promise<CheckInRow[]> {
  const { results } = await db
    .prepare(
      `SELECT habit_id, day_key, done FROM check_ins WHERE member_id = ?`,
    )
    .bind(memberId)
    .all<CheckInRow>();
  return results ?? [];
}

export async function getCheckInsForDay(
  db: D1Database,
  dayKey: string,
): Promise<CheckInRow[]> {
  const { results } = await db
    .prepare(`SELECT habit_id, day_key, done FROM check_ins WHERE day_key = ?`)
    .bind(dayKey)
    .all<CheckInRow>();
  return results ?? [];
}