/**
 * Sample data for the stories and the shell tests: the main menu structure, a few registry actions, tool window buttons,
 * a database explorer tree with lazy children, and editor tabs. In the app these came from the stores (state/layout,
 * state/tabs) and from menus.ts / tabMenu.ts / quick-switch.ts; here they are plain data, so nothing app-bound remains.
 * Stories only: the library barrel does not export this file.
 */
import { type Action, registerActions } from "../internal/actions";
import { leaf, type PaneTree } from "../internal/panes";
import { showOsd } from "../ui/Osd";
import type { MenuItem } from "../ui/Menu";
import type { TreeItem } from "../ui/Tree";
import type { MenuBarEntry } from "./MainToolbar";
import type { EditorTab, ToolWindowButton } from "./types";

// ---------------------------------------------------------------- actions

/** id, title, shortcut. The sample action only shows an OSD message: the point is how menus and buttons read the registry. */
const ACTIONS: [string, string, string?][] = [
  ["db.newConsole", "New Query Console", "Ctrl+Shift+Q"],
  ["db.newDataSource", "Data Source"],
  ["file.newScratch", "Scratch File", "Ctrl+Alt+Shift+Insert"],
  ["file.open", "Open…", "Ctrl+O"],
  ["app.settings", "Settings…", "Ctrl+Alt+S"],
  ["db.dataSources", "Data Sources…", "Ctrl+Alt+Shift+S"],
  ["app.exportSettings", "Export Settings…"],
  ["app.importSettings", "Import Settings…"],
  ["file.saveAll", "Save All", "Ctrl+S"],
  ["file.reload", "Reload All from Disk", "Ctrl+Alt+Y"],
  ["grid.export", "Export Data to File", "Ctrl+Shift+E"],
  ["app.exit", "Exit"],
  ["edit.undo", "Undo", "Ctrl+Z"],
  ["edit.redo", "Redo", "Ctrl+Shift+Z"],
  ["edit.cut", "Cut", "Ctrl+X"],
  ["edit.copy", "Copy", "Ctrl+C"],
  ["db.copyReference", "Copy Reference", "Ctrl+Alt+Shift+C"],
  ["edit.paste", "Paste", "Ctrl+V"],
  ["edit.delete", "Delete", "Delete"],
  ["edit.selectAll", "Select All", "Ctrl+A"],
  ["edit.find", "Find…", "Ctrl+F"],
  ["edit.replace", "Replace…", "Ctrl+R"],
  ["db.findUsages", "Find Usages", "Alt+F7"],
  ["code.reformat", "Reformat Code", "Ctrl+Alt+L"],
  ["code.comment", "Comment with Line Comment", "Ctrl+/"],
  ["code.commentBlock", "Comment with Block Comment", "Ctrl+Shift+/"],
  ["db.rename", "Rename…", "Shift+F6"],
  ["db.modifyObject", "Modify Object…", "Ctrl+F6"],
  ["edit.toggleCase", "Toggle Case", "Ctrl+Shift+U"],
  ["edit.joinLines", "Join Lines", "Ctrl+Shift+J"],
  ["edit.duplicateLines", "Duplicate Line or Selection", "Ctrl+D"],
  ["edit.sortLines", "Sort Lines"],
  ["toolwindow.explorer", "Database Explorer", "Alt+1"],
  ["toolwindow.files", "Files", "Alt+4"],
  ["toolwindow.output", "Database Output", "Alt+8"],
  ["toolwindow.services", "Services"],
  ["theme.system", "Sync with OS"],
  ["theme.dark", "Islands Dark"],
  ["theme.light", "Islands Light"],
  ["view.fontIncrease", "Increase Font Size", "Ctrl+Shift+="],
  ["view.fontDecrease", "Decrease Font Size", "Ctrl+Shift+-"],
  ["view.fontReset", "Reset Font Size"],
  ["view.zoomIn", "Zoom In", "Ctrl+="],
  ["view.zoomOut", "Zoom Out", "Ctrl+-"],
  ["view.zoomReset", "Reset Zoom", "Ctrl+0"],
  ["nav.back", "Back", "Ctrl+Alt+Left"],
  ["nav.forward", "Forward", "Ctrl+Alt+Right"],
  ["nav.searchEverywhere", "Search Everywhere", "Shift Shift"],
  ["nav.gotoObject", "Go to Database Object", "Ctrl+N"],
  ["db.gotoDdl", "Go to DDL", "Ctrl+B"],
  ["db.editData", "Edit Data", "F4"],
  ["explorer.locate", "Locate in Database Explorer", "Alt+F1"],
  ["sql.execute", "Execute", "Ctrl+Enter"],
  ["sql.executeScript", "Execute Script", "Ctrl+Shift+F10"],
  ["sql.explainPlan", "Explain Plan", "Ctrl+Shift+Alt+E"],
  ["sql.explainAnalyse", "Explain Analyse"],
  ["sql.cancel", "Cancel Running Statements", "Ctrl+F2"],
  ["sql.commit", "Commit", "Ctrl+Alt+Enter"],
  ["sql.rollback", "Rollback"],
  ["sql.history", "Query History", "Ctrl+Alt+H"],
  ["window.resetLayout", "Restore Default Layout", "Ctrl+Shift+F12"],
  ["toolwindow.hideActive", "Hide Active Tool Window", "Shift+Escape"],
  ["toolwindow.hideAll", "Hide All Windows", "Ctrl+Shift+F12"],
  ["editor.splitRight", "Split Right"],
  ["editor.splitDown", "Split Down"],
  ["tab.close", "Close Tab", "Ctrl+F4"],
  ["tab.closeOthers", "Close Other Tabs"],
  ["tab.closeAll", "Close All Tabs"],
  ["tab.next", "Next Tab", "Alt+Right"],
  ["tab.prev", "Previous Tab", "Alt+Left"],
  ["nav.findAction", "Find Action…", "Ctrl+Shift+A"],
  ["help.about", "About"],
  ["app.themePopup", "Theme…"],
  ["app.keymapPopup", "Keymap…"],
];

