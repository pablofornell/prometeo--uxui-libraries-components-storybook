import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withHosts } from "../storybook/withHosts";
import { Button, IconButton } from "./Button";
import { HeaderSlot, HeaderSlotTarget } from "./HeaderSlot";

const meta = {
  title: "DeepGit/Layout/HeaderSlot",
  component: HeaderSlot,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Lets a view put its own toolbar buttons into a header the app shell owns. The shell renders `<HeaderSlotTarget name=\"main\" />` (or `\"details\"`) once in the island header; any view renders `<HeaderSlot name=\"main\">…</HeaderSlot>` wherever it lives, and the content is portalled into the target and unmounts with the view. Use it for per-view actions (refresh, filter, expand all) so the header stays in one place.",
      },
    },
  },
  args: { name: "main", children: "" },
  argTypes: { name: { control: "inline-radio", options: ["main", "details"] }, children: { table: { disable: true } } },
} satisfies Meta<typeof HeaderSlot>;

export default meta;
type Story = StoryObj<typeof meta>;

const header = { display: "flex", "align-items": "center", gap: "8px", height: "32px", padding: "0 10px", background: "var(--dg-island-bg)", "border-radius": "8px 8px 0 0", "border-bottom": "1px solid var(--dg-border)", width: "520px" } as const;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Unmount the view: its three buttons leave the header with it." } } },
  render: (args) => {
    const [shown, setShown] = createSignal(true);
    return (
      <div>
        <div style={header}>
          <b>Log</b>
          <span class="dg-muted">Local changes</span>
          <span style={{ flex: "1" }} />
          <HeaderSlotTarget name={args.name} />
        </div>
        <div style={{ padding: "12px 10px", width: "520px", background: "var(--dg-island-bg)", "border-radius": "0 0 8px 8px" }}>
          <Button size="small" onClick={() => setShown(!shown())}>{shown() ? "Unmount the view" : "Mount the view"}</Button>
          {shown() && (
            <HeaderSlot name={args.name}>
              <IconButton icon="refresh" label="Refresh" />
              <IconButton icon="filter" label="Filter" />
              <IconButton icon="eye" label="Highlight path" active />
            </HeaderSlot>
          )}
        </div>
      </div>
    );
  },
};

export const DetailsSlot: Story = {
  parameters: { docs: { description: { story: "The `details` slot of the Changed files header." } } },
  args: { name: "details" },
  render: (args) => (
    <div style={header}>
      <b>Changed files</b>
      <span style={{ flex: "1" }} />
      <HeaderSlotTarget name={args.name} />
      <HeaderSlot name={args.name}>
        <IconButton icon="collapse" label="Collapse all" />
        <IconButton icon="expand" label="Expand all" />
      </HeaderSlot>
    </div>
  ),
};
