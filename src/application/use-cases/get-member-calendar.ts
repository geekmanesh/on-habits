import { groupDayKey } from "../../domain/calendar/day-key";
import {
  buildMemberCalendar,
  type MemberCalendarView,
} from "../../domain/services/member-calendar";
import type { ApplicationContext } from "../context";

export async function getMemberCalendar(
  ctx: ApplicationContext,
  memberId: number,
  now: Date = new Date(),
): Promise<MemberCalendarView & { timeZone: string }> {
  const todayKey = groupDayKey(now, ctx.timeZone);
  const allHabits = await ctx.habits.listAll();
  const habits = allHabits.filter((h) => h.memberId === memberId);
  const checkIns = await ctx.checkIns.listForMember(memberId);
  return {
    timeZone: ctx.timeZone,
    ...buildMemberCalendar(habits, checkIns, todayKey, ctx.timeZone),
  };
}
