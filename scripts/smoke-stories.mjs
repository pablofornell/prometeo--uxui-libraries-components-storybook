#!/usr/bin/env node
// Smoke test for every Storybook entry of a built storybook.
// Each page (story or docs, per theme) must load with no page or console errors,
// render its root, carry the expected data-theme and, for library entries, the lib-<id> class.
// Usage: node scripts/smoke-stories.mjs [--dir storybook-static] [--filter text] [--themes dark,light]
//                                       [--shots dir] [--concurrency 4]
// Exit codes: 0 all pages pass, 1 some page failed, 2 bad usage or unusable input.
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { performance } from 'node:perf_hooks';
import { chromium } from 'playwright';

const USAGE = 'usage: node scripts/smoke-stories.mjs [--dir storybook-static] [--filter text] ' +
  '[--themes dark,light] [--shots dir] [--concurrency 4]';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};
const IGNORED_CONSOLE = ['favicon', 'ResizeObserver loop'];
const LOAD_TIMEOUT_MS = 15000;
const SETTLE_MS = 300;
const PROGRESS_EVERY = 25;
const MAX_REPORT_LINES = 50;

function die(message) {
  console.error(`error: ${message}`);
  console.error(USAGE);
  process.exit(2);
}

function parseArgs(argv) {
  const opts = { dir: 'storybook-static', filter: '', themes: ['dark', 'light'], shots: null, concurrency: 4 };
  const value = (i, flag) => (argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? die(`${flag} needs a value`) : argv[i + 1]);
  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case '--dir': opts.dir = value(i++, '--dir'); break;
      case '--filter': opts.filter = value(i++, '--filter'); break;
      case '--themes':
        opts.themes = value(i++, '--themes').split(',').map((t) => t.trim()).filter(Boolean);
        if (opts.themes.length === 0) die('--themes needs at least one theme');
        break;
      case '--shots': opts.shots = value(i++, '--shots'); break;
      case '--concurrency':
        opts.concurrency = Number(value(i++, '--concurrency'));
        if (!Number.isInteger(opts.concurrency) || opts.concurrency < 1) die('--concurrency must be a positive integer');
        break;
      case '--help': case '-h': console.log(USAGE); process.exit(0); break;
      default: die(`unknown argument "${argv[i]}"`);
    }
  }
  return opts;
}

/** Static server for the built storybook; returns { server, url }. Port 0 = any free port. */
function serveDir(root) {
  const server = createServer((req, res) => {
    let file;
    try {
      file = join(root, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    const stream = createReadStream(file);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
  return new Promise((ok, bad) => {
    server.once('error', bad);
    server.listen(0, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

/** Storybook index v5 uses `entries`; older indexes used `stories`. */
function readEntries(dir) {
  const indexPath = join(dir, 'index.json');
  if (!existsSync(indexPath)) die(`${indexPath} not found, run: npm run build-storybook`);
  const index = JSON.parse(readFileSync(indexPath, 'utf8'));
  return Object.values(index.entries ?? index.stories ?? {}).filter((e) => e.type === 'story' || e.type === 'docs');
}

/** Check one page for one theme. Returns the list of failure reasons (empty = pass). */
async function checkPage(browser, base, entry, theme, shotsDir) {
  const reasons = [];
  const isDocs = entry.type === 'docs';
  const rootSel = isDocs ? '#storybook-docs' : '#storybook-root';
  const url = `${base}/iframe.html?id=${encodeURIComponent(entry.id)}&viewMode=${isDocs ? 'docs' : 'story'}` +
    `&globals=theme:${encodeURIComponent(theme)}`;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.on('pageerror', (err) => reasons.push(`page error: ${firstLine(err.message)}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (IGNORED_CONSOLE.some((s) => text.includes(s))) return;
    reasons.push(`console error: ${firstLine(text)}`);
  });
  try {
    try {
      await page.goto(url, { waitUntil: 'load', timeout: LOAD_TIMEOUT_MS });
      await page.waitForFunction(
        (sel) => (document.querySelector(sel)?.childNodes.length ?? 0) > 0,
        rootSel,
        { timeout: LOAD_TIMEOUT_MS },
      );
      await page.waitForTimeout(SETTLE_MS);
    } catch (err) {
      reasons.push(`not rendered: ${firstLine(err.message)}`);
    }
    const state = await page.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-theme'),
      classes: [...document.documentElement.classList],
    })).catch((err) => {
      reasons.push(`evaluate failed: ${firstLine(err.message)}`);
      return null;
    });
    if (state) {
      if (state.theme !== theme) reasons.push(`data-theme mismatch: expected "${theme}", got "${state.theme}"`);
      const lib = /\/libraries\/([^/]+)\//.exec(entry.importPath ?? '')?.[1];
      if (lib && !state.classes.includes(`lib-${lib}`)) reasons.push(`missing class lib-${lib} on <html>`);
    }
    if (shotsDir) {
      const name = `${entry.id}.${theme}`.replace(/[^a-zA-Z0-9._-]/g, '_');
      await page.screenshot({ path: join(shotsDir, `${name}.png`) }).catch(() => {});
    }
  } finally {
    await context.close();
  }
  return reasons;
}

function firstLine(text) {
  const line = String(text ?? '').split('\n')[0].trim();
  return line.length > 200 ? `${line.slice(0, 200)}...` : line;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const dir = resolve(opts.dir);
  const entries = readEntries(dir).filter((e) => e.id.includes(opts.filter));
  if (entries.length === 0) die(`no story or docs entries match filter "${opts.filter}" in ${dir}`);
  if (opts.shots) mkdirSync(resolve(opts.shots), { recursive: true });

  const jobs = entries.flatMap((entry) => opts.themes.map((theme) => ({ entry, theme })));
  const started = performance.now();
  const { server, url } = await serveDir(dir);
  const browser = await chromium.launch();
  const failures = []; // { label, reasons }
  let done = 0;
  let next = 0;

  console.log(`smoke: ${entries.length} entries x ${opts.themes.length} theme(s) = ${jobs.length} pages from ${dir}`);
  try {
    const worker = async () => {
      while (next < jobs.length) {
        const { entry, theme } = jobs[next++];
        const reasons = await checkPage(browser, url, entry, theme, opts.shots && resolve(opts.shots));
        if (reasons.length) failures.push({ label: `${entry.id} [${theme}]`, reasons });
        done++;
        if (done % PROGRESS_EVERY === 0 || done === jobs.length) {
          console.log(`progress: ${done}/${jobs.length} pages, ${failures.length} failing`);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(opts.concurrency, jobs.length) }, worker));
  } finally {
    await browser.close();
    server.close();
  }

  const elapsed = ((performance.now() - started) / 1000).toFixed(1);
  console.log(`\nsummary: ${jobs.length} pages, ${failures.length} failing, ${elapsed}s`);
  if (failures.length) {
    const groups = new Map();
    for (const f of failures) {
      for (const reason of f.reasons) {
        if (!groups.has(reason)) groups.set(reason, []);
        groups.get(reason).push(f.label);
      }
    }
    const lines = [];
    for (const [reason, labels] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
      lines.push(`${reason} (${labels.length})`);
      for (const label of labels) lines.push(`  ${label}`);
    }
    for (const line of lines.slice(0, MAX_REPORT_LINES)) console.log(line);
    if (lines.length > MAX_REPORT_LINES) console.log(`... ${lines.length - MAX_REPORT_LINES} more lines not shown`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`error: ${err.stack ?? err}`);
  process.exit(2);
});
