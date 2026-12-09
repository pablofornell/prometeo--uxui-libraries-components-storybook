import { describe, expect, it } from 'vitest';
import { classifySelector, collectTokens, filterTokens, isColor, isLength, resolveValue, splitSelectors, type RuleLike } from './css-vars.ts';
import { docsId, libraryStats, sourceHref, type StoryIndex } from './data.ts';

const style = (decl: Record<string, string>): RuleLike['style'] => {
  const keys = Object.keys(decl);
  return Object.assign([...keys], { getPropertyValue: (p: string) => decl[p] ?? '' }) as unknown as RuleLike['style'];
};
const rule = (selectorText: string, decl: Record<string, string>): RuleLike => ({ selectorText, style: style(decl) });

describe('classifySelector', () => {
  it('maps scoped roots to theme buckets', () => {
    expect(classifySelector('html.lib-acme', 'acme')).toBe('base');
    expect(classifySelector('html.lib-acme[data-theme="dark"]', 'acme')).toBe('dark');
    expect(classifySelector("html.lib-acme[data-theme='light']", 'acme')).toBe('light');
    expect(classifySelector('html.lib-acme[data-theme=light]', 'acme')).toBe('light');
    expect(classifySelector('html.lib-acme body', 'acme')).toBe('base');
  });
  it('ignores other libraries, other attributes and descendants', () => {
    expect(classifySelector('html.lib-other', 'acme')).toBeNull();
    expect(classifySelector('html.lib-acme-x', 'acme')).toBeNull();
    expect(classifySelector('html.lib-acme[data-compact]', 'acme')).toBeNull();
    expect(classifySelector('html.lib-acme .btn', 'acme')).toBeNull();
    expect(classifySelector('html.lib-acme :host', 'acme')).toBeNull();
  });
});

describe('collectTokens', () => {
  const rules: RuleLike[] = [
    rule('html.lib-acme, html.lib-acme :host', { '--space-2': '8px', color: 'red' }),
    rule('html.lib-acme[data-theme="dark"]', { '--bg': '#000', '--fg': 'var(--white)', '--white': '#fff' }),
    { cssRules: [rule('html.lib-acme[data-theme="light"]', { '--bg': '#fff', '--fg': '#111' })] }, // @layer
    { media: { mediaText: 'print' }, cssRules: [rule('html.lib-acme', { '--print': '1' })] },
    rule('html.lib-other', { '--bg': 'blue' }),
  ];
  const map = collectTokens(rules, 'acme', (q) => q !== 'print');

  it('collects base, dark and light values, skipping other scopes and non-matching media', () => {
    expect([...map.keys()]).toEqual(['--space-2', '--bg', '--fg', '--white']);
    expect(map.get('--bg')).toEqual({ name: '--bg', dark: '#000', light: '#fff' });
    expect(map.get('--space-2')).toEqual({ name: '--space-2', base: '8px' });
  });
  it('resolves var() per theme, with fallbacks', () => {
    expect(resolveValue('var(--fg)', 'dark', map)).toBe('#fff');
    expect(resolveValue('var(--fg)', 'light', map)).toBe('#111');
    expect(resolveValue('var(--nope, var(--bg))', 'light', map)).toBe('#fff');
    expect(resolveValue('calc(var(--space-2) * 2)', 'dark', map)).toBe('calc(8px * 2)');
  });
  it('filters by prefix / include / exclude', () => {
    const rows = [...map.values()];
    expect(filterTokens(rows, { prefix: '--b' }).map((r) => r.name)).toEqual(['--bg']);
    expect(filterTokens(rows, { prefix: ['--bg', '--fg'] }).length).toBe(2);
    expect(filterTokens(rows, { include: /g$/, exclude: /^--b/ }).map((r) => r.name)).toEqual(['--fg']);
  });
});

describe('value kinds', () => {
  it('detects colors and lengths', () => {
    expect(isColor('#ff7a45')).toBe(true);
    expect(isColor('oklch(0.7 0.1 40)')).toBe(true);
    expect(isColor('var(--x)')).toBe(false);
    expect(isColor('12px')).toBe(false);
    expect(isLength('12px')).toBe(true);
    expect(isLength('.5rem')).toBe(true);
    expect(isLength('calc(4px * 2)')).toBe(true);
    expect(isLength('#fff')).toBe(false);
  });
  it('splits selector lists on top-level commas', () => {
    expect(splitSelectors('a, :is(b, c), d[x="1,2"]')).toEqual(['a', ':is(b, c)', 'd[x="1,2"]']);
  });
});

describe('registry + index', () => {
  const lib = { id: 'acme', uulcs: { displayName: 'Acme' } } as Parameters<typeof libraryStats>[0];
  const index: StoryIndex = {
    'acme-overview--docs': { id: 'acme-overview--docs', title: 'Acme/Overview', name: 'Docs', type: 'docs', importPath: './libraries/acme/docs/Overview.mdx' },
    'acme-primitives-button--playground': { id: 'acme-primitives-button--playground', title: 'Acme/Primitives/Button', name: 'Playground', type: 'story', importPath: './libraries/acme/src/components/Button/Button.stories.tsx' },
    'acme-primitives-button--secondary': { id: 'acme-primitives-button--secondary', title: 'Acme/Primitives/Button', name: 'Secondary', type: 'story', importPath: './libraries/acme/src/components/Button/Button.stories.tsx' },
    'acme-grid-table--playground': { id: 'acme-grid-table--playground', title: 'Acme/Grid/Table', name: 'Playground', type: 'story', importPath: './libraries/acme/src/grid/Table.stories.tsx' },
    'other-x--a': { id: 'other-x--a', title: 'Other/X', name: 'A', type: 'story', importPath: './libraries/other/src/X.stories.tsx' },
  };
  it('counts components, stories and groups of one library', () => {
    expect(libraryStats(lib, index)).toEqual({ components: 2, stories: 3, groups: ['Grid', 'Primitives'], entryId: 'acme-overview--docs', entryViewMode: 'docs' });
  });
  it('handles an empty index and a library with no entries', () => {
    expect(libraryStats(lib, null)).toMatchObject({ components: 0, stories: 0, entryId: undefined });
  });
  it('builds docs ids like Storybook', () => {
    expect(docsId('Guides/Theming & scoping')).toBe('guides-theming-scoping--docs');
    expect(docsId('Guides/Adding a library')).toBe('guides-adding-a-library--docs');
    expect(docsId('Welcome')).toBe('welcome--docs');
  });
  it('links the source at the pinned commit only for URL repos', () => {
    expect(sourceHref({ repo: 'https://github.com/o/r.git', path: 'src/ui', commit: 'abc' })).toBe('https://github.com/o/r/tree/abc/src/ui');
    expect(sourceHref({ repo: 'prometeo-deepgit', path: '', commit: '' })).toBeUndefined();
  });
});