/**
 * Registers the sample actions (the ones MAIN_MENU points at). Left out on purpose: `mcp.toggleView`, `diagram.show`, `tab.reopen`,
 * `editor.unsplit`, the `run.*` entries and `nav.gotoFile` / `nav.gotoText`: their menu items are `optional`, so they disappear,
 * like the items of a feature the app has not registered. Returns the disposer.
 */
export function registerSampleActions(overrides: Record<string, () => void> = {}): () => void {
  const list: Action[] = ACTIONS.map(([id, title, shortcut]) => ({
    id,
    title,
    shortcut,
    run: overrides[id] ?? (() => showOsd(title.replace(/…$/, ""))),
  }));
  return registerActions(list);
}

// ---------------------------------------------------------------- menus (menus.ts)

const sep: MenuItem = { type: "separator" };

/** Registry item with a mnemonic letter. */
const a = (action: string, mnemonic?: string, extra: Partial<Extract<MenuItem, { action?: string }>> = {}): MenuItem => ({ action, mnemonic, ...extra });
/** Same, but only present once the action is registered. */
const opt = (action: string, mnemonic?: string, extra: Partial<Extract<MenuItem, { action?: string }>> = {}): MenuItem => ({ action, mnemonic, optional: true, ...extra });
const sub = (label: string, mnemonic: string | undefined, children: MenuItem[], extra: Partial<Extract<MenuItem, { action?: string }>> = {}): MenuItem => ({ label, mnemonic, children, ...extra });

/** View > Tool Windows (the app builds it from its tool window registry). */
const toolWindowMenuItems = (): MenuItem[] => [
  a("toolwindow.explorer", undefined, { icon: "dg/dbms" }),
  a("toolwindow.files", undefined, { icon: "project" }),
  a("toolwindow.output", undefined, { icon: "dg/dbms-output" }),
  a("toolwindow.services", undefined, { icon: "services" }),
];

