/**
 * DOMAIN — Price quotation
 * ---------------------------------------------------------------
 * The Quote: customer, products with prices, delivery terms and taxes.
 *   parseRequest()  reads a request copied from WhatsApp (sent by the company's
 *                   website, or written freely) into quote fields
 *   priceQuote()    totals, and what is still missing before it can be issued
 *   quoteToLetter() the subject, heading and body blocks of the letter
 * Pure functions only: no DOM, no storage, no I/O.
 */

import { MORE_CURRENCIES, MORE_PORTS, MORE_TERMS, MORE_UNITS, MORE_WORDS } from './quote.i18n.js';

const withMore = (base, more) => Object.freeze(Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...more[k], ...v }])));

export const UNITS = withMore({
  ton:   { ar: 'طن',     en: 'ton' },
  bag:   { ar: 'شيكارة', en: 'bag' },
  kg:    { ar: 'كجم',    en: 'kg' },
  litre: { ar: 'لتر',    en: 'litre' },
  pack:  { ar: 'عبوة',   en: 'pack' },
}, MORE_UNITS);
/** How people write each unit, longest first where one contains another. */
const UNIT_WORDS = [
  ['ton', /^(طن|أطنان|اطنان|tonnes?|tons?|т|тонн[аы]?|吨)$/i],
  ['bag', /^(شيكار[ةه]|شكار[ةه]|شكاير|شيكاير|شوال|أجولة|جوال|bags?|sacs?|мешк\S*|мешок|袋)$/i],
  ['kg', /^(كيلو|كجم|كيلوجرام|kgs?|кг|公斤)$/i],
  ['litre', /^(لتر|ليتر|lit(?:er|re)s?|l|литр\S*|升)$/i],
  ['pack', /^(عبو[ةه]|عبوات|packs?|paquets?|упаков\S*|包)$/i],
];
const unitOf = word => UNIT_WORDS.find(([, re]) => re.test(word))?.[0];

export const CURRENCIES = withMore({
  EGP: { ar: 'جنيه مصري', en: 'EGP' },
  USD: { ar: 'دولار أمريكي', en: 'USD' },
  EUR: { ar: 'يورو', en: 'EUR' },
}, MORE_CURRENCIES);

const SHORT = { EGP: { ar: 'جنيه', en: 'EGP' }, USD: { ar: 'دولار', en: 'USD' }, EUR: { ar: 'يورو', en: 'EUR' } };

/** Ready wording; index N in Arabic is the same choice as index N in English. */
export const TERM_CHOICES = withMore({
  supply: {
    ar: ['فوري من المخزن', 'خلال 7 أيام من تأكيد الطلب', 'خلال 15 يومًا من تأكيد الطلب', 'خلال 30 يومًا من تأكيد الطلب'],
    en: ['Immediate, from stock', 'Within 7 days of order confirmation', 'Within 15 days of order confirmation', 'Within 30 days of order confirmation'],
  },
  payment: {
    ar: ['100% مقدمًا', '50% مقدمًا و50% قبل التسليم', 'نقدًا عند الاستلام', 'اعتماد مستندي غير قابل للإلغاء'],
    en: ['100% in advance', '50% in advance and 50% before delivery', 'Cash on delivery', 'Irrevocable letter of credit'],
  },
  validity: {
    ar: ['3 أيام من تاريخه', '7 أيام من تاريخه', '15 يومًا من تاريخه', '30 يومًا من تاريخه'],
    en: ['3 days from its date', '7 days from its date', '15 days from its date', '30 days from its date'],
  },
}, MORE_TERMS);
export const PORTS = Object.freeze({
  ...MORE_PORTS,
  ar: ['الإسكندرية', 'الدخيلة', 'دمياط', 'شرق بورسعيد', 'غرب بورسعيد', 'العين السخنة', 'سفاجا'],
  en: ['Alexandria', 'El Dekheila', 'Damietta', 'East Port Said', 'West Port Said', 'Ain Sokhna', 'Safaga'],
});

export function createItem(patch = {}) {
  return { name: '', qty: '', unit: 'ton', kg: '', price: '', ...patch };
}

