/**
 * UI — Quotation dialog
 * ---------------------------------------------------------------
 * Paste a WhatsApp request, check what was read, add prices and terms, and
 * get a finished letter. Controls with data-q="name" are bound to quote[name];
 * product rows are drawn from quote.items.
 */
import { $, $$, esc } from '../shared/dom.js';
import {
  CURRENCIES, PORTS, TERM_CHOICES, UNITS, createItem, createQuote, formatAmount, formatMoney,
  parseRequest, priceQuote, quoteMessage, quoteToLetter, switchQuoteLanguage, whatsappNumber,
} from '../domain/quote.js';
import { loadQuote, saveQuote } from '../infrastructure/storage.js';
import { syncDropdowns } from './dropdown.js';

let quote = null;
let text = null;          // current UI strings
let fresh = false;        // started from a new request, not from the letter being edited
let notes = '';           // the customer's own words, shown to the person only

const dialog = () => $('#qdlg');
/** Weight per unit matters only when the port is paid by the ton. */
const needsWeight = item => quote.delivery === 'port' && quote.portBasis === 'ton' && !['ton', 'kg'].includes(item.unit);

function renderItems() {
  $('#qItems').innerHTML = quote.items.map((item, i) => `
    <div class="qi" data-i="${i}">
      <div class="qih"><b>${i + 1}</b><input class="in" data-k="name" value="${esc(item.name)}" placeholder="${esc(text.qName)}" aria-label="${esc(text.qName)}" autocomplete="off">
        <button type="button" class="qx" data-del aria-label="${esc(text.qRemove)}">×</button></div>
      <div class="q3">
        <label><span class="lbl">${esc(text.qQty)}</span><input class="in" data-k="qty" value="${esc(item.qty)}" inputmode="decimal" autocomplete="off"></label>
        <label><span class="lbl">${esc(text.qUnit)}</span><select class="in" data-k="unit">${Object.entries(UNITS).map(([k, u]) => `<option value="${k}"${k === item.unit ? ' selected' : ''}>${esc(u[document.documentElement.lang])}</option>`).join('')}</select></label>
        <label><span class="lbl">${esc(text.qPrice)}</span><input class="in" data-k="price" value="${esc(item.price)}" inputmode="decimal" autocomplete="off"></label>
      </div>
      ${needsWeight(item) ? `<label class="qk"><span class="lbl">${esc(text.qKg)}</span><input class="in" data-k="kg" value="${esc(item.kg)}" inputmode="decimal" autocomplete="off"></label>` : ''}
      <p class="qlt" data-total></p>
    </div>`).join('');
}

