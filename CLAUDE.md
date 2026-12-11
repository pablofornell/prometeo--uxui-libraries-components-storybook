# UULCS conventions

UX/UI Library Component System: a Storybook monorepo (SolidJS) where each component library is a folder under `libraries/`. Plan: `docs/plan.md`.

## Commands

Node >= 22.12 is required by Storybook 11 (`.nvmrc`; the system default may be older, e.g. `export PATH=$HOME/.nvm/versions/node/v22.23.5/bin:$PATH`).

- `npm run storybook` dev server on :6006 · `npm run build-storybook` static build in `storybook-static/`
- `npm test` (vitest, passes with no tests) · `npm run typecheck` (tsc)
- `npm run new:library -- <id> [--name "Display Name"]` · `npm run new:component -- <id> <Name> [--group Primitives]`

## One install rule

Only one agent runs `npm install` (the coordinator). If you need a package, report it; do not install it.
Runtime deps live in each `libraries/<id>/package.json` (npm workspaces hoist them). Shared runtimes a consumer
must not duplicate (`solid-js`, `@codemirror/state`, `@codemirror/view`) are `peerDependencies`. The root has
only tooling in `devDependencies` (plus `solid-js` for the Storybook framework and Vitest).
After `new:library`, run `npm install` so the new workspace enters `package-lock.json`.

## A library = `libraries/<id>/`

    libraries/<id>/
      package.json         name @uulcs/<id>, main src/index.ts, `uulcs` manifest
      src/index.ts         public exports
      src/theme/index.css  theme tokens (:root[data-theme="dark"|"light"])
      src/components/<Name>/<Name>.{tsx,css,stories.tsx}   (or src/<group>/..., any depth under src/)
      docs/*.mdx           overview and guides
      NOTICE               licenses of bundled fonts/code, when needed

`id` matches `[a-z][a-z0-9-]*`. Storybook finds libraries by glob (`.storybook/main.ts`, `.storybook/libraries.ts`): adding a folder needs no config change.

Manifest (`package.json` field `uulcs`): `displayName`, `source {repo, path, commit}`, `framework`, `originalFramework`, `accent`. The registry is `getLibraries()` from `.storybook/libraries.ts`.

## Theme and CSS scoping (do not fight it)

- Write library CSS as the original app did: `:root[data-theme="dark"]`, `html`, `body`, `*`, plain classes. No rewrite needed.
- `.storybook/scope-css.ts` (PostCSS) rewrites every CSS file under `libraries/<id>/` at build time (library id is taken from the path relative to the repo root):
  - `:root` / `html` (also `HTML`, a leading `:is(:root…)`/`:where(html…)`, a leading `[data-theme…]`) become `html.lib-<id>`; every other selector becomes `html.lib-<id> <selector>`. Nested rules are left to their parent; `:host` is left as is.
  - `@keyframes <name>` become `lib-<id>--<name>` and `animation`/`animation-name` values in the library are rewritten, so names never collide between libraries. `@font-face` stays as is.
  - Docs guards (inside `:where()`, no specificity change): element-only rules (resets on `h1`, `p`, `*`, `button`…) do not apply to the Storybook docs layout, only inside story blocks and portals; `html`/`body` declarations apply in story view, and on docs pages their font/colour/line-height go to story blocks. Custom properties are never guarded. Depends on Storybook DOM details (`#storybook-docs[hidden]`, `.sb-story`) — re-check after a Storybook upgrade.
  - Imports with `?inline` and `?raw` are scoped too.
- Tailwind v4 (Helios) runs before the scope step (`@tailwindcss/postcss`), so utilities and preflight are scoped as well. Use `@import "tailwindcss" source(none)` + `@source "../"` so a library scans only itself.
- `.storybook/preview.tsx` decorator `withLibrary` sets `<html class="lib-<id>" data-theme="dark|light">` from the story path (also for the library's MDX pages). The toolbar "Theme" global drives `data-theme` in every frame (docs page and nested story iframes). When the library changes, inline styles and `data-*` attributes (except `data-theme`) that a library wrote on `<html>` are cleared.
- Story hosts (`src/storybook/withHosts.tsx`) must reset module-level overlay state (dialogs, menus, toasts) in `onCleanup`, or it follows the user to the next story.
- Portals to `document.body` are styled because the scope is on `<html>`.
- Theme loading convention: `preview.tsx` imports every `libraries/*/src/theme/index.css`. Stories import their components only (relative files), never the theme. Component CSS is imported by the component (`import './Name.css'`).
- Do not put CSS that must stay global (outside a library) in `libraries/`.

## Stories

- `*.stories.tsx` next to the component, `tags: ['autodocs']`, types from `storybook-solidjs-vite` (`Meta`, `StoryObj`).
- Title: `<DisplayName>/<Group>/<Name>` (e.g. `Datum/Grid/DataGrid`). The scaffold fills it in.
- Stories per component: `Playground` (controls) + one story per meaningful variant/state.
- Unit tests of pure logic: `src/**/*.test.ts(x)` inside the library (vitest, jsdom).

## Minimum supported resolution (all UIs)

- Every application/UI defines a **minimum supported resolution** (viewport width × height), chosen for its problem domain (e.g. a data grid or IDE-like tool needs more room than a settings panel or a mobile form).
- At that resolution and above, the UX/UI must be fully correct: no clipped or overlapping content, no hidden or unreachable controls, no broken layouts, usable without horizontal page scroll.
- The minimum is a hard floor, never reduced to save effort: below it the UI may degrade or scroll, but the floor itself is not negotiable once set.
- Record it where the UI is defined (a library's `docs/` overview or the app's README) and enforce it where possible (e.g. `min-width`/`min-height` on the app root, the window's minimum size in desktop shells).
- Check it: review layouts and stories at exactly the minimum resolution, not only at comfortable sizes.

## Portability rules

- No Tauri API, no Leptos/WASM imports in `libraries/`. App state (keymap, overlays, persistence, window controls) becomes props/callbacks or a small local module copied into the library.
- Libraries do not import each other.
- Keep each library's fonts and licenses inside it.
- Do not commit unless asked.
