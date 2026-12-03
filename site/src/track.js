// Reach measurement for the project site (self-hosted Rybbit, no cookies, nothing personal).
// Events carry only coarse labels: which button, which section. Without Rybbit (local preview,
// Do Not Track, ad blocker, opt-out) this file does nothing.
//   data-track="name"   on any link or button names the event explicitly
// Everything else is recognised by where a link points.
const SISTER = 'ww-mcp.qadsoft.dev';

/** Rybbit loads after this file; wait up to ~10 s for it, then give up quietly. */
function track(name, props) {
  let tries = 0;
  const go = () => {
    if (window.__RYBBIT_OPTOUT__) return;
    if (window.rybbit?.event) {
      try {
        window.rybbit.event(name, props);
      } catch {}
      return;
    }
    if (++tries < 40) setTimeout(go, 250);
  };
  go();
}

const place = (el) => {
  const c = el.closest('[data-place]') ?? el.closest('header, footer, section[id]');
  return c ? (c.dataset.place ?? (c.id || c.tagName.toLowerCase())) : 'page';
};

document.addEventListener('click', (e) => {
  const el = e.target instanceof Element ? e.target : null;
  if (!el) return;
  const copy = el.closest('[data-copy]');
  if (copy) return track('copy_clicked', { what: (copy.getAttribute('aria-label') ?? 'code').replace(/^Copy (the )?/, '').toLowerCase(), place: place(copy) });
  const a = el.closest('a[href]');
  if (!a) return;
  const url = new URL(a.href, location.href);
  const named = a.dataset.track;
  if (named) return track(named, { place: place(a) });
  if (url.pathname.endsWith('.mcpb')) return track('mcpb_downloaded', { place: place(a) });
  if (url.hostname === SISTER) return track('sister_site_clicked', { place: place(a) });
  if (url.hostname === 'github.com') {
    if (url.pathname.includes('/unofficial-weightwatchers-mcp')) return track('sister_github_clicked', { place: place(a) });
    return track('github_clicked', { place: place(a) });
  }
  if (url.hostname === 'www.npmjs.com') return track('npm_clicked', { place: place(a) });
});

document.addEventListener('change', (e) => {
  const r = e.target instanceof Element ? e.target.closest('.rtabs input[name="client"]') : null;
  if (r && e.isTrusted) track('client_selected', { client: r.value });
});

// Opt-out link in the footer: only on request does the browser remember the decision (localStorage).
const KEY = 'disable-rybbit';
const sync = () => {
  let off = false;
  try {
    off = localStorage.getItem(KEY) === 'true';
  } catch {}
  if (off) window.__RYBBIT_OPTOUT__ = true;
  for (const b of document.querySelectorAll('[data-optout]')) b.textContent = off ? 'Measurement is off. Turn it on' : 'Turn measurement off';
};
sync();
document.addEventListener('click', (e) => {
  const b = e.target instanceof Element ? e.target.closest('[data-optout]') : null;
  if (!b) return;
  try {
    if (localStorage.getItem(KEY) === 'true') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'true');
  } catch {}
  sync();
});
