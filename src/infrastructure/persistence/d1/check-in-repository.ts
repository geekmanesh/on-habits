import type { CheckIn } from "../../../domain/entities/check-in";
import type { CheckInRepository } from "../../../domain/repositories/ports";
import { toCheckIn } from "./mappers";
import type { CheckInRow } from "./rows";

export class D1CheckInRepository implements CheckInRepository {
  constructor(private readonly db: D1Database) {}

  async upsert(
    habitId: number,
    memberId: number,
    dayKey: string,
    done: boolean,
  ): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO check_ins (habit_id, member_id, day_key, done, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(habit_id, day_key) DO UPDATE SET
           done = excluded.done,
           updated_at = excluded.updated_at`,
      )
      .bind(habitId, memberId, dayKey, done ? 1 : 0)
      .run();
  }

  async listForMember(memberId: number): Promise<CheckIn[]> {
    const { results } = await this.db
      .prepare(`SELECT habit_id, day_key, done FROM check_ins WHERE member_id = ?`)
      .bind(memberId)
      .all<CheckInRow>();
    return (results ?? []).map(toCheckIn);
  }
}