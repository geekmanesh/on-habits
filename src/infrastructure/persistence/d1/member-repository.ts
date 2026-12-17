import type { Member } from "../../../domain/entities/member";
import type {
  MemberRepository,
  UpsertMemberInput,
} from "../../../domain/repositories/ports";
import { toMember } from "./mappers";
import type { MemberRow } from "./rows";

export class D1MemberRepository implements MemberRepository {
  constructor(private readonly db: D1Database) {}

  async list(): Promise<Member[]> {
    const { results } = await this.db
      .prepare(
        `SELECT id, telegram_user_id, display_name
         FROM members ORDER BY id`,
      )
      .all<MemberRow>();
    return (results ?? []).map(toMember);
  }

  async upsert(input: UpsertMemberInput): Promise<Member> {
    await this.db
      .prepare(
        `INSERT INTO members (telegram_user_id, display_name, preferred_locale)
         VALUES (?, ?, 'en')
         ON CONFLICT(telegram_user_id) DO UPDATE SET
           display_name = excluded.display_name,
           preferred_locale = 'en'`,
      )
      .bind(input.telegramUserId, input.displayName)
      .run();

    const row = await this.db
      .prepare(
        `SELECT id, telegram_user_id, display_name
         FROM members WHERE telegram_user_id = ?`,
      )
      .bind(input.telegramUserId)
      .first<MemberRow>();

    if (!row) throw new Error("member_upsert_failed");
    return toMember(row);
  }
}