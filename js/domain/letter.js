/**
 * DOMAIN — Letter
 * ---------------------------------------------------------------
 * The Letter aggregate: its default state, the fixed wording printed
 * on the page in each letter language, and value formatting rules
 * (dates, digits). Pure functions only: no DOM, no storage, no I/O.
 */

/** Fixed wording printed on the letter, per letter language. */
export const LETTER_TEXT = Object.freeze({
  ar: {
    ref: 'رقم الصادر:', date: 'التاريخ:', subject: 'الموضوع:',
    greet: 'تحية طيبة وبعد،،،',
    close: 'وتفضلوا بقبول فائق الاحترام والتقدير،،،',
    sigTitle: 'رئيس مجلس الإدارة', sigName: 'مهندس/ حسن عبدالعزيز بركات',
    sig2Title: 'رئيس مجلس إدارة شركة أجرو طيبة', sig2Name: 'مهندس/ أحمد عبدالعزيز بركات',
    cont: 'يتبع في الصفحة التالية', contTop: 'تابع –', page: 'صفحة',
    tableHead: ['م', 'البيان', 'القيمة'],
  },
  en: {
    ref: 'Ref.:', date: 'Date:', subject: 'Subject:',
    greet: 'Dear Sir / Madam,',
    close: 'Yours sincerely,',
    sigTitle: 'Chairman of the Board', sigName: 'Eng. Hassan Abdelaziz Barakat',
    sig2Title: 'Chairman, Agro Teba Company', sig2Name: 'Eng. Ahmed Abdelaziz Barakat',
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

/** Bring an old/partial draft up to the current shape. */
export function normaliseLetter(raw) {
  const base = createLetter(raw?.lang === 'en' ? 'en' : 'ar');
  const l = { ...base, ...(raw || {}) };
  // migrate v1 keys
  if (raw && 'fs' in raw) l.fontSize = +raw.fs;
  if (raw && 'lh' in raw) l.lineHeight = +raw.lh;
  if (raw && 'hc' in raw) l.headingCenter = !!raw.hc;
  if (!SIGNATURE_SPACES_MM.includes(+l.sigSpace)) l.sigSpace = 12;
  if (!STAMP_SPACES_MM.includes(+l.stampSpace)) l.stampSpace = 0;
  return l;
}
