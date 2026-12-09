import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { ProgressBar } from './ProgressBar';

const meta = {
  title: 'Helios/Primitives/ProgressBar',
  component: ProgressBar,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A thin determinate bar for the progress of a run. `fraction` (0 to 1, clamped) sets the fill; the element is a `progressbar` with ' +
          '`aria-valuenow` in percent and `label` as its accessible name. `fill` swaps the fill class, for example `bg-warn` for a run that is cancelling.',
      },
    },
  },
  args: { fraction: 0.42, label: 'Backtest progress' },
  argTypes: {
    fraction: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
    fill: { control: 'text', description: 'Class of the fill, e.g. `bg-warn`.' },
    class: { table: { disable: true } },
  },
  decorators: [(Story) => <div class="w-80"><Story /></div>],
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  parameters: { docs: { description: { story: 'A run queued, running, finalizing and complete, and a cancelling run with a `bg-warn` fill.' } } },
  render: () => (
    <div class="flex flex-col gap-3 text-xs text-text-1">
      <span>Queued</span>
      <ProgressBar fraction={0} label="Queued" />
      <span>Running EMA cross on EURUSD 1m: 37%</span>
      <ProgressBar fraction={0.37} label="Running" />
      <span>Finalizing: 96%</span>
      <ProgressBar fraction={0.96} label="Finalizing" />
      <span>Completed</span>
      <ProgressBar fraction={1} label="Completed" />
      <span>Cancelling (custom fill)</span>
      <ProgressBar fraction={0.61} label="Cancelling" fill="bg-warn" />
    </div>
  ),
};
