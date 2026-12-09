import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { LoadingGroup, Skeleton, SkeletonRows, SkeletonTable, SkeletonText } from './Skeleton';

const meta = {
  title: 'Helios/Primitives/Skeleton',
  component: Skeleton,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Gray placeholder bars with a shimmer while data loads. `Skeleton` is one bar sized by `class` and hidden from assistive tech; ' +
          '`LoadingGroup` wraps bars in a `status` region with `aria-busy` and a label, and `SkeletonRows`, `SkeletonText` and `SkeletonTable` are ready-made shapes. ' +
          'The shimmer stops under `prefers-reduced-motion`.',
      },
    },
  },
  args: { class: 'h-3 w-40' },
  argTypes: { class: { control: 'text', description: 'Size classes of the bar, e.g. `h-3 w-40`.' } },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Group: Story = {
  parameters: { docs: { description: { story: '`LoadingGroup`: several bars announced once as "Loading the run summary".' } } },
  render: () => (
    <LoadingGroup label="Loading the run summary" class="flex flex-col gap-2 w-72">
      <Skeleton class="h-5 w-32" />
      <Skeleton class="h-3 w-full" />
      <Skeleton class="h-3 w-2/3" />
    </LoadingGroup>
  ),
};

export const Rows: Story = {
  parameters: { docs: { description: { story: '`SkeletonRows`: list rows at the height of `--row-h`.' } } },
  render: () => (
    <div class="w-96 bg-bg-1 border border-border rounded-md">
      <SkeletonRows label="Loading runs" rows={5} />
    </div>
  ),
};

export const Text: Story = {
  parameters: { docs: { description: { story: '`SkeletonText`: lines of a paragraph; the last one is shorter.' } } },
  render: () => (
    <div class="w-96">
      <SkeletonText label="Loading the description" lines={4} />
    </div>
  ),
};

export const Table: Story = {
  parameters: { docs: { description: { story: '`SkeletonTable`: a header and rows of cells.' } } },
  render: () => (
    <div class="w-[640px] max-w-full bg-bg-1 border border-border rounded-md">
      <SkeletonTable label="Loading trades" rows={6} columns={6} />
    </div>
  ),
};
