import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { Button } from "./Button";

const meta = {
  title: "Datum/Primitives/Button",
  component: Button,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "The dialog and form button (28 px high, 72 px minimum width, 4 px radius). Use `primary` for the one default action of a dialog: " +
          "the blue button is the one Enter activates. It is a native `<button type=\"button\">`, so it takes the focus ring, Space / Enter and every HTML button attribute.",
      },
    },
  },
  args: { children: "Run", primary: false, disabled: false, onClick: fn() },
  argTypes: { children: { control: "text" }, class: { control: false }, style: { control: false }, onclick: { table: { disable: true } } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { docs: { description: { story: "Default and primary side by side." } } },
  render: (args) => (
    <div style={{ display: "flex", gap: "8px" }}>
      <Button onClick={args.onClick}>Cancel</Button>
      <Button primary onClick={args.onClick}>
        OK
      </Button>
    </div>
  ),
};

export const Disabled: Story = { args: { disabled: true, children: "Apply" } };

export const DialogFooter: Story = {
  parameters: { docs: { description: { story: "A dialog footer: the primary button first, then Cancel, then a disabled Apply." } } },
  render: (args) => (
    <div style={{ display: "flex", gap: "8px" }}>
      <Button primary onClick={args.onClick}>
        OK
      </Button>
      <Button onClick={args.onClick}>Cancel</Button>
      <Button disabled>Apply</Button>
    </div>
  ),
};
