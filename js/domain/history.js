/**
 * DOMAIN — Download history
 * ---------------------------------------------------------------
 * A list of entries, newest first. Each entry is one downloaded file with
 * everything needed to fill the form again:
 *   { id, at, type: 'pdf' | 'docx' | 'save', name, letter }   ('save' = kept without a download)
 * Pure functions only: every call returns a new list.
 */
export const HISTORY_LIMIT = 200;

const newestFirst = list => [...list].sort((a, b) => b.at - a.at);
const sameFile = (a, b) => a.type === b.type && JSON.stringify(a.letter) === JSON.stringify(b.letter);

/** Add a download. The same letter downloaded again moves to the top instead of repeating. */
export const addEntry = (list, entry) =>
  newestFirst([entry, ...list.filter(e => !sameFile(e, entry))]).slice(0, HISTORY_LIMIT);

/** Put a new version in the place of an old entry; it keeps the id. */
export const replaceEntry = (list, id, entry) => addEntry(list.filter(e => e.id !== id), { ...entry, id });

export const removeEntry = (list, id) => list.filter(e => e.id !== id);

/** Put deleted entries back in their places. */
export const restoreEntries = (list, removed) =>
  newestFirst([...list, ...removed.filter(r => !list.some(e => e.id === r.id))]);

/** Stored data may be damaged or edited by hand: keep only usable entries. */
export const validEntries = raw => (Array.isArray(raw) ? raw : [])
  .filter(e => e && typeof e.id === 'string' && Number.isFinite(e.at) && e.letter && typeof e.letter === 'object');
