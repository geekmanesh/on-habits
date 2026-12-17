import type { Habit } from "../../domain/entities/habit";
import { isHabitArchived } from "../../domain/entities/habit";
import type { ApplicationContext } from "../context";

export async function createHabitForMember(
  ctx: ApplicationContext,
  memberId: number,
  title: string,
  emoji: string | null,
): Promise<Habit> {
  return ctx.habits.create(memberId, title, emoji);
}

export async function archiveHabitForMember(
  ctx: ApplicationContext,
  memberId: number,
  habitId: number,
): Promise<boolean> {
  return ctx.habits.archive(habitId, memberId);
}

export async function updateHabitTitleForMember(
  ctx: ApplicationContext,
  memberId: number,
  habitId: number,
  title: string,
): Promise<boolean> {
  return ctx.habits.updateTitle(habitId, memberId, title);
}

export async function findOwnedActiveHabit(
  ctx: ApplicationContext,
  memberId: number,
  habitId: number,
): Promise<Habit | null> {
  const habit = await ctx.habits.findById(habitId);
  if (!habit || habit.memberId !== memberId || isHabitArchived(habit)) return null;
  return habit;
}