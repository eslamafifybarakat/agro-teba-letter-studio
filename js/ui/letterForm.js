/**
 * UI — Letter form binding
 * ---------------------------------------------------------------
 * Any control with data-field="name" is two-way bound to store.letter[name]:
 *   checkbox  -> boolean        data-type="number" -> Number
 *   others    -> string
 * Sections with data-show-if="flag" are shown only when letter[flag] is true.
 * Text inputs update with a short debounce; toggles and selects at once.
 */
import { $$ } from '../shared/dom.js';
import { syncDropdowns } from './dropdown.js';
import { store, update } from '../application/store.js';
import { LETTER_TEXT, todayISO } from '../domain/letter.js';

const valueOf = el => (el.type === 'checkbox' ? el.checked : el.dataset.type === 'number' ? +el.value : el.value);

/** Push the letter's values into the controls. */
export function writeForm(letter) {
  for (const el of $$('[data-field]')) {
    const v = letter[el.dataset.field];
    if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v ?? '';
  }
  if (!letter.date) $$('[data-field=date]').forEach(el => { el.value = todayISO(); });
  showConditional(letter);
  syncDropdowns();
}

/** Show / hide the dependent sections. */
export function showConditional(letter) {
  for (const el of $$('[data-show-if]')) el.hidden = !letter[el.dataset.showIf];
}

/** Bind every [data-field] control to the store. */
export function bindForm({ debounce }) {
  const late = debounce(patch => update(patch), 140);
  for (const el of $$('[data-field]')) {
    const field = el.dataset.field;
    const isText = el.matches('input:not([type=checkbox]):not([type=date]), textarea');
    el.addEventListener(isText ? 'input' : 'change', () => {
      const patch = { [field]: valueOf(el) };
      showConditional({ ...store.letter, ...patch });
      isText ? late(patch) : update(patch);
    });
  }

  // Turning on the second signature pre-fills real, editable text (not a placeholder).
  $$('[data-field=sig2On]').forEach(el => el.addEventListener('change', () => {
    if (!el.checked) return;
    const t = LETTER_TEXT[store.letter.lang], patch = {};
    if (!store.letter.sig2Title?.trim()) patch.sig2Title = t.sig2Title;
    if (!store.letter.sig2Name?.trim()) patch.sig2Name = t.sig2Name;
    if (Object.keys(patch).length) { update(patch); writeForm(store.letter); }
  }));
}
