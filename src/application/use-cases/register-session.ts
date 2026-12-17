import { groupDayKey } from "../../domain/calendar/day-key";
import type { ApplicationContext } from "../context";
import { ensureStarterHabits } from "../policies/ensure-starter-habits";

export async function registerSession(
  ctx: ApplicationContext,
  input: { telegramUserId: string; displayName: string },
  now: Date = new Date(),
) {
  const member = await ctx.members.upsert({
    telegramUserId: input.telegramUserId,
    displayName: input.displayName,
  });
  await ensureStarterHabits(ctx, member.id);
  const dayKey = groupDayKey(now, ctx.timeZone);
  return {
    member: { id: member.id, displayName: member.displayName },
    dayKey,
    timeZone: ctx.timeZone,
  };
}