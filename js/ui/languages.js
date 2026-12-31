/**
 * UI — Language choices
 * ---------------------------------------------------------------
 *  • the site language sheet (top bar)
 *  • the language chips above the preview: see the letter in any language
 *    without changing what is written
 */
import { $, $$, esc } from '../shared/dom.js';
import { LANGUAGES } from '../domain/languages.js';
import { translateLetter } from '../application/translateLetter.js';
import { store } from '../application/store.js';
import { runBusy } from './busy.js';

let text = null;
const nameOf = lang => LANGUAGES[lang].name;
export const languageButtons = current => Object.keys(LANGUAGES).map(l =>
  `<button type="button" data-v="${l}" lang="${l}"${l === current ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${esc(nameOf(l))}</button>`).join('');

/** The letter in another language, with a waiting sheet; null when cancelled. */
export function translated(letter, lang) {
  if (letter.lang === lang) return Promise.resolve({ letter, numbersOk: true });
  return runBusy(text.trWorking(nameOf(lang)), text.trFail, ctx => translateLetter(letter, lang, ctx));
}

export function markPreviewLanguage() {
  const shown = (store.view || store.letter).lang;
  $$('#pvLangs button').forEach(b => { const on = b.dataset.v === shown; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}

export function refreshLanguageTexts(uiText) {
  text = uiText;
  $('#langTxt').textContent = nameOf(store.ui);
  $('#langShort').textContent = LANGUAGES[store.ui].short;
  $$('#langList button').forEach(b => { const on = b.dataset.v === store.ui; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}

/** @param {(lang) => void} setUi   @param {(warning: string) => void} render */
export function bindLanguages({ setUi, render }) {
  $('#langList').innerHTML = languageButtons(store.ui);
  $('#pvLangs').innerHTML = languageButtons('');
  const sheet = $('#ldlg'), close = () => sheet.classList.remove('open');
  $('#langBtn').addEventListener('click', () => sheet.classList.add('open'));
  $('#closeLang').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  sheet.addEventListener('click', e => {
    if (e.target === sheet) return close();
    const b = e.target.closest('#langList button');
    if (b) { close(); setUi(b.dataset.v); }
    return undefined;
  });
  $('#pvLangs').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const base = store.letter, result = await translated(base, b.dataset.v);
    if (!result || store.letter !== base) return;
    store.view = result.letter === base ? null : result.letter;
    render(result.numbersOk ? '' : text.trNums);
  });
}
