/**
 * Storybook decorator for components that focus a field on mount (FindBar, ColumnSearchBar, ValueEditor, as in
 * the app). On a docs page every story mounts at once and each focus would scroll the page down to its story.
 * While such a story mounts on a docs page (inline, or in its own frame with `docs.story.inline: false`), focus
 * calls get `preventScroll`: the field still takes the focus, the page stays where it is. Canvas mode is untouched.
 * Stories only.
 */
import type { Decorator } from "storybook-solidjs-vite";

function onDocsPage(viewMode: string): boolean {
  if (viewMode === "docs") return true;
  try {
    return window.parent !== window && !!window.parent.document.querySelector(".sbdocs");
  } catch {
    return false; // cross-origin parent
  }
}

let depth = 0;
const nativeFocus = HTMLElement.prototype.focus;

export const keepDocsScroll: Decorator = (Story, context) => {
  if (!onDocsPage(context.viewMode)) return <Story />;
  // the components focus in onMount, before the next frame; restore the native focus then
  if (depth++ === 0) {
    HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
      nativeFocus.call(this, { ...options, preventScroll: true });
    };
  }
  requestAnimationFrame(() => {
    if (--depth === 0) HTMLElement.prototype.focus = nativeFocus;
  });
  return <Story />;
};
