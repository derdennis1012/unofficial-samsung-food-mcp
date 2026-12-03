// Shared page chrome: <head> with per-page meta and structured data, navigation, breadcrumbs,
// footer, and the building blocks of the guide pages (sections, steps, code blocks, notes).
import fs from 'node:fs';
import { markInner, COLORS } from './brand.mjs';
import { esc } from './md.mjs';
import { BASE, SITE_URL, REPO, NPM, WW_SITE, ORG, NAME, RYBBIT_SITE_ID } from './site-config.mjs';

const VERSION = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;
export const abs = (p) => new URL(p.replace(/^\//, ''), SITE_URL).href;

/* ------------------------------------------------------------------ reach measurement */
/** Self-hosted Rybbit, no cookies. Loads only on the production host and never when the visitor
 *  sends Do Not Track / Global Privacy Control or has switched it off in the footer. The first
 *  block keeps Rybbit from storing a visitor id on the device. The path must match the CSP.
 *  The text is identical on every page, so one CSP hash covers all of them. */
export const rybbitSnippet = () => `<script>
    (function () {
      try {
        var o = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k) {
          if (typeof k === 'string' && /-visitor-id$/.test(k)) throw new DOMException('blocked', 'SecurityError');
          return o.apply(this, arguments);
        };
        localStorage.removeItem('rybbit-visitor-id');
      } catch (e) {}
      if (location.hostname !== '${new URL(SITE_URL).hostname}') return;
      var off = false;
      try { off = localStorage.getItem('disable-rybbit') === 'true'; } catch (e) {}
      if (off || navigator.globalPrivacyControl || navigator.doNotTrack === '1') { window.__RYBBIT_OPTOUT__ = true; return; }
      var s = document.createElement('script');
      s.src = 'https://t.qadsoft.dev/api/script.js?siteId=${RYBBIT_SITE_ID}';
      s.defer = true;
      document.head.appendChild(s);
    })();
  </script>`;

/* ------------------------------------------------------------------ structured data */
const ORG_ID = `${SITE_URL}#org`;
const SITE_ID = `${SITE_URL}#website`;
export const APP_ID = `${SITE_URL}#app`;

export function appSchema(totalTools) {
  return [
    {
      '@type': 'SoftwareApplication',
      '@id': APP_ID,
      name: NAME,
      alternateName: ['Samsung Food MCP server', 'Samsung Food MCP', 'sf'],
      description: `Unofficial MCP server, CLI and local HTTP API for Samsung Food (formerly Whisk) with ${totalTools} tools: meal plan, shopping list, recipes and pantry from ChatGPT, Claude, Cursor, VS Code or the terminal.`,
      applicationCategory: 'DeveloperApplication',
      applicationSubCategory: 'Model Context Protocol server',
      operatingSystem: 'macOS, Linux, Windows (Node.js 20 or newer)',
      softwareVersion: VERSION,
      url: SITE_URL,
      downloadUrl: NPM,
      installUrl: `${SITE_URL}setup/`,
      license: 'https://opensource.org/licenses/MIT',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      author: { '@type': 'Person', name: 'Dennis Bölling', url: 'https://github.com/derdennis1012' },
      publisher: { '@id': ORG_ID },
      sameAs: [REPO, NPM],
    },
    {
      '@type': 'SoftwareSourceCode',
      '@id': `${SITE_URL}#source`,
      name: 'unofficial-samsung-food-mcp',
      codeRepository: REPO,
      programmingLanguage: 'JavaScript',
      runtimePlatform: 'Node.js',
      license: 'https://opensource.org/licenses/MIT',
      targetProduct: { '@id': APP_ID },
      author: { '@type': 'Person', name: 'Dennis Bölling' },
    },
  ];
}

function graph(page) {
  const url = abs(page.path);
  const items = [
    { '@type': 'Organization', '@id': ORG_ID, name: ORG.name, url: ORG.url, logo: abs('/apple-touch-icon.png') },
    { '@type': 'WebSite', '@id': SITE_ID, url: SITE_URL, name: NAME, inLanguage: 'en', publisher: { '@id': ORG_ID } },
    {
      '@type': page.pageType ?? 'WebPage',
      '@id': url,
      url,
      name: page.title,
      description: page.description,
      inLanguage: 'en',
      isPartOf: { '@id': SITE_ID },
      ...(page.lastmod ? { dateModified: page.lastmod } : {}),
      ...(page.crumbs ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
      ...(page.about ? { about: { '@id': page.about } } : {}),
      ...(page.schemaExtra ?? {}),
    },
  ];
  if (page.crumbs) {
    const trail = [['Home', '/'], ...page.crumbs];
    items.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: trail.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p ?? page.path) })),
    });
  }
  items.push(...(page.schema ?? []));
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': items }).replace(/</g, '\\u003c')}</script>`;
}

