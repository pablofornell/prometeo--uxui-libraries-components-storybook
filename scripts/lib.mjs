// Shared helpers for the scaffold scripts. Plain Node, no dependencies.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const libDir = (id) => join(ROOT, 'libraries', id);

/** A usage or validation problem; `handleCliErrors` turns it into `error: ...` and exit code 1. */
export class CliError extends Error {}

export function fail(message) {
  throw new CliError(message);
}

/** Make an uncaught CliError print `error: <message>` and exit 1 (other errors keep Node's default). */
export function handleCliErrors() {
  process.on('uncaughtException', (err) => {
    if (err instanceof CliError) console.error(`error: ${err.message}`);
    else console.error(err);
    process.exit(1);
  });
}

/**
 * Split argv into positionals and `--flag value` / `--flag=value` options.
 * `allowed` lists the accepted flag names; an unknown flag or a flag without a value is an error.
 */
export function parseArgs(argv, allowed = []) {
  const positional = [];
  const options = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const flag = arg.slice(2, eq === -1 ? undefined : eq);
    if (!allowed.includes(flag)) fail(`unknown option "--${flag}"${allowed.length ? ` (accepted: ${allowed.map((f) => `--${f}`).join(', ')})` : ''}`);
    let value;
    if (eq !== -1) value = arg.slice(eq + 1);
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) value = argv[++i];
    if (value === undefined || value === '') fail(`option "--${flag}" needs a value`);
    options[flag] = value;
  }
  return { positional, options };
}

export function checkId(id) {
  if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) fail(`invalid library id "${id ?? ''}": use [a-z][a-z0-9-]*`);
}

export function checkName(name) {
  if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name)) fail(`invalid component name "${name ?? ''}": use PascalCase [A-Z][A-Za-z0-9]*`);
}

/** Story group (a segment of the Storybook title): letters, digits, spaces, `&`, `-`, `'`. */
export function checkGroup(group) {
  if (!/^[A-Za-z0-9][A-Za-z0-9 &'-]*$/.test(group) || group !== group.trim() || group.length > 40) {
    fail(`invalid group "${group}": use letters, digits, spaces, "&", "-" and "'" (max 40, starting with a letter or digit)`);
  }
}

/** Library display name (first segment of the Storybook title). */
export function checkDisplayName(name) {
  if (!/^[\p{L}\p{N}][\p{L}\p{N} &'._-]*$/u.test(name) || name !== name.trim() || name.length > 60) {
    fail(`invalid display name "${name}": use letters, digits, spaces, "&", "'", ".", "_" and "-" (max 60)`);
  }
}

/** Write files (path -> content) under `base`; refuses to overwrite anything. */
export function writeNew(base, files) {
  for (const rel of Object.keys(files)) {
    if (existsSync(join(base, rel))) fail(`${join(base, rel)} already exists, refusing to overwrite`);
  }
  for (const [rel, content] of Object.entries(files)) {
    const file = join(base, rel);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    console.log(`created ${file.slice(ROOT.length + 1)}`);
  }
}

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

export const titleCase = (id) =>
  id.split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

/** Quote a value as a TypeScript/JavaScript string literal. */
export const tsString = (value) => JSON.stringify(value);

// ---- conflict detection for new-component --------------------------------------------------------

/** All files under `dir` (recursive, skipping node_modules), with `dir` entries reported too. */
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const path = join(dir, entry.name);
    out.push({ path, name: entry.name, isDir: entry.isDirectory() });
    if (entry.isDirectory()) walk(path, out);
  }
  return out;
}

/** Storybook derives story ids from titles this way (lowercase, non-alphanumeric runs -> "-"). */
const sanitizeTitle = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Path of the first story file under `src` that declares `title` (compared as Storybook ids), else null. */
export function findStoryTitle(src, title) {
  const wanted = sanitizeTitle(title);
  for (const { path, name, isDir } of walk(src)) {
    if (isDir || !/\.stories\.[cm]?[jt]sx?$/.test(name)) continue;
    const text = readFileSync(path, 'utf8');
    for (const m of text.matchAll(/\btitle\s*:\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      if (sanitizeTitle(m[2]) === wanted) return path;
    }
  }
  return null;
}

/** Path of a file (`<Name>.*`) or folder (`<Name>`) named after the component anywhere under `src`, else null. */
export function findComponentPath(src, name) {
  const wanted = name.toLowerCase();
  for (const { path, name: base, isDir } of walk(src)) {
    const stem = isDir ? base : base.split('.')[0];
    if (stem.toLowerCase() === wanted) return path;
  }
  return null;
}

const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

function resolveModule(fromFile, spec) {
  if (!spec.startsWith('.')) return null;
  const base = resolve(dirname(fromFile), spec);
  const candidates = [base, ...['.ts', '.tsx', '.js', '.mjs'].map((e) => base + e), join(base, 'index.ts'), join(base, 'index.tsx')];
  return candidates.find((c) => /\.[cm]?[jt]sx?$/.test(c) && existsSync(c)) ?? null;
}

/**
 * Describe how `file` already exports `name` (direct export statement, `export { x as name }`,
 * or an `export *` whose module path/file contains it), else null. Follows relative `export *` modules.
 */
export function findExport(file, name, seen = new Set()) {
  if (seen.has(file) || !existsSync(file)) return null;
  seen.add(file);
  const text = stripComments(readFileSync(file, 'utf8'));
  const label = (what) => `${what} in ${file.startsWith(ROOT) ? file.slice(ROOT.length + 1) : file}`;

  for (const m of text.matchAll(/export\s+(?:type\s+)?\*\s*(?:as\s+(\w+)\s*)?from\s*(["'])(.+?)\2/g)) {
    const [, alias, , spec] = m;
    if (alias === name) return label(`"export * as ${name}"`);
    const segments = spec.split('/').filter((s) => s && s !== '.' && s !== '..').map((s) => s.replace(/\.[cm]?[jt]sx?$/, '').toLowerCase());
    if (segments.includes(name.toLowerCase())) return label(`"export * from ${spec}" (module path contains ${name})`);
    const target = resolveModule(file, spec);
    const nested = target && findExport(target, name, seen);
    if (nested) return nested;
  }
  for (const m of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const item of m[1].split(',')) {
      const parts = item.trim().replace(/^type\s+/, '').split(/\s+as\s+/);
      if (parts[parts.length - 1].trim() === name) return label(`"export { ${item.trim()} }"`);
    }
  }
  const decl = new RegExp(`export\\s+(?:declare\\s+)?(?:abstract\\s+)?(?:async\\s+)?(?:const|let|var|function\\*?|class|interface|type|enum|namespace)\\s+${name}\\b`);
  if (decl.test(text)) return label(`a declaration exporting ${name}`);
  return null;
}
