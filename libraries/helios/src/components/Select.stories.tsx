import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { Field } from './Fields';
import { Select } from './Select';

const INSTRUMENTS: [string, string][] = [
  ['AUDUSD.SIM', 'AUDUSD.SIM'],
  ['BTCUSDT.BINANCE', 'BTCUSDT.BINANCE'],
  ['ETHUSDT.BINANCE', 'ETHUSDT.BINANCE'],
  ['EURGBP.SIM', 'EURGBP.SIM'],
  ['EURUSD.SIM', 'EURUSD.SIM'],
  ['GBPUSD.SIM', 'GBPUSD.SIM'],
  ['NZDUSD.SIM', 'NZDUSD.SIM'],
  ['USDCAD.SIM', 'USDCAD.SIM'],
  ['USDCHF.SIM', 'USDCHF.SIM'],
  ['USDJPY.SIM', 'USDJPY.SIM'],
  ['XAGUSD.SIM', 'XAGUSD.SIM'],
  ['XAUUSD.SIM', 'XAUUSD.SIM'],
];

interface DemoProps {
  initial: string;
  disabled?: boolean;
  placeholder?: string;
  onChange?: (value: string) => void;
}

/** A controlled `Select` of twelve instruments inside a `Field`. */
function Demo(props: DemoProps) {
  const [value, setValue] = createSignal(props.initial);
  return (
    <div class="flex flex-col gap-2 w-64">
      <Field label="Instrument" hint="Type letters to jump: e, u, x...">
        <Select
          value={value()}
          onChange={(v) => {
            setValue(v);
            props.onChange?.(v);
          }}
          options={INSTRUMENTS}
          disabled={props.disabled}
          placeholder={props.placeholder}
        />
      </Field>
      <span class="text-2xs text-text-1">value: {value() || '(none)'}</span>
    </div>
  );
}

const meta = {
  title: 'Helios/Forms/Select',
  component: Demo,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    controls: { include: ['initial', 'disabled', 'placeholder', 'onChange'] },
    docs: {
      description: {
        component:
          'A select-only combobox (WAI-ARIA pattern) that replaces the native `<select>` with the app look; the list opens below or above, whichever fits. ' +
          'Closed: Enter, Space, Up or Down open it, and a letter picks the next match (typeahead; the same letter cycles). ' +
          'Open: the arrows, Home/End and PageUp/PageDown move, Enter or Space choose, Tab chooses and moves on, Esc closes the list only. ' +
          'It is controlled (`value` + `onChange`); without a `Field`, name it with `ariaLabel`.',
      },
    },
  },
  args: { initial: 'XAUUSD.SIM', disabled: false, placeholder: 'Pick an instrument', onChange: fn() },
  argTypes: {
    initial: { control: 'select', options: ['', ...INSTRUMENTS.map(([k]) => k)], description: 'Initial value (the demo keeps the state after that).' },
    onChange: { table: { category: 'Events' } },
  },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Placeholder: Story = {
  parameters: { docs: { description: { story: 'No value yet: the button shows the `placeholder`.' } } },
  args: { initial: '' },
};

export const Inline: Story = {
  parameters: { docs: { description: { story: 'A compact select without a `Field`, named with `ariaLabel`.' } } },
  render: () => {
    const [tf, setTf] = createSignal('15m');
    return (
      <div class="w-28">
        <Select value={tf()} onChange={setTf} ariaLabel="Timeframe" options={[['1m', '1m'], ['5m', '5m'], ['15m', '15m'], ['1h', '1h'], ['1d', '1D']]} />
      </div>
    );
  },
};

export const Disabled: Story = { args: { disabled: true } };
