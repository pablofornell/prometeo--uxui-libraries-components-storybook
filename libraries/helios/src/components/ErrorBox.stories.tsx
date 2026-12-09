import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { ErrorBox } from './Panel';

const meta = {
  title: 'Helios/Layout/ErrorBox',
  component: ErrorBox,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'An inline box for a failed call inside a form or panel: an alert icon, the error `code` in bold and the `message`. ' +
          'It is an `alert`, so a screen reader reads it when it appears; long messages wrap and break inside long words. ' +
          'Use `ErrorState` when a whole view failed to load.',
      },
    },
  },
  args: { code: 'strategy_config_invalid', message: 'fast_ema_period must be smaller than slow_ema_period (got 30 and 20).' },
  decorators: [(Story) => <div class="w-[480px] max-w-full"><Story /></div>],
} satisfies Meta<typeof ErrorBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const LongContent: Story = {
  parameters: { docs: { description: { story: 'A Python traceback as the message: it wraps inside the box.' } } },
  args: {
    code: 'engine_error',
    message:
      'Traceback (most recent call last): File "strategies/rsi_revert.py", line 118, in on_bar: self.rsi.value / self.atr.value -> ZeroDivisionError: float division by zero',
  },
};
