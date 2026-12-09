import type { Decorator, Meta, StoryObj } from 'storybook-solidjs-vite';
import { StatTile } from './StatTile';
import { TONES } from './tone';

const meta = {
  title: 'Helios/Data/StatTile',
  component: StatTile,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A glass tile with one figure: a label, a large value and a sub line. The `tone` colors the left edge and the value (profit, loss, buy, sell, warn, accent, live, muted, neutral); ' +
          'use tiles in a grid for secondary statistics of a run. `loading` replaces the value with a gray bar in a `status` region; long values are truncated.',
      },
    },
  },
  args: { label: 'Net PnL', value: '+12,480.20', sub: 'USD · 1,284 trades', tone: 'profit', loading: false },
  argTypes: { tone: { control: 'select', options: TONES } },
} satisfies Meta<typeof StatTile>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The width of a tile in a four-column grid. */
const tileWidth: Decorator = (Story) => <div class="w-56"><Story /></div>;

export const Playground: Story = { decorators: [tileWidth] };

export const Variants: Story = {
  parameters: { docs: { description: { story: 'A grid of tiles in the profit, loss, accent, neutral, buy, sell and warn tones, and one loading.' } } },
  decorators: [(Story) => <div class="w-[760px] max-w-full"><Story /></div>],
  render: () => (
    <div class="grid grid-cols-4 gap-2">
      <StatTile label="Net PnL" value="+12,480.20" sub="USD" tone="profit" />
      <StatTile label="Max drawdown" value="-7.90%" sub="23 days" tone="loss" />
      <StatTile label="Sharpe" value="1.84" sub="Sortino 2.61" tone="accent" />
      <StatTile label="Trades" value="1,284" sub="54.2% winners" />
      <StatTile label="Long" value="702" sub="+9,102.11 USD" tone="buy" />
      <StatTile label="Short" value="582" sub="+3,378.09 USD" tone="sell" />
      <StatTile label="Fees" value="-1,206.40" sub="USD" tone="warn" />
      <StatTile label="Bars" value="" sub="loading" loading />
    </div>
  ),
};

export const Loading: Story = {
  parameters: { docs: { description: { story: 'A gray bar in place of the value while it loads.' } } },
  decorators: [tileWidth],
  args: { loading: true },
};
