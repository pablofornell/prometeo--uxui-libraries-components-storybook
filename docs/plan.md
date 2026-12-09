# UULCS — Build Plan (v1)

UULCS = UX/UI Library Component System. It is a repo that stores, organizes,
creates and iterates component libraries. Storybook is the base technology.

## 1. Analysis

### 1.1 Requirement
1. Install Storybook as the base technology.
2. Migrate all UX/UI components from three source repos:
   | Source repo | Stack | Component code | Size |
   |---|---|---|---|
   | prometeo-deepgit ("DeepGit") | SolidJS 1.9, Vite | src/components/ui (25 components) | ~4k lines |
   | prometeo-datagrip ("Datum") | SolidJS 1.9, Vite, CodeMirror 6 | src/components/{ui,shell,grid,editor} | ~23k lines |
   | helios-nautilus-backtester-ui ("Helios") | Rust, Leptos (WASM), lightweight-charts | crates/backtester-ui/src/{components,charts} | ~6.7k + 6.5k lines Rust |
3. Make a repo that can grow: more libraries, more components, new iterations.

### 1.2 Facts that drive the design
- Two libraries are SolidJS. Storybook supports SolidJS through the community
  framework `storybook-solidjs-vite` (11.0.1, peer: storybook ^11).
- Storybook cannot render Leptos/WASM components as normal stories.
- All three apps put their theme tokens on `:root[data-theme="dark|light"]` and use
  global selectors (`html`, `body`). In one Storybook frame, their CSS collides.
- Dialogs, menus and tooltips use Portals to `document.body`. A wrapper `<div>`
  scope does not reach them. The scope must be on `<html>`.
- Some components import app state (keymap, overlays, persist, Tauri API).

### 1.3 Decisions
| # | Decision | Reason |
|---|---|---|
| D1 | One framework: SolidJS. Port Helios from Leptos to SolidJS. | Leptos and Solid are both fine-grained reactive with similar JSX; the port is close to 1:1. One framework keeps the core simple. |
| D2 | Storybook 11 + `storybook-solidjs-vite`, npm workspaces. | npm is already in use in the source repos. Workspaces give each library an identity and make publishing possible later. |
| D3 | A library = one folder `libraries/<id>/` with `package.json` (`uulcs` manifest field), `src/index.ts`, `src/theme/`, components and `*.stories.tsx`. | Convention over config. Storybook finds new libraries with no code change. |
| D4 | Automatic CSS scoping: a PostCSS step prefixes all CSS under `libraries/<id>/` with `html.lib-<id>`. `:root`/`html` → `html.lib-<id>`, `body X` → `html.lib-<id> body X`. | No source rewrite. Portals stay styled. No collisions. New libraries get it free. |
| D5 | A global decorator reads the story path, finds the library id, and sets `<html class="lib-<id>" data-theme="…">`. | Zero config per story. |
| D6 | Toolbar global "Theme" (dark / light). Default: dark. | All three apps support both themes. |
| D7 | Components keep their original look. The UX agent designs the Storybook frame, docs and story presentation, not the components. | Migration fidelity. |
| D8 | App coupling: change it to props/callbacks, or copy a small local module into the library. Remove Tauri API calls. Window controls become callbacks. | Libraries must be portable. |
| D9 | Scope = all of `src/components/**` (DeepGit, Datum) and `src/components/**` + `src/charts/**` (Helios). App screens (`features/`, `pages/`) are out of scope. | Screens are app logic, not reusable UI. |
| D10 | Unit tests of pure logic modules move together with the modules (Vitest). | Behavior stays verified. |
| D11 | Each library has its own fonts and NOTICE. Keep licenses: Inter / JetBrains Mono (OFL), lightweight-charts (Apache-2.0 NOTICE), source MIT. | Self-contained libraries. Legal compliance. |
| D12 | Scaffold scripts: `npm run new:library -- <id>` and `npm run new:component -- <id> <Name>`. | The "create and iterate" engine. Small and expandable. |
| D13 | Library registry = `import.meta.glob('libraries/*/package.json')`. It feeds the Welcome page and the overviews. | One source of truth. |
| D14 | I do not commit. All work stays in the working tree for the user to review. | Global rule: commit only when the user asks. |
| D15 | There is no UX/UI agent type. I create `.claude/agents/ux-designer.md` (opus). If the session does not load it, I run `general-purpose` (opus) with the role file text as the brief. | Global rule: use role definitions, do not improvise. |

