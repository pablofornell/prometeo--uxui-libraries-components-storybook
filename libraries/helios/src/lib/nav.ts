/**
 * The pages of the application: path, label, icon and keyboard shortcut. Port of `src/nav.rs`.
 * The command palette uses it to build its navigation commands.
 */
import type { IconKind } from '../components/Icons';

/** A page that the sidebar and the command palette can open. */
export type Page = 'data' | 'strategies' | 'configure' | 'runs' | 'results' | 'compare' | 'sweeps' | 'settings';

/** All pages in sidebar order. */
export const PAGES: readonly Page[] = ['data', 'strategies', 'configure', 'runs', 'results', 'compare', 'sweeps', 'settings'];

const INFO: Record<Page, { path: string; label: string; icon: IconKind; goto: string; digit?: string }> = {
  data: { path: '/data', label: 'Data catalog', icon: 'database', goto: 'd', digit: '1' },
  strategies: { path: '/strategies', label: 'Strategies', icon: 'layers', goto: 's', digit: '2' },
  configure: { path: '/configure', label: 'Configure run', icon: 'sliders', goto: 'c', digit: '3' },
  runs: { path: '/runs', label: 'Runs', icon: 'activity', goto: 'r', digit: '4' },
  results: { path: '/results', label: 'Results', icon: 'bar-chart', goto: 'a', digit: '5' },
  compare: { path: '/compare', label: 'Compare runs', icon: 'columns', goto: 'm', digit: '6' },
  sweeps: { path: '/sweeps', label: 'Parameter sweeps', icon: 'grid', goto: 'p', digit: '7' },
  settings: { path: '/settings', label: 'Settings', icon: 'gear', goto: ',' },
};

/** Path of the page. */
export const pagePath = (page: Page): string => INFO[page].path;
/** Name in the sidebar and in the palette. */
export const pageLabel = (page: Page): string => INFO[page].label;
/** Icon of the page. */
export const pageIcon = (page: Page): IconKind => INFO[page].icon;
/** Second key of the `g` sequence, for example `d` in `g d`. */
export const pageGotoKey = (page: Page): string => INFO[page].goto;
/** Number key that opens the page. Settings has none. */
export const pageDigit = (page: Page): string | undefined => INFO[page].digit;

/** Finds the page for the second key of a `g` sequence. */
export const pageFromGotoKey = (key: string): Page | undefined => PAGES.find((p) => pageGotoKey(p) === key);
/** Finds the page for a digit key. */
export const pageFromDigit = (key: string): Page | undefined => PAGES.find((p) => pageDigit(p) === key);
/** Finds the page that owns a path (the path may have extra segments). */
export const pageFromPath = (path: string): Page | undefined =>
  PAGES.find((p) => path === pagePath(p) || path.startsWith(`${pagePath(p)}/`));

/** Shortcut text for tooltips, for example `g d  or  1`. */
export function shortcutHint(page: Page): string {
  const digit = pageDigit(page);
  return digit ? `g ${pageGotoKey(page)}  or  ${digit}` : `g ${pageGotoKey(page)}`;
}

/** Path of the results page of one run. */
export const resultsPath = (runId: string): string => `/results/${runId}`;
/** Path of the page of one sweep. */
export const sweepPath = (sweepId: string): string => `/sweeps/${sweepId}`;
