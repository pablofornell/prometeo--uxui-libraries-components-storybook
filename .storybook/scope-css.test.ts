// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { libraryIdFromPath } from './library-path.ts';
import { REPO_ROOT, scopeCss, scopeSelector } from './scope-css.ts';

const FILE = `${REPO_ROOT}libraries/demo/src/theme/index.css`;
const scope = (css: string, file = FILE) => scopeCss(css, file);
/** Whitespace-insensitive form of a stylesheet (PostCSS keeps or drops the space before an inserted rule). */
const flat = (css: string) => css.replace(/\s+/g, ' ').replace(/\s*\}\s*/g, ' } ').trim();
const expectFlat = (actual: string) => ({ toBe: (expected: string) => expect(flat(actual)).toBe(flat(expected)) });

describe('scopeSelector', () => {
  it('merges :root and html into the scope, keeping the attribute part', () => {
    expect(scopeSelector('demo', ':root')).toBe('html.lib-demo');
    expect(scopeSelector('demo', 'html')).toBe('html.lib-demo');
    expect(scopeSelector('demo', ':root[data-theme="light"]')).toBe('html.lib-demo[data-theme="light"]');
    expect(scopeSelector('demo', ':root[data-compact]')).toBe('html.lib-demo[data-compact]');
    expect(scopeSelector('demo', 'html[data-theme=dark]')).toBe('html.lib-demo[data-theme=dark]');
    expect(scopeSelector('demo', 'html body')).toBe('html.lib-demo body');
  });

  it('puts the scope in front of everything else', () => {
    expect(scopeSelector('demo', 'body')).toBe('html.lib-demo body');
    expect(scopeSelector('demo', 'body[data-x]')).toBe('html.lib-demo body[data-x]');
    expect(scopeSelector('demo', '*')).toBe('html.lib-demo *');
    expect(scopeSelector('demo', '::selection')).toBe('html.lib-demo ::selection');
    expect(scopeSelector('demo', '.btn:hover > span')).toBe('html.lib-demo .btn:hover > span');
    expect(scopeSelector('demo', '.html-like')).toBe('html.lib-demo .html-like');
  });

  it('scopes a leading :is() / :where() of root selectors, uppercase HTML and a leading [data-theme] as the root', () => {
    expect(scopeSelector('demo', ':where(:root) .x')).toBe('html.lib-demo:where(:root) .x');
    expect(scopeSelector('demo', ':is(html[data-theme=dark]) .x')).toBe('html.lib-demo:is(html[data-theme=dark]) .x');
    expect(scopeSelector('demo', ':is(:root, html.dark) .x')).toBe('html.lib-demo:is(:root, html.dark) .x');
    expect(scopeSelector('demo', ':is(.a, :root) .x')).toBe('html.lib-demo :is(.a, :root) .x');
    expect(scopeSelector('demo', ':where(html body) .x')).toBe('html.lib-demo :where(html body) .x');
    expect(scopeSelector('demo', 'HTML body')).toBe('html.lib-demo body');
    expect(scopeSelector('demo', ':ROOT[data-x]')).toBe('html.lib-demo[data-x]');
    expect(scopeSelector('demo', '[data-theme="dark"] .x')).toBe('html.lib-demo[data-theme="dark"] .x');
    expect(scopeSelector('demo', '[data-x] .y')).toBe('html.lib-demo [data-x] .y');
  });

  it('leaves :host unscoped (it never matches in a page)', () => {
    expect(scopeSelector('demo', ':host')).toBe(':host');
    expect(scopeSelector('demo', ':host(.x) .y')).toBe(':host(.x) .y');
    expect(scope('html, :host { line-height: 1.5 }')).not.toContain(':host:where');
    expect(scope(':root, :host { --a: 1 }')).toBe('html.lib-demo, :host { --a: 1 }');
  });

  it('is idempotent', () => {
    const once = scopeSelector('demo', ':root[data-theme="dark"]');
    expect(scopeSelector('demo', once)).toBe(once);
    expect(scopeSelector('demo', scopeSelector('demo', '.a'))).toBe('html.lib-demo .a');
  });
});

