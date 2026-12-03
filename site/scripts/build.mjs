// Builds the static site into site/dist.
//   node scripts/build.mjs           one build
//   node scripts/build.mjs --watch   rebuild on changes in src/, public/ and scripts/
//
// No bundler: HTML is assembled from src/*.html with a few generated fragments (dish sprite,
// tool matrix from src/data/tools.json, setup tabs), CSS is compiled with the Tailwind CLI,
// JS is copied as a plain ES module.
//
// Placeholders in the HTML:  {{VAR}}   <!--@fragment-->   <!--@dish:<id>:<classes>-->

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { markInner, markSvg } from './brand.mjs';
import { dishSprite, dish } from './dishes.mjs';
import { BASE, SITE_URL, REPO, DOCS, WW_SITE, NPM, MCPB, HOSTED, NAME } from './site-config.mjs';
import { shell, head, nav, footer, appSchema, highlight, abs } from './layout.mjs';
import { guidePages } from './pages.mjs';
import { esc } from './md.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = path.join(ROOT, 'src');
const PUB = path.join(ROOT, 'public');
const DIST = path.join(ROOT, 'dist');

export { BASE, SITE_URL, REPO, highlight };

/* ------------------------------------------------------------------ tool matrix */
// One square per MCP tool, grouped by annotation. Decorative; the counts are in the text.
function toolMatrix(data) {
  const order = ['read', 'write', 'destructive'];
  const tools = data.areas.flatMap((a) => a.tools).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return tools.map((t, i) => `<span class="cell cell-${t.kind}" style="--i:${i}" title="${esc(t.name)}"></span>`).join('');
}

/* ------------------------------------------------------------------ setup tabs */
const json = (v) => JSON.stringify(v, null, 2).replace(/\[\n\s*([^\[\]{}]*?)\n\s*\]/g, (m, inner) => `[${inner.replace(/\n\s*/g, ' ')}]`);
const entry = { command: 'npx', args: ['-y', 'unofficial-samsung-food-mcp'] };

export const CONFIGS = [
  {
    id: 'claude-code',
    label: 'Claude Code',
    where: 'One command. <code>--scope user</code> makes it available in every project.',
    lang: 'sh',
    code: `claude mcp add --scope user \\\n  samsung-food -- \\\n  npx -y unofficial-samsung-food-mcp`,
  },
  {
    id: 'claude-desktop',
    label: 'Claude Desktop',
    where: 'Settings → Developer → Edit Config. Restart Claude afterwards.',
    lang: 'json',
    code: json({ mcpServers: { 'samsung-food': entry } }),
  },
  {
    id: 'cursor',
    label: 'Cursor',
    where: '<code>~/.cursor/mcp.json</code>, or <code>.cursor/mcp.json</code> in a project.',
    lang: 'json',
    code: json({ mcpServers: { 'samsung-food': entry } }),
  },
  {
    id: 'vscode',
    label: 'VS Code',
    where: 'Command palette: MCP: Open User Configuration, or <code>.vscode/mcp.json</code>. Note the key <code>servers</code> and the <code>type</code>.',
    lang: 'json',
    code: json({ servers: { 'samsung-food': { type: 'stdio', ...entry } } }),
  },
  {
    id: 'terminal',
    label: 'Terminal',
    where: 'After <code>npm link</code> in the checkout, <code>sf</code> is on your path.',
    lang: 'sh',
    code: `sf whoami\nsf plan --days 7\nsf list recipe <recipeId>\nsf pantry add "chicken breast" --location freezer`,
  },
];

