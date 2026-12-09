import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { ActionButton, ToolbarSeparator } from "./ActionButton";

const meta = {
  title: "Datum/Primitives/ActionButton",
  component: ActionButton,
  subcomponents: { ToolbarSeparator },
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "The toolbar icon button: transparent, with DataGrip's rounded hover and pressed backgrounds, a `selected` (toggled-on) look and an optional dropdown triangle. " +
          "Hovering shows the title and shortcut as a tooltip (needs `TooltipHost`). With `action`, the title, shortcut, enabled state and click come from the action registry. " +
          "`ToolbarSeparator` is the 1 px divider between groups. Sizes: 22 px (tool windows, panel headers), 26 and 30 px (main toolbar).",
      },
    },
  },
  args: { icon: "refresh", title: "Refresh", shortcut: "Ctrl+F5", size: 22, disabled: false, selected: false, dropdown: false, onClick: fn() },
  argTypes: {
    size: { control: "select", options: [22, 26, 30] },
    icon: { control: "text" },
    action: { control: "text" },
    iconSize: { control: "select", options: [undefined, 16, 20] },
    class: { control: false },
    children: { control: false },
    ref: { control: false },
  },
} satisfies Meta<typeof ActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Hover it for a second: the tooltip shows the title and the shortcut." } } },
};

export const States: Story = {
  parameters: { docs: { description: { story: "Default, selected (toggled on), disabled and with the dropdown triangle of the New button." } } },
  render: (args) => (
    <div class="dg-toolbar dg-tw-toolbar" style={{ background: "var(--dg-island-bg)" }}>
      <ActionButton icon="refresh" title="Refresh" onClick={args.onClick} />
      <ActionButton icon="table-heatmap" title="Switch to Table" selected onClick={args.onClick} />
      <ActionButton icon="refresh" title="Refresh" disabled />
      <ActionButton icon="add" title="New" dropdown onClick={args.onClick} />
    </div>
  ),
};

export const Disabled: Story = { args: { disabled: true } };

export const Sizes: Story = {
  parameters: { docs: { description: { story: "22 px for tool windows; 30 px with a 20 px icon for the main toolbar (`class=\"dg-toolbar-btn\"`)." } } },
  render: (args) => (
    <div style={{ display: "flex", gap: "16px", "align-items": "center" }}>
      <ActionButton icon="settings" title="Settings (22 px)" size={22} onClick={args.onClick} />
      <ActionButton icon="settings" title="Settings (26 px)" size={26} onClick={args.onClick} />
      <ActionButton icon="settings@20x20" iconSize={20} size={30} title="IDE and Project Settings" class="dg-toolbar-btn" onClick={args.onClick} />
    </div>
  ),
};

export const ToolbarWithSeparators: Story = {
  parameters: { docs: { description: { story: "A tool window toolbar: buttons in groups divided by `ToolbarSeparator`; the heatmap button toggles." } } },
  render: () => {
    const [view, setView] = createSignal(true);
    return (
      <div class="dg-toolbar dg-tw-toolbar" style={{ width: "360px", background: "var(--dg-island-bg)" }}>
        <ActionButton icon="add" title="New" dropdown />
        <ActionButton icon="dg/manage-data-sources" title="Data Sources…" />
        <ToolbarSeparator />
        <ActionButton icon="refresh" title="Refresh" shortcut="Ctrl+F5" />
        <ToolbarSeparator />
        <ActionButton icon="dg/console" title="Jump to Query Console…" />
        <ActionButton icon="dg/edit-data" title="Edit Data" shortcut="F4" />
        <ToolbarSeparator />
        <ActionButton icon="table-heatmap" title="Heatmap" selected={view()} onClick={() => setView(!view())} />
      </div>
    );
  },
};

export const FromTheActionRegistry: Story = {
  parameters: {
    docs: {
      description: {
        story: "With `action`, title, shortcut, enabled state and click come from the registry (`registerAction`). `db.missing` is not registered, so it is disabled.",
      },
    },
  },
  render: () => (
    <div class="dg-toolbar dg-tw-toolbar" style={{ background: "var(--dg-island-bg)" }}>
      <ActionButton icon="run" action="sql.execute" />
      <ActionButton icon="stop" action="sql.cancel" />
      <ActionButton icon="history" action="sql.history" />
      <ActionButton icon="dg/rollback" action="db.missing" title="Not registered" />
    </div>
  ),
};
