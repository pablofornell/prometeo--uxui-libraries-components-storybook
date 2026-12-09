/**
 * Overlay bookkeeping of the original app, reduced to what the UI components need.
 *
 * - `trackOverlay(open)`: marks an overlay (menu, popup, dialog) as open while `open()` is true. The app used this to
 *   mute its keymap; here it only keeps a counter (`isOverlayOpen`) that a host app may read.
 * - `dialogDepth` / `closeWhenDialogOpens`: how many modal dialogs are open, and a hook for the overlays that must not
 *   stay above a new dialog.
 *
 * Menus and popups sit above the dialog scrim (z-index 1600 against 1500) so that one opened from inside a dialog is
 * visible. The price: one that was already open when a dialog opens would stay above the scrim and could be clicked.
 * So every menu and popup calls `closeWhenDialogOpens`: it closes when the number of open dialogs grows, and only then,
 * so a menu opened from a dialog (the count does not change after it opened) stays.
 */
import { createEffect, createSignal, on, onCleanup } from "solid-js";

const [overlays, setOverlays] = createSignal(0);

/** True while a context menu, popup or dialog is open (reactive). */
export const isOverlayOpen = (): boolean => overlays() > 0;

/** Marks an overlay as open; call the returned function when it closes. */
export function openOverlay(): () => void {
  setOverlays((n) => n + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    setOverlays((n) => Math.max(0, n - 1));
  };
}

/** Inside a component: keeps an overlay marked as open while `open()` is true (and until the component is disposed). */
export function trackOverlay(open: () => boolean): void {
  createEffect(() => {
    if (!open()) return;
    onCleanup(openOverlay());
  });
}

const [dialogDepth, setDialogDepth] = createSignal(0);

/** Number of open modal dialogs (reactive). `Dialog.tsx` keeps it. */
export { dialogDepth, setDialogDepth };

/** Inside a component or effect: runs `close` each time a dialog opens after this call (not for one that is open already). */
export function closeWhenDialogOpens(close: () => void): void {
  createEffect(
    on(dialogDepth, (depth, before) => {
      if (before !== undefined && depth > before) close();
    }),
  );
}
