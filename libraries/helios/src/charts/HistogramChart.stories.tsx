import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import * as fmt from '../lib/fmt';
import { chartFrame } from '../storybook/chartFrame';
import { goldRun, pnlHistogram } from '../storybook/market';
import { withHosts } from '../storybook/withHosts';
import { binsFrom, decimalsFor, type Mark } from './histogram';
import { HistogramChart } from './HistogramChart';

const RUN = goldRun();
const PNL = RUN.positions.map((p) => p.pnl);
const wins = PNL.filter((v) => v > 0);
const losses = PNL.filter((v) => v < 0);
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1);
const AVG_WIN = mean(wins);
const AVG_LOSS = mean(losses);
const MARKS: Mark[] = [
  { value: AVG_LOSS, label: `Avg loss ${fmt.signed(AVG_LOSS, 0)}`, left: true },
  { value: AVG_WIN, label: `Avg win ${fmt.signed(AVG_WIN, 0)}`, left: false },
];
const PNL_BINS = binsFrom(RUN.histogram);

// Returns of the positions in percent of the entry price: small bins that need decimals.
const RETURNS = RUN.positions.map((p) => ((p.side === 'buy' ? 1 : -1) * (p.exit - p.entry) * 100) / p.entry);
const RETURN_BINS = binsFrom(pnlHistogram(RETURNS, 24));

const meta = {
  title: 'Helios/Charts/HistogramChart',
  component: HistogramChart,
  tags: ['autodocs'],
  decorators: [chartFrame(320), withHosts],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A histogram as inline SVG (no chart library). Equal bins between the 1st and the 99th percentile plus one overflow bin at each end; ' +
          'bars below zero are red, above zero green. Hover a column for its range and count. A hidden table lists the bins for a screen reader.',
      },
    },
  },
  args: {
    bins: PNL_BINS,
    marks: MARKS,
    alt: `Profit and loss of ${RUN.positions.length} closed positions in USD.`,
    decimals: decimalsFor(PNL_BINS.width),
    noun: 'position',
  },
  argTypes: {
    bins: { control: false, description: 'Bins from `binsFrom(histogram)`.' },
    marks: { control: 'object' },
    decimals: { control: { type: 'number', min: 0, max: 4 } },
  },
} satisfies Meta<typeof HistogramChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'The profit and loss of the closed positions (USD), with the average win and the average loss.' } } },
};

export const Returns: Story = {
  parameters: { docs: { description: { story: 'The return of each position in percent: small bins, so the labels get decimals. No marks.' } } },
  args: { bins: RETURN_BINS, marks: [], decimals: decimalsFor(RETURN_BINS.width), alt: 'Return of each closed position in percent.' },
};
