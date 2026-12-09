import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { AUTHORS, commitRow } from "../storybook/data";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { VirtualList, type VirtualListApi } from "./VirtualList";

const meta = {
  title: "DeepGit/Layout/VirtualList",
  component: VirtualList,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Fixed-row-height virtual list for long flat lists such as the commit log: only the rows in and around the viewport (`overscan`) exist in the DOM, so 100 000 rows scroll smoothly. You give `count`, `rowHeight` and `renderRow(index)`. Selection is owned by the caller (`selectedIndex` / `onSelect`), and `apiRef` exposes `scrollToIndex`. Keyboard: Up/Down/PageUp/PageDown/Home/End move the selection and keep it in view. Set `ariaLabel`.",
      },
    },
  },
  args: { count: 10000, rowHeight: 24, overscan: 20, renderRow: () => null, onSelect: fn(), onRangeChange: fn() },
  argTypes: {
    count: { control: { type: "number", min: 0, max: 1000000 } },
    rowHeight: { control: { type: "range", min: 16, max: 48, step: 1 } },
    overscan: { control: { type: "number" } },
    ariaLabel: { control: "text" },
    ...Object.fromEntries(
      ["renderRow", "onRangeChange", "selectedIndex", "onSelect", "onKeyDown", "apiRef", "class", "role"].map((k) => [k, { table: { disable: true } }]),
    ),
  },
} satisfies Meta<typeof VirtualList>;

export default meta;
type Story = StoryObj<typeof meta>;

const frame = { width: "560px", height: "320px", display: "flex", "flex-direction": "column", background: "var(--dg-island-bg)", "border-radius": "8px", overflow: "hidden" } as const;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A commit log of `count` rows; jump with the buttons or click a row and use the keyboard." } } },
  render: (args) => {
    const [sel, setSel] = createSignal(2);
    let api: VirtualListApi | undefined;
    return (
      <div style={{ display: "flex", "flex-direction": "column", gap: "10px" }}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <Button size="small" onClick={() => api?.scrollToIndex(5000, "center")}>Scroll to row 5 000</Button>
          <Button size="small" onClick={() => api?.scrollToIndex(0, "start")}>Top</Button>
          <span class="dg-muted">selected {sel().toLocaleString()}</span>
        </div>
        <div style={frame}>
          <VirtualList
            {...args}
            selectedIndex={sel()}
            onSelect={(i) => {
              setSel(i);
              args.onSelect?.(i);
            }}
            apiRef={(a) => (api = a)}
            ariaLabel="Commits"
            renderRow={(i) => {
              const c = commitRow(i);
              return (
                <div class="dg-tree-row" classList={{ "is-selected": sel() === i }} onClick={() => setSel(i)} style={{ "padding-left": "8px", gap: "8px" }}>
                  <Avatar name={c.author.name} email={c.author.email} size={16} />
                  <span class="dg-mono dg-muted">{c.oid}</span>
                  <span class="dg-grow dg-ellipsis">{c.subject}</span>
                  <span class="dg-muted">{c.author.name}</span>
                </div>
              );
            }}
          />
        </div>
      </div>
    );
  },
};

export const TenThousandRows: Story = {
  parameters: { docs: { description: { story: "10 000 plain rows with selection." } } },
  args: { count: 10000 },
  render: (args) => {
    const [sel, setSel] = createSignal(0);
    return (
      <div style={frame}>
        <VirtualList {...args} selectedIndex={sel()} onSelect={setSel} ariaLabel="Rows"
          renderRow={(i) => <div class="dg-tree-row" classList={{ "is-selected": sel() === i }} onClick={() => setSel(i)} style={{ "padding-left": "8px" }}>Row {(i + 1).toLocaleString()} of {args.count.toLocaleString()}</div>} />
      </div>
    );
  },
};

export const HundredThousandRows: Story = {
  parameters: { docs: { description: { story: "100 000 rows: the DOM still holds only the visible ones." } } },
  args: { count: 100000 },
  render: (args) => (
    <div style={frame}>
      <VirtualList {...args} renderRow={(i) => <div class="dg-tree-row" style={{ "padding-left": "8px" }}>{AUTHORS[i % AUTHORS.length].name}: commit #{i.toLocaleString()}</div>} />
    </div>
  ),
};

export const Empty: Story = {
  parameters: { docs: { description: { story: "`count={0}` renders an empty scroll area; put an `EmptyState` over it in an app." } } },
  args: { count: 0 },
  render: (args) => (
    <div style={frame}>
      <VirtualList {...args} renderRow={() => null} />
    </div>
  ),
};
