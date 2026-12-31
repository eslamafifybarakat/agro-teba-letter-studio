/**
 * UI — Undo bar
 * ---------------------------------------------------------------
 * A bar at the bottom of the screen after an action that can be taken back.
 * It leaves by itself after ten seconds or with its close button.
 */
import { $ } from '../shared/dom.js';

const SECONDS = 10;
let timer = 0, undo = null;

export function hideUndo() {
  clearTimeout(timer);
  undo = null;
  $('#undoBar').hidden = true;
}

export function showUndo(message, onUndo) {
  const bar = $('#undoBar'), line = $('.uline', bar);
  clearTimeout(timer);
  undo = onUndo;
  $('#undoMsg').textContent = message;
  bar.hidden = false;
  line.style.animation = 'none';
  void line.offsetWidth;                                   // restart the countdown line
  line.style.animation = `uline ${SECONDS}s linear forwards`;
  timer = setTimeout(hideUndo, SECONDS * 1000);
}

export function bindUndoBar() {
  $('#undoGo').addEventListener('click', () => { const run = undo; hideUndo(); run?.(); });
  $('#undoClose').addEventListener('click', hideUndo);
}
