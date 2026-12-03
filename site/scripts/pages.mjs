// The guide pages. Every fact here comes from docs/ in this repository (getting-started.md,
// mcp-clients.md, claude-desktop.md, hosted.md, http-api.md, faq.md, tools.md); when the docs
// change, change this file with them. Tool data is parsed from the generated docs/tools.md.
import fs from 'node:fs';
import { blocks, inline, plain, esc } from './md.mjs';
import { code, steps, note, guide, switcher, githubIcon, APP_ID } from './layout.mjs';
import { REPO, DOCS, MCPB, HOSTED, WW_SITE } from './site-config.mjs';

const DOCS_DIR = new URL('../../docs/', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, DOCS_DIR), 'utf8');

const NPX = 'npx unofficial-samsung-food-mcp setup';
const entry = { command: 'npx', args: ['-y', 'unofficial-samsung-food-mcp'] };
const json = (v) => JSON.stringify(v, null, 2).replace(/\[\n\s*([^[\]{}]*?)\n\s*\]/g, (m, inner) => `[${inner.replace(/\n\s*/g, ' ')}]`);
const c = (s) => `<code>${esc(s)}</code>`;
const ext = (label, href) => `<a class="link" href="${href}">${label}</a>`;
const btnGh = (label = 'Source on GitHub', href = REPO) => `<a href="${href}" class="btn btn-quiet">${githubIcon('size-[18px]')}${label}</a>`;
const unofficial = note(
  `<p><strong>Unofficial.</strong> Not affiliated with Samsung or Whisk. It uses a private, undocumented API that can change at any time, and using it may violate Samsung Food’s Terms of Service. Write tools change your real account, including shared lists and meal plans. <a class="link" href="/faq/#is-it-allowed-can-my-account-be-banned">Read the FAQ</a> before you use it on an account you care about.</p>`,
  'warn'
);

const SETUP_LINKS = {
  label: 'Setup guides',
  links: [
    ['All clients', '/setup/'],
    ['Claude', '/setup/claude/'],
    ['ChatGPT', '/setup/chatgpt/'],
    ['Cursor and VS Code', '/setup/cursor/'],
    ['HTTP API', '/http-api/'],
  ],
};

/** Key facts next to the page title: short label, short value. */
const facts = (rows) => `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

const related = (items) =>
  `<ul class="related">${items.map(([t, h, d]) => `<li><a href="${h}"><span class="related-t">${t}</span><span class="related-d">${d}</span><span class="related-a" aria-hidden="true">→</span></a></li>`).join('')}</ul>`;

/* ================================================================== /setup/ */
const setupIndex = {
  path: '/setup/',
  title: 'Set up the Samsung Food MCP server: one command for Claude, Cursor and VS Code',
  description: 'Install the unofficial Samsung Food MCP server with one npx command. It logs you in once in the browser and configures Claude Code, Claude Desktop, Cursor and VS Code.',
  crumbs: [['Setup']],
  sources: ['getting-started.md', 'mcp-clients.md'],
  render: () =>
    guide({
      page: setupIndex,
      kicker: 'Setup',
      h1: 'Set up Samsung Food MCP in one command.',
      lede: 'One command logs you in to Samsung Food once and adds the MCP server to the AI clients it finds on your machine. No install step, no config files to edit by hand.',
      actions: `<a href="#one-command" class="btn btn-primary">Run the setup <span class="arr" aria-hidden="true">→</span></a>${btnGh()}`,
      aside: facts([['Command', `<code>npx unofficial-samsung-food-mcp setup</code>`], ['Needs', 'Node.js 20 or newer, a Samsung Food account'], ['Configures', 'Claude Code, Claude Desktop, Cursor, VS Code'], ['Login', 'Once, in your browser; renews itself'], ['Cost', 'Free, MIT licensed']]),
      sub: switcher(SETUP_LINKS, '/setup/'),
      sections: [
        {
          id: 'requirements',
          title: 'What you need',
          html: `<ul><li>Node.js 20 or newer.</li><li>A Samsung Food account. Any login method works: Google, Apple or e-mail.</li><li>A desktop browser for the one-time login.</li></ul>${unofficial}`,
        },
        {
          id: 'one-command',
          title: 'Run the setup',
          html: `${code(NPX)}
${steps([
  'It checks Node and whether you are logged in. If not, a login page opens in your browser and the terminal shows <em>Connected as &lt;your name&gt;</em>.',
  'It lists the MCP clients it finds (Claude Code, Claude Desktop, Cursor, VS Code) and asks which to configure; Enter takes all. Config files are backed up first, and only the <code>samsung-food</code> entry is touched. For VS Code it prints the snippet.',
  'Restart the client and ask: “What’s on my meal plan this week?”',
])}
<p>${c('--dry-run')} shows what would happen without writing anything, ${c('--yes')} skips the question (for scripts), ${c('--remove')} takes the entries out again.</p>`,
        },
        {
          id: 'login',
          title: 'How the login works',
          html: `<p>Samsung Food has no OAuth and no API keys, and it signs users in on a separate domain with a captcha and social logins. So the tool takes over the session of your browser instead, which works with every login method.</p>
