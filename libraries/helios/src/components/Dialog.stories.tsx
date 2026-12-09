import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { NumberRule } from '../lib/numeric';
import { withHosts } from '../storybook/withHosts';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Field, NumberField, TextInput } from './Fields';

interface DemoProps {
  title: string;
  width: number;
  confirmDisabled?: boolean;
  onClose?: () => void;
  onSave?: (name: string, size: string) => void;
}

/** A page with an opener button and a "Save preset" dialog, open at the start. */
function Demo(props: DemoProps) {
  const [open, setOpen] = createSignal(true);
  const [name, setName] = createSignal('EMA cross XAUUSD 1m');
  const [size, setSize] = createSignal('0.10');
  const [log, setLog] = createSignal('');
  return (
    <div class="flex flex-col items-start gap-2 p-6">
      <Button variant="outline" icon="save" onClick={() => setOpen(true)}>
        Save as preset...
      </Button>
      <span class="text-2xs text-text-1">{log()}</span>
      <Dialog
        open={open()}
        onClose={() => {
          setOpen(false);
          props.onClose?.();
        }}
        title={props.title}
        width={props.width}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              icon="save"
              disabled={props.confirmDisabled}
              reason={props.confirmDisabled ? 'Enter a name first.' : undefined}
              onClick={() => {
                setLog(`Saved preset "${name()}" with trade size ${size()}`);
                props.onSave?.(name(), size());
                setOpen(false);
              }}
            >
              Save preset
            </Button>
          </>
        }
      >
        <div class="flex flex-col gap-3">
          <Field label="Preset name" required>
            <TextInput value={name()} onChange={setName} />
          </Field>
          <NumberField label="Trade size" value={size()} onChange={setSize} rule={NumberRule.atLeast(0)} hint="Units per order." />
        </div>
      </Dialog>
    </div>
  );
}

const meta = {
  title: 'Helios/Overlays/Dialog',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['title', 'width', 'confirmDisabled', 'onClose', 'onSave'] },
    docs: {
      story: { inline: false, iframeHeight: 420 },
      description: {
        component:
          'A modal dialog with a title bar, a body and a footer of buttons, built on `Modal`. Use it for short forms and confirmations. ' +
          'On open the focus moves to the first field and Tab stays inside; Esc or a backdrop click closes (`onClose`); Enter outside buttons and text areas ' +
          'clicks the primary or danger footer button unless it is disabled or has `noConfirm`; on close the focus returns to the opener.',
      },
    },
  },
  args: { title: 'Save preset', width: 520, confirmDisabled: false, onClose: fn(), onSave: fn() },
  argTypes: {
    width: { control: { type: 'range', min: 320, max: 720, step: 20 }, description: 'Width in px (capped by the window).' },
    confirmDisabled: { description: 'Soft-disable the confirm button (with a reason).' },
    onClose: { table: { category: 'Events' } },
    onSave: { table: { category: 'Events' } },
  },
} satisfies Meta<DemoProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Narrow: Story = {
  parameters: { docs: { description: { story: '`width` 360: the body and footer keep their padding.' } } },
  args: { width: 360, title: 'Rename run' },
};

export const DangerConfirm: Story = {
  parameters: { docs: { description: { story: 'A destructive confirmation: the danger button is the Enter target.' } } },
  render: () => {
    const [open, setOpen] = createSignal(true);
    return (
      <div class="p-6">
        <Button variant="danger" icon="trash" onClick={() => setOpen(true)}>
          Delete 12 runs...
        </Button>
        <Dialog
          open={open()}
          onClose={() => setOpen(false)}
          title="Delete 12 runs?"
          width={420}
          footer={
            <>
              <Button onClick={() => setOpen(false)}>Keep them</Button>
              <Button variant="danger" icon="trash" onClick={() => setOpen(false)}>
                Delete
              </Button>
            </>
          }
        >
          <p class="text-text-1">The runs, their trades and their equity curves are removed from the store. This cannot be undone.</p>
        </Dialog>
      </div>
    );
  },
};

export const ConfirmDisabled: Story = {
  parameters: { docs: { description: { story: 'A soft-disabled confirm button: Enter does not click it, and its tip tells why.' } } },
  args: { confirmDisabled: true },
};
