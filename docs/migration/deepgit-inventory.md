# DeepGit inventory (source: prometeo-deepgit/src/components/ui)

## Components (each needs ≥1 story)
- [ ] AppLogo (needs features/welcome/logoData → copy)
- [ ] Avatar
- [ ] Badge, Pill
- [ ] Button, IconButton
- [ ] Checkbox
- [ ] ConfirmDialog
- [ ] Dialog (+ openDialog, DialogHost)
- [ ] EmptyState
- [ ] Gallery (dev catalogue — fold into a "Gallery" story or docs page)
- [ ] GitBits: RepoChip, RepoIcon, RefPill, RefPills, AheadBehind, StatusLetter
- [ ] HeaderSlot, HeaderSlotTarget
- [ ] Icon (+ icon set from icons.ts — show all icons)
- [ ] Kbd
- [ ] Menu (MenuHost, openMenu, openContextMenu)
- [ ] Popup
- [ ] SegmentedControl
- [ ] Select
- [ ] Spinner, ProgressBar
- [ ] Splitter
- [ ] TextField, SearchField
- [ ] Toast (ToastHost, toast())
- [ ] Tooltip (TooltipHost, tip, use:tooltip)
- [ ] Tree
- [ ] VirtualList
- [ ] WindowControls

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
| @tauri-apps/plugin-clipboard-manager | contextGuard | navigator.clipboard |
| import.meta.env.DEV | contextGuard | keep (Vite) or flag |

## Theme
src/theme: fonts.css + fonts/ (Inter, JetBrains Mono TTF), tokens.css, extra.css, colors.css; src/styles/global.css. Load order: fonts, tokens, extra, colors, global, then components/ui/ui.css. data-theme on <html>. `--dg-text-scale` written by state/appearance.ts; `--dg-toast-width` set by app shell (give a default). theme/contrast.ts + colors.test.ts move too (adjust glob).