/* ------------------------------------------------------------------ head */
export function head(page, build) {
  const url = abs(page.path);
  const ogTitle = page.ogTitle ?? page.title;
  const ogDesc = page.ogDescription ?? page.description;
  return `<meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}">
  ${page.noindex ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${url}">`}
  <meta name="theme-color" content="${COLORS.paper.toLowerCase()}">
  <meta name="author" content="Dennis Bölling">
  <meta property="og:type" content="${page.path === '/' ? 'website' : 'article'}">
  <meta property="og:site_name" content="${NAME}">
  <meta property="og:locale" content="en_US">
  <meta property="og:title" content="${esc(ogTitle)}">
  <meta property="og:description" content="${esc(ogDesc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE_URL}og.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Unofficial Samsung Food MCP: plan your week from your AI assistant">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(ogTitle)}">
  <meta name="twitter:description" content="${esc(ogDesc)}">
  <meta name="twitter:image" content="${SITE_URL}og.png">
  ${page.noindex ? '' : graph(page)}
  <link rel="icon" href="${BASE}favicon.svg" type="image/svg+xml">
  <link rel="icon" href="${BASE}favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="${BASE}apple-touch-icon.png">
  <link rel="alternate" type="text/plain" href="${BASE}llms.txt" title="llms.txt">
  <link rel="preload" href="${BASE}fonts/schibsted-600.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${BASE}fonts/instrument-sans-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${BASE}site.css?v=${build}">
  ${page.extraHead ?? ''}
  <script>document.documentElement.classList.add('js')</script>
  ${rybbitSnippet()}
  <script type="module" src="${BASE}main.js?v=${build}"></script>
  <script type="module" src="${BASE}track.js?v=${build}"></script>`;
}

/* ------------------------------------------------------------------ nav */
const NAV = [
  ['Setup', '/setup/'],
  ['Tools', '/tools/'],
  ['HTTP API', '/http-api/'],
  ['FAQ', '/faq/'],
];

const gh = (cls) => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>`;
export const githubIcon = gh;

const brand = (onDark = false) => `<a href="${BASE}" class="flex min-w-0 items-center gap-2.5" aria-label="${NAME}, home">
      <svg class="size-[26px] shrink-0" viewBox="0 0 32 32" aria-hidden="true">${onDark ? markInner({ tile: COLORS.paper, cell: COLORS.clayDeep }) : markInner()}</svg>
      <span class="font-display text-[15.5px] leading-none tracking-[-0.02em] whitespace-nowrap sm:text-[17px]"><span class="${onDark ? 'text-on-dark-2' : 'text-muted'}">unofficial</span> <span class="font-semibold">Samsung Food MCP</span></span>
    </a>`;

export function nav(current) {
  const cur = (p) => (current === p || (p !== '/' && current.startsWith(p)) ? ' aria-current="page"' : '');
  const cta = current === '/' ? '#setup' : '/setup/';
  return `<header class="sticky top-0 z-40 border-b border-transparent bg-paper/85 backdrop-blur-md transition-colors" data-nav>
  <nav class="wrap flex h-[64px] items-center gap-5" aria-label="Main">
    ${brand()}
    <ul class="nav-links ml-auto hidden items-center gap-7 text-[14.5px] text-ink-2 md:flex">
      ${NAV.map(([l, p]) => `<li><a href="${p}"${cur(p)}>${l}</a></li>`).join('\n      ')}
      <li><a href="${REPO}" class="inline-flex items-center gap-1.5">${gh('size-4')}GitHub</a></li>
    </ul>
    <a href="${cta}" data-track="setup_clicked" class="btn btn-primary !h-10 shrink-0 !px-4 !text-[14.5px] whitespace-nowrap max-sm:hidden md:ml-0 ml-auto">Set it up</a>
    <details class="menu relative ml-auto md:hidden" data-menu>
      <summary class="grid size-10 cursor-pointer list-none place-items-center rounded-[8px] border border-line-strong" aria-label="Menu"><svg class="size-[18px]" viewBox="0 0 18 18" aria-hidden="true"><path d="M2.5 5.5h13M2.5 12.5h13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></summary>
      <div class="menu-panel">
        <ul class="divide-y divide-line">
          ${NAV.map(([l, p]) => `<li><a class="flex items-center justify-between py-3.5" href="${p}"${cur(p)}>${l}<span aria-hidden="true" class="text-quiet">→</span></a></li>`).join('\n          ')}
          <li><a class="flex items-center justify-between py-3.5" href="${REPO}">GitHub<span aria-hidden="true" class="text-quiet">↗</span></a></li>
        </ul>
        <a href="${cta}" data-track="setup_clicked" class="btn btn-primary mt-3 w-full justify-center">Set it up</a>
      </div>
    </details>
  </nav>
</header>`;
}

