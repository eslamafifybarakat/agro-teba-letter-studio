/**
 * INFRASTRUCTURE — Read the text of any PDF
 * ---------------------------------------------------------------
 * Uses the file's own text when it has some, and text recognition on the
 * device when its pages are images (as in PDFs made by this app). Both give
 * the same thing: lines of words with their place on the page, in pixels.
 * The libraries (about 10 MB) load only when such a file is opened.
 */
import { PATHS } from '../config/app.config.js';
import { ensureVendors } from './vendor.js';
import { loadImage } from './assets.js';

const DPI = 216;
const MAX_PAGES = 10;
const base = path => new URL(path, document.baseURI).href;
const clean = s => s.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '');
const RTL = /[\u0590-\u08ff]/g;
const isRtl = words => { const t = words.map(w => w.text).join(''); return (t.match(RTL) || []).length > (t.match(/[A-Za-z]/g) || []).length; };

function toLine(words) {
  const rtl = isRtl(words);
  const sorted = [...words].sort((a, b) => (rtl ? b.x1 - a.x1 : a.x0 - b.x0));
  // Several Latin words inside an Arabic line read from left to right.
  if (rtl) {
    const latin = w => /[A-Za-z0-9]/.test(w.text) && !/[\u0600-\u06ff]/.test(w.text);
    for (let i = 0; i < sorted.length; i++) {
      let j = i;
      while (j + 1 < sorted.length && latin(sorted[j]) && latin(sorted[j + 1]) && sorted[j].x0 - sorted[j + 1].x1 < (sorted[j].y1 - sorted[j].y0) * 1.2) j++;
      const run = sorted.slice(i, j + 1);
      if (j > i && run.some(w => /[A-Za-z]/.test(w.text))) sorted.splice(i, run.length, ...run.reverse());
      i = j;
    }
  }
  return { words: sorted, rtl, x0: Math.min(...words.map(w => w.x0)), x1: Math.max(...words.map(w => w.x1)), y0: Math.min(...words.map(w => w.y0)), y1: Math.max(...words.map(w => w.y1)) };
}

/** Text stored in the file. */
async function storedLines(page, view) {
  const { items } = await page.getTextContent();
  const rows = [];
  for (const it of items) {
    const text = clean(it.str || '');
    if (!text.trim()) continue;
    const [x, y] = view.convertToViewportPoint(it.transform[4], it.transform[5]);
    const h = (it.height || 10) * view.scale, w = it.width * view.scale;
    const row = rows.find(r => Math.abs(r.y - y) < h * 0.5) || rows[rows.push({ y, words: [] }) - 1];
    row.words.push({ text: text.trim(), x0: x, x1: x + w, y0: y - h, y1: y });
  }
  return rows.sort((a, b) => a.y - b.y).map(r => toLine(r.words));
}

/** Which letterhead is this? Compares the header and footer with the thumbnails. */
async function matchDesign(canvas, designs) {
  const W = 40, H = 56, sample = img => {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
    return x.getImageData(0, 0, W, H).data;
  };
  const page = sample(canvas);
  let best = { diff: Infinity };
  for (const design of designs) {
    const d = sample(await loadImage(PATHS.thumb(design.code)));
    let diff = 0, n = 0;
    for (let y = 0; y < H; y++) if (y < 9 || y > 45) for (let x = 0; x < W * 4; x++) { diff += Math.abs(page[y * W * 4 + x] - d[y * W * 4 + x]); n++; }
    if (diff / n < best.diff) best = { diff: diff / n, design };
  }
  return best.diff < 24 ? best.design : null;
}

