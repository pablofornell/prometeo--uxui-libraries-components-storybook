import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { Field, TextInput } from './Fields';

interface DemoProps {
  placeholder?: string;
  disabled?: boolean;
  mono?: boolean;
  kind?: string;
  initial?: string;
  onChange?: (value: string) => void;
}

/** A controlled `TextInput` with its current value printed below. */
function Demo(props: DemoProps) {
  const [value, setValue] = createSignal(props.initial ?? '');
  return (
    <div class="flex flex-col gap-2 w-72">
      <TextInput
        value={value()}
        onChange={(v) => {
          setValue(v);
          props.onChange?.(v);
        }}
        placeholder={props.placeholder}
        disabled={props.disabled}
        mono={props.mono}
        kind={props.kind}
        ariaLabel="Instrument"
      />
      <span class="text-2xs text-text-1">value: {JSON.stringify(value())}</span>
    </div>
  );
}

const meta = {
  title: 'Helios/Forms/TextInput',
  component: Demo,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    controls: { include: ['placeholder', 'disabled', 'mono', 'kind', 'initial', 'onChange'] },
    docs: {
      description: {
        component:
          'A single-line input with the `field-input` look (28 px, 1 px border, accent focus ring). It is controlled: `value` + `onChange` fire on every keystroke. ' +
          '`kind` sets the HTML type (`text`, `date`, `search`), `mono` uses the monospace font for ids and bar types. ' +
          'Wrap it in a `Field` for a label, or name it with `ariaLabel`; spell check and autocomplete are off.',
      },
    },
  },
  args: { placeholder: 'XAUUSD.SIM', disabled: false, mono: false, kind: 'text', initial: '', onChange: fn() },
  argTypes: {
    kind: { control: 'inline-radio', options: ['text', 'date', 'search'] },
    initial: { description: 'Initial value (the demo keeps the state after that).' },
    onChange: { table: { category: 'Events' } },
  },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Mono: Story = {
  parameters: { docs: { description: { story: '`mono` for identifiers such as a bar type.' } } },
  args: { mono: true, initial: 'EURUSD.SIM-1-MINUTE-LAST-EXTERNAL' },
};

export const DateRange: Story = {
  parameters: { docs: { description: { story: '`kind="date"` with `min`/`max`: the value is `YYYY-MM-DD`, as `fmt.parseDateInput` expects.' } } },
  render: () => {
    const [from, setFrom] = createSignal('2025-01-02');
    const [to, setTo] = createSignal('2025-06-30');
    return (
      <div class="grid grid-cols-2 gap-3 w-80">
        <Field label="Start">
          <TextInput kind="date" value={from()} onChange={setFrom} min="2016-05-24" max={to()} />
        </Field>
        <Field label="End">
          <TextInput kind="date" value={to()} onChange={setTo} min={from()} max="2026-10-14" />
        </Field>
      </div>
    );
  },
};

export const Disabled: Story = { args: { disabled: true, initial: 'BTCUSDT.BINANCE' } };
