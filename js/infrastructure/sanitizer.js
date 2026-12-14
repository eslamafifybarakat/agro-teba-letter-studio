/**
 * INFRASTRUCTURE — HTML sanitizer
 * ---------------------------------------------------------------
 * Text pasted from Word, a browser or an e-mail arrives as HTML full of
 * styles. We keep only the structure a letter needs (paragraphs, line
 * breaks, bold/italic/underline, lists, tables, alignment) and drop the
 * rest. DOMParser never runs scripts, so parsing is safe.
 */
const ALLOWED = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH']);
const DROP = new Set(['SCRIPT', 'STYLE', 'META', 'LINK', 'TITLE', 'XML', 'IFRAME', 'OBJECT']);
const BLOCKS = new Set(['P', 'UL', 'OL', 'TABLE']);

export function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  // 1) copy allowed elements, unwrap everything else
  const walk = (src, dst) => {
    for (const n of [...src.childNodes]) {
      if (n.nodeType === Node.TEXT_NODE) { dst.appendChild(document.createTextNode(n.textContent.replace(/ /g, ' '))); continue; }
      if (n.nodeType !== Node.ELEMENT_NODE || DROP.has(n.tagName)) continue;
      let tag = n.tagName;
      if (/^H[1-6]$/.test(tag)) tag = 'P';                                       // headings -> paragraphs
      if (tag === 'DIV') tag = n.querySelector('p,div,table,ul,ol') ? null : 'P'; // leaf divs -> paragraphs
      if (!ALLOWED.has(tag)) { walk(n, dst); continue; }
      const el = document.createElement(tag);
      const align = (n.getAttribute('align') || n.style?.textAlign || '').toLowerCase();
      if (['P', 'LI', 'TD', 'TH'].includes(tag) && /^(left|right|center|justify)$/.test(align)) el.style.textAlign = align;
      const bold = /bold|[6-9]00/.test(n.style?.fontWeight || '') && !['B', 'STRONG', 'TH'].includes(tag);
      if (bold) { const b = document.createElement('b'); el.appendChild(b); walk(n, b); } else walk(n, el);
      dst.appendChild(el);
    }
  };
  const flat = document.createElement('div');
  walk(doc.body, flat);

  // 2) wrap loose inline content into paragraphs so every top-level node is a block
  const out = document.createElement('div');
  let p = null;
  for (const n of [...flat.childNodes]) {
    if (n.nodeType === Node.ELEMENT_NODE && BLOCKS.has(n.tagName)) { p = null; out.appendChild(n); continue; }
    if (n.nodeType === Node.TEXT_NODE && !n.textContent.trim() && !p) continue;
    if (!p) { p = document.createElement('p'); out.appendChild(p); }
    p.appendChild(n);
  }
  return out.innerHTML;
}

/** Plain text -> one paragraph per non-empty line. */
export function textToHtml(text, esc) {
  return text.split(/\r?\n/).filter(l => l.trim()).map(l => `<p>${esc(l.trim())}</p>`).join('');
}
