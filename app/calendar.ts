import {
  addDays,
  addMonths,
  clampDayKey,
  compareDayKeys,
  longDayTitle,
  monthGrid,
  monthTitle,
  sameMonth,
  startOfMonth,
  startOfWeek,
  weekDays,
  weekdayLabels,
  weekTitle,
  type CalendarViewMode,
} from "./calendar-grid";
import { chevronLeftSvg, chevronRightSvg } from "./icons";
import type { CalendarDay, MemberCalendar } from "./types";

export type CalendarCopy = {
  t: (key: string, vars?: Record<string, string | number>) => string;
  escapeAttr: (value: string) => string;
};

type CalendarUiState = {
  view: CalendarViewMode;
  cursorKey: string;
};

const state: CalendarUiState = {
  view: "week",
  cursorKey: "",
};

let calendar: MemberCalendar | null = null;
let dayIndex = new Map<string, CalendarDay>();

export function setMemberCalendar(next: MemberCalendar | null): void {
  calendar = next;
  dayIndex = new Map((next?.days ?? []).map((day) => [day.dayKey, day]));
  const today = next?.todayKey ?? "";
  if (!today) return;
  if (!state.cursorKey) state.cursorKey = today;
  state.cursorKey = clampDayKey(state.cursorKey, earliestKey(), today);
}

export function calendarHtml(copy: CalendarCopy): string {
  if (!calendar) {
    return `
      <section class="card calendar-card" id="calendar-card">
        <div class="calendar-card__head">
          <h2 class="calendar-card__title">${copy.escapeAttr(copy.t("calendar"))}</h2>
        </div>
        <p class="calendar-empty">${copy.escapeAttr(copy.t("calendarLoading"))}</p>
      </section>`;
  }

  const today = calendar.todayKey;
  const cells = state.view === "week" ? weekDays(state.cursorKey) : monthGrid(state.cursorKey);
  const title = state.view === "week" ? weekTitle(state.cursorKey) : monthTitle(state.cursorKey);
  const canPrev = canShift(-1);
  const canNext = canShift(1);

  return `
    <section class="card calendar-card" id="calendar-card">
      <div class="calendar-card__head">
        <h2 class="calendar-card__title">${copy.escapeAttr(copy.t("calendar"))}</h2>
        <div class="calendar-view" role="tablist" aria-label="${copy.escapeAttr(copy.t("calendarView"))}">
          ${viewButton("week", copy)}
          ${viewButton("month", copy)}
        </div>
      </div>
      <div class="calendar-nav">
        <button type="button" class="calendar-nav__btn" data-cal-shift="-1" ${canPrev ? "" : "disabled"} aria-label="${copy.escapeAttr(copy.t("calendarPrev"))}">
          ${chevronLeftSvg()}
        </button>
        <div class="calendar-nav__title">${copy.escapeAttr(title)}</div>
        <button type="button" class="calendar-nav__btn" data-cal-shift="1" ${canNext ? "" : "disabled"} aria-label="${copy.escapeAttr(copy.t("calendarNext"))}">
          ${chevronRightSvg()}
        </button>
      </div>
      <div class="calendar-weekdays" aria-hidden="true">
        ${weekdayLabels()
          .map((label) => `<span>${copy.escapeAttr(label)}</span>`)
          .join("")}
      </div>
      <div class="calendar-grid calendar-grid--${state.view}" role="grid" aria-label="${copy.escapeAttr(title)}">
        ${cells.map((dayKey) => dayCellHtml(dayKey, today, copy)).join("")}
      </div>
      <div class="calendar-legend">
        <span><i class="calendar-swatch calendar-swatch--done"></i>${copy.escapeAttr(copy.t("calendarCompleted"))}</span>
        <span><i class="calendar-swatch calendar-swatch--open"></i>${copy.escapeAttr(copy.t("calendarNotCompleted"))}</span>
      </div>
    </section>`;
}

export function bindCalendar(panel: HTMLElement, onChange: () => void): void {
  panel.querySelectorAll<HTMLButtonElement>("[data-cal-view]").forEach((btn) => {
    btn.onclick = () => {
      const view = btn.dataset.calView === "month" ? "month" : "week";
      if (state.view === view) return;
      state.view = view;
      state.cursorKey = calendar?.todayKey || state.cursorKey;
      onChange();
    };
  });

  panel.querySelectorAll<HTMLButtonElement>("[data-cal-shift]").forEach((btn) => {
    btn.onclick = () => {
      const delta = Number(btn.dataset.calShift);
      if (!Number.isFinite(delta) || !canShift(delta)) return;
      shiftCursor(delta);
      onChange();
    };
  });
}

function viewButton(view: CalendarViewMode, copy: CalendarCopy): string {
  const active = state.view === view;
  return `<button type="button" class="calendar-view__btn${active ? " is-active" : ""}" data-cal-view="${view}" role="tab" aria-selected="${active}">${copy.escapeAttr(copy.t(view))}</button>`;
}

function dayCellHtml(dayKey: string, today: string, copy: CalendarCopy): string {
  const day = dayIndex.get(dayKey);
  const future = compareDayKeys(dayKey, today) > 0;
  const outside = state.view === "month" && !sameMonth(dayKey, state.cursorKey);
  const isToday = dayKey === today;
  const completed = Boolean(day?.goodDay);
  const tone = future ? "future" : completed ? "done" : "open";
  const dayNum = Number(dayKey.slice(8));
  const label = dayAria(dayKey, completed, future, copy);

  return `
    <div
      class="calendar-day calendar-day--${tone}${outside ? " is-outside" : ""}${isToday ? " is-today" : ""}${future ? " is-future" : ""}"
      role="gridcell"
      aria-label="${copy.escapeAttr(label)}"
    >
      <span class="calendar-day__num">${dayNum}</span>
    </div>`;
}

function dayAria(
  dayKey: string,
  completed: boolean,
  future: boolean,
  copy: CalendarCopy,
): string {
  const title = longDayTitle(dayKey);
  if (future) return `${title}. ${copy.t("calendarFuture")}`;
  return `${title}. ${completed ? copy.t("calendarCompleted") : copy.t("calendarNotCompleted")}`;
}

function earliestKey(): string | null {
  return calendar?.days[0]?.dayKey ?? null;
}

function canShift(delta: number): boolean {
  if (!calendar) return false;
  if (delta > 0) {
    if (state.view === "week") return startOfWeek(state.cursorKey) < startOfWeek(calendar.todayKey);
    return startOfMonth(state.cursorKey) < startOfMonth(calendar.todayKey);
  }
  const earliest = earliestKey();
  if (!earliest) return false;
  if (state.view === "week") return addDays(startOfWeek(state.cursorKey), -1) >= earliest;
  return addDays(startOfMonth(state.cursorKey), -1) >= earliest;
}

function shiftedCursor(delta: number): string {
  if (state.view === "week") return addDays(state.cursorKey, delta * 7);
  return addMonths(state.cursorKey, delta);
}

function shiftCursor(delta: number): void {
  if (!calendar) return;
  state.cursorKey = clampDayKey(shiftedCursor(delta), earliestKey(), calendar.todayKey);
}
