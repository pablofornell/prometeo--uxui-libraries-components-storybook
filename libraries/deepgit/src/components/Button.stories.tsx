import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { Button, IconButton } from "./Button";
import { iconNames } from "./icons";

const meta = {
  title: "DeepGit/Primitives/Button",
  component: Button,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Text button in six variants (outlined default, primary, danger, ghost, tonal, tonal-danger) and two heights (28 px, 24 px `small`), with an optional leading icon. `title` and `shortcut` feed the app tooltip instead of the native one. `IconButton` is the square toolbar button: its required `label` is both the accessible name and the tooltip, and `active` marks a toggled-on state. Both are native `<button>`s: Tab focus, Enter and Space activate, `disabled` removes them from the tab order.",
      },
    },
  },
  args: { children: "Commit", variant: "primary", size: "normal", disabled: false, title: "", shortcut: "", onClick: fn() },
  argTypes: {
    variant: { control: "select", options: ["default", "primary", "danger", "ghost", "tonal", "tonal-danger"] },
    size: { control: "inline-radio", options: ["normal", "small"] },
    icon: { control: "select", options: [undefined, ...iconNames] },
    children: { control: "text", description: "Label." },
    title: { control: "text" },
    shortcut: { control: "text" },
    disabled: { control: "boolean" },
    onClick: { table: { disable: true } },
    class: { table: { disable: true } },
    style: { table: { disable: true } },
    onclick: { table: { disable: true } },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

const row = { display: "flex", gap: "12px", "align-items": "center", "flex-wrap": "wrap" } as const;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { docs: { description: { story: "Default is the neutral choice; one primary per surface; danger and tonal-danger for destructive actions." } } },
  render: () => (
    <div style={row}>
      <Button>Cancel</Button>
      <Button variant="primary">Commit</Button>
      <Button variant="danger">Discard 3 files</Button>
      <Button variant="ghost">Skip</Button>
      <Button variant="tonal">Resolve</Button>
      <Button variant="tonal-danger">Abort rebase</Button>
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { docs: { description: { story: "Normal (28 px) next to `small` (24 px), used in banners and inline rows." } } },
  render: () => (
    <div style={{ display: "flex", "flex-direction": "column", gap: "12px" }}>
      <div style={row}>
        <Button>Dismiss</Button>
        <Button variant="primary" icon="check">Resolve conflicts</Button>
        <Button variant="tonal-danger">Abort</Button>
      </div>
      <div style={row}>
        <Button size="small">Dismiss</Button>
        <Button size="small" variant="primary" icon="check">Resolve conflicts</Button>
        <Button size="small" variant="tonal-danger">Abort</Button>
      </div>
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div style={row}>
      <Button disabled>Cancel</Button>
      <Button variant="primary" disabled>Commit</Button>
      <Button variant="danger" disabled>Discard</Button>
      <Button variant="ghost" disabled>Skip</Button>
    </div>
  ),
};

export const WithIcon: Story = {
  render: () => (
    <div style={row}>
      <Button icon="plus">New branch</Button>
      <Button variant="primary" icon="push">Push</Button>
      <Button variant="danger" icon="delete">Delete branch</Button>
      <Button variant="ghost" icon="refresh">Fetch all</Button>
    </div>
  ),
};

export const WithShortcut: Story = {
  parameters: { docs: { description: { story: "Hover: the tooltip shows `title` and the `shortcut` keycaps." } } },
  render: () => (
    <Button variant="primary" title="Resolve conflicts" shortcut="Ctrl+Enter">
      Resolve
    </Button>
  ),
};

export const IconButtons: Story = {
  parameters: { docs: { description: { story: "`IconButton`: normal, `active`, disabled, `large` (toolbar, 30 px) and `small` (18 px)." } } },
  render: () => (
    <div style={row}>
      <IconButton icon="refresh" label="Refresh" shortcut="Ctrl+R" />
      <IconButton icon="eye" label="Highlight path" active />
      <IconButton icon="more" label="More" disabled />
      <IconButton icon="fetch" label="Fetch" size="large" iconSize={16} />
      <IconButton icon="close" label="Close" size="small" iconSize={12} />
    </div>
  ),
};
