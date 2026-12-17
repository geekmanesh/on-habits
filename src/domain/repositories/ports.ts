import type { CheckIn } from "../entities/check-in";
import type { Habit } from "../entities/habit";
import type { Member } from "../entities/member";

export type UpsertMemberInput = {
  telegramUserId: string;
  displayName: string;
};

export interface MemberRepository {
  list(): Promise<Member[]>;
  upsert(input: UpsertMemberInput): Promise<Member>;
}

export interface HabitRepository {
  /** Active and archived. Streak history needs archived habits for days they were due. */
  listAll(): Promise<Habit[]>;
  listAllActive(): Promise<Habit[]>;
  listActiveForMember(memberId: number): Promise<Habit[]>;
  findById(id: number): Promise<Habit | null>;
  create(memberId: number, title: string, emoji: string | null): Promise<Habit>;
  updateTitle(habitId: number, memberId: number, title: string): Promise<boolean>;
  archive(habitId: number, memberId: number): Promise<boolean>;
}

export interface CheckInRepository {
  listForMember(memberId: number): Promise<CheckIn[]>;
  upsert(habitId: number, memberId: number, dayKey: string, done: boolean): Promise<void>;
}