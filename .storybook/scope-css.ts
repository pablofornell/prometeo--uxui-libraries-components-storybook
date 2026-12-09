/**
 * Per-library CSS scoping (plan D4).
 *
 * Every CSS file under `libraries/<id>/` is rewritten so it only applies while
 * `<html class="lib-<id>">` is set (the `withLibrary` decorator in preview.tsx sets it):
 *
 *   :root[data-theme="dark"] { ... }  ->  html.lib-<id>[data-theme="dark"] { ... }
 *   html / body / * / .btn / ...      ->  html.lib-<id> <selector>   (:root and html merge into the scope)
 *
 * The scope sits on <html>, so Portals into document.body stay styled. `@keyframes` steps and
 * `@font-face` are left alone; rules inside `@media` / `@supports` / `@layer` are scoped. A leading
 * `[data-theme…]` or `:is(:root)` / `:where(html…)` is the root too; `:host` is left as is (it never matches in a page).
 *
 * `@keyframes` names are global, so each library's are renamed `lib-<id>--<name>`, and so are the
 * `animation` / `animation-name` (and `--*anim*` custom property) values that use a name the library defines.
 *
 * Docs pages share the document with the library, so two more guards keep the app's page-level CSS
 * out of Storybook's docs layout (`#storybook-docs`) while story blocks (`.sb-story`) keep it:
 *
 * - Element rules (no class or id after the scope: resets on `h1`/`p`/`ul`/`button`, `*`, `:focus`, `::selection`)
 *   get `:where(:not(#storybook-docs, #storybook-docs *), .sb-story *)` on their subject: they apply outside the docs layout
 *   (story view, portals) and inside story blocks.
 * - Page rules (`html`, `:root`, `body`) apply only while no docs page is shown, as in the app. Their custom
 *   properties stay unguarded (tokens reach the docs and the token blocks read them), and in docs mode their
 *   inherited declarations (font, color, line-height...) go to story blocks and to portals under <body>, so a
 *   component in a docs block gets the same base text as in its story view.
 * Every guard sits in `:where()`, so the specificity of each rule is unchanged.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss, { type AcceptedPlugin, type AtRule, type ChildNode, type Container, type Root, type Rule } from 'postcss';
import type { Plugin } from 'vite';
import { libraryIdFromPath } from './library-path.ts';

/** The repo directory: library ids are read from paths relative to it. */
export const REPO_ROOT = join(import.meta.dirname ?? fileURLToPath(new URL('.', import.meta.url)), '..', '/');

/** Library id of an absolute file path inside this repo. */
export const libraryIdOfFile = (file: string | undefined) => libraryIdFromPath(file, REPO_ROOT);

