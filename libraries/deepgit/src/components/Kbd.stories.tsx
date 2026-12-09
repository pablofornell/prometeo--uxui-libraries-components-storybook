import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Kbd } from "./Kbd";

const meta = {
  title: "DeepGit/Primitives/Kbd",
  component: Kbd,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Keycaps for a shortcut. `keys` is split on `+` and spaces into one cap per key (\"Ctrl+K\" → Ctrl, K; \"Shift Shift\" → a double press); children render one custom cap instead. `small` (16 px) fits inside fields and tooltips. Platform naming (Ctrl vs Cmd) is the caller's choice.",
      },
    },
  },
  args: { keys: "Ctrl+Shift+A", small: false },
  argTypes: { keys: { control: "text" }, small: { control: "boolean" }, children: { table: { disable: true } } },
} satisfies Meta<typeof Kbd>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Combos: Story = {
  parameters: { docs: { description: { story: "Chords, a double press and a single custom cap." } } },
  render: () => (
    <div style={{ display: "flex", gap: "20px", "align-items": "center" }}>
      <Kbd keys="Ctrl+K" />
      <Kbd keys="Ctrl+Alt+N" />
      <Kbd keys="Shift Shift" />
      <Kbd>Esc</Kbd>
    </div>
  ),
};

export const Small: Story = {
  parameters: { docs: { description: { story: "16 px caps, as used in search fields and tooltips." } } },
  render: () => (
    <div style={{ display: "flex", gap: "20px", "align-items": "center" }}>
      <Kbd keys="Ctrl+F" small />
      <Kbd keys="Alt+9" small />
      <Kbd small>F2</Kbd>
    </div>
  ),
};
