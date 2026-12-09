import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Show, createMemo, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { TABLES, createRowStore } from "../storybook/shopData";
import { withHosts } from "../storybook/withHosts";
import { LocalFilterPopup } from "./LocalFilterPopup";
import { NULL_KEY, countMatches, countValues } from "./localFilter";

const store = createRowStore(TABLES.orders, 5000);
const keyOf = (v: unknown) => (v === null || v === undefined ? NULL_KEY : String(v));

const meta = {
  title: "Datum/Grid/LocalFilterPopup",
  component: LocalFilterPopup,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      story: { inline: false, iframeHeight: 520 },
      description: {
        component:
          "The local value filter of a column (the funnel in a grid header): the distinct values of the loaded rows with their counts, a search field, a select-all checkbox and the number of rows " +
          "that pass. It filters on the client, without a new query. `countValues` and `countMatches` (in `localFilter.ts`) compute the lists; the popup reports `onToggle(key)`, `onToggleAll` and `onClose` (Esc or an outside click).",
      },
    },
  },
  args: {
    column: "status",
    anchor: new DOMRect(40, 10, 16, 20),
    values: [],
    selected: new Set<string>(),
    matchCount: 0,
    onToggle: fn(),
    onToggleAll: fn(),
    onClose: fn(),
  },
  argTypes: {
    column: { control: "select", options: ["status", "currency", "paid", "shipped_on", "customer_id"] },
    anchor: { control: false },
    values: { control: false },
    selected: { control: false },
    matchCount: { control: false },
    truncated: { control: false },
  },
  render: (args) => {
    const [open, setOpen] = createSignal(true);
    const [sel, setSel] = createSignal<Set<string>>(new Set(args.selected));
    const ci = () => store.columns.findIndex((c) => c.name === args.column);
    const counted = createMemo(() => countValues(store.rowCount(), (i) => keyOf(store.getRow(i)?.[ci()]), 200));
    const matches = () => countMatches(store.rowCount(), new Map([[ci(), sel()]]), (i, c) => keyOf(store.getRow(i)?.[c]));
    return (
      <div style={{ height: "480px" }}>
        <button class="dgg-btn" onClick={() => setOpen(true)}>
          Open filter for '{args.column}'
        </button>
        <Show when={open()}>
          <LocalFilterPopup
            column={args.column}
            anchor={new DOMRect(40, 30, 16, 20)}
            values={counted().values}
            truncated={counted().truncated}
            selected={sel()}
            matchCount={matches()}
            nullLabel="<null>"
            onToggle={(k) => {
              args.onToggle(k);
              setSel((s) => (s.has(k) ? new Set([...s].filter((x) => x !== k)) : new Set([...s, k])));
            }}
            onToggleAll={() => {
              args.onToggleAll();
              setSel((s) => (s.size ? new Set<string>() : new Set(counted().values.map((v) => v.key))));
            }}
            onClose={() => {
              args.onClose();
              setOpen(false);
            }}
          />
        </Show>
      </div>
    );
  },
} satisfies Meta<typeof LocalFilterPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "The distinct `status` values of 5 000 orders." } } },
};

export const WithSelection: Story = {
  args: { selected: new Set(["shipped", "delivered"]) },
  parameters: { docs: { description: { story: "Two values ticked: the footer shows the rows left." } } },
};

export const NullsAndTruncated: Story = {
  args: { column: "shipped_on" },
  parameters: { docs: { description: { story: "A column with NULLs (`shipped_on`): `<null>` comes first, and there are more distinct values than listed." } } },
};
