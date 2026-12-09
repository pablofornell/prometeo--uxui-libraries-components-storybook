import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { chartFrame } from '../storybook/chartFrame';
import { rollingSharpe } from '../storybook/market';
import { LineChart } from './LineChart';

const SHARPE = rollingSharpe();

const meta = {
  title: 'Helios/Charts/LineChart',
  component: LineChart,
  tags: ['autodocs'],
  decorators: [chartFrame(260)],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A line over time as inline SVG for a series with few points (the rolling Sharpe ratio of the tab Returns). No library, no zoom: a wheel turn scrolls the page. ' +
          'The value range always holds zero (dashed line); the x axis has one label per new year. The figure is an image (`role="img"`) named by `alt`.',
      },
    },
  },
  args: { points: SHARPE, alt: 'Rolling six-month Sharpe ratio from 2016 to 2025.' },
  argTypes: { points: { control: false, description: 'Time and value pairs, oldest first.' }, alt: { description: 'Accessible description of the chart.' } },
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'Ten years of a rolling six-month Sharpe ratio, one point a month.' } } },
};

export const TwoYears: Story = {
  parameters: { docs: { description: { story: 'Two years: a label for each new year inside the range.' } } },
  args: { points: SHARPE.slice(-24), alt: 'Rolling Sharpe ratio, last two years.' },
};
