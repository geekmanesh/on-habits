import { groupDayKey } from "../../domain/calendar/day-key";
import type { ApplicationContext } from "../context";
import { findOwnedActiveHabit } from "./habits";

export async function setCheckIn(
  ctx: ApplicationContext,
  memberId: number,
  habitId: number,
  done: boolean,
  now: Date = new Date(),
): Promise<{ dayKey: string; done: boolean } | "not_found"> {
  const habit = await findOwnedActiveHabit(ctx, memberId, habitId);
  if (!habit) return "not_found";
  const dayKey = groupDayKey(now, ctx.timeZone);
  await ctx.checkIns.upsert(habitId, memberId, dayKey, done);
  return { dayKey, done };
}