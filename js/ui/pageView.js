/**
 * UI — Page view
 * ---------------------------------------------------------------
 * Builds one printed page as DOM, in millimetres:
 *   [letterhead image]  (optional: omitted when exporting the text layer)
 *   header rows         ref / date / subject   (first page only)
 *   "continued" marker  page x / n             (following pages)
 *   body                the page's blocks
 *   "continued" note    above the footer       (all pages but the last)
 *   signature block(s)  bottom of the last page
 * The same element is shown scaled in the preview and rendered 1:1 for PDF.
 */
import { esc } from '../shared/dom.js';
import { LETTER_TEXT, formatDate, formatDigits } from '../domain/letter.js';
import { bodyWeight, hasSignature } from '../domain/geometry.js';

/**
 * @param {object} p
 * @param {object} p.letter, p.design, p.geometry
 * @param {HTMLElement[]} p.blocks
 * @param {number} p.index, p.total
 * @param {string|null} p.background  letterhead URL, or null for a transparent text layer
 * @param {boolean} p.preview         show on-screen-only guides (stamp circle)
 */
export function renderPage({ letter, design, geometry: g, blocks, index, total, background, preview }) {
  const t = LETTER_TEXT[letter.lang];
  const rtl = letter.lang === 'ar';
  const near = rtl ? 'right' : 'left', far = rtl ? 'left' : 'right';
  const isLast = index === total - 1;
  const d = v => formatDigits(v, letter.digits);

  /* ---- sheet + optional artwork ---- */
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.style.cssText = `width:${g.W}mm;height:${g.H}mm;${background ? '' : 'background:transparent'}`;
  if (background) { const img = new Image(); img.src = background; img.alt = ''; sheet.appendChild(img); }

  const layer = document.createElement('div');
  layer.className = 'tl';
  layer.lang = letter.lang;
  layer.style.direction = rtl ? 'rtl' : 'ltr';
  sheet.appendChild(layer);

  /* ---- header rows (first page) or continuation marker ---- */
  if (index === 0) {
    // a filled value shows as plain text; an empty one keeps its dotted rule to write on
    const row = (label, value, width) => `<div class="r"${width && !value ? ` style="width:${width}mm"` : ''}><b>${esc(label)}</b>` +
      `<span style="${value ? 'border:0;flex:0 1 auto' : `border-color:${design.dc}`}">${esc(value)}</span></div>`;
    const rows = (letter.refOn ? row(t.ref, d(letter.refNo || ''), 62) : '') +
                 (letter.dateOn ? row(t.date, formatDate(letter.date, letter.digits), 62) : '') +
                 (letter.subjectOn ? row(t.subject, letter.subject || '') : '');
    if (rows) layer.insertAdjacentHTML('beforeend', `<div class="f" style="${near}:${g.side}mm;top:${g.fieldsTop}mm;color:${design.lc}">${rows}</div>`);
  } else {
    layer.insertAdjacentHTML('beforeend', `<div class="pgn" style="${near}:${g.side}mm;top:${g.fieldsTop - 7}mm;color:${design.lc}">${esc(t.contTop)} ${esc(t.page)} ${d(index + 1)} / ${d(total)}</div>`);
  }

  /* ---- body ---- */
  const body = document.createElement('div');
  body.className = 'bd';
  body.style.cssText = `top:${index === 0 ? g.bodyTopFirst : g.bodyTopNext}mm;bottom:${isLast && hasSignature(letter) ? g.bodyBottomWithSig : g.bodyBottom}mm;` +
    `font-size:${letter.fontSize}pt;line-height:${letter.lineHeight};font-weight:${bodyWeight(letter)}`;
  for (const b of blocks) {
    const c = b.cloneNode(true);
    c.querySelectorAll?.('th').forEach(th => { th.style.background = design.lc; });
    if (c.classList?.contains('to')) c.style.color = design.lc;
    // Real markers: html2canvas draws the browser's own on the wrong side of Arabic lists.
    if (c.tagName === 'UL' || c.tagName === 'OL') {
      const first = +(c.getAttribute('start') || 1);
      [...c.children].forEach((li, i) => {
        const mark = document.createElement('span');
        mark.className = 'mk';
        mark.textContent = c.tagName === 'OL' ? `${d(first + i)}.` : '•';
        li.prepend(mark);
      });
    }
    body.appendChild(c);
  }
  layer.appendChild(body);

  /* ---- "continued on next page" ---- */
  if (!isLast) layer.insertAdjacentHTML('beforeend', `<div class="cont" style="${far}:${g.side}mm;bottom:${g.contBottom}mm;color:${design.lc}">${esc(t.cont)} <span>${rtl ? '←' : '→'}</span></div>`);

  /* ---- signatures: title, name, signature space, dotted line, stamp space ---- */
  const signature = (title, name, pos) =>
    `<div class="sig" style="${pos};bottom:${g.sigBottom}mm">` +
      `<div class="t" style="color:${design.lc}">${esc(title || '')}</div><div class="n">${esc(name || '')}</div>` +
      `<div class="sp" style="height:${letter.sigSpace}mm"></div>` +
      (letter.sigLine ? `<div class="l" style="border-color:${design.dc}"></div>` : '') +
      (letter.stampSpace ? `<div class="sp" style="height:${letter.stampSpace}mm">${preview && letter.stampGuide
        ? `<i style="width:${letter.stampSpace - 2}mm;height:${letter.stampSpace - 2}mm;left:50%;top:1mm;transform:translateX(-50%)"></i>` : ''}</div>` : '') +
    `</div>`;
  if (isLast && letter.sigOn) layer.insertAdjacentHTML('beforeend', signature(letter.sigTitle, letter.sigName, `left:${g.side}mm`));
  if (isLast && letter.sig2On) layer.insertAdjacentHTML('beforeend', signature(letter.sig2Title, letter.sig2Name, `left:auto;right:${g.side}mm`));

  return sheet;
}
