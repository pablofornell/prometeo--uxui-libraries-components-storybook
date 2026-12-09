import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withHosts } from "../storybook/withHosts";
import { CopyButton } from "./CopyButton";

const meta = {
  title: "Datum/Primitives/CopyButton",
  component: CopyButton,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A small icon button that copies a text (an error message, version info) and confirms with \"Copied\" for 1.5 s. " +
          "`text` is a function read on click, so it can be built from the current state. The text goes to `navigator.clipboard`, with an `execCommand(\"copy\")` fallback.",
      },
    },
  },
  args: { text: () => 'ERROR: relation "orders" does not exist\n  Position: 15', tooltip: "Copy error" },
  argTypes: { text: { control: false }, tooltip: { control: "text" }, class: { control: false } },
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Click it: the button says \"Copied\" for a moment." } } },
};

export const NextToAnErrorMessage: Story = {
  parameters: { docs: { description: { story: "Its usual place: at the end of an error line in the output." } } },
  render: (args) => (
    <div style={{ display: "flex", "align-items": "center", gap: "8px", color: "var(--dg-text)" }}>
      <span style={{ color: "var(--dg-console-error)" }}>relation "orders" does not exist</span>
      <CopyButton {...args} />
    </div>
  ),
};
