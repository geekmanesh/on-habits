async function botApi(token: string, method: string, body: Record<string, unknown>): Promise<boolean> {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`telegram_${method}_failed`, res.status, text);
    return false;
  }
  return true;
}

export async function sendMessage(
  token: string,
  chatId: string,
  text: string,
  options?: { parseMode?: "HTML" },
): Promise<void> {
  await botApi(token, "sendMessage", {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
    ...(options?.parseMode ? { parse_mode: options.parseMode } : {}),
  });
}

/** Inline keyboard with a Web App button (works in groups; menu button does not). */
export async function sendMessageWithWebAppButton(
  token: string,
  chatId: string,
  text: string,
  buttonText: string,
  webAppUrl: string,
): Promise<void> {
  await botApi(token, "sendMessage", {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: buttonText,
            web_app: { url: webAppUrl },
          },
        ],
      ],
    },
  });
}

/** Menu button near the input — private chats only (not groups). */
export async function setDefaultMenuWebApp(
  token: string,
  buttonText: string,
  webAppUrl: string,
): Promise<void> {
  await botApi(token, "setChatMenuButton", {
    menu_button: {
      type: "web_app",
      text: buttonText,
      web_app: { url: webAppUrl },
    },
  });
}