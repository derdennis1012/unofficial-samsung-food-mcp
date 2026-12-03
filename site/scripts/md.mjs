// A deliberately small Markdown renderer for the parts of docs/*.md the site reuses (tool
// descriptions, parameter tables, the FAQ). Handles: paragraphs, "- " lists, pipe tables,
// fenced code, **bold**, `code` and [links](href). Links into docs/ are mapped to the matching
// page on the site when there is one, otherwise to the file on GitHub.
import { REPO } from './site-config.mjs';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// docs file -> site page. Anchors are kept, the pages use the same ids as the docs.
const PAGE_FOR = {
  'faq.md': '/faq/',
  'tools.md': '/tools/',
  'http-api.md': '/http-api/',
  'mcp-clients.md': '/setup/',
  'getting-started.md': '/setup/',
  'claude-desktop.md': '/setup/claude/',
};

export function href(target, from = 'docs/') {
  if (/^(https?:|mailto:|#)/.test(target)) return target;
  const [file, hash] = target.split('#');
  if (from === 'docs/' && PAGE_FOR[file]) return PAGE_FOR[file] + (hash ? `#${hash}` : '');
  const clean = new URL(file, `https://x/${from}`).pathname.slice(1);
  return `${REPO}/blob/main/${clean}${hash ? `#${hash}` : ''}`;
}

/** Inline Markdown to HTML. Code spans are protected first so their content stays literal. */
export function inline(text, opts = {}) {
  const codes = [];
  let s = String(text).replace(/`([^`]+)`/g, (m, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, h) => `<a class="link" href="${esc(href(h.replace(/&amp;/g, '&'), opts.from))}">${t}</a>`)
    .replace(/&lt;(https?:\/\/[^&\s]+)&gt;/g, (m, u) => `<a class="link" href="${u}">${u.replace(/^https?:\/\//, '')}</a>`);
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${esc(codes[+i])}</code>`);
}

/** Plain text (for JSON-LD answers and meta descriptions). */
export const plain = (text) =>
  String(text)
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

function table(lines, opts) {
  const rows = lines.map((l) => l.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|')));
  const [head, , ...body] = rows;
  return `<div class="doc-table" tabindex="0"><table><thead><tr>${head.map((h) => `<th scope="col">${inline(h, opts)}</th>`).join('')}</tr></thead><tbody>${body
    .map((r) => `<tr>${r.map((c) => `<td>${inline(c, opts)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

/** Block Markdown to HTML. `code` renders fenced blocks (so callers can use the site's code style). */
export function blocks(md, opts = {}) {
  const out = [];
  const lines = md.replace(/\r/g, '').split('\n');
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('```')) {
      const lang = l.slice(3).trim();
      const buf = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) buf.push(lines[i]);
      i++;
      out.push(opts.code ? opts.code(buf.join('\n'), lang) : `<pre><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }
    if (l.startsWith('|')) {
      const buf = [];
      for (; i < lines.length && lines[i].startsWith('|'); i++) buf.push(lines[i]);
      out.push(table(buf, opts));
      continue;
    }
    if (/^- /.test(l)) {
      const items = [];
      for (; i < lines.length && (/^- /.test(lines[i]) || /^ {2,}\S/.test(lines[i])); i++) {
        if (/^- /.test(lines[i])) items.push(lines[i].slice(2));
        else items[items.length - 1] += ' ' + lines[i].trim();
      }
      out.push(`<ul>${items.map((t) => `<li>${inline(t, opts)}</li>`).join('')}</ul>`);
      continue;
    }
    if (l.startsWith('>')) {
      const buf = [];
      for (; i < lines.length && lines[i].startsWith('>'); i++) buf.push(lines[i].replace(/^>\s?/, ''));
      out.push(`<div class="note"><p>${inline(buf.join(' '), opts)}</p></div>`);
      continue;
    }
    const buf = [];
    for (; i < lines.length && lines[i].trim() && !/^(```|\||- |>|#)/.test(lines[i]); i++) buf.push(lines[i].trim());
    if (!buf.length) { i++; continue; }
    out.push(`<p>${inline(buf.join(' '), opts)}</p>`);
  }
  return out.join('\n');
}