export function createQuote(lang = 'ar') {
  return {
    lang, currency: lang === 'ar' ? 'EGP' : 'USD',
    customer: '', phone: '', email: '', destination: '', notes: '',
    items: [createItem()],
    // delivery: '' = not mentioned, 'factory' = ex-works, 'port' = export through a port
    delivery: '', port: '', portCost: '', portBasis: 'ton', tons: '',
    transport: '',
    // vat: '' = not mentioned, 'included', 'excluded', 'add' = added at vatRate
    vat: '', vatRate: '',
    supply: '', payment: '', validity: '',
  };
}

/** Moves the wording and port to the other language when they came from the ready lists. */
export function switchQuoteLanguage(quote, lang) {
  const from = quote.lang, next = { ...quote, lang };
  const move = (list, value) => { const i = list[from].indexOf(value); return i < 0 ? value : list[lang][i]; };
  for (const key of Object.keys(TERM_CHOICES)) next[key] = move(TERM_CHOICES[key], quote[key]);
  next.port = move(PORTS, quote.port);
  return next;
}

/* ---------- numbers ---------- */
export const latinDigits = value => String(value ?? '')
  .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660)
  .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0)
  .replace(/٫/g, '.').replace(/٬/g, ',');

/** A typed amount as a number, or null when it is empty or not a number. */
export function amount(value) {
  const text = latinDigits(value).replace(/[,\s]/g, '');
  return /^\d+(\.\d+)?$|^\.\d+$/.test(text) ? Number(text) : null;
}
const round = (n, places = 2) => Number(Math.round(Number(`${n}e${places}`)) + `e-${places}`);
export const formatAmount = n => n.toLocaleString('en-US', { maximumFractionDigits: 3 });
export const formatMoney = n => n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

/* ---------- reading a request ---------- */
const field = (lines, labels) => {
  const re = new RegExp(`^(?:${labels})\\s*[:：\\t]\\s*(.+)$`, 'i');
  for (const line of lines) { const m = line.match(re); if (m) return m[1].trim(); }
  return '';
};
const ITEM_NUMBERED = /^\d+\s*[.)]\s*(.+)$/;
const QTY_LINE = /^[^:：\d]{2,20}[:：]\s*([\d.,]+)\s*(\S+)$/;

/** Numbered products, each followed by its quantity line, as the website writes them. */
function listedItems(lines) {
  const items = [];
  lines.forEach((line, i) => {
    const name = line.match(ITEM_NUMBERED)?.[1];
    const qty = name && lines[i + 1]?.match(QTY_LINE);
    if (qty) items.push({ name, qty: qty[1], unit: unitOf(qty[2]) });
  });
  return items;
}

/** "20 طن يوريا" or "يوريا 20 طن" in a freely written message. */
function freeItems(lines) {
  const items = [];
  for (const line of lines) {
    if (/https?:|@/.test(line)) continue;
    for (const part of line.split(/\s*[،,;؛+]\s*|\s+و(?=\d)/)) {
      const words = part.replace(/(\d)(?=[^\d\s.\-+%])/g, '$1 ').split(/\s+/);
      const at = words.findIndex((w, i) => /^[\d.]+$/.test(w) && unitOf((words[i + 1] || '').replace(/[.؟?!:]+$/, '')));
      if (at < 0) continue;
      const rest = [...words.slice(0, at), ...words.slice(at + 2)].join(' ')
        .replace(/(^|\s)(السلام عليكم|عايز(?:ين)?|عاوز(?:ين)?|محتاج(?:ين)?|أريد|اريد|نريد|لو سمحت|من فضلك|سعر|أسعار|اسعار|كام|بكام|من|i need|we need|need|want|price|of|for|please|quote)(?=\s|$)/gi, ' ')
        .replace(/[؟?!:.]+$/, '').replace(/\s+/g, ' ').trim();
      items.push({ name: rest, qty: words[at], unit: unitOf(words[at + 1].replace(/[.؟?!:]+$/, '')) });
    }
  }
  return items;
}

/**
 * Reads a request. Whatever is not recognised is simply left empty for the person to fill.
 * @returns {object} a partial quote: only the fields that were found
 */
