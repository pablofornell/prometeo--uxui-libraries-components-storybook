/** Storybook themes (manager + docs) built from the UULCS brand tokens. */
import { create, type ThemeVars } from 'storybook/theming/create';
import { fonts, logoMark, palette, radius, type Appearance } from './tokens.ts';

/** Brand block in the sidebar header: mark + wordmark as HTML (Storybook renders brandTitle as HTML). */
const brandTitle = (a: Appearance) =>
  `<span class="uu-brand">${logoMark(a, 28)}<span class="uu-brand__text"><span class="uu-brand__name">UULCS</span>` +
  `<span class="uu-brand__tag">Library Component System</span></span></span>`;

export function uulcsTheme(a: Appearance): ThemeVars {
  const c = palette[a];
  return create({
    base: a,
    brandTitle: brandTitle(a),
    brandUrl: './?path=/docs/welcome--docs',
    brandTarget: '_self',

    colorPrimary: c.accent,
    colorSecondary: c.accent,

    appBg: c.bg,
    appContentBg: c.content,
    appPreviewBg: c.content,
    appHoverBg: c.hover,
    appBorderColor: c.border,
    appBorderRadius: radius.s,

    fontBase: fonts.sans,
    fontCode: fonts.mono,

    textColor: c.fg,
    textInverseColor: a === 'dark' ? palette.light.fg : palette.dark.fg,
    textMutedColor: c.muted,

    barBg: c.content,
    barTextColor: c.muted,
    barHoverColor: c.accentHover,
    barSelectedColor: c.accent,

    buttonBg: c.raised,
    buttonBorder: c.borderStrong,
    booleanBg: c.bg,
    booleanSelectedBg: c.raised,
    inputBg: c.raised,
    inputBorder: c.borderStrong,
    inputTextColor: c.fg,
    inputBorderRadius: radius.s,
  });
}

/** Appearance of the user's OS; Storybook's own default theme follows the same rule. */
export function preferredAppearance(): Appearance {
  return globalThis.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
