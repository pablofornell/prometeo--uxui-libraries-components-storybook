#!/usr/bin/env node
// Usage: node scripts/new-component.mjs <id> <Name> [--group Primitives]
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, checkGroup, checkId, checkName, fail, findComponentPath, findExport, findStoryTitle, handleCliErrors, libDir,
  parseArgs, readJson, tsString, writeNew,
} from './lib.mjs';

handleCliErrors();

const { positional, options } = parseArgs(process.argv.slice(2), ['group']);
if (positional.length > 2) fail(`unexpected argument "${positional[2]}"`);
const [id, name] = positional;
checkId(id);
if (!existsSync(libDir(id))) fail(`libraries/${id} does not exist, run: npm run new:library -- ${id}`);
checkName(name);
const group = options.group ?? 'Primitives';
checkGroup(group);
const { displayName } = readJson(join(libDir(id), 'package.json')).uulcs ?? {};
const title = `${displayName ?? id}/${group}/${name}`;
const cls = `${id}-${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;

// Refuse (before writing anything) when the component would clash with existing code or stories.
const src = join(libDir(id), 'src');
const rel = (path) => path.slice(ROOT.length + 1);
const clashStory = findStoryTitle(src, title);
if (clashStory) fail(`story title "${title}" is already used in ${rel(clashStory)}; pick another name or --group`);
const clashPath = findComponentPath(src, name);
if (clashPath) fail(`${name} already exists in the library (${rel(clashPath)}); pick another name`);
const indexFile = join(src, 'index.ts');
const clashExport = findExport(indexFile, name);
if (clashExport) fail(`libraries/${id}/src/index.ts already exports ${name}: ${clashExport}`);

writeNew(join(libDir(id), 'src/components', name), {
  [`${name}.tsx`]: `import { splitProps, type JSX } from 'solid-js';
import './${name}.css';

export interface ${name}Props extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

export function ${name}(props: ${name}Props) {
  const [local, rest] = splitProps(props, ['variant', 'class']);
  return <button {...rest} class={\`${cls} ${cls}--\${local.variant ?? 'primary'} \${local.class ?? ''}\`} />;
}
`,
  [`${name}.css`]: `.${cls} {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font: inherit;
  cursor: pointer;
}

.${cls}--primary {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-fg);
}

.${cls}--secondary {
  background: var(--surface);
  color: var(--fg);
}
`,
  [`${name}.stories.tsx`]: `import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { ${name} } from './${name}';

const meta = {
  title: ${tsString(title)},
  component: ${name},
  tags: ['autodocs'],
  args: { children: '${name}' },
} satisfies Meta<typeof ${name}>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = { args: { variant: 'primary' } };

export const Secondary: Story = { args: { variant: 'secondary' } };
`,
});

const indexText = existsSync(indexFile) ? readFileSync(indexFile, 'utf8') : '';
const lead = indexText && !indexText.endsWith('\n') ? '\n' : '';
appendFileSync(indexFile, `${lead}export * from './components/${name}/${name}';\n`);
console.log(`updated libraries/${id}/src/index.ts`);
