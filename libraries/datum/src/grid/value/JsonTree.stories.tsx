import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withHosts } from "../../storybook/withHosts";
import { JsonTree } from "./JsonTree";

const ORDER = {
  id: 100042,
  customer: { id: 17, name: "Ana Berg", email: "ana.berg@example.com", vip: true },
  status: "shipped",
  placed_at: "2026-11-28T09:26:53Z",
  total: "149.80",
  items: [
    { sku: "TEA-0042-A", name: "Organic Sencha", qty: 2, unit_price: "12.50" },
    { sku: "KIT-0007-C", name: "Chef Knife", qty: 1, unit_price: "124.80", discount: null },
  ],
  shipping: { carrier: "DHL", tracking: "JD014600006751234567", address: { street: "Calle Mayor 1", city: "Madrid", zip: "28013", country: "ES" } },
  tags: [],
  metadata: {},
};

const meta = {
  title: "Datum/Grid/JsonTree",
  component: JsonTree,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The JSON tab of the value viewer, read-only: a collapsible tree of objects and arrays with typed values, Expand All / Collapse All, and row links that copy a node's path " +
          "(`$.items[1].sku`) or its value. Rows out of view are not drawn, so large documents stay fast.",
      },
    },
  },
  args: { value: ORDER },
  argTypes: { value: { control: "object" } },
  render: (args) => (
    <div class="dgg" style={{ height: "420px", width: "min(640px, 100%)" }}>
      <div class="dgg-vx-body" style={{ flex: 1, "min-height": 0 }}>
        <JsonTree value={args.value} />
      </div>
    </div>
  ),
} satisfies Meta<typeof JsonTree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "An order document with nested objects, arrays, a NULL and empty containers." } } },
};

export const LongContent: Story = {
  parameters: { docs: { description: { story: "A top-level array of 200 objects (virtualized)." } } }, args: { value: Array.from({ length: 200 }, (_, i) => ({ id: i + 1, sku: `SKU-${String(i).padStart(4, "0")}`, stock: (i * 37) % 120, active: i % 7 !== 0 })) } };
