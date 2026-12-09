import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Show, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { showOsd } from "../ui/Osd";
import { GridMenu, type MenuItem } from "./GridMenu";

const run = (label: string) => () => showOsd(label);

/** The cell context menu of an editable table grid (the entries DataGrid builds, trimmed). */
const CELL_MENU: MenuItem[] = [
  { label: "Show Record View", shortcut: "Ctrl+Shift+Enter", icon: "record", onSelect: run("Record View") },
  { label: "Open Value Editor", shortcut: "Shift+Enter", onSelect: run("Value Editor") },
  { separator: true },
  { label: "Revert Selected", shortcut: "Ctrl+Alt+Z", icon: "revert", disabled: true, title: "No pending changes in the selection" },
  { label: "Set NULL", shortcut: "Ctrl+Alt+N", onSelect: run("Set NULL") },
  { label: "Set DEFAULT", shortcut: "Ctrl+Alt+D", onSelect: run("Set DEFAULT") },
  { label: "Edit as SQL Expression", icon: "fx", onSelect: run("SQL Expression") },
  { separator: true },
  { label: "Copy", shortcut: "Ctrl+C", icon: "copy", onSelect: run("Copy") },
  {
    label: "Copy As",
    submenu: [
      { label: "Extractors", header: true },
      { label: "Tab-separated (TSV)", checked: true, onSelect: run("TSV") },
      { label: "CSV", onSelect: run("CSV") },
      { label: "JSON", onSelect: run("JSON") },
      { label: "Markdown", onSelect: run("Markdown") },
      { label: "SQL Inserts", onSelect: run("SQL Inserts") },
    ],
  },
  {
    label: "Generate SQL",
    submenu: [
      { label: "SELECT", onSelect: run("SELECT") },
      { label: "INSERT", onSelect: run("INSERT") },
      { label: "UPDATE", onSelect: run("UPDATE") },
      { label: "DELETE", onSelect: run("DELETE") },
    ],
  },
  { separator: true },
  { label: "Add Row", shortcut: "Alt+Insert", icon: "add", onSelect: run("Add Row") },
  { label: "Delete Row", shortcut: "Ctrl+Y", icon: "remove", onSelect: run("Delete Row") },
  { label: "Clone Row", shortcut: "Ctrl+D", icon: "copy", onSelect: run("Clone Row") },
  { separator: true },
  { label: "Go To", submenu: [{ label: "customers (id)", onSelect: run("customers") }, { label: "Referencing rows", header: true }, { label: "order_items (order_id)", onSelect: run("order_items") }] },
];

/** The paging menu: primary first row, a header and checked page sizes. */
const PAGING_MENU: MenuItem[] = [
  { label: "Count Rows", primary: true, onSelect: run("Count Rows") },
  { separator: true },
  { label: "Page Size", header: true },
  { label: "10", onSelect: run("10") },
  { label: "100", onSelect: run("100") },
  { label: "500 (default)", checked: true, onSelect: run("500") },
  { label: "1000", onSelect: run("1000") },
  { label: "All", onSelect: run("All") },
];

const meta = {
  title: "Datum/Grid/GridMenu",
  component: GridMenu,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      story: { inline: false, iframeHeight: 600 },
      description: {
        component:
          "The grid's own popup menu, used for the cell, header and paging menus (separate from the app-wide `openMenu`): icons, shortcuts, checks, section headers, a primary row, " +
          "disabled items with a hover reason and submenus. It is placed at `x` / `y` (or right-aligned) and kept inside the window. Keyboard: Up/Down, Enter, Right opens a submenu, " +
          "Esc or an outside click closes (`onClose`). `preselect` highlights the first row, as when opened from the keyboard.",
      },
    },
  },
  args: { x: 40, y: 30, items: CELL_MENU, onClose: fn(), alignRight: false, preselect: false },
  argTypes: { items: { control: false } },
  render: (args) => {
    const [open, setOpen] = createSignal(true);
    return (
      <div style={{ height: "560px" }}>
        <button class="dgg-btn" onClick={() => setOpen(true)}>
          Open menu
        </button>
        <Show when={open()}>
          <GridMenu
            {...args}
            onClose={() => {
              args.onClose();
              setOpen(false);
            }}
          />
        </Show>
      </div>
    );
  },
} satisfies Meta<typeof GridMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "The cell menu of an editable table; hover Copy As or Go To for the submenus." } } },
};

export const PagingMenu: Story = {
  args: { items: PAGING_MENU, preselect: true },
  parameters: { docs: { description: { story: "The paging pill menu: a primary row, a section header and the checked page size." } } },
};
