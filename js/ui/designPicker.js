/**
 * UI — Letterhead picker
 * ---------------------------------------------------------------
 * Two synced controls: a horizontal, snap-scrolling strip of thumbnails
 * (with previous/next buttons and arrow keys) and a styled dropdown.
 */
import { $, esc } from '../shared/dom.js';
import { PATHS } from '../config/app.config.js';
import { designName } from '../domain/letterhead.js';
import { syncDropdowns } from './dropdown.js';
import { store, update } from '../application/store.js';

const strip = () => $('#strip');
const select = () => $('#designSel');

/** (Re)draw both controls in the current interface language. */
export function renderDesignPicker(uiText) {
  const { list } = store.catalog;
  const ready = strip().querySelectorAll('.th').length === list.length && select().options.length === list.length;
  if (ready) {                                   // pre-rendered by the build: only refresh the names
    strip().querySelectorAll('.th span').forEach((s, i) => { s.textContent = `${i + 1}. ${designName(list[i], uiText)}`; });
    [...select().options].forEach((o, i) => { o.textContent = `${i + 1}. ${designName(list[i], uiText)}`; o.dataset.img = PATHS.thumb(list[i].code); });
    markSelected(false);
    return;
  }
  strip().innerHTML = list.map((d, i) =>
    `<button type="button" class="th" data-d="${d.code}"><img src="${PATHS.thumb(d.code)}" alt="" width="265" height="375"${i > 3 ? ' loading="lazy"' : ''}><span>${i + 1}. ${esc(designName(d, uiText))}</span></button>`).join('');
  select().innerHTML = list.map((d, i) =>
    `<option value="${d.code}" data-img="${PATHS.thumb(d.code)}">${i + 1}. ${esc(designName(d, uiText))}</option>`).join('');
  markSelected(false);
}

/** Highlight the current design and (optionally) scroll it into the middle of the strip. */
export function markSelected(scroll = true) {
  const code = store.letter.design;
  select().value = code;
  syncDropdowns();
  strip().querySelectorAll('.th').forEach(b => b.classList.toggle('on', b.dataset.d === code));
  if (scroll) {
    const el = strip().querySelector(`[data-d="${code}"]`);
    if (el) strip().scrollTo({ left: el.offsetLeft - strip().clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }
}

export function bindDesignPicker() {
  const pick = code => { update({ design: code }); markSelected(true); };
  const step = dir => { const c = store.catalog.codes; pick(c[(c.indexOf(store.letter.design) + dir + c.length) % c.length]); };

  strip().addEventListener('click', e => { const b = e.target.closest('.th'); if (b) pick(b.dataset.d); });
  select().addEventListener('change', () => pick(select().value));
  $('#prevD').addEventListener('click', () => step(-1));
  $('#nextD').addEventListener('click', () => step(1));
  strip().addEventListener('keydown', e => {
    const rtl = store.ui === 'ar';
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(rtl ? 1 : -1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(rtl ? -1 : 1); }
  });
}