${steps([
  'A small page opens on your own computer (<code>http://127.0.0.1:&lt;random port&gt;</code>, only for this login). Drag its button <strong>Send to sf login</strong> to your bookmarks bar.',
  'Open <a class="link" href="https://app.samsungfood.com">app.samsungfood.com</a> in the same browser and log in.',
  'Click the bookmark there. The page checks the session with Samsung Food and shows “Connected as &lt;your name&gt;”.',
])}
<p>The button carries a one-time code that expires after 10 minutes and reads only the <code>whisk.USER_TOKEN</code> cookie. The session is stored in <code>~/.samsung-food/auth.json</code> with mode 600.</p>
${note('<p><strong>Treat the session like a password.</strong> Anyone who has it can read and change everything in your Samsung Food account until it expires. Do not paste it into issues, shared documents or chats you do not control.</p>', 'info')}
<p>Sessions last 14 days and renew themselves while you use the tools. After a longer break, run the login again. Without a browser on the machine (SSH, containers), paste the session in the terminal:</p>
${code('sf login --paste      # paste, then Ctrl-D\nsf status             # token, expiry, days left')}`,
        },
        {
          id: 'clients',
          title: 'Pick your client',
          html: `<p>The setup covers the common clients. These guides show the manual way and the details per client.</p>
${related([
  ['Claude', '/setup/claude/', 'Claude Desktop extension, Claude Code, and claude.ai through the hosted connector.'],
  ['ChatGPT', '/setup/chatgpt/', 'Remote MCP connector with OAuth. Closed beta, or host your own.'],
  ['Cursor and VS Code', '/setup/cursor/', 'mcp.json for Cursor, .vscode/mcp.json for VS Code agent mode.'],
  ['HTTP API', '/http-api/', 'A local REST API with OpenAPI for Home Assistant, n8n and Shortcuts.'],
])}
<p>Any other MCP client: run <code>npx -y unofficial-samsung-food-mcp</code> and speak MCP over stdio. The server reports itself as <code>samsung-food</code> and offers tools only. Details in ${ext('docs/mcp-clients.md', `${DOCS}mcp-clients.md`)}.</p>`,
        },
        {
          id: 'first-commands',
          title: 'First commands in the terminal',
          html: `<p>The same package has a CLI, <code>sf</code>. After <code>npm link</code> in a checkout (or a global install) it is on your path:</p>
${code(`sf whoami                 # check the account
sf plan --days 7          # meal plan for the next week
sf list                   # shopping list
sf pantry                 # pantry by storage location
sf search "pumpkin soup"  # your own saved recipes
sf discover --limit 10    # suggestions from the catalog`)}
<p>Commands that delete or overwrite data ask for confirmation first. All commands are in the ${ext('CLI reference', `${DOCS}cli.md`)}; when something fails, see ${ext('troubleshooting', `${DOCS}troubleshooting.md`)}.</p>`,
        },
      ],
    }),
};

/* ================================================================== /setup/claude/ */
const claude = {
  path: '/setup/claude/',
  title: 'Samsung Food in Claude: MCP setup for Claude Desktop, Claude Code and claude.ai',
  description: 'Connect Samsung Food to Claude. One-click Claude Desktop extension, one command for Claude Code, or the hosted connector for claude.ai on web and mobile. Unofficial, open source.',
  crumbs: [['Setup', '/setup/'], ['Claude']],
  sources: ['claude-desktop.md', 'mcp-clients.md', 'hosted.md'],
  render: () =>
    guide({
      page: claude,
      kicker: 'Setup · Claude',
      h1: 'Samsung Food in Claude.',
      lede: 'Ask Claude to plan your week, fill the shopping list or use up what is in the fridge. Three ways in: the Desktop extension, Claude Code, or the hosted connector for claude.ai.',
      actions: `<a href="${MCPB}" class="btn btn-primary">Download the Desktop extension</a><a href="#claude-code" class="btn btn-quiet">Claude Code</a>`,
      aside: facts([['Claude Desktop', 'One-click extension (.mcpb)'], ['Claude Code', 'One command, stdio'], ['claude.ai', 'Hosted connector, closed beta'], ['Login', 'Bookmark button on app.samsungfood.com'], ['Approvals', 'Every tool flagged read, write or destructive']]),
      sub: switcher(SETUP_LINKS, '/setup/claude/'),
      sections: [
        {
          id: 'claude-desktop',
          title: 'Claude Desktop, one click',
          html: `<p>The release includes <code>unofficial-samsung-food-mcp.mcpb</code>, an MCP Bundle that Claude Desktop installs with one click and runs with its built-in Node.js. No terminal needed.</p>
