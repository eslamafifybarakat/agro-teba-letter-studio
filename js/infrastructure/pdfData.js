/**
 * INFRASTRUCTURE — Letter data inside the PDF
 * ---------------------------------------------------------------
 * The printed page is an image, so the letter's fields travel in the file as
 * an extra PDF object that readers ignore. Reading looks for its markers in
 * the raw bytes, so no PDF parser is needed.
 */
const START = 'AGROTEBA-LETTER-1:', END = ':AGROTEBA-END';

const toBase64 = text => {
  let bin = '';
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin);
};
const fromBase64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));

export const packLetter = fields => `${START}${toBase64(JSON.stringify(fields))}${END}`;

/** Register the data with a jsPDF document; call before output(). */
export function embedLetter(pdf, fields) {
  const data = packLetter(fields), { events, newObject, out } = pdf.internal;
  let id = 0;
  events.subscribe('postPutResources', () => {
    id = newObject();
    out(`<< /Length ${data.length} >>`); out('stream'); out(data); out('endstream'); out('endobj');
  });
  events.subscribe('putCatalog', () => { if (id) out(`/AgroTebaLetter ${id} 0 R`); });
}

/** @param {ArrayBuffer} buffer  @returns {object|null} the fields, or null when the file has none */
export function readLetter(buffer) {
  const raw = new TextDecoder('latin1').decode(buffer);
  const from = raw.lastIndexOf(START), to = raw.indexOf(END, from);
  if (from < 0 || to < 0) return null;
  try {
    const fields = JSON.parse(fromBase64(raw.slice(from + START.length, to)));
    return fields && typeof fields === 'object' && !Array.isArray(fields) ? fields : null;
  } catch { return null; }
}
