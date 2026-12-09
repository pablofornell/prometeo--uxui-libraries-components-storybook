import { createMemo, For } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { chartFrame } from '../storybook/chartFrame';
import { runCurves } from '../storybook/market';
import { seriesVar } from './compare';
import { CompareChart } from './CompareChart';

interface DemoProps {
  /** Number of runs (3 to 8). */
  count: number;
  /** Show the return in percent since the first point. */
  normalize: boolean;
}

/** The chart of the page Compare, with the legend of the page: a dot in the color of each line. */
function Demo(props: DemoProps) {
  const curves = createMemo(() => runCurves(Math.min(Math.max(props.count, 1), 8)));
  return (
    <div class="flex flex-col gap-2 h-full">
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-1" aria-label="Runs">
        <For each={curves()}>
          {(curve, i) => (
            <span class="inline-flex items-center gap-1.5">
              <i class="block h-2 w-2 rounded-full" style={{ background: `var(${seriesVar(i())})` }} />
              {curve.label}
            </span>
          )}
        </For>
      </div>
      <div class="flex-1 min-h-0">
        <CompareChart curves={curves()} normalize={props.normalize} />
      </div>
    </div>
  );
}

const meta = {
  title: 'Helios/Charts/CompareChart',
  component: Demo,
  tags: ['autodocs'],
  decorators: [chartFrame(420)],
  parameters: {
    layout: 'padded',
    controls: { include: ['count', 'normalize'] },
    docs: {
      description: {
        component:
          'Overlays the equity curves of several runs. Each line takes a rainbow token in order (`seriesVar(index)`), the same color as its tag in the lists. ' +
          '`normalize` shows the return in percent since the first point, so that runs with other balances compare. Drag to pan, wheel to zoom; the crosshair shows each value. ' +
          'Data: seeded daily curves, 2022 to 2024.',
      },
    },
  },
  args: { count: 5, normalize: true },
  argTypes: {
    count: { control: { type: 'range', min: 1, max: 8, step: 1 } },
    normalize: { control: 'boolean' },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'Five runs, normalized: the return in percent since each start.' } } },
};

export const Raw: Story = {
  parameters: { docs: { description: { story: 'The raw equity of three runs with balances of 50 000, 100 000 and 250 000.' } } },
  args: { count: 3, normalize: false },
};

export const EightRuns: Story = {
  parameters: { docs: { description: { story: 'All eight palette colors.' } } },
  args: { count: 8 },
};
