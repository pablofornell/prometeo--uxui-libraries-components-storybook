# UULCS — UX/UI Library Component System

UULCS keeps UX/UI component libraries in one repository and documents them in Storybook.
Each library is a self-contained folder, and its global CSS is scoped, so libraries can be shown side by side without colliding.

## Requirements

- **Node.js >= 22.12** (required by Storybook 11, see `engines` in `package.json`). `.nvmrc` pins the major `22`: run `nvm use`.
- **npm** (the repo uses npm workspaces, locked in `package-lock.json`).

## Quick start

```bash
npm install
npm run storybook            # dev server on http://localhost:6006
npm run build-storybook      # static build in storybook-static/
npm test                     # Vitest: library tests, .storybook and scripts tests
npm run typecheck            # tsc --noEmit
```

The Storybook sidebar lists Welcome, then the guides, then the libraries A–Z, each with `Overview` first.

Smoke test (needs a build first). It loads every built story and docs page, per theme, and fails on page or console errors:

```bash
npm run build-storybook
npm run smoke -- --help
npm run smoke                # all pages, dark and light
```

Options (after `--`): `--dir storybook-static`, `--filter text`, `--themes dark,light`, `--shots dir`, `--concurrency 4`.
Exit codes: `0` all pages pass, `1` some page failed, `2` bad usage or unusable input.
It drives Chromium through Playwright; if the browser is missing, run `npx playwright install chromium`.

## Libraries

| Id | Display name | Source (repo · path · commit) | Ported from → framework | Story groups | Stories | Test files |
|---|---|---|---|---|---|---|
| `deepgit` | DeepGit | `prometeo-deepgit` · `src/components/ui` · `b508a59` | SolidJS → SolidJS | Brand, Catalogue, Git, Layout, Overlays, Primitives | 102 | 11 |
| `datum` | Datum | `prometeo-datagrip` · `src/components` · `ca302d6` | SolidJS → SolidJS | Editor, Grid, Layout, Navigation, Overlays, Primitives, Shell | 186 | 42 |
| `helios` | Helios | `helios-nautilus-backtester-ui` · `crates/backtester-ui/src/{components,charts}` · `a1e625b` | Leptos 0.8 → SolidJS | Charts, Data, Forms, Layout, Overlays, Primitives | 121 | 31 |

- **Stories**: `export const` in `libraries/<id>/src/**/*.stories.tsx` (the `default` meta export is not counted). 107 story files in total, 409 stories.
- **Test files**: `src/**/*.test.ts(x)` in each library. 84 in total.
- **Story groups**: the second segment of each story title (`<DisplayName>/<Group>/<Name>`).
- Recount: `grep -rE '^export const ' --include='*.stories.tsx' libraries/<id>/src | wc -l`

Each library has an `Overview` page first in the sidebar, and its own `MIGRATION.md` listing what was ported from the source repo.

## How it works

- **A library is a folder plus a manifest.** `libraries/<id>/` holds `package.json` (name `@uulcs/<id>`, with a `uulcs` field: `displayName`, `source`, `framework`, `originalFramework`, `accent`), `src/`, `docs/*.mdx` and, when needed, a `NOTICE`. Storybook finds libraries by glob, so nothing is registered by hand. `.storybook/libraries.ts` reads the manifests for the Welcome page and the overviews.
- **CSS scoping at build time.** `.storybook/scope-css.ts` (PostCSS) rewrites each library's CSS: `:root` and `html` become `html.lib-<id>`, other selectors get that prefix, and `@keyframes` names become `lib-<id>--<name>`. Docs-layout guards stop element resets from leaking into the Storybook docs pages. Library CSS is written as it was in the source app.
- **Runtime class.** The `withLibrary` decorator in `.storybook/preview.tsx` reads the story path and sets `<html class="lib-<id>" data-theme="dark|light">`.
- **Theme toolbar.** The global **Theme** (Dark by default, or Light) drives `data-theme` in the docs frame and in nested story iframes.
- **Theme loading.** `preview.tsx` loads every `libraries/*/src/theme/index.css` once. Stories import only their components.
- **Tailwind v4 (Helios).** `@tailwindcss/postcss` runs before the scope step. Helios uses `@import "tailwindcss" source(none)` with `@source "../"`, so it scans only its own sources.
- Deeper reading: [Theming & scoping](docs/guides/Theming-and-scoping.mdx), [Conventions](docs/guides/Conventions.mdx), and [CLAUDE.md](CLAUDE.md) (commands, portability rules). The plan is in [docs/plan.md](docs/plan.md).

## Create and iterate

```bash
npm run new:library -- acme --name "Acme"        # id: [a-z][a-z0-9-]*
npm install                                       # adds the new workspace to package-lock.json
npm run new:component -- acme Button --group Primitives
npm run storybook
```

