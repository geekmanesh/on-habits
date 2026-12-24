import { getGroupBoard } from "../../application/use-cases/get-group-board";
import { getMemberCalendar } from "../../application/use-cases/get-member-calendar";
import {
  archiveHabitForMember,
  createHabitForMember,
  updateHabitTitleForMember,
} from "../../application/use-cases/habits";
import { registerSession } from "../../application/use-cases/register-session";
import { resolveMemberFromTelegram } from "../../application/use-cases/resolve-member";
import { setCheckIn } from "../../application/use-cases/set-check-in";
import { createApplicationContext } from "../../composition/create-application-context";
import type { Env } from "../../env";
import { localeBundle } from "../../infrastructure/i18n";
import { displayNameFromTelegramUser } from "../../infrastructure/telegram/user-display";
import {
  requireUser,
  type VerifiedInitData,
} from "../../infrastructure/telegram/init-data";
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
  const ctx = createApplicationContext(env);

  if (path === "/health" && request.method === "GET") {
    return json({ ok: true });
  }

  if ((path === "/i18n" || path === "/i18n/en") && request.method === "GET") {
    return json(localeBundle());
  }

  if (path === "/session" && request.method === "POST") {
    return withAuth(request, env, async (auth) => {
      const result = await registerSession(ctx, {
        telegramUserId: String(auth.user.id),
        displayName: displayNameFromTelegramUser(auth.user),
      });
      return json(result);
    });
  }

  if (path === "/board" && request.method === "GET") {
    return withAuth(request, env, async () => {
      return json(await getGroupBoard(ctx));
    });
  }

  if (path === "/calendar" && request.method === "GET") {
    return withAuth(request, env, async (auth) => {
      const member = await resolveMemberFromTelegram(ctx, {
        telegramUserId: String(auth.user.id),
        displayName: displayNameFromTelegramUser(auth.user),
      });
      return json(await getMemberCalendar(ctx, member.id));
    });
  }

  if (path === "/habits" && request.method === "POST") {
    return withAuth(request, env, async (auth) => {
      const member = await resolveMemberFromTelegram(ctx, {
        telegramUserId: String(auth.user.id),
        displayName: displayNameFromTelegramUser(auth.user),
      });
      const body = (await request.json()) as { title?: string; emoji?: string };
      if (!body.title?.trim()) return jsonError("title_required", 400);
      const habit = await createHabitForMember(
        ctx,
        member.id,
        body.title,
        body.emoji ?? null,
      );
      return json({ habit }, 201);
    });
  }

  if (path.startsWith("/habits/") && request.method === "DELETE") {
    return withAuth(request, env, async (auth) => {
      const member = await resolveMemberFromTelegram(ctx, {
        telegramUserId: String(auth.user.id),
        displayName: displayNameFromTelegramUser(auth.user),
      });
      const habitId = Number(path.split("/")[2]);
      if (!Number.isFinite(habitId)) return jsonError("invalid_id", 400);
      const ok = await archiveHabitForMember(ctx, member.id, habitId);
      if (!ok) return jsonError("not_found", 404);
      return json({ ok: true });
    });
  }

  if (path.startsWith("/habits/") && request.method === "PATCH") {
    return withAuth(request, env, async (auth) => {
      const member = await resolveMemberFromTelegram(ctx, {
        telegramUserId: String(auth.user.id),
        displayName: displayNameFromTelegramUser(auth.user),
      });
      const habitId = Number(path.split("/")[2]);
      if (!Number.isFinite(habitId)) return jsonError("invalid_id", 400);
      const body = (await request.json()) as { title?: string };
      if (!body.title?.trim()) return jsonError("title_required", 400);
      const ok = await updateHabitTitleForMember(ctx, member.id, habitId, body.title);
      if (!ok) return jsonError("not_found", 404);
      return json({ ok: true });
    });
  }

  if (path === "/check-ins" && request.method === "PUT") {
    return withAuth(request, env, async (auth) => {
      const member = await resolveMemberFromTelegram(ctx, {
        telegramUserId: String(auth.user.id),
        displayName: displayNameFromTelegramUser(auth.user),
      });
      const body = (await request.json()) as { habitId?: number; done?: boolean };
      if (body.habitId == null || typeof body.done !== "boolean") {
        return jsonError("invalid_body", 400);
      }
      const result = await setCheckIn(ctx, member.id, body.habitId, body.done);
      if (result === "not_found") return jsonError("not_found", 404);
      return json({ ok: true, ...result });
    });
  }

  return jsonError("not_found", 404);
}