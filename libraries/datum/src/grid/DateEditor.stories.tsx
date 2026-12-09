import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { DateEditor } from "./DateEditor";

const meta = {
  title: "Datum/Grid/DateEditor",
  component: DateEditor,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "The picker under the in-cell editor of a date, timestamp or time column: day and month selects with a year spinner, and `HH : mm : ss` spinners. " +
          "The cell text stays the source of truth: the picker parses it, keeps what it does not show (fractional seconds, the zone) and every change rewrites it through `onChange(text)`. " +
          "Typing in the cell updates the picker.",
      },
    },
  },
  args: { kind: "datetime", text: "2026-11-06 12:55:08.316831 +00:00", onChange: fn() },
  argTypes: { kind: { control: "inline-radio", options: ["date", "datetime", "time"] }, text: { control: "text" } },
  render: (args) => {
    const [text, setText] = createSignal(args.text);
    return (
      <div class="dgg" style={{ width: "340px", height: "200px", overflow: "visible" }}>
        <div style={{ position: "relative", "margin-left": "auto", width: "321px", height: "27px", "box-sizing": "border-box", padding: "0 6px", border: "1px solid var(--dg-focus-border, #3574f0)", background: "var(--dg-editor-bg)" }}>
          <input value={text()} onInput={(e) => setText(e.currentTarget.value)} style={{ width: "100%", height: "100%", border: 0, outline: 0, background: "transparent", color: "inherit", font: "inherit" }} />
          <DateEditor kind={args.kind} text={text()} onChange={(t) => (setText(t), args.onChange(t))} />
        </div>
      </div>
    );
  },
} satisfies Meta<typeof DateEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "A timestamptz cell: the picker keeps `.316831 +00:00`." } } },
};

export const DateOnly: Story = {
  args: { kind: "date", text: "2026-02-28" },
  parameters: { docs: { description: { story: "A date column: day, month and year only." } } },
};

export const TimeOnly: Story = {
  args: { kind: "time", text: "09:05:30" },
  parameters: { docs: { description: { story: "A time column: the spinners only." } } },
};
