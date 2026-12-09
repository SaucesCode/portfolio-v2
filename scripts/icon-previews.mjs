// Renders the sliced J at the sizes browsers and phones use, on light and dark tabs, with its cap in
// the site's blue and in three project colours, as one sheet. With --write-app-icons it instead
// writes the site's own icons into src/app.
// Usage: node scripts/icon-previews.mjs <output-dir>
//        node scripts/icon-previews.mjs --write-app-icons
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { contrastRatio } from '../src/lib/contrast.ts';
import { appleIconSvg, iconSvg, markSvg } from '../src/lib/icon.ts';

const toPng = (svg, size) => sharp(Buffer.from(svg), { density: (72 * size) / 32 }).resize(size, size).png().toBuffer();

if (process.argv[2] === '--write-app-icons') {
  const app = fileURLToPath(new URL('../src/app/', import.meta.url));
  writeFileSync(join(app, 'icon.svg'), `${iconSvg()}\n`);
  // iOS shows transparency as black and rounds the corners itself, so the touch icon has its ground.
  await sharp(await toPng(appleIconSvg(), 180)).flatten({ background: '#141619' }).toFile(join(app, 'apple-icon.png'));
  console.log('wrote src/app/icon.svg and src/app/apple-icon.png');
  process.exit(0);
}

const out = process.argv[2];
if (!out) throw new Error('Usage: node scripts/icon-previews.mjs <output-dir> | --write-app-icons');
mkdirSync(out, { recursive: true });

const tabs = [
  { name: 'light', strip: '#f1f3f4', text: '#202124', ink: '#141619', outline: '#141619' },
  { name: 'dark', strip: '#35363a', text: '#e8eaed', ink: '#e3e4df', outline: '#e3e4df' },
];
const caps = [
  { name: 'site', light: '#2633e8', dark: '#8e97ff', outline: false },
  { name: 'rowszein', light: '#f3d9de', dark: '#f3d9de', outline: true },
  { name: 'kinetix', light: '#e4f06a', dark: '#e4f06a', outline: true },
  { name: 'nexus', light: '#1c1e2e', dark: '#1c1e2e', outline: true },
];
const sizes = [16, 32, 64, 180];
const rowHeight = 220;
const width = 1100;
const layers = [];
let shapes = '';

for (const [t, tab] of tabs.entries()) {
  for (const [c, cap] of caps.entries()) {
    const top = 20 + (t * caps.length + c) * rowHeight;
    // The same rule as the live icon: a line colour is outlined only where it fades into the tab.
    const fades = cap.outline && contrastRatio(cap[tab.name], tab.strip) < 3;
    const svg = markSvg({ ink: tab.ink, cap: cap[tab.name], outline: fades ? tab.outline : undefined });
    shapes += `<rect x="0" y="${top - 20}" width="${width}" height="${rowHeight}" fill="${tab.strip}"/>`;
    shapes += `<text x="40" y="${top + 10}" font-family="Consolas, monospace" font-size="13" fill="${tab.text}">${tab.name} tab · cap ${cap.name} · 16 · 16 at 8x · 32 · 64 · 180</text>`;
    shapes += `<text x="66" y="${top + 52}" font-family="Segoe UI, sans-serif" font-size="13" fill="${tab.text}">James Patrick De Mesa, full-stack…</text>`;
    const icons = Object.fromEntries(await Promise.all(sizes.map(async (size) => [size, await toPng(svg, size)])));
    layers.push(
      { input: icons[16], left: 40, top: top + 39 },
      { input: await sharp(icons[16]).resize(128, 128, { kernel: 'nearest' }).png().toBuffer(), left: 340, top: top + 30 },
      { input: icons[32], left: 520, top: top + 60 },
      { input: icons[64], left: 600, top: top + 44 },
      { input: icons[180], left: 720, top: top + 20 },
    );
  }
}

const backdrop = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${tabs.length * caps.length * rowHeight}">${shapes}</svg>`);
await sharp(backdrop).composite(layers).png().toFile(join(out, 'sheet.png'));
await sharp(await toPng(appleIconSvg(), 180)).toFile(join(out, 'apple-icon.png'));
console.log(`wrote ${join(out, 'sheet.png')}`);
