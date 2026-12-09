import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { For, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { MAIN_MENU, themePopupItems } from "../shell/stories-data";
import { withHosts } from "../storybook/withHosts";
import { Button } from "./Button";
import { type MenuItem, Mnemonic, type OpenMenuOptions, openMenu } from "./Menu";

const CONTEXT: MenuItem[] = [
  { label: "New", icon: "add", children: [{ label: "Table", icon: "dg/table" }, { label: "View", icon: "dg/view-virtual" }, { label: "Schema", icon: "dg/schema" }] },
  { type: "separator" },
  { action: "sql.execute" },
  { label: "Refresh", shortcut: "Ctrl+F5", icon: "refresh", run: () => {} },
  { label: "Go to DDL", shortcut: "Ctrl+B", icon: "dg/ddl-dbms", run: () => {} },
  { type: "separator" },
  { label: "Copy Reference", shortcut: "Ctrl+Alt+Shift+C", run: () => {} },
  { label: "Drop…", shortcut: "Delete", enabled: false },
];

interface Props {
  items: MenuItem[];
  options: OpenMenuOptions;
  /** Story only: called with the label of every plain item that runs. */
  onRun?: (label: string) => void;
}

/** Wraps the `run` of every labelled item so the Actions panel logs it. */
function logged(items: MenuItem[], log?: (label: string) => void): MenuItem[] {
  return items.map((it) => {
    if (it.type === "separator" || it.type === "header" || it.type === "hint" || !it.label) return it;
    if (it.children) return { ...it, children: logged(it.children, log) };
    const run = it.run;
    return { ...it, run: () => (run?.(), log?.(it.label!)) };
  });
}

const meta = {
  title: "Datum/Overlays/Menu",
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Popup menus: `openMenu(items, options)` opens one menu at a time, rendered by `MenuHost` (mounted once), at a point (`x`, `y`) or under an `anchor`. " +
          "Items are plain (`label`, `run`, `shortcut`, `icon`, `checked`, `badge`, `children` for a submenu) or registry-backed (`action`: label, shortcut, enabled and run come from the action registry), " +
          "plus separators, headers and hints. Options add a title, the compact list look, numbered or centered popups and mnemonics. " +
          "Keyboard: Up/Down, Enter, Esc, Right/Left open and close submenus, a digit picks in numbered popups, a letter in mnemonic menus.",
      },
    },
  },
  args: { items: CONTEXT, options: {}, onRun: fn() },
  argTypes: {
    items: { control: false },
    options: { control: "object" },
    onRun: { description: "Story only: logs the label of the item that ran.", table: { category: "Story" } },
  },
  render: (args: Props) => {
    let anchor!: HTMLButtonElement;
    return (
      <div
        style={{ width: "460px", height: "180px", display: "flex", "flex-direction": "column", "align-items": "center", "justify-content": "center", gap: "12px", border: "1px dashed var(--dg-border, #666)", "border-radius": "8px" }}
        onContextMenu={(e) => {
          e.preventDefault();
          openMenu(logged(args.items, args.onRun), { ...args.options, x: e.clientX, y: e.clientY });
        }}
      >
        <span style={{ color: "var(--dg-text-muted)" }}>Right-click anywhere in this box</span>
        <Button ref={anchor} onClick={() => openMenu(logged(args.items, args.onRun), { ...args.options, anchor })}>
          Open as dropdown
        </Button>
      </div>
    );
  },
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A context menu: right-click the box, or open it as a dropdown under the button." } } },
};

export const CompactListPopup: Story = {
  parameters: { docs: { description: { story: "The compact list look with a title, as the data source chooser uses." } } },
  args: { items: [{ label: "PostgreSQL", checked: true }, { label: "MySQL" }, { label: "SQLite" }, { label: "Oracle", badge: "New" }], options: { compact: true, title: "Data Source" } },
};

export const CheckedItemsAndSections: Story = {
  parameters: { docs: { description: { story: "Headers, checked items and a hint at the bottom (the Tx mode menu)." } } },
  args: {
    items: [
      { type: "header", label: "Transaction Mode" },
      { label: "Auto", checked: true },
      { label: "Manual", checked: false },
      { type: "separator" },
      { type: "header", label: "Isolation" },
      { label: "Read committed", checked: true },
      { label: "Repeatable read" },
      { label: "Serializable" },
      { type: "hint", label: "Changes submitted to the database are auto-committed." },
    ],
  },
};

export const DisabledAndBadges: Story = {
  parameters: { docs: { description: { story: "A disabled item, a \"New\" badge and a trailing pin toggle." } } },
  args: {
    items: [
      { label: "Import Data from File(s)…", enabled: false },
      { label: "Export Data to File…", shortcut: "Ctrl+Shift+E" },
      { label: "Diagrams", badge: "New", icon: "dg/schema" },
      { label: "Pinned", trailing: { icon: "pin", selectedIcon: "pin-selected", selected: true, title: "Unpin", run: () => {} } },
    ],
  },
};

export const Mnemonics: Story = {
  parameters: { docs: { description: { story: "`mnemonics: true` underlines the `mnemonic` letters; pressing a letter activates the item." } } },
  args: {
    items: [
      { label: "Close Other Tabs", mnemonic: "O" },
      { label: "Close All Tabs", mnemonic: "A" },
      { label: "Split Right", mnemonic: "R" },
      { label: "Split Down", mnemonic: "D" },
      { label: "Pin Tab", mnemonic: "P" },
    ],
    options: { mnemonics: true },
  },
};

export const NumberedCenteredPopup: Story = {
  parameters: { docs: { description: { story: "The numbered, centered popup of Quick Switch (Theme…): digits 1-9 pick an item." } } },
  args: { items: themePopupItems(() => {}), options: { title: "Theme…", numbered: true, center: true, minWidth: 215, selected: 0 } },
};

export const MenuBar: StoryObj = {
  parameters: { docs: { description: { story: "The main menu bar: click an entry; once one is open, hovering or Left/Right switches the menu." } } },
  render: () => {
    const [open, setOpen] = createSignal(-1);
    const els: HTMLElement[] = [];
    const show = (i: number, preselect = false) => {
      setOpen(i);
      openMenu(MAIN_MENU[i].items, {
        anchor: els[i],
        variant: "bar",
        gap: 4,
        selected: preselect ? "first" : undefined,
        onClose: () => open() === i && setOpen(-1),
        onHorizontal: (d) => show((i + d + MAIN_MENU.length) % MAIN_MENU.length, true),
      });
    };
    return (
      <nav class="dg-menubar" style={{ background: "var(--dg-toolbar-bg)", padding: "0 8px", height: "40px", "border-radius": "8px" }}>
        <For each={MAIN_MENU}>
          {(m, i) => (
            <span
              class="dg-menubar-item"
              classList={{ "dg-active": open() === i() }}
              ref={(el) => (els[i()] = el)}
              onMouseDown={(e) => {
                e.preventDefault();
                show(i());
              }}
              onMouseEnter={() => open() >= 0 && open() !== i() && show(i())}
            >
              <Mnemonic label={m.label} letter={m.mnemonic} />
            </span>
          )}
        </For>
      </nav>
    );
  },
};
