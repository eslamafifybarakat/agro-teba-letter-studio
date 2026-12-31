/**
 * APPLICATION — Translate a whole letter
 * ---------------------------------------------------------------
 * Fixed wording comes from the domain (switchLanguage, quotation words); the
 * person's own text goes to the translator piece by piece, keeping paragraphs,
 * lists, tables and bold. All or nothing: a failure leaves the letter as it was.
 */
import { LETTER_TEXT, switchLanguage } from '../domain/letter.js';
import { detectLanguage, fixNames, latinDigits, sameNumbers, splitText } from '../domain/languages.js';
import { switchQuoteLanguage } from '../domain/quote.js';
import { recall, remember, saveMemory, translateText } from '../infrastructure/translator.js';
import { sanitizeHtml } from '../infrastructure/sanitizer.js';
import { quoteFields } from './quoteLetter.js';

/** The same letter in each language it has been shown in; valid until it is edited. */
let versions = { origin: '', byLang: {} };
const same = (a, b) => !!a && JSON.stringify(a) === JSON.stringify(b);

const BLOCK = new Set(['UL', 'OL', 'TABLE', 'P', 'TBODY', 'THEAD', 'TR', 'LI', 'TD', 'TH']);
const SIDES = { left: 'right', right: 'left' };

function createJob(to, letterLang, { signal, onProgress }) {
  const waiting = [];                     // functions that each make one request
  const asked = new Map();                // one request per different text
  let numbersOk = true;

  const request = (text, from) => {
    const key = `${from}:${text}`;
    if (!asked.has(key)) asked.set(key, new Promise((resolve, reject) => waiting.push(() => translateText(text, from, to, signal).then(resolve, reject))));
    return asked.get(key);
  };

  /** Plain text in, plain text out; spaces around it stay. */
  async function plain(raw) {
    const text = raw.trim();
    if (!text) return raw;
    const around = result => raw.replace(text, () => result);
    const from = detectLanguage(text, letterLang);
    if (!from || from === to) return to === 'ar' || from === to ? raw : latinDigits(raw);
    const known = recall(text, from, to);
    if (known !== undefined) return around(known);
    const ready = fixNames(from === 'ar' ? latinDigits(text) : text, to);
    let result = ready;
    if (detectLanguage(ready, letterLang) === from) {
      const parts = await Promise.all(splitText(ready).map(async p => (p.trim() ? (await request(p.trim(), from)).trim() : '')));
      result = parts.join(['zh', 'ja'].includes(to) ? '' : ' ');
      if (!sameNumbers(ready, result)) numbersOk = false;
    }
    result = fixNames(result, to).replace(/<\/?\w[^>]*>/g, '');
    remember(text, from, to, result);
    return around(result);
  }

  /** One line of a block: nodes that read as one sentence. */
  async function line(nodes) {
    const text = nodes.map(n => n.textContent).join('');
    if (!text.trim()) return;
    if (nodes.length === 1) {
      const [n] = nodes;
      if (n.nodeType === Node.TEXT_NODE) n.data = await plain(n.data); else await inside(n);
      return;
    }
    const label = nodes[0].nodeType === Node.ELEMENT_NODE && /[:：]\s*$/.test(nodes[0].textContent);
    if (label || nodes.some(n => n.nodeType === Node.ELEMENT_NODE && n.children.length)) { await Promise.all(nodes.map(n => line([n]))); return; }

    // Bold words inside a sentence: send the sentence whole, with its tags.
    const from = detectLanguage(text, letterLang);
    if (!from || from === to) return;
    const box = document.createElement('p');
    nodes.forEach(n => { const c = n.cloneNode(true); c.removeAttribute?.('style'); box.append(c); });
    const source = fixNames(from === 'ar' ? latinDigits(box.innerHTML) : box.innerHTML, to), tags = s => (s.match(/<\/?\w+/g) || []).join();
    let result = recall(source, from, to);
    if (result === undefined && splitText(source).length === 1 && !source.includes('&')) {
      const answer = await request(source, from);
      if (tags(answer) === tags(source)) {
        result = fixNames(answer, to);
        if (!sameNumbers(text, result.replace(/<[^>]*>/g, ''))) numbersOk = false;
        remember(source, from, to, result);
      }
    }
    if (result === undefined) { await Promise.all(nodes.map(n => line([n]))); return; }
    const out = document.createElement('p');
    out.innerHTML = new DOMParser().parseFromString(sanitizeHtml(`<p>${result}</p>`), 'text/html').body.firstChild?.innerHTML || '';
    nodes[0].before(...out.childNodes);
    nodes.forEach(n => n.remove());
  }

  /** Every line inside an element, whatever is nested in it. */
  async function inside(el) {
    const groups = [[]], nested = [];
    for (const n of [...el.childNodes]) {
      if (n.nodeName === 'BR') groups.push([]);
      else if (BLOCK.has(n.nodeName)) { nested.push(n); groups.push([]); } else groups.at(-1).push(n);
    }
    await Promise.all([...groups.filter(g => g.length).map(line), ...nested.map(inside)]);
  }

  async function body(html) {
    const box = document.createElement('div');
    box.innerHTML = html;
    if ((letterLang === 'ar') !== (to === 'ar')) {
      box.querySelectorAll('[style]').forEach(n => { n.style.textAlign = SIDES[n.style.textAlign] || n.style.textAlign; });
    }
    await inside(box);
    return box.innerHTML;
  }

  /** Start the requests three at a time while `work` waits for their answers. */
  async function run(work) {
    let done = 0, active = 0, failed = null;
    const pump = () => {
      while (!failed && active < 3 && waiting.length) {
        active++;
        waiting.shift()().catch(e => { failed = e; }).finally(() => { active--; done++; onProgress(done, asked.size); pump(); });
      }
    };
    const timer = setInterval(pump, 25);
    try { return await work; } finally { clearInterval(timer); saveMemory(); }
  }

  return { plain, body, run, numbersOk: () => numbersOk };
}