describe('scopeCss', () => {
  it('scopes selector lists rule by rule', () => {
    const out = scope(':root[data-theme="dark"], .a, .b > .c { --x: 1; }');
    expect(out).toBe('html.lib-demo[data-theme="dark"], html.lib-demo .a, html.lib-demo .b > .c { --x: 1; }');
  });

  it('scopes rules inside @media', () => {
    const out = scope('@media (max-width: 600px) { :root { --x: 1 } .a { color: red } }');
    expect(out).toContain('html.lib-demo { --x: 1 }');
    expect(out).toContain('html.lib-demo .a { color: red }');
  });

  it('leaves @keyframes steps and @font-face untouched (only the keyframes name gets the library prefix)', () => {
    const steps = '{ from { opacity: 0 } 50% { opacity: .5 } to { opacity: 1 } }';
    const face = '@font-face { font-family: X; src: url(x.woff2) }';
    expect(scope(`@keyframes spin ${steps}\n${face}`)).toBe(`@keyframes lib-demo--spin ${steps}\n${face}`);
    expect(scope('@-webkit-keyframes k { from { top: 0 } }')).toBe('@-webkit-keyframes lib-demo--k { from { top: 0 } }');
  });

  it('does not touch files outside <repo>/libraries/<id>/', () => {
    const css = ':root { --x: 1 } body { margin: 0 }';
    expect(scope(css, `${REPO_ROOT}.storybook/blocks/blocks.css`)).toBe(css);
    expect(scope(css, `${REPO_ROOT}node_modules/pkg/style.css`)).toBe(css);
    expect(scope(css, '/srv/libraries/x/src/a.css')).toBe(css);
  });

  it('uses the id of the file location', () => {
    expect(scope('.a { x: y }', `${REPO_ROOT}libraries/other-lib/src/a.css`)).toBe('html.lib-other-lib .a { x: y }');
  });

  it('does not scope rules nested in a rule, also through an at-rule', () => {
    expect(scope('.x { .y { a: b } @media (min-width: 1px) { .z { a: b } } }')).toBe(
      'html.lib-demo .x { .y { a: b } @media (min-width: 1px) { .z { a: b } } }',
    );
  });
});

describe('scopeCss: keyframes', () => {
  it('renames the keyframes of the library and the animations that use them', () => {
    const out = scope(
      '@keyframes spin { to { opacity: 1 } } @-webkit-keyframes fade { to { opacity: 0 } }\n' +
        '.a { animation: spin 1s linear infinite, fade 2s ease-in-out } .b { animation-name: fade, none; -webkit-animation: fade 1s }\n' +
        '.c { animation: other 1s ease } :root { --animate-spin: spin 1s linear infinite }',
    );
    expect(out).toContain('@keyframes lib-demo--spin {');
    expect(out).toContain('@-webkit-keyframes lib-demo--fade {');
    expect(out).toContain('.a { animation: lib-demo--spin 1s linear infinite, lib-demo--fade 2s ease-in-out }');
    expect(out).toContain('.b { animation-name: lib-demo--fade, none; -webkit-animation: lib-demo--fade 1s }');
    expect(out).toContain('.c { animation: other 1s ease }'); // not defined by this library: left as is
    expect(out).toContain('html.lib-demo { --animate-spin: lib-demo--spin 1s linear infinite }');
  });

  it('never renames keywords, class names or other properties', () => {
    const out = scope('@keyframes ease { to { top: 0 } } .ease { transition: top 1s ease; animation: ease 1s ease }');
    expect(out).toContain('html.lib-demo .ease { transition: top 1s ease; animation: lib-demo--ease 1s lib-demo--ease }');
  });

  it('uses the keyframes defined anywhere in the library (a component sheet may use the theme ones)', () => {
    const datum = `${REPO_ROOT}libraries/datum/src/shell/Fake.css`;
    expect(scope('.p { animation: dg-indeterminate 1s }', datum)).toBe('html.lib-datum .p { animation: lib-datum--dg-indeterminate 1s }');
  });

  it('is idempotent', () => {
    const once = scope('@keyframes k { to { top: 0 } } .a { animation: k 1s }');
    expect(scope(once)).toBe(once);
  });
});

// Guards of scope-css.ts that keep page and element rules out of the docs layout (#storybook-docs).
const NOT_DOCS = ':where(:not(:has(> body > #storybook-docs:not([hidden]))))';
const OUTSIDE = ':where(:not(#storybook-docs, #storybook-docs *), .sb-story *)';
const docsBase = (html: string) =>
  `:where(${html}:has(> body > #storybook-docs:not([hidden]))) :is(.sb-story, body > :not(.sb-wrapper, #storybook-root, #storybook-docs))`;