${steps([
  `<a class="link" href="${MCPB}">Download the extension</a>, then open the file or drag it into Claude Desktop (Settings, Extensions).`,
  'Review the details and click Install.',
  'Ask Claude: “Log in to Samsung Food”. Claude calls <code>auth_login_browser</code>, and a page on <code>127.0.0.1</code> opens in your browser. Follow the steps there while logged in to app.samsungfood.com.',
  'Claude checks the result with <code>auth_status</code>. The session is stored in <code>~/.samsung-food/auth.json</code> (mode 600) and renews itself.',
])}
${note('<p>Do not paste the session token into the chat; use the login page. Whatever you paste into a chat passes through the AI client and the model provider.</p>', 'info')}`,
        },
        {
          id: 'claude-desktop-config',
          title: 'Claude Desktop, by hand',
          html: `<p>Or run <code>${NPX}</code>, which writes this entry for you. To edit it yourself: in Claude, Settings, Developer, Edit Config. Then quit and restart Claude Desktop completely.</p>
${code(json({ mcpServers: { 'samsung-food': entry } }), 'json', 'claude_desktop_config.json')}
<div class="doc-table" tabindex="0"><table><thead><tr><th scope="col">System</th><th scope="col">Config file</th></tr></thead><tbody>
<tr><td>macOS</td><td><code>~/Library/Application Support/Claude/claude_desktop_config.json</code></td></tr>
<tr><td>Windows</td><td><code>%APPDATA%\\Claude\\claude_desktop_config.json</code></td></tr>
<tr><td>Linux</td><td><code>~/.config/Claude/claude_desktop_config.json</code></td></tr></tbody></table></div>
<p>On Windows, if Claude cannot launch <code>npx</code> directly, use <code>"command": "cmd"</code> with <code>"args": ["/c", "npx", "-y", "unofficial-samsung-food-mcp"]</code>. Log in first with the setup command or <code>sf login</code>.</p>`,
        },
        {
          id: 'claude-code',
          title: 'Claude Code',
          html: `<p>One command. <code>--scope user</code> makes the server available in every project; the default scope is this project only, <code>--scope project</code> writes a shared <code>.mcp.json</code>.</p>
${code('claude mcp add --scope user samsung-food -- \\\n  npx -y unofficial-samsung-food-mcp')}
<p>Check it with <code>claude mcp list</code> (shows <em>Connected</em>), remove it with <code>claude mcp remove samsung-food</code>. To set the locale, add <code>-e SAMSUNG_FOOD_LOCALE=de-DE</code> after the name.</p>`,
        },
        {
          id: 'claude-ai',
          title: 'claude.ai on web and mobile',
          html: `<p>claude.ai cannot start local programs, so it connects to a remote MCP server over OAuth. QAD Soft runs one as a <strong>closed beta</strong> at <code>${HOSTED.replace('https://', '')}</code> (invite codes). Anyone can also run their own instance from this repository.</p>
${steps([
  '<strong>Customize &gt; Connectors</strong>, <strong>Add</strong>, <strong>Add custom connector</strong>.',
  `Name <code>Samsung Food</code>, MCP URL <code>${HOSTED}/mcp</code>, <strong>Continue</strong>.`,
  'Keep the detected settings (authentication <strong>Sign in now</strong>; both OAuth client options work), <strong>Add</strong>, then <strong>Connect</strong>.',
  'Follow the consent page: one bookmark button on app.samsungfood.com hands over your session. In a chat, turn the connector on under <strong>+ &gt; Connectors</strong>.',
])}
<p>Free plans allow one custom connector. On Team and Enterprise plans an Owner adds it under Organization settings, Connectors, and members connect under Customize, Connectors. Menu labels change often; Anthropic’s guide ${ext('Add a connector that isn’t in the directory', 'https://claude.com/docs/connectors/custom/add-unlisted')} is the reference.</p>
<p>Claude Code can use the same remote connector instead of the local server:</p>
${code(`claude mcp add --transport http samsung-food ${HOSTED}/mcp`)}
<p>Then run <code>/mcp</code> in Claude Code to sign in. More about the consent page, stored data and disconnecting: <a class="link" href="/setup/chatgpt/#what-the-connector-stores">what the connector stores</a>.</p>`,
        },
        {
          id: 'permissions',
          title: 'Approvals before changes',
          html: `<p>Every tool is annotated read-only, write or destructive (${c('readOnlyHint')}, ${c('destructiveHint')}), so Claude can run lookups freely and ask before anything in your account changes. The <a class="link" href="/tools/">tool reference</a> shows the flag of each tool.</p>
