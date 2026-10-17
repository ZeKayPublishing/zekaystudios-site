"""Stamp every local stylesheet and script link in the site's pages with a version taken from the file's contents:
href="assets/site.css" becomes href="assets/site.css?v=1a2b3c4d".

Why: Cloudflare lets browsers keep CSS and JS for up to 4 hours, while pages are always fetched fresh. Without a version,
a returning visitor can get a new page with an old stylesheet or script, and the page breaks. With one, a changed file
gets a new address, so every page loads the files it was made with.

Run it from the repo root before every commit that changes a .css or .js file:
    python tools/stamp_versions.py
It changes only the ?v= of links whose file changed, and prints what it stamped."""
import glob
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINK = re.compile(r'''((?:href|src)=["'])([^"'?#]+\.(?:css|js))(\?v=[0-9a-f]+)?(["'])''')


def version(path):
    return hashlib.sha1(open(path, 'rb').read()).hexdigest()[:8]


changed = 0
pages = [os.path.join(ROOT, 'index.html')] + glob.glob(os.path.join(ROOT, 'games', '**', 'index.html'), recursive=True)
for page in pages:
    raw = open(page, 'rb').read().decode('utf-8')

    def stamp(m):
        global changed
        ref = m.group(2)
        if re.match(r'^(https?:)?//', ref):
            return m.group(0)
        f = os.path.normpath(os.path.join(os.path.dirname(page), ref))
        if not os.path.isfile(f):
            print('MISSING', os.path.relpath(page, ROOT), ref)
            return m.group(0)
        new = m.group(1) + ref + '?v=' + version(f) + m.group(4)
        if new != m.group(0):
            changed += 1
            print(os.path.relpath(page, ROOT), ref, '->', version(f))
        return new

    out = LINK.sub(stamp, raw)
    if out != raw:
        open(page, 'wb').write(out.encode('utf-8'))
print(changed, 'links stamped')
sys.exit(0)
