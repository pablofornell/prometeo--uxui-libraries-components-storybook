import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { withHosts } from '../storybook/withHosts';
import { label, MINUTE_NS, type Timeframe } from './resample';
import { Menu } from './timeframe';
import { TimeframeBar } from './TimeframeBar';

interface DemoProps {
  /** Length of one bar of the run, in minutes (0: bars without a time length). */
  barMinutes: number;
  /** Length of one stored row, in minutes (above the bar length: the sidecar merged the bars). */
  rowMinutes: number;
  /** The sidecar merged the rows on a UTC grid. */
  onGrid: boolean;
  /** The catalog read failed with this reason ('' for none). */
  windowError: string;
}

/** The bar with its menu and the selection, like the header of the price chart. */
function Demo(props: DemoProps) {
  const menu = () => {
    const bar = props.barMinutes > 0 ? props.barMinutes * MINUTE_NS : undefined;
    const row = props.barMinutes > 0 ? Math.max(props.rowMinutes, props.barMinutes) * MINUTE_NS : undefined;
    const base = new Menu(bar, bar && row ? Math.round(row / bar) : 1, row, props.onGrid);
    return props.windowError ? base.withWindowError(props.windowError) : base;
  };
  const [selected, setSelected] = createSignal<Timeframe | undefined>(menu().defaultTimeframe());
  return (
    <div class="flex flex-col items-start gap-3 text-xs text-text-1">
      <TimeframeBar menu={menu()} selected={selected()} onSelect={setSelected} />
      <span>
        Selected: <b class="text-text-0">{selected() === undefined ? 'none' : label(selected()!)}</b>
        {selected() !== undefined && menu().plan(selected()!) === 'window' ? ' (read from the catalog)' : ''}
      </span>
      <span>{menu().mergeNote(20_000)?.[0] ?? 'Stored bars are the bars of the run.'}</span>
    </div>
  );
}

const meta = {
  title: 'Helios/Charts/TimeframeBar',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'centered',
    controls: { include: ['barMinutes', 'rowMinutes', 'onGrid', 'windowError'] },
    docs: {
      description: {
        component:
          'The timeframe control of the price chart. The `Menu` decides which timeframes the data can supply: the stored rows (resampled in the browser) or a window of the catalog. ' +
          'A button that is off stays visible and explains itself in its tooltip; the green dot marks the timeframe of the backtest.',
      },
    },
  },
  args: { barMinutes: 15, rowMinutes: 15, onGrid: false, windowError: '' },
  argTypes: {
    barMinutes: { control: { type: 'select' }, options: [0, 1, 5, 15, 30, 60] },
    rowMinutes: { control: { type: 'select' }, options: [0, 1, 5, 15, 30, 60, 240] },
    windowError: { control: 'text' },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'A run on 15-minute bars that stores every bar: lower timeframes are off.' } } },
};

export const MergedRun: Story = {
  parameters: { docs: { description: { story: 'One-minute bars stored as 30-minute rows on the UTC grid: 1m to 15m read windows from the catalog.' } } },
  args: { barMinutes: 1, rowMinutes: 30, onGrid: true },
};

export const CatalogFailed: Story = {
  parameters: { docs: { description: { story: 'The catalog read failed: the window timeframes are off until Retry.' } } },
  args: { barMinutes: 1, rowMinutes: 30, onGrid: true, windowError: 'No catalog at /data/catalog.' },
};

export const NoTimeLength: Story = {
  parameters: { docs: { description: { story: 'Tick bars have no time length: every timeframe is off.' } } },
  args: { barMinutes: 0, rowMinutes: 0 },
};
