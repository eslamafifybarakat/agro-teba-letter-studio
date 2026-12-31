/**
 * INFRASTRUCTURE — Draft storage (this browser only)
 * ---------------------------------------------------------------
 * Keeps the current letter in localStorage so a refresh doesn't lose it.
 * localStorage can be missing or throw (private mode, sandboxed frames):
 * every call is wrapped and the app works without it.
 */
import { QUOTE_KEY, STORAGE_KEY } from '../config/app.config.js';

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
