// Public entry of Datum: ui kit, presentational shell, data grid, SQL editor and the small internal modules they build on.
// The theme (src/theme/index.css) is loaded by the host; Storybook loads it automatically.

export * from "./ui";

export { AppFrame, Shell, GAP, MIN_LEFT, MIN_RIGHT, MIN_BOTTOM, MIN_EDITOR_W, MIN_EDITOR_H } from "./shell/Shell";
export type { AppFrameProps, ShellProps } from "./shell/Shell";
export { MainToolbar } from "./shell/MainToolbar";
export type { MainToolbarProps, MenuBarEntry } from "./shell/MainToolbar";
export { StatusBar } from "./shell/StatusBar";
export type { StatusBarProps, StatusCrumb, StatusPosition, StatusTask } from "./shell/StatusBar";
export { ToolWindowPanel, toolWindowOptions } from "./shell/ToolWindowPanel";
export type { ToolWindowOptionsInput, ToolWindowPanelProps } from "./shell/ToolWindowPanel";
export { EditorArea } from "./shell/EditorArea";
export type { EditorAreaProps } from "./shell/EditorArea";
export { EditorEmptyPlaceholder, EditorViewPlaceholder, ExplorerBodyPlaceholder, ExplorerToolbarPlaceholder, OutputBodyPlaceholder } from "./shell/Placeholders";
export { AboutDialog } from "./shell/AboutDialog";
export type { AboutDialogProps } from "./shell/AboutDialog";
export { APP_AUTHOR, APP_NAME, aboutRows, formatBuildDate, formatVersionInfo, platformName } from "./shell/aboutInfo";
export type { AboutInfo } from "./shell/aboutInfo";
export type { EditorTab, StretchDir, TabKind, ToolWindowAnchor, ToolWindowButton } from "./shell/types";

// internal modules (also the base of the grid / editor parts)
export { configureDatum, resetDatum, settings, DEFAULT_SETTINGS, EDITOR_FONT_MAX, EDITOR_FONT_MIN, editorMetrics } from "./internal/settings";
export type { Settings } from "./internal/settings";
export {
  actionShortcut,
  defaultShortcuts,
  effectiveShortcuts,
  getAction,
  installKeymap,
  isActionEnabled,
  listActions,
  registerAction,
  registerActions,
  runAction,
  setKeymapOverrides,
  shortcutMatches,
} from "./internal/actions";
export type { Action } from "./internal/actions";
export { theme } from "./internal/theme";
export type { ThemeName } from "./internal/theme";
export { Slot, getSlot, registerSlot } from "./internal/slots";
export { hasPane, leaf, leaves, oppositePane, removeLeaf, splitIds, splitLeaf } from "./internal/panes";
export type { PaneTree, SplitDir } from "./internal/panes";

