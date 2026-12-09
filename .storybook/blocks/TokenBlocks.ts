/**
 * Token doc blocks: TokenTable, ColorSwatches, TypeScale, SpacingScale.
 * All read CSS custom properties at runtime from the library scope (see css-vars.ts) and accept
 * `library` (defaults to the `lib-<id>` on <html>) plus filters: `prefix`, `include`, `exclude`.
 */
import { useMemo, useState, type CSSProperties } from 'react';
import { Copyable, Empty, cx, h } from './ui.ts';
import {
  filterTokens,
  isColor,
  isFontFamily,
  isLength,
  resolveValue,
  useLibraryTokens,
  valueOf,
  type TokenFilter,
  type TokenMap,
  type TokenRow,
} from './css-vars.ts';

export interface TokenBlockProps extends TokenFilter {
  /** Library id (folder under libraries/). Default: the library of the current page. */
  library?: string;
  /** Heading above the block. */
  title?: string;
}

type Theme = 'dark' | 'light';
const THEMES: Theme[] = ['dark', 'light'];

function useRows(props: TokenBlockProps, keep?: (row: TokenRow, resolved: string) => boolean) {
  const { id, theme, tokens, active } = useLibraryTokens(props.library);
  const rows = useMemo(() => {
    const all = filterTokens([...tokens.values()], props);
    return keep ? all.filter((r) => keep(r, resolveValue(valueOf(r, theme), theme, tokens))) : all;
  }, [tokens, theme, props.prefix, props.include, props.exclude]);
  return { id, theme, tokens, rows, active };
}

function Frame(props: { title?: string; count?: number; tools?: unknown; children: unknown; className?: string }) {
  return h(
    'section',
    { className: cx('uu sb-unstyled uu-block', props.className) },
    (props.title || props.tools) &&
      h(
        'div',
        { className: 'uu-block__head' },
        h(
          'div',
          { className: 'uu-block__title' },
          props.title,
          props.count !== undefined && h('span', { className: 'uu-count' }, props.count),
        ),
        props.tools as never,
      ),
    props.children as never,
  );
}

function emptyMessage(id: string | undefined, f: TokenFilter) {
  if (!id) return 'No library on this page. Pass library="<id>".';
  const p = f.prefix ? ` with prefix ${[f.prefix].flat().join(', ')}` : '';
  const m = f.include || f.exclude ? ' matching the filter' : '';
  return `No tokens${p}${m} in html.lib-${id}.`;
}

const Swatch = (props: { color: string; size?: 's' | 'm' }) =>
  h('span', { className: cx('uu-swatch', props.size === 's' && 'uu-swatch--s'), style: { '--c': props.color } as CSSProperties });

function ValueCell(props: { row: TokenRow; theme: Theme; tokens: TokenMap; current: boolean }) {
  const raw = valueOf(props.row, props.theme);
  if (!raw) return h('td', { className: cx('uu-td-val', props.current && 'is-current') }, h('span', { className: 'uu-dim' }, '—'));
  const resolved = resolveValue(raw, props.theme, props.tokens);
  return h(
    'td',
    { className: cx('uu-td-val', props.current && 'is-current') },
    h(
      'div',
      { className: 'uu-val' },
      isColor(resolved) && h(Swatch, { color: resolved, size: 's' }),
      h('code', { title: resolved !== raw ? `${raw} → ${resolved}` : raw }, raw),
    ),
    resolved !== raw && h('div', { className: 'uu-val__resolved' }, resolved),
  );
}

/** Every matching token with its dark and light value (or one value when it does not vary). */
export function TokenTable(props: TokenBlockProps & { /** Show a search field above this many rows. */ searchFrom?: number }) {
  const { id, theme, tokens, rows } = useRows(props);
  const [q, setQ] = useState('');
  const themed = rows.some((r) => r.dark !== undefined || r.light !== undefined);
  const shown = q ? rows.filter((r) => r.name.includes(q.trim())) : rows;
  const search =
    rows.length >= (props.searchFrom ?? 12) &&
    h('input', {
      className: 'uu-search',
      type: 'search',
      placeholder: `Filter ${rows.length} tokens`,
      'aria-label': 'Filter tokens',
      value: q,
      onChange: (e: { target: { value: string } }) => setQ(e.target.value),
    });
  if (!rows.length) return h(Frame, { title: props.title }, h(Empty, null, emptyMessage(id, props)));
  return h(
    Frame,
    { title: props.title ?? 'Tokens', count: rows.length, tools: search },
    h(
      'div',
      { className: 'uu-tablewrap' },
      h(
        'table',
        { className: 'uu-table' },
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            h('th', null, 'Token'),
            themed
              ? THEMES.map((t) => h('th', { key: t, className: cx(t === theme && 'is-current') }, t === 'dark' ? 'Dark' : 'Light'))
              : h('th', null, 'Value'),
          ),
        ),
        h(
          'tbody',
          null,
          shown.map((row) =>
            h(
              'tr',
              { key: row.name },
              h('td', { className: 'uu-td-name' }, h(Copyable, { text: row.name, copy: `var(${row.name})` })),
              themed
                ? THEMES.map((t) => h(ValueCell, { key: t, row, theme: t, tokens, current: t === theme }))
                : h(ValueCell, { row, theme, tokens, current: false }),
            ),
          ),
          !shown.length && h('tr', null, h('td', { colSpan: 3, className: 'uu-dim' }, `No token contains "${q}".`)),
        ),
      ),
    ),
  );
}

