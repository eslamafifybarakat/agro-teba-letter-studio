/**
 * INFRASTRUCTURE — File download adapter
 * ---------------------------------------------------------------
 * Two ways to hand a generated file to the person:
 *  1. Inside a claude.ai artifact the page runs sandboxed; files go
 *     through the platform's `downloads` capability (it asks to confirm).
 *  2. Anywhere else (GitHub Pages, your own server, localhost) we use a
 *     normal browser download with an <a download> link.
 * Returns 'saved' | 'declined' and throws on real errors.
 */
let claudeDownloads; // undefined = not checked yet, null = not available

async function platformDownloads() {
  if (claudeDownloads !== undefined) return claudeDownloads;
  try { claudeDownloads = window.claude?.use ? await window.claude.use('downloads') : null; }
  catch { claudeDownloads = null; }
  return claudeDownloads;
}

export async function saveFile(filename, blob) {
  const dl = await platformDownloads();
  if (dl) {
    try { await dl.save({ filename, data: blob }); return 'saved'; }
    catch (e) { if (e?.code === 'declined') return 'declined'; throw new Error(e?.message || e?.code || 'download failed'); }
  }
  // In-app browsers (WhatsApp, Facebook, Instagram, TikTok…) often ignore
  // <a download>; hand the file to the system share sheet instead.
  if (isInAppBrowser() && navigator.canShare) {
    const file = new File([blob], filename, { type: blob.type || mimeOf(filename) });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: filename }); return 'saved'; }
      catch (e) { if (e?.name === 'AbortError') return 'declined'; /* else fall through */ }
    }
  }
  const typed = blob.type ? blob : new Blob([blob], { type: mimeOf(filename) });
  const url = URL.createObjectURL(typed);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename, rel: 'noopener' });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);   // mobile Safari reads the blob late
  return 'saved';
}

/** Hand over several files in one go. Returns how many the person took. */
export async function saveFiles(files) {
  if (files.length > 1 && isInAppBrowser() && navigator.canShare) {
    const list = files.map(f => new File([f.blob], f.filename, { type: f.blob.type || mimeOf(f.filename) }));
    if (navigator.canShare({ files: list })) {
      try { await navigator.share({ files: list }); return files.length; }
      catch (e) { if (e?.name === 'AbortError') return 0; /* else one by one */ }
    }
  }
  let saved = 0;
  for (const f of files) {
    if (saved) await new Promise(done => setTimeout(done, 900));   // phones drop downloads that start together
    if (await saveFile(f.filename, f.blob) === 'declined') break;
    saved++;
  }
  return saved;
}

function isInAppBrowser() {
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|Snapchat|; wv\)/i.test(navigator.userAgent);
}
function mimeOf(name) {
  return name.endsWith('.pdf') ? 'application/pdf'
    : name.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    : 'application/octet-stream';
}

/** Safe file name: subject + date, no characters Windows/macOS reject. */
export function buildFileName(prefix, subject, date, ext) {
  const clean = (subject || 'letter').replace(/[\\/:*?"<>|#%&{}]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  return `${prefix}_${clean}_${date}.${ext}`;
}
