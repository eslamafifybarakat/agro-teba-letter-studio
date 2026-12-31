/**
 * DOMAIN — Languages
 * ---------------------------------------------------------------
 * The languages of the interface and of the letters, and the rules that keep a
 * machine translation safe for official paper: company and product names are
 * fixed, texts are cut to the size the service takes, numbers are compared.
 */
export const LANGUAGES = Object.freeze({
  ar: { name: 'العربية', short: 'ع', code: 'ar' },
  en: { name: 'English', short: 'EN', code: 'en' },
  zh: { name: '中文', short: '中', code: 'zh-CN' },
  ru: { name: 'Русский', short: 'RU', code: 'ru' },
  ja: { name: '日本語', short: '日', code: 'ja' },
  hi: { name: 'हिन्दी', short: 'हि', code: 'hi' },
});
export const isLanguage = lang => Object.hasOwn(LANGUAGES, lang ?? '');

/** The language a piece of text is written in, by its letters; '' when there is nothing to translate. */
export function detectLanguage(text, letterLang) {
  const count = re => (text.match(re) || []).length;
  const latinWords = text.match(/\b[A-Za-z]*[a-z][A-Za-z]*\b/g) || [];
  const kana = count(/[\u3040-\u30ff]/g), han = count(/[\u3400-\u9fff]/g);
  const scores = {
    ar: count(/\p{Script=Arabic}/gu), ru: count(/\p{Script=Cyrillic}/gu), hi: count(/\p{Script=Devanagari}/gu),
    [kana || letterLang === 'ja' ? 'ja' : 'zh']: (kana + han) * 3,
  };
  const [best, score] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  if (score) return best;
  if (/^\S+@\S+$|^(https?:|www\.)/.test(text.trim())) return '';
  // A few Latin words inside a letter in another script are a product name or a code.
  return latinWords.join('').length > 1 && (letterLang === 'en' || latinWords.length > 3) ? 'en' : '';
}

export const latinDigits = value => String(value)
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, ',');

/* ---- names that must never be translated ---- */
const PRODUCTS = [
  ['سولو فيوجرال', 'Solo Vugral'], ['فيوجرال', 'Vugral'], ['فوجرال', 'Vugral'], ['أجرو كي تي اس', 'AGRO KTS'], ['أجرو كيماج', 'AGRO Keymag'],
  ['النورس', 'AL-NORAS'], ['نيترو كال', 'NITRO CAL'], ['نترو كال', 'NITRO CAL'], ['أجرو ماب', 'AGRO-MAP'], ['أجرو مالتي بافاريك', 'AGRO MULTI Bavaric'],
  ['كيوميت هيوميك', 'CUOMET HUMIC'], ['توب أكتيفال', 'TOP ACTIVAL'], ['دورفينوس', 'Dorvenos'], ['لامبورجيني', 'Lamborginy'], ['أجرو روت', 'AGRO ROT'],
  ['فيجرو سلفوكسان', 'VIGRO SULPHOXAN'], ['نيما داي', 'NEMA DIE'], ['أجرو بوتا كان', 'AGRO POTA KAN'], ['كي تي ماكس', 'KT MAX'], ['أجرو ماكسيموس', 'Agro-Macsemos'],
];
const loose = ar => ar.replace(/[أإآا]/g, '[أإآا]').replace(/ /g, '[\\s-]+');
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TO_LATIN = [
  [/(?:شركة\s+)?[أا]جرو\s+طيبة\s+(?:[إا]نترناشيونال|الدولية)(?:\s+للتنمية\s+الزراعية\s+والصناعية)?/g, 'Agro Teba International'],
  [/[أا]جرو\s+طيبة/g, 'Agro Teba'],
  ...PRODUCTS.map(([ar, en]) => [new RegExp(`(?<!\\p{L})${loose(ar)}(?!\\p{L})`, 'gu'), en]),
];
const TO_ARABIC = [
  [/\bAgro\s+Teba\s+International\b/gi, 'أجرو طيبة انترناشيونال'], [/\bAgro\s+Teba\b/gi, 'أجرو طيبة'],
  ...PRODUCTS.map(([ar, en]) => [new RegExp(`\\b${escapeRe(en).replace(/[ -]/g, '[\\s-]')}\\b`, 'gi'), ar]),
];
/** Put the official names in place before the text goes to the translator. */
export function fixNames(text, to) {
  return (to === 'ar' ? TO_ARABIC : TO_LATIN).reduce((s, [re, name]) => s.replace(re, name), text);
}

/** Cut a long text at sentence ends, then commas, then spaces: the service takes 500 bytes at a time. */
export function splitText(text, maxBytes = 480) {
  const size = s => new TextEncoder().encode(s).length;
  const out = [];
  const cut = (s, marks) => {
    if (size(s) <= maxBytes) { out.push(s); return; }
    const [mark, ...rest] = marks;
    if (!mark) { let part = ''; for (const c of s) { if (size(part + c) > maxBytes) { out.push(part); part = ''; } part += c; } out.push(part); return; }
    let part = '';
    for (const piece of s.split(mark)) {
      if (part && size(part + piece) > maxBytes) { cut(part, rest); part = ''; }
      part += piece;
    }
    if (part) cut(part, part === s ? rest : marks);
  };
  cut(text, [/(?<=[.!?؟。！？।]\s*)(?=[^\s.!?؟。！？।])/, /(?<=[،,؛;：:，、])/, /(?<=\s)/]);
  return out;
}

const numbers = s => (latinDigits(s).match(/\d+(?:[.,]\d+)*/g) || []).map(n => n.replace(/,(?=\d{3}(?!\d))/g, '')).sort().join('|');
/** Did every number survive the translation? */
export const sameNumbers = (a, b) => numbers(a) === numbers(b);
