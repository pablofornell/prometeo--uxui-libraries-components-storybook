import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { withHosts } from '../storybook/withHosts';
import { Badge } from './Badge';
import { Button, IconButton } from './Button';
import { Tooltip } from './Tooltip';

/** A `Tooltip` wrapper next to controls whose `title` / `data-tip` the host picks up. */
function Demo(props: { text: string; focusable: boolean }) {
  return (
    <div class="flex items-center gap-4">
      <Tooltip text={props.text} focusable={props.focusable}>
        <Badge tone="info">Sharpe 1.84</Badge>
      </Tooltip>
      <IconButton icon="info" title="Annualized with 252 trading days" />
      <Button variant="outline" title="Ctrl+Enter">
        Run
      </Button>
      <span data-tip="A native title or a data-tip both work." class="underline decoration-dotted text-text-1">
        hover me
      </span>
    </div>
  );
}

const meta = {
  title: 'Helios/Overlays/Tooltip',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'centered',
    controls: { include: ['text', 'focusable'] },
    docs: {
      description: {
        component:
          'Styled tooltips for the whole page. One `TooltipHost` serves every element with a `data-tip` and adopts native `title`s; `Tooltip` wraps content that needs a tip ' +
          '(with `focusable`, it adds a tab stop for content that is not a control). The tip shows on hover after 400 ms and at once on keyboard focus, ' +
          'is placed where it fits, hides on any key, click or wheel, and sets `aria-describedby` on the target while it shows.',
      },
    },
  },
  args: { text: 'Mean daily return over its standard deviation, times sqrt(252).', focusable: true },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'Hover or Tab through: a wrapped badge, an icon button, a button with a `title` and a span with `data-tip`.' } } },
};

export const Disabled: Story = {
  parameters: { docs: { description: { story: 'A disabled control takes neither the focus nor the pointer: wrap it in a focusable `Tooltip` so the reason still shows.' } } },
  render: () => (
    <Tooltip text="Connect a data catalog first." focusable>
      <Button variant="primary" icon="play" disabled>
        Run
      </Button>
    </Tooltip>
  ),
};

export const Open: Story = {
  parameters: {
    docs: { story: { inline: false, iframeHeight: 200 }, description: { story: 'The tip shown at once by a keyboard-like focus on the wrapped value.' } },
  },
  render: () => (
    <div
      class="p-10"
      ref={(el) =>
        setTimeout(() => {
          const target = el.querySelector<HTMLElement>('[tabindex="0"]');
          // `:focus-visible` follows a keyboard-like focus: focus with no pointer involved.
          target?.focus({ focusVisible: true, preventScroll: true } as FocusOptions);
        }, 50)
      }
    >
      <Tooltip text="Max drawdown: the largest fall from a peak of the equity." focusable>
        <span class="text-loss font-semibold">-12.4%</span>
      </Tooltip>
    </div>
  ),
};
