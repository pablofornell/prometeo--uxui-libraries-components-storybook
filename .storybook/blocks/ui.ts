/**
 * Shared primitives for the doc blocks. Written with `createElement` (no JSX): every .tsx file in this repo
 * is compiled by vite-plugin-solid, while doc blocks must be React (the docs renderer is React).
 * Every root carries `uu sb-unstyled`: our own styles (blocks.css), none of Storybook's MDX styles.
 */
import { createElement, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { logoMark } from '../theme/tokens.ts';

/** `createElement` with loose typing: keeps the no-JSX block code readable. */
export const h = createElement as unknown as (type: any, props?: any, ...children: any[]) => ReactElement;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // The preview iframe may lack clipboard permission: fall back to a hidden textarea.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/** Monospace token/command that copies `copy` (default: its text) on click. */
export function Copyable(props: { text: string; copy?: string; className?: string; title?: string }) {
  const [done, setDone] = useState(false);
  const value = props.copy ?? props.text;
  return h(
    'button',
    {
      type: 'button',
      className: cx('uu-copy', done && 'is-done', props.className),
      title: props.title ?? `Copy ${value}`,
      'aria-label': `Copy ${value}`,
      onClick: async () => {
        if (await writeClipboard(value)) {
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        }
      },
    },
    h('code', null, props.text),
    h('span', { className: 'uu-copy__hint', 'aria-hidden': true }, done ? 'Copied' : 'Copy'),
  );
}

export function Badge(props: { children: ReactNode; tone?: 'neutral' | 'accent' | 'lib'; style?: CSSProperties }) {
  return h('span', { className: cx('uu-badge', `uu-badge--${props.tone ?? 'neutral'}`), style: props.style }, props.children);
}

export function LogoMark(props: { size?: number }) {
  return h('span', {
    className: 'uu-logo',
    'aria-hidden': true,
    dangerouslySetInnerHTML: { __html: logoMark('dark', props.size ?? 32) },
  });
}

/** Neutral note box for guides. */
export function Callout(props: { title?: string; tone?: 'info' | 'warn'; children: ReactNode }) {
  return h(
    'div',
    { className: cx('uu sb-unstyled uu-callout', props.tone === 'warn' && 'uu-callout--warn') },
    props.title && h('div', { className: 'uu-callout__title' }, props.title),
    h('div', { className: 'uu-callout__body' }, props.children),
  );
}

export function Empty(props: { children: ReactNode }) {
  return h('div', { className: 'uu-empty' }, props.children);
}
