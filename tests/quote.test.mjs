import test from 'node:test';
import assert from 'node:assert/strict';
import { createItem, createQuote, parseRequest, priceQuote, quoteMessage, quoteToLetter, switchQuoteLanguage, whatsappNumber } from '../js/domain/quote.js';

const ARABIC = `[12/31, 4:35 PM] محمد: 🌱 *أجرو طيبة الدولية*
طلب عرض سعر
🗓️ _31 ديسمبر 2026 في 4:35 م_
━━━━━━━━━━━━━━

👤 *بيانات العميل*
▫️ الاسم: محمد أحمد
▫️ التليفون: \u200E01012345678

📦 *المنتجات المطلوبة (2)*
1. فيوجرال 50-41.6-17-43.5
    الكمية: *50 شيكارة*
2. أجرو كي تي اس ٧-٧-٤٠
    الكمية: *2.5 طن*

🏷️ النشاط: تاجر أو محل
🚚 مكان التوصيل: الإسماعيلية
🔁 التكرار: كل موسم`;

const FRENCH = `🌱 *Agro Teba International*
Demande de prix
━━━━━━━━━━━━━━

👤 *Coordonnées du client*
▫️ Nom: Marie Dupont
▫️ Téléphone: +212612345678

📦 *Produits demandés (2)*
1. KT MAX
    Quantité: *20 tonnes*
2. Удобрение
    Quantité: *5 litres*

━━━━━━━━━━━━━━
🔄 *تمت الترجمة إلى العربية*
🌐 لغة الرسالة: الفرنسية
━━━━━━━━━━━━━━

👤 *بيانات العميل*
▫️ الاسم: Marie Dupont
▫️ التليفون: +212612345678
▫️ الإيميل: marie@example.com

📦 *المنتجات المطلوبة (2)*
1. كي تي ماكس
    الكمية: *20 طن*
2. سماد
    الكمية: *5 لتر*

🚚 مكان التوصيل: Casablanca
📝 *ملاحظات*
> مرحبًا، مدة التسليم؟`;

test('reads an Arabic website request', () => {
  const q = parseRequest(ARABIC);
  assert.equal(q.lang, 'ar'); assert.equal(q.customer, 'محمد أحمد'); assert.equal(q.phone, '01012345678'); assert.equal(q.destination, 'الإسماعيلية');
  assert.deepEqual(q.items.map(i => [i.name, i.qty, i.unit]), [['فيوجرال 50-41.6-17-43.5', '50', 'bag'], ['أجرو كي تي اس 7-7-40', '2.5', 'ton']]);
});
test('reads it the same when WhatsApp drops the formatting', () => {
  assert.deepEqual(parseRequest(ARABIC.replace(/[*_]|^ +/gm, '')), parseRequest(ARABIC));
});
test('reads a foreign request once, for an English letter', () => {
  const q = parseRequest(FRENCH);
  assert.equal(q.lang, 'en'); assert.equal(q.customer, 'Marie Dupont'); assert.equal(q.email, 'marie@example.com'); assert.equal(q.notes, 'مرحبًا، مدة التسليم؟');
  assert.deepEqual(q.items.map(i => [i.name, i.qty, i.unit]), [['KT MAX', '20', 'ton'], ['سماد', '5', 'litre']]);
});
test('reads the product page button and a freely written message', () => {
  assert.deepEqual(parseRequest('طلب عرض سعر\n📦 *المنتجات المطلوبة*\nكي تي ماكس\n\n🔢 *الكمية*\n50 شيكارة\n\n💬 برجاء').items.map(i => [i.name, i.qty, i.unit]), [['كي تي ماكس', '50', 'bag']]);
  const q = parseRequest('السلام عليكم عايز ٢٠ طن يوريا و10 شكاير سوبر فوسفات\n+966 51 234 5678');
  assert.deepEqual(q.items.map(i => [i.name, i.qty, i.unit]), [['يوريا', '20', 'ton'], ['سوبر فوسفات', '10', 'bag']]);
  assert.equal(q.phone, '+966512345678');
  assert.equal(parseRequest('السلام عليكم').items, undefined);
});

const quote = patch => ({ ...createQuote('ar'), customer: 'محمد', items: [createItem({ name: 'يوريا', qty: '20', unit: 'ton', price: '١٠,٠٠٠' }), createItem({ name: 'سوبر', qty: '100', unit: 'bag', kg: '50', price: '250.5' })], ...patch });

test('factory price, then the port by the ton', () => {
  const s = priceQuote(quote({ delivery: 'port', port: 'دمياط', portCost: '300' }));
  assert.deepEqual([s.products, s.tons, s.port.total, s.total, s.missing], [225050, 25, 7500, 232550, []]);
  const l = quoteToLetter(quote({ delivery: 'port', port: 'دمياط', portCost: '300' }));
  assert.deepEqual(l.tables[1].rows, [['الإجمالي تسليم أرض المصنع', '', '225,050'], ['تكلفة ميناء دمياط', '25 طن × 300', '7,500'], ['الإجمالي النهائي حتى ميناء دمياط', '', '232,550']]);
});
test('lump sum port, transport and VAT', () => {
  const s = priceQuote(quote({ delivery: 'port', port: 'دمياط', portCost: '5000', portBasis: 'total', transport: '1000', vat: 'add', vatRate: '14' }));
  assert.deepEqual([s.beforeTax, s.vat, s.total], [231050, 32347, 263397]);
});
test('a closed option leaves no trace', () => {
  const l = quoteToLetter(quote({ port: 'دمياط', portCost: '300' }));
  assert.deepEqual(l.tables[1].rows, [['الإجمالي النهائي', '', '225,050']]);
  assert.equal(l.terms.length, 0);
  assert.equal(l.tables[1].head[2], 'القيمة (جنيه)');
});
test('says what is missing', () => {
  assert.deepEqual(priceQuote(createQuote()).missing, ['items']);
  const q = quote({ delivery: 'port', vat: 'add' }); q.items[1].kg = ''; q.items[0].price = '';
  assert.deepEqual(priceQuote(q).missing.sort(), ['port', 'portCost', 'price', 'tons', 'vatRate']);
  assert.deepEqual(priceQuote({ ...q, tons: '25' }).missing.includes('tons'), false);
});
test('switching language keeps the choices', () => {
  const q = switchQuoteLanguage(quote({ port: 'دمياط', payment: '100% مقدمًا', supply: 'بكرة' }), 'en');
  assert.deepEqual([q.port, q.payment, q.supply], ['Damietta', '100% in advance', 'بكرة']);
});
test('customer chat', () => {
  assert.deepEqual(['01012345678', '+212612345678', '00966512345678', '12345'].map(whatsappNumber), ['201012345678', '212612345678', '966512345678', '']);
  assert.match(quoteMessage(quote({})), /225,050 جنيه مصري/);
});
