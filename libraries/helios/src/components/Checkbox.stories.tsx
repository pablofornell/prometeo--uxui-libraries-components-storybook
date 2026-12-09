import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { Checkbox } from './Fields';

interface DemoProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}

/** A controlled `Checkbox` that keeps its own state and reports each change. */
function Demo(props: DemoProps) {
  const [checked, setChecked] = createSignal(props.checked);
  return (
    <Checkbox
      checked={checked()}
      onChange={(v) => {
        setChecked(v);
        props.onChange?.(v);
      }}
      label={props.label}
      disabled={props.disabled}
    />
  );
}

const meta = {
  title: 'Helios/Forms/Checkbox',
  component: Demo,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    controls: { include: ['label', 'checked', 'disabled', 'onChange'] },
    docs: {
      description: {
        component:
          'A native check box with its label, at control height (28 px). It is controlled: pass `checked` and update it in `onChange`. ' +
          'The whole label is the hit area; Space toggles it from the keyboard, and `disabled` dims it and leaves the tab order.',
      },
    },
  },
  args: { label: 'Reduce only', checked: true, disabled: false, onChange: fn() },
  argTypes: {
    checked: { description: 'Initial state (the demo keeps the state after that).' },
    onChange: { table: { category: 'Events' } },
  },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  parameters: { docs: { description: { story: 'On, off, and both disabled.' } } },
  render: () => (
    <div class="flex flex-col">
      <Demo label="Close positions at end of run" checked />
      <Demo label="Use bid/ask bars" checked={false} />
      <Demo label="Bypass logging (disabled, on)" checked disabled />
      <Demo label="Generate fills report (disabled, off)" checked={false} disabled />
    </div>
  ),
};
