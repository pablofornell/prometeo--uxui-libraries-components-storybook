# Helios

Component library `@uulcs/helios`: the design system of Nautilus Backtester UI, ported from Rust/Leptos 0.8
to SolidJS + TypeScript (see `MIGRATION.md`). Documented in Storybook under `Helios/*`.

- Components: `src/components/<Name>.tsx` (+ `<Name>.stories.tsx`, `<name>.test.ts`)
- Pure modules: `src/lib/*.ts` (fmt, fuzzy, numeric, params, vwindow, search, nav, storage, shortcuts)
- Domain types: `src/domain.ts`
- Theme: `src/theme/index.css` (Tailwind v4 + tokens; Storybook scopes it to `html.lib-helios`)
- Story helpers: `src/storybook/` (`withHosts` decorator, seeded synthetic data)
- Docs: `docs/Overview.mdx` · Licenses: `NOTICE`, `licenses/`
