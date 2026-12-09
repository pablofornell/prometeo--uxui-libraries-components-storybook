import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { Field, TextArea } from './Fields';

interface DemoProps {
  rows: number;
  placeholder?: string;
  initial: string;
  onChange?: (value: string) => void;
}

/** A controlled `TextArea` inside a `Field`. */
function Demo(props: DemoProps) {
  const [value, setValue] = createSignal(props.initial);
  return (
    <div class="w-96">
      <Field label="Extra config (JSON)" hint="Passed to the strategy config as is.">
        <TextArea
          value={value()}
          onChange={(v) => {
            setValue(v);
            props.onChange?.(v);
          }}
          rows={props.rows}
          placeholder={props.placeholder}
        />
      </Field>
    </div>
  );
}

const meta = {
  title: 'Helios/Forms/TextArea',
  component: Demo,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    controls: { include: ['rows', 'placeholder', 'initial', 'onChange'] },
    docs: {
      description: {
        component:
          'A multi-line, monospace text area with the `field-input` look, for JSON and other free text (the `json` parameters of `ParamForm`). ' +
          'It is controlled (`value` + `onChange`), `rows` sets the start height, and spell check is off. Name it with a `Field` or `ariaLabel`.',
      },
    },
  },
  args: { rows: 4, placeholder: '{"key": "value"}', initial: '{\n  "trailing_atr_multiple": 2.5,\n  "order_id_tag": "001"\n}', onChange: fn() },
  argTypes: {
    rows: { control: { type: 'number', min: 1, max: 20 } },
    initial: { description: 'Initial value (the demo keeps the state after that).' },
    onChange: { table: { category: 'Events' } },
  },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Empty: Story = {
  parameters: { docs: { description: { story: 'No value: the placeholder shows.' } } },
  args: { initial: '', rows: 3 },
};
