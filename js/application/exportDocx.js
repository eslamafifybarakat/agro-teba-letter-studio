/**
 * APPLICATION — Export to Word (.docx)
 * ---------------------------------------------------------------
 * The letterhead artwork goes into the page header as a full-page picture
 * behind the text, so it repeats on every page. The letter itself is
 * written as real, editable Word paragraphs, lists and tables.
 * Signatures are Word frames anchored to the page: consecutive paragraphs
 * with identical frame settings form one fixed box at the bottom.
 * Library: window.docx (docx v8, loaded in index.html).
 *
 * @param {object} p
 * @param {object} p.letter, p.design, p.geometry
 * @param {HTMLElement[]} p.blocks      composeBlocks() output (unpaginated: Word paginates itself)
 * @param {ArrayBuffer|null} p.artwork  300-dpi letterhead JPEG bytes, or null for no background
 * @returns {Promise<Blob>}
 */
import { PX_PER_MM, BRAND } from '../config/app.config.js';
import { LETTER_TEXT, formatDate, formatDigits } from '../domain/letter.js';
import { signatureHeight } from '../domain/geometry.js';
import { ensureVendors } from '../infrastructure/vendor.js';

const SIG_WIDTH_MM = 66;
const twips = mm => Math.round(mm * 56.6929);     // 1 mm = 56.69 twips
const hex = c => c.replace('#', '');

