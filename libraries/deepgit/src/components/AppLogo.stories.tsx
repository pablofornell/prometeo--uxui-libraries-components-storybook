import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppLogo } from "./AppLogo";

const meta = {
  title: "DeepGit/Brand/AppLogo",
  component: AppLogo,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "The DeepGit mark, drawn as inline SVG at any pixel size. Use the large variant (6 levels) for the welcome screen and About dialog, and `small` (4 levels) at 32 px and below, where it stays legible in title bars and tabs. Decorative: give the surrounding element the accessible name.",
      },
    },
  },
  args: { size: 96, small: false },
  argTypes: {
    size: { control: { type: "range", min: 12, max: 256, step: 1 }, description: "Side in px." },
    small: { control: "boolean", description: "Small variant (4 levels), readable at tiny sizes." },
  },
} satisfies Meta<typeof AppLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  parameters: { docs: { description: { story: "Large and small variant side by side from 16 to 160 px." } } },
  render: () => (
    <div style={{ display: "flex", gap: "24px", "align-items": "flex-end" }}>
      {[16, 20, 32, 48, 96, 160].map((s) => (
        <div style={{ display: "flex", "flex-direction": "column", "align-items": "center", gap: "6px" }}>
          <div style={{ display: "flex", gap: "6px", "align-items": "flex-end" }}>
            <AppLogo size={s} />
            <AppLogo size={s} small />
          </div>
          <span class="dg-muted">{s}px</span>
        </div>
      ))}
    </div>
  ),
};

export const Small: Story = {
  parameters: { docs: { description: { story: "The 4-level variant used in the title bar." } } },
  args: { small: true, size: 96 },
};
