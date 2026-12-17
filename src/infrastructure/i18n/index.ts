import en from "../../../locales/en.json";

const bundle = en as Record<string, unknown>;

function resolve(obj: Record<string, unknown>, path: string): string | undefined {
  const value = path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
  return typeof value === "string" ? value : undefined;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let template = resolve(bundle, key) ?? key;

  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}

/** JSON bundle for the Mini App (same file the Worker uses for bot copy). */
export function localeBundle(): Record<string, unknown> {
  return bundle;
}