- `new:library` writes `package.json`, `README.md`, `src/index.ts`, `src/theme/index.css` (starter tokens, dark and light) and `docs/Overview.mdx`. It refuses an existing folder and never overwrites a file.
- `new:component` takes a PascalCase name (`--group` defaults to `Primitives`). It writes `src/components/<Name>/<Name>.tsx`, `<Name>.css` and `<Name>.stories.tsx`, and appends an `export` line to `src/index.ts`. It refuses existing files, a clashing story title or a clashing export.
- Story titles are `<DisplayName>/<Group>/<Name>`. Each component gets a `Playground` story (controls) first, then one story per meaningful variant or state. Use `tags: ['autodocs']`.
- Components import their own CSS. Stories import their component only, never the theme.
- Story hosts that open overlays must reset module-level state (dialogs, menus, toasts) in `onCleanup`. See `libraries/helios/src/storybook/withHosts.tsx` for the pattern.
- Pure logic goes in its own module with a `*.test.ts` next to it, run by `npm test`.
- Runtime dependencies go in `libraries/<id>/package.json`. Shared runtimes (`solid-js`, `@codemirror/state`, `@codemirror/view`) are `peerDependencies`.
- Portability: no Tauri API and no Leptos/WASM imports in `libraries/`. Libraries do not import each other. Each library keeps its own fonts and licenses.

## Repository layout

```text
.storybook/          main.ts, preview.tsx (withLibrary, Theme), scope-css.ts, libraries.ts, manager.ts, blocks/, theme/
docs/                Welcome.mdx, guides/*.mdx, plan.md, migration/*-inventory.md, templates/
libraries/
  deepgit/           src/{components,theme}, src/index.ts, docs/, MIGRATION.md, NOTICE
  datum/             src/{ui,shell,grid,editor,internal,theme,assets,storybook}, docs/, licenses/, MIGRATION.md, NOTICE
  helios/            src/{components,charts,lib,theme,assets,storybook}, domain.ts, docs/, licenses/, MIGRATION.md, NOTICE
scripts/             new-library.mjs, new-component.mjs, smoke-stories.mjs, lib.mjs (+ tests)
.claude/agents/      role definitions for agents working on the repo
CLAUDE.md, LICENSE, package.json, tsconfig.base.json, tsconfig.json, vitest.config.ts, .nvmrc
```

## Licenses and provenance

The repository is under the **MIT License** ([LICENSE](LICENSE)). Each library has a `NOTICE` with the licenses of what it bundles.

| Library | Material | License | Where |
|---|---|---|---|
| `deepgit` | Source, migrated from `prometeo-deepgit` | MIT | `libraries/deepgit/NOTICE` |
| `deepgit` | Inter and JetBrains Mono fonts | SIL OFL 1.1 | `src/theme/fonts/OFL-*.txt` |
| `datum` | Source, migrated from `prometeo-datagrip` | MIT | `libraries/datum/NOTICE` |
| `datum` | IntelliJ Platform icons (`src/assets/icons/*.svg`) and theme values | Apache-2.0 | `libraries/datum/licenses/Apache-2.0.txt` |
| `datum` | Inter and JetBrains Mono fonts | SIL OFL 1.1 | `src/theme/fonts/OFL-*.txt` |
| `datum` | DataGrip artwork (`src/assets/icons/dg/*.svg`) | **Proprietary, review required** | see the warning below |
| `helios` | Source, ported from `helios-nautilus-backtester-ui` | MIT | `libraries/helios/NOTICE` |
| `helios` | TradingView Lightweight Charts 5.2.1 (npm) | Apache-2.0 | `licenses/lightweight-charts.LICENSE`, `licenses/lightweight-charts.NOTICE` |

`DataGrip`, `IntelliJ`, `JetBrains Mono` are trademarks of JetBrains s.r.o.; `Inter` is a trademark of Rasmus Andersson. Datum is an independent project, not affiliated with JetBrains.

> [!WARNING]
> **`libraries/datum/src/assets/icons/dg/*.svg` (100 files) are proprietary JetBrains DataGrip artwork.**
> They were extracted from a locally installed DataGrip and are not covered by the Apache-2.0 license (see `libraries/datum/NOTICE`, section 2).
> Do not publish or redistribute this repository, or any build that contains them, until a license review is done.
> Before any publication, replace them with intellij-community equivalents or original artwork.

## Known limitations

- **Accessibility gaps kept for fidelity** with the source app (Helios): the `SplitPane` handle is not keyboard-focusable, `CompareChart` has no accessible name, `MetricStrip` tips are hover-only, and `ContextMenu` rows are not focusable. Datum: `Menu` and `GridMenu` have no `role="menu"`/`menuitem` ARIA, and `Tooltip` opens on hover only, never on keyboard focus.
- **Docs-layout CSS guards** (`.storybook/scope-css.ts`) depend on Storybook DOM details (`#storybook-docs[hidden]`, `.sb-story`). Re-check the docs pages after a Storybook upgrade.
- **Datum `ValueEditor`**: when Save, Load, Cancel and OK are all shown, the compact text dialog wraps OK onto a second footer row (original CSS, kept).
- **Provenance is not linked yet.** Manifest `source.repo` holds repository names, not URLs.
- **Not published.** Every package is `private: true`; nothing is released to npm.
