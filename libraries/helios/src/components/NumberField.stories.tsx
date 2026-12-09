import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { NumberRule } from '../lib/numeric';
import { withHosts } from '../storybook/withHosts';
import { NumberField } from './Fields';

interface DemoProps {
  label: string;
  initial: string;
  min?: number;
  max?: number;
  integer: boolean;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  onChange?: (value: string) => void;
}

/** A controlled `NumberField` whose rule comes from the `min`, `max` and `integer` controls. */
function Demo(props: DemoProps) {
  const [value, setValue] = createSignal(props.initial);
  return (
    <div class="w-72">
      <NumberField
        label={props.label}
        value={value()}
        onChange={(v) => {
          setValue(v);
          props.onChange?.(v);
        }}
        rule={{ min: props.min, max: props.max, integer: props.integer }}
        hint={props.hint}
        required={props.required}
        disabled={props.disabled}
      />
    </div>
  );
}

const meta = {
  title: 'Helios/Forms/NumberField',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'centered',
    controls: { include: ['label', 'initial', 'min', 'max', 'integer', 'hint', 'required', 'disabled', 'onChange'] },
    docs: {
      description: {
        component:
          'A `Field` with a text input for a number, checked against a `NumberRule` (bounds, whole number). The value stays a string, so the user can type freely; ' +
          'the error shows once the input has lost the focus (touched) and then follows every change, with `aria-invalid` on the input. ' +
          'Try `400` or `2.5` in the playground and tab out.',
      },
    },
  },
  args: {
    label: 'Annualization days',
    initial: '252',
    min: 1,
    max: 366,
    integer: true,
    hint: 'Days per year for Sharpe and Sortino.',
    required: true,
    disabled: false,
    onChange: fn(),
  },
  argTypes: {
    initial: { description: 'Initial text (the demo keeps the state after that).' },
    onChange: { table: { category: 'Events' } },
  },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Decimal: Story = {
  parameters: { docs: { description: { story: 'A decimal with a lower bound only: a taker fee as a ratio of the notional.' } } },
  args: { label: 'Taker fee', initial: '0.0002', min: 0, max: undefined, integer: false, hint: 'Ratio of the notional value, e.g. 0.0002 = 2 bp.' },
};

export const Error: Story = {
  parameters: { docs: { description: { story: 'Each rule message, shown as if every field had been touched: empty, not whole, below the minimum, out of range, not a number.' } } },
  render: () => {
    const cases: [string, string, NumberRule][] = [
      ['Starting balance', '', NumberRule.atLeast(0)],
      ['Fast EMA period', '2.5', NumberRule.wholeAtLeast(1)],
      ['Slow EMA period', '0', NumberRule.wholeAtLeast(2)],
      ['Annualization days', '400', NumberRule.wholeBetween(1, 366)],
      ['Leverage', 'abc', NumberRule.atLeast(1)],
    ];
    return (
      <div class="grid grid-cols-2 gap-3 w-[560px] max-w-full" ref={(el) => setTimeout(() => el.querySelectorAll('input').forEach((i) => i.dispatchEvent(new FocusEvent('blur'))), 0)}>
        {cases.map(([label, initial, rule]) => {
          const [value, setValue] = createSignal(initial);
          return <NumberField label={label} value={value()} onChange={setValue} rule={rule} required />;
        })}
      </div>
    );
  },
};

export const Disabled: Story = { args: { disabled: true } };
