"""Draw the Laga Klenik icon set: a haunted gunungan (the wayang tree-of-life leaf)
with two glowing eyes, on the game's rose-wine ground (light) or night ground (dark).

Writes icons/icon.svg (follows the system colour scheme), PNGs for browsers, phones
and the web manifest, and favicon.ico. Needs Playwright with Chromium, and Pillow.
"""
import io
import pathlib
from PIL import Image
from playwright.sync_api import sync_playwright

OUT = pathlib.Path(__file__).resolve().parent.parent / 'icons'
# Same outline as the gunungan drawn on the stage (game.js), base at y=0, tip at y=-198
KAYON = 'M-24 0L24 0L27-14C54-22 62-54 53-84C46-114 17-140 0-198C-17-140-46-114-53-84C-62-54-54-22-27-14Z'
LIGHT = dict(bg='#75173a', leaf='#ffc933', line='#2a0c18', inner='#3a0a1c', eye='#fffaf2', pupil='#e8323a', vein='#b8862a')
DARK = dict(bg='#170a12', leaf='#f0a840', line='#0a0306', inner='#2a0f10', eye='#fff0a0', pupil='#ff5a3a', vein='#9a6420')


def glyph(small=False):
    """The drawing itself, in a 64x64 box, coloured through CSS classes.
    small: favicon sizes drop the veins and fill more of the box so the eyes survive."""
    if small:
        return f'''<g transform="translate(32 62) scale(.29)"><path class="leaf" stroke-width="7" stroke-linejoin="round" d="{KAYON}"/>
    <path class="in" transform="translate(0 -16) scale(.66)" d="{KAYON}"/></g>
  <circle class="eye" cx="26" cy="33" r="4"/><circle class="eye" cx="38" cy="33" r="4"/><circle class="pup" cx="26.500" cy="33.500" r="2.200"/><circle class="pup" cx="37.500" cy="33.500" r="2.200"/>'''
    return f'''<g transform="translate(32 58.5) scale(.252)">
    <path class="leaf" stroke-width="5.5" stroke-linejoin="round" d="{KAYON}"/>
    <path class="in" transform="translate(0 -14) scale(.68)" d="{KAYON}"/>
    <path class="vein" fill="none" stroke-width="5" stroke-linecap="round" d="M0-150L0-70M0-128C-12-128-20-120-22-108M0-128C12-128 20-120 22-108"/>
  </g>
  <path class="eye" d="M22.300 35.200C23.800 31.600 27.300 30.400 30.200 32.400C28.900 35.600 25.400 36.700 22.300 35.200Z"/>
  <path class="eye" d="M41.700 35.200C40.200 31.600 36.700 30.400 33.800 32.400C35.100 35.600 38.600 36.700 41.700 35.200Z"/>
  <circle class="pup" cx="27" cy="33.700" r="1.500"/><circle class="pup" cx="37" cy="33.700" r="1.500"/>
  <path class="leaf" stroke-width="1" stroke-linejoin="round" d="M23 54L32 47.500L41 54Z"/>
  <path class="leaf" stroke-width="1" d="M26.500 54L37.500 54L37.500 58L26.500 58Z"/>
  <path class="in" d="M30.600 54.800L33.400 54.800L33.400 58L30.600 58Z"/>'''


def css(c):
    return (f".bg{{fill:{c['bg']}}}.leaf{{fill:{c['leaf']};stroke:{c['line']}}}.in{{fill:{c['inner']}}}"
            f".eye{{fill:{c['eye']}}}.pup{{fill:{c['pupil']}}}.vein{{stroke:{c['vein']}}}")


def svg(colours, adaptive=False, maskable=False, small=False):
    style = css(colours) + ('@media (prefers-color-scheme:dark){' + css(DARK) + '}' if adaptive else '')
    ground = '<rect class="bg" width="64" height="64"/>' if maskable else f'<rect class="bg" width="64" height="64" rx="{10 if small else 14}"/>'
    body = f'<g transform="translate(32 32) scale(.74) translate(-32 -32)">{glyph()}</g>' if maskable else glyph(small)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>{style}</style>{ground}{body}</svg>'


def main():
    OUT.mkdir(exist_ok=True)
    (OUT / 'icon.svg').write_text(svg(LIGHT, adaptive=True))
    jobs = [('icon-512.png', LIGHT, 512, False), ('icon-192.png', LIGHT, 192, False), ('icon-512-dark.png', DARK, 512, False),
            ('icon-192-dark.png', DARK, 192, False), ('icon-maskable-512.png', LIGHT, 512, True), ('apple-touch-icon.png', LIGHT, 180, True),
            ('favicon-32.png', LIGHT, 32, False), ('favicon-16.png', LIGHT, 16, False), ('favicon-48.png', LIGHT, 48, False)]
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 600, 'height': 600})
        for name, colours, size, mask in jobs:
            pg.set_content(f'<body style="margin:0;background:transparent">{svg(colours, maskable=mask, small=size <= 32).replace("<svg ", f"<svg width=\"{size}\" height=\"{size}\" ")}</body>')
            pg.locator('svg').screenshot(path=str(OUT / name), omit_background=True)
        b.close()
    sizes = [Image.open(OUT / f'favicon-{n}.png').convert('RGBA') for n in (16, 32, 48)]
    sizes[2].save(OUT / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)], append_images=sizes[:2])
    print('icons written to', OUT)


if __name__ == '__main__':
    main()
