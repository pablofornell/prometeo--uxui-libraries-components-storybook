/**
 * Data for the doc blocks: the library registry (package.json manifests, `../libraries.ts`) joined with
 * the Storybook index (which stories and docs exist). Pure helpers are exported for tests.
 */
import { useEffect, useState } from 'react';
import { addons } from 'storybook/preview-api';
import { SELECT_STORY } from 'storybook/internal/core-events';
import { getLibraries, type Library } from '../libraries.ts';
import { libraryIdFromPath } from '../library-path.ts';

export type { Library };
export { getLibraries };

export interface IndexEntry {
  id: string;
  title: string;
  name: string;
  type: 'story' | 'docs';
  importPath: string;
  tags?: string[];
}
export type StoryIndex = Record<string, IndexEntry>;

export interface LibraryStats {
  components: number;
  stories: number;
  groups: string[];
  /** Docs id of `<DisplayName>/Overview`, else the library's first entry. */
  entryId?: string;
  entryViewMode?: 'docs' | 'story';
}

/** Count what a library ships, from the index. Components = distinct story titles. */
export function libraryStats(lib: Pick<Library, 'id' | 'uulcs'>, index: StoryIndex | null | undefined): LibraryStats {
  const entries = Object.values(index ?? {}).filter((e) => libraryIdFromPath(e.importPath) === lib.id);
  const stories = entries.filter((e) => e.type === 'story');
  const titles = new Set(stories.map((e) => e.title));
  const groups = new Set<string>();
  for (const t of titles) {
    const parts = t.split('/');
    if (parts.length > 2) groups.add(parts[1]);
  }
  const overview =
    entries.find((e) => e.type === 'docs' && e.title === `${lib.uulcs.displayName}/Overview`) ??
    entries.find((e) => e.type === 'docs' && !e.tags?.includes('autodocs')) ??
    entries[0];
  return {
    components: titles.size,
    stories: stories.length,
    groups: [...groups].sort((a, b) => a.localeCompare(b)),
    entryId: overview?.id,
    entryViewMode: overview?.type,
  };
}

/** Storybook's id sanitizer (title part -> id part). */
export const sanitize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');

/** Docs id of an MDX page from its title, e.g. "Guides/Theming & scoping" -> "guides-theming-scoping--docs". */
export const docsId = (title: string) => `${title.split('/').map(sanitize).join('-')}--docs`;

function readPreviewIndex(): StoryIndex | null {
  const store = (globalThis as any).__STORYBOOK_PREVIEW__?.storyStore;
  return store?.storyIndex?.entries ?? null;
}

/** The Storybook index, read from the preview store (sync) or `index.json` (fallback). */
export function useStoryIndex(): StoryIndex | null {
  const [index, setIndex] = useState<StoryIndex | null>(readPreviewIndex);
  useEffect(() => {
    if (index) return;
    let alive = true;
    fetch('./index.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => alive && j?.entries && setIndex(j.entries))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [index]);
  return index;
}

/** Link props that navigate the manager in place (fallback: a normal top-level link). */
export function navProps(id: string | undefined, viewMode: 'docs' | 'story' = 'docs') {
  if (!id) return {};
  return {
    href: `./?path=/${viewMode}/${id}`,
    target: '_top',
    onClick: (e: { preventDefault(): void; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; button: number }) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      addons.getChannel().emit(SELECT_STORY, { storyId: id, viewMode });
    },
  };
}

export const frameworkLabel = (f: string) =>
  ({ solid: 'SolidJS', leptos: 'Leptos', react: 'React', vue: 'Vue', svelte: 'Svelte', html: 'HTML' })[f.toLowerCase()] ?? f;

/** Link to the source repo at the pinned commit, when the repo is a URL. */
export function sourceHref(source: Library['uulcs']['source']): string | undefined {
  const repo = source.repo.replace(/\.git$/, '');
  if (!/^https?:\/\//.test(repo)) return undefined;
  if (!source.commit) return repo;
  return `${repo}/tree/${source.commit}${source.path ? `/${source.path.replace(/^\/+/, '')}` : ''}`;
}

/** The `lib-<id>` class and `data-theme` on <html>, kept in sync by the preview decorator. */
export function readHtmlScope(): { id?: string; theme: 'dark' | 'light' } {
  const root = document.documentElement;
  const cls = [...root.classList].find((c) => c.startsWith('lib-'));
  return { id: cls?.slice(4), theme: root.getAttribute('data-theme') === 'light' ? 'light' : 'dark' };
}

export function useHtmlScope() {
  const [scope, setScope] = useState(readHtmlScope);
  useEffect(() => {
    const obs = new MutationObserver(() =>
      setScope((prev) => {
        const next = readHtmlScope();
        return next.id === prev.id && next.theme === prev.theme ? prev : next;
      }),
    );
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => obs.disconnect();
  }, []);
  return scope;
}
