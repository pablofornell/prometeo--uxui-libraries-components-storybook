/**
 * Effective theme of the page. The host (Storybook toolbar, an app) owns `<html data-theme="dark|light">`; the components
 * only read it. The signal follows later changes through a MutationObserver, so `Icon` switches its `_dark` variants live.
 * (The original app kept a persisted preference store here and wrote the attribute; that part is the host's job now.)
 */
import { createSignal } from "solid-js";

export type ThemeName = "dark" | "light";

const read = (): ThemeName => (typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark");

const [current, setCurrent] = createSignal<ThemeName>(read());

if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
  new MutationObserver(() => setCurrent(read())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

/** Reactive: "dark" unless `<html data-theme="light">`. */
export const theme = current;
