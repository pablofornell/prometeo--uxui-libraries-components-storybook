import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge, Pill } from "./Badge";

const meta = {
  title: "DeepGit/Primitives/Badge",
  component: Badge,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "`Badge` is a rounded counter or short status (changed files, unread notifications, conflicts) in five tones. `Pill` is the outlined label for states such as \"gone\" or the filled `HEAD` marker. Both are plain text: put the full meaning in `title` when the label is terse.",
      },
    },
  },
  args: { children: "14", tone: "neutral", title: "" },
  argTypes: {
    tone: { control: "select", options: ["neutral", "accent", "success", "warning", "error"] },
    children: { control: "text" },
    title: { control: "text", description: "Tooltip text." },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

const row = { display: "flex", gap: "12px", "align-items": "center", "flex-wrap": "wrap" } as const;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { docs: { description: { story: "The five tones: neutral, accent, success, warning, error." } } },
  render: () => (
    <div style={row}>
      <Badge>14</Badge>
      <Badge tone="accent">3</Badge>
      <Badge tone="success">+128</Badge>
      <Badge tone="warning">2 behind</Badge>
      <Badge tone="error">2 conflicts</Badge>
    </div>
  ),
};

export const Pills: Story = {
  parameters: { docs: { description: { story: "Outlined pill, the `head` pill, and a pill that explains itself in a tooltip." } } },
  render: () => (
    <div style={row}>
      <Pill>gone</Pill>
      <Pill tone="head">HEAD</Pill>
      <Pill title="Upstream branch was deleted">gone</Pill>
    </div>
  ),
};
