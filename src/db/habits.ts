export type HabitRow = {
  id: number;
  member_id: number;
  title: string;
  emoji: string | null;
  schedule_json: string;
  archived_at: string | null;
  created_at: string;
};

export async function listActiveHabitsForMember(
  db: D1Database,
  memberId: number,
): Promise<HabitRow[]> {
  const { results } = await db
    .prepare(
      `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
       FROM habits
       WHERE member_id = ? AND archived_at IS NULL
       ORDER BY id`,
    )
    .bind(memberId)
    .all<HabitRow>();
  return results ?? [];
}

export async function listAllActiveHabits(db: D1Database): Promise<HabitRow[]> {
  const { results } = await db
    .prepare(
      `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
       FROM habits
       WHERE archived_at IS NULL
       ORDER BY member_id, id`,
    )
    .all<HabitRow>();
  return results ?? [];
}

export async function createHabit(
  db: D1Database,
  memberId: number,
  title: string,
  emoji: string | null,
): Promise<HabitRow> {
  const schedule = JSON.stringify({ type: "daily" });
  await db
    .prepare(
      `INSERT INTO habits (member_id, title, emoji, schedule_json)
       VALUES (?, ?, ?, ?)`,
    )
    .bind(memberId, title.trim(), emoji, schedule)
    .run();

  const row = await db
    .prepare(
      `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
       FROM habits
       WHERE rowid = last_insert_rowid()`,
    )
    .first<HabitRow>();

  if (!row) throw new Error("habit_create_failed");
  return row;
}

export async function updateHabitTitle(
  db: D1Database,
  habitId: number,
  memberId: number,
  title: string,
): Promise<boolean> {
  const trimmed = title.trim();
  if (!trimmed) return false;
  const result = await db
    .prepare(
      `UPDATE habits SET title = ?
       WHERE id = ? AND member_id = ? AND archived_at IS NULL`,
    )
    .bind(trimmed, habitId, memberId)
    .run();
  return (result.meta.changes ?? 0) > 0;
}

export async function archiveHabit(
  db: D1Database,
  habitId: number,
  memberId: number,
): Promise<boolean> {
  const result = await db
    .prepare(
      `UPDATE habits SET archived_at = datetime('now')
       WHERE id = ? AND member_id = ? AND archived_at IS NULL`,
    )
    .bind(habitId, memberId)
    .run();
  return (result.meta.changes ?? 0) > 0;
}

export async function getHabit(
  db: D1Database,
  habitId: number,
): Promise<HabitRow | null> {
  return db
    .prepare(
      `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
       FROM habits WHERE id = ?`,
    )
    .bind(habitId)
    .first<HabitRow>();
}