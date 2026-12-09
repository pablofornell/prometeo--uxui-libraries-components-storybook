import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "./Button";
import { EmptyState } from "./EmptyState";
import { iconNames } from "./icons";

const meta = {
  title: "DeepGit/Layout/EmptyState",
  component: EmptyState,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Placeholder for an empty panel: optional icon, a 16 px heading, one or two lines of muted text and optional action buttons, centred in whatever space the parent gives it (it grows to fill a flex container). Use it for \"nothing selected\", \"no results\" and first-run states; keep the copy to what the user can do next.",
      },
    },
  },
  args: { icon: "log", title: "Select a commit", children: "Its message, files and diff appear here." },
  argTypes: {
    icon: { control: "select", options: [undefined, ...iconNames] },
    title: { control: "text" },
    children: { control: "text", description: "Body text." },
    actions: { table: { disable: true } },
  },
  render: (args) => (
    <div style={{ width: "480px", height: "280px", background: "var(--dg-island-bg)", "border-radius": "8px", display: "flex" }}>
      <EmptyState {...args} />
    </div>
  ),
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithActions: Story = {
  parameters: { docs: { description: { story: "First-run state with a primary and a secondary action." } } },
  args: {
    icon: "project",
    title: "No repositories yet",
    children: "Add a folder that contains Git repositories, or clone one from a URL.",
    actions: (
      <>
        <Button variant="primary" icon="plus">Add repositories</Button>
        <Button>Clone…</Button>
      </>
    ),
  },
};

export const WithoutIcon: Story = {
  parameters: { docs: { description: { story: "Text only, for small panels." } } },
  args: { icon: undefined, title: "No changes", children: "The working tree of api-gateway is clean." },
};

export const TitleOnly: Story = {
  parameters: { docs: { description: { story: "Heading with no body, e.g. an empty search result." } } },
  args: { icon: "search", title: "No matching commits", children: undefined },
};
