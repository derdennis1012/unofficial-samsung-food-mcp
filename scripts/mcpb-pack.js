#!/usr/bin/env node
/**
 * Builds the Claude Desktop extension (MCP Bundle) into dist/<name>-<version>.mcpb.
 *
 * Stages src/ and the production dependencies only (no tests, site or dev tools), writes
 * manifest.json from mcpb/manifest.template.json (version from package.json, tools from the
 * tool registry), then validates and packs it with the official @anthropic-ai/mcpb CLI.
 *
 *   node scripts/mcpb-pack.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TOOLS } from '../src/tools/index.js';

const MCPB_CLI = '@anthropic-ai/mcpb@2.1.2';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const stage = path.join(dist, 'mcpb-stage');
const win = process.platform === 'win32';
const run = (cmd, args, cwd) => execFileSync(win ? `${cmd}.cmd` : cmd, args, { cwd, stdio: 'inherit', shell: win });

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'mcpb/manifest.template.json'), 'utf8'));
const firstSentence = (s) => (String(s).match(/^.*?[.!?](?=\s|$)/s)?.[0] ?? String(s)).replace(/\s+/g, ' ').trim();

manifest.version = pkg.version;
manifest.tools = TOOLS.map((t) => ({ name: t.name, description: firstSentence(t.description) }));

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.cpSync(path.join(root, 'src'), path.join(stage, 'src'), { recursive: true });
for (const f of ['package.json', 'package-lock.json', 'LICENSE']) fs.copyFileSync(path.join(root, f), path.join(stage, f));
fs.copyFileSync(path.join(root, 'assets/brand/icon-512.png'), path.join(stage, 'icon.png'));
fs.mkdirSync(path.join(stage, 'screenshots'));
for (const s of manifest.screenshots) fs.copyFileSync(path.join(root, 'assets', s), path.join(stage, s));
fs.writeFileSync(path.join(stage, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

run('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], stage);

const out = path.join(dist, `${manifest.name}-${pkg.version}.mcpb`);
fs.rmSync(out, { force: true });
run('npx', ['--yes', MCPB_CLI, 'validate', path.join(stage, 'manifest.json')], root);
run('npx', ['--yes', MCPB_CLI, 'pack', stage, out], root);
console.log(`\nBundle: ${path.relative(root, out)} (${(fs.statSync(out).size / 1048576).toFixed(1)} MB, ${manifest.tools.length} tools)`);
