import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { argSignal } from "../storybook/controlled";
import { withHosts } from "../storybook/withHosts";
import { Select, type SelectProps } from "./Select";

type Props = SelectProps<string>;

const RESET_MODES = [
  { value: "soft", label: "Soft - keep index and working tree" },
  { value: "mixed", label: "Mixed - keep working tree" },
  { value: "hard", label: "Hard - discard all changes" },
];

const meta = {
  title: "DeepGit/Primitives/Select",
  component: Select as (p: Props) => any,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Dropdown for picking one value from a short list, with the app's own popup instead of the native one. Options may have an icon and be disabled. Controlled through `value` / `onChange`; `placeholder` shows while `value` is undefined. Keyboard: the trigger is a `combobox`; Down, Up, Enter or Space open the `listbox`, the arrows move over enabled options, Enter or Space pick and return focus to the trigger, Esc or an outside click closes. Set `ariaLabel` when no visible label names it.",
      },
    },
  },
  args: { options: RESET_MODES, value: "mixed", onChange: fn(), placeholder: "Reset mode", disabled: false, matchWidth: true, ariaLabel: "Reset mode" },
  argTypes: {
    value: { control: "select", options: [undefined, "soft", "mixed", "hard", "origin", "upstream", "backup"] },
    placeholder: { control: "text" },
    disabled: { control: "boolean" },
    matchWidth: { control: "boolean", description: "Popup width follows the trigger." },
    ariaLabel: { control: "text" },
    options: { control: "object" },
    onChange: { table: { disable: true } },
    class: { table: { disable: true } },
  },
  render: (args) => {
    const [v, setV] = argSignal<string | undefined>(() => args.value);
    return (
      <div style={{ width: "280px" }}>
        <Select {...args} value={v()} onChange={(x) => { setV(x); args.onChange?.(x); }} />
      </div>
    );
  },
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Placeholder: Story = {
  parameters: { docs: { description: { story: "No value yet: the placeholder shows in the trigger." } } },
  args: { value: undefined },
};

export const Disabled: Story = { args: { disabled: true } };

export const WithIconsAndDisabledOption: Story = {
  parameters: { docs: { description: { story: "Options with icons; an unreachable remote is disabled." } } },
  args: {
    value: "origin",
    options: [
      { value: "origin", label: "origin", icon: "remote" },
      { value: "upstream", label: "upstream", icon: "remote" },
      { value: "backup", label: "backup (unreachable)", icon: "remote", disabled: true },
    ],
  },
};
