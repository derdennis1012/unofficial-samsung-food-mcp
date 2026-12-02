// Records the hero demo (the stylised chat mock in the site design) as MP4, WebM and GIF.
//   npm run serve   (in another terminal)
//   node scripts/record-demo.mjs [--url http://127.0.0.1:4327/unofficial-samsung-food-mcp/]
// Writes assets/demo/demo.{mp4,webm,gif} and assets/demo/demo-poster.png. Needs ffmpeg.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const i = process.argv.indexOf('--url');
const URL_ = i > 0 ? process.argv[i + 1] : 'http://127.0.0.1:4327/unofficial-samsung-food-mcp/';
const OUT = new URL('../../assets/demo/', import.meta.url).pathname;
const TMP = new URL('../.demo-tmp/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });

const W = 1280;
const H = 720;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, recordVideo: { dir: TMP, size: { width: W, height: H } } });
const page = await ctx.newPage();
await page.goto(URL_, { waitUntil: 'networkidle' });
await page.addStyleTag({ content: 'header[data-nav]{display:none!important} html{scroll-behavior:auto!important}' });
const demo = page.locator('#demo');
await demo.scrollIntoViewIfNeeded();
const box = await demo.boundingBox();
const y = await page.evaluate(() => window.scrollY);
await page.evaluate((top) => window.scrollTo(0, top), y + box.y - 24);
await page.waitForTimeout(200);
const b = await demo.boundingBox();
const crop = { w: Math.floor(b.width / 2) * 2, h: Math.floor(b.height / 2) * 2, x: Math.round(b.x), y: Math.round(b.y) };
// one full loop: typing + tools + reply, then a short hold before the fade
await page.waitForTimeout(24500);
await ctx.close();
await browser.close();

const webm = fs.readdirSync(TMP).find((f) => f.endsWith('.webm'));
const src = `${TMP}${webm}`;
const vf = `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y}`;
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' });
const LEN = '19';
ff('-ss', '0.4', '-i', src, '-t', LEN, '-vf', `${vf},scale=1100:-2`, '-c:v', 'libx264', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${OUT}demo.mp4`);
ff('-ss', '0.4', '-i', src, '-t', LEN, '-vf', `${vf},scale=1100:-2`, '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-an', `${OUT}demo.webm`);
const gifVf = `${vf},fps=12,scale=720:-2:flags=lanczos`;
ff('-ss', '0.4', '-i', src, '-t', LEN, '-vf', `${gifVf},split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`, '-loop', '0', `${OUT}demo.gif`);
// poster: the finished state, shown for reduced motion and while the video loads
ff('-sseof', '-0.5', '-i', `${OUT}demo.mp4`, '-frames:v', '1', `${OUT}demo-poster.png`);
fs.rmSync(TMP, { recursive: true, force: true });
for (const f of ['demo.mp4', 'demo.webm', 'demo.gif', 'demo-poster.png']) console.log(f, (fs.statSync(OUT + f).size / 1024).toFixed(0), 'KB');
