import type { Env } from "../env";

export type TelegramWebAppUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
};

export type VerifiedInitData = {
  user: TelegramWebAppUser;
  raw: string;
};

/** secret_key = HMAC_SHA256(key="WebAppData", message=bot_token) per Telegram docs */
async function webAppSecretKey(botToken: string): Promise<ArrayBuffer> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode("WebAppData"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return crypto.subtle.sign("HMAC", key, enc.encode(botToken));
}

async function hmacSha256RawKey(secretKey: ArrayBuffer, data: string): Promise<ArrayBuffer> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    secretKey,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return crypto.subtle.sign("HMAC", key, enc.encode(data));
}

function bufferToHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function buildDataCheckString(initData: string): { dataCheckString: string; hash: string } | null {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;

  const entries: string[] = [];
  for (const [key, value] of params.entries()) {
    if (key === "hash") continue;
    entries.push(`${key}=${value}`);
  }
  entries.sort();
  return { dataCheckString: entries.join("\n"), hash };
}

/** Validates Telegram Mini App initData per https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app */
export async function verifyInitData(
  initData: string,
  botToken: string,
): Promise<VerifiedInitData | null> {
  if (!initData.trim() || !botToken) return null;

  const built = buildDataCheckString(initData);
  if (!built) return null;

  const secret = await webAppSecretKey(botToken);
  const signature = await hmacSha256RawKey(secret, built.dataCheckString);

  if (!timingSafeEqualHex(bufferToHex(signature), built.hash)) return null;

  const params = new URLSearchParams(initData);
  const authDate = params.get("auth_date");
  if (authDate) {
    const ts = Number(authDate);
    if (Number.isFinite(ts) && Date.now() / 1000 - ts > 60 * 60 * 24) {
      return null;
    }
  }

  const userJson = params.get("user");
  if (!userJson) return null;
  let user: TelegramWebAppUser;
  try {
    user = JSON.parse(userJson) as TelegramWebAppUser;
  } catch {
    return null;
  }
  if (typeof user.id !== "number") return null;

  return { user, raw: initData };
}

export function displayName(user: TelegramWebAppUser): string {
  const parts = [user.first_name, user.last_name].filter(Boolean);
  if (parts.length) return parts.join(" ");
  return user.username ?? String(user.id);
}

export function initDataFromRequest(request: Request): string | null {
  const header = request.headers.get("X-Telegram-Init-Data");
  if (header) return header;
  const auth = request.headers.get("Authorization");
  if (auth?.startsWith("tma ")) return auth.slice(4);
  return null;
}

const DEV_USER: TelegramWebAppUser = {
  id: 900_001,
  first_name: "Local",
  language_code: "en",
};

export async function requireUser(
  request: Request,
  env: Env,
): Promise<VerifiedInitData | Response> {
  if (
    env.DEV_BYPASS_AUTH === "true" &&
    request.headers.get("X-Dev-Local") === "1"
  ) {
    return { user: DEV_USER, raw: "dev" };
  }

  const initData = initDataFromRequest(request);
  if (!initData) {
    return new Response(JSON.stringify({ error: "missing_init_data" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  const verified = await verifyInitData(initData, env.TELEGRAM_BOT_TOKEN);
  if (!verified) {
    return new Response(JSON.stringify({ error: "invalid_init_data" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return verified;
}