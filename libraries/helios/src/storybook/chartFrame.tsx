/**
 * Storybook decorator: a chart needs a sized container (the charts fill their parent). The frame has a
 * fixed height and the full width of the padded canvas.
 */
import type { Decorator } from 'storybook-solidjs-vite';

export const chartFrame =
  (height = 420): Decorator =>
  (Story) => (
    <div class="w-full min-w-0" style={{ height: `${height}px` }}>
      <Story />
    </div>
  );
