import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { ComboBox, stringOptions } from "./ComboBox";

const meta = {
  title: "Datum/Primitives/ComboBox",
  component: ComboBox,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A non-editable combo box: the current option (with an optional icon) and an arrow that opens the option list as a compact menu. " +
          "Controlled through `value` / `onChange`. It is a native button: Space, Enter, Up or Down open the list; in the list the arrows move, Enter picks and Esc closes and returns the focus. " +
          "`stringOptions([...])` builds the options from plain strings.",
      },
    },
  },
  args: {
    width: 220,
    placeholder: "Select…",
    disabled: false,
    options: stringOptions(["PostgreSQL", "MySQL", "SQLite", "Oracle"]),
    value: "PostgreSQL",
    onChange: fn(),
  },
  argTypes: {
    options: { control: false },
    value: { control: "select", options: [undefined, "PostgreSQL", "MySQL", "SQLite", "Oracle"] },
    width: { control: { type: "number", min: 80, max: 400, step: 10 } },
    class: { control: false },
  },
  render: (args) => {
    const [v, setV] = createSignal<string | number | undefined>(args.value);
    return (
      <ComboBox<string | number>
        {...args}
        value={v()}
        onChange={(x) => {
          setV(x);
          args.onChange?.(x);
        }}
      />
    );
  },
} satisfies Meta<typeof ComboBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithIcon: Story = {
  parameters: { docs: { description: { story: "Options with an icon, shown in the list and in the closed box." } } },
  render: () => {
    const [v, setV] = createSignal("dg/schema");
    return (
      <ComboBox
        width={220}
        value={v()}
        onChange={setV}
        options={[
          { value: "dg/schema", label: "Schema", icon: "dg/schema" },
          { value: "dg/table", label: "Table", icon: "dg/table" },
          { value: "dg/view-virtual", label: "View", icon: "dg/view-virtual" },
          { value: "dg/function", label: "Function", icon: "dg/function" },
        ]}
      />
    );
  },
};

export const Empty: Story = {
  args: { value: undefined },
  parameters: { docs: { description: { story: "No value yet: the placeholder shows." } } },
};

export const Disabled: Story = { args: { disabled: true, value: "SQLite" } };
