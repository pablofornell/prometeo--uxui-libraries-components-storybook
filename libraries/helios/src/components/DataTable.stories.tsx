import { createSignal, Show } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import * as fmt from '../lib/fmt';
import { SortKey } from '../lib/vwindow';
import { syntheticTrades, type Trade } from '../storybook/data';
import { withHosts } from '../storybook/withHosts';
import { columnDef, DataTable, memoryFetcher, type PageFetcher } from './DataTable';
import { toneOfSign } from './tone';
import { Cell, Column } from './VirtualTable';

const TRADES = syntheticTrades(50_000);

const COLUMNS = [
  columnDef<Trade>(Column.number('#', 64), (t) => Cell.plain(fmt.count(t.id)), (t) => SortKey.num(t.id)),
  columnDef<Trade>(Column.text('Opened (UTC)', 150), (t) => Cell.toned(fmt.datetime(t.openedAt), 'muted'), (t) => SortKey.num(t.openedAt)),
  columnDef<Trade>(Column.text('Instrument', 140), (t) => Cell.plain(t.instrument), (t) => SortKey.text(t.instrument)),
  columnDef<Trade>(Column.text('Side', 64), (t) => Cell.toned(t.side, t.side === 'BUY' ? 'buy' : 'sell'), (t) => SortKey.text(t.side)),
  columnDef<Trade>(Column.number('Qty', 90), (t) => Cell.plain(fmt.num(t.qty, t.qty < 100 ? 2 : 0)), (t) => SortKey.num(t.qty)),
  columnDef<Trade>(Column.number('Entry', 100), (t) => Cell.plain(fmt.price(t.entry, t.digits)), (t) => SortKey.num(t.entry)),
  columnDef<Trade>(Column.number('Exit', 100), (t) => Cell.plain(fmt.price(t.exit, t.digits)), (t) => SortKey.num(t.exit)),
  columnDef<Trade>(Column.number('Return', 84), (t) => Cell.toned(fmt.signedPct(t.ret, 2), toneOfSign(t.ret)), (t) => SortKey.num(t.ret)),
  columnDef<Trade>(Column.number('PnL (USD)', 110), (t) => Cell.toned(fmt.signed(t.pnl, 2), toneOfSign(t.pnl)), (t) => SortKey.num(t.pnl)),
  columnDef<Trade>(Column.number('Held', 80), (t) => Cell.toned(fmt.duration(t.durationSecs), 'muted'), (t) => SortKey.num(t.durationSecs)),
];

interface DemoProps {
  rows: number;
  /** Simulated latency of one page, in ms. */
  latency: number;
  /** Every page after the first fails. */
  fail?: boolean;
  onActivate?: (trade: Trade) => void;
}

/** Trades of a run behind an in-memory page fetcher, with the activated row printed below. */
function Demo(props: DemoProps) {
  const [picked, setPicked] = createSignal<Trade>();
  const base = memoryFetcher(TRADES.slice(0, props.rows), props.latency);
  const fetch: PageFetcher<Trade> = props.fail
    ? (offset, limit) =>
        offset === 0 ? base(offset, limit) : Promise.reject({ code: 'io_error', message: `cannot read rows ${offset}..${offset + limit} of trades.parquet` })
    : base;
  return (
    <div class="flex flex-col gap-2 h-[520px] w-[1080px] max-w-full">
      <div class="flex flex-col flex-1 min-h-0 border border-border rounded-md overflow-hidden">
        <DataTable columns={COLUMNS} fetch={fetch} onActivate={(t) => {
            setPicked(t);
            props.onActivate?.(t);
          }} emptyText="No trades in this run." />
      </div>
      <span class="text-xs text-text-1">
        <Show when={picked()} fallback="Click a row (or select with the arrows and press Enter).">
          {(t) => `Trade #${t().id}: ${t().side} ${t().instrument} ${fmt.signed(t().pnl, 2)} USD`}
        </Show>
      </span>
    </div>
  );
}

const meta = {
  title: 'Helios/Data/DataTable',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'padded',
    controls: { include: ['rows', 'latency', 'fail', 'onActivate'] },
    docs: {
      description: {
        component:
          'A `VirtualTable` fed by a paged fetcher, for result sets too large to hold at once (trades, orders, fills). `fetch(offset, limit)` returns a `RowsPage`; ' +
          'only the pages in view load, 1 000 rows each, and `memoryFetcher(rows, delayMs)` adapts an array. Columns are `columnDef(column, cell, sortKey)`. ' +
          'A header click first loads every page (a progress badge counts them), then sorts in the browser; the selection follows its row, and Enter or a click activates it (`onActivate`). ' +
          'A failed page shows an error badge instead of breaking the table.',
      },
    },
  },
  args: { rows: 50_000, latency: 120, fail: false, onActivate: fn() },
  argTypes: {
    rows: { control: { type: 'number', min: 0, max: 50_000 }, description: 'Rows in the fake store.' },
    latency: { control: { type: 'range', min: 0, max: 1500 } },
    onActivate: { table: { category: 'Events' } },
  },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: '50 000 synthetic trades, 120 ms per page. Scroll fast, then sort by PnL.' } } },
};

export const Loading: Story = {
  parameters: { docs: { description: { story: 'Gray rows while the first page loads (the fake latency never ends).' } } },
  args: { latency: 600_000 },
};

export const Empty: Story = {
  parameters: { docs: { description: { story: 'No rows: the `emptyText` of the table.' } } },
  args: { rows: 0, latency: 0 },
};

export const Error: Story = {
  parameters: { docs: { description: { story: 'Every page after the first fails: sort (it loads every page) to see the error badge.' } } },
  args: { fail: true, latency: 50 },
};
