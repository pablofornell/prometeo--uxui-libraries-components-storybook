import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CliError, checkDisplayName, checkGroup, checkName, findComponentPath, findExport, findStoryTitle, parseArgs,
} from './lib.mjs';

describe('parseArgs', () => {
  it('splits positionals and options, also --flag=value', () => {
    expect(parseArgs(['a', '--group', 'Data', 'B'], ['group'])).toEqual({ positional: ['a', 'B'], options: { group: 'Data' } });
    expect(parseArgs(['--group=X'], ['group']).options.group).toBe('X');
  });
  it('fails on a flag without a value, even when another flag or nothing follows', () => {
    expect(() => parseArgs(['a', '--group'], ['group'])).toThrow(CliError);
    expect(() => parseArgs(['--group', '--name', 'x'], ['group', 'name'])).toThrow(/needs a value/);
    expect(() => parseArgs(['--group='], ['group'])).toThrow(/needs a value/);
  });
  it('fails on unknown flags', () => {
    expect(() => parseArgs(['--nope', 'x'], ['group'])).toThrow(/unknown option/);
  });
});

describe('validators', () => {
  it('accepts and rejects names, groups and display names', () => {
    expect(() => checkName('Card2')).not.toThrow();
    for (const bad of ['card', '1Card', 'Ca-rd', '', undefined]) expect(() => checkName(bad)).toThrow(CliError);
    expect(() => checkGroup("Data's & Stuff-2")).not.toThrow();
    for (const bad of ['', ' x', 'a/b', 'a"b', 'a`b', 'a\nb']) expect(() => checkGroup(bad)).toThrow(CliError);
    expect(() => checkDisplayName("Acme's UI")).not.toThrow();
    for (const bad of ['', 'a/b', 'a*/b', 'a{b', 'a"b']) expect(() => checkDisplayName(bad)).toThrow(CliError);
  });
});

describe('conflict detection', () => {
  let src;
  const put = (rel, text = '') => {
    mkdirSync(dirname(join(src, rel)), { recursive: true });
    writeFileSync(join(src, rel), text);
  };
  beforeEach(() => {
    src = mkdtempSync(join(tmpdir(), 'uulcs-lib-'));
  });
  afterEach(() => rmSync(src, { recursive: true, force: true }));

  it('finds an existing story title (compared as storybook ids) in any stories file', () => {
    put('components/Button.stories.tsx', `const meta = { title: "Acme/Primitives/Button", args: { title: 'x' } };`);
    expect(findStoryTitle(src, 'Acme/Primitives/Button')).toMatch(/Button\.stories\.tsx$/);
    expect(findStoryTitle(src, 'acme/primitives/button')).not.toBeNull();
    expect(findStoryTitle(src, 'Acme/Data/Button')).toBeNull();
  });

  it('finds a component file or folder anywhere in src', () => {
    put('components/Button.tsx');
    put('deep/er/Card/Card.tsx');
    expect(findComponentPath(src, 'Button')).toMatch(/Button\.tsx$/);
    expect(findComponentPath(src, 'Card')).toMatch(/Card$/);
    expect(findComponentPath(src, 'Badge')).toBeNull();
  });

  it('finds existing exports of every statement shape', () => {
    const idx = (text) => {
      put('index.ts', text);
      return findExport(join(src, 'index.ts'), 'Button');
    };
    expect(idx(`export { Button, type ButtonProps } from "./components/Button";`)).toMatch(/Button/);
    expect(idx(`export {\n  Foo,\n  Bar as Button,\n} from './x';`)).toMatch(/Bar as Button/);
    expect(idx(`export * from './components/Button/Button';`)).toMatch(/module path contains Button/);
    expect(idx(`export const Button = 1;`)).toMatch(/declaration/);
    expect(idx(`export function Button() {}`)).toMatch(/declaration/);
    expect(idx(`export * as Button from './x';`)).toMatch(/export \* as Button/);
    expect(idx(`// export { Button }\n/* export const Button */\nexport { Card } from './Card';`)).toBeNull();
    expect(idx(`export { ButtonGroup } from './g';\nexport const Buttons = 1;`)).toBeNull();
  });

  it('follows relative export * modules', () => {
    put('index.ts', `export * from './components/all';`);
    put('components/all.ts', `export { Button } from './b';`);
    expect(findExport(join(src, 'index.ts'), 'Button')).toMatch(/all\.ts/);
    expect(findExport(join(src, 'index.ts'), 'Card')).toBeNull();
  });

  it('returns null for a missing index', () => {
    expect(findExport(join(src, 'index.ts'), 'Button')).toBeNull();
  });
});
