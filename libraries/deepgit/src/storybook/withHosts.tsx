import { type JSX, Show, onCleanup } from "solid-js";
import type { Decorator } from "storybook-solidjs-vite";
import { DialogHost, closeAllDialogs } from "../components/Dialog";
import { MenuHost, closeMenu } from "../components/Menu";
import { ToastHost, clearNotifications, dismissAllToasts } from "../components/Toast";
import { TooltipHost } from "../components/Tooltip";

/** The hosts hold module-level state (open menus, toasts...), so only one set may be mounted at a time (docs pages render many stories). */
let owner: symbol | undefined;

function Hosts(): JSX.Element {
  const me = Symbol("hosts");
  const mine = owner === undefined;
  if (mine) owner = me;
  onCleanup(() => {
    if (owner !== me) return;
    owner = undefined;
    // that state is module-level: without this an open dialog / menu / toast follows the user to the next story
    // (popups and tooltips are owned by their component and go away with it)
    closeAllDialogs();
    closeMenu();
    dismissAllToasts();
    clearNotifications();
  });
  return (
    <Show when={mine}>
      <MenuHost />
      <DialogHost />
      <ToastHost />
      <TooltipHost />
    </Show>
  );
}

/**
 * Decorator for every DeepGit story: mounts DialogHost, MenuHost, ToastHost and TooltipHost (as the app shell does),
 * so the imperative APIs (`openDialog`, `openMenu`, `toast`, `tip`) work.
 */
export const withHosts: Decorator = (Story) => (
  <>
    <Story />
    <Hosts />
  </>
);

/** True on an autodocs page: overlays are portals over the whole page there, so stories do not open them on load. */
export const isDocs = (ctx: { viewMode?: string }) => ctx.viewMode === "docs";

/**
 * Play function for stories that show an overlay: clicks the first button of the canvas so the overlay is open on load.
 * Skipped on docs pages, where a modal, menu or toast would cover the page; press the button there instead.
 */
export const openFirstButton = async ({ canvasElement, viewMode }: { canvasElement: HTMLElement; viewMode?: string }) => {
  if (isDocs({ viewMode })) return;
  await new Promise((r) => setTimeout(r, 50));
  canvasElement.querySelector<HTMLButtonElement>("button")?.click();
};
