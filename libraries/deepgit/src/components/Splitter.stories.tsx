import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Splitter, loadSplitSize } from "./Splitter";

const meta = {
  title: "DeepGit/Layout/Splitter",
  component: Splitter,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Invisible 6 px drag bar between two panes; the cursor and a hover line show it. Controlled: the parent holds `size` (px of the pane being resized) and applies `onSize`, clamped to `min` / `max`. `vertical` sits between left and right panes, `horizontal` between top and bottom; `reverse` when the resized pane is after the bar. Double-click resets to `defaultSize`, and `persistKey` saves the size in localStorage. Keyboard: it is a focusable `separator`; the arrow keys resize by 10 px (40 px with Shift).",
      },
    },
  },
  args: { orientation: "vertical", size: 220, onSize: () => {}, min: 120, max: 420, defaultSize: 220, reverse: false },
  argTypes: {
    orientation: { control: "inline-radio", options: ["vertical", "horizontal"] },
    min: { control: "number" },
    reverse: { control: "boolean" },
    defaultSize: { control: "number" },
    persistKey: { control: "text" },
    max: { control: "number" },
    size: { table: { disable: true } },
    onSize: { table: { disable: true } },
    class: { table: { disable: true } },
  },
} satisfies Meta<typeof Splitter>;

export default meta;
type Story = StoryObj<typeof meta>;

const pane = { background: "var(--dg-island-bg)", "border-radius": "8px", padding: "12px", overflow: "hidden", color: "var(--dg-text-secondary)" } as const;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Sidebar and log: drag the bar, or focus it and use Left / Right." } } },
  render: (args) => {
    const [size, setSize] = createSignal(args.size);
    const vertical = () => args.orientation === "vertical";
    return (
      <div style={{ display: "flex", "flex-direction": vertical() ? "row" : "column", width: "640px", height: "280px", background: "var(--dg-window-bg)" }}>
        <div style={{ ...pane, [vertical() ? "width" : "height"]: `${size()}px`, flex: "none" }}>
          <b style={{ color: "var(--dg-text)" }}>Sidebar</b>
          <p>{size()} px</p>
          <p>api-gateway</p>
          <p>ledger-service</p>
        </div>
        <Splitter {...args} size={size()} onSize={setSize} />
        <div style={{ ...pane, flex: "1", "min-width": "0", "min-height": "0" }}>
          <b style={{ color: "var(--dg-text)" }}>Log</b>
          <p>Drag the bar; double-click resets to {args.defaultSize} px.</p>
        </div>
      </div>
    );
  },
};

export const Horizontal: Story = {
  parameters: { docs: { description: { story: "Log above, console below; `reverse` because the resized pane is under the bar." } } },
  args: { orientation: "horizontal", size: 120, min: 60, max: 200, defaultSize: 120, reverse: true },
  render: (args) => {
    const [size, setSize] = createSignal(args.size);
    return (
      <div style={{ display: "flex", "flex-direction": "column", width: "480px", height: "320px", background: "var(--dg-window-bg)" }}>
        <div style={{ ...pane, flex: "1", "min-height": "0" }}><b style={{ color: "var(--dg-text)" }}>Log</b></div>
        <Splitter {...args} size={size()} onSize={setSize} />
        <div style={{ ...pane, height: `${size()}px`, flex: "none" }}><b style={{ color: "var(--dg-text)" }}>Console</b><p>{size()} px (reverse: bottom pane)</p></div>
      </div>
    );
  },
};

export const Persisted: Story = {
  parameters: { docs: { description: { story: "`persistKey` stores the size in localStorage (`deepgit.ui.split.<key>`) when a drag ends; read it back with `loadSplitSize`. Drag, then reload the page." } } },
  args: { persistKey: "storybook-demo" },
  render: (args) => {
    const [size, setSize] = createSignal(loadSplitSize(args.persistKey ?? "", args.size));
    return (
      <div style={{ display: "flex", width: "560px", height: "200px", background: "var(--dg-window-bg)" }}>
        <div style={{ ...pane, width: `${size()}px`, flex: "none" }}>{size()} px</div>
        <Splitter {...args} size={size()} onSize={setSize} />
        <div style={{ ...pane, flex: "1" }}>Reload keeps the size</div>
      </div>
    );
  },
};
