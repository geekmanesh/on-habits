import type { TelegramWebAppUser } from "../telegram/init-data";
import { displayName } from "../telegram/init-data";

export type MemberRow = {
  id: number;
  telegram_user_id: string;
  display_name: string;
  preferred_locale: string;
};

export async function getMemberByTelegramId(
  db: D1Database,
  telegramUserId: number | string,
): Promise<MemberRow | null> {
  return db
    .prepare(
      `SELECT id, telegram_user_id, display_name, preferred_locale
       FROM members WHERE telegram_user_id = ?`,
    )
    .bind(String(telegramUserId))
    .first<MemberRow>();
}

export async function upsertMember(db: D1Database, user: TelegramWebAppUser): Promise<MemberRow> {
  const telegramId = String(user.id);
  const name = displayName(user);

  await db
    .prepare(
      `INSERT INTO members (telegram_user_id, display_name, preferred_locale)
       VALUES (?, ?, 'en')
       ON CONFLICT(telegram_user_id) DO UPDATE SET
         display_name = excluded.display_name,
         preferred_locale = 'en'`,
    )
    .bind(telegramId, name)
    .run();

  const row = await db
    .prepare(
      `SELECT id, telegram_user_id, display_name, preferred_locale
       FROM members WHERE telegram_user_id = ?`,
    )
    .bind(telegramId)
    .first<MemberRow>();

  if (!row) throw new Error("member_upsert_failed");
  return row;
}

export async function listMembers(db: D1Database): Promise<MemberRow[]> {
  const { results } = await db
    .prepare(
      `SELECT id, telegram_user_id, display_name, preferred_locale
       FROM members ORDER BY id`,
    )
    .all<MemberRow>();
  return results ?? [];
}