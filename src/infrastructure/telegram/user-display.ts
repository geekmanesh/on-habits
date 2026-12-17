import type { TelegramWebAppUser } from "./init-data";

export function displayNameFromTelegramUser(user: TelegramWebAppUser): string {
  const parts = [user.first_name, user.last_name].filter(Boolean);
  if (parts.length) return parts.join(" ");
  return user.username ?? String(user.id);
}