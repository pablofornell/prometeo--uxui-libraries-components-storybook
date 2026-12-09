import { createSignal, onCleanup, onMount } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { isDocs, openFirstButton, withHosts } from "../storybook/withHosts";
import { Button } from "./Button";
import { installContextMenuGuard } from "./contextGuard";
import { type MenuItem, MenuHost, closeMenu, openContextMenu, openMenu } from "./Menu";
import { TextField } from "./TextField";
import { toast } from "./Toast";

const said = (title: string) => () => toast({ kind: "info", title });

const BRANCH_MENU: MenuItem[] = [
  { heading: true, label: "feature/PAY-2318-refunds" },
  { label: "Checkout", icon: "checkout", shortcut: "Enter", onSelect: said("Checkout") },
  { label: "New branch from here…", icon: "newBranch", shortcut: "Ctrl+Alt+N", onSelect: said("New branch") },
  { label: "Rename…", icon: "rename", shortcut: "F2", onSelect: said("Rename") },
  { separator: true },
  { label: "Show tags", checked: true, onSelect: said("Toggle tags") },
  { label: "Show remote branches", checked: false, onSelect: said("Toggle remotes") },
  {
    label: "Compare",
    icon: "sideBySide",
    submenu: [
      { label: "With HEAD", onSelect: said("Compare with HEAD") },
      { label: "With working tree", onSelect: said("Compare with working tree") },
      { label: "With…", submenu: [{ label: "main", onSelect: said("Compare with main") }, { label: "release/2.4", onSelect: said("Compare with release/2.4") }] },
    ],
  },
  { label: "Merge into main", icon: "merge", disabled: true, tooltip: "Already merged" },
  { separator: true },
  { label: "Delete", icon: "delete", danger: true, shortcut: "Delete", onSelect: said("Delete") },
];

const BRANCH_PICKER: MenuItem[] = [
  { heading: true, label: "Local" },
  ...["main", "release/2.4", "feature/PAY-2318-refunds", "feature/PAY-2331-sepa-mandates", "fix/rounding-partial-refund", "chore/bump-tokio"].map<MenuItem>((b, i) => ({
    label: b,
    icon: i === 2 ? "branchCurrent" : "branch",
    checked: i === 2,
    filterText: b,
    onSelect: said(`Checkout ${b}`),
    trailingAction: i === 2 ? undefined : { icon: "delete", label: "Delete branch", onSelect: said(`Delete ${b}`) },
  })),
  { heading: true, label: "Remote" },
  ...["origin/main", "origin/release/2.4", "origin/feature/PAY-2318-refunds"].map<MenuItem>((b) => ({ label: b, icon: "remote", filterText: b, onSelect: said(`Checkout ${b}`) })),
];

const meta = {
  title: "DeepGit/Overlays/Menu",
  component: MenuHost,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Context menus and dropdowns built from a plain `MenuItem[]`: icons, shortcuts, headings, separators, checked items, danger items, disabled items with a reason tooltip, nested submenus, per-row trailing actions and an optional search field that filters items with `filterText`. Mount `<MenuHost />` once, then call `openContextMenu(event, items)` from a right-click or `openMenu(anchor, items, { search })` from a button. Keyboard: Up/Down/Home/End move, Right opens a submenu and Left closes it, Enter/Space selects, Esc closes (or clears the search first). A pointer moving diagonally towards an open submenu does not close it. Canvas stories open the menu on load; on this page, press the buttons.",
      },
    },
  },
} satisfies Meta<typeof MenuHost>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Dropdown under a button. Toggle `search` to add the filter field (it matches the items that have `filterText`)." } } },
  args: { search: false, searchPlaceholder: "Search branches" } as never,
  argTypes: {
    search: { control: "boolean", description: "Pass `{ search }` to `openMenu`." },
    searchPlaceholder: { control: "text", if: { arg: "search" } },
  } as never,
  render: (args: Record<string, unknown>) => (
    <Button
      onClick={(e) =>
        args.search
          ? openMenu(e.currentTarget, BRANCH_PICKER, { search: { placeholder: String(args.searchPlaceholder ?? ""), empty: "No matching branch" } })
          : openMenu(e.currentTarget, BRANCH_MENU)
      }
    >
      Branch actions
    </Button>
  ),
  play: openFirstButton,
};

export const ContextMenu: Story = {
  parameters: { docs: { description: { story: "`openContextMenu(event, items)` opens at the pointer and stays inside the window." } } },
  render: () => (
    <div
      onContextMenu={(e) => openContextMenu(e, BRANCH_MENU)}
      style={{ width: "360px", height: "160px", display: "grid", "place-items": "center", border: "1px dashed var(--dg-border)", "border-radius": "8px", color: "var(--dg-text-secondary)" }}
    >
      Right-click anywhere in this box
    </div>
  ),
  play: async ({ canvasElement, viewMode }) => {
    if (isDocs({ viewMode })) return;
    await new Promise((r) => setTimeout(r, 50));
    const box = canvasElement.querySelector<HTMLElement>("div[style]");
    const r = box?.getBoundingClientRect();
    if (r) openContextMenu({ x: r.left + 40, y: r.top + 30 }, BRANCH_MENU);
  },
};

export const WithSubmenu: Story = {
  parameters: { docs: { description: { story: "Hover Compare (or press Right): submenus nest, here two levels deep." } } },
  render: () => <Button onClick={(e) => openMenu(e.currentTarget, BRANCH_MENU)}>Compare…</Button>,
  play: async ({ canvasElement, viewMode }) => {
    if (isDocs({ viewMode })) return;
    await new Promise((r) => setTimeout(r, 50));
    const button = canvasElement.querySelector<HTMLButtonElement>("button");
    if (button) openMenu(button, BRANCH_MENU);
  },
};

export const CheckedAndDanger: Story = {
  parameters: { docs: { description: { story: "Checked toggles, danger items, and a disabled item whose tooltip says why." } } },
  render: () => (
    <Button
      onClick={(e) =>
        openMenu(e.currentTarget, [
          { label: "Show tags", checked: true },
          { label: "Show stashes", checked: true },
          { label: "Show remote branches", checked: false },
          { separator: true },
          { label: "Discard all changes", icon: "undo", danger: true },
          { label: "Delete repository…", icon: "delete", danger: true, disabled: true, tooltip: "Close the project first" },
        ])
      }
    >
      View options
    </Button>
  ),
  play: openFirstButton,
};

export const WithSearch: Story = {
  parameters: { docs: { description: { story: "Branch picker: the search field takes focus, filters as you type, and each row has a trailing delete action." } } },
  render: () => (
    <Button onClick={(e) => openMenu(e.currentTarget, BRANCH_PICKER, { search: { placeholder: "Search branches", empty: "No matching branch" } })}>
      feature/PAY-2318-refunds
    </Button>
  ),
  play: openFirstButton,
};

export const TextContextMenu: Story = {
  parameters: { docs: { description: { story: "`installContextMenuGuard()` replaces the browser menu: editable fields get Undo / Cut / Copy / Paste / Select all (clipboard through `navigator.clipboard`). Right-click the field." } } },
  render: () => {
    const [v, setV] = createSignal("git@github.com:acme/api-gateway.git");
    onMount(() => onCleanup(installContextMenuGuard()));
    onCleanup(() => closeMenu());
    return (
      <div style={{ width: "340px" }}>
        <TextField value={v()} onInput={setV} />
        <p class="dg-muted" style={{ "margin-top": "8px" }}>Right-click the field.</p>
      </div>
    );
  },
};
