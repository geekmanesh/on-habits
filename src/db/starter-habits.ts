import { createHabit, listActiveHabitsForMember } from "./habits";

const STARTER_TITLE = "Brush Teeth";

/** First-time members get a default brush-teeth habit (title only, no emoji). */
export async function ensureStarterHabits(db: D1Database, memberId: number): Promise<void> {
  const habits = await listActiveHabitsForMember(db, memberId);
  if (habits.length > 0) return;
  await createHabit(db, memberId, STARTER_TITLE, null);
}