<p>Things to ask once it is connected:</p>
<ul><li>“Plan dinners for the next seven days from my saved recipes. Use up the spinach first.”</li><li>“What’s for dinner tonight? Add whatever is missing to my shopping list.”</li><li>“What in my pantry expires this week?”</li></ul>
<p>Counting points as well? <a class="link" href="${WW_SITE}" data-track="sister_site_clicked">Unofficial WeightWatchers MCP</a> runs next to it in the same Claude.</p>`,
        },
      ],
    }),
};

/* ================================================================== /setup/chatgpt/ */
const chatgpt = {
  path: '/setup/chatgpt/',
  title: 'Samsung Food in ChatGPT: remote MCP connector with OAuth',
  description: 'Use Samsung Food in ChatGPT through a remote MCP connector: meal plan, shopping list, recipes and pantry. Hosted closed beta at food-mcp.qadsoft.dev, or self-host it with Docker.',
  crumbs: [['Setup', '/setup/'], ['ChatGPT']],
  sources: ['hosted.md'],
  render: () =>
    guide({
      page: chatgpt,
      kicker: 'Setup · ChatGPT',
      h1: 'Samsung Food in ChatGPT.',
      lede: 'ChatGPT talks to remote MCP servers over OAuth. The hosted connector gives it the same Samsung Food tools as the local server, with nothing to install on your computer.',
      actions: `<a href="#add-to-chatgpt" class="btn btn-primary">Add it to ChatGPT <span class="arr" aria-hidden="true">→</span></a><a href="#self-hosting" class="btn btn-quiet">Host your own</a>`,
      aside: facts([['MCP URL', `<code>${HOSTED.replace('https://', '')}/mcp</code>`], ['Auth', 'OAuth 2.1 with PKCE'], ['Access', 'Closed beta, invite code'], ['Stored', 'Session encrypted per connection'], ['Self-host', 'Docker image in the repo']]),
      sub: switcher(SETUP_LINKS, '/setup/chatgpt/'),
      sections: [
        {
          id: 'how-it-works',
          title: 'How it works',
          html: `<p>The connector (<code>sf host</code>) is an OAuth 2.1 authorization server plus a protected MCP endpoint, in the same repository and with the same tools as the local server. QAD Soft runs an instance as a <strong>closed beta</strong> at <code>${HOSTED.replace('https://', '')}</code>; new accounts need an invite code. Anyone can run their own.</p>
<p>Samsung Food has no OAuth and no way to grant limited access, so the connector needs your Samsung Food session, just like the local login. You hand it over once with a bookmark button on app.samsungfood.com. The session travels in the URL fragment, which browsers never send to servers, so it does not appear in server or proxy logs.</p>
${unofficial}`,
        },
        {
          id: 'add-to-chatgpt',
          title: 'Add it to ChatGPT',
          html: `<p>Workspace policies decide whether custom MCP servers are allowed. In ChatGPT on the web:</p>
${steps([
  'Open <strong>Plugins</strong> (<code>chatgpt.com/plugins</code>), the plus button, <strong>Add custom MCP server</strong>.',
  `Enter a name and description, and under <strong>Connection</strong> the MCP URL including <code>/mcp</code>: <code>${HOSTED}/mcp</code>.`,
  'Authentication <strong>OAuth</strong>. Confirm the risk warning with <strong>I understand and want to continue</strong>, then <strong>Create as a plugin</strong>.',
  'Install it, start a new conversation, type <code>@</code> and pick it. Write actions ask for confirmation.',
])}
<p>Menu labels change often. OpenAI’s pages ${ext('Connect to ChatGPT', 'https://developers.openai.com/apps-sdk/deploy/connect-chatgpt')} and ${ext('developer mode', 'https://developers.openai.com/api/docs/guides/developer-mode')} are the reference. The same URL works in <a class="link" href="/setup/claude/#claude-ai">claude.ai</a>.</p>`,
        },
        {
          id: 'consent',
          title: 'The consent page',
          html: `<p>When ChatGPT sends you to the connector, you see:</p>
${steps([
  'Which app asks and where you will be sent back, for example <em>ChatGPT (chatgpt.com)</em>.',
  'A plain statement of what you hand over and that it is stored encrypted.',
  '<strong>Send to connector</strong>: drag it to the bookmarks bar, open app.samsungfood.com in the same browser, click the bookmark. As a fallback you can paste the session.',
  '<em>Connected as &lt;name&gt;</em>, the invite code field (first time only), a <strong>Read only</strong> checkbox, then <strong>Allow access</strong>.',
])}
<p>Bookmarklets are awkward on phones: use the paste field there, or connect on a computer.</p>`,
        },
        {
          id: 'what-the-connector-stores',
          title: 'What the connector stores',
          toc: 'Stored data',
          html: `<p>Registered OAuth clients, invite counters, users as pseudonymous ids, and per connection the <strong>encrypted</strong> Samsung session. No names, e-mail addresses, IP addresses, tool arguments or results; the log has method, path, status and duration only.</p>
