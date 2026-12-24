import "./fonts.css";
import { applyPanelTabOffset, bindPanelSwipe, type AppTab } from "./panel-swipe";
import { bindCalendar, calendarHtml, setMemberCalendar } from "./calendar";
import { localDayKey } from "./calendar-grid";
import { dayStreakCampfireSvg, fireStreakBadge } from "./fire";
import { showConfirmDialog } from "./confirm-dialog";
import { checkIconSvg, logoOSvg, trashIconSvg } from "./icons";
import { MOCK_MEMBER_ID, mockBoard, mockCalendar, mockMessages } from "./mock";
import type { MemberBoard, MemberCalendar } from "./types";

type Messages = {
  app: Record<string, string>;
};

declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        initData: string;
        ready: () => void;
        expand: () => void;
        showConfirm?: (message: string, callback: (ok: boolean) => void) => void;
      };
    };
  }
}

let messages: Messages = { app: {} };
let memberId: number | null = null;
let displayName = "";
let board: MemberBoard[] = [];
let todayKey = localDayKey();
let mockUi = false;
let addComposerOpen = false;
let editingHabitId: number | null = null;
let composerDismissBound = false;
let activeTab: AppTab = "my";
let panelSwipeBound = false;

function isLocalHost(): boolean {
  const h = location.hostname;
  return h === "localhost" || h === "127.0.0.1";
}

function initData(): string {
  return window.Telegram?.WebApp?.initData ?? "";
}

/** UI-only preview in browser: no Worker, no bot token. */
function shouldUseMockUi(): boolean {
  const params = new URLSearchParams(location.search);
  if (params.get("live") === "1") return false;
  if (params.has("mock")) return true;
  return isLocalHost() && !initData();
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const tgInit = initData();
  const localLive = isLocalHost() && import.meta.env.DEV && !mockUi;
  if (!tgInit && !localLive) {
    throw new Error("open_in_telegram");
  }
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(tgInit ? { "X-Telegram-Init-Data": tgInit } : {}),
      ...(localLive && !tgInit ? { "X-Dev-Local": "1" } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `api_${res.status}`);
  }
  return res.json() as Promise<T>;
}

function t(key: string, vars?: Record<string, string | number>): string {
  let s = messages.app[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.replaceAll(`{${k}}`, String(v));
    }
  }
  return s;
}

function updateStreakTop(dayStreak: number) {
  const top = document.getElementById("streak-top");
  const count = document.getElementById("streak-count");
  const label = document.getElementById("streak-label");
  const fireEl = document.getElementById("streak-top-fire");
  if (!top || !count || !label) return;
  count.textContent = String(dayStreak);
  label.textContent = t("dayStreak");
  top.classList.toggle("is-zero", dayStreak === 0);
  if (fireEl) fireEl.innerHTML = dayStreakCampfireSvg(48, dayStreak > 0);
}

async function loadMessages() {
  if (mockUi) {
    messages = mockMessages();
    return;
  }
  messages = (await api<Messages>("/i18n")) as Messages;
}

