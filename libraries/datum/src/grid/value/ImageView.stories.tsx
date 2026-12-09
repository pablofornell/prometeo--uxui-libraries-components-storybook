import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { avatarImage, productImage } from "../../storybook/shopData";
import { withHosts } from "../../storybook/withHosts";
import { ImageView } from "./ImageView";

const svg = new TextEncoder().encode(
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90" viewBox="0 0 160 90"><rect width="160" height="90" rx="10" fill="#4A86FF"/><text x="80" y="55" font-family="sans-serif" font-size="28" fill="#fff" text-anchor="middle">shop</text></svg>`,
);

const meta = {
  title: "Datum/Grid/ImageView",
  component: ImageView,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The Image tab of the value viewer: the picture of a binary cell (PNG, JPEG, GIF, WebP, BMP or SVG, detected from the magic bytes by `detectImage`) with its pixel size and format. " +
          "Fit and 100% switch between fitting the tab and the actual size. A truncated preview says so and asks for the full value.",
      },
    },
  },
  args: { bytes: productImage(5, 160), kind: "png", truncated: false },
  argTypes: { bytes: { control: false }, kind: { control: false } },
  render: (args) => (
    <div class="dgg" style={{ height: "320px", width: "min(560px, 100%)" }}>
      <div class="dgg-vx-body" style={{ flex: 1, "min-height": 0 }}>
        <ImageView {...args} />
      </div>
    </div>
  ),
} satisfies Meta<typeof ImageView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A 160 px product picture (PNG)." } } },
};

export const Avatar: Story = {
  args: { bytes: avatarImage(9, 32) },
  parameters: { docs: { description: { story: "A 32 px avatar, shown at its size." } } },
};

export const Svg: Story = {
  name: "SVG",
  args: { bytes: svg, kind: "svg" },
  parameters: { docs: { description: { story: "An SVG document stored as bytes." } } },
};

export const Truncated: Story = {
  args: { truncated: true },
  parameters: { docs: { description: { story: "Only the first bytes arrived: the note asks to load the full value." } } },
};
