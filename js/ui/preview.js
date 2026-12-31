/**
 * UI — Live preview
 * ---------------------------------------------------------------
 * Paginates the letter and draws every page scaled to the preview width.
 * Also exposes `currentLayout()` so the exporters use exactly the same
 * geometry and page breaks the person is looking at.
 */
import { $ } from '../shared/dom.js';
import { PATHS, PX_PER_MM } from '../config/app.config.js';
import { pageGeometry } from '../domain/geometry.js';
import { designName } from '../domain/letterhead.js';
import { composeBlocks } from '../application/composeBlocks.js';
import { createMeasurer, paginate } from '../application/paginate.js';
import { store } from '../application/store.js';
import { renderPage } from './pageView.js';

const measurer = createMeasurer($('#meas'));

/** Geometry + page breaks for the current letter. */
export function currentLayout() {
  const letter = store.view || store.letter;
  const design = store.catalog.get(letter.design);
  const geometry = pageGeometry(letter, design);
  measurer.configure(letter, geometry);
  const blocks = composeBlocks(letter);
  const pages = paginate(blocks, geometry, letter, measurer);
  store.pages = pages;
  return { letter, design, geometry, blocks, pages };
}

/** Redraw all preview pages.
 *  Frames and their background <img> are reused between renders: typing only
 *  rebuilds the text layer, so nothing flickers and the first page image
 *  (pre-rendered in the HTML) stays the same element — good for LCP. */
export function renderPreview(uiText) {
  const host = $('#pages');
  const { letter, design, geometry: g, pages } = currentLayout();
  const width = Math.min((host.clientWidth || 600) - 12, 860);
  const scale = width / (g.W * PX_PER_MM);
  const frames = [...host.querySelectorAll(':scope > .pw')];

  pages.forEach((blocks, index) => {
    let frame = frames[index];
    if (!frame) { frame = document.createElement('div'); frame.className = 'pw'; host.appendChild(frame); }
    frame.classList.remove('ssr');
    frame.style.width = `${g.W * PX_PER_MM * scale}px`;
    frame.style.height = `${g.H * PX_PER_MM * scale}px`;

    // letterhead artwork: a plain <img> filling the frame (not scaled with the text layer)
    let img = frame.querySelector(':scope > img');
    if (!img) { img = new Image(); img.alt = ''; img.decoding = 'async'; frame.prepend(img); }
    const src = PATHS.letterhead(design.code, letter.size, 'view');
    if (img.getAttribute('src') !== src) img.src = src;

    // text layer in millimetres, scaled to the frame
    const sheet = renderPage({ letter, design, geometry: g, blocks, index, total: pages.length, background: null, preview: true });
    sheet.style.transform = `scale(${scale})`;
    const old = frame.querySelector(':scope > .sheet');
    old ? old.replaceWith(sheet) : frame.appendChild(sheet);
  });
  frames.slice(pages.length).forEach(f => f.remove());

  $('#pgCount').textContent = uiText.pages(pages.length);
  const nav = document.getElementById('navPages'); if (nav) nav.textContent = pages.length > 1 ? pages.length : '';
  $('#dName').textContent = `${store.catalog.codes.indexOf(design.code) + 1}. ${designName(design, uiText)} · ${letter.size}`;
}