export function parseRequest(message) {
  const lines = latinDigits(message)
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/[*`~]/g, '').replace(/\u00A0/g, ' ')
    .split(/\r?\n/)
    // The "[date] sender:" WhatsApp adds in front of copied messages, then leading emojis, bullets, quotes.
    .map(line => line.replace(/^\s*\[[^\]]{6,40}\]\s*[^:]{1,40}:\s*/, '').replace(/^[^\p{L}\p{N}+]+/u, '').trim())
    .filter(Boolean);

  // A foreign visitor's request comes twice: in their language, then in Arabic.
  const split = lines.findIndex(l => l.startsWith('تمت الترجمة إلى العربية'));
  const original = split < 0 ? lines : lines.slice(0, split);
  const arabic = split < 0 ? lines : lines.slice(split + 1);

  const found = { lang: split < 0 && /[\u0600-\u06FF]/.test(message) ? 'ar' : 'en' };
  const put = (key, value) => { if (value) found[key] = value; };

  put('customer', field(arabic, 'الاسم|اسم العميل|name|nom'));
  put('email', lines.join(' ').match(/[\w.+-]+@[\w-]+\.[\w.-]+\w/)?.[0]);
  put('phone', (field(arabic, 'التليفون|الهاتف|الموبايل|phone|mobile|téléphone')
    || lines.join('\n').match(/(?:\+|00)\d[\d \-]{7,16}\d|\b01\d{9}\b/)?.[0] || '').replace(/[^\d+]/g, ''));
  put('destination', field(arabic, 'مكان التوصيل|delivery to'));
  const notesAt = arabic.findIndex(l => /^(ملاحظات|notes)\s*:?$/i.test(l));
  put('notes', notesAt < 0 ? '' : arabic.slice(notesAt + 1).filter(l => !l.startsWith('نص العميل بلغته')).join(' '));

  let items = listedItems(arabic);
  if (items.length) {
    // An English letter needs the names as the visitor saw them, when they are in Latin letters.
    const theirs = split < 0 ? [] : listedItems(original);
    items = items.map((item, i) => (theirs[i] && /^[\x20-\u024F]+$/.test(theirs[i].name) ? { ...item, name: theirs[i].name } : item));
  } else {
    // The button on a product page: one product and a quantity typed freely.
    const nameAt = original.findIndex(l => /^(المنتجات المطلوبة|المنتج|Requested products|Produits demandés|Нужные продукты|所需产品)$/i.test(l));
    const qtyAt = original.findIndex((l, i) => i > nameAt && /^(الكمية|Quantity|Quantité|Количество|数量)$/i.test(l));
    const qty = original[qtyAt + 1]?.match(/^([\d.,]+)\s*(\S+)?/);
    items = nameAt >= 0 && qtyAt > nameAt && qty
      ? [{ name: original[nameAt + 1], qty: qty[1], unit: unitOf(qty[2] || '') }]
      : freeItems(lines);
  }
  if (items.length) found.items = items.map(({ name, qty, unit }) => createItem({ name, qty: qty.replace(/,/g, ''), unit: unit || 'ton' }));
  return found;
}

/* ---------- totals ---------- */
/** Tonnes of one line, or null when its unit says nothing about weight. */
function itemTons(item) {
  const qty = amount(item.qty);
  if (qty === null) return null;
  if (item.unit === 'ton') return qty;
  if (item.unit === 'kg') return qty / 1000;
  const kg = amount(item.kg);
  return kg ? (qty * kg) / 1000 : null;
}

/** @returns totals and `missing`: codes of what still has to be typed */
export function priceQuote(quote) {
  const missing = new Set();
  const items = quote.items.filter(i => i.name.trim() || i.qty || i.price);
  if (!items.length) missing.add('items');

  const lines = items.map(item => {
    const qty = amount(item.qty), price = amount(item.price);
    if (!item.name.trim()) missing.add('name');
    if (!qty) missing.add('qty');
    if (price === null) missing.add('price');
    return { ...item, qty, price, total: round((qty || 0) * (price || 0)) };
  });
  const products = round(lines.reduce((sum, l) => sum + l.total, 0));

  const weights = items.map(itemTons);
  const computed = items.length && weights.every(w => w !== null) ? round(weights.reduce((a, b) => a + b, 0), 3) : null;
  const tons = amount(quote.tons) || computed;

  let port = null;
  if (quote.delivery === 'port') {
    const cost = amount(quote.portCost);
    if (!quote.port.trim()) missing.add('port');
    if (cost === null) missing.add('portCost');
    if (quote.portBasis === 'ton' && !tons) missing.add('tons');
    port = { cost: cost || 0, total: quote.portBasis === 'ton' ? round((cost || 0) * (tons || 0)) : round(cost || 0) };
  }
  const transport = round(amount(quote.transport) || 0);
  const beforeTax = round(products + (port?.total || 0) + transport);
  const rate = quote.vat === 'add' ? amount(quote.vatRate) : null;
  if (quote.vat === 'add' && !rate) missing.add('vatRate');
  const vat = rate ? round((beforeTax * rate) / 100) : 0;

  return { lines, products, tons, computedTons: computed, port, transport, beforeTax, rate, vat, total: round(beforeTax + vat), missing: [...missing] };
}

/* ---------- the letter ---------- */
const WORDS = {
  ...MORE_WORDS,
  ar: {
    subject: 'عرض سعر', to: name => `السادة / ${name}`,
    intro: 'بالإشارة إلى طلبكم، يسر شركة أجرو طيبة انترناشيونال للتنمية الزراعية والصناعية أن تتقدم إليكم بعرض السعر التالي:',
    items: ['م', 'الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'], sums: ['البيان', 'الحساب', 'القيمة'],
    products: 'إجمالي المنتجات', factory: 'الإجمالي تسليم أرض المصنع', portCost: p => `تكلفة ميناء ${p}`,
    transport: 'مصاريف النقل', vat: r => `ضريبة القيمة المضافة (${r}%)`,
    total: 'الإجمالي النهائي', totalPort: p => `الإجمالي النهائي حتى ميناء ${p}`,
    lump: 'مبلغ إجمالي',
    delivery: 'مكان التسليم', atFactory: 'أرض المصنع، مدينة السادات، المحور الصناعي السابع، قطعة 231.', atPort: p => `ميناء ${p}.`, destination: 'جهة الوصول',
    included: 'الأسعار شاملة ضريبة القيمة المضافة.', excluded: 'الأسعار غير شاملة ضريبة القيمة المضافة.',
    supply: 'مدة التوريد', payment: 'طريقة الدفع', validity: 'صلاحية العرض',
  },
  en: {
    subject: 'Price Quotation', to: name => `To: ${name}`,
    intro: 'With reference to your request, Agro Teba International is pleased to submit the following quotation:',
    items: ['No.', 'Product', 'Quantity', 'Unit price', 'Total'], sums: ['Description', 'Calculation', 'Amount'],
    products: 'Products total', factory: 'Total ex-works (factory)', portCost: p => `${p} port cost`,
    transport: 'Transport', vat: r => `VAT (${r}%)`,
    total: 'Grand total', totalPort: p => `Grand total up to ${p} port`,
    lump: 'Lump sum',
    delivery: 'Place of delivery', atFactory: 'Ex-works, our factory, Plot 231, 7th Industrial Zone, El Sadat City, Egypt.', atPort: p => `${p} port, Egypt.`, destination: 'Destination',
    included: 'Prices include VAT.', excluded: 'Prices exclude VAT.',
    supply: 'Supply time', payment: 'Payment', validity: 'Validity of this quotation',
  },
};
const unitLabel = (unit, qty, lang) => (lang === 'en' && qty !== 1 && unit !== 'kg' ? `${UNITS[unit].en}s` : UNITS[unit][lang]);

/**
 * @returns {{subject, heading, tables: {head, rows, bold}[], intro, terms: string[][]}}
 *          plain text only; the UI turns it into escaped HTML
 */
export function quoteToLetter(quote) {
  const t = WORDS[quote.lang], sum = priceQuote(quote), { lang } = quote;
  const portName = quote.port.trim();
  const itemRows = sum.lines.map((l, i) => [
    String(i + 1), l.name.trim(), `${formatAmount(l.qty)} ${unitLabel(l.unit, l.qty, lang)}`, formatMoney(l.price), formatMoney(l.total),
  ]);

  const rows = [], bold = [];
  const add = (label, how, value, strong) => { if (strong) bold.push(rows.length); rows.push([label, how, formatMoney(value)]); };
  const extras = sum.port || sum.transport || sum.vat;
  if (extras) add(quote.delivery ? t.factory : t.products, '', sum.products, !!sum.port);
  if (sum.port) {
    add(t.portCost(portName), quote.portBasis === 'ton' ? `${formatAmount(sum.tons)} ${unitLabel('ton', sum.tons, lang)} × ${formatMoney(sum.port.cost)}` : t.lump, sum.port.total);
  }
  if (sum.transport) add(t.transport, '', sum.transport);
  if (sum.vat) add(t.vat(formatAmount(sum.rate)), '', sum.vat);
  add(sum.port ? t.totalPort(portName) : quote.delivery === 'factory' && !extras ? t.factory : t.total, '', sum.total, true);

  // Written in the headings, where nobody can read a price without its currency.
  const withCurrency = (head, from) => head.map((h, i) => (i < from ? h : `${h} (${SHORT[quote.currency][lang] || quote.currency})`));

  const terms = [
    quote.delivery === 'factory' && [t.delivery, t.atFactory],
    quote.delivery === 'port' && [t.delivery, t.atPort(portName)],
    quote.delivery === 'port' && quote.destination.trim() && [t.destination, quote.destination.trim()],
    quote.vat === 'included' && [t.included],
    quote.vat === 'excluded' && [t.excluded],
    ...['supply', 'payment', 'validity'].map(key => quote[key].trim() && [t[key], quote[key].trim()]),
  ].filter(Boolean);

  return {
    subject: t.subject, heading: quote.customer.trim() ? t.to(quote.customer.trim()) : '', intro: t.intro,
    tables: [{ head: withCurrency(t.items, 3), rows: itemRows, bold: [] }, { head: withCurrency(t.sums, 2), rows, bold }], terms,
  };
}

/** Digits for a WhatsApp chat link: 01… is Egyptian, anything else must carry its code. */
export function whatsappNumber(phone) {
  const digits = latinDigits(phone).replace(/[^\d+]/g, '');
  if (/^01\d{9}$/.test(digits)) return `2${digits}`;
  return /^(\+|00)\d{8,}$/.test(digits) ? digits.replace(/^(\+|00)/, '') : '';
}

/** The short message sent with the PDF. */
export function quoteMessage(quote) {
  const lang = quote.lang === 'ar' ? 'ar' : 'en';          // the message itself is Arabic or English
  const sum = priceQuote(quote), currency = CURRENCIES[quote.currency][lang];
  const names = sum.lines.map(l => `▫️ ${l.name.trim()}: ${formatAmount(l.qty)} ${unitLabel(l.unit, l.qty, lang)}`);
  return (quote.lang === 'ar' ? [
    '🌱 *أجرو طيبة الدولية*', '📄 *عرض سعر*', '',
    `السلام عليكم${quote.customer.trim() ? ` أ/ ${quote.customer.trim()}` : ''}، مرفق عرض السعر المطلوب:`, '', ...names, '',
    `💰 الإجمالي النهائي: *${formatMoney(sum.total)} ${currency}*`, quote.validity.trim() && `⏳ صلاحية العرض: ${quote.validity.trim()}`,
  ] : [
    '🌱 *Agro Teba International*', '📄 *Price quotation*', '',
    `Dear ${quote.customer.trim() || 'customer'}, please find our quotation attached:`, '', ...names, '',
    `💰 Grand total: *${formatMoney(sum.total)} ${currency}*`, quote.validity.trim() && `⏳ Validity: ${quote.validity.trim()}`,
  ]).filter(l => l !== false && l !== undefined).filter((l, i, all) => l !== '' || all[i - 1] !== '').join('\n').trim();
}