export async function exportDocx({ letter, design, geometry: g, blocks, artwork }) {
  await ensureVendors('docx');                                  // library loads on first export
  const D = window.docx;
  const t = LETTER_TEXT[letter.lang];
  const rtl = letter.lang === 'ar';
  const size = Math.round(letter.fontSize * 2);                 // half-points
  const line = Math.round(240 * letter.lineHeight / 1.87);      // Cairo's natural line ≈ 1.87em
  const font = { ascii: 'Cairo', hAnsi: 'Cairo', cs: 'Cairo', eastAsia: 'Cairo' };

  /* ---------- text runs & paragraphs ---------- */
  const run = (text, o = {}) => new D.TextRun({
    text, font, size, sizeComplexScript: size, rightToLeft: rtl, ...o,
    boldComplexScript: o.bold, italicsComplexScript: o.italics,
  });
  const alignOf = (el, fallback) => {
    const a = el.style?.textAlign;
    if (a === 'center') return D.AlignmentType.CENTER;
    if (a === 'justify') return D.AlignmentType.BOTH;
    if (a === 'right') return rtl ? D.AlignmentType.START : D.AlignmentType.END;
    if (a === 'left') return rtl ? D.AlignmentType.END : D.AlignmentType.START;
    return fallback;
  };
  /** Inline content (text, <b>, <i>, <u>, <br>) -> TextRuns. */
  const inline = (node, fmt = {}) => {
    const out = [];
    for (const n of node.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) { if (n.textContent) out.push(run(n.textContent.replace(/\s+/g, ' '), { ...fmt })); continue; }
      if (n.nodeType !== Node.ELEMENT_NODE) continue;
      if (n.tagName === 'BR') { out.push(new D.TextRun({ break: 1 })); continue; }
      const f = { ...fmt };
      if (n.tagName === 'B' || n.tagName === 'STRONG') f.bold = true;
      if (n.tagName === 'I' || n.tagName === 'EM') f.italics = true;
      if (n.tagName === 'U') f.underline = {};
      out.push(...inline(n, f));
    }
    return out;
  };
  const para = (el, o = {}) => new D.Paragraph({
    bidirectional: rtl, alignment: alignOf(el, o.align ?? D.AlignmentType.BOTH),
    spacing: { after: o.after ?? Math.round(size * 5.5), before: o.before ?? 0, line },
    children: inline(el, o.fmt || {}), ...(o.extra || {}),
  });

  const children = [];

  /* ---------- header rows: ref / date / subject ---------- */
  const rows = [
    letter.refOn && [t.ref, formatDigits(letter.refNo || '', letter.digits)],
    letter.dateOn && [t.date, formatDate(letter.date, letter.digits)],
    letter.subjectOn && [t.subject, letter.subject],
  ].filter(Boolean);
  rows.forEach(([label, value], i) => children.push(new D.Paragraph({
    bidirectional: rtl, alignment: D.AlignmentType.START,
    spacing: { after: i === rows.length - 1 ? 360 : 60, line: 276 },
    children: [
      run(label + '  ', { bold: true, color: hex(design.lc), size: 21, sizeComplexScript: 21 }),
      value ? run(value, { bold: true, size: 21, sizeComplexScript: 21 })
            : run('…………………………………', { color: hex(design.dc), size: 21, sizeComplexScript: 21 }),
    ],
  })));

  /* ---------- flowing blocks ---------- */
  const contentW = twips(g.W - 2 * g.side);
  const noBorder = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  for (const b of blocks) {
    const tag = b.tagName;
    if (tag === 'P' || tag === 'DIV') {
      if (b.className === 'to') children.push(para(b, { fmt: { bold: true, color: hex(design.lc) }, align: letter.headingCenter ? D.AlignmentType.CENTER : D.AlignmentType.START, after: 120 }));
      else if (b.className === 'gr') children.push(para(b, { fmt: { bold: true }, align: D.AlignmentType.START, after: 80 }));
      else if (b.className === 'cl') children.push(para(b, { fmt: { bold: true }, align: D.AlignmentType.CENTER, before: 160 }));
      else children.push(para(b));
    } else if (tag === 'UL' || tag === 'OL') {
      [...b.children].forEach(li => children.push(para(li, { after: 30, extra: { numbering: { reference: tag === 'OL' ? 'num' : 'bul', level: 0 } } })));
      children.push(new D.Paragraph({ spacing: { after: 60 }, children: [] }));
    } else if (tag === 'TABLE') {
      const trs = [...b.querySelectorAll('tr')];
      const cols = Math.max(...trs.map(r => r.cells.length));
      // Columns share the width by their longest text, so a "No." column doesn't take a fifth of the page.
      const weights = Array.from({ length: cols }, (_, i) => Math.min(30, Math.max(5, ...trs.map(r => (r.cells[i]?.textContent || '').length))));
      const weight = weights.reduce((a, b) => a + b, 0);
      const cw = weights.map(w => Math.floor((contentW * w) / weight));
      children.push(new D.Table({
        width: { size: cw.reduce((a, b) => a + b, 0), type: D.WidthType.DXA }, columnWidths: cw, visuallyRightToLeft: rtl,
        rows: trs.map((r, ri) => new D.TableRow({
          tableHeader: !!r.querySelector('th'),
          children: [...r.cells].map((c, ci) => {
            const th = c.tagName === 'TH';
            return new D.TableCell({
              width: { size: cw[ci], type: D.WidthType.DXA },
              shading: th ? { type: D.ShadingType.CLEAR, fill: hex(design.lc), color: 'auto' }
                          : (ri % 2 ? undefined : { type: D.ShadingType.CLEAR, fill: 'F5F8F6', color: 'auto' }),
              margins: { top: 70, bottom: 70, left: 110, right: 110 },
              borders: { top: noBorder, left: noBorder, right: noBorder, bottom: { style: D.BorderStyle.SINGLE, size: 4, color: 'DCE3DE' } },
              children: [new D.Paragraph({ bidirectional: rtl, alignment: D.AlignmentType.START, spacing: { after: 0, line: 276 }, children: inline(c, th ? { bold: true, color: 'FFFFFF' } : {}) })],
            });
          }),
        })),
      }));
      children.push(new D.Paragraph({ spacing: { after: 120 }, children: [] }));
    }
  }

  /* ---------- signatures: fixed frames at the bottom of the last page ---------- */
  const sigH = signatureHeight(letter);
  const signature = (xMM, title, name) => {
    const frame = {
      type: 'absolute', position: { x: twips(xMM), y: twips(g.H - g.sigBottom - sigH) },
      width: twips(SIG_WIDTH_MM), height: twips(sigH),
      anchor: { horizontal: D.FrameAnchorType.PAGE, vertical: D.FrameAnchorType.PAGE },
      wrap: D.FrameWrap.AROUND, rule: D.HeightRule.EXACT,
    };
    const fp = (runs, after) => new D.Paragraph({ frame, alignment: D.AlignmentType.CENTER, spacing: { after, line: 276 }, children: runs });
    children.push(fp([run(title || '', { bold: true, color: hex(design.lc) })], 30));
    children.push(fp([run(name || '', { bold: true, size: 21, sizeComplexScript: 21 })], twips(letter.sigSpace)));       // signature space
    children.push(fp([run(letter.sigLine ? '……………………………………………' : ' ', { color: hex(design.dc), size: 18 })], twips(letter.stampSpace || 0))); // stamp space below
  };
  if (letter.sigOn) signature(g.side, letter.sigTitle, letter.sigName);
  if (letter.sig2On) signature(g.W - g.side - SIG_WIDTH_MM, letter.sig2Title, letter.sig2Name);

  /* ---------- letterhead artwork behind the text, on every page ---------- */
  const headers = artwork ? {
    default: new D.Header({ children: [new D.Paragraph({ children: [new D.ImageRun({
      type: 'jpg', data: artwork,
      transformation: { width: Math.round(g.W * PX_PER_MM), height: Math.round(g.H * PX_PER_MM) },
      floating: {
        horizontalPosition: { relative: D.HorizontalPositionRelativeFrom.PAGE, offset: 0 },
        verticalPosition: { relative: D.VerticalPositionRelativeFrom.PAGE, offset: 0 },
        behindDocument: true, allowOverlap: true, lockAnchor: true, wrap: { type: D.TextWrappingType.NONE },
      },
    })] })] }),
  } : undefined;

  const doc = new D.Document({
    creator: BRAND.author, title: letter.subject || 'Letter',
    styles: { default: { document: { run: { font, size, sizeComplexScript: size } } } },
    numbering: { config: [
      { reference: 'bul', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '•', alignment: D.AlignmentType.START, style: { paragraph: { indent: { start: 560, hanging: 280 } } } }] },
      { reference: 'num', levels: [{ level: 0, format: D.LevelFormat.DECIMAL, text: '%1.', alignment: D.AlignmentType.START, style: { paragraph: { indent: { start: 560, hanging: 320 } } } }] },
    ] },
    sections: [{
      properties: { page: {
        size: { width: twips(g.W), height: twips(g.H) },
        margin: { top: twips(g.fieldsTop), bottom: twips(g.bodyBottom), left: twips(g.side), right: twips(g.side), header: 0, footer: 0 },
      } },
      headers, children,
    }],
  });
  return D.Packer.toBlob(doc);
}
