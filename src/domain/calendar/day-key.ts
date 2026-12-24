/** Calendar date YYYY-MM-DD in the group IANA timezone. */
export function groupDayKey(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Local HH:mm (24h) in the group timezone. */
export function groupLocalHm(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const rawHour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  // Some engines report midnight as "24".
  const hour = rawHour === "24" ? "00" : rawHour;
  return `${hour}:${minute}`;
}

export function groupLocalHourMinute(
  now: Date,
  timeZone: string,
): { hour: number; minute: number } {
  const local = groupLocalHm(now, timeZone);
  const [hour, minute] = local.split(":").map(Number);
  return { hour, minute };
}

export function parseHm(hm: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

/** Map D1/SQLite `datetime` (UTC) to a calendar day in the group timezone. */
export function dayKeyFromStoredDatetime(stored: string, timeZone: string): string {
  const normalized = stored.includes("T") ? stored : stored.replace(" ", "T");
  const withTz = /Z$|[+-]\d{2}:?\d{2}$/.test(normalized) ? normalized : `${normalized}Z`;
  return groupDayKey(new Date(withTz), timeZone);
}

/** Previous calendar day key (assumes valid YYYY-MM-DD). */
export function previousDayKey(dayKey: string): string {
  const [y, mo, d] = dayKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

/** Next calendar day key (assumes valid YYYY-MM-DD). */
export function nextDayKey(dayKey: string): string {
  const [y, mo, d] = dayKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 1);
  return dt.toISOString().slice(0, 10);
}
