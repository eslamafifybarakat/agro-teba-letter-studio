/**
 * INFRASTRUCTURE — Free machine translation (MyMemory, no key)
 * ---------------------------------------------------------------
 * Answers are kept on
 * the device in both directions: going back to the first language returns the
 * person's own words, and nothing is asked twice.
 */
import { TRANSLATIONS_KEY } from '../config/app.config.js';
import { LANGUAGES } from '../domain/languages.js';

/** Straight from the browser, or through our server when this network's free allowance is used up. */
const WAYS = ['https://api.mymemory.translated.net/get', 'translate.php'];
const CONTACT = 'info@agrotebaint.com';       // raises the free daily allowance
const KEEP = 600;

let memory = null;
const open = () => {
  if (memory) return memory;
  try { memory = new Map(JSON.parse(localStorage.getItem(TRANSLATIONS_KEY) || '[]')); } catch { memory = new Map(); }
  return memory;
};
export const recall = (text, from, to) => open().get(`${from}>${to}:${text}`);
export function remember(text, from, to, result) {
  const m = open();
  m.set(`${from}>${to}:${text}`, result);
  if (!m.has(`${to}>${from}:${result}`)) m.set(`${to}>${from}:${result}`, text);
}
export function saveMemory() {
  try { localStorage.setItem(TRANSLATIONS_KEY, JSON.stringify([...open()].slice(-KEEP))); } catch { /* full or unavailable */ }
}

async function ask(url, text, from, to, signal) {
  const timeout = AbortSignal.timeout ? AbortSignal.timeout(20000) : null;
  const response = await fetch(url, {
    method: 'POST',
    body: new URLSearchParams({ q: text, langpair: `${LANGUAGES[from].code}|${LANGUAGES[to].code}`, de: CONTACT }),
    signal: timeout && AbortSignal.any ? AbortSignal.any([signal, timeout]) : signal,
  });
  const answer = await response.json();
  const result = answer?.responseData?.translatedText;
  if (+answer?.responseStatus !== 200 || answer.quotaFinished || typeof result !== 'string' || !result.trim() || /^MYMEMORY WARNING/i.test(result)) {
    throw new Error('translation unavailable');
  }
  return result;
}

let first = 0;                                // the way that worked last
export async function translateText(text, from, to, signal) {
  const order = [first, 1 - first];           // three texts are asked at once: `first` may change meanwhile
  for (const way of order) {
    try {
      const result = await ask(WAYS[way], text, from, to, signal);
      first = way;
      return result;
    } catch (e) { if (signal.aborted || way === order[1]) throw e; }
  }
  throw new Error('translation unavailable');
}
