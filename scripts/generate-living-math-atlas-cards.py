#!/usr/bin/env python3
"""Generate twenty offline, interactive mathematical art studios.

MP_CARD_OUT redirects output for the card-generator drift gate. Each card
inlines the engine so its full page works offline and without external assets.
"""
from pathlib import Path
import html
import os

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get('MP_CARD_OUT', str(ROOT / 'cards')))
ENGINE = (ROOT / 'scripts/living-math-atlas-engine.js').read_text()
# slug, mode, title, subtitle, mathematical note, interaction hint
TOOLS = [
('voronoi-crystal-atelier','voronoi','Voronoi Crystal Atelier','Turn nearest-seed distances into luminous crystalline cells.','Each pixel compares distances to nineteen seeded moving points. Bright boundaries appear where the two nearest distances approach each other.','Tap the image to shift the sampling window.'),
('newton-root-basin','newton','Newton Root-Basin Studio','Reveal the fractal boundaries between solutions of z³ − 1.','Each sampled complex number takes up to fifteen Newton iterations toward a root of z³ − 1; the palette mixes its final angle and iteration count. This is a finite-resolution rendering, not a proof of convergence.','Tap the image to explore another region.'),
('interference-ripple-atelier','ripples','Interference Ripple Atelier','Watch overlapping rings write light and dark across a surface.','Two radial sine waves are added and mapped to colour. Their contrast is an artistic analogue of wave interference, not a calibrated water or optical model.','Tap the image to shift the sampling window.'),
('polar-rose-spectrum','rose','Polar Rose Spectrum','Sculpt glowing petals with a polar cosine equation.','Petal distance depends on cos(kθ + phase); variation changes the integer angular frequency.','Tap the image to shift the sampling window.'),
('spiral-arm-density','spirals','Spiral Arm Density','Weave logarithmic spiral ridges into a glowing field.','Bands follow a combination of polar angle and log(radius). The colour density is an artistic construction, not a galaxy simulation.','Tap the image to shift the sampling window.'),
('hyperbolic-lace-field','lace','Hyperbolic Lace Field','Make fine interference lace from products of coordinates.','Sine and cosine terms combine xy, x + y and x² − y². This is a plotted mathematical texture.','Tap the image to shift the sampling window.'),
('gaussian-nebula-weaver','nebula','Gaussian Nebula Weaver','Layer soft light clouds with seeded luminous centres.','Seven Gaussian-like blobs and wave bands are summed to make an artistic light field; there is no astronomical data.','Tap the image to shift the sampling window.'),
('moire-dot-matrix','moire','Moiré Dot Matrix','Reveal beats between two slightly rotated dot lattices.','Two cosine grid patterns overlap; variation changes their relative angle. This is rendered pixel art, not a screen calibration target.','Tap the image to shift the sampling window.'),
('optical-caustic-sculptor','caustic','Caustic-Like Light Sculptor','Bend bright bands into moving pools of light.','A sine-distorted coordinate is raised to a high contrast power. The appearance resembles caustics but does not trace physical light rays.','Tap the image to shift the sampling window.'),
('contour-topography-atlas','contours','Contour Topography Atlas','Turn synthetic height waves into luminous elevation bands.','Several sine fields form an invented height map; repeated colour thresholds trace contour-like lines. No real-world terrain is represented.','Tap the image to shift the sampling window.'),
('kaleido-sector-loom','sectors','Radial Sector Loom','Fold an angular repeat into a revolving radial pattern.','Angular coordinates repeat into sectors while radius modulates their intensity. Variation changes the number of sectors.','Tap the image to shift the sampling window.'),
('harmonic-knot-shadow','harmonics','Harmonic Knot Shadow','Discover bright folds where multiple periodic fields meet.','Products of sine and cosine waves form a 2D field. This is not a projection of a mathematical knot.','Tap the image to shift the sampling window.'),
('prime-spiral-constellation','primes','Prime Spiral Constellation','Plot prime numbers as stars along a square integer walk.','Trial multiples are marked by a sieve; surviving integers are drawn along an Ulam-style square spiral. Variation changes the highest integer plotted.','Generate a new palette and save the image.'),
('modular-circle-chords','chords','Modular Circle Chords','Connect points around a circle with times-table multiplication.','Point i on a circle connects to (i × multiplier) mod N. Variation controls N and the multiplier, producing envelope curves.','Try different variations to change the multiplication structure.'),
('dragon-curve-ink','dragon','Dragon Curve Ink Studio','Fold a paper-turn sequence into a branching-looking path.','The path follows a recursively mirrored sequence of quarter-turns. Variation changes recursion depth, not a physical paper fold.','Try different variations to reveal further turns.'),
('hilbert-curve-colorwalk','hilbert','Hilbert Curve Colorwalk','Walk a recursive space-filling route across a square.','An index-to-coordinate mapping traces Hilbert-curve order 3–7. The finite curve visits each cell once; it fills space only in the mathematical limit.','Variation changes the recursion order.'),
('hopalong-attractor-cloud','hopalong','Hopalong Attractor Cloud','Scatter thousands of points from a nonlinear iterative map.','A seeded Hopalong-style map repeatedly updates x and y with a signed square-root term. Plotted points are a finite sample and not evidence of a physical system.','Change variation to alter the map parameter.'),
('clifford-attractor-ink','clifford','Clifford Attractor Ink','Paint a densely layered cloud from two coupled sine maps.','A Clifford-style recurrence alternates sine and cosine updates for x and y. The resulting cloud depends sensitively on chosen parameters.','Change variation and seed to explore new orbits.'),
('rule-30-tapestry','rule30','Rule 30 Tapestry','Grow a cellular pattern one row at a time from simple neighbour rules.','Each cell in the next row is decided by elementary cellular automaton rule 30 applied to its three neighbours. A nonzero variation adds a second live cell farther from the centre.','Variation can introduce a second starting cell.'),
('l-system-canopy-builder','canopy','L-System Canopy Builder','Branch a recursive tree into an illuminated canopy.','Each drawn segment creates two shorter segments at opposite angles. This is a geometric branching pattern, not a model of plant growth.','Variation changes branch angle and recursion depth.'),
]

