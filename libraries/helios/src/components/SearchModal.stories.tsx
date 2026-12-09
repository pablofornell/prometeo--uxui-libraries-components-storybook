import { createMemo, createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import type { Entry, Kind } from '../lib/search';
import { runEntries, strategyEntries } from '../lib/search';
import { FIXTURE_NOW, fixtureRuns, fixtureStrategies } from '../storybook/searchFixtures';
import { withHosts } from '../storybook/withHosts';
import { SearchButton, SearchModal } from './SearchModal';

/** Arguments of the demo page that every story renders. */
interface DemoProps {
  /** What the modal searches. */
  kind: Kind;
  /** The items are loading. */
  loading?: boolean;
  /** The error of the last load. */
  error?: string;
  /** Give the modal no items, for the loading, error and empty states. */
  empty?: boolean;
  /** Called with the id of the chosen item. */
  onChoose?: (id: string) => void;
  /** Called by the retry button of the error state. */
  onRetry?: () => void;
}

// The data is the same on every load: a seeded generator and a fixed `now`.
const RUNS = fixtureRuns(400);
const RUN_ENTRIES = runEntries(RUNS);
const STRATEGY_ENTRIES = strategyEntries(fixtureStrategies(), RUNS);

const EMPTY_TEXT: Record<Kind, [string, string]> = {
  runs: ['No runs yet', 'Start a backtest from the Strategies view and it will show up here.'],
  strategies: ['No strategies found', 'Add a Python file with a strategy class to the strategies folder.'],
};

/** A page with the search button and the modal, open at the start. */
function Demo(props: DemoProps) {
  const [open, setOpen] = createSignal(true);
  const [chosen, setChosen] = createSignal<string>();
  const [retries, setRetries] = createSignal(0);
  const entries = createMemo<Entry[]>(() => (props.empty ? [] : props.kind === 'runs' ? RUN_ENTRIES : STRATEGY_ENTRIES));
  return (
    <div class="flex flex-col gap-3 p-6 text-sm text-text-0">
      <div class="flex items-center gap-3">
        <div class="w-72">
          <SearchButton kind={props.kind} class="w-full" onClick={() => setOpen(true)} open={open()} onClose={() => setOpen(false)} shortcut />
        </div>
        <span class="text-text-1">{`Last chosen: ${chosen() ?? 'nothing yet'}`}</span>
        <span class="text-text-1">{`Retries: ${retries()}`}</span>
      </div>
      <SearchModal
        kind={props.kind}
        entries={entries()}
        loading={props.loading}
        error={props.error || undefined}
        emptyTitle={EMPTY_TEXT[props.kind][0]}
        emptyHint={EMPTY_TEXT[props.kind][1]}
        onChoose={(id) => {
          setChosen(id);
          props.onChoose?.(id);
        }}
        onRetry={() => {
          setRetries((n) => n + 1);
          props.onRetry?.();
        }}
        open={open()}
        onClose={() => setOpen(false)}
        now={FIXTURE_NOW}
      />
    </div>
  );
}

const meta = {
  title: 'Helios/Overlays/SearchModal',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['kind', 'loading', 'error', 'empty', 'onChoose', 'onRetry'] },
    // The modal covers the whole window, so the docs page shows each story in its own frame.
    docs: {
      story: { inline: false, iframeHeight: 640 },
      description: {
        component:
          'The full-screen search of the app, one component for runs and for strategies. A large search field, a chip with a menu for each facet (with counts), ' +
          'date presets, sort and group menus, grouped results with sticky headers, a preview pane, recent items, and loading, error and empty states. ' +
          '`SearchButton` opens it (Ctrl/Cmd+K and `/` with `shortcut`). The field is a combobox that points at the result listbox (`aria-activedescendant`); ' +
          'Up/Down wrap, PageUp/PageDown move a page, Enter opens the item (`onChoose`), Esc closes a menu first, then the modal. Entries come from `search.runEntries` / `search.strategyEntries`.',
      },
    },
  },
  args: { kind: 'runs', loading: false, error: '', empty: false, onChoose: fn(), onRetry: fn() },
  argTypes: {
    kind: { control: { type: 'inline-radio' }, options: ['runs', 'strategies'] },
    loading: { control: 'boolean' },
    error: { control: 'text' },
    empty: { control: 'boolean' },
    onChoose: { table: { category: 'Events' } },
    onRetry: { table: { category: 'Events' } },
  },
  render: (args) => <Demo {...args} />,
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: {
    docs: {
      description: {
        story: '400 runs over the last 60 days: facet chips with counts, date presets, sort, groups and the preview pane. After closing, press Ctrl+K or / to open it again.',
      },
    },
  },
};

export const Strategies: Story = {
  parameters: { docs: { description: { story: 'The strategies with the data of their runs, including two files that fail to load.' } } },
  args: { kind: 'strategies' },
};

export const Loading: Story = {
  parameters: { docs: { description: { story: 'No items yet: a skeleton fills the result list.' } } },
  args: { kind: 'runs', loading: true, empty: true },
};

export const Empty: Story = {
  parameters: { docs: { description: { story: 'No items: the empty state of the view.' } } },
  args: { kind: 'strategies', empty: true },
};

export const Error: Story = {
  parameters: { docs: { description: { story: 'The load failed and there are no items: the error and a retry button (`onRetry`).' } } },
  args: { kind: 'runs', empty: true, error: 'Cannot reach the backtester service at http://127.0.0.1:8750 (connection refused).' },
};