function setup() {
  const opts = CONFIGS.map(
    (c, i) => `<label class="opt relative shrink-0 px-3 py-3 text-[13.5px] font-medium whitespace-nowrap text-term-dim transition-colors hover:text-term-text has-checked:text-term-text has-checked:after:absolute has-checked:after:inset-x-3 has-checked:after:-bottom-px has-checked:after:h-[2px] has-checked:after:bg-saffron"><input class="sr-only" type="radio" name="client" value="${c.id}"${i === 0 ? ' checked' : ''}>${c.label}</label>`
  ).join('\n            ');
  const panels = CONFIGS.map(
    (c) => `<div data-panel="${c.id}">
            <p class="border-b border-term-line px-5 py-3 text-[13px] leading-relaxed text-term-dim [&_code]:text-term-text">${c.where}</p>
            <div class="relative">
              <button type="button" class="copy-btn" data-copy aria-label="Copy the ${c.label} snippet">Copy</button>
              <pre tabindex="0" class="code overflow-x-auto px-5 pt-4 pb-6 pr-20 max-sm:pt-14 max-sm:pr-5 max-sm:break-words max-sm:whitespace-pre-wrap" data-copy-src><code>${highlight(c.code, c.lang)}</code></pre>
            </div>
          </div>`
  ).join('\n          ');
  const css = CONFIGS.map((c) => `.rtabs:has([value="${c.id}"]:checked) [data-panel="${c.id}"]`).join(',\n');
  return { opts, panels, css: `<style>${css}{display:block}</style>` };
}

/* ------------------------------------------------------------------ FAQ */
// Same wording as docs/faq.md (shortened). Rendered as visible <details> and as FAQPage JSON-LD.
export const FAQ = [
  ['Is this the official Samsung Food or Whisk API?', 'No. Samsung Food has no public API. This is an independent open source project, not affiliated with, endorsed by or supported by Samsung or Whisk. It talks to the same private API as the web app, with your own session.'],
  ['Can I use Samsung Food in ChatGPT or Claude?', 'Yes. Add the MCP server to Claude Desktop, Claude Code, Cursor or VS Code, or connect ChatGPT and claude.ai to the hosted remote connector over OAuth. Your assistant can then plan your meals, fill the shopping list, import recipes and track your pantry.'],
  ['Can my Samsung Food account be banned?', 'Using the private API may violate Samsung Food’s Terms of Service, and Samsung could restrict an account for it. There is no guarantee either way. Use it at your own risk, ideally with an account you can afford to lose, and not for scraping or bulk automation.'],
  ['What does it do on my machine?', 'It runs as a local process, either the sf command or an MCP server that your AI client starts over stdio. It calls the same servers as the Samsung Food web app with your token and stores a few files in ~/.samsung-food. The stdio server opens no network port.'],
  ['Is there telemetry?', 'No. The code contains no analytics, tracking or reporting, and makes no network calls other than to app.samsungfood.com, cdn.whisk.com and login.whisk.com.'],
  ['Can the AI delete my data?', 'Write and destructive tools change your real account, including shared lists and meal plans. Every tool is annotated read-only, write or destructive in MCP, so clients that support approval prompts can ask before running them.'],
];

const faqHtml = () =>
  FAQ.map(([q, a]) => `<details class="group border-t border-line py-5 last:border-b"><summary class="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-[19px] font-semibold tracking-[-0.02em] sm:text-[21px]">${esc(q)}<span class="text-clay-ink transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary><p class="mt-3 max-w-[60ch] text-[15.5px] leading-relaxed text-ink-2">${esc(a)}</p></details>`).join('\n      ');

/* ------------------------------------------------------------------ build */
function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

const FONTS = [
  ['@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-400-normal.woff2', 'schibsted-400.woff2'],
  ['@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-600-normal.woff2', 'schibsted-600.woff2'],
  ['@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-700-normal.woff2', 'schibsted-700.woff2'],
  ['@fontsource/instrument-sans/files/instrument-sans-latin-400-normal.woff2', 'instrument-sans-400.woff2'],
  ['@fontsource/instrument-sans/files/instrument-sans-latin-500-normal.woff2', 'instrument-sans-500.woff2'],
  ['@fontsource/instrument-sans/files/instrument-sans-latin-600-normal.woff2', 'instrument-sans-600.woff2'],
  ['@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2', 'jetbrains-mono-400.woff2'],
  ['@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2', 'jetbrains-mono-500.woff2'],
];

