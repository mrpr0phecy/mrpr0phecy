#!/usr/bin/env python3
"""Generate the twenty self-contained visual / parametric-3D card fragments.

The cards are intentionally standalone fragments, not a new runtime dependency:
the site's legacy tool.html loader clones inline scripts, so the shared engine
is embedded in each generated card. Edit scripts/visual-engine.js for rendering
changes and the configurations below for the individual tools, then run this
script. --check verifies that the checked-in fragments match their source.
"""
from __future__ import annotations

import html
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
CARDS = ROOT / "cards"
ENGINE = (ROOT / "scripts" / "visual-engine.js").read_text(encoding="utf-8")
ADDED = "2026-12-19"


def r(key: str, label: str, minimum, maximum, value, step=1, unit: str = ""):
    return {"key": key, "label": label, "min": minimum, "max": maximum,
            "value": value, "step": step, "unit": unit, "type": "range"}


def check(key: str, label: str, value: bool = False):
    return {"key": key, "label": label, "value": value, "type": "checkbox"}


def angles(*values):
    keys = ["a", "b", "c", "d", "e"]
    labels = ["XW rotation", "YW rotation", "ZW rotation", "VW rotation", "UV rotation"]
    return [r(k, label, -180, 180, value, 1, "°") for k, label, value in zip(keys, labels, values)]


def visual(slug, title, description, scene, controls, height=360):
    return {"slug": slug, "title": title, "description": description,
            "scene": scene, "controls": controls, "height": height, "kind": "visual"}


def model(slug, title, description, kind):
    controls = [
        r("size", "Size", 60, 140, 100, 1, "%"),
        r("detail", "Mesh detail", 12, 48, 24, 4),
        r("twist", "Twist", -180, 180, 35, 1, "°"),
        r("rotation", "Rotation", 0, 360, 25, 1, "°"),
        r("tilt", "Tilt", -60, 60, 20, 1, "°"),
        check("spin", "Auto-rotate"),
        check("wire", "Wireframe"),
    ]
    return {"slug": slug, "title": title, "description": description,
            "model": kind, "controls": controls, "height": 400, "kind": "3d"}