<p>Each connection has its own key, which is not stored: it can only be unwrapped with a secret that only your client holds, and every token refresh rotates it. A copy of the database alone does not reveal any session.</p>
${note('<p><strong>You trust the operator.</strong> The server must decrypt the session in memory for every call, so whoever runs the connector can act on connected accounts. If that is not acceptable, use the local server or host your own.</p>', 'info')}
<ul><li><strong>Disconnect:</strong> remove the connector in ChatGPT, ask the assistant to call <code>connector_disconnect</code>, or open <code>/disconnect</code> on the connector.</li><li><strong>Housekeeping:</strong> inactive connections are deleted after 30 days.</li><li><strong>Sessions:</strong> a connection unused for more than about two weeks needs a reconnect; you do not need a new invite.</li></ul>
<p>The hosted tools are the same as the local ones, without raw API access (<code>api_*</code>) and local login (<code>auth_*</code>), plus <code>connector_disconnect</code>. The full threat model is in ${ext('docs/hosted.md', `${DOCS}hosted.md#threat-model`)}.</p>`,
        },
        {
          id: 'self-hosting',
          title: 'Host your own connector',
          html: `<p>Requirements: Docker (or Node.js 22.13 or newer, 24 recommended), a domain with HTTPS through a reverse proxy, and a persistent volume.</p>
${code(`docker build -t samsung-food-connector .
docker run --rm samsung-food-connector keygen   # prints a master key
cp docker-compose.example.yml docker-compose.yml
# connector.env: SF_HOST_PUBLIC_URL, SF_HOST_MASTER_KEY, SF_HOST_OPERATOR,
#                SF_HOST_PRIVACY_URL, SF_HOST_TERMS_URL, SF_HOST_IMPRINT_URL
chmod 600 connector.env
docker compose up -d
docker compose exec connector node src/hosted/main.js invites create --uses 1`)}
<p>The image runs as an unprivileged user with a read-only root file system and <code>/data</code> as the only writable volume. The compose example publishes no port: put the reverse proxy in the same Docker network. Back up the volume <strong>and</strong> keep the master key; without it the database is useless, by design.</p>
<p>Configuration, admin commands and protocol details: ${ext('docs/hosted.md', `${DOCS}hosted.md#self-hosting`)}.</p>`,
        },
      ],
    }),
};

/* ================================================================== /setup/cursor/ */
const cursor = {
  path: '/setup/cursor/',
  title: 'Samsung Food MCP in Cursor and VS Code: mcp.json setup',
  description: 'Add the Samsung Food MCP server to Cursor or VS Code agent mode: mcp.json snippets for stdio and for MCP over HTTP, plus fixes for npx and nvm. Unofficial, MIT.',
  crumbs: [['Setup', '/setup/'], ['Cursor and VS Code']],
  sources: ['mcp-clients.md', 'http-api.md'],
  render: () =>
    guide({
      page: cursor,
      kicker: 'Setup · Cursor and VS Code',
      h1: 'Samsung Food MCP in Cursor and VS Code.',
      lede: 'Plan dinner from the same agent you write code with. Both editors start the server over stdio from a small JSON file.',
      actions: `<a href="#cursor" class="btn btn-primary">Cursor</a><a href="#vscode" class="btn btn-quiet">VS Code</a>`,
      aside: facts([['Cursor', '<code>~/.cursor/mcp.json</code>'], ['VS Code', '<code>.vscode/mcp.json</code>'], ['Transport', 'stdio, or HTTP with an API key'], ['Needs', 'Node.js 20 or newer']]),
      sub: switcher(SETUP_LINKS, '/setup/cursor/'),
      sections: [
        {
          id: 'setup-command',
          title: 'Let the setup do it',
          html: `${code(NPX)}<p>It logs you in and writes the Cursor entry, with a backup of the file. For VS Code it prints the snippet below. Restart the editor afterwards.</p>`,
        },
        {
          id: 'cursor',
          title: 'Cursor',
          html: `<p>Global in <code>~/.cursor/mcp.json</code>, or per project in <code>.cursor/mcp.json</code>:</p>