CSS = '''<style>
#__SLUG__-root{color:var(--text,#e6faff);max-width:900px;margin:auto;line-height:1.55}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root .lm-head{display:flex;align-items:center;gap:10px;margin:0 0 10px}
#__SLUG__-root .lm-symbol{display:grid;place-items:center;width:40px;height:40px;flex:none;border:1px solid #49cbff;border-radius:12px;color:#81e7ff;background:#0b1e34;font-weight:800}
#__SLUG__-root h2{margin:0;color:var(--accent,#8ceaff);font-size:1.4rem}
#__SLUG__-root .lm-lede{margin:0 0 16px;max-width:70ch;color:var(--text,#e6faff)}
#__SLUG__-root .lm-stage{position:relative;padding:6px;border:1px solid #2c617e;border-radius:18px;background:#060d1d;box-shadow:0 0 30px rgba(45,176,255,.18)}
#__SLUG__-root canvas{display:block;width:100%;height:auto;aspect-ratio:8/5;border-radius:13px;background:#060d1d;touch-action:manipulation}
#__SLUG__-root .lm-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:18px 0 12px}
#__SLUG__-root label{display:flex;flex-direction:column;gap:6px;font-size:.85rem;color:var(--accent,#8ceaff);font-weight:700}
#__SLUG__-root input{min-height:44px;width:100%;padding:7px 10px;border:1px solid #5e92aa;border-radius:8px;background:#091928;color:#fff;font:inherit}
#__SLUG__-root input[type=range]{padding:0;accent-color:#69dbff}
#__SLUG__-root .lm-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#__SLUG__-root button{min-height:44px;padding:9px 15px;border:1px solid #65dbff;border-radius:9px;background:#12334a;color:#e6faff;font:inherit;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:#1a4762}
#__SLUG__-root :focus-visible{outline:3px solid #ffd66e;outline-offset:2px}
#__SLUG__-root .lm-status{min-height:1.5em;color:#a9d2df;font-size:.83rem}
#__SLUG__-root details{border-top:1px solid #31556a;padding:10px 0;color:#c4dce8;font-size:.87rem}
#__SLUG__-root details summary{cursor:pointer;color:#8ceaff;font-weight:700}
@media(max-width:540px){#__SLUG__-root .lm-controls{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#__SLUG__-root .lm-controls label{font-size:.76rem}#__SLUG__-root .lm-actions button{flex:1 1 45%}}
@media(prefers-reduced-motion:reduce){#__SLUG__-root *{transition:none!important}}
</style>'''


def render(tool):
    slug, mode, title, subtitle, math_note, hint = tool
    e = html.escape
    return (f'<!-- added: 2026-12-23 -->\n<section id="{slug}-root" aria-labelledby="{slug}-title">'
            f'<div class="lm-head"><span class="lm-symbol" aria-hidden="true">✦</span><h2 id="{slug}-title">{e(title)}</h2></div>'
            f'<p class="lm-lede">{e(subtitle)} An offline mathematical art studio: explore a variation, shuffle the seed and save your canvas as a PNG.</p>'
            f'<div class="lm-stage"><canvas role="img" aria-label="Generated artwork: {e(title, quote=True)}">Your browser does not support canvas.</canvas></div>'
            f'<div class="lm-controls"><label>Variation <input data-detail type="range" min="0" max="100" step="1" value="42"></label>'
            f'<label>Scene seed (1–9999) <input data-seed type="number" min="1" max="9999" step="1" value="37" inputmode="numeric"></label></div>'
            f'<div class="lm-actions"><button type="button" data-new>Shuffle seed</button><button type="button" data-play>Play</button>'
            f'<button type="button" data-save>Save PNG</button></div><p class="lm-status" data-status role="status" aria-live="polite"></p>'
            f'<details><summary>How this pattern works · limits</summary><p>{e(math_note)} {e(hint)} '
            f'The canvas is generated on your device and does not measure a real physical system. Animation starts only when you press Play; save a still image with Save PNG.</p></details>'
            f'</section>{CSS.replace("__SLUG__", slug)}<script>{ENGINE.replace("__SLUG__", slug).replace("__MODE__", mode)}</script>\n')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    assert len(TOOLS) == len({t[0] for t in TOOLS}) == 20
    for tool in TOOLS:
        (OUT / (tool[0] + '.html')).write_text(render(tool))
    print('Generated 20 living mathematical art studios')


if __name__ == '__main__':
    main()