/** Main menu structure laid out like DataGrip's: File Edit View Navigate Run Window Help. */
export const MAIN_MENU: MenuBarEntry[] = [
  {
    label: "File",
    mnemonic: "F",
    items: [
      sub("New", "N", [a("db.newConsole", "Q"), opt("db.newDataSource", "D"), opt("file.newScratch", "S")]),
      opt("file.open", "O"),
      sep,
      a("app.settings", "t"),
      a("db.dataSources", "D"),
      sub("Manage IDE Settings", "M", [a("app.exportSettings", "E"), a("app.importSettings", "I")]),
      sep,
      opt("file.saveAll", "l"),
      opt("file.reload", "R"),
      sep,
      opt("grid.export", "E"),
      sep,
      a("app.exit", "x"),
    ],
  },
  {
    label: "Edit",
    mnemonic: "E",
    items: [
      a("edit.undo", "U"),
      a("edit.redo", "R"),
      sep,
      a("edit.cut", "t"),
      a("edit.copy", "C"),
      a("db.copyReference", "y", { label: "Copy Path/Reference…" }),
      a("edit.paste", "P"),
      a("edit.delete", "D"),
      sub("Selection", "S", [a("edit.selectAll", "A")]),
      sep,
      a("edit.find", "F"),
      a("edit.replace", "e"),
      opt("db.findUsages"),
      sep,
      a("code.reformat", "o"),
      a("code.comment", "L"),
      a("code.commentBlock", "B"),
      sep,
      sub("Refactor", undefined, [a("db.rename", "R"), opt("db.modifyObject", "M")]),
      sep,
      a("edit.toggleCase", "g"),
      a("edit.joinLines", "J"),
      a("edit.duplicateLines", "i"),
      a("edit.sortLines", "n"),
    ],
  },
  {
    label: "View",
    mnemonic: "V",
    items: [
      sub("Tool Windows", "T", toolWindowMenuItems()),
      opt("mcp.toggleView", "M"),
      sub("Appearance", "A", [a("theme.system"), a("theme.dark"), a("theme.light")]),
      sep,
      opt("nav.recentFiles", "F"),
      sep,
      a("view.fontIncrease", "I"),
      a("view.fontDecrease", "D"),
      a("view.fontReset", "R"),
      sep,
      opt("view.zoomIn", "Z"),
      opt("view.zoomOut", "O"),
      opt("view.zoomReset", "S"),
    ],
  },
  {
    label: "Navigate",
    mnemonic: "N",
    items: [
      a("nav.back", "B"),
      a("nav.forward", "F"),
      sep,
      a("nav.searchEverywhere", "S"),
      sep,
      a("nav.gotoObject", "D", { label: "Database Object…" }),
      opt("nav.gotoFile", "i", { label: "File…" }),
      opt("nav.gotoText", "T", { label: "Text…" }),
      sep,
      a("db.gotoDdl", "G"),
      a("db.editData", "E"),
      opt("diagram.show"),
      a("explorer.locate", "O", { label: "Scroll from Editor" }),
    ],
  },
  {
    label: "Run",
    mnemonic: "R",
    items: [
      a("sql.execute", "E"),
      a("sql.executeScript", "S"),
      a("sql.explainPlan", "P"),
      a("sql.explainAnalyse", "A"),
      a("sql.cancel", "C"),
      a("grid.export", "x", { label: "Export Data to File" }),
      sep,
      a("sql.commit", "m"),
      a("sql.rollback", "R"),
      sep,
      a("sql.history", "H"),
      opt("run.file", "F", { label: "Run File" }),
      opt("run.chooseConfiguration", "u"),
      opt("run.sqlScript", "q"),
      opt("run.editConfigurations", "g"),
      sep,
      { label: "Import Data from File(s)…", mnemonic: "I", enabled: false },
    ],
  },
  {
    label: "Window",
    mnemonic: "W",
    items: [
      sub("Layouts", "L", [a("window.resetLayout", "R")]),
      sub("Active Tool Window", "A", [
        a("toolwindow.hideActive", "H"),
        opt("toolwindow.maximize", "M"),
        a("toolwindow.hideAll", "A"),
        sub("Move To", "o", [opt("toolwindow.moveTo.left", "L"), opt("toolwindow.moveTo.right", "R"), opt("toolwindow.moveTo.bottom", "B")]),
        sub("Resize", "z", [
          opt("toolwindow.stretch.left", "L"),
          opt("toolwindow.stretch.right", "R"),
          opt("toolwindow.stretch.top", "T"),
          opt("toolwindow.stretch.bottom", "B"),
        ]),
      ]),
      sub("Editor Tabs", "T", [
        opt("editor.splitRight", "R"),
        opt("editor.splitDown", "D"),
        opt("editor.unsplit", "U"),
        sep,
        a("tab.close", "C"),
        a("tab.closeOthers", "O"),
        a("tab.closeAll", "A"),
        opt("tab.reopen", "e"),
        sep,
        a("tab.next", "N"),
        a("tab.prev", "P"),
      ]),
      sub("Notifications", "N", [opt("notifications.menu", "S", { label: "Show All" }), opt("notifications.expireAll", "E", { label: "Expire All" })]),
    ],
  },
  {
    label: "Help",
    mnemonic: "H",
    items: [a("nav.findAction", "F"), sep, { label: "Open Log Folder", mnemonic: "L", run: () => showOsd("Open Log Folder") }, sep, a("help.about", "A")],
  },
];

