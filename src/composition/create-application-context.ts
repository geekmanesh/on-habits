import type { ApplicationContext } from "../application/context";
import type { Env } from "../env";
import { D1CheckInRepository } from "../infrastructure/persistence/d1/check-in-repository";
import { D1HabitRepository } from "../infrastructure/persistence/d1/habit-repository";
import { D1MemberRepository } from "../infrastructure/persistence/d1/member-repository";

export function createApplicationContext(env: Env): ApplicationContext {
  return {
    timeZone: env.GROUP_TIMEZONE,
    members: new D1MemberRepository(env.DB),
    habits: new D1HabitRepository(env.DB),
    checkIns: new D1CheckInRepository(env.DB),
  };
}