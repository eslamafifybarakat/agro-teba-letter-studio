/**
 * UI — Waiting sheet for longer jobs (translation, reading a PDF)
 * Resolves with the job's result, or null when the person cancels.
 */
import { $ } from '../shared/dom.js';

let text = null;
export const refreshBusyTexts = uiText => { text = uiText; };

/** @param {(ctx: {signal, onProgress}) => Promise} job  @param {string} failText shown with a retry button */
export function runBusy(title, failText, job) {
  const box = $('#bdlg'), bar = $('#busyBar'), retry = $('#busyRetry');
  return new Promise(resolve => {
    let stop = null;
    const finish = value => { stop?.abort(); box.classList.remove('open'); resolve(value); };
    const start = async () => {
      const mine = stop = new AbortController();
      $('#busyT').textContent = title;
      $('#busyMsg').textContent = '';
      retry.hidden = true; bar.parentElement.hidden = false; bar.style.width = '4%';
      try {
        const value = await job({ signal: mine.signal, onProgress: (done, all = 1) => { if (stop === mine) bar.style.width = `${Math.max(4, Math.round(done / (all || 1) * 100))}%`; } });
        if (!mine.signal.aborted) finish(value);
      } catch (e) {
        if (mine.signal.aborted) return;
        console.warn(e);
        $('#busyMsg').textContent = failText;
        retry.hidden = false; bar.parentElement.hidden = true;
      }
    };
    $('#busyCancel').textContent = text.cancel; retry.textContent = text.retry;
    $('#busyCancel').onclick = () => finish(null);
    retry.onclick = start;
    box.classList.add('open');
    start();
  });
}
