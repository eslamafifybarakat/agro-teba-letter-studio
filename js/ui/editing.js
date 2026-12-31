/**
 * UI — Editing a letter from the history
 * ---------------------------------------------------------------
 * Remembers which history entry the form was opened from and what it looked
 * like then. Once something changes, the bar above the form offers to save
 * over that entry or as a new one; the download dialog asks the same thing.
 */
import { $ } from '../shared/dom.js';
import { store } from '../application/store.js';
import { loadEditing, loadHistory, saveEditing } from '../infrastructure/storage.js';

let link = null;            // { id, base } | null: entry id and the letter as it was opened
let text = null;            // current UI strings

export const getLink = () => link;

export function setLink(next) {
  link = next;
  saveEditing(link);
  renderEditBar();
}

/** Tie the form to an entry; the letter on screen is the starting point. */
export const linkTo = id => setLink({ id, base: JSON.stringify(store.letter) });

/** The entry being edited, or null when there is none (or it was deleted). */
export const linkedEntry = () => (link && loadHistory().find(e => e.id === link.id)) || null;

export const isChanged = (letter = store.letter) => !!link && JSON.stringify(letter) !== link.base;

export function renderEditBar() {
  const entry = linkedEntry(), changed = isChanged();
  $('#editBar').hidden = !entry;
  if (!entry) return;
  $('#ebName').textContent = entry.letter.subject || entry.letter.heading || text.hUntitled;
  $('#ebHint').hidden = changed;
  $('#ebActs').hidden = !changed;
}

export function refreshEditingTexts(uiText) {
  text = uiText;
  renderEditBar();
}

/** @param {(mode: 'old' | 'new') => void} save */
export function bindEditing({ save }) {
  link = loadEditing();
  $('#ebOld').addEventListener('click', () => save('old'));
  $('#ebNew').addEventListener('click', () => save('new'));
  $('#ebClose').addEventListener('click', () => setLink(null));
  renderEditBar();
}