VISUALS = [
    visual("four-dimensional-slice-lab", "4D Hypersphere Slice Lab",
           "Move a slice through a four-dimensional hypersphere and watch its lower-dimensional cross-sections open, shrink and return.",
           "slice", [r("slice", "Slice position (w)", -100, 100, 0, 1, ""),
                     r("radius", "Hypersphere radius", 50, 150, 100, 1, "%"),
                     r("tilt", "View tilt", -80, 80, 25, 1, "°"), check("spin", "Animate slice")]),
    visual("five-dimensional-cube-studio", "5D Hypercube Studio",
           "Rotate a 32-vertex, 80-edge hypercube through five dimensions, then project its hidden fifth coordinate into a tangible shadow.",
           "hyper5", angles(35, -20, 15, 45) + [r("distance", "4D/5D perspective", 2.5, 6, 4, 0.1),
                                                 r("scale", "Projection size", 50, 150, 100, 1, "%"), check("spin", "Auto-rotate")]),
    visual("six-dimensional-cube-studio", "6D Hypercube Studio",
           "Explore a 64-vertex, 192-edge six-dimensional cube with independent rotations in the planes that connect its sixth dimension.",
           "hyper6", angles(25, -35, 20, 50, -15) + [r("distance", "Higher-D perspective", 2.5, 6, 4, 0.1),
                                                      r("scale", "Projection size", 50, 150, 100, 1, "%"), check("spin", "Auto-rotate")]),
    visual("twenty-four-cell-orbit", "24-Cell Orbit Explorer",
           "Orbit the self-dual 24-cell: 24 vertices and 96 edges whose four-dimensional rotations reveal a different polytope at every angle.",
           "cell24", angles(35, -20, 15, 45) + [r("scale", "Projection size", 50, 150, 100, 1, "%"), check("spin", "Auto-rotate")]),
    visual("four-dimensional-harmonic-field", "4D Harmonic Wave Field",
           "Weave two perpendicular families of waves into a luminous field; change frequency, phase and tilt to feel another dimension in motion.",
           "wave", [r("frequency", "Wave frequency", 1, 8, 3, 0.5),
                    r("phase", "Phase", 0, 360, 0, 1, "°"), r("tilt", "Field tilt", 0, 180, 35, 1, "°"), check("spin", "Animate waves")]),
    visual("tesseract-unfolding-studio", "Tesseract Unfolding Studio",
           "Unfold the eight cubical cells of a tesseract into a visible net, then rotate the view to understand a cube's four-dimensional ancestor.",
           "unfold", [r("unfold", "Unfold cells", 0, 100, 65, 1, "%"),
                      r("angle", "Cell rotation", 0, 360, 25, 1, "°"), check("spin", "Auto-rotate")]),
    visual("rgba-extra-dimensional-atlas", "RGBA Extra-Dimensional Atlas",
           "A colour atlas where the fourth channel changes the feeling of a colour, not just its transparency; tune hue and alpha across the field.",
           "color", [r("hue", "Base hue", 0, 360, 195, 1, "°"),
                     r("alpha", "Fourth channel / alpha", 0, 100, 85, 1, "%")]),
    visual("spacetime-light-cone-lab", "Spacetime Light-Cone Lab",
           "Bend a spatial grid through a time axis and trace a light cone; adjust velocity to make the extra dimension of time visible.",
           "spacetime", [r("time", "Time coordinate", 0, 360, 0, 1, "°"),
                         r("velocity", "Velocity", 0, 100, 35, 1, "%"), check("spin", "Animate time")]),
    visual("hyperspace-kaleidoscope", "Hyperspace Kaleidoscope",
           "Twelve symmetric projections of one rotating 4D object turn hidden planes into a luminous, tangible kaleidoscope.",
           "kaleido", angles(35, -20, 15, 45) + [r("angle", "Kaleidoscope rotation", 0, 360, 0, 1, "°"),
                                                 r("scale", "Projection size", 50, 150, 100, 1, "%"), check("spin", "Auto-rotate")]),
    visual("extra-dimensional-garden", "Extra-Dimensional Garden",
           "Grow a deterministic landscape from a four-dimensional seed, then tune terrain and bloom to make an otherworldly scene of your own.",
           "garden", [r("seed", "Garden seed", 1, 99, 7, 1), r("terrain", "Terrain", 0, 100, 55, 1, "%"),
                      r("bloom", "Bloom", 0, 100, 60, 1, "%")]),
]

MODELS = [
    model("parametric-torus-knot-studio", "Parametric Torus Knot Studio",
          "Sweep a tube along a smoothly varying torus knot, with adjustable size, detail, twist and a real OBJ or STL mesh export.", "torus-knot"),
    model("mobius-ribbon-studio", "Mobius Ribbon Studio",
          "Twist a continuous ribbon through a half-turn and inspect its parametric surface; export the mesh for your favourite modelling tool.", "mobius"),
    model("helix-tower-studio", "Helix Tower Studio",
          "Build a smooth helical tower from a capped tube, then tune its twist, proportions and mesh resolution before exporting.", "helix"),
    model("geodesic-icosphere-studio", "Geodesic Icosphere Studio",
          "Subdivide an icosahedron into a geodesic sphere with hundreds of triangular faces and download a ready-to-use 3D mesh.", "icosphere"),
    model("rose-curve-sculptor", "Rose Curve Sculptor",
          "Turn a five-petal rose curve into a three-dimensional sculptural tube with a twist control and downloadable geometry.", "rose"),
    model("ribbed-torus-studio", "Ribbed Torus Studio",
          "Create a ridged torus with a dense parametric surface, adjustable twist and resolution, plus OBJ and STL exports.", "torus"),
    model("triple-braid-torus-studio", "Triple Braid Torus Studio",
          "Weave three independent tubes around a torus to make a braided ring, then export the combined mesh.", "braid"),
    model("faceted-crystal-studio", "Faceted Crystal Studio",
          "Shape a faceted crystal from an icosahedron, vary its proportions and twist, and export a compact triangular mesh.", "crystal"),
    model("spiral-staircase-studio", "Spiral Staircase Studio",
          "Generate a helical staircase from individually placed steps and a central column, with a detailed exportable mesh.", "staircase"),
    model("twisted-hyperboloid-studio", "Twisted Hyperboloid Studio",
          "Open a ruled hyperboloid into an elegant twisting lattice-like surface and download it as OBJ or STL.", "hyperboloid"),
]

