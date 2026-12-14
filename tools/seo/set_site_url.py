"""
Set the public address of the site in every place that needs an absolute URL
(canonical, Open Graph / Twitter image, JSON-LD, robots.txt, sitemap.xml).

    python tools/seo/set_site_url.py https://letters.example.com/

Social apps (WhatsApp, Facebook, X, LinkedIn, Telegram…) only show the preview
image when these URLs are absolute and point at the real, public site.
"""
import json, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FILES = ['index.html', 'robots.txt', 'sitemap.xml']


def main():
    if len(sys.argv) != 2 or not sys.argv[1].startswith('https://'):
        sys.exit('usage: python tools/seo/set_site_url.py https://your-domain/path/')
    new = sys.argv[1] if sys.argv[1].endswith('/') else sys.argv[1] + '/'
    cfg_path = os.path.join(ROOT, 'site.config.json')
    cfg = json.load(open(cfg_path, encoding='utf-8'))
    old = cfg['url']
    for name in FILES:
        path = os.path.join(ROOT, name)
        text = open(path, encoding='utf-8').read()
        open(path, 'w', encoding='utf-8').write(text.replace(old, new))
        print(f'updated {name}')
    cfg['url'] = new
    json.dump(cfg, open(cfg_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(f'{old} -> {new}')


if __name__ == '__main__':
    main()
