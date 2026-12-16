import type { Env } from "../env";
import { t } from "../i18n";
import {
  sendMessage,
  sendMessageWithWebAppButton,
  setDefaultMenuWebApp,
} from "./bot-api";

type TelegramUpdate = {
  message?: {
    chat: { id: number; type: string };
    text?: string;
    new_chat_members?: { is_bot?: boolean; username?: string }[];
  };
  my_chat_member?: {
    chat: { id: number; type: string };
    new_chat_member: { user: { is_bot?: boolean } };
  };
};

const GROUP_LAUNCH_COMMANDS = new Set(["/start", "/habits", "/app"]);

function webAppUrl(env: Env): string | null {
  const url = env.WEBAPP_URL?.trim();
  if (!url || !url.startsWith("https://")) return null;
  return url.endsWith("/") ? url : `${url}/`;
}

function isOurGroup(chatId: string, env: Env): boolean {
  return Boolean(env.TELEGRAM_GROUP_CHAT_ID && chatId === env.TELEGRAM_GROUP_CHAT_ID);
}

async function postGroupLauncher(env: Env, chatId: string) {
  const appUrl = webAppUrl(env);
  if (!appUrl) {
    console.error("WEBAPP_URL missing or not https");
    await sendMessage(env.TELEGRAM_BOT_TOKEN, chatId, t("bot.webappUrlMissing"));
    return;
  }

  await sendMessageWithWebAppButton(
    env.TELEGRAM_BOT_TOKEN,
    chatId,
    t("bot.groupWelcome"),
    t("bot.openApp"),
    appUrl,
  );
}

export async function handleWebhook(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("method_not_allowed", { status: 405 });
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return new Response("bad_request", { status: 400 });
  }

  const member = update.my_chat_member;
  if (member?.new_chat_member?.user?.is_bot && isOurGroup(String(member.chat.id), env)) {
    await postGroupLauncher(env, String(member.chat.id));
    return new Response("ok");
  }

  const msg = update.message;
  if (!msg?.chat) return new Response("ok");

  const chatId = String(msg.chat.id);
  const groupId = env.TELEGRAM_GROUP_CHAT_ID;
  const command = msg.text?.split(/\s/)[0]?.toLowerCase();

  if (msg.chat.type !== "private" && isOurGroup(chatId, env)) {
    if (command && GROUP_LAUNCH_COMMANDS.has(command)) {
      await postGroupLauncher(env, chatId);
      return new Response("ok");
    }

    if (
      msg.new_chat_members?.some((u) => u.is_bot && u.username) &&
      webAppUrl(env)
    ) {
      // Bot was added via member list event (some clients)
      await postGroupLauncher(env, chatId);
    }
    return new Response("ok");
  }

  if (msg.chat.type === "private") {
    const appUrl = webAppUrl(env);
    if (command === "/start" && appUrl) {
      await setDefaultMenuWebApp(env.TELEGRAM_BOT_TOKEN, t("bot.openApp"), appUrl);
      await sendMessageWithWebAppButton(
        env.TELEGRAM_BOT_TOKEN,
        chatId,
        t("bot.privateWelcome"),
        t("bot.openApp"),
        appUrl,
      );
      return new Response("ok");
    }

    if (groupId && chatId !== groupId) {
      await sendMessage(env.TELEGRAM_BOT_TOKEN, chatId, t("bot.openInGroup"));
    }
  }

  return new Response("ok");
}