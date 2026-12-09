import { createSignal, For, Show } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { Tabs, type TabItem } from './Tabs';

const RESULT_TABS: TabItem[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'equity', label: 'Equity' },
  { key: 'trades', label: 'Trades', count: '1,284' },
  { key: 'orders', label: 'Orders', count: '2,611' },
  { key: 'returns', label: 'Returns' },
  { key: 'config', label: 'Config' },
];

interface DemoProps {
  tabs: TabItem[];
  roomy?: boolean;
  label?: string;
  onChange?: (key: string) => void;
}

/** Controlled `Tabs` with one linked panel per tab. */
function Demo(props: DemoProps) {
  const [active, setActive] = createSignal(props.tabs[0]?.key ?? '');
  return (
    <div class="w-[640px]">
      <Tabs id="results" tabs={props.tabs} active={active()} onChange={(key) => {
          setActive(key);
          props.onChange?.(key);
        }}
        label={props.label} roomy={props.roomy} />
      <For each={props.tabs}>
        {(tab) => (
          <Show when={active() === tab.key}>
            <div id={`results-panel-${tab.key}`} role="tabpanel" aria-labelledby={`results-${tab.key}`} class="py-4 text-text-1">
              {`${tab.label} of run "EMA cross XAUUSD 1m".`}
            </div>
          </Show>
        )}
      </For>
    </div>
  );
}

const meta = {
  title: 'Helios/Layout/Tabs',
  component: Demo,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    controls: { include: ['tabs', 'roomy', 'label', 'onChange'] },
    docs: {
      description: {
        component:
          'ARIA tabs for switching the panels of one view (the result tabs of a run). Only the active tab is in the tab order; Left/Right move and wrap, Home/End jump to the ends, ' +
          'and the focus follows the selection. A tab can carry a `count`. With an `id`, each tab is `<id>-<key>` and controls the panel `<id>-panel-<key>`, which the host renders. ' +
          'It is controlled: `active` + `onChange`. `roomy` is the 36 px page variant without its own bottom rule.',
      },
    },
  },
  args: { tabs: RESULT_TABS, roomy: false, label: 'Run results', onChange: fn() },
  argTypes: {
    tabs: { control: 'object' },
    label: { description: 'Accessible name of the tab list.' },
    onChange: { table: { category: 'Events' } },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Roomy: Story = {
  parameters: { docs: { description: { story: 'The page variant: 36 px tabs; the page draws the rule.' } } },
  args: { roomy: true },
};