${code(json({ mcpServers: { 'samsung-food': entry } }), 'json', '~/.cursor/mcp.json')}
<p>Then ask the agent, for example: “Import this recipe link and plan it for Friday.”</p>`,
        },
        {
          id: 'vscode',
          title: 'VS Code',
          html: `<p>Create <code>.vscode/mcp.json</code> in the workspace, or run <strong>MCP: Open User Configuration</strong> from the command palette for your profile. Note the key <code>servers</code> (not <code>mcpServers</code>) and the <code>type</code>:</p>
${code(json({ servers: { 'samsung-food': { type: 'stdio', ...entry } } }), 'json', '.vscode/mcp.json')}
<p>VS Code’s newer Copilot agent harness also reads a workspace-root <code>.mcp.json</code> with the key <code>mcpServers</code>, in the same shape as the Cursor example.</p>`,
        },
        {
          id: 'http',
          title: 'Over HTTP instead of stdio',
          html: `<p>When one running server should serve several clients, start the <a class="link" href="/http-api/">local HTTP API</a> and point the editor at its <code>/mcp</code> endpoint with the API key:</p>
${code(json({ mcpServers: { 'samsung-food': { url: 'http://127.0.0.1:8787/mcp', headers: { Authorization: 'Bearer <key>' } } } }), 'json', 'Cursor, MCP over HTTP')}
${code(json({ servers: { 'samsung-food': { type: 'http', url: 'http://127.0.0.1:8787/mcp', headers: { Authorization: 'Bearer <key>' } } } }), 'json', 'VS Code, MCP over HTTP')}
<p>For one editor on one machine, stdio is simpler: no key, no running server.</p>`,
        },
        {
          id: 'troubleshooting',
          title: 'When it does not start',
          html: `<ul>
<li><strong>Restart the editor</strong> after every config change. The server logs to stderr only; stdout carries the protocol.</li>
<li><strong>Not logged in:</strong> run the setup command or <code>sf login</code> first. The server reads the stored session.</li>
<li><strong><code>node</code> or <code>npx</code> not found</strong> (common with nvm and other version managers): use the absolute path of the binary (<code>which npx</code>).</li>
<li><strong>Windows:</strong> if <code>npx</code> cannot be launched directly, use <code>"command": "cmd"</code> with <code>"args": ["/c", "npx", "-y", "unofficial-samsung-food-mcp"]</code>.</li>
<li><strong>Inspect it by hand:</strong> <code>npx @modelcontextprotocol/inspector npx -y unofficial-samsung-food-mcp</code>.</li>
</ul>
<p>More in ${ext('troubleshooting', `${DOCS}troubleshooting.md`)}.</p>`,
        },
      ],
    }),
};

/* ================================================================== /http-api/ */
const HTTP_DOC = read('http-api.md');
const docSection = (md, heading) => {
  const m = md.split(/\n(?=#{2,3} )/).find((s) => s.replace(/^#+ /, '').startsWith(heading));
  return m ? m.replace(/^#+ .*\n/, '') : '';
};
const mdCode = (src, lang) => code(src, lang === 'bash' ? 'sh' : lang);

const httpApi = {
  path: '/http-api/',
  title: 'Samsung Food API for Home Assistant, n8n and scripts (local REST, OpenAPI)',
  description: 'A local Samsung Food REST API with OpenAPI 3.1: call meal plan, shopping list, recipe and pantry tools over HTTP from Home Assistant, n8n, Apple Shortcuts or curl. Unofficial.',
  crumbs: [['HTTP API']],
  sources: ['http-api.md'],
  render: () =>
    guide({
      page: httpApi,
      kicker: 'Local HTTP API',
      h1: 'A local Samsung Food API for your automations.',
      lede: '<code>sf serve</code> exposes every tool as REST/JSON with an OpenAPI 3.1 description, on your own machine and with your own login. Samsung Food has no public API; this wraps the private one the web app uses.',
      actions: `<a href="#home-assistant" class="btn btn-primary">Home Assistant</a><a href="#n8n" class="btn btn-quiet">n8n</a>`,
      aside: facts([['Address', '<code>127.0.0.1:8787</code>'], ['Auth', 'Bearer API key'], ['Spec', 'OpenAPI 3.1 at <code>/openapi.json</code>'], ['Safe mode', '<code>--read-only</code>'], ['Also', 'MCP over HTTP at <code>/mcp</code>']]),
      sub: switcher(SETUP_LINKS, '/http-api/'),
      sections: [
        {
          id: 'start',
          title: 'Start the server',
          html: `${code('sf serve                     # http://127.0.0.1:8787\nsf serve --read-only         # only read tools')}
