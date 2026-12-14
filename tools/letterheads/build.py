"""
Rebuild the letterhead artwork used by the app.

    cd tools/letterheads
    python build.py

Needs: Python 3.10+, Pillow (pip install pillow), Google Chrome (headless) and poppler-utils (pdftoppm).
Outputs, for every design and paper size:
    assets/print/letterheads-vector/<code>_<size>.pdf   vector PDF (print shops)
    assets/letterheads/<code>_<size>_hd.jpg              300 dpi (PDF / Word export)
    assets/letterheads/<code>_<size>_view.webp           120 dpi (on-screen preview)
    assets/thumbs/<code>.webp                            picker thumbnail (A4)
The 'top' value of each design (where the date/subject block starts) is
printed so you can update data/designs.json if you change a header.
"""
import os, shutil, subprocess
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT_VEC = os.path.join(ROOT, 'assets', 'print', 'letterheads-vector')
OUT_BG = os.path.join(ROOT, 'assets', 'letterheads')
OUT_TH = os.path.join(ROOT, 'assets', 'thumbs')
SIZES = {'A4': (210, 297), 'Letter': (215.9, 279.4)}
CHROME = shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chrome')
HERE = os.path.dirname(os.path.abspath(__file__))


def html_to_pdf(html_path, pdf_path):
    subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer',
                    f'--print-to-pdf={pdf_path}', 'file://' + html_path], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def to_webp(jpg):
    Image.open(jpg).save(jpg[:-4] + '.webp', 'WEBP', quality=80, method=6)
    os.remove(jpg)


def rasterise(pdf, code, size):
    base = os.path.join(OUT_BG, f'{code}_{size}')
    subprocess.run(['pdftoppm', '-r', '300', '-jpeg', '-jpegopt', 'quality=90', '-singlefile', pdf, base + '_hd'], check=True)    # export (JPEG for Word)
    subprocess.run(['pdftoppm', '-r', '120', '-jpeg', '-jpegopt', 'quality=90', '-singlefile', pdf, base + '_view'], check=True)  # preview
    to_webp(base + '_view.jpg')
    if size == 'A4':
        thumb = os.path.join(OUT_TH, code)
        subprocess.run(['pdftoppm', '-r', '32', '-jpeg', '-jpegopt', 'quality=90', '-singlefile', pdf, thumb], check=True)
        to_webp(thumb + '.jpg')


def main():
    os.chdir(HERE)
    for d in (OUT_VEC, OUT_BG, OUT_TH):
        os.makedirs(d, exist_ok=True)
    src = open('designs.py', encoding='utf-8').read()
    for size, (W, H) in SIZES.items():
        ns = {}
        exec(src.replace('W, H = 210, 297', f'W, H = {W}, {H}'), ns)           # designs for this paper size
        tops = {}
        ns['fields'] = lambda top, lc, dc: tops.__setitem__('top', top) or ''  # artwork only
        for i, fn in enumerate(ns['DESIGNS'], 1):
            code = f'd{i:02d}'
            name, body = fn()
            html = (f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{ns["FONTS"]}{ns["CSS"]}</style></head>'
                    f'<body><div class="page">{body}</div></body></html>')
            path = os.path.join(HERE, f'_{code}_{size}.html')
            open(path, 'w', encoding='utf-8').write(html)
            pdf = os.path.join(OUT_VEC, f'{code}_{size}.pdf')
            html_to_pdf(path, pdf); rasterise(pdf, code, size); os.remove(path)
            print(f'{code} {size:6} {name:20} top={tops.get("top")}')
        for kind in ('blank', 'blankwm'):                                        # plain papers
            pdf = os.path.join(OUT_VEC, f'{kind}_{size}.pdf')
            html_to_pdf(os.path.join(HERE, 'plain', f'{kind}_{size}.html'), pdf); rasterise(pdf, kind, size)
            print(f'{kind} {size}')


if __name__ == '__main__':
    main()
