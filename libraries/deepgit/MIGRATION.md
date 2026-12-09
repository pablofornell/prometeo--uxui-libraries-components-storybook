# DeepGit inventory (source: prometeo-deepgit/src/components/ui)

## Components (each needs ≥1 story)
- [x] AppLogo (needs features/welcome/logoData → copy)  -> story `DeepGit/Brand/AppLogo`
- [x] Avatar  -> story `DeepGit/Primitives/Avatar`
- [x] Badge, Pill  -> story `DeepGit/Primitives/Badge`
- [x] Button, IconButton  -> story `DeepGit/Primitives/Button`
- [x] Checkbox  -> story `DeepGit/Primitives/Checkbox`
- [x] ConfirmDialog  -> story `DeepGit/Overlays/ConfirmDialog`
- [x] Dialog (+ openDialog, DialogHost)  -> story `DeepGit/Overlays/Dialog`
- [x] EmptyState  -> story `DeepGit/Layout/EmptyState`
- [x] Gallery (dev catalogue — fold into a "Gallery" story or docs page)  -> story `DeepGit/Catalogue/Gallery`
- [x] GitBits: RepoChip, RepoIcon, RefPill, RefPills, AheadBehind, StatusLetter  -> story `DeepGit/Git/GitBits`
- [x] HeaderSlot, HeaderSlotTarget  -> story `DeepGit/Layout/HeaderSlot`
- [x] Icon (+ icon set from icons.ts — show all icons)  -> story `DeepGit/Primitives/Icon (gallery of all icons)`
- [x] Kbd  -> story `DeepGit/Primitives/Kbd`
- [x] Menu (MenuHost, openMenu, openContextMenu)  -> story `DeepGit/Overlays/Menu`
- [x] Popup  -> story `DeepGit/Overlays/Popup`
- [x] SegmentedControl  -> story `DeepGit/Primitives/SegmentedControl`
- [x] Select  -> story `DeepGit/Primitives/Select`
- [x] Spinner, ProgressBar  -> story `DeepGit/Primitives/Spinner`
- [x] Splitter  -> story `DeepGit/Layout/Splitter`
- [x] TextField, SearchField  -> story `DeepGit/Primitives/TextField`
- [x] Toast (ToastHost, toast())  -> story `DeepGit/Overlays/Toast`
- [x] Tooltip (TooltipHost, tip, use:tooltip)  -> story `DeepGit/Overlays/Tooltip`
- [x] Tree  -> story `DeepGit/Layout/Tree`
- [x] VirtualList  -> story `DeepGit/Layout/VirtualList`
- [x] WindowControls  -> story `DeepGit/Layout/WindowControls`

## Pure modules + tests to move
dialogGeometry, editMenu, menuFilter, menuGeometry, splitterMath, treeExpand, util (all with *.test.ts), dragState, icons, contextGuard, index.

## Couplings to cut
| Coupling | Used by | Action |
|---|---|---|
| api/types (FileStatus, RefLabel) | GitBits, util | copy types |
| api/window (Tauri) | WindowControls | onClose/onMinimize/onToggleMaximize props |
| state/persist | Splitter | small local localStorage helper or prop |
| state/keymap trackOverlay, state/overlays | Popup, Menu, Dialog | library-owned overlay module |
| state/metrics cssPx | Tree | copy |
| state/dateFormat formatRelative | util | copy if pure |
| state/alertsCore alertText | Toast | copy if pure |
| features/welcome/logoData | AppLogo | copy |
| Tauri clipboard plugin | contextGuard | navigator.clipboard |
| import.meta.env.DEV | contextGuard | keep (Vite) or flag |

## Theme
src/theme: fonts.css + fonts/ (Inter, JetBrains Mono TTF), tokens.css, extra.css, colors.css; src/styles/global.css. Load order: fonts, tokens, extra, colors, global, then components/ui/ui.css. data-theme on <html>. `--dg-text-scale` written by state/appearance.ts; `--dg-toast-width` set by app shell (give a default). theme/contrast.ts + colors.test.ts move too (adjust glob).

## Status (T3)
- Pure modules moved with their tests into `src/components/` (dialogGeometry, editMenu, menuFilter, menuGeometry, splitterMath, treeExpand, util; `contextGuard` has a "TextContextMenu" story under Menu; `dragState`, `icons` exported from the barrel); theme contrast test in `src/theme/colors.test.ts`.
- Couplings: `internal/overlays.ts` (trackOverlay, dialog depth), `internal/persist.ts`, `internal/metrics.ts`, `internal/dateFormat.ts`, `internal/alertsCore.ts` (alertText only), `internal/logoData.ts`, `src/types.ts` (FileStatus, RefKind, RefLabel); WindowControls takes callbacks; contextGuard uses `navigator.clipboard`.
