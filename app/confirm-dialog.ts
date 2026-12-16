export type ConfirmDialogOptions = {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  variant?: "default" | "destructive";
};

let openDialog: HTMLElement | null = null;

function closeDialog(dialog: HTMLElement, resolve: (ok: boolean) => void, ok: boolean) {
  dialog.remove();
  openDialog = null;
  resolve(ok);
}

/** Modal confirm aligned with app dark theme. Resolves true when confirmed. */
export function showConfirmDialog(opts: ConfirmDialogOptions): Promise<boolean> {
  if (openDialog) {
    openDialog.remove();
    openDialog = null;
  }

  return new Promise((resolve) => {
    const destructive = opts.variant === "destructive";
    const dialog = document.createElement("div");
    dialog.className = "confirm-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "confirm-dialog-title");
    dialog.innerHTML = `
      <button type="button" class="confirm-dialog__backdrop" data-confirm-cancel aria-label="${escapeAttr(opts.cancelText)}"></button>
      <div class="confirm-dialog__card">
        <h2 class="confirm-dialog__title" id="confirm-dialog-title">${escapeHtml(opts.title)}</h2>
        <p class="confirm-dialog__message">${escapeHtml(opts.message)}</p>
        <div class="confirm-dialog__actions">
          <button type="button" class="btn confirm-dialog__btn confirm-dialog__btn--cancel" data-confirm-cancel>
            ${escapeHtml(opts.cancelText)}
          </button>
          <button type="button" class="btn confirm-dialog__btn confirm-dialog__btn--confirm${destructive ? " confirm-dialog__btn--danger" : ""}" data-confirm-ok>
            ${escapeHtml(opts.confirmText)}
          </button>
        </div>
      </div>`;

    document.body.appendChild(dialog);
    openDialog = dialog;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDialog(dialog, resolve, false);
        window.removeEventListener("keydown", onKey);
      }
    };
    window.addEventListener("keydown", onKey);

    const cancel = () => {
      window.removeEventListener("keydown", onKey);
      closeDialog(dialog, resolve, false);
    };
    const confirm = () => {
      window.removeEventListener("keydown", onKey);
      closeDialog(dialog, resolve, true);
    };

    dialog.querySelectorAll<HTMLElement>("[data-confirm-cancel]").forEach((el) => {
      el.addEventListener("click", cancel);
    });
    dialog.querySelector<HTMLButtonElement>("[data-confirm-ok]")?.addEventListener("click", confirm);

    requestAnimationFrame(() => {
      dialog.querySelector<HTMLButtonElement>("[data-confirm-ok]")?.focus();
    });
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(value: string): string {
  return escapeHtml(value);
}