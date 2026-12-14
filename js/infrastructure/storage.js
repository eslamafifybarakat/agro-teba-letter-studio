/**
 * INFRASTRUCTURE — Draft storage (this browser only)
 * ---------------------------------------------------------------
 * Keeps the current letter in localStorage so a refresh doesn't lose it.
 * localStorage can be missing or throw (private mode, sandboxed frames):
 * every call is wrapped and the app works without it.
 */
import { STORAGE_KEY } from '../config/app.config.js';

export function loadDraft() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); }
  catch { return null; }
}

export function saveDraft(letter, ui) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...letter, ui })); }
  catch { /* storage unavailable: nothing to do */ }
}
