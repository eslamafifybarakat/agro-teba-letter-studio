/**
 * DOMAIN — Page geometry
 * ---------------------------------------------------------------
 * Every position on the printed page, in millimetres, derived from the
 * chosen letterhead, paper size and the letter's options. Used by the
 * preview, the PDF export and the Word export so all three agree.
 */
import { PAPER_SIZES, SIDE_MARGIN_MM } from '../config/app.config.js';
import { isPlainPaper } from './letterhead.js';

const FIELD_ROW_MM = 8;      // height of one header row (ref / date / subject)
const FIELD_GAP_MM = 3;      // gap between the header rows and the body
const CONT_ABOVE_FOOTER = 6; // "continued" note: 6 mm above the footer artwork
const BODY_ABOVE_FOOTER = 15;// body text stops 15 mm above the footer on running pages
const SIG_ABOVE_FOOTER = 6;  // signature block sits 6 mm above the footer
const SIG_GAP_MM = 5;        // gap between the body and the signature block

/** Height of a signature block: title + name + signature space + line + stamp space. */
export const signatureHeight = l => 15 + (l.sigSpace || 12) + (l.stampSpace || 0);

/** Does the last page carry at least one signature block? */
export const hasSignature = l => !!(l.sigOn || l.sig2On);

/** Body font weight (plain papers print slightly bolder). */
export const bodyWeight = l => isPlainPaper(l.design) ? 600 : 400;

/** Full geometry of a page for this letter on this letterhead. */
export function pageGeometry(letter, design) {
  const paper = PAPER_SIZES[letter.size];
  const footer = design.ft[letter.size];
  const rows = (letter.refOn ? 1 : 0) + (letter.dateOn ? 1 : 0) + (letter.subjectOn ? 1 : 0);
  const fieldsTop = design.top;
  return {
    W: paper.w, H: paper.h, side: SIDE_MARGIN_MM,
    fieldsTop,
    bodyTopFirst: fieldsTop + (rows ? rows * FIELD_ROW_MM + FIELD_GAP_MM : 0),
    bodyTopNext: fieldsTop - 2,
    contBottom: footer + CONT_ABOVE_FOOTER,
    bodyBottom: footer + BODY_ABOVE_FOOTER,
    sigBottom: footer + SIG_ABOVE_FOOTER,
    bodyBottomWithSig: footer + SIG_ABOVE_FOOTER + signatureHeight(letter) + SIG_GAP_MM,
  };
}

/** Height (mm) available to the body on page `index`. */
export function bodyHeightMM(g, index, isLastWithSig) {
  const top = index === 0 ? g.bodyTopFirst : g.bodyTopNext;
  return g.H - top - (isLastWithSig ? g.bodyBottomWithSig : g.bodyBottom);
}
