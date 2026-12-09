import { createSignal, For } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { withHosts } from '../storybook/withHosts';
import { StatusBadge } from './Badge';
import { contextMenu, MenuItem } from './ContextMenu';
import type { RunStatus } from '../domain';

const RUNS: { name: string; status: RunStatus }[] = [
  { name: 'EMA cross XAUUSD 1m', status: 'completed' },
  { name: 'RSI mean revert EURUSD 5m', status: 'running' },
  { name: 'Bollinger breakout BTCUSDT 15m', status: 'failed' },
  { name: 'Donchian GBPUSD 1h', status: 'queued' },
];

/** A run list; each row opens its own menu. The last action is logged below. */
function Demo() {
  const [log, setLog] = createSignal('Right-click a run (or press the context-menu key).');
  const menuFor = (run: (typeof RUNS)[number]) => [
    MenuItem.new('Open results', () => setLog(`Open results of ${run.name}`)).icon('bar-chart'),
    MenuItem.new('Copy run id', () => setLog(`Copied id of ${run.name}`)).icon('copy'),
    MenuItem.new('Run again', () => setLog(`Queued ${run.name} again`)).icon('play'),
    MenuItem.separator(),
    run.status === 'running'
      ? MenuItem.new('Delete', () => {}).icon('trash').danger().disabledBecause('Stop the run before you delete it.')
      : MenuItem.new('Delete', () => setLog(`Deleted ${run.name}`)).icon('trash').danger(),
  ];
  return (
    <div class="flex flex-col gap-3 w-[480px]">
      <ul class="flex flex-col border border-border rounded-md bg-bg-1">
        <For each={RUNS}>
          {(run) => (
            <li
              tabIndex={0}
              class="vt-row flex items-center justify-between gap-2 px-3 h-(--row-h-lg) border-b border-border/40 last:border-b-0 cursor-default"
              onContextMenu={(ev) => contextMenu.open(ev, menuFor(run))}
            >
              <span class="truncate">{run.name}</span>
              <StatusBadge status={run.status} />
            </li>
          )}
        </For>
      </ul>
      <span class="text-xs text-text-1">{log()}</span>
    </div>
  );
}

const meta = {
  title: 'Helios/Overlays/ContextMenu',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A right-click menu for a row or an item. Call `contextMenu.open(event, items)` from an `onContextMenu` handler; one `ContextMenuHost` per page draws it ' +
          '(the stories mount it in a decorator). Items are built with `MenuItem.new(label, action)` plus `.icon()`, `.danger()` and `.disabledBecause(reason)`, and `MenuItem.separator()`. ' +
          'Up/Down skip separators and disabled items, Enter chooses; Esc, a click outside, the wheel, a resize or a window blur close it. The menu flips at the window edges.',
      },
    },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'Right-click a run, or Tab to it and press the context-menu key. "Delete" is disabled, with a reason, while a run is running.' } } },
};

export const Open: Story = {
  parameters: {
    layout: 'fullscreen',
    docs: { story: { inline: false, iframeHeight: 240 }, description: { story: 'The menu opened from code at a fixed point, with icons, a separator and a danger item.' } },
  },
  render: () => {
    const [log, setLog] = createSignal('');
    setTimeout(() => {
      const ev = new MouseEvent('contextmenu', { clientX: 40, clientY: 60, bubbles: true, cancelable: true });
      contextMenu.open(ev, [
        MenuItem.new('Open results', () => setLog('open')).icon('bar-chart'),
        MenuItem.new('Compare with...', () => setLog('compare')).icon('columns'),
        MenuItem.new('Export trades (CSV)', () => setLog('export')).icon('file'),
        MenuItem.separator(),
        MenuItem.new('Delete', () => setLog('delete')).icon('trash').danger(),
      ]);
    }, 50);
    return <span class="text-xs text-text-1">{log()}</span>;
  },
};