function refresh() {
  const sum = priceQuote(quote), currency = CURRENCIES[quote.currency][document.documentElement.lang];
  const shown = quote.items.filter(i => i.name.trim() || i.qty || i.price);
  $$('.qi').forEach((el, i) => {
    const line = sum.lines[shown.indexOf(quote.items[i])];
    $('[data-total]', el).textContent = line?.total ? `${text.qLine}: ${formatMoney(line.total)} ${currency}` : '';
  });
  $$('[data-q-if]', dialog()).forEach(el => { const [key, value] = el.dataset.qIf.split('='); el.hidden = quote[key] !== value; });
  $$('#qDelivery button').forEach(b => { const on = b.dataset.v === quote.delivery; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('#qTons').placeholder = sum.computedTons ? formatAmount(sum.computedTons) : '';

  const row = (label, value, strong) => `<div${strong ? ' class="qt"' : ''}><span>${esc(label)}</span><b>${formatMoney(value)} ${esc(currency)}</b></div>`;
  const extras = sum.port || sum.transport || sum.vat;
  $('#qSum').innerHTML = (extras ? row(quote.delivery ? text.qFactoryTotal : text.qProducts, sum.products) : '')
    + (sum.port ? row(`${text.qPortCost}${quote.portBasis === 'ton' && sum.tons ? ` (${formatAmount(sum.tons)} ${UNITS.ton[document.documentElement.lang]})` : ''}`, sum.port.total) : '')
    + (sum.transport ? row(text.qTransport, sum.transport) : '') + (sum.vat ? row(text.qVat, sum.vat) : '')
    + row(text.qTotal, sum.total, true);

  const missing = sum.missing.map(code => text.qMissing[code]);
  $('#qMissing').textContent = missing.length ? `${text.qNeed} ${missing.join(text.qComma)}` : '';
  $('#qMake').disabled = missing.length > 0;
  const number = whatsappNumber(quote.phone), chat = $('#qChat');
  chat.hidden = !number || missing.length > 0;
  if (!chat.hidden) chat.href = `https://api.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(quoteMessage(quote))}`;
  saveQuote(quote);
}

/** Push the quote into every control. */
function write() {
  $$('[data-q]', dialog()).forEach(el => { el.value = quote[el.dataset.q]; });
  const options = (id, list) => { $(id).innerHTML = list.map(v => `<option value="${esc(v)}"></option>`).join(''); };
  options('#qPorts', PORTS[quote.lang]);
  for (const key of Object.keys(TERM_CHOICES)) options(`#q-${key}`, TERM_CHOICES[key][quote.lang]);
  $('#qNotes').textContent = notes ? `${text.qNotes}: ${notes}` : '';
  syncDropdowns();
  renderItems();
  refresh();
}

function read(message) {
  const found = parseRequest(message);
  const status = $('#qRead');
  if (!found.items && !found.customer && !found.phone) { status.textContent = text.qNothing; return; }
  // Terms are the company's own choices, so they stay from one quotation to the next.
  const { supply, payment, validity, vat, vatRate } = quote.lang === found.lang ? quote : switchQuoteLanguage(quote, found.lang);
  notes = found.notes || '';
  delete found.notes;
  quote = { ...createQuote(found.lang), supply, payment, validity, vat, vatRate, ...found };
  fresh = true;
  status.textContent = text.qFound(found.items?.length || 0);
  write();
}

/** Letter fields for the store; the body is escaped text inside the tags the editor allows. */
function letterFields() {
  const l = quoteToLetter(quote);
  const cells = (tag, row, strong) => `<tr>${row.map(c => `<${tag}>${strong ? `<b>${esc(c)}</b>` : esc(c)}</${tag}>`).join('')}</tr>`;
  const table = t => `<table>${cells('th', t.head)}${t.rows.map((r, i) => cells('td', r, t.bold.includes(i))).join('')}</table>`;
  const terms = l.terms.map(([label, value]) => `<li>${value ? `<b>${esc(label)}:</b> ${esc(value)}` : esc(label)}</li>`).join('');
  return { lang: quote.lang, subject: l.subject, heading: l.heading, body: `<p>${esc(l.intro)}</p>${l.tables.map(table).join('')}${terms && `<ul>${terms}</ul>`}` };
}

/** Refresh labels after an interface language change. */
export function refreshQuoteTexts(uiText) {
  text = uiText;
  if (quote) write();
}

/** Bring back the quotation a saved letter was made from. */
export function openQuote(saved) {
  quote = { ...createQuote(), ...structuredClone(saved) };
  notes = ''; fresh = false;
  $('#qPaste').value = ''; $('#qRead').textContent = '';
  write();
}

/** @param {(fields: object) => void} apply  puts the finished quotation into the letter */
export function bindQuoteForm({ apply }) {
  quote = { ...createQuote(), ...loadQuote() };
  if (!Array.isArray(quote.items) || !quote.items.length) quote.items = [createItem()];
  write();

  const box = dialog(), close = () => box.classList.remove('open');
  $('#openQuote').addEventListener('click', () => box.classList.add('open'));
  $('#closeQuote').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  $('#qPaste').addEventListener('paste', e => setTimeout(() => read(e.target.value)));
  $('#qReadBtn').addEventListener('click', () => read($('#qPaste').value));
  $('#qNew').addEventListener('click', () => { fresh = true; quote = createQuote(quote.lang); notes = ''; $('#qPaste').value = ''; $('#qRead').textContent = ''; write(); });

  box.addEventListener('input', e => {
    const el = e.target, row = el.closest('.qi');
    if (row && el.dataset.k) quote.items[+row.dataset.i][el.dataset.k] = el.value;
    else if (el.dataset.q) quote[el.dataset.q] = el.value;
    else return;
    refresh();
  });
  box.addEventListener('change', e => {
    const key = e.target.dataset.q;
    if (key === 'lang') { quote = switchQuoteLanguage({ ...quote, lang: e.target.value === 'ar' ? 'en' : 'ar' }, e.target.value); write(); }
    else if (key === 'portBasis' || e.target.dataset.k === 'unit') { if (key) quote[key] = e.target.value; renderItems(); refresh(); }
    else if (key) { quote[key] = e.target.value; refresh(); }
  });
  $('#qItems').addEventListener('click', e => {
    if (!e.target.closest('[data-del]')) return;
    quote.items.splice(+e.target.closest('.qi').dataset.i, 1);
    if (!quote.items.length) quote.items.push(createItem());
    renderItems(); refresh();
  });
  $('#qAdd').addEventListener('click', () => { quote.items.push(createItem()); renderItems(); refresh(); $('.qi:last-child [data-k=name]').focus(); });
  $('#qDelivery').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    quote.delivery = b.dataset.v; renderItems(); refresh();
  });
  $('#qMake').addEventListener('click', () => { apply({ ...letterFields(), quote: structuredClone(quote), fresh }); fresh = false; close(); });
}
