import { createSignal } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { withHosts } from '../storybook/withHosts';
import { fixtureRuns } from '../storybook/searchFixtures';
import { Button } from './Button';
import { buildCommands, CommandPalette, type PaletteCommand } from './CommandPalette';

const RUNS = fixtureRuns(12);

interface DemoProps {
  commands: PaletteCommand[];
  onRun?: (command: PaletteCommand) => void;
}

/** A page with a button that opens the palette; the palette starts open. */
function Demo(props: DemoProps) {
  const [open, setOpen] = createSignal(true);
  const [ran, setRan] = createSignal('');
  return (
    <div class="flex items-center gap-3 p-6">
      <Button variant="outline" icon="command" onClick={() => setOpen(true)}>
        Command palette
      </Button>
      <span class="text-xs text-text-1">{ran()}</span>
      <CommandPalette
        open={open()}
        onClose={() => setOpen(false)}
        commands={props.commands}
        onRun={(c) => {
          setRan(`Ran: ${c.title} (${c.action.type === 'go' ? c.action.path : c.action.type})`);
          props.onRun?.(c);
        }}
      />
    </div>
  );
}

const meta = {
  title: 'Helios/Overlays/CommandPalette',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['commands', 'onRun'] },
    docs: {
      story: { inline: false, iframeHeight: 520 },
      description: {
        component:
          'A modal list of commands with fuzzy search (`fuzzyMatch`; matched letters in green), grouped and with key hints. ' +
          'Up/Down move, Enter runs the command (`onRun` gets it; the palette then closes), Esc or a backdrop click closes. It is a `dialog` with `aria-modal` and a `listbox` of options. ' +
          'The app builds its list with `buildCommands(theme, runs)`: pages, actions and the 12 most recent runs; hosts can pass any list with custom actions.',
      },
    },
  },
  args: { commands: buildCommands('dark', RUNS), onRun: fn() },
  argTypes: {
    commands: { control: false, description: 'The commands to search.' },
    onRun: { table: { category: 'Events' } },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'The app list from `buildCommands`: navigation, actions and recent runs.' } } },
};

export const CustomCommands: Story = {
  parameters: { docs: { description: { story: 'A host-defined list with `custom` actions next to `go` actions.' } } },
  args: {
    commands: [
      { title: 'Export trades as CSV', group: 'Export', hint: '', action: { type: 'custom', id: 'export-csv' }, icon: 'file' },
      { title: 'Copy equity curve', group: 'Export', hint: '', action: { type: 'custom', id: 'copy-equity' }, icon: 'copy' },
      { title: 'Compare with previous run', group: 'Results', hint: 'g m', action: { type: 'go', path: '/compare' }, icon: 'columns' },
      { title: 'Open strategy source', group: 'Results', hint: '', action: { type: 'custom', id: 'open-source' }, icon: 'code' },
    ],
  },
};