ALL = VISUALS + MODELS


def esc(value) -> str:
    return html.escape(str(value), quote=True)


def control_markup(card, control):
    slug = card["slug"]
    key = control["key"]
    ident = f"{slug}-{key}"
    if control["type"] == "checkbox":
        checked = " checked" if control["value"] else ""
        return (f'<label class="vt-check" for="{ident}"><input id="{ident}" type="checkbox" '
                f'data-control="{key}" data-default="{str(bool(control["value"])).lower()}"{checked}> '
                f'{esc(control["label"])}</label>')
    unit = control.get("unit", "")
    value = control["value"]
    return (f'<div class="vt-field"><label for="{ident}">{esc(control["label"])} '
            f'<output for="{ident}" data-value="{key}">{value}{esc(unit)}</output></label>'
            f'<input id="{ident}" type="range" data-control="{key}" data-default="{value}" '
            f'data-unit="{esc(unit)}" min="{control["min"]}" max="{control["max"]}" '
            f'step="{control["step"]}" value="{value}"></div>')


def card_source(card):
    slug = card["slug"]
    title = esc(card["title"])
    description = esc(card["description"])
    controls = "\n".join(control_markup(card, c) for c in card["controls"])
    if card["kind"] == "visual":
        actions = ('<button type="button" class="vt-btn vt-btn-primary" data-vt-action="png">Download PNG</button>'
                   '<button type="button" class="vt-btn" data-vt-action="reset">Reset view</button>')
        call = f"vtVisual(root, {json.dumps({k: card[k] for k in ('slug', 'scene', 'height')}, ensure_ascii=False)});"
        label = f"{card['title']} interactive visualisation"
    else:
        actions = ('<button type="button" class="vt-btn vt-btn-primary" data-vt-export="obj">Download OBJ</button>'
                   '<button type="button" class="vt-btn" data-vt-export="stl">Download STL</button>'
                   '<button type="button" class="vt-btn" data-vt-action="reset">Reset view</button>')
        call = f"vt3D(root, {json.dumps({k: card[k] for k in ('slug', 'model', 'height')}, ensure_ascii=False)});"
        label = f"{card['title']} interactive 3D model"
    return f'''<!-- added: {ADDED} -->
<style>
.vt-root {{ --vt-accent: var(--accent, #7dd3fc); color: var(--text, #e6faff); font-family: inherit; }}
.vt-root *, .vt-root *::before, .vt-root *::after {{ box-sizing: border-box; }}
.vt-root h2 {{ margin: 0 0 8px; color: var(--vt-accent); font-size: clamp(1.25rem, 3vw, 1.65rem); line-height: 1.2; }}
.vt-desc {{ margin: 0 0 16px; color: var(--text-secondary, #a3a3a3); font-size: .94rem; line-height: 1.6; }}
.vt-stage {{ position: relative; overflow: hidden; border: 1px solid rgba(125,211,252,.28); border-radius: 14px; background: #05070d; box-shadow: 0 12px 35px rgba(0,0,0,.2); }}
.vt-canvas {{ display: block; width: 100%; height: {card['height']}px; touch-action: manipulation; }}
.vt-controls {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 10px 14px; margin: 14px 0; }}
.vt-field {{ display: grid; gap: 5px; min-width: 0; }}
.vt-field label {{ display: flex; justify-content: space-between; gap: 8px; color: var(--text-secondary, #a3a3a3); font-size: .76rem; line-height: 1.35; }}
.vt-field output {{ color: var(--vt-accent); font-variant-numeric: tabular-nums; white-space: nowrap; }}
.vt-field input[type="range"] {{ width: 100%; min-width: 0; accent-color: var(--vt-accent); cursor: pointer; }}
.vt-check {{ display: flex; align-items: center; gap: 7px; min-height: 32px; color: var(--text-secondary, #a3a3a3); font-size: .8rem; cursor: pointer; }}
.vt-check input {{ width: 17px; height: 17px; accent-color: var(--vt-accent); }}
.vt-actions {{ display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }}
.vt-btn {{ min-height: 40px; padding: 8px 13px; border: 1px solid rgba(125,211,252,.35); border-radius: 7px; color: var(--text, #e6faff); background: rgba(125,211,252,.07); font: inherit; font-size: .8rem; font-weight: 700; cursor: pointer; }}
.vt-btn:hover, .vt-btn:focus-visible {{ border-color: var(--vt-accent); background: rgba(125,211,252,.16); outline: none; }}
.vt-btn-primary {{ color: #06121b; background: var(--vt-accent); border-color: var(--vt-accent); }}
.vt-btn-primary:hover, .vt-btn-primary:focus-visible {{ color: #06121b; background: #bae6fd; }}
.vt-readout {{ min-height: 42px; margin: 12px 0 8px; padding: 10px 12px; border-left: 2px solid var(--vt-accent); border-radius: 0 6px 6px 0; color: var(--text-secondary, #a3a3a3); background: rgba(125,211,252,.055); font-size: .8rem; line-height: 1.5; }}
.vt-note {{ margin: 8px 0 0; color: var(--text-tertiary, #707070); font-size: .72rem; }}
@media (max-width: 520px) {{ .vt-canvas {{ height: {max(300, card['height'] - 60)}px; }} .vt-controls {{ grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }} .vt-field label {{ font-size: .7rem; }} .vt-btn {{ flex: 1 1 120px; }} }}
@media (prefers-reduced-motion: reduce) {{ .vt-btn {{ transition: none; }} }}
</style>
<section class="vt-root" id="{slug}-root" aria-labelledby="{slug}-title">
  <h2 id="{slug}-title">{title}</h2>
  <p id="{slug}-desc" class="small vt-desc">{description}</p>
  <div class="vt-stage"><canvas id="{slug}-canvas" class="vt-canvas" width="600" height="{card['height']}" role="img" aria-label="{esc(label)}"></canvas></div>
  <div class="vt-controls">{controls}</div>
  <div class="vt-actions">{actions}</div>
  <p class="vt-readout" data-readout aria-live="polite">Preparing the local canvas…</p>
  <p class="vt-note">Generated entirely in your browser. No account, upload, analytics or third-party library.</p>
</section>
<script>
(function () {{
  'use strict';
  var root = document.getElementById('{slug}-root');
  if (!root) return;
{ENGINE}
  {call}
}})();
</script>
'''


def main():
    check_only = "--check" in sys.argv
    drift = []
    for card in ALL:
        target = CARDS / (card["slug"] + ".html")
        expected = card_source(card)
        if check_only:
            if not target.exists() or target.read_text(encoding="utf-8") != expected:
                drift.append(card["slug"])
        else:
            target.write_text(expected, encoding="utf-8")
    if check_only:
        if drift:
            print("Visual cards stale: " + ", ".join(drift), file=sys.stderr)
            return 1
        print(f"Visual cards OK — {len(ALL)} fragments match their source")
        return 0
    print(f"Wrote {len(ALL)} visual/3D cards ({len(VISUALS)} visual, {len(MODELS)} 3D)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
