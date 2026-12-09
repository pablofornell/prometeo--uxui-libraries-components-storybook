import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { openFirstButton, withHosts } from "../storybook/withHosts";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { Popup, type PopupPlacement, type PopupProps } from "./Popup";

const meta = {
  title: "DeepGit/Overlays/Popup",
  component: Popup,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Anchored floating surface for custom content (branch info, pickers, previews), rendered in a portal with the popup background, radius and shadow. The caller owns `open`; `onClose` fires on outside click, Esc, window blur and resize. Placement is relative to `anchor` and flips above it when there is no room below; `matchWidth` makes it at least as wide as the anchor. It is a `role=\"dialog\"` named by `label`. Use `Menu` for lists of commands instead. Canvas stories open it on load; on this page, press the buttons.",
      },
    },
  },
  args: { placement: "bottom-start", offset: 4, matchWidth: false, open: false, anchor: () => document.body, onClose: () => {}, children: "", label: "Fetch status" },
  argTypes: {
    placement: { control: "select", options: ["bottom-start", "bottom-end", "top-start", "top-end", "right-start"] satisfies PopupPlacement[] },
    offset: { control: { type: "number" } },
    matchWidth: { control: "boolean" },
    open: { table: { disable: true } },
    anchor: { table: { disable: true } },
    onClose: { table: { disable: true } },
    children: { table: { disable: true } },
    label: { control: "text", description: "Accessible name." },
    class: { table: { disable: true } },
  },
} satisfies Meta<typeof Popup>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(props: { args: Partial<PopupProps>; label?: string }) {
  const [open, setOpen] = createSignal(false);
  let btn!: HTMLButtonElement;
  return (
    <>
      <Button ref={btn} onClick={() => setOpen(!open())}>{props.label ?? "Branch: main"}</Button>
      <Popup {...(props.args as PopupProps)} open={open()} anchor={() => btn} onClose={() => setOpen(false)}>
        <div style={{ padding: "12px", width: "260px", display: "flex", "flex-direction": "column", gap: "8px" }}>
          <b>Last fetch</b>
          <span class="dg-muted">api-gateway fetched 4 min ago from origin.</span>
          <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
            <Avatar name="Lucía Martín" email="lucia.martin@acme.dev" size={24} />
            <span>Lucía Martín pushed 3 commits</span>
          </div>
        </div>
      </Popup>
    </>
  );
}

export const Playground: Story = {
  render: (args) => <Demo args={args} />,
  play: openFirstButton,
};

export const PlacementBottomEnd: Story = {
  parameters: { docs: { description: { story: "`bottom-end`: right edges aligned, for buttons at the end of a toolbar." } } },
  args: { placement: "bottom-end" },
  render: (args) => <div style={{ width: "320px", display: "flex", "justify-content": "flex-end" }}><Demo args={args} label="Fetch status" /></div>,
  play: openFirstButton,
};

export const PlacementTop: Story = {
  parameters: { docs: { description: { story: "`top-start`: opens above the anchor (status bar widgets)." } } },
  args: { placement: "top-start" },
  render: (args) => <Demo args={args} label="Opens above" />,
  play: openFirstButton,
};

export const MatchWidth: Story = {
  parameters: { docs: { description: { story: "`matchWidth`: the popup is at least as wide as its anchor." } } },
  args: { matchWidth: true },
  render: (args) => <Demo args={args} label="Popup at least as wide as this button" />,
  play: openFirstButton,
};
