"""Build the single-file game page.

Joins src/page.html with the five scripts in src/ and writes index.html at the
repository root (the file Vercel or any static host serves).
With --debug it also writes debug.html, the same page without the outer block
scope, so browser tests can reach the game's variables.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
PARTS = (('SIM', 'sim.js'), ('ART', 'art.js'), ('SCENE', 'scene.js'), ('GAME', 'game.js'), ('UI', 'ui.js'))

page = (SRC / 'page.html').read_text()
for key, name in PARTS:
    marker = '/*%s*/' % key
    assert page.count(marker) == 1, marker
    page = page.replace(marker, (SRC / name).read_text())
(ROOT / 'index.html').write_text(page)
print('index.html', len(page), 'bytes')

if '--debug' in sys.argv:
    t = page.replace('<script>\n{\n', '<script>\n', 1)
    i = t.rindex('\n}\n</script>')
    (ROOT / 'debug.html').write_text(t[:i] + t[i + 2:])
    print('debug.html written')
