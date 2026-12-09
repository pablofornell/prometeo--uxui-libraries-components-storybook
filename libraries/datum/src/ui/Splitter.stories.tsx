import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { Splitter } from "./Splitter";

const Pane = (props: { children: any; style?: Record<string, string> }) => (
  <div class="dg-island" style={{ "align-items": "center", "justify-content": "center", color: "var(--dg-text-muted)", ...props.style }}>
    {props.children}
  </div>
);

const meta = {
  title: "Datum/Layout/Splitter",
  component: Splitter,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The drag handle between two islands: an invisible 5 px gap where only the cursor changes. It does not lay anything out; it reports the new size of the pane it sizes " +
          "through `onResize(px)`, clamped to `min` / `max`. `vertical` sizes a width, `horizontal` a height; `reverse` sizes the pane after it (a right or bottom dock). " +
          "It has `role=\"separator\"` and `aria-orientation`; resizing is pointer only (no keyboard), as in the app.",
      },
    },
  },
  args: { orientation: "vertical", size: 200, min: 120, max: 420, reverse: false, onResize: fn(), onDoubleClick: fn() },
  argTypes: { orientation: { control: "inline-radio", options: ["vertical", "horizontal"] } },
} satisfies Meta<typeof Splitter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Drag the gap between the two islands." } } },
  render: (args) => {
    const [size, setSize] = createSignal(args.size);
    const vertical = () => args.orientation === "vertical";
    return (
      <div style={{ display: "flex", "flex-direction": vertical() ? "row" : "column", width: "560px", height: "300px", padding: "3px", background: "var(--dg-window-bg)", "box-sizing": "border-box" }}>
        <Pane style={vertical() ? { width: size() + "px" } : { height: size() + "px" }}>{size()} px</Pane>
        <Splitter
          {...args}
          size={size()}
          onResize={(px) => {
            setSize(px);
            args.onResize(px);
          }}
        />
        <Pane style={{ flex: "1" }}>rest</Pane>
      </div>
    );
  },
};

export const Horizontal: Story = {
  args: { orientation: "horizontal", size: 120, min: 60, max: 220 },
  render: Playground.render,
  parameters: { docs: { description: { story: "Sizes a height: an editor over a bottom panel." } } },
};

export const Reverse: Story = {
  parameters: { docs: { description: { story: "`reverse`: the pane being sized is the one after the splitter (a right or bottom dock)." } } },
  args: { reverse: true },
  render: (args) => {
    const [size, setSize] = createSignal(180);
    return (
      <div style={{ display: "flex", width: "560px", height: "240px", padding: "3px", background: "var(--dg-window-bg)", "box-sizing": "border-box" }}>
        <Pane style={{ flex: "1" }}>editor</Pane>
        <Splitter {...args} size={size()} onResize={setSize} />
        <Pane style={{ width: size() + "px" }}>{size()} px</Pane>
      </div>
    );
  },
};
