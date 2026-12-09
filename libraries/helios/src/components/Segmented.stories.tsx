import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { Segmented } from './Fields';

const TIMEFRAMES: [string, string][] = [
  ['1m', '1m'],
  ['5m', '5m'],
  ['15m', '15m'],
  ['1h', '1h'],
  ['4h', '4h'],
  ['1d', '1D'],
];

interface DemoProps {
  initial: string;
  label: string;
  onChange?: (value: string) => void;
}

/** A controlled `Segmented` over six timeframes, with the selection printed below. */
function Demo(props: DemoProps) {
  const [value, setValue] = createSignal(props.initial);
  return (
    <div class="flex flex-col gap-2 items-start">
      <Segmented
        value={value()}
        onChange={(v) => {
          setValue(v);
          props.onChange?.(v);
        }}
        options={TIMEFRAMES}
        label={props.label}
      />
      <span class="text-2xs text-text-1">selected: {value()}</span>
    </div>
  );
}

const meta = {
  title: 'Helios/Forms/Segmented',
  component: Demo,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    controls: { include: ['initial', 'label', 'onChange'] },
    docs: {
      description: {
        component:
          'A row of joined toggle buttons where exactly one is active, for a short exclusive choice (timeframe, unit, OMS type). ' +
          'Each option is a `[value, label]` pair; the group is a named `role="group"` (`label`) and each button reports its state with `aria-pressed`. ' +
          'Every button is in the tab order and Enter/Space picks it. It is controlled: `value` + `onChange`.',
      },
    },
  },
  args: { initial: '15m', label: 'Timeframe', onChange: fn() },
  argTypes: {
    initial: { control: 'inline-radio', options: TIMEFRAMES.map(([k]) => k), description: 'Initial value (the demo keeps the state after that).' },
    onChange: { table: { category: 'Events' } },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const TwoOptions: Story = {
  parameters: { docs: { description: { story: 'A binary choice: the OMS type of a venue.' } } },
  render: () => {
    const [value, setValue] = createSignal('netting');
    return <Segmented value={value()} onChange={setValue} options={[['netting', 'Netting'], ['hedging', 'Hedging']]} label="OMS type" />;
  },
};