${blocks(docSection(HTTP_DOC, 'Start it').split('\n').filter((l) => !l.startsWith('```') && !/^sf serve/.test(l)).join('\n'), { code: mdCode })}
${unofficial}`,
        },
        { id: 'api-key', title: 'API key', html: blocks(docSection(HTTP_DOC, 'API key'), { code: mdCode }) },
        { id: 'endpoints', title: 'Endpoints', html: blocks(docSection(HTTP_DOC, 'Endpoints'), { code: mdCode }) + blocks(docSection(HTTP_DOC, 'Calling a tool'), { code: mdCode }) },
        { id: 'examples', title: 'Examples with curl', toc: 'curl examples', html: blocks(docSection(HTTP_DOC, 'Examples'), { code: mdCode }) },
        { id: 'home-assistant', title: 'Samsung Food shopping list in Home Assistant', toc: 'Home Assistant', html: blocks(docSection(HTTP_DOC, 'Home Assistant'), { code: mdCode }) },
        { id: 'n8n', title: 'Samsung Food in n8n', toc: 'n8n', html: blocks(docSection(HTTP_DOC, 'n8n'), { code: mdCode }) },
        { id: 'apple-shortcuts', title: 'Apple Shortcuts', html: blocks(docSection(HTTP_DOC, 'Apple Shortcuts'), { code: mdCode }) },
        { id: 'mcp-over-http', title: 'MCP over HTTP', html: blocks(docSection(HTTP_DOC, 'MCP over HTTP'), { code: mdCode }) },
        { id: 'openapi', title: 'OpenAPI and /docs', html: blocks(docSection(HTTP_DOC, 'OpenAPI'), { code: mdCode }) },
        { id: 'errors', title: 'Errors', html: blocks(docSection(HTTP_DOC, 'Errors'), { code: mdCode }) },
        { id: 'security', title: 'Security', html: blocks(docSection(HTTP_DOC, 'Security'), { code: mdCode }) },
      ],
    }),
};

/* ================================================================== /tools/ */
export function parseTools() {
  const md = read('tools.md');
  const areas = [];
  for (const part of md.split(/\n(?=## )/).slice(1)) {
    const title = part.match(/^## (.+)/)[1].trim();
    if (title === 'Contents') continue;
    const [introRaw, ...toolParts] = part.replace(/^## .*\n/, '').split(/\n(?=### `)/);
    const tools = toolParts.map((t) => {
      const name = t.match(/^### `([^`]+)`/)[1];
      const body = t.replace(/^### .*\n/, '');
      const flag = body.match(/^\s*\*\*(read-only|write|destructive)\*\*(.*)$/m);
      const rest = body.slice(body.indexOf(flag[0]) + flag[0].length);
      const [descPart, examplePart = ''] = rest.split(/\nExample arguments:\n/);
      const tableStart = descPart.search(/\n\| Parameter/);
      const desc = (tableStart >= 0 ? descPart.slice(0, tableStart) : descPart).replace(/\nNo parameters\.\s*$/, '').trim();
      const params = tableStart >= 0 ? descPart.slice(tableStart).trim() : '';
      const example = (examplePart.match(/```json\n([\s\S]*?)\n```/) ?? [])[1] ?? '';
      return { name, kind: flag[1], idempotent: /idempotent/.test(flag[2]), desc, params, example };
    });
    areas.push({ id: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), title, intro: introRaw.trim(), tools });
  }
  return areas;
}

const KIND = { 'read-only': ['read', 'read-only'], write: ['write', 'write'], destructive: ['destructive', 'destructive'] };

