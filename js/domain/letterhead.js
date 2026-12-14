/**
 * DOMAIN — Letterhead catalog
 * ---------------------------------------------------------------
 * A Letterhead is one paper design. Its measurements come from
 * data/designs.json and were taken from the artwork itself:
 *   top — mm from the page top where the date/subject block starts
 *   ft  — mm from the page bottom where the footer artwork begins (per size)
 *   lc  — accent colour for labels, headings and table headers
 *   dc  — colour of the dotted rules
 */

/** Wrap the raw JSON into a small catalog object. */
export function createCatalog(json) {
  const list = json.designs;
  const byCode = Object.fromEntries(list.map(d => [d.code, d]));
  return {
    list,
    codes: list.map(d => d.code),
    get: code => byCode[code] || list[0],
    has: code => code in byCode,
  };
}

/** Plain papers print the body a touch bolder so it holds up on office printers. */
export const isPlainPaper = code => code.startsWith('blank');

/** Display name; plain papers have localised names. */
export function designName(design, uiText) {
  if (design.code === 'blank') return uiText.plain;
  if (design.code === 'blankwm') return uiText.plainWm;
  return design.name;
}
