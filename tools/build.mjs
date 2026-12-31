/**
 * Production build  →  dist/
 * ---------------------------------------------------------------
 *   npm ci && npm run build
 *
 * What it does (all for a faster first paint / better Lighthouse scores):
 *  1. Bundles and minifies the ES modules (js/main.js) into one hashed file.
 *  2. Bundles css/main.css (+ its @imports), minifies it and inlines it in <head>
 *     (no render-blocking CSS requests).
 *  3. Inlines data/designs.json and data/templates.json (no fetch before render).
 *  4. Pre-renders ("SSR") the letterhead strip, the design list and the
 *     template list into the HTML, so content and images show before JS runs.
 *  5. Copies the public files (assets, icons, manifest, robots, sitemap).
 * The development index.html at the repository root keeps working unbundled.
 */
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const r = p => path.join(ROOT, p);
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 10);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PLAIN_NAMES = { blank: 'ورقة بيضاء', blankwm: 'ورقة بيضاء بعلامة مائية' };
// public files copied as they are (sources, print files and tools stay out of the site)
const COPY = ['assets/letterheads', 'assets/thumbs', 'assets/logos', 'assets/icons', 'assets/fonts', 'assets/vendor', 'assets/social',
  'data', 'favicon.ico', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml'];
const SKIP = new Set(['source']);   // assets/logos/source (original uploads) is not published

async function copy(src, dst) {
  const st = await fs.stat(src);
  if (st.isDirectory()) {
    await fs.mkdir(dst, { recursive: true });
    for (const name of await fs.readdir(src)) if (!SKIP.has(name)) await copy(path.join(src, name), path.join(dst, name));
  } else await fs.copyFile(src, dst);
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });

  /* 1) JavaScript bundle */
  const js = await build({ entryPoints: [r('js/main.js')], bundle: true, format: 'esm', minify: true, charset: 'utf8', target: 'es2022', write: false, legalComments: 'none' });
  const code = js.outputFiles[0].text;
  const jsName = `app.${hash(code)}.js`;
  await fs.writeFile(path.join(DIST, jsName), code);

  /* 2) CSS: concatenate, fix asset paths for the site root, minify */
  // css/main.css @imports the other stylesheets; esbuild follows them into one file
  const cssOut = await build({ entryPoints: [r('css/main.css')], bundle: true, minify: true, write: false, external: ['*.woff2', '*.webp', '*.jpg', '*.svg', '*.png'] });
  const css = cssOut.outputFiles[0].text.replaceAll('../assets/', 'assets/');

  /* 3) data */
  const designs = JSON.parse(await fs.readFile(r('data/designs.json'), 'utf8'));
  const templates = JSON.parse(await fs.readFile(r('data/templates.json'), 'utf8'));
  const json = o => JSON.stringify(o).replace(/</g, '\\u003c');

  /* 4) HTML */
  let html = await fs.readFile(r('index.html'), 'utf8');
  html = html.replace(/<!-- ===== Styles:[^\n]*\n\s*<link rel="stylesheet" href="css\/main\.css">\n/, `<style>${css}</style>\n`);
  html = html.replace('<script type="module" src="js/main.js"></script>',
    `<script type="application/json" id="data-designs">${json(designs)}</script>\n` +
    `<script type="application/json" id="data-templates">${json(templates)}</script>\n` +
    `<script type="module" src="${jsName}"></script>`);

  const list = designs.designs;
  const name = d => PLAIN_NAMES[d.code] || d.name;
  const strip = list.map((d, i) => `<button type="button" class="th${d.code === 'd11' ? ' on' : ''}" data-d="${d.code}">` +
    `<img src="assets/thumbs/${d.code}.webp?v=2" alt="" width="265" height="375"${i > 3 ? ' loading="lazy"' : ''}><span>${i + 1}. ${esc(name(d))}</span></button>`).join('');
  html = html.replace('<div class="strip" id="strip"></div>', `<div class="strip" id="strip">${strip}</div>`);
  html = html.replace('<select id="designSel" class="dds" aria-label="Design"></select>',
    `<select id="designSel" class="dds" aria-label="Design">${list.map((d, i) => `<option value="${d.code}"${d.code === 'd11' ? ' selected' : ''}>${i + 1}. ${esc(name(d))}</option>`).join('')}</select>`);
  html = html.replace(/<select id="tplSel"([^>]*)><\/select>/, (_, attrs) => `<select id="tplSel"${attrs}><option value="">اختر نموذجًا…</option><option value="blank">خطاب فارغ</option>` +
    templates.ar.map((t, i) => `<option value="ar:${i}">${i + 1}. ${esc(t.subject)}</option>`).join('') +
    templates.en.map((t, i) => `<option value="en:${i}">EN · ${esc(t.subject)}</option>`).join('') + '</select>');
  html = html.replace(/\n\s*\n/g, '\n');
  await fs.writeFile(path.join(DIST, 'index.html'), html);

  /* 5) public files */
  for (const p of COPY) await copy(r(p), path.join(DIST, p));
  await fs.writeFile(path.join(DIST, '.nojekyll'), '');
  console.log(`dist/ ready · ${jsName} ${(code.length / 1024).toFixed(1)} KB · css ${(css.length / 1024).toFixed(1)} KB inlined`);
}

main().catch(e => { console.error(e); process.exit(1); });
