/**
 * UI — Rich-text body editor
 * ---------------------------------------------------------------
 * A contenteditable box with a small toolbar: bold / underline / italic,
 * alignment, bullet & numbered lists, tables (insert, add row/column,
 * delete row), undo / redo, clear formatting.
 * Pasted content is sanitised so Word formatting keeps its structure
 * (paragraphs, lists, tables) without carrying foreign styles.
 */
import { $, esc } from '../shared/dom.js';
import { sanitizeHtml, textToHtml } from '../infrastructure/sanitizer.js';
import { LETTER_TEXT, formatDigits } from '../domain/letter.js';
import { store, update } from '../application/store.js';

const editor = () => $('#ed');

/** Show the letter body in the editor. */
export function writeEditor(letter) {
  editor().innerHTML = letter.body || '';
  editor().dir = letter.lang === 'ar' ? 'rtl' : 'ltr';
}

export function bindEditor({ debounce }) {
  const ed = editor();
  const save = debounce(() => update({ body: ed.innerHTML }), 160);
  const cell = () => { const n = getSelection()?.anchorNode; return n && (n.nodeType === 1 ? n : n.parentElement)?.closest('td,th'); };

  /* ---- toolbar commands (keep the caret in the editor) ---- */
  const toolbar = $('#tb');
  toolbar.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
  toolbar.addEventListener('click', e => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    ed.focus();
    document.execCommand(b.dataset.c, false, null);
    save();
  });

  /* ---- typing & paste ---- */
  ed.addEventListener('input', save);
  ed.addEventListener('paste', e => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertHTML', false, html ? sanitizeHtml(html) : textToHtml(text, esc));
    save();
  });

  /* ---- tables ---- */
  $('#tblBtn').addEventListener('click', () => {
    ed.focus();
    const { lang, digits } = store.letter;
    const head = LETTER_TEXT[lang].tableHead.map(h => `<th>${h}</th>`).join('');
    const rows = [1, 2, 3].map(r => `<tr><td>${formatDigits(r, digits)}</td><td>&nbsp;</td><td>&nbsp;</td></tr>`).join('');
    document.execCommand('insertHTML', false, `<table><tr>${head}</tr>${rows}</table><p><br></p>`);
    save();
  });
  $('#rowBtn').addEventListener('click', () => {
    const c = cell(); if (!c) return;
    const tr = c.parentElement, nr = tr.cloneNode(true);
    nr.querySelectorAll('th').forEach(th => th.replaceWith(document.createElement('td')));
    nr.querySelectorAll('td').forEach(td => { td.innerHTML = '&nbsp;'; });
    tr.after(nr); save();
  });
  $('#colBtn').addEventListener('click', () => {
    const c = cell(); if (!c) return;
    const i = c.cellIndex;
    c.closest('table').querySelectorAll('tr').forEach(tr => {
      const ref = tr.cells[i];
      const nc = document.createElement(ref?.tagName === 'TH' ? 'th' : 'td');
      nc.innerHTML = '&nbsp;';
      (ref || tr.lastElementChild).after(nc);
    });
    save();
  });
  $('#delRowBtn').addEventListener('click', () => {
    const c = cell(); if (!c) return;
    const table = c.closest('table');
    c.parentElement.remove();
    if (!table.querySelector('tr')) table.remove();
    save();
  });
}
