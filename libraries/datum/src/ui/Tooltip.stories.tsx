import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withHosts } from "../storybook/withHosts";
import { ActionButton } from "./ActionButton";
import { Button } from "./Button";
import { tip } from "./Tooltip";

interface Props {
  text: string;
  shortcut: string;
}

const meta = {
  title: "Datum/Overlays/Tooltip",
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "DataGrip-style tooltips, delegated: spread `tip(text, shortcut)` on any element (it sets `data-tip` attributes) and mount `TooltipHost` once. " +
          "The first tooltip shows after 1.2 s of hover; for 0.8 s after one hides, neighbours show after 80 ms. The shortcut is drawn in gray after the text, `\\n` breaks lines, " +
          "and plain `title` attributes are adopted on hover so every tooltip has the same look. A key press hides it. Hover only: keyboard focus does not open one.",
      },
    },
  },
  args: { text: "Execute", shortcut: "Ctrl+Enter" },
  argTypes: { text: { control: "text" }, shortcut: { control: "text" } },
  render: (args: Props) => (
    <div style={{ padding: "40px" }}>
      <Button {...tip(args.text, args.shortcut)}>Hover me for a second</Button>
    </div>
  ),
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Hover the button for a second." } } },
};

export const LongContent: Story = {
  args: { text: "orders (public)\nTable, 12 840 rows\nOwner: shop_admin", shortcut: "" },
  parameters: { docs: { description: { story: "Several lines with `\\n`, as the explorer shows for a table." } } },
};

export const ToolbarNeighbours: Story = {
  parameters: { docs: { description: { story: "Hover one button, then slide to the next: after the first tooltip, the neighbours show almost at once." } } },
  render: () => (
    <div class="dg-toolbar dg-tw-toolbar" style={{ background: "var(--dg-island-bg)", padding: "0 8px" }}>
      <ActionButton icon="run" title="Execute" shortcut="Ctrl+Enter" />
      <ActionButton icon="stop" title="Cancel Running Statements" shortcut="Ctrl+F2" />
      <ActionButton icon="history" title="Query History" shortcut="Ctrl+Alt+H" />
      <ActionButton icon="refresh" title="Refresh" shortcut="Ctrl+F5" />
    </div>
  ),
};