const scopeOf = (id: string) => `html.lib-${id}`;
const ROOT_SELECTOR = /^(?::root|html)(?![\w-])/i;
const HOST_SELECTOR = /^:host(?:-context)?(?![\w-])/i;
const ROOT_WRAPPER = /^:(?:is|where)\(/i;

/** `:is(…)` / `:where(…)` at the start of `s` whose every argument is a root compound (`:root`, `html[data-theme=dark]`). */
function startsWithRootWrapper(s: string): boolean {
  const open = s.match(ROOT_WRAPPER)?.[0].length;
  if (!open) return false;
  const close = open + topLevelIndex(s.slice(open), (t, i) => t[i] === ')');
  if (close < open) return false;
  const args = splitTopLevel(s.slice(open, close), ',');
  return args.every((a) => ROOT_SELECTOR.test(a) && compoundsOf(a).length === 1);
}

/** Scope a single selector (no commas) for library `id`. Idempotent. */
export function scopeSelector(id: string, selector: string): string {
  const scope = scopeOf(id);
  const s = selector.trim();
  if (s === scope || ['.', '[', ' ', ':'].some((c) => s.startsWith(scope + c))) return s;
  if (HOST_SELECTOR.test(s)) return s;
  if (ROOT_SELECTOR.test(s)) return scope + s.replace(ROOT_SELECTOR, '');
  if (/^\[data-theme/i.test(s) || startsWithRootWrapper(s)) return scope + s;
  return `${scope} ${s}`;
}

const isKeyframes = (name: string) => /keyframes$/i.test(name);

/** Storybook's docs container; it carries `hidden` while a story (not a docs page) is shown. */
const DOCS = '#storybook-docs';
/** Story blocks on a docs page (Canvas / Story / autodocs stories). */
const STORY_BLOCK = '.sb-story';
/** On <html>: a docs page is shown. */
const DOCS_MODE = `:has(> body > ${DOCS}:not([hidden]))`;
/** On <html>: no docs page is shown (story view). */
const NOT_DOCS_MODE = `:where(:not(${DOCS_MODE}))`;
/** On an element: outside the docs layout, or inside a story block. */
const OUTSIDE_DOCS_LAYOUT = `:where(:not(${DOCS}, ${DOCS} *), ${STORY_BLOCK} *)`;
/** In docs mode, what stands for the page <html>/<body>: story blocks and portals (children of <body> that are not Storybook's). */
const DOCS_BASE = `:is(${STORY_BLOCK}, body > :not(.sb-wrapper, #storybook-root, ${DOCS}))`;

/** Inherited properties: a page rule's text base that a story block in docs inherits instead of the page. */
const INHERITED =
  /^(?:color|font(?:-.+)?|line-height|letter-spacing|word-spacing|text-(?:align|indent|transform|shadow|rendering|wrap|justify)|white-space|tab-size|-moz-tab-size|hyphens|overflow-wrap|word-break|direction|quotes|list-style(?:-.+)?|cursor|caret-color|accent-color|color-scheme|visibility|scrollbar-color|-webkit-font-smoothing|-moz-osx-font-smoothing|(?:-webkit-|-moz-)?text-size-adjust|-webkit-tap-highlight-color|(?:-webkit-|-moz-)?user-select)$/i;
/** CSS-wide keywords would inherit from the docs layout instead of the library's html: not copied to story blocks. */
const CSS_WIDE = /^(?:inherit|initial|unset|revert|revert-layer)$/i;

interface Compound {
  text: string;
  start: number;
}

/** Compounds of a selector (no commas), split at top-level combinators; strings, escapes, () and [] are skipped. */
export function compoundsOf(selector: string): Compound[] {
  const out: Compound[] = [];
  let depth = 0;
  let quote = '';
  let start = -1;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '\\') {
      if (start < 0) start = i;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (depth === 0 && /[\s>+~]/.test(ch)) {
      if (start >= 0) out.push({ text: selector.slice(start, i), start });
      start = -1;
      continue;
    }
    if (start < 0) start = i;
  }
  if (start >= 0) out.push({ text: selector.slice(start), start });
  return out;
}

/** Index of the first top-level position (outside strings, escapes, () and []) where `test` holds, or -1. */
function topLevelIndex(text: string, test: (text: string, i: number) => boolean): number {
  let depth = 0;
  let quote = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = '';
    } else if (ch === '\\') i++;
    else if (ch === '"' || ch === "'") quote = ch;
    else if (depth === 0 && test(text, i)) return i;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
  }
  return -1;
}

/** Split at a top-level `sep` (outside strings, escapes, () and []); parts are trimmed, empty ones dropped. */
function splitTopLevel(text: string, sep: string): string[] {
  const out: string[] = [];
  let rest = text;
  for (let i = topLevelIndex(rest, (t, j) => t[j] === sep); i >= 0; i = topLevelIndex(rest, (t, j) => t[j] === sep)) {
    out.push(rest.slice(0, i));
    rest = rest.slice(i + 1);
  }
  out.push(rest);
  return out.map((p) => p.trim()).filter(Boolean);
}

const hasClassOrId = (compound: string) => topLevelIndex(compound, (t, i) => t[i] === '.' || t[i] === '#') >= 0;

