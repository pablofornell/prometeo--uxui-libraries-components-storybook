import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { TONES } from './tone';
import { MetricLine } from './MetricStrip';

const meta = {
  title: 'Helios/Data/MetricLine',
  component: MetricLine,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'The stand-in for a `MetricStrip` when a run has no metrics yet or never will (running, queued, failed): a label, one large line of text in a tone, ' +
          'and an optional sub line. It keeps the height of the strip so the page does not jump when the metrics arrive; text that does not fit is truncated.',
      },
    },
  },
  args: { label: 'Status', text: 'Running: 62% of 2024-01-01 to 2024-12-31', sub: 'Started 2m ago', tone: 'live' },
  argTypes: { tone: { control: 'select', options: TONES } },
  decorators: [(Story) => <div class="w-[520px] max-w-full"><Story /></div>],
} satisfies Meta<typeof MetricLine>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Failed: Story = {
  parameters: { docs: { description: { story: 'A failed run: `loss` tone, the error kind on the line and the cause below.' } } },
  args: { text: 'Failed: EngineError', sub: 'Bar type not in catalog: XAUUSD.SIM-1-MINUTE-LAST-EXTERNAL', tone: 'loss' },
};

export const Queued: Story = {
  parameters: { docs: { description: { story: 'A queued run: `muted` tone and no sub line.' } } },
  args: { text: 'Queued', sub: '', tone: 'muted' },
};
