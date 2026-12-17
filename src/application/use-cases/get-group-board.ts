import { groupDayKey } from "../../domain/calendar/day-key";
import {
  buildMemberBoardView,
  sortMemberBoards,
  type MemberBoardView,
} from "../../domain/services/group-board";
import type { ApplicationContext } from "../context";

export async function getGroupBoard(
  ctx: ApplicationContext,
  now: Date = new Date(),
): Promise<{ dayKey: string; members: MemberBoardView[] }> {
  const todayKey = groupDayKey(now, ctx.timeZone);
  const members = await ctx.members.list();
  const allHabits = await ctx.habits.listAllActive();
  const habitsByMember = new Map<number, typeof allHabits>();
  for (const h of allHabits) {
    const list = habitsByMember.get(h.memberId) ?? [];
    list.push(h);
    habitsByMember.set(h.memberId, list);
  }

  const boards: MemberBoardView[] = [];
  for (const member of members) {
    const habits = habitsByMember.get(member.id) ?? [];
    const checkIns = await ctx.checkIns.listForMember(member.id);
    boards.push(buildMemberBoardView(member, habits, checkIns, todayKey, ctx.timeZone));
  }

  return { dayKey: todayKey, members: sortMemberBoards(boards) };
}