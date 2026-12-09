import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { GridBox } from "../storybook/GridBox";
import { TABLES, createRowStore } from "../storybook/shopData";
import { withHosts } from "../storybook/withHosts";
import { TextView } from "./TextView";

const meta = {
  title: "Datum/Grid/TextView",
  component: TextView,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The text result mode (View as > Text in the grid): the rows as a fixed-width, pipe-separated table with a sticky header, column widths fitted to the first 500 rows and numbers right-aligned. " +
          "It is virtualized by line, so large results scroll smoothly. NULLs follow the `gridNullText` setting.",
      },
    },
  },
  args: { columns: TABLES.orders.columns, rowCount: 0, getRow: () => undefined },
  argTypes: { columns: { control: false }, getRow: { control: false }, rowCount: { control: false }, version: { control: false } },
  render: () => {
    const store = createRowStore(TABLES.orders, 5000);
    return (
      <GridBox height="420px" width="min(1000px, 100%)">
        <TextView columns={store.columns} rowCount={store.rowCount()} getRow={store.getRow} />
      </GridBox>
    );
  },
} satisfies Meta<typeof TextView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "5 000 orders as text." } } },
};

export const LongContent: Story = {
  parameters: { docs: { description: { story: "Customers: wide text, JSON and NULL columns; scroll sideways." } } },
  render: () => {
    const store = createRowStore(TABLES.customers, 80);
    return (
      <GridBox height="420px" width="min(1000px, 100%)">
        <TextView columns={store.columns} rowCount={store.rowCount()} getRow={store.getRow} />
      </GridBox>
    );
  },
};
