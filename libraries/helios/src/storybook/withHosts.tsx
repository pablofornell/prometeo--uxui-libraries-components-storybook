/**
 * Storybook decorator that mounts the page-level hosts of Helios once per story: tooltips
 * (`data-tip` / `title`), toasts and the context menu. The app mounted them in its shell.
 */
import type { Decorator } from 'storybook-solidjs-vite';
import { ContextMenuHost } from '../components/ContextMenu';
import { ToastHost } from '../components/Toast';
import { TooltipHost } from '../components/Tooltip';

export const withHosts: Decorator = (Story) => (
  <>
    <Story />
    <TooltipHost />
    <ToastHost />
    <ContextMenuHost />
  </>
);
