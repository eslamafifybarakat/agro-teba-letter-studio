/**
 * APPLICATION — Store
 * ---------------------------------------------------------------
 * One source of truth for the running app:
 *   letter    – the Letter aggregate (domain/letter.js)
 *   ui        – interface language ('ar' | 'en')
 *   catalog   – letterhead catalog (domain/letterhead.js)
 *   templates – sample letters { ar: [...], en: [...] }
 *   pages     – last pagination result (array of block lists)
 * Components call `update()`; subscribers re-render.
 */
const listeners = new Set();

export const store = {
  letter: null,
  ui: 'ar',
  catalog: null,
  templates: { ar: [], en: [] },
  pages: [],
};

/** Merge a patch into the letter and notify subscribers. */
export function update(patch) {
  store.letter = { ...store.letter, ...patch };
  listeners.forEach(fn => fn(store));
}

/** Replace the whole letter (e.g. after loading a template). */
export function replaceLetter(letter) {
  store.letter = letter;
  listeners.forEach(fn => fn(store));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
