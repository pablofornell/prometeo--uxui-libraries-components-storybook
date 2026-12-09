/**
 * Public entry of the DeepGit library (the barrel of the original `components/ui`).
 *   import { Button, Icon, openContextMenu, toast, openDialog } from "@uulcs/deepgit";
 * Importing this module also loads the component CSS (`ui.css`); the theme tokens come from `theme/index.css`.
 */
import "./components/ui.css";

export * from "./components/icons";
export * from "./components/util";
export { Icon, type IconProps } from "./components/Icon";
export { AppLogo, type AppLogoProps } from "./components/AppLogo";
export { Button, IconButton, type ButtonProps, type IconButtonProps } from "./components/Button";
export { TextField, SearchField, type TextFieldProps, type SearchFieldProps } from "./components/TextField";
export { Checkbox, type CheckboxProps } from "./components/Checkbox";
export { Select, type SelectProps, type SelectOption } from "./components/Select";
export { MenuHost, openContextMenu, openMenu, closeMenu, isMenuOpen, type MenuItem, type MenuSearch } from "./components/Menu";
export { Popup, type PopupProps, type PopupPlacement } from "./components/Popup";
export { Dialog, DialogHost, openDialog, hasOpenDialog, closeAllDialogs, moveDialogBy, type DialogProps, type DialogAction, type DialogComponentProps } from "./components/Dialog";
export { type PendingReanchor, reanchorClick, reanchorResized, reanchorScale } from "./components/dialogGeometry";
export { ConfirmDialog, type ConfirmProps, type ConfirmResult, type ConfirmCheckbox } from "./components/ConfirmDialog";
export {
  ToastHost, toast, dismissToast, dismissAllToasts, setToastAlertSink, type ToastAlert, notifications, unreadCount, markNotificationsRead, clearNotifications,
  type ToastOptions, type ToastAction, type ToastKind, type Notification,
} from "./components/Toast";
export { TooltipHost, tooltip, tip, type TooltipValue } from "./components/Tooltip";
export { Splitter, loadSplitSize, type SplitterProps } from "./components/Splitter";
export { splitDragging } from "./components/dragState";
export { VirtualList, type VirtualListProps, type VirtualListApi } from "./components/VirtualList";
export { Tree, createExpanded, type TreeProps, type TreeApi, type TreeRowInfo } from "./components/Tree";
export { Badge, Pill, type BadgeProps, type PillProps } from "./components/Badge";
export { Kbd, type KbdProps } from "./components/Kbd";
export { Spinner, ProgressBar, type ProgressBarProps } from "./components/Spinner";
export { EmptyState, type EmptyStateProps } from "./components/EmptyState";
export { SegmentedControl, type SegmentedControlProps, type SegmentOption } from "./components/SegmentedControl";
export { Avatar, type AvatarProps } from "./components/Avatar";
export {
  RepoChip, RepoIcon, RefPill, RefPills, AheadBehind, StatusLetter,
  type RepoChipProps, type RefPillProps, type RefPillsProps, type AheadBehindProps,
} from "./components/GitBits";
export { WindowControls, dragRegion, dragRegionFor, type WindowControlsProps } from "./components/WindowControls";
export { HeaderSlot, HeaderSlotTarget, type HeaderSlotName } from "./components/HeaderSlot";
export { isOverlayOpen } from "./internal/overlays";
// Host API. `cssPx` caches the resolved size of tokens built on `--dg-text-scale`: after a host changes that variable (or the
// font size / UI scale) it MUST call `bumpAppearance()` (or use `setTextScale(n)`, which does both) so the caches refresh.
export { bumpAppearance, cssPx, setTextScale } from "./internal/metrics";
export { installContextMenuGuard } from "./components/contextGuard";
export type { FileStatus, RefKind, RefLabel } from "./types";
