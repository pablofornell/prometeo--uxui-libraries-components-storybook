#!/usr/bin/env node
// Usage: node scripts/new-library.mjs <id> [--name "Display Name"]
import { existsSync } from 'node:fs';
import { checkDisplayName, checkId, fail, handleCliErrors, libDir, parseArgs, titleCase, tsString, writeNew } from './lib.mjs';

handleCliErrors();

const { positional, options } = parseArgs(process.argv.slice(2), ['name']);
if (positional.length > 1) fail(`unexpected argument "${positional[1]}"`);
const [id] = positional;
checkId(id);
if (existsSync(libDir(id))) fail(`libraries/${id} already exists, refusing to overwrite`);
const name = options.name ?? titleCase(id);
checkDisplayName(name);

const manifest = {
  name: `@uulcs/${id}`,
  version: '0.1.0',
  private: true,
  type: 'module',
  description: `${name} component library.`,
  main: 'src/index.ts',
  uulcs: {
    displayName: name,
    source: { repo: '', path: '', commit: '' },
    framework: 'solid',
    originalFramework: 'solid',
    accent: '#6c8cff',
  },
};

writeNew(libDir(id), {
  'package.json': JSON.stringify(manifest, null, 2) + '\n',
  'README.md': `# ${name}

Component library \`@uulcs/${id}\`, documented in Storybook.

- Components: \`src/components/<Name>/\` (\`<Name>.tsx\`, \`<Name>.css\`, \`<Name>.stories.tsx\`)
- Theme tokens: \`src/theme/index.css\` (loaded by Storybook automatically, scoped to \`html.lib-${id}\`)
- Docs: \`docs/*.mdx\`

Add a component: \`npm run new:component -- ${id} <Name>\`
`,
  'src/index.ts': `// Public entry of ${name}. \`npm run new:component\` appends one export per component.\n`,
  'src/theme/index.css': `/* ${name} theme tokens. Storybook scopes this file to html.lib-${id} automatically. */

:root[data-theme="dark"] {
  --bg: #14161a;
  --surface: #1c1f25;
  --fg: #e6e8eb;
  --muted: #9aa0a8;
  --border: #2d323a;
  --accent: #6c8cff;
  --accent-fg: #0b0d12;
}

:root[data-theme="light"] {
  --bg: #ffffff;
  --surface: #f4f5f7;
  --fg: #16181d;
  --muted: #5d6470;
  --border: #d5d9df;
  --accent: #3b5bdb;
  --accent-fg: #ffffff;
}

body {
  background: var(--bg);
  color: var(--fg);
  font-family: system-ui, sans-serif;
}
`,
  'docs/Overview.mdx': `import { Meta } from '@storybook/addon-docs/blocks';

<Meta title="${name.replaceAll('&', '&amp;')}/Overview" />

# {${tsString(name)}}

Overview of the \`@uulcs/${id}\` library. Describe its purpose, theme tokens and component groups here.
`,
});
console.log(`\nNext: npm install   (registers @uulcs/${id} in package-lock.json; \`npm ci\` fails without it)`);
console.log(`      npm run new:component -- ${id} Button`);
