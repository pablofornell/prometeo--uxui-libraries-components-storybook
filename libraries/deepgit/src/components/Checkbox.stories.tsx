import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { argSignal } from "../storybook/controlled";
import { Checkbox } from "./Checkbox";

const meta = {
  title: "DeepGit/Primitives/Checkbox",
  component: Checkbox,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Controlled checkbox: pass `checked` and update it in `onChange`. `indeterminate` shows a dash for a mixed selection (some repositories). A real `<input type=\"checkbox\">` sits under the custom box, so Tab and Space work and the visible label toggles it; with no `label`, set `ariaLabel`.",
      },
    },
  },
  args: { checked: true, label: "Amend previous commit", indeterminate: false, disabled: false, onChange: fn() },
  argTypes: {
    checked: { control: "boolean" },
    indeterminate: { control: "boolean" },
    disabled: { control: "boolean" },
    label: { control: "text" },
    title: { control: "text" },
    ariaLabel: { control: "text" },
    onChange: { table: { disable: true } },
  },
  render: (args) => {
    const [on, setOn] = argSignal(() => args.checked);
    return (
      <Checkbox
        {...args}
        checked={on()}
        onChange={(v) => {
          setOn(v);
          args.onChange(v);
        }}
      />
    );
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  parameters: { docs: { description: { story: "Unchecked, checked, indeterminate, and both disabled states." } } },
  render: () => (
    <div style={{ display: "flex", "flex-direction": "column", gap: "10px" }}>
      <Checkbox checked={false} onChange={() => {}} label="Unchecked" />
      <Checkbox checked onChange={() => {}} label="Checked" />
      <Checkbox checked={false} indeterminate onChange={() => {}} label="Indeterminate (some repos)" />
      <Checkbox checked={false} disabled onChange={() => {}} label="Disabled" />
      <Checkbox checked disabled onChange={() => {}} label="Disabled, checked" />
    </div>
  ),
};

export const WithoutLabel: Story = {
  parameters: { docs: { description: { story: "Bare box for table rows; the accessible name comes from `ariaLabel`." } } },
  args: { checked: false, label: undefined, ariaLabel: "Select row" },
};