function updateTabButtons(tab: AppTab) {
  document.querySelectorAll<HTMLButtonElement>(".tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
}

function setActiveTab(tab: AppTab) {
  activeTab = tab;
  const viewport = document.getElementById("panel-swipe");
  const track = document.getElementById("panel-swipe-track");
  if (viewport && track) applyPanelTabOffset(viewport, track, tab);
  updateTabButtons(tab);
}

function ensurePanelSwipe() {
  if (panelSwipeBound) return;
  const gestureRoot = document.getElementById("app");
  const viewport = document.getElementById("panel-swipe");
  const track = document.getElementById("panel-swipe-track");
  if (!gestureRoot || !viewport || !track) return;
  panelSwipeBound = true;
  bindPanelSwipe({
    gestureRoot,
    viewport,
    track,
    getTab: () => activeTab,
    setTab: setActiveTab,
    onTabIndicator: updateTabButtons,
    isSwipeAllowed: () => !addComposerOpen && editingHabitId === null,
  });
  applyPanelTabOffset(viewport, track, activeTab);
}

function bindChrome() {
  const title = document.getElementById("title")!;
  const label = t("title");
  const rest = /^[Oo]/.test(label) ? label.slice(1) : label;
  title.setAttribute("aria-label", label);
  title.innerHTML = `${logoOSvg()}<span class="logo__text">${escapeAttr(rest)}</span>`;
  const me = myPanel();
  if (me?.displayName) displayName = me.displayName;
  updateHeaderName();
  updateStreakTop(me?.dayStreak ?? 0);

  document.querySelectorAll<HTMLButtonElement>(".tab").forEach((btn) => {
    btn.textContent = btn.dataset.tab === "my" ? t("myHabits") : t("group");
    const tab = btn.dataset.tab === "group" ? "group" : "my";
    btn.classList.toggle("active", tab === activeTab);
    btn.onclick = () => setActiveTab(tab);
  });
}

function myPanel(): MemberBoard | undefined {
  return board.find((b) => b.memberId === memberId);
}

function updateHeaderName() {
  const el = document.getElementById("header-name");
  if (!el) return;
  const name = displayName.trim();
  el.textContent = name;
  el.hidden = name.length === 0;
  el.title = name;
}

async function toggleCheckIn(habitId: number, done: boolean) {
  if (mockUi) {
    const me = myPanel();
    const h = me?.habits.find((x) => x.id === habitId);
    if (h) {
      h.done = done;
      if (me) {
        me.today.done = me.habits.filter((x) => x.done).length;
      }
    }
    syncMockCalendar();
    render();
    return;
  }
  await api("/check-ins", { method: "PUT", body: JSON.stringify({ habitId, done }) });
  await refreshBoard();
}

function syncMockCalendar() {
  const me = myPanel();
  if (!me) return;
  setMemberCalendar(mockCalendar(me, todayKey));
}

async function refreshCalendar() {
  if (mockUi) {
    syncMockCalendar();
    return;
  }
  const data = await api<MemberCalendar>("/calendar");
  todayKey = data.todayKey;
  setMemberCalendar(data);
}

async function refreshBoard() {
  const data = await api<{ dayKey: string; members: MemberBoard[] }>("/board");
  todayKey = data.dayKey;
  board = data.members;
  await refreshCalendar();
  render();
}

function closeComposers() {
  addComposerOpen = false;
  editingHabitId = null;
}

function ensureComposerDismiss() {
  if (composerDismissBound) return;
  composerDismissBound = true;
  document.addEventListener(
    "click",
    (e) => {
      if (!addComposerOpen && editingHabitId === null) return;
      const target = e.target;
      if (target instanceof Element && target.closest("[data-composer-active]")) return;
      closeComposers();
      renderMy();
    },
    { capture: true },
  );
}

function openAddComposer() {
  editingHabitId = null;
  addComposerOpen = true;
  renderMy();
}

function openEditComposer(habitId: number) {
  addComposerOpen = false;
  editingHabitId = habitId;
  renderMy();
}

function escapeAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

function habitComposerRowHtml(opts: {
  inputId?: string;
  habitId?: number;
  value?: string;
  placeholder?: string;
  active: boolean;
  showDelete?: boolean;
}): string {
  const attrs = opts.active ? ' data-composer-active=""' : "";
  const inputId = opts.inputId ? ` id="${opts.inputId}"` : "";
  const habitAttr = opts.habitId != null ? ` data-habit-id="${opts.habitId}"` : "";
  const deleteBtn =
    opts.showDelete && opts.habitId != null
      ? `<button type="button" class="btn btn-composer-icon btn-composer-delete" data-composer-delete data-habit-id="${opts.habitId}" aria-label="${escapeAttr(t("delete"))}">${trashIconSvg()}</button>`
      : "";
  return `
    <div class="habit-row habit-row--composer"${attrs}${habitAttr}>
      <input
        class="habit-composer-input"
        type="text"
        ${inputId}
        ${habitAttr}
        placeholder="${opts.placeholder ?? ""}"
        value="${escapeAttr(opts.value ?? "")}"
        autocomplete="off"
      />
      <div class="habit-composer-actions">
        ${deleteBtn}
        <button type="button" class="btn btn-composer-icon btn-composer-save" data-composer-save${habitAttr} aria-label="${escapeAttr(t("save"))}">
          ${checkIconSvg()}
        </button>
      </div>
    </div>`;
}

async function submitAddComposer(input: HTMLInputElement) {
  const title = input.value.trim();
  if (!title) {
    closeComposers();
    renderMy();
    return;
  }
  if (mockUi) {
    const me = myPanel();
    if (me) {
      const nextId = me.habits.reduce((max, h) => Math.max(max, h.id), 0) + 1;
      me.habits.push({ id: nextId, title, emoji: null, done: false, habitStreak: 0 });
      me.today.total += 1;
    }
    closeComposers();
    syncMockCalendar();
    render();
    return;
  }
  await api("/habits", { method: "POST", body: JSON.stringify({ title }) });
  closeComposers();
  await refreshBoard();
}

async function submitEditComposer(habitId: number, input: HTMLInputElement) {
  const title = input.value.trim();
  const me = myPanel();
  const habit = me?.habits.find((x) => x.id === habitId);
  if (!title || title === habit?.title) {
    closeComposers();
    renderMy();
    return;
  }
  if (mockUi) {
    if (habit) habit.title = title;
    closeComposers();
    syncMockCalendar();
    render();
    return;
  }
  await api(`/habits/${habitId}`, { method: "PATCH", body: JSON.stringify({ title }) });
  closeComposers();
  await refreshBoard();
}

function bindComposers(panel: HTMLElement) {
  const addInput = panel.querySelector<HTMLInputElement>("#habit-add-input");
  if (addInput) {
    requestAnimationFrame(() => addInput.focus());
    addInput.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void submitAddComposer(addInput);
      }
      if (e.key === "Escape") {
        closeComposers();
        renderMy();
      }
    };
  }

  panel.querySelectorAll<HTMLInputElement>(".habit-composer-input[data-habit-id]").forEach((input) => {
    const habitId = Number(input.dataset.habitId);
    if (!Number.isFinite(habitId)) return;
    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
    input.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void submitEditComposer(habitId, input);
      }
      if (e.key === "Escape") {
        closeComposers();
        renderMy();
      }
    };
  });

  panel.querySelectorAll<HTMLButtonElement>("[data-composer-save]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const habitId = btn.dataset.habitId;
      if (habitId) {
        const input = panel.querySelector<HTMLInputElement>(
          `.habit-composer-input[data-habit-id="${habitId}"]`,
        );
        if (input) void submitEditComposer(Number(habitId), input);
        return;
      }
      const addIn = panel.querySelector<HTMLInputElement>("#habit-add-input");
      if (addIn) void submitAddComposer(addIn);
    };
  });

  panel.querySelectorAll<HTMLButtonElement>("[data-composer-delete]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const habitId = Number(btn.dataset.habitId);
      if (Number.isFinite(habitId)) confirmDeleteHabit(habitId);
    };
  });
}