## 2. Target architecture

    uulcs/
      package.json            npm workspaces ["libraries/*"]; scripts: storybook, build-storybook, test, smoke, new:*
      tsconfig.base.json
      vitest.config.ts        runs libraries/*/src/**/*.test.ts
      .storybook/
        main.ts               framework, stories globs, addons (docs, a11y), viteFinal → scope plugin
        scope-css.ts          PostCSS per-library scoping (D4)
        libraries.ts          registry from package.json manifests (D13)
        preview.tsx           withLibrary decorator (D5), Theme global (D6)
        manager.ts            UULCS brand theme (UX agent)
        blocks/               React doc blocks: LibraryCard, TokenTable, ColorSwatches, TypeScale
      docs/                   Welcome.mdx, Conventions.mdx, Adding-a-library.mdx, plan.md
      libraries/
        deepgit/  package.json{uulcs:{...}}  src/{components,theme,index.ts}  docs/Overview.mdx  NOTICE
        datum/    src/{ui,shell,grid,editor,theme}
        helios/   src/{components,charts,theme}
      scripts/ new-library.mjs  new-component.mjs  smoke-stories.mjs
      README.md  CLAUDE.md

Story titles: `<Library>/<Group>/<Component>` (example: `Datum/Grid/DataGrid`).
Story set per component: `Playground` (controls) + one story per meaningful variant/state.

## 3. Subagents

| Agent | Model | Use |
|---|---|---|
| researcher | haiku | Read-only inventory. Simple, cheap. |
| implementer (default) | sonnet | Scoped implementation of medium difficulty. |
| implementer (override) | opus | Hard ports: big, coupled, cross-language. |
| implementer (override) | haiku | Simple scripts and docs. |
| ux-designer | opus | Frontend design of the Storybook experience. |
| reviewer | opus | Adversarial review of other agents' work. |

Every brief says: "Continue until your task is complete and checked. Do not stop
after a partial result. Run the verification commands. Report: files changed,
commands run with results, open issues."

Parallel rule: only T2 runs `npm install`. Other agents report missing packages; I install them.

## 4. Tasks

| Task | Agent | Reason | Input | Output | Depends on |
|---|---|---|---|---|---|
| T0 Plan + roles | main | Plan stays with the orchestrator | requirement, survey | this file, `.claude/agents/ux-designer.md` | — |
| T1 Inventory ×3 | researcher (haiku) | Read-only listing | one source repo each | `docs/migration/<id>-inventory.md` | T0 |
| T2 Core foundation | implementer (sonnet) | Standard setup, clear spec | §2, D2–D6, D12, D13 | root config, `.storybook/*`, vitest, scaffold scripts, CLAUDE.md, deps installed; checked with a temp library | T0 |
| T3 DeepGit | implementer (sonnet) | Small, same framework | deepgit components/theme/fonts | `libraries/deepgit` + stories + tests | T1, T2 |
| T4a Datum ui+shell | implementer (sonnet) | Many components, direct migration | datagrip components/{ui,shell}, theme, styles | `libraries/datum/src/{ui,shell,theme}` | T1, T2 |
| T4b Datum grid+editor | implementer (opus) | Hard: 2.9k-line grid, CodeMirror coupling | datagrip components/{grid,editor} | `libraries/datum/src/{grid,editor}` | T4a |
| T5a Helios components | implementer (opus) | Hard: Leptos → Solid port | backtester-ui components, styles | `libraries/helios/src/{components,theme}` | T1, T2 |
| T5b Helios charts | implementer (opus) | Hard: lightweight-charts wrappers | backtester-ui charts | `libraries/helios/src/charts` | T5a |
| T6 Storybook UX/UI | ux-designer (opus) | Frontend rule | T2 output | brand, manager theme, Welcome, docs, doc blocks | T2 |
| T7 Story quality pass | ux-designer (opus) | Consistent presentation | all stories | polished stories + overviews | T3, T4b, T5b, T6 |
| T8 Smoke test | implementer (haiku) | Simple script | storybook-static | `scripts/smoke-stories.mjs`, report | T7 |
| T9 Review | reviewer (opus) | Fresh adversarial eyes | full diff, smoke report | ranked findings | T8 |
| T10 Fixes | implementer (sonnet/opus) | By finding location | findings | green build + smoke | T9 |
| T11 README | implementer (haiku) | Simple docs | final repo | README.md | T10 |
| T12 Final verification + memory | main | Verification stays with me | all | test/build/smoke green, vault note | T11 |

