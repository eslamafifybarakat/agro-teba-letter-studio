/**
 * DOMAIN — Letter
 * ---------------------------------------------------------------
 * The Letter aggregate: its default state, the fixed wording printed
 * on the page in each letter language, and value formatting rules
 * (dates, digits). Pure functions only: no DOM, no storage, no I/O.
 */

import { MORE_LETTER_TEXT } from './letter.i18n.js';

/** Fixed wording printed on the letter, per letter language. */
export const LETTER_TEXT = Object.freeze({
  ...MORE_LETTER_TEXT,
  ar: {
    ref: 'رقم الصادر:', date: 'التاريخ:', subject: 'الموضوع:',
    greet: 'تحية طيبة وبعد،،،',
    close: 'وتفضلوا بقبول فائق الاحترام والتقدير،،،',
    sigTitle: 'رئيس مجلس إدارة شركة أجرو طيبة', sigName: 'مهندس/ حسن عبدالعزيز بركات',
    sig2Title: 'نائب رئيس مجلس إدارة شركة أجرو طيبة', sig2Name: 'مهندس/ أحمد عبدالعزيز بركات',
    cont: 'يتبع في الصفحة التالية', contTop: 'تابع –', page: 'صفحة',
    tableHead: ['م', 'البيان', 'القيمة'],
  },
  en: {
    ref: 'Ref.:', date: 'Date:', subject: 'Subject:',
    greet: 'Dear Sir / Madam,',
    close: 'Yours sincerely,',
    sigTitle: 'Chairman, Agro Teba Company', sigName: 'Eng. Hassan Abdelaziz Barakat',
    sig2Title: 'Vice Chairman, Agro Teba Company', sig2Name: 'Eng. Ahmed Abdelaziz Barakat',
    cont: 'Continued on next page', contTop: 'Continued –', page: 'Page',
    tableHead: ['No.', 'Item', 'Value'],
  },
});

/** Allowed option values (used to validate a stored draft). */
export const SIGNATURE_SPACES_MM = [8, 12, 16];
export const STAMP_SPACES_MM = [0, 18, 26];

/** Today's local date as YYYY-MM-DD (never toISOString: that is UTC). */
export function todayISO(now = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** A fresh letter with every field at its default. */
export function createLetter(lang = 'ar') {
  const t = LETTER_TEXT[lang];
  return {
    design: 'd11', size: 'A4', lang, digits: lang === 'ar' ? 'ar' : 'en',
    // header fields
    refOn: false, refNo: '', dateOn: true, date: todayISO(), subjectOn: true, subject: '',
    heading: '', headingCenter: false, greetOn: true,
    // body (sanitised HTML) and typography
    body: '', fontSize: 11, lineHeight: 1.8,
    // closing line
    closeOn: true, closing: t.close,
    // signatures
    sigOn: true, sigTitle: t.sigTitle, sigName: t.sigName,
    sig2On: false, sig2Title: '', sig2Name: '',
    sigSpace: 12, stampSpace: 0, sigLine: true, stampGuide: false,
    // the quotation this letter was made from (domain/quote.js), so its prices can be reopened
    quote: null,
  };
}

/** Convert Western digits to Arabic-Indic when the letter asks for them. */
export function formatDigits(value, digits) {
  return digits === 'ar' ? String(value).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(value);
}

/** "2026-12-14" -> "١٤ / ١٢ / ٢٠٢٦" (or Latin digits). */
export function formatDate(iso, digits) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return formatDigits(`${d} / ${m} / ${y}`, digits);
}

/**
 * Switch the letter language. Texts still at their default wording follow
 * the new language; anything the person edited is kept as written.
 */
export function switchLanguage(letter, lang) {
  const from = LETTER_TEXT[letter.lang], to = LETTER_TEXT[lang];
  const next = { ...letter, lang, digits: lang === 'ar' ? 'ar' : 'en' };
  const pairs = [['closing', 'close'], ['sigTitle', 'sigTitle'], ['sigName', 'sigName'], ['sig2Title', 'sig2Title'], ['sig2Name', 'sig2Name']];
  for (const [field, key] of pairs) if (letter[field] === from[key]) next[field] = to[key];
  return next;
}

/** Default job titles before 31 December 2026, per field. */
const OLD_TITLES = {
  sigTitle: { ar: 'رئيس مجلس الإدارة', en: 'Chairman of the Board' },
  sig2Title: { ar: 'رئيس مجلس إدارة شركة أجرو طيبة', en: 'Chairman, Agro Teba Company' },
};

/** A draft still carrying an old default title gets the current one; edited titles stay. */
export function updateTitles(letter) {
  const next = { ...letter };
  for (const field of Object.keys(OLD_TITLES)) if (letter[field] === OLD_TITLES[field][letter.lang]) next[field] = LETTER_TEXT[letter.lang][field];
  return next;
}

/** Bring an old/partial draft up to the current shape. */
export function normaliseLetter(raw) {
  const base = createLetter(Object.hasOwn(LETTER_TEXT, raw?.lang ?? '') ? raw.lang : 'ar');
  const l = { ...base, ...(raw || {}) };
  // migrate v1 keys
  if (raw && 'fs' in raw) l.fontSize = +raw.fs;
  if (raw && 'lh' in raw) l.lineHeight = +raw.lh;
  if (raw && 'hc' in raw) l.headingCenter = !!raw.hc;
  if (!SIGNATURE_SPACES_MM.includes(+l.sigSpace)) l.sigSpace = 12;
  if (!STAMP_SPACES_MM.includes(+l.stampSpace)) l.stampSpace = 0;
  return l;
}

/** Fields that are printed only while their switch is on. */
const SWITCHED = {
  refOn: ['refNo'], dateOn: ['date'], subjectOn: ['subject'], closeOn: ['closing'],
  sigOn: ['sigTitle', 'sigName'], sig2On: ['sig2Title', 'sig2Name'],
};

/** What may travel inside a file sent to others: only what the page itself shows. */
export function printedFields(letter) {
  const { quote, ...fields } = letter;
  for (const [flag, keys] of Object.entries(SWITCHED)) if (!fields[flag]) keys.forEach(key => delete fields[key]);
  return fields;
}

/**
 * A letter from a file: anyone can edit a file, so keep known fields of the
 * right type and range only. The body still has to go through the sanitizer.
 */
export function letterFromFile(raw) {
  const base = createLetter(Object.hasOwn(LETTER_TEXT, raw?.lang ?? '') ? raw.lang : 'ar');
  const known = Object.fromEntries(Object.keys(base)
    .filter(key => key !== 'quote' && Object.hasOwn(raw || {}, key) && typeof raw[key] === typeof base[key])
    .map(key => [key, raw[key]]));
  const l = normaliseLetter({ ...known, lang: base.lang });
  if (!['A4', 'Letter'].includes(l.size)) l.size = base.size;
  if (!['ar', 'en'].includes(l.digits)) l.digits = base.digits;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(l.date)) l.date = base.date;
  if (!(l.fontSize >= 8 && l.fontSize <= 20)) l.fontSize = base.fontSize;
  if (!(l.lineHeight >= 1 && l.lineHeight <= 3)) l.lineHeight = base.lineHeight;
  return l;
}