describe('scopeCss: docs pages', () => {
  it('keeps element rules out of the docs layout, but not out of story blocks', () => {
    expectFlat(scope('h1, h2, p { margin: 0 }')).toBe(
      `html.lib-demo h1${OUTSIDE}, html.lib-demo h2${OUTSIDE}, html.lib-demo p${OUTSIDE} { margin: 0 }`,
    );
    expectFlat(scope('ul li, button:hover, input[type="checkbox"], :focus { x: y }')).toBe(
      `html.lib-demo ul li${OUTSIDE}, html.lib-demo button:hover${OUTSIDE}, html.lib-demo input[type="checkbox"]${OUTSIDE}, html.lib-demo :focus${OUTSIDE} { x: y }`,
    );
  });

  it('puts the guard before a pseudo-element', () => {
    expectFlat(scope('*, *::before, ::after, a:before, ::-webkit-scrollbar:horizontal { x: y }')).toBe(
      `html.lib-demo *${OUTSIDE}, html.lib-demo *${OUTSIDE}::before, html.lib-demo ${OUTSIDE}::after, ` +
        `html.lib-demo a${OUTSIDE}:before, html.lib-demo ${OUTSIDE}::-webkit-scrollbar:horizontal { x: y }`,
    );
  });

  it('leaves rules with a class or id anywhere after the scope alone', () => {
    const css = '.btn, .menu li, body.dg-resizing *, #root, a:not(.x) .y, .w-1\\.5 { x: y }';
    expectFlat(scope(css)).toBe(
      'html.lib-demo .btn, html.lib-demo .menu li, html.lib-demo body.dg-resizing *, html.lib-demo #root, html.lib-demo a:not(.x) .y, html.lib-demo .w-1\\.5 { x: y }',
    );
  });

  it('ignores dots and hashes inside attribute values, strings and pseudo-class arguments', () => {
    expectFlat(scope('a[href^="#"], img[src$=".png"], a:not(.x) { x: y }')).toBe(
      `html.lib-demo a[href^="#"]${OUTSIDE}, html.lib-demo img[src$=".png"]${OUTSIDE}, html.lib-demo a:not(.x)${OUTSIDE} { x: y }`,
    );
  });

  it('turns html and body rules off on docs pages and gives their inherited text base to story blocks', () => {
    const out = scope('body { font: 13px/16px Inter; color: var(--t); overflow: hidden; line-height: inherit }');
    expect(out).toBe(
      `html.lib-demo${NOT_DOCS} body { font: 13px/16px Inter; color: var(--t); overflow: hidden; line-height: inherit }` +
        `${docsBase('html.lib-demo')} { font: 13px/16px Inter; color: var(--t) }`,
    );
    expect(scope('html, body, #root { height: 100%; overflow: hidden }')).toBe(
      `html.lib-demo${NOT_DOCS}, html.lib-demo${NOT_DOCS} body, html.lib-demo #root { height: 100%; overflow: hidden }`,
    );
  });

  it('keeps the theme attributes of the page rule on its docs copy', () => {
    expectFlat(scope(':root[data-theme="dark"] { color-scheme: dark }')).toBe(
      `html.lib-demo[data-theme="dark"]${NOT_DOCS} { color-scheme: dark }${docsBase('html.lib-demo[data-theme="dark"]')} { color-scheme: dark }`,
    );
  });

  it('never guards custom properties of page rules (tokens reach docs pages and token blocks)', () => {
    expectFlat(scope(':root { --x: 1 } :root[data-theme="light"] { --y: 2 }')).toBe(
      'html.lib-demo { --x: 1 } html.lib-demo[data-theme="light"] { --y: 2 }',
    );
    expectFlat(scope('body { --b: 1; margin: 0 }')).toBe(
      `html.lib-demo body { --b: 1 }html.lib-demo${NOT_DOCS} body { --b: 1; margin: 0 }`,
    );
  });

  it('guards inside @layer and @media and keeps the copy in the same block', () => {
    expectFlat(scope('@layer base { html { line-height: 1.5 } }')).toBe(
      `@layer base { html.lib-demo${NOT_DOCS} { line-height: 1.5 }${docsBase('html.lib-demo')} { line-height: 1.5 } }`,
    );
  });

  it('puts the page guard of html before its pseudo-element and does not copy it', () => {
    expectFlat(scope(':root::-webkit-scrollbar { width: 8px }')).toBe(`html.lib-demo${NOT_DOCS}::-webkit-scrollbar { width: 8px }`);
  });

  it('is idempotent', () => {
    const css = 'html, body { margin: 0; font: 13px X; --v: 1 } h1 { margin: 0 } .a li { x: y } :root[data-theme="dark"] { --x: 1 }';
    const once = scope(css);
    expectFlat(scope(once)).toBe(once);
  });
});

describe('libraryIdFromPath', () => {
  it('extracts the id from story paths and file names', () => {
    expect(libraryIdFromPath('./libraries/datum/src/ui/Button.stories.tsx')).toBe('datum');
    expect(libraryIdFromPath('libraries/my-lib/docs/Overview.mdx')).toBe('my-lib');
    expect(libraryIdFromPath('.\\libraries\\win\\src\\a.tsx')).toBe('win');
  });
  it('reads absolute paths relative to the repo root only', () => {
    expect(libraryIdFromPath('/abs/repo/libraries/x1/src/a.css', '/abs/repo')).toBe('x1');
    expect(libraryIdFromPath('/abs/repo/libraries/x1/src/a.css', '/abs/repo/')).toBe('x1');
    expect(libraryIdFromPath('/srv/libraries/x/repo/libraries/y/a.css', '/srv/libraries/x/repo')).toBe('y');
    expect(libraryIdFromPath('/srv/libraries/x/repo/docs/a.css', '/srv/libraries/x/repo')).toBeUndefined();
    expect(libraryIdFromPath('/elsewhere/libraries/x1/a.css', '/abs/repo')).toBeUndefined();
    expect(libraryIdFromPath('/abs/repo/libraries/x1/src/a.css')).toBeUndefined(); // absolute without a root
  });
  it('returns undefined outside libraries', () => {
    expect(libraryIdFromPath('./docs/Welcome.mdx')).toBeUndefined();
    expect(libraryIdFromPath('./docs/libraries/x/a.mdx')).toBeUndefined();
    expect(libraryIdFromPath(undefined)).toBeUndefined();
  });
});
