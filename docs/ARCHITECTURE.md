# Architecture

The app follows a small **Domain-Driven Design** layering. Dependencies point inwards only:

All JavaScript lives in `js/`, all styles in `css/`, the page in `index.html`.

```
js/ui  ──►  js/application  ──►  js/domain
  │              │
  └──────►  js/infrastructure  ──►  js/config · js/shared
```

| Layer | May use | Must not use | Contents |
|---|---|---|---|
| `js/domain/` | `config/` | DOM, storage, network | The **Letter** aggregate, the **Letterhead** catalog, **page geometry** |
| `js/application/` | `js/domain/`, `js/infrastructure/` | UI modules | Store, block composition, pagination, PDF / Word export use cases |
| `js/infrastructure/` | `config/`, `shared/`, pure rules from `domain/` | `js/ui/` | Browser adapters: assets, downloads, storage, HTML sanitizer |
| `js/ui/` | everything above | — | Form binding, editor, picker, page view, preview, dialog, i18n |

## Ubiquitous language

| Term | Meaning |
|---|---|
| **Letter** | Everything the person fills in: fields, body, closing, signatures, options (`js/domain/letter.js`). |
| **Letterhead / design** | One paper artwork. Code `d01`…`d11`, `blank`, `blankwm` (`data/designs.json`). |
| **top** | mm from the page top where the ref/date/subject block starts. |
| **ft** | mm from the page bottom where the footer artwork begins, per paper size (measured from the artwork). |
| **Block** | A top-level element that flows through pages: heading `.to`, greeting `.gr`, paragraph, list, table, closing `.cl`. |
| **Page geometry** | All mm positions for one letter on one letterhead (`js/domain/geometry.js`). |
| **Signature block** | Title, name, signature space, dotted line, stamp space — fixed at the bottom of the last page. |

## Quotation

`js/domain/quote.js` reads a WhatsApp request (written by the company website's `whatsapp.util.ts`, or by hand),
prices it and writes the letter's subject, heading and tables. `js/ui/quoteForm.js` is the dialog. When the
website's message changes, run `npm test`: the tests hold a copy of the Arabic and the foreign message.

## Reopening a letter

- **From a PDF:** `js/infrastructure/pdfData.js` stores the printed fields in an extra PDF object and reads them back.
  Fields that are switched off and the quotation behind a letter stay out of the file, because it is sent to others.
- **From the history:** `js/domain/history.js` (rules), `storage.js` (localStorage, `agroteba-history-v1`, at most 200),
  `js/ui/historyDialog.js` (list, confirmation), `js/ui/undoBar.js` (ten seconds). An entry also keeps the quotation.
- **Editing an entry:** `js/ui/editing.js` ties the form to the entry it came from. After a change, the bar above the form
  and the download dialog offer to replace that entry or keep a new one. Replacing can be undone for ten seconds.
- Both go through `letterFromFile()` and the sanitizer before they reach the form.

## Languages and translation

- Six languages (`js/domain/languages.js`): interface in `js/ui/i18n.js` + `js/ui/locales/`, printed wording in `letter.i18n.js`
  and `quote.i18n.js`. A new language needs an entry in each.
- The form keeps the person's own words. The preview chips and the download dialog use `js/application/translateLetter.js`,
  which shows a translated copy through `store.view`. Only the "letter language" list changes the form itself.
- `js/infrastructure/translator.js` calls MyMemory (free, no key) from the browser, then through
  `tools/release/translate.php` when the network's allowance is used up (phones share addresses). Company and product names are fixed in
  `languages.js`, an untouched quotation is rewritten from its own data, and changed numbers raise a warning.
- **Old PDFs:** `js/infrastructure/pdfReader.js` reads the file's text, or recognises it on the device (Tesseract), then
  `js/domain/pdfText.js` turns the lines into fields. A number that is not certain becomes "؟", never a guess.
- **Phone:** `js/ui/steps.js` shows one part of the form at a time.

## Data flow

1. A control changes → `js/ui/letterForm.js` (or the editor / picker) calls `update(patch)`.
2. `js/application/store.js` notifies subscribers → `js/ui/preview.js` re-renders.
3. `preview.currentLayout()` computes geometry, composes blocks and paginates with a hidden measuring
   element styled exactly like the printed body.
4. `js/ui/pageView.js` draws each page in **millimetres**; the preview scales it with a CSS transform.
5. Export uses the **same** layout:
   - **PDF** — the 300-dpi artwork + the text layer rendered 1:1 by html2canvas, one image per page (jsPDF).
   - **Word** — artwork as a full-page picture in the header; text as real paragraphs, lists and tables;
     signatures as page-anchored frames (docx).

## Pagination rules (`js/application/paginate.js`)

- Paragraphs split at a word boundary (inline formatting preserved).
- Lists split between items; ordered lists continue numbering (`start`).
- Tables split between rows; the header row repeats on the next page.
- The last page reserves `signatureHeight` + gaps when any signature is shown.
- Running pages stop 15 mm above the footer artwork; the “continued” note sits 6 mm above it.

## Adding a letterhead

1. Add a function in `tools/letterheads/designs.py` and append it to `DESIGNS`.
2. Run `python build.py` (needs Pillow, Chrome + poppler) — it writes the vector PDF, the `hd` JPEG, the `view` WebP and the thumbnail.
3. Add an entry to `data/designs.json` with `code`, `name`, `top`, `ft` (mm per size), `lc`, `dc`.

## Performance & SEO

- `index.html` contains the full page markup, meta / Open Graph / Twitter tags and JSON-LD, so crawlers and link previews see real content without running JavaScript.
- `npm run build` (`tools/build.mjs`) produces `dist/`: one minified JS bundle, CSS inlined in `<head>`, data inlined, the letterhead strip and option lists pre-rendered.
- Export libraries (html2canvas, jsPDF, docx — ~1.3 MB) load only on the first download (`js/infrastructure/vendor.js`).
- Previews use WebP; fonts are two variable Cairo files + one Montserrat subset.