/* ------------------------------------------------------------------ footer */
export function footer(totals) {
  const col = (title, links) => `<div>
      <p class="text-[12px] font-semibold tracking-[0.08em] text-on-dark-2 uppercase">${title}</p>
      <ul class="mt-4 space-y-2.5 text-[14.5px]">
        ${links.map(([l, h, extra = '']) => `<li><a class="hover:underline" href="${h}"${extra}>${l}</a></li>`).join('\n        ')}
      </ul>
    </div>`;
  return `<footer class="bg-clay-deep text-on-dark">
  <div class="wrap grid grid-cols-2 gap-x-8 gap-y-10 pt-16 pb-12 lg:grid-cols-12">
    <div class="col-span-2 lg:col-span-4">
      ${brand(true)}
      <p class="mt-5 max-w-[26rem] text-[14px] leading-relaxed text-on-dark-2">MCP server, CLI and local API for Samsung Food. MIT licensed; the license covers this code only and grants no rights to Samsung Food, its API, data or trademarks.</p>
      <p class="mt-3 max-w-[26rem] text-[13px] leading-relaxed text-on-dark-2">This site counts visits with a self-hosted Rybbit: no cookies, no IP address stored, nothing that identifies you. <button type="button" class="underline hover:text-on-dark" data-optout>Turn measurement off</button></p>
    </div>
    <div class="lg:col-span-2">${col('Set up', [['Claude', '/setup/claude/'], ['ChatGPT', '/setup/chatgpt/'], ['Cursor and VS Code', '/setup/cursor/'], ['All clients', '/setup/']])}</div>
    <div class="lg:col-span-2">${col('Reference', [[`All ${totals.all} tools`, '/tools/'], ['HTTP API', '/http-api/'], ['Home Assistant', '/http-api/#home-assistant'], ['n8n', '/http-api/#n8n'], ['FAQ', '/faq/']])}</div>
    <div class="lg:col-span-2">${col('Project', [['GitHub', REPO], ['npm', NPM], ['Changelog', `${REPO}/blob/main/CHANGELOG.md`], ['Security', `${REPO}/blob/main/SECURITY.md`], ['Contributing', `${REPO}/blob/main/CONTRIBUTING.md`]])}</div>
    <div class="col-span-2 sm:col-span-1 lg:col-span-2">
      <p class="text-[12px] font-semibold tracking-[0.08em] text-on-dark-2 uppercase">More from QAD Soft</p>
      <p class="mt-4 text-[14.5px]"><a class="hover:underline" href="${WW_SITE}" data-track="sister_site_clicked">WeightWatchers MCP</a></p>
      <p class="mt-1 text-[13px] leading-relaxed text-on-dark-2">The points side: log the recipes you plan here in WW.</p>
    </div>
  </div>
  <div class="wrap">
    <div class="flex flex-col gap-2 border-t border-white/10 py-6 text-[13px] text-on-dark-2 lg:flex-row lg:items-center lg:justify-between">
      <p>Unofficial. Not affiliated with Samsung or Whisk. “Samsung Food” is a trademark of its owner.</p>
      <p>Made by Dennis Bölling · <a class="underline hover:text-on-dark" href="${ORG.url}/projects/samsung-food-mcp">${ORG.name}</a> · <a class="underline hover:text-on-dark" href="https://buymeacoffee.com/qadsoft" rel="noopener">Buy me a coffee</a></p>
    </div>
  </div>
</footer>`;
}

