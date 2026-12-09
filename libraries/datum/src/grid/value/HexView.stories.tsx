import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { productImage } from "../../storybook/shopData";
import { withHosts } from "../../storybook/withHosts";
import { utf8Encode } from "./bytes";
import { HexView } from "./HexView";

const text = utf8Encode('{"order": 100042, "customer": "Ana Berg", "items": [{"sku": "TEA-0042-A", "qty": 2}], "note": "Fragile – handle with care ✓"}\n'.repeat(6));
const big = new Uint8Array(Array.from({ length: 64 * 1024 }, (_, i) => (i * 2654435761) >>> 24));

const meta = {
  title: "Datum/Grid/HexView",
  component: HexView,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The Hex tab of the value viewer: an offset column, 16 bytes per row in hex and their printable ASCII. It is virtualized by row, so a 32 MB value (the viewer's cap) scrolls like a small one. " +
          "`bytes` is an accessor, read when the tab renders.",
      },
    },
  },
  args: { bytes: () => productImage(1, 48) },
  argTypes: { bytes: { control: false } },
  render: (args) => (
    <div class="dgg" style={{ height: "360px", width: "min(720px, 100%)" }}>
      <div class="dgg-vx-body" style={{ flex: 1, "min-height": 0 }}>
        <HexView bytes={args.bytes} />
      </div>
    </div>
  ),
} satisfies Meta<typeof HexView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A PNG: `.PNG....IHDR` in the ASCII column." } } },
};

export const Text: Story = {
  args: { bytes: () => text },
  parameters: { docs: { description: { story: "UTF-8 JSON text; multi-byte characters show as dots." } } },
};

export const LongContent: Story = {
  args: { bytes: () => big },
  parameters: { docs: { description: { story: "64 KB: only the visible rows are drawn." } } },
};
