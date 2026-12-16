import type { Env } from "../env";
import { buildGroupBoard } from "../db/board";
import { createHabit, archiveHabit, getHabit, updateHabitTitle } from "../db/habits";
import { upsertMember } from "../db/members";
import { ensureStarterHabits } from "../db/starter-habits";
import { setCheckIn } from "../db/check-ins";
import { localeBundle } from "../i18n";
import { groupDayKey } from "../time/group-day";
import {
  requireUser,
  type VerifiedInitData,
} from "../telegram/init-data";
import { json, jsonError } from "./http";

async function withAuth(
  request: Request,
  env: Env,
  handler: (auth: VerifiedInitData) => Promise<Response>,
): Promise<Response> {
  const auth = await requireUser(request, env);
  if (auth instanceof Response) return auth;
  return handler(auth);
}

export async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) {
    return jsonError("not_found", 404);
  }

  const path = url.pathname.slice("/api".length);

  if (path === "/health" && request.method === "GET") {
    return json({ ok: true });
  }

  if ((path === "/i18n" || path === "/i18n/en") && request.method === "GET") {
    return json(localeBundle());
  }

  if (path === "/session" && request.method === "POST") {
    return withAuth(request, env, async (auth) => {
      const member = await upsertMember(env.DB, auth.user);
      await ensureStarterHabits(env.DB, member.id);
      const dayKey = groupDayKey(new Date(), env.GROUP_TIMEZONE);
      return json({
        member: {
          id: member.id,
          displayName: member.display_name,
        },
        dayKey,
        timeZone: env.GROUP_TIMEZONE,
      });
    });
  }

  if (path === "/board" && request.method === "GET") {
    return withAuth(request, env, async () => {
      const board = await buildGroupBoard(env.DB, env.GROUP_TIMEZONE);
      const dayKey = groupDayKey(new Date(), env.GROUP_TIMEZONE);
      return json({ dayKey, members: board });
    });
  }

  if (path === "/habits" && request.method === "POST") {
    return withAuth(request, env, async (auth) => {
      const member = await upsertMember(env.DB, auth.user);
      const body = (await request.json()) as { title?: string; emoji?: string };
      if (!body.title?.trim()) return jsonError("title_required", 400);
      const habit = await createHabit(env.DB, member.id, body.title, body.emoji ?? null);
      return json({ habit }, 201);
    });
  }

  if (path.startsWith("/habits/") && request.method === "DELETE") {
    return withAuth(request, env, async (auth) => {
      const member = await upsertMember(env.DB, auth.user);
      const habitId = Number(path.split("/")[2]);
      if (!Number.isFinite(habitId)) return jsonError("invalid_id", 400);
      const ok = await archiveHabit(env.DB, habitId, member.id);
      if (!ok) return jsonError("not_found", 404);
      return json({ ok: true });
    });
  }

  if (path.startsWith("/habits/") && request.method === "PATCH") {
    return withAuth(request, env, async (auth) => {
      const member = await upsertMember(env.DB, auth.user);
      const habitId = Number(path.split("/")[2]);
      if (!Number.isFinite(habitId)) return jsonError("invalid_id", 400);
      const body = (await request.json()) as { title?: string };
      if (!body.title?.trim()) return jsonError("title_required", 400);
      const ok = await updateHabitTitle(env.DB, habitId, member.id, body.title);
      if (!ok) return jsonError("not_found", 404);
      return json({ ok: true });
    });
  }

  if (path === "/check-ins" && request.method === "PUT") {
    return withAuth(request, env, async (auth) => {
      const member = await upsertMember(env.DB, auth.user);
      const body = (await request.json()) as { habitId?: number; done?: boolean };
      if (body.habitId == null || typeof body.done !== "boolean") {
        return jsonError("invalid_body", 400);
      }
      const habit = await getHabit(env.DB, body.habitId);
      if (!habit || habit.member_id !== member.id || habit.archived_at) {
        return jsonError("not_found", 404);
      }
      const dayKey = groupDayKey(new Date(), env.GROUP_TIMEZONE);
      await setCheckIn(env.DB, body.habitId, member.id, dayKey, body.done);
      return json({ ok: true, dayKey, done: body.done });
    });
  }

  return jsonError("not_found", 404);
}