/**
 * Library settings: the subset of the app's settings store (src/state/settings.ts) that the components read, with the app's
 * defaults. There is no persistence and no Settings dialog here: the host calls `configureDatum(partial)`.
 *
 * Contract for components: read through `settings.x` (reactive), never cache the value. Appearance switches that only need a
 * CSS rule (`data-compact`, `data-tree-guides`, ...) and the `--dg-*` tokens the app wrote inline on <html> are applied to the
 * document by `configureDatum`; before the first call the CSS defaults of src/theme/index.css are in force (same values).
 */
import { createStore } from "solid-js/store";
import { setKeymapOverrides } from "./actions";

/** Allowed editor font size in px (the font size actions and the Ctrl+wheel zoom keep to this range). */
export const EDITOR_FONT_MIN = 8;
export const EDITOR_FONT_MAX = 48;

export interface Settings {
  /** Rows fetched per page in result and table grids (DataGrip default 500). 0 = all. */
  gridPageSize: number;
  /** Editor font size in px (DataGrip default 13). */
  editorFontSize: number;
  /** Ctrl (Cmd on macOS) + mouse wheel over a script editor changes `editorFontSize`. */
  editorWheelZoom: boolean;
  /** Editor line height multiplier (DataGrip default 1.2). */
  editorLineHeight: number;
  editorLineNumbers: boolean;
  /** Text used to show NULL in grids. */
  gridNullText: string;
  defaultTxMode: "auto" | "manual";
  /** What Ctrl+Enter runs when the caret is inside a statement that has an attached comment. */
  execCaretInside: "ask" | "smallest" | "largest";
  /** Alternate shading of every second grid row. */
  gridAlternateRows: boolean;
  editorIndentGuides: boolean;
  /** Case of the keywords after Reformat Code. */
  sqlKeywordCase: "keep" | "upper" | "lower";
  sqlInsertTableAlias: boolean;
  /** User edits of the keymap: action id -> its complete shortcut list. Pushed to the action registry. */
  keymapOverrides: Record<string, string[]>;
  uiCustomFont: boolean;
  uiFontFamily: "inter" | "system";
  /** Appearance > Compact mode: 22 px tree rows and 24 px menu rows. */
  compactMode: boolean;
  /** Color by data source: tint tree rows, editor tabs and consoles with the data source color. */
  dataSourceColors: boolean;
  /** Strength of that tint in percent of the theme's tint (100 = the theme default). */
  dataSourceColorIntensity: number;
  /** Use project colors in the main toolbar (needs `dataSourceColors`). */
  projectColors: boolean;
  /** Display icons in menu items. */
  menuIcons: boolean;
  treeIndentGuides: boolean;
  treeSmallIndents: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  gridPageSize: 500,
  editorFontSize: 13,
  editorWheelZoom: true,
  editorLineHeight: 1.2,
  editorLineNumbers: true,
  gridNullText: "<null>",
  defaultTxMode: "auto",
  execCaretInside: "ask",
  gridAlternateRows: false,
  editorIndentGuides: true,
  sqlKeywordCase: "upper",
  sqlInsertTableAlias: true,
  keymapOverrides: {},
  uiCustomFont: false,
  uiFontFamily: "inter",
  compactMode: false,
  dataSourceColors: false,
  dataSourceColorIntensity: 100,
  projectColors: true,
  menuIcons: true,
  treeIndentGuides: false,
  treeSmallIndents: false,
};

const [settings, setSettings] = createStore<Settings>({ ...DEFAULT_SETTINGS });
export { settings };

/** Editor metrics for a font size and line height (DataGrip scale: 13 px at 1.2 = 22 px pitch, 8 px advance). */
export function editorMetrics(fontSize: number, lineHeight: number): { fontSize: number; pitch: number; cell: number } {
  return {
    fontSize,
    pitch: Math.max(10, Math.round(22 * (fontSize / 13) * (lineHeight / 1.2))),
    cell: Math.round(((8 * fontSize) / 13) * 100) / 100,
  };
}

const UI_FONT_INTER = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
const UI_FONT_SYSTEM = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Writes the switches and tokens that CSS reads onto <html> (what the app's `applyAppearance` and metrics effect did). */
function applyToDocument(): void {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  const flag = (name: string, on: boolean, off = "off") => (on ? el.removeAttribute(name) : el.setAttribute(name, off));
  const toggle = (name: string, on: boolean) => (on ? el.setAttribute(name, "") : el.removeAttribute(name));
  toggle("data-compact", settings.compactMode);
  flag("data-project-colors", settings.dataSourceColors && settings.projectColors);
  flag("data-menu-icons", settings.menuIcons);
  flag("data-editor-indent-guides", settings.editorIndentGuides);
  toggle("data-grid-alt", settings.gridAlternateRows);
  toggle("data-tree-guides", settings.treeIndentGuides);
  const st = el.style;
  // every data source tint is `color-mix(.. calc(var(--dg-ds-tint-mix) * var(--dg-ds-tint-k)) ..)`: 0 paints none
  st.setProperty("--dg-ds-tint-k", settings.dataSourceColors ? String(settings.dataSourceColorIntensity / 100) : "0");
  st.setProperty("--dg-font-ui", settings.uiCustomFont && settings.uiFontFamily === "system" ? UI_FONT_SYSTEM : UI_FONT_INTER);
  const m = editorMetrics(settings.editorFontSize, settings.editorLineHeight);
  st.setProperty("--dg-editor-font-size", m.fontSize + "px");
  st.setProperty("--dg-editor-line-pitch", m.pitch + "px");
  st.setProperty("--dg-editor-cell", m.cell + "px");
}

/** Changes settings (reactive for the components) and applies the appearance ones to the document. */
export function configureDatum(patch: Partial<Settings>): void {
  setSettings(patch);
  if (patch.keymapOverrides) setKeymapOverrides(settings.keymapOverrides);
  applyToDocument();
}

/** Back to the defaults (and the CSS defaults of the theme). */
export function resetDatum(): void {
  setSettings({ ...DEFAULT_SETTINGS });
  setKeymapOverrides({});
  applyToDocument();
}
