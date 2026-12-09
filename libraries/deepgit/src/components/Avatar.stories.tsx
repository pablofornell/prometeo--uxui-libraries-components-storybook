import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AUTHORS } from "../storybook/data";
import { Avatar } from "./Avatar";

const meta = {
  title: "DeepGit/Primitives/Avatar",
  component: Avatar,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Initials of a commit author on a colour disc. The colour is a hash of the email (one of 12 `--dg-avatar-*` tokens, falling back to the name), so an author keeps the same colour in the log, details panel and matrix. 18 px in log rows, 32 px in the details panel. Decorative (`aria-hidden`): show the author name next to it.",
      },
    },
  },
  args: { name: "Lucía Martín", email: "lucia.martin@acme.dev", size: 32 },
  argTypes: {
    name: { control: "text" },
    email: { control: "text" },
    size: { control: { type: "range", min: 12, max: 64, step: 1 } },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  parameters: { docs: { description: { story: "18 px (log row), 24, 32 px (details panel) and 48 px." } } },
  render: () => (
    <div style={{ display: "flex", gap: "12px", "align-items": "center" }}>
      {[18, 24, 32, 48].map((s) => <Avatar name="Noah Fischer" email="noah.fischer@acme.dev" size={s} />)}
    </div>
  ),
};

export const AuthorColors: Story = {
  parameters: { docs: { description: { story: "Five authors: each email hashes to its own stable colour." } } },
  render: () => (
    <div style={{ display: "flex", gap: "12px", "align-items": "center" }}>
      {AUTHORS.map((a) => <Avatar name={a.name} email={a.email} size={32} />)}
    </div>
  ),
};

export const SingleWordName: Story = {
  parameters: { docs: { description: { story: "Bots and one-word names get one initial; with no email the name drives the colour." } } },
  args: { name: "dependabot", email: undefined },
};
