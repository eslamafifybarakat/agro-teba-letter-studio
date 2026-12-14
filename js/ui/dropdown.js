/**
 * UI — Custom dropdown
 * ---------------------------------------------------------------
 * Replaces the look of a native <select> with a styled button + listbox
 * while keeping the <select> underneath as the source of truth, so forms,
 * values and 'change' events keep working. Supports thumbnails
 * (option[data-img]), keyboard (↑ ↓ Enter Space Esc) and opening upwards
 * near the bottom of the screen.
 */
import { esc } from '../shared/dom.js';

const registry = new Set();

export function enhanceSelect(select) {
  const wrap = document.createElement('div');
  wrap.className = 'dd';
  select.before(wrap);
  wrap.appendChild(select);
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');           // the button below is the accessible control

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ddb';
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.innerHTML = '<span></span><svg class="i" aria-hidden="true"><use href="#i-chev"/></svg>';

  const list = document.createElement('ul');
  list.className = 'ddl';
  list.setAttribute('role', 'listbox');
  wrap.append(button, list);

  let active = -1;
  const labelText = () => wrap.parentElement.querySelector(':scope > .lbl')?.textContent || select.getAttribute('aria-label') || '';
  const sync = () => {
    const o = select.options[select.selectedIndex];
    button.firstChild.textContent = o ? o.textContent : '';
    button.setAttribute('aria-label', `${labelText()}: ${o ? o.textContent : ''}`);   // accessible name = label + value
  };
  const build = () => {
    list.innerHTML = [...select.options].map((o, i) =>
      `<li role="option" data-i="${i}" aria-selected="${o.selected}">` +
      (o.dataset.img ? `<img class="sw0" src="${esc(o.dataset.img)}" alt="">` : '') +
      `<span>${esc(o.textContent)}</span><svg class="i ck" aria-hidden="true"><use href="#i-ok"/></svg></li>`).join('');
  };
  const mark = i => {
    active = i;
    [...list.children].forEach((li, k) => li.classList.toggle('act', k === i));
    list.children[i]?.scrollIntoView({ block: 'nearest' });
  };
  const open = () => {
    registry.forEach(d => d !== api && d.close());
    build();
    const r = button.getBoundingClientRect();
    wrap.classList.toggle('up', innerHeight - r.bottom < 300 && r.top > 340);
    wrap.classList.add('open'); button.setAttribute('aria-expanded', 'true');
    mark(select.selectedIndex);
  };
  const close = () => { wrap.classList.remove('open'); button.setAttribute('aria-expanded', 'false'); };
  const choose = i => {
    if (i < 0) return;
    select.selectedIndex = i; sync(); close(); button.focus();
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };

  button.addEventListener('click', () => (wrap.classList.contains('open') ? close() : open()));
  list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) choose(+li.dataset.i); });
  button.addEventListener('keydown', e => {
    const n = select.options.length, isOpen = wrap.classList.contains('open');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen) open(); else mark((active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n); }
    else if ((e.key === 'Enter' || e.key === ' ') && isOpen) { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') close();
  });

  const api = { select, sync, close };
  registry.add(api);
  sync();
  return api;
}

/** Refresh every dropdown label (after options/values change programmatically). */
export const syncDropdowns = () => registry.forEach(d => d.sync());
/** Close all open dropdowns. */
export const closeDropdowns = () => registry.forEach(d => d.close());

document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeDropdowns(); });
