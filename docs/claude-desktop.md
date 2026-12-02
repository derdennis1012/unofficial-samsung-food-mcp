# Claude Desktop extension (.mcpb)

The release assets include `unofficial-samsung-food-mcp.mcpb`, an MCP Bundle (formerly DXT) that
Claude Desktop installs with one click. Download:
`https://github.com/derdennis1012/unofficial-samsung-food-mcp/releases/latest/download/unofficial-samsung-food-mcp.mcpb`
(a file with the version in its name, `unofficial-samsung-food-mcp-<version>.mcpb`, is attached as well).

## Install

1. Open the downloaded `.mcpb` file, or drag it into Claude Desktop (Settings, Extensions).
2. Review the details and click Install. Claude Desktop runs the server with its built-in Node.js.
3. Ask Claude to log in (below).

## Login

The extension asks for no settings and never sees your Samsung password. Samsung Food has no
public login for third parties, so the server uses your browser session:

1. Ask Claude: "Log in to Samsung Food". Claude calls the `auth_login_browser` tool.
2. A page on `127.0.0.1` opens in your default browser. Follow the steps there (one button, or
   paste the session as the page explains) while logged in to app.samsungfood.com.
3. Claude checks with `auth_status`. The session is stored in `~/.samsung-food/auth.json` (mode 600)
   and renews itself before it expires.

The login page runs only until the login is done and only on your computer. Do not paste the
session token into the chat; use the page. Setting `SAMSUNG_FOOD_TOKEN` is possible for advanced use
but that token is not renewed.

## Build it yourself

```bash
npm ci
npm run mcpb:pack      # writes dist/unofficial-samsung-food-mcp-<version>.mcpb
```

`scripts/mcpb-pack.js` stages `src/` with production dependencies only, fills `manifest.json` from
`mcpb/manifest.template.json` (version from `package.json`, tool list from the tool registry),
then validates and packs it with the pinned `@anthropic-ai/mcpb` CLI. The release workflow does the
same and attaches the result to the GitHub release.

Manifest format: `manifest_version` 0.3 (the version the Node server type needs; 0.4 only adds the
`uv` server type).

## Anthropic directory

Status as of December 2026 (https://claude.com/docs/directory/publish): desktop extension (MCPB)
listings in the directory are deprecated and new local servers packaged as `.mcpb` are no longer
accepted. A local MCP server can only be listed inside a plugin bundle (public GitHub repository,
submitted at https://claude.ai/directory/manage with "Submit new", Pro plan or higher; automated
validation, security scan and human review). Remote servers are submitted as an MCP connector.
This project is not submitted: it is unofficial and uses a private Samsung API. The `.mcpb`
download works without a listing.