const LEGACY_PSEUDO_ELEMENT = /^:(?:before|after|first-line|first-letter)(?![\w-])/i;
/** Where a pseudo-class may still be appended to a compound: before its pseudo-element, if any. */
function pseudoElementIndex(compound: string): number {
  const i = topLevelIndex(compound, (t, j) => t[j] === ':' && (t[j + 1] === ':' || LEGACY_PSEUDO_ELEMENT.test(t.slice(j))));
  return i < 0 ? compound.length : i;
}

/** Insert `extra` (a pseudo-class) into the compound at `c`, before its pseudo-element. */
function addToCompound(selector: string, c: Compound, extra: string): string {
  const at = c.start + pseudoElementIndex(c.text);
  return selector.slice(0, at) + extra + selector.slice(at);
}

type Kind = 'page' | 'element' | 'other';

/** page: the html scope itself or `<scope> body`; element: no class or id after the scope; other: everything else. */
function kindOf(scoped: string): Kind {
  if (!scoped.startsWith('html.lib-')) return 'other'; // :host, left unscoped
  const parts = compoundsOf(scoped);
  if (parts.length === 1) return 'page';
  if (parts.length === 2 && /^body$/i.test(parts[1].text)) return 'page';
  return parts.slice(1).some((p) => hasClassOrId(p.text)) ? 'other' : 'element';
}

/** Page rule, story view only. */
const guardPage = (scoped: string) => addToCompound(scoped, compoundsOf(scoped)[0], NOT_DOCS_MODE);

/** Element rule, outside the docs layout or inside a story block. */
function guardElement(scoped: string): string {
  const parts = compoundsOf(scoped);
  return addToCompound(scoped, parts[parts.length - 1], OUTSIDE_DOCS_LAYOUT);
}

/** Page rule mapped onto story blocks and portals in docs mode; undefined when the html compound has a pseudo-element. */
function docsBaseSelector(scoped: string): string | undefined {
  const html = compoundsOf(scoped)[0].text;
  if (pseudoElementIndex(html) < html.length) return undefined;
  return `:where(${html}${DOCS_MODE}) ${DOCS_BASE}`;
}

const isCustom = (n: ChildNode) => n.type === 'decl' && n.prop.startsWith('--');
const isPlain = (n: ChildNode) => n.type === 'decl' && !n.prop.startsWith('--');
const isInheritedBase = (n: ChildNode) => n.type === 'decl' && INHERITED.test(n.prop) && !CSS_WIDE.test(n.value.trim());

/** Copy of `rule` with `selectors` and only the declarations that pass `keep`. */
function cloneWith(rule: Rule, selectors: string[], keep: (n: ChildNode) => boolean): Rule | undefined {
  const nodes = (rule.nodes ?? []).filter(keep).map((n) => n.clone());
  if (!nodes.length || !selectors.length) return undefined;
  const copy = rule.clone({ selectors });
  copy.removeAll();
  copy.append(nodes);
  return copy;
}

/** A rule this step already wrote (guarded or mapped): left as is, so scoping twice changes nothing. */
const isDone = (rule: Rule) =>
  rule.selectors.some((s) => s.includes(NOT_DOCS_MODE) || s.includes(OUTSIDE_DOCS_LAYOUT) || s.includes(DOCS_BASE));

function scopeRule(rule: Rule, id: string) {
  if (isDone(rule)) return;
  const scoped = rule.selectors.map((sel) => scopeSelector(id, sel));
  const kinds = scoped.map(kindOf);
  const page = scoped.filter((_, i) => kinds[i] === 'page');
  const plain = (rule.nodes ?? []).some(isPlain);
  if (page.length && plain) {
    const tokens = cloneWith(rule, page, isCustom);
    if (tokens) rule.before(tokens);
    const targets = [...new Set(page.map(docsBaseSelector).filter((s): s is string => !!s))];
    const base = cloneWith(rule, targets, isInheritedBase);
    if (base) rule.after(base);
  }
  rule.selectors = scoped.map((s, i) =>
    kinds[i] === 'page' ? (plain ? guardPage(s) : s) : kinds[i] === 'element' ? guardElement(s) : s,
  );
}

