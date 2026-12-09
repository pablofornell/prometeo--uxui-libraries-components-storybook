import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withHosts } from "../storybook/withHosts";
import { Gallery } from "./Gallery";

const meta = {
  title: "DeepGit/Catalogue/Gallery",
  component: Gallery,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The original development catalogue of the app (`#gallery`): every primitive on one scrolling page, in its real context and spacing. Use it to compare the whole set at a glance and to check both themes; each primitive has its own page with controls under Primitives, Overlays, Layout and Git.",
      },
      story: { height: "720px" },
    },
  },
} satisfies Meta<typeof Gallery>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllPrimitives: Story = {
  parameters: { docs: { description: { story: "Scroll inside the frame; open the story on its own for the full page." } } },
  render: () => (
    <div style={{ height: "100vh" }}>
      <Gallery />
    </div>
  ),
};
