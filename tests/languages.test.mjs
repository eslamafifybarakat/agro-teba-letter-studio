import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguage, fixNames, sameNumbers, splitText } from '../js/domain/languages.js';
import { linesToLetter } from '../js/domain/pdfText.js';
import { createQuote, quoteToLetter, switchQuoteLanguage } from '../js/domain/quote.js';
import { LETTER_TEXT } from '../js/domain/letter.js';
import { UI_TEXT } from '../js/ui/i18n.js';

test('the language of a text', () => {
  assert.equal(detectLanguage('طلب تسجيل NPK', 'ar'), 'ar');
  assert.equal(detectLanguage('Nitro Tech Solub 21', 'ar'), '');
  assert.equal(detectLanguage('Please send your offer today', 'ar'), 'en');
  assert.equal(detectLanguage('1,250.50', 'ar'), '');
  assert.equal(detectLanguage('日付のご確認', 'ja'), 'ja');
});

test('company and product names are fixed', () => {
  assert.equal(fixNames('تتشرف شركة أجرو طيبة انترناشيونال للتنمية الزراعية والصناعية بعرض فيوجرال 50', 'ru'), 'تتشرف Agro Teba International بعرض Vugral 50');
  assert.equal(fixNames('Agro Teba International', 'ar'), 'أجرو طيبة انترناشيونال');
});

test('long text is cut to size and nothing is lost', () => {
  const text = 'هذه جملة طويلة نسبيًا، وفيها فواصل كثيرة. '.repeat(20), parts = splitText(text);
  assert.equal(parts.join(''), text);
  assert.ok(parts.every(p => new TextEncoder().encode(p).length <= 480));
});

test('changed numbers are noticed', () => {
  assert.ok(sameNumbers('٢٥ كجم بسعر 1,250.50', 'EGP 1250.50 for 25 kg'));
  assert.ok(!sameNumbers('25 كجم', '52 kg'));
});

test('every language has the full wording', () => {
  for (const lang of Object.keys(UI_TEXT)) {
    assert.deepEqual(Object.keys(LETTER_TEXT[lang]).sort(), Object.keys(LETTER_TEXT.ar).sort());
    const quote = { ...createQuote('ar'), items: [{ name: 'X', qty: '2', unit: 'ton', kg: '', price: '5' }], delivery: 'port', port: 'دمياط', portCost: '3', vat: 'add', vatRate: '14', supply: 'فوري من المخزن' };
    assert.ok(!JSON.stringify(quoteToLetter(switchQuoteLanguage(quote, lang))).includes('undefined'));
  }
  const keys = Object.keys(UI_TEXT.ar).sort();
  assert.deepEqual(Object.keys(UI_TEXT.en).sort(), keys);
});

test('lines of an old letter become its fields', () => {
  const line = (text, i, x0 = 0) => ({ rtl: true, x0, x1: 1000, y0: i * 40, y1: i * 40 + 20, words: text.split(' ').map((t, n) => ({ text: t, x1: 1000 - n * 60, x0: 1000 - n * 60 - 50 })) });
  const l = linesToLetter([{ lines: ['التاريخ: 5 / 3 / 2026', 'الموضوع: عرض سعر', 'السادة / محمد', 'تحية طيبة وبعد', 'النص الأول', '• بند', 'وتفضلوا بقبول فائق الاحترام', 'المدير'].map((t, i) => line(t, i, 500)) }]);
  assert.equal(l.date, '2026-03-05');
  assert.equal(l.subject, 'عرض سعر');
  assert.equal(l.heading, 'السادة / محمد');
  assert.equal(l.body, '<p>النص الأول</p><ul><li>بند</li></ul>');
  assert.ok(l.closeOn && l.greetOn);
});
