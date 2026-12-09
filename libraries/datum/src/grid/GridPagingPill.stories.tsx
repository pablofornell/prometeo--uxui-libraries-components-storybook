import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { showOsd } from "../ui/Osd";
import { GridPagingPill, type GridPagingPillProps, type PageSize } from "./GridToolbar";

const meta = {
  title: "Datum/Grid/GridPagingPill",
  component: GridPagingPill,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The floating paging pill at the bottom of a table grid: the shown range and total (`1-500 of 12 431`, or `of 1 500+` while rows still arrive), and a menu on the count with Count Rows, the page sizes (10 to All) " +
          "and first / previous / next / last page. Everything is a prop or a callback. Exported from `GridToolbar.tsx`; the app puts it in the grid's overlay slot (`DataGrid` children).",
      },
    },
  },
  args: {
    rowCount: 500,
    pageSize: 500,
    defaultPageSize: 500,
    totalRows: null,
    loading: false,
    onPageSizeChange: fn(),
    onCountRows: fn(),
    onFirstPage: fn(),
    onPreviousPage: fn(),
    onNextPage: fn(),
    onLastPage: fn(),
  },
  argTypes: { pageSize: { control: "select", options: [10, 100, 500, 1000, "all"] } },
  render: (args) => {
    const [size, setSize] = createSignal<PageSize>(args.pageSize);
    const [total, setTotal] = createSignal<number | null | undefined>(args.totalRows);
    return (
      <div class="dgg" style={{ position: "relative", height: "140px", width: "560px", border: "1px solid var(--dg-border)" }}>
        <div class="dgg-overlay">
          <GridPagingPill
            {...(args as GridPagingPillProps)}
            pageSize={size()}
            onPageSizeChange={(v) => (setSize(v), args.onPageSizeChange?.(v))}
            totalRows={total()}
            onCountRows={() => (setTotal(12431), args.onCountRows?.())}
            onFirstPage={() => (showOsd("First Page"), args.onFirstPage?.())}
            onPreviousPage={() => (showOsd("Previous Page"), args.onPreviousPage?.())}
            onNextPage={() => (showOsd("Next Page"), args.onNextPage?.())}
            onLastPage={() => (showOsd("Last Page"), args.onLastPage?.())}
          />
        </div>
      </div>
    );
  },
} satisfies Meta<typeof GridPagingPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "The first page of 500 rows; click the count for Count Rows, page sizes and paging." } } },
};

export const Counted: Story = {
  args: { totalRows: 12431 },
  parameters: { docs: { description: { story: "After Count Rows: `of 12 431`." } } },
};

export const Loading: Story = {
  args: { rowCount: 1500, ofTotal: 1500, ofMore: true, loading: true },
  parameters: { docs: { description: { story: "The statement still runs: `of 1 500+`." } } },
};

export const AllRows: Story = {
  args: { rowCount: 3721, pageSize: "all" },
  parameters: { docs: { description: { story: "Page size All: every row on one page." } } },
};
