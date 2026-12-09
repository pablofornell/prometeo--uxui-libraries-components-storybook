import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { AppLogo } from "./AppLogo";
import { toast } from "./Toast";
import { WindowControls, dragRegionFor } from "./WindowControls";

const meta = {
  title: "DeepGit/Layout/WindowControls",
  component: WindowControls,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Minimize, maximize and close buttons (46 x 40 px each) for a custom, frameless title bar; close turns red on hover. The library holds no window API: the host app passes `onMinimize`, `onToggleMaximize` and `onClose`. `dragRegionFor(onToggleMaximize)` spreads onto the empty parts of the title bar to make them draggable and maximize on double-click. Each button has an `aria-label`. Here the callbacks log to Actions and show a toast.",
      },
    },
  },
  args: {
    onMinimize: fn(() => toast({ kind: "info", title: "onMinimize", timeout: 2000 })),
    onToggleMaximize: fn(() => toast({ kind: "info", title: "onToggleMaximize", timeout: 2000 })),
    onClose: fn(() => toast({ kind: "warning", title: "onClose", timeout: 2000 })),
  },
  argTypes: {
    onMinimize: { table: { disable: true } },
    onToggleMaximize: { table: { disable: true } },
    onClose: { table: { disable: true } },
  },
} satisfies Meta<typeof WindowControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const InTitleBar: Story = {
  parameters: { docs: { description: { story: "In a 40 px title bar with the logo and a drag region; double-click the empty middle to toggle maximize." } } },
  render: (args) => (
    <div style={{ display: "flex", "align-items": "center", width: "640px", height: "40px", background: "var(--dg-titlebar-bg, var(--dg-window-bg))", "border-radius": "6px", overflow: "hidden", "padding-left": "10px", gap: "8px" }}>
      <AppLogo size={20} small />
      <b>DeepGit</b>
      <span class="dg-muted">api-gateway - feature/PAY-2318-refunds</span>
      <div style={{ flex: "1", height: "100%" }} {...dragRegionFor(() => args.onToggleMaximize?.())} />
      <WindowControls {...args} />
    </div>
  ),
};
