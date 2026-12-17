import type { ApplicationContext } from "../context";

const STARTER_TITLE = "Brush Teeth";

/** First-time members get a default brush-teeth habit (title only, no emoji). */
export async function ensureStarterHabits(
  ctx: ApplicationContext,
  memberId: number,
): Promise<void> {
  const habits = await ctx.habits.listActiveForMember(memberId);
  if (habits.length > 0) return;
  await ctx.habits.create(memberId, STARTER_TITLE, null);
}