import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { argSignal } from "../storybook/controlled";
import { withHosts } from "../storybook/withHosts";
import { SegmentedControl, type SegmentedControlProps } from "./SegmentedControl";

type Props = SegmentedControlProps<string>;

const meta = {
  title: "DeepGit/Primitives/SegmentedControl",
  component: SegmentedControl as (p: Props) => any,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A small set of mutually exclusive views (diff layout, tree or list) shown as joined buttons. Each option has a label, an icon, or both; icon-only options need a `title`, which also becomes their tooltip. Controlled through `value` / `onChange`. It is a `role=\"group\"` named by `label`, and each segment is a button with `aria-pressed`, reached with Tab. Use `Select` when there are more than three or four options.",
      },
    },
  },
  args: {
    value: "sideBySide",
    onChange: fn(),
    label: "Diff layout",
    options: [
      { value: "sideBySide", label: "Side by side", icon: "sideBySide" },
      { value: "unified", label: "Unified", icon: "unified" },
    ],
  },
  argTypes: {
    value: { control: "text" },
    label: { control: "text", description: "Accessible name of the group." },
    options: { control: "object" },
    onChange: { table: { disable: true } },
  },
  render: (args) => {
    const [v, setV] = argSignal(() => args.value);
    return <SegmentedControl {...args} value={v()} onChange={(x) => { setV(x); args.onChange?.(x); }} />;
  },
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const IconOnly: Story = {
  parameters: { docs: { description: { story: "Icons with a `title` each (tooltip and accessible name)." } } },
  args: {
    value: "tree",
    label: "File view",
    options: [
      { value: "tree", icon: "tree", title: "Tree" },
      { value: "list", icon: "list", title: "List" },
    ],
  },
};

export const TextOnly: Story = {
  parameters: { docs: { description: { story: "Three text segments." } } },
  args: {
    value: "all",
    label: "Branches",
    options: [
      { value: "all", label: "All" },
      { value: "local", label: "Local" },
      { value: "remote", label: "Remote" },
    ],
  },
};
