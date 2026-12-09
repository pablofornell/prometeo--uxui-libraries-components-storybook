import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Icon } from "./Icon";
import { iconNames } from "./icons";

const meta = {
  title: "DeepGit/Primitives/Icon",
  component: Icon,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Line icon from the DeepGit set: 16 x 16 drawings that inherit `currentColor`, so they take the colour of the surrounding text or a status token. Pick by `name` (typed `IconName`, the full set is below) and size in px. Icons are decorative (`aria-hidden`): the button or label around them carries the accessible name.",
      },
    },
  },
  args: { name: "branch", size: 16 },
  argTypes: {
    name: { control: "select", options: iconNames },
    size: { control: { type: "range", min: 8, max: 64, step: 1 } },
    class: { table: { disable: true } },
    style: { table: { disable: true } },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllIcons: Story = {
  parameters: { docs: { description: { story: "Every icon of the set, with its name." } } },
  render: () => (
    <div style={{ display: "grid", "grid-template-columns": "repeat(auto-fill, minmax(88px, 1fr))", gap: "12px", width: "100%", "max-width": "960px" }}>
      <For each={iconNames}>
        {(n) => (
          <div style={{ display: "flex", "flex-direction": "column", "align-items": "center", gap: "6px", padding: "10px 4px", "border-radius": "6px", background: "var(--dg-layer-1-bg)" }}>
            <Icon name={n} size={20} />
            <small style={{ color: "var(--dg-text-secondary)", "font-size": "11px", "text-align": "center", "word-break": "break-all" }}>{n}</small>
          </div>
        )}
      </For>
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { docs: { description: { story: "11 to 48 px. The drawings are tuned for 16 px." } } },
  render: () => (
    <div style={{ display: "flex", gap: "16px", "align-items": "center" }}>
      <For each={[11, 12, 14, 16, 18, 24, 48]}>{(s) => <Icon name="branch" size={s} />}</For>
    </div>
  ),
};

export const Colors: Story = {
  parameters: { docs: { description: { story: "Colour comes from `color`: here the success, warning, danger, info and accent tokens." } } },
  render: () => (
    <div style={{ display: "flex", gap: "16px", "align-items": "center" }}>
      <Icon name="check" size={20} style={{ color: "var(--dg-success)" }} />
      <Icon name="warning" size={20} style={{ color: "var(--dg-warning)" }} />
      <Icon name="error" size={20} style={{ color: "var(--dg-danger)" }} />
      <Icon name="info" size={20} style={{ color: "var(--dg-info)" }} />
      <Icon name="tag" size={20} style={{ color: "var(--dg-accent)" }} />
    </div>
  ),
};
