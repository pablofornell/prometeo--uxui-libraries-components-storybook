import { For } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { RUN_STATUSES } from '../domain';
import { Badge, BADGE_TONES, ColorDot, StatusBadge } from './Badge';

const meta = {
  title: 'Helios/Primitives/Badge',
  component: Badge,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A small solid label for a short status or tag (strategy name, run state, side). `tone` picks one of seven theme colors; ' +
          '`StatusBadge` maps a run status to its tone (`statusTone`) and `ColorDot` is a round tag in a rainbow token that matches a chart line. ' +
          'Badges are static text: they take no focus, and `ColorDot` is `aria-hidden`, so keep the name next to it.',
      },
    },
  },
  args: { tone: 'accent', children: 'EMACross' },
  argTypes: {
    tone: { control: 'inline-radio', options: BADGE_TONES },
    children: { control: 'text', description: 'Label text.' },
    class: { table: { disable: true } },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { docs: { description: { story: 'Every `BadgeTone`: neutral, accent, live, up, danger, warn and info.' } } },
  render: () => (
    <div class="flex items-center gap-2">
      <For each={BADGE_TONES}>{(tone) => <Badge tone={tone}>{tone.toUpperCase()}</Badge>}</For>
    </div>
  ),
};

export const RunStatuses: Story = {
  parameters: { docs: { description: { story: '`StatusBadge` for each run status, colored by `statusTone`.' } } },
  render: () => (
    <div class="flex items-center gap-2">
      <For each={RUN_STATUSES}>{(status) => <StatusBadge status={status} />}</For>
    </div>
  ),
};

export const ColorDots: Story = {
  parameters: {
    docs: { description: { story: '`ColorDot` takes a rainbow token (`--rainbow-2` ... `--rainbow-11`), so a tag matches its line in the compare chart.' } },
  },
  render: () => (
    <div class="flex flex-col gap-1.5 text-sm">
      <For each={['EURUSD.SIM', 'XAUUSD.SIM', 'GBPUSD.SIM', 'BTCUSDT.BINANCE', 'ETHUSDT.BINANCE', 'USDJPY.SIM']}>
        {(name, i) => (
          <span class="inline-flex items-center gap-2">
            <ColorDot var={`--rainbow-${i() + 2}`} />
            {name}
          </span>
        )}
      </For>
    </div>
  ),
};
