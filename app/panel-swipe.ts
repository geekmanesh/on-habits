export type AppTab = "my" | "group";

const SNAP_RATIO = 0.22;
const AXIS_LOCK_PX = 8;

const INTERACTIVE_SELECTOR =
  "button, a, input, textarea, select, label, [data-composer-active]";

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(INTERACTIVE_SELECTOR));
}

function tabFromOffset(offsetPx: number, pageWidth: number): AppTab {
  return offsetPx <= -pageWidth * 0.5 ? "group" : "my";
}

export function bindPanelSwipe(opts: {
  gestureRoot: HTMLElement;
  viewport: HTMLElement;
  track: HTMLElement;
  getTab: () => AppTab;
  setTab: (tab: AppTab) => void;
  onTabIndicator?: (tab: AppTab) => void;
  isSwipeAllowed?: () => boolean;
}): void {
  const { gestureRoot, viewport, track, getTab, setTab, onTabIndicator, isSwipeAllowed } = opts;

  let startX = 0;
  let startY = 0;
  let startOffset = 0;
  let dragging = false;
  let horizontal = false;
  let capturedPointerId: number | null = null;

  const pageWidth = () => viewport.clientWidth;

  const offsetForTab = (tab: AppTab) => (tab === "my" ? 0 : -pageWidth());

  const applyOffset = (px: number, animate: boolean) => {
    const w = pageWidth();
    const clamped = Math.max(-w, Math.min(0, px));
    track.classList.toggle("is-dragging", !animate);
    track.style.transform = `translate3d(${clamped}px, 0, 0)`;
    onTabIndicator?.(tabFromOffset(clamped, w));
    return clamped;
  };

  const releaseCapture = () => {
    if (capturedPointerId == null) return;
    try {
      gestureRoot.releasePointerCapture(capturedPointerId);
    } catch {
      /* ok */
    }
    capturedPointerId = null;
  };

  const snapToTab = (tab: AppTab) => {
    applyOffset(offsetForTab(tab), true);
    if (tab !== getTab()) setTab(tab);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (isSwipeAllowed && !isSwipeAllowed()) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (isInteractiveTarget(e.target)) return;

    dragging = true;
    horizontal = false;
    startX = e.clientX;
    startY = e.clientY;
    startOffset = offsetForTab(getTab());
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!horizontal) {
      if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        dragging = false;
        releaseCapture();
        return;
      }
      horizontal = true;
      try {
        gestureRoot.setPointerCapture(e.pointerId);
        capturedPointerId = e.pointerId;
      } catch {
        /* ok */
      }
    }

    e.preventDefault();
    applyOffset(startOffset + dx, false);
  };

  const onPointerEnd = (e: PointerEvent) => {
    if (!dragging) return;
    const wasHorizontal = horizontal;
    dragging = false;
    horizontal = false;
    releaseCapture();

    if (!wasHorizontal) return;

    const raw = track.style.transform;
    const match = /translate3d\((-?\d+(?:\.\d+)?)px/.exec(raw);
    const offset = match ? Number.parseFloat(match[1]) : offsetForTab(getTab());
    const w = pageWidth();
    const next: AppTab = offset <= -w * SNAP_RATIO ? "group" : "my";
    snapToTab(next);
  };

  gestureRoot.addEventListener("pointerdown", onPointerDown);
  gestureRoot.addEventListener("pointermove", onPointerMove);
  gestureRoot.addEventListener("pointerup", onPointerEnd);
  gestureRoot.addEventListener("pointercancel", onPointerEnd);

  window.addEventListener("resize", () => {
    applyOffset(offsetForTab(getTab()), true);
  });
}

export function applyPanelTabOffset(
  viewport: HTMLElement,
  track: HTMLElement,
  tab: AppTab,
): void {
  const w = viewport.clientWidth;
  const px = tab === "my" ? 0 : -w;
  track.classList.remove("is-dragging");
  track.style.transform = `translate3d(${px}px, 0, 0)`;
}