// data grid (src/grid): the grid barrel plus the pieces it is made of. Renamed against the ui kit / the editor:
// GridMenu's `MenuItem` -> `GridMenuItem`, the pending SQL preview's `highlightSql` -> `highlightPreviewSql`.
export {
  DataGrid,
  ROW_H,
  HEADER_H,
  GridToolbar,
  GridFilterBar,
  GridPagingPill,
  GridMenu,
  ValueEditor,
  PendingSqlPreview,
  ManageColumns,
  DEFAULT_FIND_OPTIONS,
  makeMatcher,
  findNextMatch,
  TextView,
  formatRows,
  formatTsv,
  formatCsv,
  formatJson,
  formatSqlInsert,
  formatMarkdown,
  COPY_FORMAT_LABELS,
  classifyType,
  displayCell,
  editText,
  parseEdit,
  DEFAULT_VALUE,
  isDefaultCell,
  isBinaryCell,
  NEW_ROW,
} from "./grid";
export { highlightSql as highlightPreviewSql } from "./grid/SqlPreview";
export type {
  DataGridProps,
  SelectionInfo,
  ColumnsState,
  GridToolbarProps,
  GridFilterBarProps,
  GridPagingPillProps,
  PageSize,
  PendingSqlPreviewProps,
  FindOptions,
  CopyColumn,
  CopyOptions,
  BinaryCell,
  Cell,
  ChangeKind,
  ColumnKind,
  CopyFormat,
  DataGridApi,
  DefaultCell,
  GridChange,
  GridColumn,
  GridViewState,
  SideTab,
  SortDir,
  SortSpec,
  ViewMode,
} from "./grid";
export type { MenuItem as GridMenuItem } from "./grid/GridMenu";
export type { GridNavigation, GridNavTarget, CellPos, SelRange } from "./grid/types";
export { ColumnSearchBar, MatchedText } from "./grid/ColumnSearchBar";
export type { ColumnSearchBarProps } from "./grid/ColumnSearchBar";
export { DateEditor } from "./grid/DateEditor";
export { FindBar } from "./grid/FindBar";
export type { FindBarProps } from "./grid/FindBar";
export { LocalFilterPopup } from "./grid/LocalFilterPopup";
export type { LocalFilterPopupProps } from "./grid/LocalFilterPopup";
export type { ManageColumnsProps } from "./grid/ManageColumns";
export { SidePanel } from "./grid/SidePanel";
export type { SideDock, SidePanelProps } from "./grid/SidePanel";
export type { ValueEditorProps } from "./grid/ValueEditor";
export { HexView } from "./grid/value/HexView";
export { ImageView } from "./grid/value/ImageView";
export { JsonTree } from "./grid/value/JsonTree";
export type { LoadValueFile, PickedValueFile, SaveValueFile, ValueFile } from "./grid/value/files";
export type { CellFull, CellSource } from "./grid/value/types";
export { MAX_VALUE_BYTES, base64ToBytes, bytesToBase64, bytesToHex, hexToBytes, formatBytes, utf8Decode, utf8Encode } from "./grid/value/bytes";
export { detectImage, IMAGE_EXTENSION, IMAGE_MIME } from "./grid/value/magic";
export type { ImageKind } from "./grid/value/magic";
export { parseJsonText, flattenJson, valueText } from "./grid/value/json";
export { computeAggregates, formatStat } from "./grid/aggregates";
export type { Aggregates } from "./grid/aggregates";
export { createPending } from "./grid/pending";
export type { Pending } from "./grid/pending";
// pure SQL builder of the table editor (the app's features/table/sql.ts)
export {
  quoteIdent,
  qualifiedName,
  selectSql,
  limitedSql,
  tableQuerySql,
  sortToOrderBy,
  orderByToSort,
  quoteString,
  literal,
  FILTER_OPS,
  buildCondition,
  appendCondition,
  toRowChanges,
  changeStatements,
  previewSql,
  generateRowSql,
  rowStatements,
  sqlCopiedNotice,
} from "./grid/sql/sql";
export type { FilterOp, RowSqlColumn, RowSqlKind, RowSqlRow } from "./grid/sql/sql";
export { isKeyword } from "./grid/sql/keywords";
// database types the grid and the SQL builder share (subset of the app's api/types.ts)
export type { ColumnMeta, Driver, NodeKind, ObjectRef, RowChange } from "./types";

// SQL editor (src/editor)
export {
  SqlEditor,
  splitStatements,
  statementAt,
  formatScript,
  formatStatement,
  setCompletionExtrasProvider,
  highlightSql,
} from "./editor";
export type {
  Statement,
  CompletionExtras,
  ExtrasProvider,
  ExtrasQuery,
  NavHandlers,
  NavTarget,
  Dialect,
  EditorError,
  ExecMark,
  ExecuteRequest,
  Range,
  SchemaColumn,
  SchemaNode,
  SchemaRoutine,
  SchemaSnapshot,
  SchemaTable,
  SqlEditorHandle,
  SqlEditorProps,
  TableKind,
} from "./editor";
