/**
 * UI — Download history and "open a PDF"
 * ---------------------------------------------------------------
 * Lists every file downloaded on this device; one tap fills the form again.
 * Deleting always asks first, then offers an undo for ten seconds.
 */
import { $, $$, esc } from '../shared/dom.js';
import { store } from '../application/store.js';
import { addEntry, removeEntry, replaceEntry, restoreEntries } from '../domain/history.js';
import { loadHistory, saveHistory } from '../infrastructure/storage.js';
import { LANGUAGES } from '../domain/languages.js';
import { getLink, isChanged, linkTo, linkedEntry, renderEditBar, setLink } from './editing.js';
import { showUndo } from './undoBar.js';

let text = null;            // current UI strings
let pending = null;         // what the confirmation is about: an entry id, or 'all'

const dialog = () => $('#hdlg'), confirmBox = () => $('#cdlg');
const nameOf = entry => entry.letter.subject || entry.letter.heading || text.hUntitled;
const when = at => new Intl.DateTimeFormat({ ar: 'ar-EG-u-nu-latn', en: 'en-GB' }[document.documentElement.lang] || document.documentElement.lang,
  { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(at);

function render() {
  const list = loadHistory();
  $('#hList').innerHTML = list.map(e => `
    <li data-id="${esc(e.id)}">
      <button type="button" class="hopen" data-open><span class="bdg ${esc(e.type)}">${{ pdf: 'PDF', docx: 'Word' }[e.type] || esc(text.hKept)}</span>
        <span class="hname"><b>${esc(nameOf(e))}</b><small>${esc(when(e.at))} · ${esc(LANGUAGES[e.letter.lang]?.name || '')}</small></span></button>
      <button type="button" class="hdel" data-del aria-label="${esc(`${text.hDelete}: ${nameOf(e)}`)}"><svg class="i"><use href="#i-bin"/></svg></button>
    </li>`).join('');
  $('#hEmpty').hidden = list.length > 0;
  $('#hClear').hidden = list.length === 0;
  $$('[data-hcount]').forEach(el => { el.textContent = list.length || ''; });
  renderEditBar();
}

function ask(target) {
  const list = loadHistory(), entry = list.find(e => e.id === target);
  if (target !== 'all' && !entry) return render();         // already deleted in another tab
  pending = target;
  $('#cT').textContent = target === 'all' ? text.hAskAll : text.hAsk;
  $('#cSub').textContent = target === 'all' ? text.hAskAllSub(list.length) : `«${nameOf(entry)}»`;
  $('#cYes').textContent = target === 'all' ? text.hYesAll : text.hYes;
  confirmBox().classList.add('open');
  $('#cNo').focus();
}

function remove() {
  const list = loadHistory();
  const removed = pending === 'all' ? list : list.filter(e => e.id === pending);
  confirmBox().classList.remove('open');
  saveHistory(pending === 'all' ? [] : removeEntry(list, pending));
  pending = null;
  render();
  if (!removed.length) return;
  showUndo(removed.length > 1 ? text.hGoneAll(removed.length) : text.hGone, () => {
    saveHistory(restoreEntries(loadHistory(), removed));
    render();
  });
}

/** @param {string} saved  what was just kept (marks the new file), or '' for a normal opening */
function show(saved = '') {
  render();
  $('#hSaved').hidden = !saved;
  $('#hSavedTxt').textContent = saved;
  if (saved) $('#hList li')?.classList.add('new');
  dialog().classList.add('open');
  $('.box', dialog()).scrollTop = 0;
  if (saved) $('#hHome').focus({ preventScroll: true });
}

/**
 * Keep a letter and move on to the history.
 * @param {object} file   { letter, type, name }
 * @param {'old'|'new'} mode  over the entry being edited, or as a new one
 */
function keep(file, mode, message) {
  const list = loadHistory(), link = getLink(), old = linkedEntry(), at = Date.now();
  const entry = { id: `${at}-${Math.random().toString(36).slice(2, 8)}`, at, ...file };
  const over = old && mode === 'old';
  saveHistory(over ? replaceEntry(list, old.id, entry) : addEntry(list, entry));
  if (old) linkTo(over ? old.id : entry.id);               // go on editing the version just kept
  show(message);
  if (!over || old.type === 'save') return;
  showUndo(text.hReplaced, () => {
    saveHistory(restoreEntries(removeEntry(loadHistory(), old.id), [old]));
    setLink(link);
    show();
  });
}

/**
 * Called after files were really handed to the person: [{ letter, type, name }].
 * Translations are always new entries; the choice "over the old one" is for the letter itself.
 */
export function recordDownloads(files, mode, warning) {
  const own = files.find(f => f.letter.lang === store.letter.lang), at = Date.now();
  const extra = files.filter(f => f !== own).map((f, i) => ({ id: `${at}-${i}-${Math.random().toString(36).slice(2, 8)}`, at: at - 1 - i, ...f }));
  saveHistory(extra.reduce(addEntry, loadHistory()));
  const message = `${text.hSavedN(files.length)}${warning ? `. ${warning}` : ''}`;
  if (!own) return show(message);
  // Kept first and downloaded next without a change: one entry, not two.
  const same = linkedEntry()?.type === 'save' && !isChanged(own.letter);
  return keep(own, same ? 'old' : mode, message);
}

/** Save without downloading, from the bar above the form. */
export const saveEdited = mode => keep({ letter: store.letter, type: 'save', name: '' }, mode, mode === 'old' ? text.hSavedOld : text.hSavedNew);

/** Refresh labels after an interface language change. */
export function refreshHistoryTexts(uiText) {
  text = uiText;
  render();
}

/**
 * @param {(letter: object, id?: string) => void} open  puts a saved letter into the form; id = its history entry
 * @param {(file: File) => void} openFile  reads a PDF
 * @param {() => void} home  back to the first screen
 */
export function bindHistory({ open, openFile, home }) {
  const box = dialog(), close = () => box.classList.remove('open'), cancel = () => confirmBox().classList.remove('open');
  $$('[data-history]').forEach(b => b.addEventListener('click', () => show()));
  $('#closeHist').addEventListener('click', close);
  $('#hHome').addEventListener('click', () => { close(); home(); });
  box.addEventListener('click', e => {
    if (e.target === box) return close();
    const id = e.target.closest('li')?.dataset.id;
    if (!id) return undefined;
    if (e.target.closest('[data-del]')) return ask(id);
    const entry = e.target.closest('[data-open]') && loadHistory().find(x => x.id === id);
    if (entry) { close(); open(entry.letter, entry.id); }
    return undefined;
  });
  $('#hClear').addEventListener('click', () => ask('all'));
  $('#cYes').addEventListener('click', remove);
  $('#cNo').addEventListener('click', cancel);
  confirmBox().addEventListener('click', e => { if (e.target === confirmBox()) cancel(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') (confirmBox().classList.contains('open') ? cancel : close)(); });

  const file = $('#upFile');
  $('#upBtn').addEventListener('click', () => file.click());
  file.addEventListener('change', () => {
    const picked = file.files[0];
    file.value = '';                                       // the same file can be picked again
    if (picked) openFile(picked);
  });
}
