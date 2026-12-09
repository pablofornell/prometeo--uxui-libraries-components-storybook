import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { ICON_KINDS } from './Icons';
import { Button } from './Button';
import { EmptyState } from './Panel';

const meta = {
  title: 'Helios/Layout/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'The centered message of a view or panel with nothing to show yet: an optional icon in a round badge, a title, a hint, and `children` for one or two actions. ' +
          'Say what is missing and how to get it; use `ErrorState` for a failed load instead.',
      },
    },
  },
  args: { title: 'No runs yet', hint: 'Configure a strategy and press Run. Finished runs show up here with their metrics.', icon: 'activity' },
  argTypes: {
    icon: { control: 'select', options: [undefined, ...ICON_KINDS] },
    children: { table: { disable: true } },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithAction: Story = {
  parameters: { docs: { description: { story: '`children` hold the actions that fill the view.' } } },
  render: (args) => (
    <EmptyState {...args} title="No data catalog" hint="Point the app to a Nautilus Parquet catalog, or import a CSV file." icon="database">
      <Button variant="primary" icon="upload">Import CSV</Button>
      <Button variant="outline" icon="folder">Choose folder</Button>
    </EmptyState>
  ),
};

export const NoIcon: Story = {
  parameters: { docs: { description: { story: 'Title only: the compact form for a filtered list with no match.' } } },
  args: { icon: undefined, title: 'No trades match the filter.', hint: '' },
};
