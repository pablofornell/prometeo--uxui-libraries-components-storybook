import { For } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { Icon, ICON_KINDS, LogoMark } from './Icons';

const meta = {
  title: 'Helios/Primitives/Icon',
  component: Icon,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Inline SVG icons of the app: 33 kinds on a 24 x 24 grid with a 1.75 px stroke in the current text color, so a parent class colors them. ' +
          'Icons are decorative (`aria-hidden`): the button or label around them carries the name. `LogoMark` is the brand mark and follows the theme.',
      },
    },
  },
  args: { kind: 'activity', size: 24, class: 'text-accent-2' },
  argTypes: {
    kind: { control: 'select', options: ICON_KINDS },
    size: { control: { type: 'range', min: 10, max: 64 } },
    class: { control: 'text', description: 'Classes on the `<svg>`; a `text-*` class sets the color.' },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Gallery: Story = {
  parameters: { docs: { description: { story: 'Every `IconKind` at 20 px, with its name.' } } },
  render: () => (
    <div class="grid grid-cols-6 gap-2 w-[640px] max-w-full">
      <For each={ICON_KINDS}>
        {(kind) => (
          <div class="flex flex-col items-center gap-1.5 py-3 rounded-md border border-border bg-bg-1 text-text-0">
            <Icon kind={kind} size={20} />
            <code class="text-2xs text-text-1">{kind}</code>
          </div>
        )}
      </For>
    </div>
  ),
};

export const Logo: Story = {
  parameters: {
    docs: { description: { story: '`LogoMark` at 20, 40 and 80 px: a nautilus shell (`--accent`) that turns into a rising price line (`--brand-2`).' } },
  },
  render: () => (
    <div class="flex items-end gap-6">
      <LogoMark size={20} />
      <LogoMark size={40} />
      <LogoMark size={80} />
      <span class="flex items-center gap-2 text-md font-semibold">
        <LogoMark size={24} />
        Nautilus Backtester
      </span>
    </div>
  ),
};
