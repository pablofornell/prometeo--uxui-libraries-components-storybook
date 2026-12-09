/** Page-level blocks for the UULCS docs: Hero, Steps, Architecture, Commands, LinkCards, PageHeader. */
import type { CSSProperties, ReactNode } from 'react';
import { Copyable, LogoMark, h } from './ui.ts';
import { docsId, getLibraries, navProps } from './data.ts';

/** Welcome hero. */
export function Hero(props: { eyebrow?: string; title: ReactNode; children?: ReactNode; actions?: { label: string; to: string; primary?: boolean }[] }) {
  return h(
    'header',
    { className: 'uu sb-unstyled uu-hero' },
    h('div', { className: 'uu-hero__glow', 'aria-hidden': true }),
    h('div', { className: 'uu-hero__grid', 'aria-hidden': true }),
    h(
      'div',
      { className: 'uu-hero__body' },
      h('div', { className: 'uu-hero__brand' }, h(LogoMark, { size: 44 }), props.eyebrow && h('span', { className: 'uu-eyebrow' }, props.eyebrow)),
      h('h1', { className: 'uu-hero__title' }, props.title),
      props.children && h('div', { className: 'uu-hero__lead' }, props.children),
      props.actions?.length &&
        h(
          'div',
          { className: 'uu-hero__actions' },
          props.actions.map((a) =>
            h('a', { key: a.to, className: a.primary ? 'uu-btn uu-btn--primary' : 'uu-btn', ...navProps(docsId(a.to)) }, a.label),
          ),
        ),
    ),
  );
}

/** Compact header for guide pages. */
export function PageHeader(props: { eyebrow: string; title: string; children?: ReactNode }) {
  return h(
    'header',
    { className: 'uu sb-unstyled uu-pagehead' },
    h('div', { className: 'uu-eyebrow' }, props.eyebrow),
    h('h1', { className: 'uu-pagehead__title' }, props.title),
    props.children && h('div', { className: 'uu-pagehead__lead' }, props.children),
  );
}

/** Numbered horizontal steps. */
export function Steps(props: { items: { title: string; body: ReactNode; code?: string }[] }) {
  return h(
    'ol',
    { className: 'uu sb-unstyled uu-steps', style: { '--n': props.items.length } as CSSProperties },
    props.items.map((s, i) =>
      h(
        'li',
        { key: s.title, className: 'uu-step' },
        h('span', { className: 'uu-step__n' }, String(i + 1).padStart(2, '0')),
        h('div', { className: 'uu-step__title' }, s.title),
        h('div', { className: 'uu-step__body' }, s.body),
        s.code && h('code', { className: 'uu-step__code' }, s.code),
      ),
    ),
  );
}

/** Copyable shell commands with a short explanation each. */
export function Commands(props: { items: { cmd: string; note: ReactNode }[] }) {
  return h(
    'div',
    { className: 'uu sb-unstyled uu-cmds' },
    props.items.map((c) =>
      h(
        'div',
        { key: c.cmd, className: 'uu-cmd' },
        h('span', { className: 'uu-cmd__prompt', 'aria-hidden': true }, '$'),
        h(Copyable, { text: c.cmd, className: 'uu-cmd__text' }),
        h('span', { className: 'uu-cmd__note' }, c.note),
      ),
    ),
  );
}

/** Cards linking to docs pages by title, e.g. "Guides/Conventions". */
export function LinkCards(props: { items: { to: string; title: string; body: ReactNode }[] }) {
  return h(
    'div',
    { className: 'uu sb-unstyled uu-links' },
    props.items.map((l) =>
      h(
        'a',
        { key: l.to, className: 'uu-card uu-linkcard', ...navProps(docsId(l.to)) },
        h('div', { className: 'uu-linkcard__title' }, l.title, h('span', { 'aria-hidden': true }, '→')),
        h('div', { className: 'uu-linkcard__body' }, l.body),
      ),
    ),
  );
}

/**
 * How UULCS fits together: libraries on disk -> build-time scope -> one Storybook.
 * Pure SVG; colors come from the --uu-* variables so it follows light/dark.
 */
