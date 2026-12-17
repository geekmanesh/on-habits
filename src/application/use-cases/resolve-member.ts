import type { Member } from "../../domain/entities/member";
import type { ApplicationContext } from "../context";

export async function resolveMemberFromTelegram(
  ctx: ApplicationContext,
  input: { telegramUserId: string; displayName: string },
): Promise<Member> {
  return ctx.members.upsert(input);
}