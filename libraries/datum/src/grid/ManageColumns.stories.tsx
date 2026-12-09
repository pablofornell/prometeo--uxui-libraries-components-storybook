import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Show, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { CUSTOMER_COLUMNS } from "../storybook/shopData";
import { withHosts } from "../storybook/withHosts";
import { ManageColumns } from "./ManageColumns";

const meta = {
  title: "Datum/Grid/ManageColumns",
  component: ManageColumns,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      story: { inline: false, iframeHeight: 520 },
      description: {
        component:
          "Manage Columns (Ctrl+F12 in a grid): a popup with every column, a checkbox to show or hide it, drag to reorder, a pin on the hovered row, a search field and Show All / Hide All. " +
          "Keyboard: Up/Down move, Space toggles, Esc closes. The grid keeps the order, hidden and pinned sets; the popup only reports changes (`onToggle`, `onMove`, `onTogglePin`, ...).",
      },
    },
  },
  args: {
    columns: CUSTOMER_COLUMNS,
    order: CUSTOMER_COLUMNS.map((_, i) => i),
    hidden: new Set([4, 10]),
    pinned: new Set([0]),
    onToggle: fn(),
    onTogglePin: fn(),
    onShowAll: fn(),
    onHideAll: fn(),
    onMove: fn(),
    onClose: fn(),
  },
  argTypes: { columns: { control: false }, order: { control: false }, hidden: { control: false }, pinned: { control: false }, anchor: { control: false }, bounds: { control: false } },
  render: (args) => {
    const [open, setOpen] = createSignal(true);
    const [order, setOrder] = createSignal(args.order);
    const [hidden, setHidden] = createSignal<ReadonlySet<number>>(args.hidden);
    const [pinned, setPinned] = createSignal<ReadonlySet<number>>(args.pinned ?? new Set());
    let btn!: HTMLButtonElement;
    return (
      <div style={{ height: "480px", display: "flex", "justify-content": "flex-end", "padding-right": "40px" }}>
        <button ref={btn} class="dgg-btn" style={{ height: "24px" }} onClick={() => setOpen(true)}>
          Manage Columns
        </button>
        <Show when={open()}>
          <ManageColumns
            columns={args.columns}
            order={order()}
            hidden={hidden()}
            pinned={pinned()}
            anchor={btn.getBoundingClientRect()}
            onToggle={(c, visible) => {
              args.onToggle(c, visible);
              setHidden((h) => (visible ? new Set([...h].filter((x) => x !== c)) : new Set([...h, c])));
            }}
            onTogglePin={(c) => {
              args.onTogglePin?.(c);
              setPinned((p) => (p.has(c) ? new Set([...p].filter((x) => x !== c)) : new Set([...p, c])));
            }}
            onShowAll={() => (args.onShowAll(), setHidden(new Set<number>()))}
            onHideAll={() => (args.onHideAll(), setHidden(new Set(args.columns.map((_, i) => i))))}
            onMove={(c, to) => {
              args.onMove(c, to);
              setOrder((o) => {
                const n = o.filter((x) => x !== c);
                n.splice(Math.min(to, n.length), 0, c);
                return n;
              });
            }}
            onClose={() => (args.onClose(), setOpen(false))}
          />
        </Show>
      </div>
    );
  },
} satisfies Meta<typeof ManageColumns>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "The 11 columns of `customers`: `city` and `avatar` hidden, `id` pinned." } } },
};

export const AllVisible: Story = {
  args: { hidden: new Set(), pinned: new Set() },
  parameters: { docs: { description: { story: "Every column visible, none pinned." } } },
};
