/** Shared shape types of the presentational shell. The app kept these in state/layout.ts and state/tabs.ts. */

export type ToolWindowAnchor = "left" | "right" | "bottom";
export type StretchDir = "left" | "right" | "top" | "bottom";

/** Kind of an editor tab; picks which view the host renders for it (the app uses console | table | ddl). */
export type TabKind = string;

export interface EditorTab {
  id: string;
  title: string;
  /** Icon name from src/assets/icons (e.g. "dg/console"), or an icon URL (starts with "/" or "data:"). */
  icon?: string;
  kind: TabKind;
  closeable: boolean;
  pinned: boolean;
  /** Unsaved/dirty marker shown on the tab. */
  modified?: boolean;
  /** Color of the tab's data source (tint). */
  color?: string;
  /** Free-form payload for the view (data source id, table ref, ...). */
  data?: unknown;
  /** Editor pane (split) the tab lives in; defaults to the first pane. */
  pane?: string;
}

/** A tool window button of the main toolbar. */
export interface ToolWindowButton {
  id: string;
  title: string;
  /** Icon name from src/assets/icons. */
  icon: string;
  shortcut?: string;
  /** The window is shown: the button is drawn selected. */
  visible?: boolean;
}
