/**
 * Reads a library's CSS custom properties from the live CSSOM.
 *
 * Library CSS is scoped at build time (scope-css.ts), so a token declared as
 * `:root[data-theme="dark"] { --x: … }` lives in the page as `html.lib-<id>[data-theme="dark"] { --x: … }`.
 * Reading the rules (not getComputedStyle) gives the dark AND light values at once, works whatever theme
 * is active, and keeps declaration order. Values that reference other tokens are resolved per theme.
 */
import { useEffect, useMemo, useState } from 'react';
import { useHtmlScope } from './data.ts';

export type ThemeKey = 'base' | 'dark' | 'light';
export interface TokenRow {
  name: string;
  base?: string;
  dark?: string;
  light?: string;
}
export type TokenMap = Map<string, TokenRow>;

/** Minimal shape of the CSSOM rules we walk (lets tests pass plain objects). */
export interface RuleLike {
  selectorText?: string;
  style?: { length: number; [i: number]: string; getPropertyValue(p: string): string };
  cssRules?: ArrayLike<RuleLike>;
  styleSheet?: { cssRules: ArrayLike<RuleLike> } | null;
  media?: { mediaText: string };
}

/** Split a selector list on top-level commas. */
export function splitSelectors(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

/** Which theme bucket a scoped root selector feeds, or null when it is not a token root of `id`. */
export function classifySelector(selector: string, id: string): ThemeKey | null {
  const s = selector.trim().replace(/\s+/g, ' ');
  const esc = id.replace(/[-]/g, '\\-');
  const m = s.match(new RegExp(`^html\\.lib-${esc}((?:\\[[^\\]]+\\])*)(?::root)?(?: body)?$`));
  if (!m) return null;
  const attrs = m[1];
  if (!attrs) return 'base';
  const t = attrs.match(/^\[data-theme=["']?(dark|light)["']?\]$/);
  return t ? (t[1] as ThemeKey) : null;
}

/** Collect custom properties of library `id` from a list of rules (recurses into @media/@layer/@supports/@import). */
export function collectTokens(
  rules: Iterable<RuleLike> | ArrayLike<RuleLike>,
  id: string,
  mediaMatches: (q: string) => boolean = () => true,
  into: TokenMap = new Map(),
): TokenMap {
  for (const rule of Array.from(rules as ArrayLike<RuleLike>)) {
    if (rule.selectorText !== undefined && rule.style) {
      const keys = splitSelectors(rule.selectorText)
        .map((s) => classifySelector(s, id))
        .filter((k): k is ThemeKey => k !== null);
      if (keys.length) {
        const style = rule.style;
        for (let i = 0; i < style.length; i++) {
          const prop = style[i];
          if (!prop.startsWith('--')) continue;
          const value = style.getPropertyValue(prop).trim();
          const row = into.get(prop) ?? { name: prop };
          for (const k of new Set(keys)) row[k] = value;
          into.set(prop, row);
        }
      }
      if (!rule.cssRules) continue;
    }
    if (rule.media && rule.cssRules && !rule.selectorText && !mediaMatches(rule.media.mediaText)) continue;
    const children = rule.cssRules ?? rule.styleSheet?.cssRules;
    if (children) collectTokens(children, id, mediaMatches, into);
  }
  return into;
}

/** Resolve `var(--x, fallback)` references with the values of `theme` (falling back to the base values). */
export function resolveValue(value: string, theme: 'dark' | 'light', tokens: TokenMap): string {
  let out = value;
  for (let depth = 0; depth < 8 && out.includes('var('); depth++) {
    const next = out.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (all, name: string, fb?: string) => {
      const row = tokens.get(name);
      const v = row?.[theme] ?? row?.base ?? fb?.trim();
      return v ?? all;
    });
    if (next === out) break;
    out = next;
  }
  return out;
}

export const valueOf = (row: TokenRow, theme: 'dark' | 'light') => row[theme] ?? row.base ?? '';

const COLOR_FN = /^(#[0-9a-f]{3,8}\b|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\()/i;
export function isColor(v: string): boolean {
  const s = v.trim();
  if (!s || s.includes('var(')) return false;
  if (COLOR_FN.test(s)) return true;
  if (/^(transparent|currentcolor)$/i.test(s)) return false;
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && /^[a-z]+$/i.test(s) && CSS.supports('color', s);
}

export function isLength(v: string): boolean {
  const s = v.trim();
  return /^-?(\d+\.?\d*|\.\d+)(px|rem|em|ch|ex|vh|vw|%)$/.test(s) || /^(calc|clamp|min|max|round)\(/.test(s) || s === '0';
}

export function isFontFamily(name: string, v: string): boolean {
  return /font(-family)?(-|$)/.test(name) && !/size|weight|height|scale|feature/.test(name) && /[,"']|serif|sans|mono/.test(v);
}

export interface TokenFilter {
  /** Keep tokens whose name starts with one of these prefixes, e.g. "--dg-editor-". */
  prefix?: string | string[];
  /** Keep tokens whose name matches. */
  include?: RegExp;
  /** Drop tokens whose name matches. */
  exclude?: RegExp;
}

export function filterTokens(rows: TokenRow[], f: TokenFilter): TokenRow[] {
  const prefixes = f.prefix === undefined ? [] : Array.isArray(f.prefix) ? f.prefix : [f.prefix];
  return rows.filter(
    (r) =>
      (!prefixes.length || prefixes.some((p) => r.name.startsWith(p))) &&
      (!f.include || f.include.test(r.name)) &&
      (!f.exclude || !f.exclude.test(r.name)),
  );
}

function readDocumentTokens(id: string): TokenMap {
  const map: TokenMap = new Map();
  const matches = (q: string) => !q || globalThis.matchMedia?.(q).matches !== false;
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      collectTokens(sheet.cssRules as unknown as ArrayLike<RuleLike>, id, matches, map);
    } catch {
      /* cross-origin sheet: not ours */
    }
  }
  return map;
}

/**
 * Tokens of a library. `library` defaults to the `lib-<id>` class on <html> (set by the preview
 * decorator on every library page). Re-reads when the scope, the theme or the stylesheets change.
 */
export function useLibraryTokens(library?: string) {
  const scope = useHtmlScope();
  const id = library ?? scope.id;
  const [version, setVersion] = useState(0);
  useEffect(() => {
    // Stylesheets can arrive after the first render (dev server HMR, lazy chunks).
    const obs = new MutationObserver((muts) => {
      if (muts.some((m) => [...m.addedNodes].some((n) => n.nodeName === 'STYLE' || n.nodeName === 'LINK'))) setVersion((v) => v + 1);
    });
    obs.observe(document.head, { childList: true });
    const t = setTimeout(() => setVersion((v) => v + 1), 300);
    return () => {
      obs.disconnect();
      clearTimeout(t);
    };
  }, []);
  const tokens = useMemo(() => (id ? readDocumentTokens(id) : new Map()) as TokenMap, [id, version]);
  return { id, theme: scope.theme, tokens, active: scope.id === id };
}
