import type { Decorator, Preview } from 'storybook-solidjs-vite';
import { addons } from 'storybook/preview-api';
import { DOCS_PREPARED, GLOBALS_UPDATED, SET_GLOBALS } from 'storybook/internal/core-events';
import { libraryIdFromPath } from './libraries.ts';
import { preferredAppearance, uulcsTheme } from './theme/themes.ts';

// Theme tokens of every library, loaded once. Each file is scoped to `html.lib-<id>` (see scope-css.ts),
// so loading them all is safe and no story needs to import its theme.
import.meta.glob('../libraries/*/src/theme/index.css', { eager: true });

/**
 * Put `lib-<id>` (and only that lib-* class) on <html>; no id removes it. When the library changes, what the previous
 * library's code wrote on <html> goes too (inline custom properties, `data-*` flags such as Datum's data-compact):
 * libraries may share a token prefix (Datum and DeepGit both use `--dg-*`).
 */
function applyLibrary(id: string | undefined, theme?: string) {
  const root = document.documentElement;
  const previous = [...root.classList].filter((c) => c.startsWith('lib-'));
  if (previous.length !== 1 || previous[0] !== `lib-${id}`) {
    previous.forEach((c) => root.classList.remove(c));
    root.removeAttribute('style');
    [...root.attributes]
      .filter((a) => a.name.startsWith('data-') && a.name !== 'data-theme')
      .forEach((a) => root.removeAttribute(a.name));
  }
  if (id) root.classList.add(`lib-${id}`);
  if (theme) root.setAttribute('data-theme', theme);
}

/** The parts of Storybook's preview (`window.__STORYBOOK_PREVIEW__`) used here. */
interface PreviewLike {
  storyStoreValue?: { userGlobals?: { get(): { theme?: string } | undefined } };
  onUpdateGlobals?(update: { globals: { theme: string } }): Promise<void>;
}
const previewOf = (w: Window): PreviewLike | undefined => (w as any).__STORYBOOK_PREVIEW__;

/** The Theme global of a frame's own preview store. */
const themeOf = (w: Window) => previewOf(w)?.storyStoreValue?.userGlobals?.get()?.theme;

// The Theme global, tracked from the channel so pages without a decorator (MDX) follow it too.
// The value is read from this frame's own store, never from the event payload: a story that a docs page renders in its
// own iframe (`docs.story.inline: false`) posts its channel events to the docs frame (its parent), and a built preview
// accepts them, so a payload may carry that child's globals (its initial `theme: dark`).
let currentTheme = 'dark';
const onGlobals = () => {
  const theme = themeOf(window);
  if (!theme) return;
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);
};

/**
 * A story iframe inside a docs page has no `globals` in its URL and never hears the manager (which only messages its
 * own iframes), so it would stay on the initial theme. It follows the docs frame instead: on start-up and whenever the
 * docs frame's data-theme changes. Same-origin only; a top-level preview (manager or smoke test) is left alone.
 */
function followDocsFrame() {
  let parent: Window;
  try {
    parent = window.parent;
    if (parent === window || !previewOf(parent)) return;
    void parent.document; // throws when cross-origin (composition)
  } catch {
    return;
  }
  const sync = () => {
    const theme = themeOf(parent) ?? parent.document.documentElement.getAttribute('data-theme');
    if (theme && theme !== themeOf(window)) void previewOf(window)?.onUpdateGlobals?.({ globals: { theme } });
  };
  new MutationObserver(sync).observe(parent.document.documentElement, { attributeFilter: ['data-theme'] });
  return sync;
}

const withLibrary: Decorator = (Story, context) => {
  const id = libraryIdFromPath(context.parameters.fileName) ?? libraryIdFromPath(context.importPath);
  currentTheme = context.globals.theme ?? currentTheme;
  applyLibrary(id, currentTheme);
  return <Story />;
};

// Standalone MDX pages render no story, so no decorator runs: follow them via the docs event.
// The event carries no file name for them, so the path comes from the story index.
const channel = addons.getChannel();
const syncWithDocsFrame = followDocsFrame();
channel.on(SET_GLOBALS, () => {
  // Emitted once this frame's store holds its start-up globals (URL ones included), before the first render.
  syncWithDocsFrame?.();
  onGlobals();
});
channel.on(GLOBALS_UPDATED, onGlobals);
channel.on(DOCS_PREPARED, ({ id }: { id: string }) => {
  const entry = (globalThis as any).__STORYBOOK_PREVIEW__?.storyStore?.storyIndex?.entries?.[id];
  applyLibrary(libraryIdFromPath(entry?.importPath), currentTheme);
});

const preview: Preview = {
  decorators: [withLibrary],
  initialGlobals: { theme: 'dark' },
  globalTypes: {
    theme: {
      description: 'Library theme',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        dynamicTitle: true,
        items: [
          { value: 'dark', title: 'Dark', icon: 'moon' },
          { value: 'light', title: 'Light', icon: 'sun' },
        ],
      },
    },
  },
  parameters: {
    layout: 'centered',
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { test: 'todo' },
    // Docs pages follow the OS appearance, like the manager (manager.ts). Libraries follow the Theme toolbar.
    docs: { theme: uulcsTheme(preferredAppearance()) },
  },
};

export default preview;
