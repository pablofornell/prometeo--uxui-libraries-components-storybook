import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { withHosts } from '../storybook/withHosts';
import { MetricStrip, type Figure } from './MetricStrip';

const FIGURES: Figure[] = [
  { label: 'Total return', value: '+18.42%', tone: 'profit', sub: '+18,420.55 USD on 100,000.00', tip: 'Ending balance over starting balance, minus one.' },
  { label: 'Sharpe', value: '1.84', sub: 'Sortino 2.61', tip: 'Annualized with 252 days.' },
  { label: 'Max drawdown', value: '-7.9%', sub: '2025-03-11 to 2025-04-02', tip: 'Largest fall from a peak of the equity.' },
  { label: 'Win rate', value: '54.2%', sub: '1,284 positions', tip: 'Share of winning positions.' },
  { label: 'Profit factor', value: '1.47', sub: 'Expectancy 14.35 USD', tip: 'Gross profit over gross loss.' },
  { label: 'Exposure', value: '-', sub: 'Not computed', tip: 'Time in the market.' },
];

const meta = {
  title: 'Helios/Data/MetricStrip',
  component: MetricStrip,
  tags: ['autodocs'],
  decorators: [withHosts, (Story) => <div class="w-[1100px] max-w-full"><Story /></div>],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The headline numbers of a run in one row, as a description list named by `label`: a large lead figure (the only one with a color, from its `tone`) and five smaller ones, ' +
          'each with a label, a value, a sub line and a `tip` shown on hover. A figure with no `value`/`sub` yet shows gray bars of the real size, so the strip keeps its height while the summary loads. ' +
          'Below 900 px it wraps into three columns. Use `MetricLine` for a run without metrics.',
      },
    },
  },
  args: { figures: FIGURES, label: 'Run metrics' },
  argTypes: { figures: { control: 'object', description: 'The figures; the first is the lead.' } },
} satisfies Meta<typeof MetricStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'A profitable run. A dash marks a missing value.' } } },
};

export const Loss: Story = {
  parameters: { docs: { description: { story: 'The lead figure in the `loss` tone.' } } },
  args: { figures: [{ ...FIGURES[0], value: '-6.15%', tone: 'loss', sub: '-6,150.20 USD on 100,000.00' }, ...FIGURES.slice(1)] },
};

export const Loading: Story = {
  parameters: { docs: { description: { story: '`value` and `sub` undefined: gray bars of the real size while the summary loads.' } } },
  args: { figures: FIGURES.map((f) => ({ label: f.label, tip: f.tip })) },
};