export function Architecture() {
  const libs = getLibraries();
  const items = libs.length ? libs.slice(0, 5).map((l) => ({ id: l.id, accent: l.uulcs.accent })) : [{ id: '<id>', accent: undefined }];
  const rowH = 32;
  const gap = 10;
  const top = 60;
  const listH = items.length * (rowH + gap) - gap;
  // Column 3 needs 88px above the middle line below its label (y 28): keep mid >= 140.
  const mid = Math.max(top + listH / 2, 140);
  const H = Math.max(top + listH + 28, mid + 104);
  const rowY = (i: number) => top + i * (rowH + gap);
  const box = (x: number, y: number, w: number, hgt: number, cls = 'uu-arch__box') => h('rect', { x, y, width: w, height: hgt, rx: 10, className: cls });
  const text = (x: number, y: number, s: string, cls = 'uu-arch__t') => h('text', { x, y, className: cls }, s);
  const wire = (x1: number, y1: number, x2: number, y2: number, key?: string) =>
    h('path', { key, d: `M${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`, className: 'uu-arch__wire', markerEnd: 'url(#uu-arrow)' });
  return h(
    'figure',
    { className: 'uu sb-unstyled uu-arch' },
    h(
      'svg',
      { viewBox: `0 0 820 ${H}`, role: 'img', 'aria-label': 'Libraries are scoped at build time, then rendered by one Storybook' },
      h(
        'defs',
        null,
        h('marker', { id: 'uu-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, h('path', { d: 'M0 0L10 5L0 10z', className: 'uu-arch__head' })),
      ),
      // 1 · libraries on disk
      text(8, 28, '1 · libraries/', 'uu-arch__label'),
      box(0, 44, 216, listH + 32, 'uu-arch__group'),
      items.map((it, i) =>
        h(
          'g',
          { key: it.id },
          box(16, rowY(i), 184, rowH),
          h('circle', { cx: 34, cy: rowY(i) + rowH / 2, r: 4, className: 'uu-arch__dot', style: it.accent ? { fill: it.accent } : undefined }),
          text(48, rowY(i) + 20, `${it.id}/`),
        ),
      ),
      // 2 · build-time scope
      text(290, 28, '2 · build: Vite + PostCSS', 'uu-arch__label'),
      box(282, mid - 54, 260, 108, 'uu-arch__box uu-arch__box--accent'),
      text(302, mid - 22, 'scope-css.ts', 'uu-arch__t uu-arch__t--strong'),
      text(302, mid + 4, ':root → html.lib-<id>'),
      text(302, mid + 28, '.btn  → html.lib-<id> .btn'),
      // 3 · runtime
      text(612, 28, '3 · Storybook', 'uu-arch__label'),
      box(604, mid - 88, 216, 76),
      text(622, mid - 58, 'withLibrary decorator', 'uu-arch__t uu-arch__t--strong'),
      text(622, mid - 32, '<html class="lib-<id>">'),
      box(604, mid + 12, 216, 76),
      text(622, mid + 42, 'Stories + docs', 'uu-arch__t uu-arch__t--strong'),
      text(622, mid + 68, 'toolbar → data-theme'),
      items.map((it, i) => wire(200, rowY(i) + rowH / 2, 280, mid, it.id)),
      wire(542, mid, 602, mid - 50),
      wire(542, mid, 602, mid + 50),
    ),
  );
}

/** Inline `code` spans in a plain string (MDX here has no GFM, so tables are a block). */
function inline(cell: ReactNode): ReactNode {
  if (typeof cell !== 'string') return cell;
  return cell.split(/(`[^`]+`)/g).map((part, i) => (part.startsWith('`') && part.endsWith('`') && part.length > 1 ? h('code', { key: i }, part.slice(1, -1)) : part));
}

/** A compact two-or-more column reference table. Cells are strings (with `code`) or nodes. */
export function SpecTable(props: { head: string[]; rows: ReactNode[][] }) {
  return h(
    'div',
    { className: 'uu sb-unstyled uu-spec' },
    h(
      'table',
      null,
      h('thead', null, h('tr', null, props.head.map((c) => h('th', { key: c }, c)))),
      h(
        'tbody',
        null,
        props.rows.map((r, i) => h('tr', { key: i }, r.map((c, j) => h('td', { key: j }, inline(c))))),
      ),
    ),
  );
}