function toolsPage(totals) {
  const areas = parseTools();
  const count = areas.reduce((n, a) => n + a.tools.length, 0);
  if (count !== totals.all) throw new Error(`tools page: docs/tools.md has ${count} tools, tools.json ${totals.all}. Run npm run sync-tools.`);
  const page = {
    path: '/tools/',
    title: `All ${totals.all} Samsung Food MCP tools: meal plan, shopping list, recipes, pantry`,
    description: `Reference of the ${totals.all} tools in the unofficial Samsung Food MCP server and local API: meal plan, weekly templates, shopping lists, recipes, collections, pantry and nutrition, with parameters.`,
    crumbs: [['Tools']],
    sources: ['tools.md'],
    about: APP_ID,
    pageType: 'CollectionPage',
  };
  const areaNav = `<ul class="area-nav">${areas.map((a) => `<li><a class="area-link" href="#${a.id}"><span>${a.title}</span><span class="font-mono text-quiet">${a.tools.length}</span></a></li>`).join('')}</ul>`;
  const toolHtml = (t) => {
    const [cls, label] = KIND[t.kind];
    const nParams = t.params ? t.params.split('\n').length - 2 : 0;
    return `<article class="tool" id="${t.name}">
  <div class="tool-head"><h3><a class="tool-link" href="#${t.name}">${t.name}</a></h3><span class="kind kind-${cls}"><span class="kind-dot" aria-hidden="true"></span>${label}${t.idempotent ? '<span class="text-quiet"> · idempotent</span>' : ''}</span></div>
  <div class="tool-desc">${blocks(t.desc)}</div>
  ${nParams ? `<details class="tool-params"><summary>${nParams} parameter${nParams === 1 ? '' : 's'}</summary>${blocks(t.params)}${t.example && t.example !== '{}' ? `<p class="mt-3 text-[13px] text-muted">Example arguments</p><pre class="tool-example"><code>${esc(t.example)}</code></pre>` : ''}</details>` : '<p class="tool-none">No parameters.</p>'}
</article>`;
  };
  page.render = () =>
    guide({
      page,
      kicker: 'Tool reference',
      h1: `${totals.all} tools for your Samsung Food account.`,
      lede: `Everything the MCP server and the local HTTP API can do, grouped by area: ${totals.read} read-only, ${totals.write} write and ${totals.destructive} destructive. The same names work as MCP tools, as <code>POST /v1/tools/{name}</code> and, for most of them, as <code>sf</code> commands.`,
      aside: `<div class="kind-legend"><p><span class="kind kind-read"><span class="kind-dot"></span>read-only</span> Looks, never changes.</p><p><span class="kind kind-write"><span class="kind-dot"></span>write</span> Adds or changes, removes nothing.</p><p><span class="kind kind-destructive"><span class="kind-dot"></span>destructive</span> Can delete or overwrite. Clients can ask first.</p></div>`,
      sections: [
        {
          id: 'areas',
          title: 'By area',
          html: `${areaNav}<p>Write and destructive tools change the real account, including shared lists and meal plans. Inputs are validated strictly: unknown parameters are rejected, dates are real <code>YYYY-MM-DD</code> dates, list sizes are capped. Generated from the source; the same reference is in ${ext('docs/tools.md', `${DOCS}tools.md`)}.</p>`,
        },
        ...areas.map((a) => ({ id: a.id, title: a.title, toc: `${a.title} <span class="text-quiet">${a.tools.length}</span>`, html: (a.intro ? blocks(a.intro) : '') + a.tools.map(toolHtml).join('\n') })),
      ],
    });
  return page;
}

/* ================================================================== /faq/ */
const slug = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function faqPage() {
  const md = read('faq.md');
  const fromDocs = md
    .split(/\n(?=## )/)
    .slice(1)
    .map((p) => ({ q: p.match(/^## (.+)/)[1].trim(), a: p.replace(/^## .*\n/, '').trim() }));
  const extra = [
    {
      q: 'Is there an official Samsung Food API?',
      a: 'No. Samsung Food (formerly Whisk) has no public API. This project talks to the same private API as the web app, with your own session, and offers it as MCP tools, a CLI and a [local HTTP API](http-api.md).',
    },
    {
      q: 'Can I use Samsung Food in ChatGPT or Claude?',
      a: 'Yes. Add the MCP server to Claude Desktop, Claude Code, Cursor or VS Code, or connect ChatGPT and claude.ai to the hosted remote connector over OAuth (closed beta). Your assistant can then plan your meals, fill the shopping list, import recipes and track your pantry.',
    },
  ];
  const qa = [...extra, ...fromDocs];
  const page = {
    path: '/faq/',
    title: 'Samsung Food MCP FAQ: is it allowed, what is stored, can the AI delete data',
    description: 'Questions about the unofficial Samsung Food MCP server: the private API and Terms of Service, what runs on your machine, which hosts it talks to, telemetry, and what the AI can change.',
    crumbs: [['FAQ']],
    sources: ['faq.md'],
    pageType: 'FAQPage',
    schema: [],
  };
  // FAQPage is the page type itself; the questions hang off it as mainEntity.
  page.schemaExtra = { mainEntity: qa.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) };
  const setupLinks = (html, q) =>
    q.startsWith('Can I use Samsung Food in ChatGPT')
      ? html + `<p>Guides: <a class="link" href="/setup/claude/">Claude</a>, <a class="link" href="/setup/chatgpt/">ChatGPT</a>, <a class="link" href="/setup/cursor/">Cursor and VS Code</a>.</p>`
      : html;
  page.render = () =>
    guide({
      page,
      kicker: 'FAQ',
      h1: 'Before you connect your account.',
      lede: 'What this project does with your Samsung Food account, what it sends where, and what it cannot promise. Short version: it is unofficial, it runs on your machine, and write tools change real data.',
      sections: qa.map(({ q, a }) => ({ id: slug(q), title: inline(q), html: setupLinks(blocks(a, { code: mdCode }), q) })),
    });
  return page;
}

export function guidePages(totals) {
  return [setupIndex, claude, chatgpt, cursor, httpApi, toolsPage(totals), faqPage()];
}