/* ------------------------------------------------------------------ lastmod, llms.txt */
const REPO_ROOT = path.resolve(ROOT, '..');
/** Last commit date of the given files (repo-relative); today if any of them has uncommitted changes. */
function lastmod(files) {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const dirty = execFileSync('git', ['status', '--porcelain', '--', ...files], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
    if (dirty) return today;
    const d = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
    return d || today;
  } catch {
    return today;
  }
}

/* ------------------------------------------------------------------ old GitHub Pages address
   site/redirect/ is what the Pages workflow publishes at the old github.io address. 404.html and
   index.html forward any path with JS. For every page of this site there is also a real file, so
   the old URL answers 200 with a meta refresh and a canonical to the exact new URL (crawlers, no JS).
   Generated here, committed with the source; only rewritten when the content changes. */
const REDIRECT = path.join(ROOT, 'redirect');
function writeRedirects(pages) {
  for (const p of pages) {
    if (p.path === '/') continue;
    const to = abs(p.path);
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Moved to ${new URL(SITE_URL).hostname}</title>
  <link rel="canonical" href="${to}">
  <meta http-equiv="refresh" content="0; url=${to}">
  <style>body{font:16px/1.5 system-ui,sans-serif;margin:15vh auto;max-width:34rem;padding:0 1.25rem;color:#2b1a10}a{color:#9e4a08}</style>
  <script>location.replace('${to}' + location.search + location.hash)</script>
</head>
<body>
  <h1>This page has moved.</h1>
  <p>It is now at <a href="${to}">${to.replace('https://', '')}</a>.</p>
</body>
</html>
`;
    const file = path.join(REDIRECT, p.path, 'index.html');
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === html) continue;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
  }
}

function llmsTxt(pages, totals) {
  const line = (p) => `- [${p.title}](${abs(p.path)}): ${p.description}`;
  return `# ${NAME}

> Unofficial, open source (MIT) MCP server, CLI (\`sf\`) and local HTTP API for Samsung Food, formerly Whisk. It gives AI assistants such as ChatGPT, Claude, Cursor and VS Code ${totals.all} tools for the meal plan, weekly templates, shopping lists, recipes, collections, pantry and nutrition of the user's own Samsung Food account. Not affiliated with Samsung or Whisk; it uses a private, undocumented API and may violate Samsung Food's Terms of Service.

Install: \`npx unofficial-samsung-food-mcp setup\` (Node.js 20+). It logs in once through the browser and configures Claude Code, Claude Desktop, Cursor and VS Code. ChatGPT and claude.ai connect to a remote OAuth connector (hosted closed beta at ${HOSTED}/mcp, or self-hosted).

## Pages

${pages.map(line).join('\n')}

## Documentation (Markdown)

- [README](${REPO}/blob/main/README.md)
- [Tool reference](${DOCS}tools.md): every tool with parameters and example arguments
- [Getting started](${DOCS}getting-started.md)
- [MCP clients](${DOCS}mcp-clients.md)
- [Hosted connector](${DOCS}hosted.md)
- [Local HTTP API](${DOCS}http-api.md)
- [CLI reference](${DOCS}cli.md)
- [FAQ](${DOCS}faq.md)

## Optional

- [npm package](${NPM})
- [Source code](${REPO})
- [Unofficial WeightWatchers MCP](${WW_SITE}): sister project for WW points tracking
`;
}

export function build() {
  const t0 = Date.now();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  copyDir(PUB, DIST);
  fs.writeFileSync(path.join(DIST, 'favicon.svg'), markSvg());

  fs.mkdirSync(path.join(DIST, 'fonts'), { recursive: true });
  for (const [from, to] of FONTS) fs.copyFileSync(path.join(ROOT, 'node_modules', from), path.join(DIST, 'fonts', to));
  for (const f of fs.readdirSync(SRC)) if (f.endsWith('.js')) fs.copyFileSync(path.join(SRC, f), path.join(DIST, f));

  const data = JSON.parse(fs.readFileSync(path.join(SRC, 'data/tools.json'), 'utf8'));
  const { totals } = data;
  const build = Date.now().toString(36);
  const s = setup();
  const vars = { SITE_URL, BASE, REPO, DOCS, WW_SITE, MCPB, HOSTED, NPM, BUILD: build, TOTAL: totals.all, READ: totals.read, WRITE: totals.write, DESTRUCTIVE: totals.destructive };
  const fill = (html, name, fragments) => {
    html = html.replace(/<!--@dish:([\w-]+)\s+([^>]*?)-->/g, (m, id, cls) => dish(id, cls.trim()));
    html = html.replace(/<!--@([\w-]+)-->/g, (m, k) => fragments[k] ?? m);
    html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    const left = html.match(/\{\{\w+\}\}|<!--@[\w:-]+/);
    if (left) throw new Error(`${name}: unresolved placeholder ${left[0]}`);
    return html;
  };
  const pages = [];

  // Start page: hand-written body in src/index.html, shared head, nav and footer.
  const home = {
    path: '/',
    title: 'Samsung Food MCP server and API for ChatGPT, Claude and Cursor',
    description: 'Unofficial Samsung Food MCP server, CLI and local API (Whisk). Plan meals, fill the shopping list and track your pantry from ChatGPT, Claude or Cursor. Open source.',
    ogTitle: 'Samsung Food MCP server for ChatGPT and Claude',
    ogDescription: 'Tell your assistant what you feel like eating. Your Samsung Food week, shopping list and pantry follow. Unofficial, open source.',
    schema: appSchema(totals.all),
    sources: ['site/src/index.html'],
    extraHead: s.css,
  };
  home.lastmod = lastmod(home.sources);
  const homeHtml = fill(fs.readFileSync(path.join(SRC, 'index.html'), 'utf8'), 'index.html', {
    head: head(home, build),
    nav: nav('/'),
    footer: footer(totals),
    'dish-sprite': dishSprite(),
    'tool-matrix': toolMatrix(data),
    'setup-opts': s.opts,
    'setup-panels': s.panels,
    faq: faqHtml(),
    mark: markInner(),
  });
  fs.writeFileSync(path.join(DIST, 'index.html'), homeHtml);
  pages.push(home);

  // Guide pages.
  for (const page of guidePages(totals)) {
    page.lastmod = lastmod([...page.sources.map((f) => `docs/${f}`), 'site/scripts/pages.mjs']);
    const html = fill(shell(page, build, totals, page.render()), page.path, { mark: markInner() });
    const dir = path.join(DIST, page.path);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    pages.push(page);
  }

  // 404: noindex, same chrome.
  const nf = { path: '/404', title: `Not found · ${NAME}`, description: 'This page does not exist.', noindex: true };
  const nfBody = fill(fs.readFileSync(path.join(SRC, '404.html'), 'utf8'), '404.html', { mark: markInner() });
  fs.writeFileSync(path.join(DIST, '404.html'), shell(nf, build, totals, nfBody).replace(/ aria-current="page"/g, ''));

  // Sitemap with real modification dates, and llms.txt for language models.
  fs.writeFileSync(
    path.join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
      .map((p) => `  <url><loc>${abs(p.path)}</loc><lastmod>${p.lastmod}</lastmod></url>`)
      .join('\n')}\n</urlset>\n`
  );
  fs.writeFileSync(path.join(DIST, 'llms.txt'), llmsTxt(pages, totals));
  writeRedirects(pages);

  const tw = path.join(ROOT, 'node_modules/.bin/tailwindcss');
  execFileSync(tw, ['-i', path.join(SRC, 'styles.css'), '-o', path.join(DIST, 'site.css'), '--minify'], { stdio: ['ignore', 'ignore', 'inherit'], cwd: ROOT });
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
  console.log(`built site/dist in ${Date.now() - t0} ms`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  build();
  if (process.argv.includes('--watch')) {
    let timer;
    const again = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          build();
        } catch (e) {
          console.error(e.message);
        }
      }, 120);
    };
    for (const d of [SRC, PUB, path.join(ROOT, 'scripts')]) fs.watch(d, { recursive: true }, again);
    console.log('watching src/, public/ and scripts/ …');
  }
}
