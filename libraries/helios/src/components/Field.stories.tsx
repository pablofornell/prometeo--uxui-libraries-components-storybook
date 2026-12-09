import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { withHosts } from '../storybook/withHosts';
import { Field, Segmented, TextInput } from './Fields';

interface DemoProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  hideLabel?: boolean;
}

/** A `Field` around a `TextInput`. An empty `error` means no error. */
function Demo(props: DemoProps) {
  const [value, setValue] = createSignal('EMA cross EURUSD 1m');
  return (
    <div class="w-80">
      <Field label={props.label} hint={props.hint} error={props.error || undefined} required={props.required} hideLabel={props.hideLabel}>
        <TextInput value={value()} onChange={setValue} />
      </Field>
    </div>
  );
}

const meta = {
  title: 'Helios/Forms/Field',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'centered',
    controls: { include: ['label', 'hint', 'error', 'required', 'hideLabel'] },
    docs: {
      description: {
        component:
          'The frame of a form control: label, control, hint and error in one column. It links them for a screen reader: the control is named by the label ' +
          '(`aria-labelledby`), described by the hint and the error (`aria-describedby`), and gets `aria-invalid` with an error and `aria-required` with `required`. ' +
          'The error region is `aria-live`. Use `group` for button groups such as `Segmented`, and `hideLabel` when the context names the control.',
      },
    },
  },
  args: { label: 'Run name', hint: 'Shown in the run list and in the search.', error: '', required: true, hideLabel: false },
  argTypes: { error: { control: 'text', description: 'Error text; empty for none.' } },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Error: Story = {
  parameters: { docs: { description: { story: 'The error replaces nothing: it shows under the hint and marks the input `aria-invalid`.' } } },
  args: { error: 'A run with this name already exists.' },
};

export const HiddenLabel: Story = {
  parameters: { docs: { description: { story: '`hideLabel` keeps the label for a screen reader only.' } } },
  args: { hideLabel: true, hint: '' },
};

export const Group: Story = {
  parameters: { docs: { description: { story: '`group` renders a named `role="group"` instead of a `<label>`, for button groups such as `Segmented`.' } } },
  render: () => {
    const [side, setSide] = createSignal('both');
    return (
      <Field label="Trade side" group hint="Which positions the strategy may open.">
        <Segmented value={side()} onChange={setSide} options={[['long', 'Long'], ['short', 'Short'], ['both', 'Both']]} />
      </Field>
    );
  },
};
