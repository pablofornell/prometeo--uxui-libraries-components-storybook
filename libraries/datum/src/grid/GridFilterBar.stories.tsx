import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { showOsd } from "../ui/Osd";
import { GridFilterBar } from "./GridToolbar";

const meta = {
  title: "Datum/Grid/GridFilterBar",
  component: GridFilterBar,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The `WHERE` | `ORDER BY` row of the table data editor, under the result toolbar. Both fields are controlled (`where`, `orderBy` with their change callbacks); " +
          "Enter in either applies (`onApply`), Esc clears a field. The host turns the two strings into the query. Exported from `GridToolbar.tsx`.",
      },
    },
  },
  args: { where: "status = 'shipped' and total > 100", orderBy: "placed_at desc", onWhereChange: fn(), onOrderByChange: fn(), onApply: fn() },
  argTypes: { where: { control: "text" }, orderBy: { control: "text" } },
  render: (args) => {
    const [where, setWhere] = createSignal(args.where);
    const [orderBy, setOrderBy] = createSignal(args.orderBy);
    return (
      <div style={{ "max-width": "900px", border: "1px solid var(--dg-border)", background: "var(--dg-editor-bg)" }}>
        <GridFilterBar
          where={where()}
          orderBy={orderBy()}
          onWhereChange={(v) => (setWhere(v), args.onWhereChange(v))}
          onOrderByChange={(v) => (setOrderBy(v), args.onOrderByChange(v))}
          onApply={() => (showOsd(`WHERE ${where() || "-"} ORDER BY ${orderBy() || "-"}`), args.onApply())}
        />
      </div>
    );
  },
} satisfies Meta<typeof GridFilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Edit a field and press Enter to apply." } } },
};

export const Empty: Story = {
  args: { where: "", orderBy: "" },
  parameters: { docs: { description: { story: "No filter: the fields show their placeholders." } } },
};
