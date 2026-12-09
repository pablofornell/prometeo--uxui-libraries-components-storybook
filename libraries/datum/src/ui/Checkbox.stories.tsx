import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { Checkbox } from "./Checkbox";

const meta = {
  title: "Datum/Primitives/Checkbox",
  component: Checkbox,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A labelled checkbox for settings and dialogs: checked, unchecked or indeterminate (a dash, for a parent of mixed children). " +
          "It is controlled: the host keeps `checked` and updates it from `onChange(checked)`. Clicking the label toggles it, Space toggles it from the keyboard.",
      },
    },
  },
  args: { label: "Show only matching elements", checked: false, indeterminate: false, disabled: false, onChange: fn() },
  argTypes: { label: { control: "text" }, class: { control: false } },
  render: (args) => {
    const [on, setOn] = createSignal(args.checked ?? false);
    return (
      <Checkbox
        {...args}
        checked={on()}
        onChange={(v) => {
          setOn(v);
          args.onChange?.(v);
        }}
      />
    );
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  parameters: { docs: { description: { story: "Unchecked, checked and indeterminate." } } },
  render: () => (
    <div style={{ display: "flex", "flex-direction": "column", gap: "8px" }}>
      <Checkbox label="Unchecked" checked={false} />
      <Checkbox label="Checked" checked />
      <Checkbox label="Select all schemas" indeterminate />
    </div>
  ),
};

export const Disabled: Story = { args: { disabled: true, checked: true } };

export const SettingsGroup: Story = {
  parameters: { docs: { description: { story: "A column of options as in the Settings dialog; the last one is fixed on." } } },
  render: () => {
    const [a, setA] = createSignal(true);
    const [b, setB] = createSignal(false);
    return (
      <div style={{ display: "flex", "flex-direction": "column", gap: "8px" }}>
        <Checkbox label="Show line numbers" checked={a()} onChange={setA} />
        <Checkbox label="Show indent guides" checked={b()} onChange={setB} />
        <Checkbox label="Insert table alias in completion" checked disabled />
      </div>
    );
  },
};
