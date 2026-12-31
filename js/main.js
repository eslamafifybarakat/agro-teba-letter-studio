/**
 * Agro Teba Letter Studio — entry point
 * ---------------------------------------------------------------
 * Wires the layers together:
 *   domain          pure rules (letter, letterhead, geometry)
 *   application     store, pagination, export use-cases
 *   infrastructure  storage, downloads, sanitizer, asset loading
 *   ui              form binding, editor, picker, preview, dialog
 * Boot order: load data → restore draft → build UI → first render.
 */
import { $, $$, esc, debounce } from './shared/dom.js';
import { PATHS } from './config/app.config.js';
import { createLetter, letterFromFile, normaliseLetter, updateTitles, LETTER_TEXT } from './domain/letter.js';
import { createCatalog } from './domain/letterhead.js';
import { store, update, replaceLetter, subscribe } from './application/store.js';
import { fetchJson } from './infrastructure/assets.js';
import { loadDraft, loadEditing, loadQuote, saveDraft } from './infrastructure/storage.js';
import { sanitizeHtml } from './infrastructure/sanitizer.js';
import { UI_TEXT, applyTexts } from './ui/i18n.js';
import { enhanceSelect, syncDropdowns } from './ui/dropdown.js';
import { bindForm, writeForm } from './ui/letterForm.js';
import { bindEditor, writeEditor } from './ui/editor.js';
import { renderDesignPicker, bindDesignPicker, markSelected } from './ui/designPicker.js';
import { renderPreview } from './ui/preview.js';
import { bindExportDialog, refreshExportTexts } from './ui/exportDialog.js';
import { bindQuoteForm, openQuote, refreshQuoteTexts } from './ui/quoteForm.js';
import { bindHistory, refreshHistoryTexts, saveEdited } from './ui/historyDialog.js';
import { bindEditing, getLink, linkTo, linkedEntry, refreshEditingTexts, renderEditBar, setLink } from './ui/editing.js';
import { bindUndoBar, showUndo } from './ui/undoBar.js';
import { linesToLetter } from './domain/pdfText.js';
import { isLanguage } from './domain/languages.js';
import { readLetter } from './infrastructure/pdfData.js';
import { readPdf } from './infrastructure/pdfReader.js';
import { refreshBusyTexts, runBusy } from './ui/busy.js';
import { bindLanguages, markPreviewLanguage, refreshLanguageTexts, translated } from './ui/languages.js';
import { bindSteps, goToStep } from './ui/steps.js';
import { prefetchVendors } from './infrastructure/vendor.js';

const ui = () => UI_TEXT[store.ui];
const DEFAULT_TEMPLATE = 3;                 // "طلب تسجيل منتج سماد جديد" — a good first impression

/* ---------- rendering ---------- */
const render = () => { renderPreview(ui()); markPreviewLanguage(); saveDraft(store.letter, store.ui); renderEditBar(); };
const renderSoon = debounce(render, 120);

/* ---------- templates ---------- */
function fillTemplateSelect() {
  const t = ui(), sel = $('#tplSel');
  sel.innerHTML = `<option value="">${esc(t.pick)}</option><option value="blank">${esc(t.blank)}</option>` +
    store.templates.ar.map((x, i) => `<option value="ar:${i}">${i + 1}. ${esc(x.subject)}</option>`).join('') +
    store.templates.en.map((x, i) => `<option value="en:${i}">EN · ${esc(x.subject)}</option>`).join('');
  sel.value = '';
}
function loadTemplate(key) {
  let lang = store.letter.lang, tpl = { subject: '', heading: '', body: '', greet: true, closing: true, hc: false };
  if (key !== 'blank') { const [l, i] = key.split(':'); lang = l; tpl = store.templates[l][+i]; }
  setLink(null);
  const keep = { design: store.letter.design, size: store.letter.size, date: store.letter.date };
  replaceLetter({
    ...createLetter(lang), ...keep,
    subject: tpl.subject, heading: tpl.heading, headingCenter: !!tpl.hc,
    greetOn: tpl.greet, closeOn: tpl.closing, body: sanitizeHtml(tpl.body),
  });
  writeAll();
}

/* ---------- quotation ---------- */
function applyQuote({ lang, subject, heading, body, quote, fresh }) {
  if (fresh || !linkedEntry()?.letter.quote) setLink(null);   // a new quotation, not a change to the opened one
  const { design, size, refOn, refNo } = store.letter;
  replaceLetter({
    ...createLetter(lang), design, size, refOn, refNo,
    fontSize: 10.5, lineHeight: 1.5,                   // tables and terms fit one page more often
    digits: 'en',                                      // prices, quantities and the date read the same way
    subject, heading, body: sanitizeHtml(body), quote,
  });
  writeAll();
  renderPreview(ui());
  if (store.pages.length > 1) { update({ fontSize: 10 }); writeForm(store.letter); }
  $('#tabs [data-v=preview]').click();                 // on a phone, show the result
}