async function translateQuote(quote, to, job) {
  const next = switchQuoteLanguage(quote, to);
  const text = async key => { if (next[key] === quote[key]) next[key] = await job.plain(quote[key] || ''); };
  await Promise.all([
    ...['customer', 'destination', 'port', 'supply', 'payment', 'validity'].map(text),
    ...quote.items.map(async (item, i) => { next.items = next.items === quote.items ? [...quote.items] : next.items; next.items[i] = { ...item, name: await job.plain(item.name || '') }; }),
  ]);
  return next;
}

/**
 * @param {object} current  the letter on screen
 * @param {string} to       language code
 * @returns {Promise<{letter: object, numbersOk: boolean}>}
 */
export async function translateLetter(current, to, options) {
  if (!same(versions.byLang[current.lang], current)) versions = { origin: current.lang, byLang: { [current.lang]: current } };
  const ready = versions.byLang[to];
  if (ready) return { letter: ready, numbersOk: true };

  const letter = versions.byLang[versions.origin];          // always from the person's own words
  const job = createJob(to, letter.lang, options);
  const next = switchLanguage(letter, to);
  // An untouched quotation is written again from its own words and prices.
  const clean = letter.quote && sanitizeHtml(quoteFields(letter.quote).body) === sanitizeHtml(letter.body);

  await job.run((async () => {
    const field = async key => { if (next[key] && next[key] === letter[key] && next[key] !== LETTER_TEXT[to][key]) next[key] = await job.plain(letter[key]); };
    const fields = ['closing', 'sigTitle', 'sigName', 'sig2Title', 'sig2Name'];
    if (clean) {
      const before = quoteFields(letter.quote);
      next.quote = await translateQuote(letter.quote, to, job);
      const after = quoteFields(next.quote);
      next.body = sanitizeHtml(after.body);
      for (const key of ['subject', 'heading']) if (letter[key] === before[key]) next[key] = after[key]; else fields.push(key);
    } else {
      fields.push('subject', 'heading');
      next.quote = null;                                    // the edited text no longer matches the price form
    }
    await Promise.all([...fields.map(field), clean ? null : job.body(letter.body).then(html => { next.body = html; })]);
  })());

  // One kind of digits on the page.
  if (letter.quote || (to === 'ar' && /\d/.test(next.body) && !/[٠-٩]/.test(next.body))) next.digits = 'en';
  versions.byLang[to] = next;
  return { letter: next, numbersOk: job.numbersOk() };
}
