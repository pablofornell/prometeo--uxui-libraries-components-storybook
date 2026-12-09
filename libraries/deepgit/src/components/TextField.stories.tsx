import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { fn } from "storybook/test";
import { argSignal } from "../storybook/controlled";
import { Icon } from "./Icon";
import { SearchField, TextField } from "./TextField";

const meta = {
  title: "DeepGit/Primitives/TextField",
  component: TextField,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Single-line input, 28 px high (`filter` 26 px for filter bars), with a 2 px accent border on focus and `error` for a red border plus `aria-invalid`. Controlled: `value` in, `onInput(value)` out. `leading` / `trailing` place icons or buttons inside the border. `SearchField` adds the search icon, a clear button and an optional shortcut keycap shown while empty. Both are native `<input>`s: give them a visible label or an `aria-label`.",
      },
    },
  },
  args: { value: "", placeholder: "Branch name", size: "normal", error: false, disabled: false, onInput: fn() },
  argTypes: {
    size: { control: "inline-radio", options: ["normal", "filter"] },
    error: { control: "boolean" },
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
    value: { control: "text" },
    onInput: { table: { disable: true } },
    class: { table: { disable: true } },
    style: { table: { disable: true } },
    oninput: { table: { disable: true } },
    leading: { table: { disable: true } },
    trailing: { table: { disable: true } },
    inputRef: { table: { disable: true } },
  },
  render: (args) => {
    const [v, setV] = argSignal(() => args.value);
    return (
      <div style={{ width: "320px" }}>
        <TextField
          {...args}
          aria-label="Branch name"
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

const col = { display: "flex", "flex-direction": "column", gap: "12px", width: "320px" } as const;

export const Playground: Story = {};

export const States: Story = {
  parameters: { docs: { description: { story: "Empty with placeholder, filled, error, disabled, and the 26 px filter size." } } },
  render: () => (
    <div style={col}>
      <TextField value="" placeholder="Branch name" />
      <TextField value="feature/PAY-2318-refunds" />
      <TextField value="bad name~" error />
      <TextField value="main" disabled />
      <TextField value="" size="filter" placeholder="Filter (26 px)" />
    </div>
  ),
};

export const WithIcon: Story = {
  parameters: { docs: { description: { story: "`leading` and `trailing` content inside the border." } } },
  render: () => (
    <div style={col}>
      <TextField value="git@github.com:acme/api-gateway.git" leading={<Icon name="remote" size={14} />} trailing={<Icon name="copy" size={14} />} />
      <TextField value="" placeholder="Author" leading={<Icon name="user" size={14} />} />
    </div>
  ),
};

export const Search: Story = {
  parameters: { docs: { description: { story: "`SearchField` at both sizes; the second shows its shortcut keycap while empty." } } },
  render: () => {
    const [q, setQ] = createSignal("");
    return (
      <div style={col}>
        <SearchField value={q()} onInput={setQ} placeholder="Search branches" />
        <SearchField size="filter" value={q()} onInput={setQ} placeholder="Filter by text or hash" shortcut="Ctrl+F" />
      </div>
    );
  },
};

export const SearchWithValue: Story = {
  parameters: { docs: { description: { story: "With a query: the clear button appears; pressing it empties the field." } } },
  render: () => {
    const [q, setQ] = createSignal("PAY-23");
    return (
      <div style={col}>
        <SearchField value={q()} onInput={setQ} placeholder="Search branches" />
      </div>
    );
  },
};
