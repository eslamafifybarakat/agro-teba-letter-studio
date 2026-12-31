/**
 * APPLICATION — The letter fields of a quotation
 * The body is escaped text inside the tags the editor allows.
 */
import { esc } from '../shared/dom.js';
import { quoteToLetter } from '../domain/quote.js';

export function quoteFields(quote) {
  const l = quoteToLetter(quote);
  const cells = (tag, row, strong) => `<tr>${row.map(c => `<${tag}>${strong ? `<b>${esc(c)}</b>` : esc(c)}</${tag}>`).join('')}</tr>`;
  const table = t => `<table>${cells('th', t.head)}${t.rows.map((r, i) => cells('td', r, t.bold.includes(i))).join('')}</table>`;
  const terms = l.terms.map(([label, value]) => `<li>${value ? `<b>${esc(label)}:</b> ${esc(value)}` : esc(label)}</li>`).join('');
  return { lang: quote.lang, subject: l.subject, heading: l.heading, body: `<p>${esc(l.intro)}</p>${l.tables.map(table).join('')}${terms && `<ul>${terms}</ul>`}` };
}
