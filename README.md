<p align="center"><img src="icons/icon-512.png" width="120" alt="Laga Klenik icon"></p>

# Laga Klenik

A lane-battle strategy game for the browser, staged as a wayang shadow-puppet show
with spirits from Indonesian folklore. Two camps send puppets down one long lane;
the first to burn down the other side's gunungan wins. The interface is in Indonesian.

## Play

Open `index.html` in any modern browser. It is a single self-contained page with
no dependencies besides two Google Fonts.

To put it online, serve the repository root as a static site. On Vercel: framework
preset "Other", no build command, output directory `.`.

**Controls**
- Click or tap a card to send that spirit. Keyboard: `Q`–`Y` and `A`–`H` for cards,
  `Z` `X` `C` `V` for upgrades and spells, `Esc` to pause.
- The lane is four screens long. Drag the stage, scroll the mouse wheel, use the
  left/right arrows, or tap the strip map under the stage to look around.
  `Home` and `End` jump to your gunungan and the rival's.
- Two players on one keyboard: the right-hand player uses `U`–`\` and `N` `M` `,` `.`.

## What's in it

- **32 spirits** from across the archipelago (Tuyul, Pocong, Kuntilanak, Begu Ganjang,
  Cindaku, Kuyang, Leak, Suanggi, Lulun Samak, Ebu Gogo, Lampor, Antu Gerasi and more),
  each with its own ability. Every card sends four times its listed band.
- **10 spells (ajian)** and **8 charms (jimat)**; build a line-up of 12 spirits,
  2 spells and 1 charm, or pick one of six ready-made line-ups.
- **Modes:** a 12-night story (Lakon) with bosses and unlocks, 1 vs 1, 2 vs 2 with a
  computer ally, survive-until-dawn (Semalam suntuk), and two players.
- **Nights and places:** the five-day Javanese market week (Legi to Kliwon) changes
  each night; nine haunted places to fight in.
- **Two looks:** painted puppets on white cloth (the dalang's side, light) or
  silhouettes on a lit screen (the shadow side, dark).
- Progress, line-ups and settings are kept in the browser's `localStorage`
  under the key `laga-kelir`. A login to sync progress is planned.

## Project layout

```
index.html            built game page (committed, so static hosts need no build)
manifest.webmanifest  web app manifest
favicon.ico
icons/                icon set: adaptive SVG, PNGs, light and dark, maskable
src/page.html         page template: markup and CSS, with script markers
src/sim.js            battle simulation and computer player (no DOM)
src/art.js            puppet drawings, baked to sprites at run time
src/scene.js          haunted places painted on the cloth
src/game.js           stage, camera, effects, synthesised gamelan
src/ui.js             HUD, menus, line-up builder, book of spirits, boot
tools/build.py        joins src/ into index.html (--debug also writes debug.html)
tools/balance-test.js headless balance runs of the simulation
tools/bench.js        simulation speed check
tools/make_icons.py   draws the icon set
```

## Build

Edit files in `src/`, then:

```
python3 tools/build.py          # writes index.html
python3 tools/build.py --debug  # also writes debug.html for browser tests
```

## Balance tests

The simulation runs in Node without a browser:

```
node tools/balance-test.js duel           # spirit against spirit at equal gold
node tools/balance-test.js ai 40          # 40 computer-vs-computer games
node tools/balance-test.js lakon 8        # each story night, 8 games per level
ONLY=8,9 node tools/balance-test.js lakon 8
node tools/balance-test.js suntuk         # survive-until-dawn per level
node tools/bench.js                       # game length and step time
```

## Icons

```
pip install playwright pillow && playwright install chromium
python3 tools/make_icons.py
```

## Notes

Fan-made and inspired by the flash game Miragine War. All code, drawings and music
are original. The folklore notes in the in-game book are short summaries; each region
tells these stories its own way, and the abilities in the game are invented.
