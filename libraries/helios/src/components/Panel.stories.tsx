import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { withHosts } from '../storybook/withHosts';
import { StatusBadge } from './Badge';
import { IconButton } from './Button';
import { Panel } from './Panel';

const meta = {
  title: 'Helios/Layout/Panel',
  component: Panel,
  tags: ['autodocs'],
  decorators: [withHosts, (Story) => <div class="w-[420px] h-[240px] flex"><Story /></div>],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'The basic bordered container of every view: an optional title bar (36 px, `h3` title that truncates) with an `actions` slot on the right, and a body that scrolls on overflow. ' +
          '`padded` (default on) applies `--panel-pad`; turn it off for tables and charts that run to the edges. `class` and `bodyClass` size the frame and the body.',
      },
    },
  },
  args: { title: 'Run summary', padded: true },
  argTypes: {
    actions: { table: { disable: true } },
    children: { table: { disable: true } },
    class: { table: { disable: true } },
    bodyClass: { table: { disable: true } },
  },
  render: (args) => (
    <Panel
      {...args}
      class="flex-1"
      actions={
        <>
          <StatusBadge status="completed" />
          <IconButton icon="refresh" title="Reload" />
        </>
      }
    >
      <dl class="grid grid-cols-2 gap-y-1.5 text-sm">
        <dt class="text-text-1">Strategy</dt>
        <dd>EMACross</dd>
        <dt class="text-text-1">Instrument</dt>
        <dd>XAUUSD.SIM</dd>
        <dt class="text-text-1">Period</dt>
        <dd>2025-01-02 to 2025-06-30</dd>
        <dt class="text-text-1">Total return</dt>
        <dd class="text-profit-text">+18.42%</dd>
      </dl>
    </Panel>
  ),
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const NoTitle: Story = {
  parameters: { docs: { description: { story: 'An empty `title` drops the title bar and its actions.' } } },
  args: { title: '' },
};

export const Unpadded: Story = {
  parameters: { docs: { description: { story: '`padded={false}`: the body content runs to the border, as tables and charts need.' } } },
  args: { padded: false },
};