## 5. Dependency graph

    T0 ─┬─ T1 (×3) ─┐
        └─ T2 ──────┼─ T3 ─────────────┐
                    ├─ T4a ─ T4b ──────┤
                    ├─ T5a ─ T5b ──────┼─ T7 ─ T8 ─ T9 ─ T10 ─ T11 ─ T12
                    └─ T6 ─────────────┘

## 6. Done criteria
- `storybook build` and `vitest` pass. The smoke test has 0 errors.
- Every component in the three inventories has at least one story.
- Each library renders in dark and light themes with no CSS leak between libraries.
- `new:library` and `new:component` make a working library / story.
- There is no Tauri or Leptos import in `libraries/`.

## 7. Decisions made during the work
| # | Decision | Reason |
|---|---|---|
| D16 | Helios keeps Tailwind v4. The root PostCSS chain is `@tailwindcss/postcss` → scope step. Helios theme CSS has `@import "tailwindcss"` with `@source` set to `libraries/helios/src`. | Helios markup is Tailwind classes. A 1:1 port needs the same utilities. The scope step then scopes the utilities and the Tailwind reset to `html.lib-helios`. |
| D17 | Helios charts use the `lightweight-charts` npm package (5.2.1, the same version as the vendored file), not the `window` global. | Normal ES module, tree-shaking, typed API. |
| D18 | Backend data (PriceChart windows, DataTable pages, search entries) becomes a fetch-function prop. Stories feed it with seeded synthetic data. | Libraries have no backend. |

## 8. Open items for T10 (collected during the work)
- preview.tsx: on standalone MDX pages, the Theme global is ignored (`DOCS_PREPARED` handler keeps the current data-theme). (from T3) — DONE T10a: theme read from the frame's own store.
- deepgit theme adds `body { overflow: auto }` to undo the app's `overflow: hidden`; check that it is the correct frame-level fix. (from T3) — DONE T10a: removed; the scope step turns html/body rules off on docs pages (no DeepGit story is taller than the viewport).
- Datum `src/assets/icons/dg/*.svg` (100 files) are proprietary DataGrip artwork (source NOTICE §2: license review required before redistribution). D19: keep them in this private, local repo, as the source repo does; flag to the user; replace them with intellij-community equivalents before any publication. (from T4a)
- Add the full OFL 1.1 text next to the Inter / JetBrains Mono fonts in deepgit and datum. (from T4a)
- Root vitest config: allow CSS `?raw` (`css: { include: [/\.css\?raw/] }`) so theme tests can drop `read-css.ts`. (from T4a) — DONE T10a (read-css.ts removed).
- CORE: library element-level rules (resets on h1/p/ul, body font/overflow) leak into the Storybook docs layout (`.sbdocs`), and docs font size leaks into components rendered in docs. Fix in the scope step / docs frame so library element rules do not reach docs layout, and story blocks in docs get the library's own base font. (from T7 deepgit) — DONE T10a (scope-css.ts docs guards; Datum/DeepGit workarounds removed).
- CORE: turn off Storybook onboarding UI ("Get started" checklist, "what's new" notification). (seen in T7 preview) — DONE T10a (main.ts core/features flags).
- deepgit MIGRATION.md: Gallery is now `DeepGit/Catalogue/Gallery` (DONE T10a). Manifests: add source repo URLs if known. (from T7 deepgit)
- CORE: docs pages in light theme: stories rendered in their own iframe (`inline: false`: Dialog, Modal, Toast, SearchModal, CommandPalette…) still render dark; the Theme global does not reach those iframes. (from T7 helios) — DONE T10a: nested story iframes follow the docs frame; channel payloads from child frames are ignored.
- Kept as in source (fidelity, report to user): Helios SplitPane handle not keyboard-focusable; CompareChart no accessible name; MetricStrip tips hover-only; ContextMenu rows not focusable. (from T7 helios)

- Kept as in source (fidelity): Datum Menu/GridMenu lack menu ARIA roles; Datum Tooltip is hover-only. (from T7 datum)

## 9. Status (2026-12-09)
All tasks T0–T12 are done. Final verification: `npm test` 87 files / 815 tests pass; `npm run typecheck` clean;
`npm run build-storybook` passes (409 stories, 115 docs pages); `npm run smoke` 1048 pages (all entries × dark/light), 0 failures;
no Tauri/Leptos/wasm imports in `libraries/`; no duplicate `@keyframes` in the built CSS. Every §8 item is fixed, except
those listed as "kept as in source" (fidelity) and the D19 DataGrip icon license review, which is the user's decision.
