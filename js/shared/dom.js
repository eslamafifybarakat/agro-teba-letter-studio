/**
 * Tiny DOM helpers shared by every layer that is allowed to touch the DOM
 * (infrastructure + ui). The domain layer never imports this file.
 */

/** querySelector shortcut. */
export const $ = (sel, root = document) => root.querySelector(sel);

/** querySelectorAll as an array. */
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Escape text before it joins an HTML string. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Debounce: run fn once the calls stop for `ms` milliseconds. */
export function debounce(fn, ms = 150) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
