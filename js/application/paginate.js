/**
 * APPLICATION — Pagination
 * ---------------------------------------------------------------
 * Fills pages with blocks until each page's body area is full.
 *  • A paragraph that doesn't fit is split at a word boundary
 *    (inline bold/italic/underline is preserved across the split).
 *  • A list is split between items; a numbered list continues its count.
 *  • A table is split between rows and its header row is repeated.
 *  • The last page reserves room for the signature block(s).
 * Heights are measured with a hidden element styled exactly like the
 * printed body (see createMeasurer), so screen and export agree.
 */
import { PX_PER_MM } from '../config/app.config.js';
import { bodyHeightMM, bodyWeight, hasSignature } from '../domain/geometry.js';

/** Hidden measuring box. `configure` styles it like the body of the current letter. */
export function createMeasurer(el) {
  return {
    configure(letter, g) {
      el.className = 'bd';
      el.style.cssText = `width:${g.W - 2 * g.side}mm;font-size:${letter.fontSize}pt;line-height:${letter.lineHeight};` +
        `font-weight:${bodyWeight(letter)};direction:${letter.lang === 'ar' ? 'rtl' : 'ltr'};font-family:var(--letter-font)`;
    },
    /** Height in px of these blocks stacked together. */
    height(nodes) {
      el.replaceChildren(...nodes.map(n => n.cloneNode(true)));
      return el.getBoundingClientRect().height;
    },
  };
}

/** Try to split one block so its first part fits; returns [fits, rest] or null. */
function splitBlock(el, fits) {
  const tag = el.tagName;

  if (tag === 'UL' || tag === 'OL') {                       // ---- lists: between items
    const items = [...el.children];
    if (items.length < 2) return null;
    const take = k => { const a = el.cloneNode(false); items.slice(0, k).forEach(li => a.appendChild(li.cloneNode(true))); return a; };
    let k = 0;
    for (let i = 1; i <= items.length; i++) { if (fits(take(i))) k = i; else break; }
    if (!k || k === items.length) return null;
    const rest = el.cloneNode(false);
    items.slice(k).forEach(li => rest.appendChild(li.cloneNode(true)));
    if (tag === 'OL') rest.setAttribute('start', (+(el.getAttribute('start') || 1)) + k);
    return [take(k), rest];
  }

  if (tag === 'TABLE') {                                    // ---- tables: between rows, header repeated
    const rows = [...el.querySelectorAll('tr')];
    const head = rows[0]?.querySelector('th') ? rows[0] : null;
    const body = head ? rows.slice(1) : rows;
    if (body.length < 2) return null;
    const build = list => {
      const t = el.cloneNode(false), tb = document.createElement('tbody');
      if (head) tb.appendChild(head.cloneNode(true));
      list.forEach(r => tb.appendChild(r.cloneNode(true)));
      t.appendChild(tb); return t;
    };
    let k = 0;
    for (let i = 1; i <= body.length; i++) { if (fits(build(body.slice(0, i)))) k = i; else break; }
    if (!k || k === body.length) return null;
    return [build(body.slice(0, k)), build(body.slice(k))];
  }

  // ---- paragraphs: binary search over word boundaries
  const cuts = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, re = /\s+|[\u3001-\u30ff\u3400-\u9fff\uff00-\uffef](?=[\u3040-\u30ff\u3400-\u9fff])/g; let m;   // Chinese and Japanese have no spaces
    while ((m = re.exec(n.data))) cuts.push([n, m.index + m[0].length]);
  }
  if (cuts.length < 2) return null;
  const part = (from, to) => {
    const r = document.createRange();
    from ? r.setStart(...from) : r.setStart(el, 0);
    to ? r.setEnd(...to) : r.setEnd(el, el.childNodes.length);
    const e = el.cloneNode(false); e.appendChild(r.cloneContents()); return e;
  };
  let lo = 0, hi = cuts.length - 1, best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (fits(part(null, cuts[mid]))) { best = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (best < 1) return null;
  const rest = part(cuts[best], null);
  rest.classList.remove('to');
  return [part(null, cuts[best]), rest];
}

/** Greedy fill starting at page `startIndex`. */
function fill(queue, startIndex, limitPx, measurer) {
  const pages = []; let cur = []; let index = startIndex;
  while (queue.length) {
    const blk = queue.shift();
    const limit = limitPx(index);
    if (measurer.height([...cur, blk]) <= limit) { cur.push(blk); continue; }
    const parts = splitBlock(blk, n => measurer.height([...cur, n]) <= limit);
    if (parts) { cur.push(parts[0]); queue.unshift(parts[1]); }
    else if (!cur.length) cur.push(blk);         // a single block taller than a page: accept it
    else queue.unshift(blk);
    pages.push(cur); cur = []; index++;
  }
  pages.push(cur);
  return pages;
}

/**
 * Paginate the letter. Returns an array of pages, each an array of blocks.
 * @param blocks    output of composeBlocks()
 * @param g         page geometry (domain/geometry.js)
 * @param letter    the Letter
 * @param measurer  createMeasurer(...) instance, already configured
 */
export function paginate(blocks, g, letter, measurer) {
  const px = mm => mm * PX_PER_MM;
  let pages = fill([...blocks], 0, i => px(bodyHeightMM(g, i, false)), measurer);
  if (hasSignature(letter)) {
    const last = pages.length - 1;
    if (measurer.height(pages[last]) > px(bodyHeightMM(g, last, true))) {
      const tail = pages.pop();
      pages = pages.concat(fill(tail, last, i => px(bodyHeightMM(g, i, true)), measurer));
    }
  }
  return pages;
}
