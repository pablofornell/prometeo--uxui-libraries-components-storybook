import { createMemo, createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import * as fmt from '../lib/fmt';
import { SortKey, sortedOrder } from '../lib/vwindow';
import { syntheticTrades, type Trade } from '../storybook/data';
import { toneOfSign } from './tone';
import { Cell, Column, VirtualTable, type SortState } from './VirtualTable';

const ROWS = syntheticTrades(10_000, 11);

const COLUMNS = [
  Column.text('Opened (UTC)', 150),
  Column.text('Instrument', 140),
  Column.text('Side', 64),
  Column.number('Entry', 100),
  Column.number('Return', 84),
  Column.number('PnL (USD)', 110),
];

const keyOf = (t: Trade, col: number): SortKey =>
  [SortKey.num(t.openedAt), SortKey.text(t.instrument), SortKey.text(t.side), SortKey.num(t.entry), SortKey.num(t.ret), SortKey.num(t.pnl)][col];

interface DemoProps {
  total: number;
  loading?: boolean;
  rowH?: number;
}

/** 10 000 trades held in memory and sorted in the browser, with the rendered range printed below. */
function Demo(props: DemoProps) {
  const [sort, setSort] = createSignal<SortState>([5, true]);
  const [selected, setSelected] = createSignal<number | undefined>(0);
  const [range, setRange] = createSignal<[number, number]>([0, 0]);
  const rows = () => ROWS.slice(0, props.total);
  const order = createMemo(() => {
    const s = sort();
    const list = rows();
    return s ? sortedOrder(list.length, (i) => keyOf(list[i], s[0]), s[1]) : undefined;
  });
  const row = (display: number): Cell[] | undefined => {
    const t = rows()[order()?.[display] ?? display];
    if (!t) return undefined;
    return [
      Cell.toned(fmt.datetime(t.openedAt), 'muted'),
      Cell.plain(t.instrument),
      Cell.toned(t.side, t.side === 'BUY' ? 'buy' : 'sell'),
      Cell.plain(fmt.price(t.entry, t.digits)),
      Cell.toned(fmt.signedPct(t.ret, 2), toneOfSign(t.ret)),
      Cell.toned(fmt.signed(t.pnl, 2), toneOfSign(t.pnl)),
    ];
  };
  return (
    <div class="flex flex-col gap-2 h-[460px] w-[760px] max-w-full">
      <div class="flex flex-col flex-1 min-h-0 border border-border rounded-md overflow-hidden">
        <VirtualTable
          columns={COLUMNS}
          total={props.loading ? 0 : rows().length}
          row={row}
          sort={sort()}
          onSort={(s) => {
            setSort(s);
            setSelected(undefined);
          }}
          onRange={setRange}
          rowH={props.rowH}
          selected={selected()}
          onSelect={setSelected}
          onRowClick={setSelected}
          loading={props.loading}
          emptyText="No trades match the filter."
        />
      </div>
      <span class="text-xs text-text-1">
        {`Rendered rows ${range()[0]}-${range()[1]} of ${fmt.count(rows().length)} · selected ${selected() ?? 'none'}`}
      </span>
    </div>
  );
}

const meta = {
  title: 'Helios/Data/VirtualTable',
  component: Demo,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    controls: { include: ['total', 'loading', 'rowH'] },
    docs: {
      description: {
        component:
          'A windowed table for long lists held in memory: only the rows in view plus 8 overscan rows are in the DOM, moved with one transform, under a sticky header. ' +
          'The host owns the data (`total` + a `row(index)` callback that returns `Cell`s), the sort (`sort` + `onSort`, cycling ascending, descending, none) and the selection. ' +
          'It is an ARIA `grid` with `aria-rowcount`, `aria-sort` on headers and `aria-selected` rows; focus it and use Up/Down, PageUp/PageDown and Home/End, and Enter to activate. ' +
          '`loading` shows skeleton rows and an empty list shows `emptyText`.',
      },
    },
  },
  args: { total: 10_000, loading: false, rowH: 24 },
  argTypes: {
    total: { control: { type: 'number', min: 0, max: 10_000 }, description: 'Rows to show.' },
    rowH: { control: 'inline-radio', options: [24, 32], description: 'Row height in px (`--row-h` or `--row-h-lg`).' },
  },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'Sorted by PnL, descending. Click a header to change the sort; scroll and watch the rendered range.' } } },
};

export const Roomy: Story = {
  parameters: { docs: { description: { story: '`rowH` 32, the token `--row-h-lg`, for short lists.' } } },
  args: { rowH: 32, total: 500 },
};

export const Loading: Story = {
  parameters: { docs: { description: { story: '`loading` with no rows: skeleton rows under the header.' } } },
  args: { loading: true },
};

export const Empty: Story = {
  parameters: { docs: { description: { story: 'No rows: the `emptyText`.' } } },
  args: { total: 0 },
};
