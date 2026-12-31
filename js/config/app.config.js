/**
 * App configuration — the single place for paths and fixed numbers.
 * Nothing in here touches the DOM.
 */

/** CSS pixels per millimetre at 96 dpi (the browser's reference resolution). */
export const PX_PER_MM = 96 / 25.4;

/** Paper sizes in millimetres, with the label shown in the UI in centimetres. */
export const PAPER_SIZES = Object.freeze({
  A4:     { w: 210,   h: 297,   cm: '21 × 29.7' },
  Letter: { w: 215.9, h: 279.4, cm: '21.59 × 27.94' },
});

/** Side margin of the letter text, in mm (matches the letterhead artwork). */
export const SIDE_MARGIN_MM = 14;

/** Raise it whenever the letterheads change: browsers keep the images for a month. */
const ARTWORK = 2;

/** Where the static data and artwork live (relative to index.html). */
export const PATHS = Object.freeze({
  designs:   'data/designs.json',
  templates: 'data/templates.json',
  /** Letterhead background: "view" = 120-dpi WebP for the screen, "hd" = 300-dpi JPEG for PDF/Word export. */
  letterhead: (code, size, variant) => `assets/letterheads/${code}_${size}_${variant}.${variant === 'hd' ? 'jpg' : 'webp'}?v=${ARTWORK}`,
  thumb: code => `assets/thumbs/${code}.webp?v=${ARTWORK}`,
});

/** localStorage key for the draft kept in this browser. Bump the suffix on breaking changes. */
export const STORAGE_KEY = 'agroteba-letter-v2';
export const QUOTE_KEY = 'agroteba-quote-v1';
export const HISTORY_KEY = 'agroteba-history-v1';
export const TRANSLATIONS_KEY = 'agroteba-translations-v1';
export const EDITING_KEY = 'agroteba-editing-v1';

/** Branding written into exported files. */
export const BRAND = Object.freeze({
  author: 'Agro Teba International',
  creator: 'Agro Teba Letter Studio',
  filePrefix: 'AgroTeba',
});