function confirmDeleteHabit(habitId: number) {
  void showConfirmDialog({
    title: t("delete"),
    message: t("deleteHabitConfirm"),
    confirmText: t("delete"),
    cancelText: t("cancel"),
    variant: "destructive",
  }).then((ok) => {
    if (ok) void deleteHabit(habitId);
  });
}

async function deleteHabit(habitId: number) {
  closeComposers();
  if (mockUi) {
    const me = myPanel();
    if (me) {
      const h = me.habits.find((x) => x.id === habitId);
      if (h?.done) me.today.done -= 1;
      me.habits = me.habits.filter((x) => x.id !== habitId);
      me.today.total = me.habits.length;
    }
    syncMockCalendar();
    render();
    return;
  }
  await api(`/habits/${habitId}`, { method: "DELETE" });
  await refreshBoard();
}

function habitAddRowHtml(): string {
  if (addComposerOpen) {
    return habitComposerRowHtml({
      inputId: "habit-add-input",
      placeholder: t("habitTitle"),
      active: true,
    });
  }
  return `
    <button type="button" class="habit-row habit-row--add" id="habit-add-open">
      <span class="habit-add-label">+ ${t("addHabit")}</span>
    </button>`;
}

function renderMy() {
  const el = document.getElementById("panel-my")!;
  const me = myPanel();
  if (!me) {
    el.innerHTML = `<p>${t("loading")}</p>`;
    return;
  }

  const habitsHtml = me.habits
    .map((h) => {
      if (editingHabitId === h.id) {
        return habitComposerRowHtml({
          habitId: h.id,
          value: h.title,
          placeholder: t("habitTitle"),
          active: true,
          showDelete: true,
        });
      }
      const label = `${h.emoji ? `${h.emoji} ` : ""}${h.title}`;
      return `
      <div class="habit-row habit-row--mine">
        <button type="button" class="habit-name-btn" data-edit-habit="${h.id}">${label}</button>
        ${fireStreakBadge(h.habitStreak)}
        <button type="button" class="btn btn-habit-toggle ${h.done ? "" : "done-off"}" data-habit="${h.id}">
          ${h.done ? t("done") : t("notDone")}
        </button>
      </div>`;
    })
    .join("");

  updateStreakTop(me.dayStreak);

  el.innerHTML = `
    <section class="card">
      <div>${t("habitsProgress", { done: me.today.done, total: me.today.total })}</div>
    </section>
    <section class="card habits-card">
      ${habitsHtml}
      ${habitAddRowHtml()}
    </section>
    ${calendarHtml({ t, escapeAttr })}`;

  el.querySelectorAll<HTMLButtonElement>("[data-habit]").forEach((btn) => {
    const id = Number(btn.dataset.habit);
    const habit = me.habits.find((h) => h.id === id);
    btn.onclick = () => toggleCheckIn(id, !habit?.done);
  });

  el.querySelectorAll<HTMLButtonElement>("[data-edit-habit]").forEach((btn) => {
    const id = Number(btn.dataset.editHabit);
    const habit = me.habits.find((h) => h.id === id);
    if (!habit) return;
    btn.onclick = () => openEditComposer(id);
  });

  const addBtn = document.getElementById("habit-add-open");
  if (addBtn) addBtn.onclick = () => openAddComposer();

  bindComposers(el);
  bindCalendar(el, () => renderMy());
}

