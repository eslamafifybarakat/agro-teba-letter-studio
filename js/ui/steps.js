/**
 * UI — Phone steps
 * ---------------------------------------------------------------
 * On a phone the form is shown one part at a time, like the screens of an app:
 * start, paper, details, text, signature, then the preview. On a wide screen
 * every card is visible and this only remembers the current step.
 */
import { $, $$ } from '../shared/dom.js';

let step = 1;
const LAST = 5;

export function goToStep(n) {
  step = Math.max(1, Math.min(LAST, n));
  $$('.side [data-step]').forEach(el => el.classList.toggle('cur', +el.dataset.step === step));
  $$('#steps button').forEach(b => {
    const on = +b.dataset.go === step;
    b.classList.toggle('on', on); b.toggleAttribute('aria-current', on);
    if (on) $('#steps').scrollTo({ left: b.offsetLeft - ($('#steps').clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
  });
  $('#stepBack').hidden = step === 1;
  if (matchMedia('(max-width:1000px)').matches) scrollTo({ top: 0, behavior: 'instant' });
}

export function bindSteps() {
  $('#steps').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goToStep(+b.dataset.go); });
  $('#stepNext').addEventListener('click', () => (step === LAST ? $('#tabs [data-v=preview]').click() : goToStep(step + 1)));
  $('#stepBack').addEventListener('click', () => goToStep(step - 1));
  goToStep(1);
}
