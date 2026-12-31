/**
 * UI — Download dialog
 * ---------------------------------------------------------------
 * Choose file type (PDF / Word) and paper size (shown in cm), then the
 * type's own options (PDF quality, Word background). Runs the matching
 * application use-case and hands the file to the download adapter.
 */
import { $ } from '../shared/dom.js';
import { PATHS, BRAND, PAPER_SIZES } from '../config/app.config.js';
import { exportPdf } from '../application/exportPdf.js';
import { exportDocx } from '../application/exportDocx.js';
import { store } from '../application/store.js';
import { fetchBytes } from '../infrastructure/assets.js';
import { saveFiles, buildFileName } from '../infrastructure/downloads.js';
import { isChanged, linkedEntry } from './editing.js';
import { languageButtons, translated } from './languages.js';
import { recordDownloads } from './historyDialog.js';
import { renderPage } from './pageView.js';
import { currentLayout } from './preview.js';
import { closeDropdowns } from './dropdown.js';

let fileType = 'pdf';
let paper = 'A4';
let languages = ['ar'];     // the files to make, one per language
let keepAs = 'new';         // an edited history letter: 'new' entry or over the 'old' one
let text = null;            // current UI strings

const dialog = () => $('#dlg');
const say = msg => { $('#msg').textContent = msg; };
const progress = f => { const bar = $('#bar'); bar.style.display = 'block'; bar.firstElementChild.style.width = `${Math.round(f * 100)}%`; };

function setType(v) {
  fileType = v;
  $('#typeOpts').querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o.dataset.v === v));
  $('#pdfOpts').hidden = v !== 'pdf';
  $('#docOpts').hidden = v !== 'docx';
  $('#dlGoTxt').textContent = languages.length > 1 ? text.dlMany(languages.length) : text[v === 'pdf' ? 'dlPdf' : 'dlDoc'];
}
function setLanguages(list) {
  languages = list;
  $('#outLangs').querySelectorAll('button').forEach(b => { const on = list.includes(b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  setType(fileType);
  showKeep();
}
function setPaper(v) {
  paper = v;
  $('#sizeOpts').querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o.dataset.v === v));
}

function setKeep(v) {
  keepAs = v;
  $('#keepOpts').querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o.dataset.v === v));
}
/** The question matters only for a history letter that was changed. */
const showKeep = () => { $('#keepBox').hidden = !languages.includes(store.letter.lang) || !linkedEntry() || !isChanged({ ...store.letter, size: paper }); };

/** Refresh labels after an interface language change. */
export function refreshExportTexts(uiText) {
  text = uiText;
  setType(fileType);
  for (const [key, p] of Object.entries(PAPER_SIZES)) {
    const el = $(`#sizeOpts [data-v="${key}"] small`);
    if (el) el.textContent = `${p.cm} ${uiText.cm}`;
  }
}

/** One file from one letter. */
async function makeFile(source, onProgress) {
  const keep = store.view;
  store.view = { ...source, size: paper };                 // lay out this letter at the chosen size
  try {
    const { letter, design, geometry, blocks, pages } = currentLayout();
    const hd = PATHS.letterhead(design.code, letter.size, 'hd');
    let blob;
    if (fileType === 'pdf') {
      blob = await exportPdf({
        letter, design, geometry, pages, stage: $('#stage'), artworkUrl: hd, dpi: +$('#pdfQ').value, onProgress,
        renderTextPage: (b, index, total) => renderPage({ letter, design, geometry, blocks: b, index, total, background: null, preview: false }),
      });
    } else {
      const artwork = $('#docBg').value === 'all' ? await fetchBytes(hd) : null;
      onProgress(0.5);
      blob = await exportDocx({ letter, design, geometry, blocks, artwork });
    }
    const name = buildFileName(BRAND.filePrefix, letter.subject, letter.lang === store.letter.lang ? letter.date : `${letter.date}_${letter.lang}`, fileType);
    return { letter, type: fileType, name, blob };
  } finally { store.view = keep; }
}

async function run(renderPreview) {
  const button = $('#dlGo'), base = store.letter;
  button.disabled = true;                                  // one tap, one download
  try {
    const letters = [];
    let warning = '';
    for (const lang of languages) {                        // translate everything before making any file
      const result = await translated(base, lang);
      if (!result) { say(text.declined); return; }
      if (!result.numbersOk) warning = text.trNums;
      letters.push(result.letter);
    }
    say(text.working); progress(0.02);
    const files = [];
    for (const letter of letters) { const n = files.length; files.push(await makeFile(letter, f => progress((n + f) / letters.length))); }
    progress(1);
    const saved = await saveFiles(files.map(f => ({ filename: f.name, blob: f.blob })));
    if (!saved) { say(text.declined); return; }
    dialog().classList.remove('open');
    recordDownloads(files.slice(0, saved).map(({ letter, type, name }) => ({ letter, type, name })), keepAs, warning);   // continues on the history
  } catch (e) {
    say(`${text.fail} ${e.message || e}`);
  } finally {
    button.disabled = false;
    renderPreview();
  }
}

export function bindExportDialog({ renderPreview }) {
  $('#outLangs').innerHTML = languageButtons('');
  $('#outLangs').addEventListener('click', e => {
    const lang = e.target.closest('button')?.dataset.v; if (!lang) return;
    const next = languages.includes(lang) ? languages.filter(l => l !== lang) : [...languages, lang];
    if (next.length) setLanguages(next);                   // at least one stays chosen
  });
  $('#typeOpts').addEventListener('click', e => { const o = e.target.closest('.opt'); if (o) setType(o.dataset.v); });
  $('#sizeOpts').addEventListener('click', e => { const o = e.target.closest('.opt'); if (o) { setPaper(o.dataset.v); showKeep(); } });
  $('#keepOpts').addEventListener('click', e => { const o = e.target.closest('.opt'); if (o) setKeep(o.dataset.v); });
  $('#openExport').addEventListener('click', () => {
    setPaper(store.letter.size); setKeep('new'); setLanguages([(store.view || store.letter).lang]); say(''); $('#bar').style.display = 'none';
    dialog().classList.add('open');
  });
  $('#closeDlg').addEventListener('click', () => dialog().classList.remove('open'));
  dialog().addEventListener('click', e => { if (e.target === dialog()) dialog().classList.remove('open'); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { dialog().classList.remove('open'); closeDropdowns(); } });
  $('#dlGo').addEventListener('click', () => run(renderPreview));
}