function renderGroup() {
  const el = document.getElementById("panel-group")!;
  el.innerHTML = board
    .map(
      (m) => `
    <section class="card">
      <div class="member-head">
        <strong>${m.displayName}</strong>
        ${fireStreakBadge(m.dayStreak)}
      </div>
      <div class="streak">${t("habitsProgress", { done: m.today.done, total: m.today.total })}</div>
      ${m.habits
        .map(
          (h) => `
        <div
          class="habit-row habit-row--group ${h.done ? "habit-row--done" : "habit-row--pending"}"
          aria-label="${h.title}: ${h.done ? t("done") : t("notDone")}"
        >
          <span class="habit-name">${h.emoji ?? ""} ${h.title}</span>
          ${fireStreakBadge(h.habitStreak)}
        </div>`,
        )
        .join("")}
    </section>`,
    )
    .join("");
}

function render() {
  renderMy();
  renderGroup();
  bindChrome();
}

async function bootMock() {
  ensureComposerDismiss();
  ensurePanelSwipe();
  await loadMessages();
  memberId = MOCK_MEMBER_ID;
  board = mockBoard(MOCK_MEMBER_ID);
  displayName = myPanel()?.displayName ?? "";
  todayKey = localDayKey();
  syncMockCalendar();
  bindChrome();
  render();
}

async function bootLive() {
  ensureComposerDismiss();
  ensurePanelSwipe();
  window.Telegram?.WebApp?.ready();
  window.Telegram?.WebApp?.expand();

  updateStreakTop(0);
  await loadMessages();
  bindChrome();

  const session = await api<{ member: { id: number; displayName: string } }>("/session", {
    method: "POST",
    body: JSON.stringify({}),
  });
  memberId = session.member.id;
  displayName = session.member.displayName;
  updateHeaderName();
  await refreshBoard();
}

async function boot() {
  mockUi = shouldUseMockUi();
  if (mockUi) {
    await bootMock();
    return;
  }
  await bootLive();
}

boot().catch((err) => {
  console.error(err);
  let msg: string;
  if (err instanceof Error && err.message === "open_in_telegram") {
    msg = isLocalHost()
      ? "Use http://localhost:5173 (Vite), not :8787. Mock UI loads automatically in the browser."
      : "Open from Telegram: @onhabits_bot or /habits in group.";
  } else {
    msg = err instanceof Error ? err.message : String(err);
  }
  document.body.innerHTML = `<p style="padding:1rem">${msg}</p>`;
});