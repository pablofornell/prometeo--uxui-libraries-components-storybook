import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { withHosts } from '../storybook/withHosts';
import { Button, IconButton } from './Button';
import { Field, TextInput } from './Fields';
import { Modal } from './Modal';

/** A page with an opener and a filter modal that can open a second, nested modal. */
function Demo(props: { label: string; focusFirst: boolean }) {
  const [open, setOpen] = createSignal(true);
  const [inner, setInner] = createSignal(false);
  const [query, setQuery] = createSignal('');
  return (
    <div class="p-6">
      <Button id="open-modal" variant="outline" onClick={() => setOpen(true)}>
        Open modal
      </Button>
      <Modal
        open={open()}
        onClose={() => setOpen(false)}
        label={props.label}
        returnFocus="open-modal"
        home="modal-query"
        focusFirst={props.focusFirst}
        class="flex flex-col gap-3 w-[min(480px,100%)] p-4 bg-bg-2 border border-glass-border rounded-lg shadow-pop"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-md font-semibold">{props.label}</h2>
          <IconButton icon="close" title="Close (Esc)" onClick={() => setOpen(false)} />
        </div>
        <p class="text-text-1">
          Tab and Shift+Tab go round inside the window. Esc closes only the top modal. A click on the backdrop closes it.
        </p>
        <Field label="Filter">
          <input id="modal-query" class="field-input" value={query()} onInput={(e) => setQuery(e.currentTarget.value)} />
        </Field>
        <div class="flex justify-end gap-2">
          <Button onClick={() => setInner(true)}>Open a second modal</Button>
          <Button variant="primary" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
        <Modal
          open={inner()}
          onClose={() => setInner(false)}
          label="Nested modal"
          focusFirst
          class="flex flex-col gap-3 w-[min(360px,100%)] p-4 bg-bg-2 border border-glass-border rounded-lg shadow-pop"
        >
          <p>Esc closes this one first; the modal below stays open.</p>
          <TextInput value="" onChange={() => {}} ariaLabel="Nested field" />
          <Button variant="primary" onClick={() => setInner(false)}>
            Close
          </Button>
        </Modal>
      </Modal>
    </div>
  );
}

const meta = {
  title: 'Helios/Overlays/Modal',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['label', 'focusFirst'] },
    docs: {
      story: { inline: false, iframeHeight: 420 },
      description: {
        component:
          'The low-level modal shell that `Dialog`, `CommandPalette` and `SearchModal` build on: a dimmed backdrop and a window you style yourself (`class`). ' +
          'It traps the focus (Tab and Shift+Tab cycle inside), moves it into the window on open with `focusFirst`, sends a lost focus to the `home` control, and returns it to the `returnFocus` control on close. ' +
          'Modals stack: Esc and backdrop clicks close only the top one. The window is a `dialog` named by `label`.',
      },
    },
  },
  args: { label: 'Filter runs', focusFirst: true },
  argTypes: { label: { description: 'Accessible name of the dialog (and the heading of this demo).' } },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'Open the second modal, then press Esc twice: the stack closes from the top.' } } },
};

export const NoAutoFocus: Story = {
  parameters: { docs: { description: { story: 'Without `focusFirst` the focus stays on the opener until the user presses Tab.' } } },
  args: { focusFirst: false },
};