/** Arabic words from the Arabic model; Latin words and Western digits from the English one where it is sure. */
function mergeWords(arabic, english) {
  const words = result => (result.data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.map(l => l.words.map(w => ({
    text: clean(w.text), conf: w.confidence, x0: w.bbox.x0, x1: w.bbox.x1, y0: w.bbox.y0, y1: w.bbox.y1 })))));
  const latin = words(english).flat().filter(w => /^[(«"]?[A-Za-z0-9][A-Za-z0-9.,:/%+&@()-]*$/.test(w.text) && (w.conf >= 88 || (w.conf >= 78 && /\d{2}/.test(w.text))) && (w.text.length > 1 || /\d/.test(w.text)));
  const meets = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.4 * Math.min(a.x1 - a.x0, b.x1 - b.x0)
    && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.4 * Math.min(a.y1 - a.y0, b.y1 - b.y0);
  const lines = [];
  for (const row of words(arabic)) {
    if (!row.length) continue;
    const keep = [], start = Math.max(...row.map(w => w.x1));
    for (const w of row) {
      if (w.x1 === start && /^(?:[٠0ه°•.]|٠ه|ه٠)$/.test(w.text)) { keep.push({ ...w, text: '•' }); continue; }   // a list mark looks like a zero
      const sure = latin.filter(l => meets(l, w));
      const arabicWord = /[\u0621-\u064a]{2}/.test(w.text) && w.conf > 60;
      if (sure.length && !arabicWord) { for (const s of sure) if (!keep.includes(s)) keep.push(s); }
      // A number only the Arabic model saw cannot be trusted: leave a gap to fill, never a wrong figure.
      else keep.push(/[\d٠-٩]/.test(w.text) ? { ...w, text: '؟', unsure: true } : w);
    }
    lines.push(toLine(keep));
  }
  return lines;
}

let workers = null;
async function recognise(canvas) {
  await ensureVendors('Tesseract');
  const options = { workerPath: base('assets/vendor/ocr/worker.min.js'), corePath: base('assets/vendor/ocr/tesseract-core-simd-lstm.wasm.js'), langPath: base('assets/vendor/ocr') };
  workers ||= ['ara', 'eng'].map(lang => window.Tesseract.createWorker(lang, 1, options));
  try {
    const [ara, eng] = await Promise.all(workers);
    const output = { text: false, blocks: true };
    const arabic = await ara.recognize(canvas, {}, output), english = await eng.recognize(canvas, {}, output);
    return { arabic, english };
  } catch (e) { workers = null; throw e; }
}
async function closeWorkers() {
  const open = workers || []; workers = null;
  (await Promise.allSettled(open)).forEach(w => w.value?.terminate());
}

/**
 * @returns {Promise<{pages: {lines, width}[], design: object|null, scanned: boolean}>}
 */
export async function readPdf(buffer, { designs, onProgress }) {
  const lib = await import(/* @vite-ignore */ base('assets/vendor/pdfjs/pdf.min.js'));
  lib.GlobalWorkerOptions.workerSrc = base('assets/vendor/pdfjs/pdf.worker.min.js');
  const pdf = await lib.getDocument({ data: buffer }).promise;
  const count = Math.min(pdf.numPages, MAX_PAGES), pages = [];
  let design = null, scanned = false;
  try {
    for (let i = 1; i <= count; i++) {
      onProgress((i - 0.8) / count);
      const page = await pdf.getPage(i), view = page.getViewport({ scale: DPI / 72 });
      let lines = await storedLines(page, view);
      if (lines.reduce((n, l) => n + l.words.join('').length + l.words.length, 0) < 5) {
        scanned = true;
        const canvas = Object.assign(document.createElement('canvas'), { width: view.width, height: view.height });
        await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport: view }).promise;
        design ||= await matchDesign(canvas, designs);
        // Read between the printed header and footer only.
        const mm = DPI / 25.4, size = Math.abs(view.width / mm - 210) < 3 ? 'A4' : 'Letter';
        const top = design ? (design.top - 2) * mm : 0, bottom = design ? design.ft[size] * mm : 0;
        const part = Object.assign(document.createElement('canvas'), { width: view.width, height: Math.max(50, view.height - top - bottom) });
        part.getContext('2d').drawImage(canvas, 0, -top);
        const { arabic, english } = await recognise(part);
        const latinPage = english.data.confidence > arabic.data.confidence + 5;
        lines = latinPage ? mergeWords(english, english) : mergeWords(arabic, english);
      }
      pages.push({ lines, width: view.width });
      onProgress(i / count);
    }
  } finally { await closeWorkers(); pdf.destroy?.(); }
  return { pages, design, scanned };
}
