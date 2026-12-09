import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal, onCleanup } from "solid-js";
import { fn } from "storybook/test";
import { configureDatum } from "../internal/settings";
import { explorerLoader, explorerRoots } from "../shell/stories-data";
import { withHosts } from "../storybook/withHosts";
import { openMenu } from "./Menu";
import { Tree, type TreeController, type TreeItem, type TreeProps } from "./Tree";

/** A tree needs a bounded parent: it virtualizes its rows inside it. */
const Frame = (props: { children: any; width?: number; height?: number }) => (
  <div class="dg-island" style={{ width: (props.width ?? 380) + "px", height: (props.height ?? 420) + "px", display: "flex", "flex-direction": "column" }}>
    {props.children}
  </div>
);

const meta = {
  title: "Datum/Navigation/Tree",
  component: Tree,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The virtualized tree of the Database Explorer: lazy children (`loadChildren`, with a loading row), single or multiple selection, speed search with highlighted matches " +
          "and an optional filter mode, data source tints and the appearance settings (compact rows, small indents, indent guides). It is a `role=\"tree\"` of `treeitem`s with " +
          "`aria-expanded` / `aria-selected`. Keyboard: Up/Down move, Left/Right collapse and expand, Home/End, Enter / F4 activate, typing starts speed search, Esc clears it. " +
          "It needs a bounded parent: it virtualizes its rows inside it.",
      },
    },
  },
  args: {
    roots: explorerRoots(),
    loadChildren: explorerLoader(250),
    initialExpanded: ["ds", "db", "public"],
    multiSelect: false,
    speedSearchField: true,
    onSelect: fn(),
    onSelectionChange: fn(),
    onActivate: fn(),
    onExpandedChange: fn(),
  },
  argTypes: {
    roots: { control: false },
    loadChildren: { control: false },
    initialExpanded: { control: false },
    rowFilter: { control: false },
    rowColor: { control: false },
    renderLabel: { control: false },
    emptyText: { control: "text" },
    selectedId: { control: "text" },
    ref: { control: false },
    class: { control: false },
  },
  render: (args) => (
    <Frame>
      <Tree {...(args as TreeProps)} />
    </Frame>
  ),
} satisfies Meta<typeof Tree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A database explorer: schemas load their tables on first expand (250 ms of fake latency), tables load their columns. Type to speed-search." } } },
};

export const LazyChildren: Story = {
  args: { initialExpanded: ["ds", "db"], loadChildren: explorerLoader(1200) },
  parameters: { docs: { description: { story: "A slow loader (1.2 s): expand a schema to see the loading row." } } },
};

export const MultiSelect: Story = {
  parameters: { docs: { description: { story: "Ctrl+click toggles a row, Shift+click and Shift+arrows extend, Ctrl+A selects every visible row." } } },
  args: { multiSelect: true, initialExpanded: ["ds", "db", "public", "public.tables"] },
  render: (args) => {
    const [sel, setSel] = createSignal<TreeItem[]>([]);
    return (
      <div>
        <Frame height={360}>
          <Tree
            {...(args as TreeProps)}
            onSelectionChange={(items) => {
              setSel(items);
              args.onSelectionChange?.(items);
            }}
          />
        </Frame>
        <div style={{ "margin-top": "8px", color: "var(--dg-text-muted)", "max-width": "380px" }}>
          Selected ({sel().length}): {sel().map((i) => i.label).join(", ") || "none"}
        </div>
      </div>
    );
  },
};

export const SpeedSearch: Story = {
  parameters: { docs: { description: { story: "Click a row and type: matches are highlighted; Up/Down jump between matches, Esc clears. The button switches to filter mode." } } },
  args: { initialExpanded: ["ds", "db", "public", "public.tables", "public.customers", "public.customers.columns"], loadChildren: explorerLoader(0) },
  render: (args) => {
    let ctl!: TreeController;
    return (
      <div>
        <Frame height={380}>
          <Tree {...(args as TreeProps)} ref={(c) => (ctl = c)} />
        </Frame>
        <button type="button" class="dg-button" style={{ "margin-top": "8px" }} onClick={() => ctl.setFilterMode(!ctl.filterMode())}>
          Toggle filter mode
        </button>
      </div>
    );
  },
};

export const ContextMenuAndActivate: Story = {
  parameters: { docs: { description: { story: "Right-click a row for a context menu; Enter, F4 and double click call `onActivate`." } } },
  render: (args) => {
    const [last, setLast] = createSignal("nothing yet");
    return (
      <div>
        <Frame>
          <Tree
            {...(args as TreeProps)}
            onActivate={(item, via) => {
              setLast(`${via}: ${item.label}`);
              args.onActivate?.(item, via);
              return via !== "enter";
            }}
            onContextMenu={(item, e) =>
              item &&
              openMenu(
                [
                  { label: "New", children: [{ label: "Table" }, { label: "View" }] },
                  { label: "Refresh", shortcut: "Ctrl+F5", icon: "refresh", run: () => {} },
                  { type: "separator" },
                  { label: "Go to DDL", shortcut: "Ctrl+B" },
                  { label: "Drop…", shortcut: "Delete" },
                ],
                { x: e.clientX, y: e.clientY },
              )
            }
          />
        </Frame>
        <div style={{ "margin-top": "8px", color: "var(--dg-text-muted)" }}>Last activation: {last()}</div>
      </div>
    );
  },
};

export const CompactWithGuides: Story = {
  parameters: { docs: { description: { story: "Appearance settings the tree reads (`configureDatum`): compact rows (22 px), smaller indents, indent guides." } } },
  args: { initialExpanded: ["ds", "db", "public", "public.tables", "public.orders", "public.orders.columns"], loadChildren: explorerLoader(0) },
  render: (args) => {
    configureDatum({ compactMode: true, treeSmallIndents: true, treeIndentGuides: true });
    onCleanup(() => configureDatum({ compactMode: false, treeSmallIndents: false, treeIndentGuides: false }));
    return (
      <Frame>
        <Tree {...(args as TreeProps)} />
      </Frame>
    );
  },
};

export const DataSourceColors: Story = {
  parameters: { docs: { description: { story: "Rows tinted with their data source color (`rowColor`); needs `configureDatum({ dataSourceColors: true })`." } } },
  args: { initialExpanded: ["ds", "db"] },
  render: (args) => {
    configureDatum({ dataSourceColors: true, dataSourceColorIntensity: 100 });
    return (
      <Frame height={260}>
        <Tree {...(args as TreeProps)} rowColor={(i) => (i.id === "ds" ? "#4caf7a" : i.id === "db" ? "#e0a030" : undefined)} />
      </Frame>
    );
  },
};

export const Empty: Story = {
  args: { roots: [], emptyText: "No data sources" },
  parameters: { docs: { description: { story: "No roots: `emptyText` in the middle." } } },
};
