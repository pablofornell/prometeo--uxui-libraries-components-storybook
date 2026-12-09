import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { Panel } from './Panel';
import type { JSX } from 'solid-js';
import { SplitPane, type SplitPaneProps } from './SplitPane';

/** The story args: the panes come from the render function, not from controls. */
type SplitPaneArgs = Omit<SplitPaneProps, 'first' | 'second'>;

const meta = {
  title: 'Helios/Layout/SplitPane',
  // The render passes `first` and `second`, so the story args leave them out.
  component: SplitPane as (props: SplitPaneArgs) => JSX.Element,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Two panes with a draggable 5 px handle, side by side (`horizontal`) or stacked (`vertical`). The first pane has a fixed size (`initial` px, or a `fraction` of the container ' +
          'until the user drags) and the second takes the rest; `minFirst` / `minSecond` bound the drag. The size persists in localStorage under `helios.split.<id>`, ' +
          'and a double-click on the handle resets it. Resizing is pointer-only: the handle is a `separator` without keyboard support.',
      },
    },
  },
  decorators: [(Story) => <div class="h-[420px] p-3 flex"><Story /></div>],
  args: {
    id: 'story-horizontal',
    direction: 'horizontal',
    initial: 280,
    minFirst: 160,
    minSecond: 200,
  },
  // The panes are built on each render: a JSX element in `args` is one DOM node, and a docs page that
  // shows several stories would move it from story to story.
  render: (args) =>
    args.direction === 'vertical' ? (
      <SplitPane
        {...args}
        first={<Panel title="Price chart" class="flex-1">Chart area</Panel>}
        second={<Panel title="Trades" class="flex-1">Trade table</Panel>}
      />
    ) : (
      <SplitPane
        {...args}
        first={<Panel title="Runs" class="flex-1">Drag the handle. Double-click it to reset. The size persists in localStorage (helios.split.*).</Panel>}
        second={<Panel title="Results" class="flex-1">The second pane takes the rest.</Panel>}
      />
    ),
  argTypes: {
    direction: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    id: { control: false, description: 'Key of the stored size (`helios.split.<id>`).' },
    fraction: { control: { type: 'range', min: 0.1, max: 0.9, step: 0.05 } },
    class: { table: { disable: true } },
  },
} satisfies Meta<SplitPaneArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Vertical: Story = {
  parameters: { docs: { description: { story: 'Stacked panes, as the price chart above the trade table.' } } },
  args: {
    id: 'story-vertical',
    direction: 'vertical',
    initial: 220,
    minFirst: 100,
    minSecond: 100,
  },
};

export const Fraction: Story = {
  parameters: { docs: { description: { story: '`fraction` 0.35: the first pane keeps 35% of the container until the user drags.' } } },
  args: { id: 'story-fraction', fraction: 0.35 },
};
