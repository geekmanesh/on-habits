import fireIconUrl from "./assets/fire.svg?url";

/** Streak flame from `app/assets/fire.svg` (SVG Repo fire icon). */
function fireIconHtml(size: number, active: boolean): string {
  const muted = active ? "" : " icon-fire--muted";
  return `<img class="icon-fire${muted}" src="${fireIconUrl}" width="${size}" height="${size}" alt="" aria-hidden="true" decoding="async" />`;
}

export function duoFireSvg(size: number, active: boolean): string {
  return fireIconHtml(size, active);
}

/** Hero day streak — same flame asset at a larger size. */
export function dayStreakCampfireSvg(size: number, active: boolean): string {
  return fireIconHtml(size, active);
}

export function fireStreakBadge(streak: number): string {
  const zero = streak === 0;
  return `<span class="habit-streak${zero ? " habit-streak--zero" : ""}" title="${streak}">
    ${duoFireSvg(18, !zero)}
    <span class="habit-streak__num">${streak}</span>
  </span>`;
}