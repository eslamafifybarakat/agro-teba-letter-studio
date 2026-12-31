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
import { saveFile, buildFileName } from '../infrastructure/downloads.js';
import { isChanged, linkedEntry } from './editing.js';
import { recordDownload } from './historyDialog.js';
import { renderPage } from './pageView.js';
import { currentLayout } from './preview.js';
import { closeDropdowns } from './dropdown.js';

let fileType = 'pdf';
let paper = 'A4';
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
  $('#dlGoTxt').textContent = text[v === 'pdf' ? 'dlPdf' : 'dlDoc'];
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
const showKeep = () => { $('#keepBox').hidden = !linkedEntry() || !isChanged({ ...store.letter, size: paper }); };

/** Refresh labels after an interface language change. */
export function refreshExportTexts(uiText) {
  text = uiText;
  setType(fileType);
  for (const [key, p] of Object.entries(PAPER_SIZES)) {
    const el = $(`#sizeOpts [data-v="${key}"] small`);
    if (el) el.textContent = `${p.cm} ${uiText.cm}`;
  }
}

async function run(renderPreview) {
  const button = $('#dlGo'), keep = store.letter.size;
  button.disabled = true;                                  // one tap, one file
  if (paper !== keep) store.letter = { ...store.letter, size: paper };   // export at the chosen size
  try {
    say(text.working); progress(0.02);
    const { letter, design, geometry, blocks, pages } = currentLayout();
    const hd = PATHS.letterhead(design.code, letter.size, 'hd');
    let blob, ext;
    if (fileType === 'pdf') {
      blob = await exportPdf({
        letter, design, geometry, pages, stage: $('#stage'), artworkUrl: hd, dpi: +$('#pdfQ').value, onProgress: progress,
        renderTextPage: (b, index, total) => renderPage({ letter, design, geometry, blocks: b, index, total, background: null, preview: false }),
      });
      ext = 'pdf';
    } else {
      const artwork = $('#docBg').value === 'all' ? await fetchBytes(hd) : null;
      progress(0.5);
      blob = await exportDocx({ letter, design, geometry, blocks, artwork });
      ext = 'docx';
    }
    progress(1);
    const name = buildFileName(BRAND.filePrefix, letter.subject, letter.date, ext);
    const result = await saveFile(name, blob);
    if (result === 'declined') { say(text.declined); return; }
    dialog().classList.remove('open');
    recordDownload({ letter, type: ext, name, mode: keepAs });   // continues on the history
  } catch (e) {
    say(`${text.fail} ${e.message || e}`);
  } finally {
    button.disabled = false;
    if (store.letter.size !== keep) { store.letter = { ...store.letter, size: keep }; renderPreview(); }
  }
}

export function bindExportDialog({ renderPreview }) {
  $('#typeOpts').addEventListener('click', e => { const o = e.target.closest('.opt'); if (o) setType(o.dataset.v); });
  $('#sizeOpts').addEventListener('click', e => { const o = e.target.closest('.opt'); if (o) { setPaper(o.dataset.v); showKeep(); } });
  $('#keepOpts').addEventListener('click', e => { const o = e.target.closest('.opt'); if (o) setKeep(o.dataset.v); });
  $('#openExport').addEventListener('click', () => {
    setPaper(store.letter.size); setKeep('new'); showKeep(); say(''); $('#bar').style.display = 'none';
    dialog().classList.add('open');
  });
  $('#closeDlg').addEventListener('click', () => dialog().classList.remove('open'));
  dialog().addEventListener('click', e => { if (e.target === dialog()) dialog().classList.remove('open'); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { dialog().classList.remove('open'); closeDropdowns(); } });
  $('#dlGo').addEventListener('click', () => run(renderPreview));
}