/** Animation properties whose values may name keyframes; `--*anim*` covers tokens such as Tailwind's `--animate-spin`. */
const ANIMATION_PROP = /^(?:(?:-[a-z]+-)?animation(?:-name)?|--[\w-]*anim[\w-]*)$/i;
const KEYFRAMES_NAME = /@(?:-[a-z]+-)?keyframes\s+([A-Za-z_-][\w-]*)/g;
const libraryKeyframes = new Map<string, Set<string>>();

/** Keyframes names defined anywhere in `libraries/<id>/` (a component sheet may use the theme's keyframes). Cached. */
function keyframesOfLibrary(id: string): Set<string> {
  let names = libraryKeyframes.get(id);
  if (names) return names;
  names = new Set();
  const dir = join(REPO_ROOT, 'libraries', id);
  let files: string[] = [];
  try {
    files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.css') && !f.includes('node_modules'));
  } catch {
    // no such library folder (tests): only the names of the file itself count
  }
  for (const f of files) for (const m of readFileSync(join(dir, f), 'utf8').matchAll(KEYFRAMES_NAME)) names.add(m[1]);
  libraryKeyframes.set(id, names);
  return names;
}

/** Rename the library's keyframes `lib-<id>--<name>` and the animation values that use them. Idempotent. */
function renameKeyframes(root: Root, id: string) {
  const prefix = `lib-${id}--`;
  const names = keyframesOfLibrary(id);
  root.walkAtRules((at) => {
    if (isKeyframes(at.name) && !at.params.trim().startsWith(prefix)) names.add(at.params.trim());
  });
  if (!names.size) return;
  root.walkAtRules((at) => {
    const name = at.params.trim();
    if (isKeyframes(at.name) && names.has(name)) at.params = prefix + name;
  });
  // Whole tokens only (between start/end, spaces, commas): durations, easings and keywords are never defined names.
  root.walkDecls(ANIMATION_PROP, (decl) => {
    decl.value = decl.value.replace(/(^|[\s,])([A-Za-z_-][\w-]*)(?=$|[\s,])/g, (all, lead: string, name: string) =>
      names.has(name) ? lead + prefix + name : all,
    );
  });
}

function scopeRoot(root: Root, id: string) {
  const rules: Rule[] = [];
  root.walkRules((rule) => {
    for (let p: Container | undefined = rule.parent; p; p = p.parent as Container | undefined) {
      if (p.type === 'rule') return; // CSS nesting (also through @media): the outer rule already carries the scope
      if (p.type === 'atrule' && isKeyframes((p as AtRule).name)) return;
    }
    rules.push(rule);
  });
  // Collected first: scopeRule inserts rules that must not be scoped again.
  for (const rule of rules) scopeRule(rule, id);
  renameKeyframes(root, id);
}

/** PostCSS plugin: scopes only files located under `<repo>/libraries/<id>/`; every other file is untouched. */
export function libraryScope(): AcceptedPlugin {
  return {
    postcssPlugin: 'uulcs-library-scope',
    Once(root) {
      const id = libraryIdOfFile(root.source?.input.file);
      if (id) scopeRoot(root, id);
    },
  };
}
libraryScope.postcss = true;

/** Scope a CSS string as if it lived at `filePath` (used by tests and by the `?raw` loader). */
export function scopeCss(css: string, filePath: string): string {
  return postcss([libraryScope()]).process(css, { from: filePath }).css;
}

/**
 * Vite does not run `*.css?raw` through PostCSS, so library CSS imported that way would escape the
 * scope. This plugin serves a scoped string for those imports. (`?inline` goes through PostCSS.)
 */
export function scopeRawCss(): Plugin {
  return {
    name: 'uulcs:scope-css-raw',
    enforce: 'pre',
    load(id) {
      const [file, query = ''] = id.split('?');
      if (!file.endsWith('.css') || !libraryIdOfFile(file)) return;
      if (!query.split('&').includes('raw')) return;
      return `export default ${JSON.stringify(scopeCss(readFileSync(file, 'utf8'), file))};`;
    },
  };
}
