# Introduction to Coffee — parallax explainer

A static scroll page that follows one bean from seed to cup in 12 scenes.
Plan: `Introduction to Coffee — Parallax Explainer Plan.md`. Copy: `content/copy.md`.

Live: https://alexpanmksg.github.io/coffee-intro/ — every push to `main` republishes
`site/` through `.github/workflows/pages.yml`.

## Run it

```powershell
python -m http.server 5240 --bind 127.0.0.1 --directory site
```

Open http://localhost:5240. Add `?static` to see the stacked article that readers with
reduced motion get.

## Layout

| Path | What it is |
| --- | --- |
| `site/index.html` | All 12 scenes, the progress tracker and the sources footer |
| `site/css/style.css` | Palette, type, the stacked default layout and the `html.motion` full-screen layout |
| `site/js/main.js` | Flavour wheel, ratio slider, tracker, and the GSAP ScrollTrigger parallax and scene timelines |
| `site/assets/scene-NN/` | Back, mid and front layers per scene, plus a few sprites (goats, ship, rake, people) |
| `tools/draw-placeholders.mjs` | Draws the placeholder layers: `node tools/draw-placeholders.mjs` |

## How it works

- Every scene has a stage that is 1920 × 1080 units. Items are placed with `--x`, `--y`
  (and `--w`, `--h`) in those units, so art and labels line up at any screen size.
- Layers bleed 86 units above and below the stage (back layers also 192 left and right),
  so they can drift without showing an edge.
- `data-depth="back|mid|front"` gives an element parallax. The copy card has none and
  moves at normal scroll speed.
- Hero scenes 3, 5, 7 and 9 (and the scene 10 pan) are tall sections with a sticky inner
  frame; their timelines scrub while the frame is held. Other scenes animate as they enter.
- Labels and diagrams are real text (HTML or inline SVG), never drawn into the images.
- Without JavaScript, with `?static`, or with reduced motion, every scene shows its finished
  state as a stacked article.

## Swapping in the AI art

The layers in `site/assets` are hand-drawn placeholders. When the ComfyUI layers are
approved, save them in the same folders (for example `back.webp`) and update the `src`
attributes in `index.html`. The animated pieces (goats, ship, rake, people) are separate
sprites, so they need their own transparent images. The cherry cross-section, map, globe,
processing paths, roast beans, dials and flavour wheel are drawn in code and stay that way.

## Still to do

- Mobile: on phones (760 px wide or less) the copy is a sheet along the bottom, and
  `fitStages()` in `js/main.js` sizes each stage so its diagram fits the space above it.
  Each scene's region is set in `PHONE_FRAMES` (stage units). This is checked in the
  browser at 375 × 812 and 375 × 667, not yet on real Android and iOS phones. On short
  phones, scenes 7 and 8 leave only about 180 px for the picture.
- Call to action: the café link is `#` until the open questions are answered.
- GSAP loads from jsDelivr (pinned to 3.13.0); vendor it before launch if you prefer.
