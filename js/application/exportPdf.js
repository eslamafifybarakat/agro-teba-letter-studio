/**
 * APPLICATION — Export to PDF
 * ---------------------------------------------------------------
 * For each page:
 *   1. draw the 300-dpi letterhead artwork on a canvas,
 *   2. render the text layer (same DOM as the preview, at 1:1) with
 *      html2canvas on a transparent background and draw it on top,
 *   3. add the page to a jsPDF document of the exact paper size.
 * The printed fields are stored in the file too, so it can be opened again.
 * Libraries: window.html2canvas, window.jspdf (loaded in index.html).
 *
 * @param {object} p
 * @param {object} p.letter, p.design, p.geometry, p.pages
 * @param {(blocks,index,total)=>HTMLElement} p.renderTextPage  ui/pageView.js
 * @param {HTMLElement} p.stage   off-screen container for rendering
 * @param {string} p.artworkUrl   300-dpi letterhead JPEG
 * @param {number} p.dpi          200 | 300
 * @param {(fraction:number)=>void} p.onProgress
 * @returns {Promise<Blob>}
 */
import { PX_PER_MM, BRAND } from '../config/app.config.js';
import { printedFields } from '../domain/letter.js';
import { loadImage } from '../infrastructure/assets.js';
import { embedLetter } from '../infrastructure/pdfData.js';
import { ensureVendors } from '../infrastructure/vendor.js';

export async function exportPdf({ letter, geometry: g, pages, renderTextPage, stage, artworkUrl, dpi, onProgress }) {
  await Promise.all([document.fonts.ready, ensureVendors('html2canvas', 'jspdf')]);   // libraries load on first export
  onProgress(0.05);
  const art = await loadImage(artworkUrl);
  onProgress(0.12);

  const cw = Math.round(g.W / 25.4 * dpi), ch = Math.round(g.H / 25.4 * dpi);
  const pdf = new window.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: [g.W, g.H], compress: true });
  pdf.setProperties({ title: letter.subject || 'Letter', author: BRAND.author, creator: BRAND.creator });
  embedLetter(pdf, printedFields(letter));

  for (let i = 0; i < pages.length; i++) {
    const sheet = renderTextPage(pages[i], i, pages.length);
    stage.replaceChildren(sheet);
    const text = await window.html2canvas(sheet, {
      backgroundColor: null, scale: dpi / 96, logging: false,
      width: g.W * PX_PER_MM, height: g.H * PX_PER_MM,
    });
    const canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(art, 0, 0, cw, ch);
    ctx.drawImage(text, 0, 0, cw, ch);
    if (i) pdf.addPage([g.W, g.H], 'p');
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, g.W, g.H, undefined, 'FAST');
    onProgress(0.12 + 0.85 * (i + 1) / pages.length);
  }
  stage.replaceChildren();
  return pdf.output('blob');
}
