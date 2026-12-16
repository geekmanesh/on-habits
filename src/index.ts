import { handleApi } from "./api/routes";
import type { Env } from "./env";
import { handleScheduled } from "./jobs/daily-summary";
import { handleWebhook } from "./telegram/webhook";

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return new Response("ok", { headers: { "Cache-Control": "no-store" } });
    }

    if (url.pathname === "/webhook/telegram") {
      return handleWebhook(request, env);
    }

    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env);
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(controller: ScheduledController, env: Env, _ctx: ExecutionContext): Promise<void> {
    console.log("cron", controller.cron);
    await handleScheduled(env, new Date(controller.scheduledTime));
  },
};