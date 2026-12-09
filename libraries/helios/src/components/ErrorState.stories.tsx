import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { fn } from 'storybook/test';
import { ErrorState } from './Panel';

const meta = {
  title: 'Helios/Layout/ErrorState',
  component: ErrorState,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'The centered message of a view that could not load its data: an alert icon, a title and the error message, read out at once (`role="alert"`). ' +
          '`onRetry` adds a "Reload" button; without it the state only informs. Use `ErrorBox` for an inline error inside a form or panel.',
      },
    },
  },
  args: {
    title: 'Cannot load the runs',
    message: 'internal: the store at ~/.local/share/nautilus-backtester/runs.db is locked by another process.',
    onRetry: fn(),
  },
  argTypes: { onRetry: { table: { category: 'Events' } } },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: 'With `onRetry`: the "Reload" button logs to the Actions panel.' } } },
};

export const WithoutRetry: Story = {
  parameters: { docs: { description: { story: 'No `onRetry`, no button.' } } },
  args: { onRetry: undefined },
};
