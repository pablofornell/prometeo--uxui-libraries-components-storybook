import { onMount } from 'solid-js';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { withHosts } from '../storybook/withHosts';
import { Button } from './Button';
import { clearToasts, toast, toastError, toastOk, type ToastKind } from './Toast';

/** Buttons that raise toasts; the first one uses the story args. */
function Demo(props: { kind: ToastKind; text: string; withLink: boolean }) {
  return (
    <div class="flex flex-wrap items-center gap-2 w-[520px]">
      <Button variant="primary" onClick={() => toast(props.kind, props.text, props.withLink ? ['Open results', '#/results/run-0042'] : undefined)}>
        Show toast
      </Button>
      <Button onClick={() => toastOk('Preset "EMA fast" saved.')}>Success</Button>
      <Button onClick={() => toast('info', 'Check the configuration. Press Ctrl+Enter to run.')}>Info</Button>
      <Button onClick={() => toast('warn', 'The catalog has a gap on 2025-03-14 (weekend data missing).')}>Warn</Button>
      <Button onClick={() => toastError('Cannot load runs', { message: 'sidecar exited with code 1' })}>Error</Button>
      <Button variant="ghost" onClick={clearToasts}>
        Clear
      </Button>
    </div>
  );
}

const meta = {
  title: 'Helios/Overlays/Toast',
  component: Demo,
  tags: ['autodocs'],
  decorators: [withHosts],
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['kind', 'text', 'withLink'] },
    docs: {
      story: { inline: false, iframeHeight: 360 },
      description: {
        component:
          'Short notifications in a stack at the bottom right. Call `toast(kind, text, link?)`, `toastOk(text)` or `toastError(title, error)` from anywhere; ' +
          'one `ToastHost` per page draws them (the stories mount it in a decorator) and its `onLink` hook lets the router handle the optional link. ' +
          'Errors stay 9 s and the rest 5 s; hover or focus pauses the countdown. The stack is a polite live region; an error toast is an `alert`, the others a `status`.',
      },
    },
  },
  args: { kind: 'success', text: 'Run "EMA cross XAUUSD 1m" completed: +8.42%, Sharpe 1.61.', withLink: true },
  argTypes: {
    kind: { control: 'inline-radio', options: ['info', 'success', 'warn', 'error'] },
    withLink: { description: 'Add an "Open results" link to the toast.' },
  },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: '"Show toast" uses the controls; the other buttons raise one toast of each kind.' } } },
  render: (args) => <div class="p-6"><Demo {...args} /></div>,
};

export const Variants: Story = {
  parameters: { docs: { description: { story: 'Info, success, warn (with a link) and error at once.' } } },
  render: (args) => {
    onMount(() => {
      clearToasts();
      toast('info', 'Strategy list reloaded: 13 strategies, 2 load errors.');
      toastOk('Run "RSI mean revert EURUSD 5m" queued.');
      toast('warn', 'Run "Donchian GBPUSD 1h" was cancelled.', ['Open run', '#/results/run-0007']);
      toastError('Cannot start run', { message: 'Bar type XAUUSD.SIM-1-MINUTE-LAST-EXTERNAL is not in the catalog.' });
    });
    return <div class="p-6"><Demo {...args} /></div>;
  },
};
