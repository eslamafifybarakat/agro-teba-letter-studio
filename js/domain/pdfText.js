/**
 * DOMAIN — From lines of text to a letter
 * ---------------------------------------------------------------
 * Finds the reference, date, subject, addressee, greeting, body, tables, lists
 * and closing in the lines read from a PDF (infrastructure/pdfReader.js).
 */
import { createLetter } from './letter.js';
import { latinDigits } from './languages.js';

const FIELD = {
  ref: /^(?:رقم\s*الصادر|Ref(?:erence)?\.?(?:\s*No\.?)?)\s*[:：.]\s*/i,
  date: /^(?:التاريخ|تحرير[اً]*\s*في|Date)\s*[:：]?\s*/i,
  subject: /^(?:ال)?موضوع\s*[:：]\s*|^Subject\s*[:：]\s*/i,
};
const GREETING = /^(?:تحية\s*طيبة|السلام\s*عليكم|Dear\b)/i;
const CLOSING = /^(?:و?تفضلوا\s*بقبول|Yours\s|Sincerely|Best\s+regards|Kind\s+regards)/i;
const NOISE = /^(?:يتبع\s*في\s*الصفحة|تابع\s*[–-]|Continued\b)/i;
const BULLET = /^(?:[•●▪◦·*٠ه°-]|٠ه|e|o)\s+(?=\S)/;

const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const tidy = (s, rtl) => (rtl ? s.replace(/\s*,\s*(?=\S)/g, '، ').replace(/,$/, '،').replace(/;/g, '؛') : s)
  .replace(/\s+([،.:؛)])/g, '$1').replace(/\(\s+/g, '(').replace(/\s{2,}/g, ' ').trim();
const textOf = line => tidy(line.words.map(w => w.text).join(' '), line.rtl);

function parseDate(text) {
  const t = latinDigits(text).replace(/\s/g, '');
  const m = t.match(/(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/) || t.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (!m) return '';
  const [y, mo, d] = m[1].length === 4 ? [m[1], m[2], m[3]] : [m[3], m[2], m[1]];
  return +mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 ? `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}` : '';
}

/** Words far apart on one line are table cells. */
function cellsOf(line) {
  const h = line.y1 - line.y0, cells = [];
  line.words.forEach((w, i) => {
    const p = line.words[i - 1], gap = p ? (line.rtl ? p.x0 - w.x1 : w.x0 - p.x1) : Infinity;
    if (gap > h * 1.4) cells.push([w]); else cells.at(-1).push(w);
  });
  return cells.map(ws => ({ text: tidy(ws.map(w => w.text).join(' '), line.rtl), x0: Math.min(...ws.map(w => w.x0)), x1: Math.max(...ws.map(w => w.x1)) }));
}

function tableHtml(rows, rtl) {
  const columns = rows.reduce((a, b) => (b.length > a.length ? b : a)), edge = c => (rtl ? c.x1 : c.x0);
  return `<table>${rows.map((cells, r) => {
    const out = columns.map(() => []);
    for (const c of cells) {
      const at = columns.reduce((best, col, i) => (Math.abs(edge(col) - edge(c)) < Math.abs(edge(columns[best]) - edge(c)) ? i : best), 0);
      out[at].push(c.text);
    }
    const tag = r ? 'td' : 'th';
    return `<tr>${out.map(t => `<${tag}>${esc(t.join(' ')) || ' '}</${tag}>`).join('')}</tr>`;
  }).join('')}</table>`;
}

function bodyHtml(lines) {
  if (!lines.length) return '';
  const left = Math.min(...lines.map(l => l.x0)), right = Math.max(...lines.map(l => l.x1)), width = right - left;
  let html = '', para = [], list = [], rows = [];
  const flushPara = () => { if (para.length) html += `<p>${esc(para.join(' '))}</p>`; para = []; };
  const flushList = () => { if (list.length) html += `<ul>${list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`; list = []; };
  const flushRows = rtl => { if (rows.length) html += tableHtml(rows, rtl); rows = []; };
  let inItem = false;
  lines.forEach((line, i) => {
    const cells = cellsOf(line), text = textOf(line);
    // The header row of a second table starts a new one: its cells differ in number.
    if (cells.length > 1 && !BULLET.test(text)) {
      flushPara(); flushList(); inItem = false;
      if (rows.length && cells.length !== rows[0].length && !cells.some(c => /\d|؟/.test(c.text))) flushRows(line.rtl);
      rows.push(cells);
      return;
    }
    flushRows(line.rtl);
    const next = lines[i + 1];
    const short = (line.rtl ? line.x0 - left : right - line.x1) > width * 0.12;
    const far = next && next.y0 > line.y0 && next.y0 - line.y1 > (line.y1 - line.y0) * 1.3;
    if (BULLET.test(text)) { flushPara(); list.push(text.replace(BULLET, '')); inItem = !short; return; }
    if (inItem) { list[list.length - 1] += ` ${text}`; inItem = !short; return; }
    flushList();
    para.push(text);
    if (short || far) flushPara();
  });
  flushPara(); flushList(); flushRows(lines.at(-1).rtl);
  return html;
}

/** @param {{lines: object[]}[]} pages  @returns {object|null} letter fields */
export function linesToLetter(pages) {
  const lines = pages.flatMap(p => p.lines).filter(l => l.words.length && !NOISE.test(textOf(l)) && /[\p{L}\d؟]/u.test(textOf(l)));
  if (!lines.length) return null;
  const rtl = lines.filter(l => l.rtl).length * 2 >= lines.length;
  const letter = { ...createLetter(rtl ? 'ar' : 'en'), refOn: false, dateOn: false, subjectOn: false, greetOn: false, closeOn: false };
  const rest = [];
  let head = true;
  for (const line of lines) {
    const text = textOf(line);
    if (CLOSING.test(text)) { letter.closeOn = true; break; }          // signatures follow: they have their own card
    const key = head && Object.keys(FIELD).find(k => FIELD[k].test(text));
    if (key === 'ref') { letter.refOn = true; letter.refNo = text.replace(FIELD.ref, ''); continue; }
    if (key === 'date') { letter.dateOn = true; letter.date = parseDate(text) || letter.date; continue; }
    if (key === 'subject') { letter.subjectOn = true; letter.subject = text.replace(FIELD.subject, ''); continue; }
    if (GREETING.test(text) && head) { letter.greetOn = true; letter.heading = rest.splice(0).map(textOf).join(' '); head = false; continue; }
    rest.push(line);
    if (rest.length > 4) head = false;
  }
  letter.body = bodyHtml(rest);
  if (letter.quote !== null) letter.quote = null;
  if (/[0-9]/.test(letter.body) && !/[٠-٩]/.test(letter.body)) letter.digits = 'en';
  return letter;
}