/** Gear (Settings) menu in the main toolbar. */
export const GEAR_MENU: MenuItem[] = [a("app.settings"), sep, a("app.themePopup"), a("app.keymapPopup"), sep, a("window.resetLayout"), sep, a("help.about")];

/** The Theme… list popup of the app's Quick Switch (quick-switch.ts): numbered rows, centered, the current one preselected. */
export function themePopupItems(onPick: (theme: "dark" | "light" | "system") => void): MenuItem[] {
  return [
    { label: "Islands Dark", run: () => onPick("dark") },
    { label: "Islands Light", run: () => onPick("light") },
    sep,
    { label: "Sync with OS", run: () => onPick("system") },
  ];
}

// ---------------------------------------------------------------- tool windows

export const TOOL_WINDOW_BUTTONS: ToolWindowButton[] = [
  { id: "explorer", title: "Database Explorer", icon: "dg/dbms@20x20", shortcut: "Alt+1" },
  { id: "output", title: "Database Output", icon: "dg/database-output@20x20", shortcut: "Alt+8" },
  { id: "files", title: "Files", icon: "project@20x20", shortcut: "Alt+4" },
  { id: "notifications", title: "Notifications", icon: "notifications@20x20" },
  { id: "services", title: "Services", icon: "services@20x20" },
];

// ---------------------------------------------------------------- database explorer

interface Col {
  name: string;
  type: string;
  /** "pk" primary key, "fk" foreign key, "pkfk" both. */
  key?: "pk" | "fk" | "pkfk";
  notNull?: boolean;
}
const col = (name: string, type: string, key?: Col["key"]): Col => ({ name, type, key });

/** The `shop` database: schemas -> tables (columns) and views. */
export const SHOP_SCHEMAS: Record<string, { tables: Record<string, Col[]>; views: string[] }> = {
  public: {
    tables: {
      customers: [col("id", "integer", "pk"), col("email", "varchar(255)"), col("full_name", "varchar(120)"), col("country", "char(2)"), col("created_at", "timestamptz")],
      products: [col("id", "integer", "pk"), col("sku", "varchar(32)"), col("name", "varchar(160)"), col("category_id", "integer", "fk"), col("price", "numeric(10,2)"), col("stock", "integer")],
      categories: [col("id", "integer", "pk"), col("name", "varchar(80)"), col("parent_id", "integer", "fk")],
      orders: [col("id", "bigint", "pk"), col("customer_id", "integer", "fk"), col("status", "varchar(16)"), col("total", "numeric(12,2)"), col("placed_at", "timestamptz"), col("shipped_at", "timestamptz")],
      order_items: [col("order_id", "bigint", "pkfk"), col("line_no", "smallint", "pk"), col("product_id", "integer", "fk"), col("quantity", "integer"), col("unit_price", "numeric(10,2)")],
    },
    views: ["v_active_customers", "v_order_totals"],
  },
  sales: {
    tables: {
      invoices: [col("id", "integer", "pk"), col("order_id", "bigint", "fk"), col("amount", "numeric(12,2)"), col("issued", "date"), col("paid", "boolean")],
      payments: [col("id", "integer", "pk"), col("invoice_id", "integer", "fk"), col("method", "varchar(20)"), col("amount", "numeric(12,2)"), col("paid_at", "timestamptz")],
    },
    views: ["v_open_invoices"],
  },
  hr: {
    tables: {
      departments: [col("id", "integer", "pk"), col("name", "varchar(80)"), col("manager_id", "integer", "fk")],
      employees: [col("id", "integer", "pk"), col("department_id", "integer", "fk"), col("full_name", "varchar(120)"), col("hired_on", "date"), col("salary", "numeric(10,2)")],
    },
    views: [],
  },
};