/* ---------- a saved letter: from the history or from a PDF ---------- */
function showLetter(letter, quote) {
  replaceLetter(letter);
  writeAll();
  if (quote) openQuote(quote);
  $('#tabs [data-v=edit]').click();                    // on a phone, show the filled form
  goToStep(3);
}
/** Any PDF: its own stored data first, then its text, then text recognition. */
async function openFile(file) {
  const t = ui();
  const result = await runBusy(t.rdWorking, t.upBad, async ({ onProgress }) => {
    const buffer = await file.arrayBuffer();
    const stored = readLetter(buffer);
    if (stored) return { fields: stored };
    const { pages, design, scanned } = await readPdf(buffer, { designs: store.catalog.list, onProgress });
    const fields = linesToLetter(pages);
    if (!fields) throw new Error('no text in the file');
    return { fields: { ...fields, design: design?.code || store.letter.design }, message: scanned ? t.rdDone : t.rdText };
  });
  if (result) openSaved(result.fields, undefined, result.message);
}
/** The letter itself moves to another language, so the translation can be edited. */
async function changeLetterLanguage(lang) {
  const before = store.letter, result = await translated(before, lang);
  if (!result) { $('#letterLang').value = before.lang; syncDropdowns(); return; }
  replaceLetter(result.letter);
  writeAll();
  if (result.letter.quote) openQuote(result.letter.quote);
  showUndo(result.numbersOk ? ui().trDone : ui().trNums, () => { replaceLetter(before); writeAll(); if (before.quote) openQuote(before.quote); });
}
function openSaved(raw, id, message = ui().hOpened) {
  const before = store.letter, quoteBefore = loadQuote(), linkBefore = getLink();
  const letter = letterFromFile(raw);
  letter.body = sanitizeHtml(letter.body);
  if (!store.catalog.has(letter.design)) letter.design = 'd11';
  letter.quote = raw.quote?.items?.length ? raw.quote : null;
  showLetter(letter, letter.quote);
  if (id) linkTo(id); else setLink(null);
  showUndo(message, () => { showLetter(before, letter.quote && quoteBefore); setLink(linkBefore); });
}

/* ---------- push state into every control ---------- */
function writeAll() {
  $('#letterLang').value = store.letter.lang;
  writeForm(store.letter);
  writeEditor(store.letter);
  $$('#sizeSeg button').forEach(b => b.classList.toggle('on', b.dataset.s === store.letter.size));
  markSelected(false);
}

/* ---------- interface language ---------- */
function applyUi() {
  const t = applyTexts(store.ui);
  refreshBusyTexts(t);
  refreshLanguageTexts(t);
  $('#ed').dataset.ph = t.ph;
  renderDesignPicker(t);
  fillTemplateSelect();
  refreshExportTexts(t);
  refreshQuoteTexts(t);
  refreshEditingTexts(t);
  refreshHistoryTexts(t);
  syncDropdowns();
}

/* ---------- boot ---------- */
async function boot() {
  // Production builds inline the data in <script type="application/json">; development fetches it.
  const inline = id => { const el = document.getElementById(id); return el ? JSON.parse(el.textContent) : null; };
  const [designs, templates] = await Promise.all([
    inline('data-designs') || fetchJson(PATHS.designs),
    inline('data-templates') || fetchJson(PATHS.templates),
  ]);
  store.catalog = createCatalog(designs);
  store.templates = templates;

  const draft = loadDraft();
  store.ui = isLanguage(draft?.ui) ? draft.ui : 'ar';
  if (draft) delete draft.ui;                              // not part of the letter
  store.letter = normaliseLetter(draft);
  if (!loadEditing()) store.letter = updateTitles(store.letter);   // a letter from the history stays as it was sent
  if (!store.catalog.has(store.letter.design)) store.letter.design = 'd11';

  $$('select.dds').forEach(enhanceSelect);
  bindLanguages({
    setUi: lang => { store.ui = lang; applyUi(); render(); },
    render: warning => { render(); if (warning) showUndo(warning, () => { store.view = null; render(); }); },
  });
  applyUi();
  bindSteps();
  bindForm({ debounce });
  bindEditor({ debounce });
  bindDesignPicker();
  bindQuoteForm({ apply: applyQuote });
  bindUndoBar();
  bindEditing({ save: saveEdited });
  bindHistory({ open: openSaved, openFile, home: () => { $('#tabs [data-v=edit]').click(); goToStep(1); } });
  bindExportDialog({ renderPreview: () => renderPreview(ui()) });

  if (!draft || (!store.letter.body && !store.letter.subject)) loadTemplate(`ar:${DEFAULT_TEMPLATE}`);
  else writeAll();

  /* top bar & misc controls */
  $('#tplSel').addEventListener('change', e => { if (e.target.value) loadTemplate(e.target.value); e.target.value = ''; syncDropdowns(); });
  $('#sizeSeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#sizeSeg button').forEach(x => x.classList.toggle('on', x === b));
    update({ size: b.dataset.s });
  });
  $('#letterLang').addEventListener('change', e => changeLetterLanguage(e.target.value));
  $('#resetClosing').addEventListener('click', () => { update({ closing: LETTER_TEXT[store.letter.lang].close, closeOn: true }); writeForm(store.letter); });
  $('#resetSig').addEventListener('click', () => {
    const t = LETTER_TEXT[store.letter.lang];
    update({ sigTitle: t.sigTitle, sigName: t.sigName, sig2Title: t.sig2Title, sig2Name: t.sig2Name, sigOn: true, sigLine: true });
    writeForm(store.letter);
  });
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'history') return;                                   // opened by historyDialog
    if (b.dataset.act === 'download') { $('#openExport').click(); return; }   // bottom-nav download
    $('#app').dataset.v = b.dataset.v;
    $$('#tabs button[data-v]').forEach(x => { x.classList.toggle('on', x === b); x.toggleAttribute('aria-current', x === b); });
    scrollTo({ top: 0, behavior: 'instant' });                                  // app-like: each tab starts at top
    if (b.dataset.v === 'preview') render();
  });

  subscribe(renderSoon);                                   // any change -> re-render
  new ResizeObserver(renderSoon).observe($('#pages'));     // container width -> rescale
  await document.fonts.ready;
  render();
  document.documentElement.classList.add('ready');         // hide the pre-rendered first page
  prefetchVendors();                                       // warm export libraries when idle
}

boot().catch(err => {
  console.error(err);
  $('#pages').textContent = `Failed to start: ${err.message}. Serve the folder over http (see README).`;
});
