import { createSignal, For } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { withHosts } from '../storybook/withHosts';
import { Button, IconButton, VARIANTS } from './Button';
import { ICON_KINDS } from './Icons';

const meta = {
  title: 'Helios/Primitives/Button',
  component: Button,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'The action button of Helios in four looks (ghost, primary, danger, outline) and two heights (28 px, 24 px with `small`), with an optional leading icon. ' +
          '`IconButton` is the square, icon-only form; its `title` is both the accessible name and the tooltip. ' +
          'A disabled button with a `reason` stays focusable, shows the reason as a tip on hover or keyboard focus and ignores clicks; ' +
          'inside a `Dialog`, Enter clicks the primary or danger footer button unless it has `noConfirm`.',
      },
    },
  },
  args: {
    children: 'Run backtest',
    variant: 'primary',
    icon: 'play',
    small: false,
    disabled: false,
    reason: '',
    title: 'Start the run',
    onClick: fn(),
  },
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS },
    icon: { control: 'select', options: [undefined, ...ICON_KINDS] },
    children: { control: 'text', description: 'Label text.' },
    reason: { control: 'text', description: 'Why the button is disabled. With `disabled`, the button stays focusable and shows the reason as a tip.' },
    onClick: { table: { category: 'Events' } },
    class: { table: { disable: true } },
    style: { table: { disable: true } },
    onclick: { table: { disable: true } },
    noConfirm: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { docs: { description: { story: 'Ghost is the default; primary is the one main action of a view; danger deletes; outline is a secondary action.' } } },
  render: () => (
    <div class="flex items-center gap-2">
      <Button variant="ghost" icon="refresh">Ghost</Button>
      <Button variant="primary" icon="play">Primary</Button>
      <Button variant="danger" icon="trash">Danger</Button>
      <Button variant="outline" icon="upload">Outline</Button>
    </div>
  ),
};

export const Sizes: Story = {
  parameters: { docs: { description: { story: 'Default height (`--button-h`, 28 px) above, `small` (`--button-sm-h`, 24 px) below.' } } },
  render: () => (
    <div class="flex flex-col gap-2">
      <div class="flex items-center gap-2">
        <For each={VARIANTS}>{(v) => <Button variant={v}>{v}</Button>}</For>
      </div>
      <div class="flex items-center gap-2">
        <For each={VARIANTS}>{(v) => <Button small variant={v}>{v}</Button>}</For>
      </div>
    </div>
  ),
};

export const IconButtons: Story = {
  parameters: { docs: { description: { story: 'Square icon-only buttons; `title` is the accessible name and the tip. The sun/moon button toggles its icon.' } } },
  render: () => {
    const [dark, setDark] = createSignal(true);
    return (
      <div class="flex items-center gap-1">
        <IconButton icon="refresh" title="Reload" />
        <IconButton icon="copy" title="Copy run id" />
        <IconButton icon={dark() ? 'sun' : 'moon'} title="Switch theme" onClick={() => setDark(!dark())} />
        <IconButton icon="trash" title="Delete" variant="danger" />
        <IconButton icon="plus" title="New run" variant="primary" />
        <IconButton icon="gear" title="Settings" variant="outline" />
      </div>
    );
  },
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Plain `disabled` leaves the tab order. With a `reason`, the button stays reachable by keyboard and shows the reason on hover or focus.',
      },
    },
  },
  render: () => (
    <div class="flex items-center gap-2">
      <Button variant="primary" icon="play" disabled>Run (plain disabled)</Button>
      <Button variant="primary" icon="play" disabled reason="Pick an instrument and a bar type first.">
        Run (with reason)
      </Button>
      <IconButton icon="trash" title="Delete run" disabled reason="A running backtest cannot be deleted." />
    </div>
  ),
};
