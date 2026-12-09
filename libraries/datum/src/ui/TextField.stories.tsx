import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { ActionButton } from "./ActionButton";
import { Icon } from "./Icon";
import { TextField } from "./TextField";

const meta = {
  title: "Datum/Primitives/TextField",
  component: TextField,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A single-line input in the IDE frame (28 px, 4 px radius, blue focus ring). `prefix` and `suffix` put an icon or a button inside the frame; " +
          "`error` paints the red validation border. Controlled through `value` / `onInput(value, event)`; every other `<input>` attribute passes through.",
      },
    },
  },
  args: { placeholder: "Host", value: "", disabled: false, error: false, onInput: fn() },
  argTypes: {
    value: { control: "text" },
    placeholder: { control: "text" },
    prefix: { control: false },
    suffix: { control: false },
    frameClass: { control: false },
    ref: { control: false },
  },
  render: (args) => {
    const [v, setV] = createSignal(args.value ?? "");
    return (
      <div style={{ width: "280px" }}>
        <TextField
          {...args}
          value={v()}
          onInput={(x, e) => {
            setV(x);
            args.onInput?.(x, e);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  parameters: { docs: { description: { story: "Empty with a placeholder, filled, invalid (`error`) and disabled." } } },
  render: () => (
    <div style={{ width: "280px", display: "flex", "flex-direction": "column", gap: "8px" }}>
      <TextField placeholder="Host" />
      <TextField value="localhost" />
      <TextField value="not a port" error />
      <TextField value="postgres" disabled />
    </div>
  ),
};

export const Error: Story = { args: { value: "not a port", error: true } };

export const Disabled: Story = { args: { value: "postgres", disabled: true } };

export const WithIcon: Story = {
  parameters: { docs: { description: { story: "A search field: a search icon as `prefix` and a clear button as `suffix` once there is text." } } },
  render: () => {
    const [v, setV] = createSignal("order");
    return (
      <div style={{ width: "280px" }}>
        <TextField
          placeholder="Search"
          value={v()}
          onInput={setV}
          prefix={<Icon name="search" />}
          suffix={v() ? <ActionButton icon="close-small" title="Clear" size={16} onClick={() => setV("")} /> : undefined}
        />
      </div>
    );
  },
};
