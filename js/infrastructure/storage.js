/**
 * INFRASTRUCTURE — Draft storage (this browser only)
 * ---------------------------------------------------------------
 * Keeps the current letter in localStorage so a refresh doesn't lose it.
 * localStorage can be missing or throw (private mode, sandboxed frames):
 * every call is wrapped and the app works without it.
 */
import { EDITING_KEY, HISTORY_KEY, QUOTE_KEY, STORAGE_KEY } from '../config/app.config.js';
import { validEntries } from '../domain/history.js';

export function loadDraft() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); }
  catch { return null; }
}

export function saveDraft(letter, ui) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...letter, ui })); }
  catch { /* storage unavailable: nothing to do */ }
}

/** The quotation being prepared, kept apart from the letter so it can be reopened and changed. */
export function loadQuote() {
  try { return JSON.parse(localStorage.getItem(QUOTE_KEY) || 'null'); }
  catch { return null; }
}

export function saveQuote(quote) {
  try { localStorage.setItem(QUOTE_KEY, JSON.stringify(quote)); }
  catch { /* storage unavailable: nothing to do */ }
}

/** Every file downloaded on this device, newest first (domain/history.js). */
export function loadHistory() {
  try { return validEntries(JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')); }
  catch { return []; }
}

/** When the browser's storage is full, the oldest entries make room for the newest. */
export function saveHistory(list) {
  for (let keep = list.length; keep >= 0; keep = keep > 1 ? Math.floor(keep * 0.8) : keep - 1) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, keep))); return; }
    catch { /* full or unavailable: try a shorter list */ }
  }
}

/** Which history entry the form was opened from (ui/editing.js). */
export function loadEditing() {
  try {
    const link = JSON.parse(localStorage.getItem(EDITING_KEY) || 'null');
    return link && typeof link.id === 'string' && typeof link.base === 'string' ? link : null;
  } catch { return null; }
}

export function saveEditing(link) {
  try { localStorage.setItem(EDITING_KEY, JSON.stringify(link)); }
  catch { /* storage unavailable: nothing to do */ }
}