/** Color tokens as swatches; each swatch shows the dark and light value side by side. */
export function ColorSwatches(props: TokenBlockProps) {
  const { id, theme, tokens, rows } = useRows(props, (_r, v) => isColor(v));
  if (!rows.length) return h(Frame, { title: props.title }, h(Empty, null, emptyMessage(id, props)));
  return h(
    Frame,
    { title: props.title ?? 'Colors', count: rows.length },
    h(
      'div',
      { className: 'uu-swatches' },
      rows.map((row) => {
        const values = THEMES.map((t) => ({ t, v: resolveValue(valueOf(row, t), t, tokens) }));
        const same = values[0].v === values[1].v;
        return h(
          'div',
          { key: row.name, className: 'uu-colorcard' },
          h(
            'div',
            { className: 'uu-colorcard__chip' },
            (same ? values.slice(0, 1) : values).map(({ t, v }) =>
              h('span', {
                key: t,
                className: cx('uu-colorcard__half', !same && t === theme && 'is-current'),
                style: { '--c': v } as CSSProperties,
                title: same ? v : `${t}: ${v}`,
              }),
            ),
          ),
          h(Copyable, { text: row.name, copy: `var(${row.name})`, className: 'uu-colorcard__name' }),
          h(
            'div',
            { className: 'uu-colorcard__vals' },
            same ? h('code', null, values[0].v) : values.map(({ t, v }) => h('code', { key: t, title: t }, h('i', null, t[0].toUpperCase()), v)),
          ),
        );
      }),
    ),
  );
}

/** Font families and font sizes, rendered with the resolved values of the active theme. */
export function TypeScale(props: TokenBlockProps & { /** Sample text. */ sample?: string; /** Token used as family for the size samples. */ fontFamily?: string }) {
  const { id, theme, tokens, rows } = useRows(props, (r, v) => isFontFamily(r.name, v) || (isLength(v) && /size|text|fs|font/.test(r.name)));
  const resolve = (r: TokenRow) => resolveValue(valueOf(r, theme), theme, tokens);
  const families = rows.filter((r) => isFontFamily(r.name, resolve(r)));
  const sizes = rows.filter((r) => !families.includes(r)).sort((a, b) => px(resolve(b)) - px(resolve(a)));
  const famRow = props.fontFamily ? tokens.get(props.fontFamily) : families[0];
  const family = famRow ? resolve(famRow) : undefined;
  const sample = props.sample ?? 'Ship the component, not the app.';
  if (!rows.length) return h(Frame, { title: props.title }, h(Empty, null, emptyMessage(id, props)));
  return h(
    Frame,
    { title: props.title ?? 'Typography', count: rows.length },
    families.map((r) =>
      h(
        'div',
        { key: r.name, className: 'uu-typerow uu-typerow--family' },
        h('div', { className: 'uu-typerow__meta' }, h(Copyable, { text: r.name, copy: `var(${r.name})` }), h('code', { className: 'uu-dim' }, resolve(r))),
        h('div', { className: 'uu-typerow__sample', style: { fontFamily: resolve(r) } }, 'Aa Bb Cc 0123 — ', sample),
      ),
    ),
    sizes.map((r) =>
      h(
        'div',
        { key: r.name, className: 'uu-typerow' },
        h('div', { className: 'uu-typerow__meta' }, h(Copyable, { text: r.name, copy: `var(${r.name})` }), h('code', { className: 'uu-dim' }, resolve(r))),
        h('div', { className: 'uu-typerow__sample', style: { fontSize: resolve(r), fontFamily: family } }, sample),
      ),
    ),
  );
}

/** Length tokens (spacing, sizes, radii) as bars; tokens named *radius* render as corners. */
export function SpacingScale(props: TokenBlockProps) {
  const { id, theme, tokens, rows } = useRows(props, (_r, v) => isLength(v));
  const resolve = (r: TokenRow) => resolveValue(valueOf(r, theme), theme, tokens);
  if (!rows.length) return h(Frame, { title: props.title }, h(Empty, null, emptyMessage(id, props)));
  return h(
    Frame,
    { title: props.title ?? 'Spacing', count: rows.length },
    h(
      'div',
      { className: 'uu-scale' },
      rows.map((r) => {
        const v = resolve(r);
        const radius = /radius|rounded/.test(r.name);
        return h(
          'div',
          { key: r.name, className: 'uu-scale__row' },
          h(Copyable, { text: r.name, copy: `var(${r.name})` }),
          h('code', { className: 'uu-scale__val' }, v),
          h(
            'div',
            { className: 'uu-scale__viz' },
            radius
              ? h('span', { className: 'uu-scale__corner', style: { borderTopLeftRadius: v } })
              : h('span', { className: 'uu-scale__bar', style: { width: `min(${v}, 100%)` } }),
          ),
        );
      }),
    ),
  );
}

/** Best-effort px value for sorting (rem/em = 16px). */
function px(v: string): number {
  const m = v.match(/^(-?[\d.]+)(px|rem|em)?$/);
  if (!m) return 0;
  return parseFloat(m[1]) * (m[2] === 'rem' || m[2] === 'em' ? 16 : 1);
}
