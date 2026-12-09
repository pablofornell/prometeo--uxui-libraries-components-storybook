/** LibraryGrid (every registered library) and LibraryHeader (hero of a library Overview page). */
import type { CSSProperties, ReactNode } from 'react';
import { Badge, Copyable, Empty, cx, h } from './ui.ts';
import {
  frameworkLabel,
  getLibraries,
  libraryStats,
  navProps,
  sourceHref,
  useStoryIndex,
  type Library,
  type LibraryStats,
} from './data.ts';

const accentStyle = (lib: Library) => ({ '--lib-accent': lib.uulcs.accent }) as CSSProperties;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function FrameworkPath({ lib }: { lib: Library }) {
  const from = frameworkLabel(lib.uulcs.originalFramework);
  const to = frameworkLabel(lib.uulcs.framework);
  if (from === to) return h(Badge, null, to);
  return h(Badge, null, from, h('span', { className: 'uu-arrow', 'aria-label': 'ported to' }, '→'), to);
}

function repoName(repo: string) {
  return repo.replace(/^https?:\/\/(www\.)?/, '').replace(/\.git$/, '').replace(/^github\.com\//, '');
}

function LibraryCard({ lib, stats, loading }: { lib: Library; stats: LibraryStats; loading: boolean }) {
  const nav = navProps(stats.entryId, stats.entryViewMode);
  const count = (n: number, one: string, many?: string) => (loading ? '…' : plural(n, one, many));
  return h(
    'a',
    { className: cx('uu-card', 'uu-libcard', !stats.entryId && 'is-disabled'), style: accentStyle(lib), ...nav },
    h(
      'div',
      { className: 'uu-libcard__top' },
      h('span', { className: 'uu-libcard__dot', 'aria-hidden': true }, lib.uulcs.displayName.slice(0, 1)),
      h(
        'div',
        { className: 'uu-libcard__id' },
        h('div', { className: 'uu-libcard__name' }, lib.uulcs.displayName),
        h('div', { className: 'uu-libcard__pkg' }, lib.name, h('span', null, ` v${lib.version}`)),
      ),
      h('span', { className: 'uu-libcard__go', 'aria-hidden': true }, '↗'),
    ),
    h('p', { className: 'uu-libcard__desc' }, lib.description || 'No description yet.'),
    h(
      'div',
      { className: 'uu-libcard__meta' },
      h(FrameworkPath, { lib }),
      lib.uulcs.source.repo && h(Badge, null, repoName(lib.uulcs.source.repo)),
    ),
    h(
      'div',
      { className: 'uu-libcard__stats' },
      h('span', null, h('strong', null, count(stats.components, 'component'))),
      h('span', null, count(stats.stories, 'story', 'stories')),
      h('span', null, loading ? '…' : plural(stats.groups.length, 'group')),
    ),
  );
}

/** Cards for every library under `libraries/`. Counts come from the Storybook index at runtime. */
export function LibraryGrid(props: { libraries?: Library[] }) {
  const libs = props.libraries ?? getLibraries();
  const index = useStoryIndex();
  if (!libs.length) {
    return h(
      'div',
      { className: 'uu sb-unstyled' },
      h(Empty, null, 'No libraries yet. Create one with ', h('code', null, 'npm run new:library -- <id>'), '.'),
    );
  }
  return h(
    'div',
    { className: 'uu sb-unstyled uu-libgrid' },
    libs.map((lib) => h(LibraryCard, { key: lib.id, lib, stats: libraryStats(lib, index), loading: !index })),
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return h('div', { className: 'uu-fact' }, h('dt', null, label), h('dd', null, children));
}

/** Hero of a library Overview page. `id` is the folder name under `libraries/`. */
export function LibraryHeader(props: { id: string; children?: ReactNode }) {
  const lib = getLibraries().find((l) => l.id === props.id);
  const index = useStoryIndex();
  if (!lib) {
    return h('div', { className: 'uu sb-unstyled' }, h(Empty, null, `No library "${props.id}" under libraries/.`));
  }
  const stats = libraryStats(lib, index);
  const { source } = lib.uulcs;
  const href = sourceHref(source);
  return h(
    'header',
    { className: 'uu sb-unstyled uu-libhero', style: accentStyle(lib) },
    h('div', { className: 'uu-eyebrow' }, 'Library'),
    h('h1', { className: 'uu-libhero__title' }, lib.uulcs.displayName),
    h('p', { className: 'uu-libhero__lead' }, props.children ?? lib.description),
    h(
      'div',
      { className: 'uu-libhero__badges' },
      h(FrameworkPath, { lib }),
      h(Badge, null, `v${lib.version}`),
      index && h(Badge, { tone: 'lib' }, plural(stats.components, 'component')),
      index && h(Badge, null, plural(stats.stories, 'story', 'stories')),
    ),
    h(
      'dl',
      { className: 'uu-facts' },
      h(Fact, { label: 'Package' }, h(Copyable, { text: lib.name })),
      h(Fact, { label: 'Scope' }, h(Copyable, { text: `html.lib-${lib.id}` })),
      h(
        Fact,
        { label: 'Source' },
        source.repo
          ? href
            ? h('a', { className: 'uu-link', href, target: '_blank', rel: 'noreferrer' }, repoName(source.repo))
            : h('span', null, repoName(source.repo))
          : h('span', { className: 'uu-dim' }, 'Not set'),
        source.path && h('span', { className: 'uu-dim' }, ` / ${source.path}`),
      ),
      h(
        Fact,
        { label: 'Commit' },
        source.commit ? h(Copyable, { text: source.commit.slice(0, 7), copy: source.commit }) : h('span', { className: 'uu-dim' }, 'Not pinned'),
      ),
    ),
    stats.groups.length > 0 &&
      h(
        'div',
        { className: 'uu-libhero__groups' },
        h('span', { className: 'uu-dim' }, 'Groups'),
        stats.groups.map((g) => h('span', { key: g, className: 'uu-chip' }, g)),
      ),
  );
}

/** Every component of a library, by group, linked to its docs page (or first story). From the Storybook index. */
export function ComponentList(props: { id: string }) {
  const lib = getLibraries().find((l) => l.id === props.id);
  const index = useStoryIndex();
  if (!lib) return h('div', { className: 'uu sb-unstyled' }, h(Empty, null, `No library "${props.id}" under libraries/.`));
  if (!index) return h('div', { className: 'uu sb-unstyled' }, h(Empty, null, 'Loading the index…'));
  const byTitle = new Map<string, { title: string; target?: { id: string; type: 'docs' | 'story' }; stories: number }>();
  for (const e of Object.values(index)) {
    if (!e.importPath.includes(`libraries/${lib.id}/src/`)) continue;
    const item = byTitle.get(e.title) ?? { title: e.title, stories: 0 };
    if (e.type === 'docs') item.target = { id: e.id, type: 'docs' };
    else {
      item.stories++;
      item.target ??= { id: e.id, type: 'story' };
    }
    byTitle.set(e.title, item);
  }
  type Item = typeof byTitle extends Map<string, infer V> ? V : never;
  const groups = new Map<string, Item[]>();
  for (const item of byTitle.values()) {
    if (!item.stories) continue;
    const parts = item.title.split('/');
    const group = parts.length > 2 ? parts.slice(1, -1).join(' / ') : 'Components';
    groups.set(group, [...(groups.get(group) ?? []), item]);
  }
  if (!groups.size) return h('div', { className: 'uu sb-unstyled' }, h(Empty, null, 'No component stories yet.'));
  const sorted = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  return h(
    'div',
    { className: 'uu sb-unstyled uu-complist', style: accentStyle(lib) },
    sorted.map(([group, items]) =>
      h(
        'section',
        { key: group, className: 'uu-complist__group' },
        h('div', { className: 'uu-complist__head' }, group, h('span', { className: 'uu-count' }, items.length)),
        h(
          'div',
          { className: 'uu-complist__items' },
          items
            .sort((a, b) => a.title.localeCompare(b.title))
            .map((it) =>
              h(
                'a',
                { key: it.title, className: 'uu-compitem', ...navProps(it.target?.id, it.target?.type) },
                h('span', { className: 'uu-compitem__name' }, it.title.split('/').pop()),
                h('span', { className: 'uu-compitem__n' }, plural(it.stories, 'story', 'stories')),
              ),
            ),
        ),
      ),
    ),
  );
}
