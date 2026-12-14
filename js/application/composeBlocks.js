/**
 * APPLICATION — Compose the letter's flowing blocks
 * ---------------------------------------------------------------
 * Turns the Letter into the ordered list of top-level blocks that flow
 * through the pages:  heading → greeting → body blocks → closing.
 * (Date / subject / signatures are fixed-position, not flowing.)
 * Class names used by the stylesheet and the exporters:
 *   .to  main heading      .gr  greeting      .cl  closing line
 */
import { LETTER_TEXT } from '../domain/letter.js';

export function composeBlocks(letter) {
  const t = LETTER_TEXT[letter.lang];
  const out = [];
  const para = (cls, text, style) => {
    const p = document.createElement('p');
    if (cls) p.className = cls;
    if (style) p.style.cssText = style;
    p.textContent = text;
    return p;
  };

  if (letter.heading) out.push(para('to', letter.heading, letter.headingCenter ? 'text-align:center' : ''));
  if (letter.greetOn) out.push(para('gr', t.greet));

  const tmp = document.createElement('div');
  tmp.innerHTML = letter.body || '';            // body is already sanitised by the editor
  for (const n of [...tmp.childNodes]) {
    if (n.nodeType === Node.ELEMENT_NODE) out.push(n);
    else if (n.textContent.trim()) out.push(para('', n.textContent));
  }

  if (letter.closeOn && letter.closing) out.push(para('cl', letter.closing));
  return out;
}
