/**
 * INFRASTRUCTURE — Lazy vendor loader
 * ---------------------------------------------------------------
 * html2canvas, jsPDF and docx are ~1.3 MB together but only needed when the
 * person downloads a file. They are fetched on demand (first export), so the
 * first paint ships almost no JavaScript. Each script loads once.
 */
const SOURCES = {
  html2canvas: 'assets/vendor/html2canvas.min.js',
  jspdf: 'assets/vendor/jspdf.umd.min.js',
  docx: 'assets/vendor/docx.umd.js',
};
/** Only for opening a PDF whose pages are images; never prefetched. */
const ON_DEMAND = { Tesseract: 'assets/vendor/ocr/tesseract.min.js' };
const pending = {};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`failed to load ${src}`));
    document.head.appendChild(s);
  });
}

/** Make sure the named globals exist: ensureVendors('html2canvas', 'jspdf'). */
export function ensureVendors(...names) {
  return Promise.all(names.map(name => {
    if (window[name]) return Promise.resolve();
    return (pending[name] ||= loadScript(SOURCES[name] || ON_DEMAND[name]));
  }));
}

/** Warm the cache in the background once the browser is idle (optional). */
export function prefetchVendors() {
  const run = () => Object.values(SOURCES).forEach(href => {
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.as = 'script'; l.href = href;
    document.head.appendChild(l);
  });
  'requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 8000 }) : setTimeout(run, 4000);
}