/* ------------------------------------------------------------------ guide page building blocks */
export function highlight(code, lang) {
  const e = esc(code);
  if (lang === 'sh' || lang === 'bash') {
    return e
      .split('\n')
      .map((l) => {
        const c = l.match(/^(.*?)(\s+#\s.*)$/);
        const [body, comment] = c ? [c[1], c[2]] : [l, ''];
        const h = body
          .replace(/(\s)(--?[\w-]+)/g, '$1<span class="tok-k">$2</span>')
          .replace(/^(\s*)(claude|sf|node|curl|git|npm|npx|docker|cp|cat|chmod|export|sf-host)\b/, '$1<span class="tok-s">$2</span>')
          .replace(/(&quot;[^&]*?&quot;)/g, '<span class="tok-a">$1</span>');
        return h + (comment ? `<span class="tok-c">${comment}</span>` : '');
      })
      .join('\n');
  }
  if (lang === 'json') {
    return e
      .replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="tok-k">$1</span>$2')
      .replace(/(:\s*|\[\s*|,\s*)(&quot;[^&]*?&quot;)/g, '$1<span class="tok-s">$2</span>')
      .replace(/([{}[\]])/g, '<span class="tok-p">$1</span>');
  }
  if (lang === 'yaml') {
    return e
      .split('\n')
      .map((l) => l.replace(/^(\s*)([\w-]+)(:)/, '$1<span class="tok-k">$2</span>$3').replace(/(&quot;[^&]*?&quot;|'[^']*')/g, '<span class="tok-s">$1</span>'))
      .join('\n');
  }
  return e;
}

const LANG_LABEL = { sh: 'Terminal', bash: 'Terminal', json: 'JSON', yaml: 'YAML', http: 'HTTP', '': 'Text' };

/** Dark code block with a label bar and a copy button. Works without JS (no button then). */
export function code(src, lang = 'sh', label) {
  const name = label ?? LANG_LABEL[lang] ?? lang.toUpperCase();
  return `<figure class="codeblock" data-copy-root>
  <figcaption class="flex h-10 items-center justify-between gap-3 border-b border-term-line pr-2 pl-4"><span class="min-w-0 truncate font-mono text-[12px] text-term-dim">${name}</span><button type="button" class="copy-btn !static" data-copy aria-label="Copy: ${esc(name)}">Copy</button></figcaption>
  <pre tabindex="0" class="code overflow-x-auto px-4 py-4 sm:px-5" data-copy-src><code>${highlight(src.replace(/\n+$/, ''), lang)}</code></pre>
</figure>`;
}

export const steps = (items) =>
  `<ol class="steps">${items.map((s, i) => `<li><span class="steps-n" aria-hidden="true">${i + 1}</span><div>${s}</div></li>`).join('')}</ol>`;

export const note = (html, tone = 'warn') => `<div class="note note-${tone}">${html}</div>`;

export const section = (id, title, html) => `<section id="${id}" class="doc-sec" aria-labelledby="${id}-t"><h2 id="${id}-t">${title}</h2>${html}</section>`;

/** Visible breadcrumb trail; the BreadcrumbList JSON-LD comes from head(). */
export function crumbs(trail) {
  const all = [['Home', '/'], ...trail];
  return `<nav aria-label="Breadcrumb" class="text-[13.5px] text-muted"><ol class="flex flex-wrap items-center gap-x-2 gap-y-1">${all
    .map(([l, p], i) => (i === all.length - 1 ? `<li aria-current="page" class="text-ink-2">${l}</li>` : `<li><a class="hover:text-ink" href="${p}">${l}</a></li><li aria-hidden="true" class="text-line-strong">/</li>`))
    .join('')}</ol></nav>`;
}

/** Row of sibling links (setup guides). */
export function switcher(items, current) {
  return `<nav class="border-y border-line" aria-label="${esc(items.label)}"><ul class="wrap switcher">${items.links
    .map(([l, p]) => `<li><a href="${p}"${p === current ? ' aria-current="page"' : ''}>${l}</a></li>`)
    .join('')}</ul></nav>`;
}

/** A guide page: hero, optional switcher, sticky table of contents, sections. */
export function guide({ page, kicker, h1, lede, actions = '', aside = '', sub = '', sections }) {
  const toc = sections.map((s) => `<li><a href="#${s.id}">${s.toc ?? s.title}</a></li>`).join('');
  return `<main id="main">
<div class="wrap pt-8 pb-12 sm:pt-12 sm:pb-16">
  ${crumbs(page.crumbs)}
  <div class="mt-10 grid gap-10 lg:grid-cols-12 lg:items-end">
    <div class="lg:col-span-8">
      ${kicker ? `<p class="kicker">${kicker}</p>` : ''}
      <h1 class="display mt-4 max-w-[17ch] text-[40px] sm:text-[56px] lg:text-[68px]">${h1}</h1>
      <p class="lede mt-6 max-w-[42rem]">${lede}</p>
      ${actions ? `<div class="mt-8 flex flex-wrap items-center gap-3">${actions}</div>` : ''}
    </div>
    ${aside ? `<div class="lg:col-span-4">${aside}</div>` : ''}
  </div>
</div>
${sub}
<div class="wrap grid gap-12 pt-12 pb-24 sm:pt-16 lg:grid-cols-12 lg:gap-10">
  <aside class="hidden lg:col-span-3 lg:block">
    <nav class="toc sticky top-24" aria-label="On this page"><p>On this page</p><ol>${toc}</ol></nav>
  </aside>
  <article class="doc min-w-0 lg:col-span-8 lg:col-start-5">
    ${sections.map((s) => section(s.id, s.title, s.html)).join('\n')}
  </article>
</div>
</main>`;
}

export function shell(page, build, totals, body, { sprite = '' } = {}) {
  return `<!doctype html>
<html lang="en">
<head>
  ${head(page, build)}
</head>
<body>
${sprite}
<a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Skip to content</a>
${nav(page.path)}
${body}
${footer(totals)}
</body>
</html>
`;
}
