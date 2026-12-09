/**
 * UULCS brand tokens: the single source for the manager theme, the docs theme and the logo.
 * Dark-first. Accent "ember" (Prometeo brings fire). Neutrals are a cool graphite.
 * Contrast (WCAG): text/bg >= 15:1, muted/bg >= 6.5:1, accent text >= 4.5:1 in both appearances.
 * Mirror any change in `.storybook/blocks/blocks.css` (--uu-*) and `manager-head.html`.
 */
export type Appearance = 'dark' | 'light';

export const palette = {
  dark: {
    bg: '#0c0c0f', // sidebar, page frame
    content: '#111115', // docs, toolbar, panels
    raised: '#17171c', // inputs, cards
    hover: '#1d1d23',
    border: '#25252c',
    borderStrong: '#34343d',
    fg: '#ececf1',
    muted: '#a0a0ab',
    accent: '#ff7a45', // ember
    accentHover: '#ff9a6e',
    accentFg: '#1a0a03',
  },
  light: {
    bg: '#f5f5f7',
    content: '#ffffff',
    raised: '#ffffff',
    hover: '#ebebef',
    border: '#e3e3e8',
    borderStrong: '#cfcfd6',
    fg: '#16161a',
    muted: '#5b5b66',
    accent: '#c2410c', // ember, darkened for AA on white
    accentHover: '#9a3412',
    accentFg: '#ffffff',
  },
} as const;

/** System stacks only: no font is fetched. Inter / JetBrains Mono are used when installed locally. */
export const fonts = {
  sans: '"Inter", "Inter Variable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, "Liberation Mono", monospace',
};

export const radius = { s: 6, m: 10, l: 14 };

/** Logo mark: a U-shaped container (the library) receiving a diamond (a component). 32-unit grid. */
export function logoMark(appearance: Appearance = 'dark', size = 32): string {
  const tile = appearance === 'dark' ? '#1b1b21' : '#16161a';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" role="img" aria-label="UULCS">` +
    `<rect width="32" height="32" rx="8" fill="${tile}"/>` +
    `<path d="M7 8.5h4v12h10v-12h4v12.5a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4z" fill="#ececf1"/>` +
    `<path d="M16 10.5l3.25 3.25L16 17l-3.25-3.25z" fill="#ff7a45"/>` +
    `</svg>`
  );
}

export const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
