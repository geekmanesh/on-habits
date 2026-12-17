import type { Habit } from "../../../domain/entities/habit";
import type { HabitRepository } from "../../../domain/repositories/ports";
import { toHabit } from "./mappers";
import type { HabitRow } from "./rows";

export class D1HabitRepository implements HabitRepository {
  constructor(private readonly db: D1Database) {}

  async listActiveForMember(memberId: number): Promise<Habit[]> {
    const { results } = await this.db
      .prepare(
        `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
         FROM habits
         WHERE member_id = ? AND archived_at IS NULL
         ORDER BY id`,
      )
      .bind(memberId)
      .all<HabitRow>();
    return (results ?? []).map(toHabit);
  }

  async listAll(): Promise<Habit[]> {
    const { results } = await this.db
      .prepare(
        `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
         FROM habits
         ORDER BY member_id, id`,
      )
      .all<HabitRow>();
    return (results ?? []).map(toHabit);
  }

  async listAllActive(): Promise<Habit[]> {
    const { results } = await this.db
      .prepare(
        `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
         FROM habits
         WHERE archived_at IS NULL
         ORDER BY member_id, id`,
      )
      .all<HabitRow>();
    return (results ?? []).map(toHabit);
  }

  async findById(id: number): Promise<Habit | null> {
    const row = await this.db
      .prepare(
        `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
         FROM habits WHERE id = ?`,
      )
      .bind(id)
      .first<HabitRow>();
    return row ? toHabit(row) : null;
  }

  async create(memberId: number, title: string, emoji: string | null): Promise<Habit> {
    const schedule = JSON.stringify({ type: "daily" });
    await this.db
      .prepare(
        `INSERT INTO habits (member_id, title, emoji, schedule_json)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(memberId, title.trim(), emoji, schedule)
      .run();

    const row = await this.db
      .prepare(
        `SELECT id, member_id, title, emoji, schedule_json, archived_at, created_at
         FROM habits
         WHERE rowid = last_insert_rowid()`,
      )
      .first<HabitRow>();

    if (!row) throw new Error("habit_create_failed");
    return toHabit(row);
  }

  async updateTitle(habitId: number, memberId: number, title: string): Promise<boolean> {
    const trimmed = title.trim();
    if (!trimmed) return false;
    const result = await this.db
      .prepare(
        `UPDATE habits SET title = ?
         WHERE id = ? AND member_id = ? AND archived_at IS NULL`,
      )
      .bind(trimmed, habitId, memberId)
      .run();
    return (result.meta.changes ?? 0) > 0;
  }

  async archive(habitId: number, memberId: number): Promise<boolean> {
    const result = await this.db
      .prepare(
        `UPDATE habits SET archived_at = datetime('now')
         WHERE id = ? AND member_id = ? AND archived_at IS NULL`,
      )
      .bind(habitId, memberId)
      .run();
    return (result.meta.changes ?? 0) > 0;
  }
}