const KEY_ICON: Record<NonNullable<Col["key"]>, string> = { pk: "dg/column-gold-key", fk: "dg/column-blue-key", pkfk: "dg/column-gold-blue-key" };

const group = (id: string, label: string, count: number, data: unknown): TreeItem => ({ id, label, hint: String(count), icon: "folder", hasChildren: count > 0, data });

/** Roots of the explorer: one data source > database, with the schemas left to load. */
export function explorerRoots(): TreeItem[] {
  return [
    {
      id: "ds",
      label: "postgres@localhost",
      badge: "1",
      icon: "dg/dbms",
      hasChildren: true,
      children: [
        {
          id: "db",
          label: "shop",
          badge: `${Object.keys(SHOP_SCHEMAS).length} of ${Object.keys(SHOP_SCHEMAS).length}`,
          icon: "dg/database",
          hasChildren: true,
          children: Object.keys(SHOP_SCHEMAS).map((s) => ({ id: s, label: s, icon: "dg/schema", hasChildren: true, data: { kind: "schema", schema: s } })),
        },
      ],
    },
  ];
}

/** Lazy loader of the explorer tree (simulates introspection latency): schema -> tables/views, table -> columns. */
export function explorerLoader(delayMs = 250): (item: TreeItem) => Promise<TreeItem[]> {
  return async (item) => {
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    const d = item.data as { kind: string; schema?: string; table?: string } | undefined;
    if (d?.kind === "schema" && d.schema) {
      const s = SHOP_SCHEMAS[d.schema];
      return [
        group(`${d.schema}.tables`, "tables", Object.keys(s.tables).length, { kind: "tables", schema: d.schema }),
        ...(s.views.length ? [group(`${d.schema}.views`, "views", s.views.length, { kind: "views", schema: d.schema })] : []),
      ];
    }
    if (d?.kind === "tables" && d.schema) {
      return Object.keys(SHOP_SCHEMAS[d.schema].tables).map((t) => ({
        id: `${d.schema}.${t}`,
        label: t,
        icon: "dg/table",
        hasChildren: true,
        data: { kind: "table", schema: d.schema, table: t },
      }));
    }
    if (d?.kind === "views" && d.schema) {
      return SHOP_SCHEMAS[d.schema].views.map((v) => ({ id: `${d.schema}.${v}`, label: v, icon: "dg/view-virtual" }));
    }
    if (d?.kind === "table" && d.schema && d.table) {
      const cols = SHOP_SCHEMAS[d.schema].tables[d.table];
      return [
        group(`${item.id}.columns`, "columns", cols.length, { kind: "columns", schema: d.schema, table: d.table }),
        group(`${item.id}.keys`, "keys", cols.filter((c) => c.key?.includes("pk")).length, { kind: "none" }),
      ];
    }
    if (d?.kind === "columns" && d.schema && d.table) {
      return SHOP_SCHEMAS[d.schema].tables[d.table].map((c) => ({
        id: `${d.schema}.${d.table}.${c.name}`,
        label: c.name,
        hint: c.type,
        icon: c.key ? KEY_ICON[c.key] : "dg/column",
      }));
    }
    return [];
  };
}

// ---------------------------------------------------------------- editor tabs

export const SAMPLE_TABS: EditorTab[] = [
  { id: "console", title: "console [shop]", kind: "console", icon: "dg/console", closeable: true, pinned: false, pane: "p1" },
  { id: "orders", title: "orders", kind: "table", icon: "dg/table", closeable: true, pinned: false, modified: true, pane: "p1" },
  { id: "customers", title: "customers", kind: "table", icon: "dg/table", closeable: true, pinned: true, pane: "p1" },
  { id: "orders-ddl", title: "orders DDL", kind: "ddl", icon: "dg/ddl-dbms", closeable: true, pinned: false, pane: "p1" },
];

export const SINGLE_PANE: PaneTree = leaf("p1");
