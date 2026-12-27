#!/usr/bin/env python3
"""Generate twenty offline, interactive 3D mathematics cards.

Run: python3 scripts/generate-maths-3d-cards.py
Writes: cards/<slug>.html. MP_CARD_OUT redirects output for drift checks.

The renderer and scene definitions are source files beside this generator and
are embedded in every fragment, because tool.html clones inline card scripts.
"""
from __future__ import annotations

import html
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get("MP_CARD_OUT") or ROOT / "cards")
ENGINE = (ROOT / "scripts" / "maths-3d-engine.js").read_text(encoding="utf-8")
SCENES = (ROOT / "scripts" / "maths-3d-scenes.js").read_text(encoding="utf-8")
ADDED = "2026-12-23"


def r(key, label, minimum, maximum, value, step=1, unit=""):
    return {"type": "range", "key": key, "label": label, "min": minimum,
            "max": maximum, "value": value, "step": step, "unit": unit}


def s(key, label, options, value):
    return {"type": "select", "key": key, "label": label,
            "options": options, "value": value}


def card(slug, title, description, scene, controls, height=420, **camera):
    return {"slug": slug, "title": title, "description": description,
            "scene": scene, "controls": controls, "height": height,
            "camera": camera}


CARDS = [
    card("maths-3d-gaussian-surface", "📊 Gaussian Surface 3D",
         "Explore a bivariate Gaussian as a luminous probability landscape. Change the means, spreads and correlation to see the density peak and contours respond.",
         "maths-3d-gaussian-surface", [
             r("mx", "Mean x", -2, 2, 0, 0.1), r("my", "Mean y", -2, 2, 0, 0.1),
             r("sx", "Spread x (σ)", 0.3, 2, 1, 0.1), r("sy", "Spread y (σ)", 0.3, 2, 1, 0.1),
             r("rho", "Correlation ρ", -0.85, 0.85, 0.35, 0.05),
         ], yaw=0.8, pitch=0.48, dist=7.2),
    card("maths-3d-lorenz-attractor", "🌀 Lorenz Attractor 3D",
         "Trace the Lorenz system as a glowing three-dimensional trajectory. Adjust σ, ρ and β to move between ordered and chaotic behaviour.",
         "maths-3d-lorenz-attractor", [
             r("sigma", "σ (sigma)", 5, 15, 10, 0.1), r("rho", "ρ (rho)", 10, 40, 28, 0.5),
             r("beta", "β (beta)", 1, 5, 2.6667, 0.0333),
         ], yaw=0.4, pitch=0.35, dist=7.5),
    card("maths-3d-mandelbulb", "🌋 Mandelbulb Fractal 3D",
         "Sample the Mandelbulb fractal as a sparkling 3D point cloud. Increase the power and iterations to reveal finer mathematical structure.",
         "maths-3d-mandelbulb", [
             r("power", "Power", 2, 8, 8, 1), r("detail", "Iterations", 2, 5, 4, 1),
         ], yaw=0.65, pitch=0.42, dist=7.2),
    card("maths-3d-spherical-harmonics", "🌐 Spherical Harmonics 3D",
         "See signed spherical-harmonic lobes wrap around a sphere. Change l and m to explore the associated Legendre patterns in three dimensions.",
         "maths-3d-spherical-harmonics", [
             r("l", "Degree l", 1, 4, 2, 1), r("m", "Order m", -4, 4, 1, 1),
         ], yaw=0.55, pitch=0.38, dist=6.5),
    card("maths-3d-quadratic-forms", "🧊 Quadratic Forms 3D",
         "Visualise ellipsoids, hyperboloids and paraboloids as quadratic forms. Switch the form to see how eigenvalue signs change the surface.",
         "maths-3d-quadratic-forms", [
             s("form", "Surface", [["ellipsoid", "Ellipsoid"], ["hyperboloid", "Hyperboloid"], ["paraboloid", "Paraboloid"], ["saddle", "Saddle"]], "ellipsoid"),
             r("scale", "Scale", 0.6, 1.4, 1, 0.05),
         ], yaw=0.72, pitch=0.42, dist=7),
    card("maths-3d-convex-optimization", "⛷️ Convex Optimisation 3D",
         "Descend a convex quadratic loss landscape in 3D. Tune its curvature and linear terms to see the minimiser and contour lines move.",
         "maths-3d-convex-optimization", [
             r("a", "Curvature a", 0.5, 3, 1.4, 0.1), r("b", "Coupling b", -1, 1, 0.25, 0.05),
             r("c", "Curvature c", 0.5, 3, 1.1, 0.1), r("dx", "Linear x", -1, 1, 0.6, 0.1),
             r("dy", "Linear y", -1, 1, -0.4, 0.1),
         ], yaw=0.75, pitch=0.55, dist=7.4),
    card("maths-3d-pascal-pyramid", "🔺 Pascal Pyramid 3D",
         "Build a tetrahedral Pascal pyramid from multinomial coefficients. Change the order to see how the lattice and coefficient sizes grow.",
         "maths-3d-pascal-pyramid", [r("layers", "Order n", 3, 7, 5, 1)],
         yaw=0.65, pitch=0.4, dist=7.2),
    card("maths-3d-modular-arithmetic", "🔄 Modular Arithmetic 3D",
         "Follow repeated multiplication modulo m on a cylindrical residue map. Choose a modulus and base to reveal cycles and multiplicative order.",
         "maths-3d-modular-arithmetic", [
             r("modulus", "Modulus m", 2, 12, 7, 1), r("base", "Base", 0, 11, 3, 1),
         ], yaw=0.6, pitch=0.35, dist=6.8),
    card("maths-3d-spherical-geometry", "🌍 Spherical Geometry 3D",
         "Draw a spherical triangle with great-circle arcs on a translucent sphere. Adjust its spread and tilt to compare side lengths and angle sum.",
         "maths-3d-spherical-geometry", [
             r("spread", "Spread", 20, 80, 55, 1, "°"), r("tilt", "Tilt", -80, 80, 45, 1, "°"),
         ], yaw=0.65, pitch=0.35, dist=6.4),
    card("maths-3d-fourier-waves", "〰️ Fourier Waves 3D",
         "Weave individual harmonics into a resultant wave in 3D. Change the harmonic count, phase and amplitude to hear the structure visually.",
         "maths-3d-fourier-waves", [
             r("harmonics", "Harmonics", 1, 8, 5, 1), r("phase", "Phase", 0, 360, 35, 1, "°"),
             r("amp", "Amplitude", 0.2, 1, 0.8, 0.05),
         ], yaw=0.7, pitch=0.45, dist=7.2),
    card("maths-3d-petersen-graph", "🕸️ Petersen Graph 3D",
         "Explore the Petersen graph as a glowing 3D embedding: an outer pentagon, inner pentagram and five connecting spokes.",
         "maths-3d-petersen-graph", [
             r("twist", "Inner-ring twist", -180, 180, 0, 1, "°"), r("lift", "Ring lift", -1, 1, 0.3, 0.05),
         ], yaw=0.55, pitch=0.42, dist=6.8),
    card("maths-3d-euler-characteristic", "🧮 Euler Characteristic 3D",
         "Compare vertices, edges and faces on polyhedra and a torus. The readout calculates V − E + F so the topology is visible as well as numerical.",
         "maths-3d-euler-characteristic", [
             s("shape", "Surface", [["tetrahedron", "Tetrahedron"], ["cube", "Cube"], ["octahedron", "Octahedron"], ["torus", "Torus"]], "cube"),
             r("scale", "Scale", 0.6, 1.4, 1, 0.05),
         ], yaw=0.72, pitch=0.42, dist=6.8),
    card("maths-3d-random-walk", "🧵 Random Walk 3D",
         "Follow a deterministic random walk through three dimensions. Change the seed, step count and jump size to compare displacement with path length.",
         "maths-3d-random-walk", [
             r("steps", "Steps", 20, 160, 80, 1), r("seed", "Seed", 1, 99, 7, 1),
             r("jump", "Jump size", 0.2, 1, 0.55, 0.05),
         ], yaw=0.7, pitch=0.42, dist=7.2),
    card("maths-3d-log-spiral", "🐚 Logarithmic Spiral 3D",
         "Grow a logarithmic spiral through 3D while its projection stays on the base plane. Tune growth and turns to see equal-angle scaling.",
         "maths-3d-log-spiral", [
             r("growth", "Growth", 0.05, 0.35, 0.18, 0.01), r("turns", "Turns", 1, 5, 3, 0.5),
         ], yaw=0.65, pitch=0.48, dist=7),
    card("maths-3d-probability-simplex", "🎲 Probability Simplex 3D",
         "Place a probability distribution on a 3D simplex. The third probability fills the remainder and the surface height shows Shannon entropy.",
         "maths-3d-probability-simplex", [
             r("p", "Probability P (%)", 0, 100, 50, 1), r("q", "Probability Q (%)", 0, 100, 25, 1),
         ], yaw=0.55, pitch=0.52, dist=6.8),
    card("maths-3d-wave-equation", "🌊 Wave Equation 3D",
         "Vibrate a rectangular membrane in 3D. Select a mode pair and amplitude to see the standing-wave surface and relative frequency.",
         "maths-3d-wave-equation", [
             r("mx", "Mode x", 1, 5, 2, 1), r("my", "Mode y", 1, 5, 3, 1),
             r("amp", "Amplitude", 0.2, 1, 0.75, 0.05), r("time", "Time phase", 0, 360, 35, 1, "°"),
         ], yaw=0.72, pitch=0.5, dist=7.2),
    card("maths-3d-normal-modes", "🎵 Normal Modes 3D",
         "See three coupled oscillators move in a normal-mode shape. Ghost curves show the cycle while the readout gives the mode vector and frequency.",
         "maths-3d-normal-modes", [
             s("mode", "Mode", [["1", "Mode 1"], ["2", "Mode 2"], ["3", "Mode 3"]], "1"),
             r("amp", "Amplitude", 0.2, 1, 0.75, 0.05), r("phase", "Phase", 0, 360, 35, 1, "°"),
         ], yaw=0.65, pitch=0.42, dist=6.8),
    card("maths-3d-prime-lattice", "🔢 Prime Lattice 3D",
         "Explore primes on an Ulam-spiral lattice lifted into layers. Change the limit and layer count to compare prime density and distribution.",
         "maths-3d-prime-lattice", [
             r("limit", "Limit", 50, 300, 150, 1), r("layers", "Layers", 1, 5, 3, 1),
         ], yaw=0.65, pitch=0.5, dist=7.2),
    card("maths-3d-latin-cube", "🧉 Latin Cube 3D",
         "Build an order-n Latin cube from modular symbols. Inspect one layer at a time and change the shift to see every row, column and file.",
         "maths-3d-latin-cube", [
             r("order", "Order n", 3, 5, 4, 1), r("layer", "Layer", 0, 4, 1, 1),
             r("shift", "Symbol shift", 0, 4, 0, 1),
         ], yaw=0.7, pitch=0.45, dist=7),
    card("maths-3d-taylor-surface", "📈 Taylor Surface 3D",
         "Compare eˣ cos(y) with its bivariate Taylor polynomial in 3D. Increase the degree and move the probe to watch the approximation error shrink.",
         "maths-3d-taylor-surface", [
             r("degree", "Total degree", 1, 6, 4, 1), r("x", "Probe x", -1.5, 1.5, 0.6, 0.05),
             r("y", "Probe y", -1.5, 1.5, 0.4, 0.05),
         ], yaw=0.65, pitch=0.48, dist=7.4),
]


def esc(value):
    return html.escape(str(value), quote=True)


def control_markup(card_data, control):
    slug = card_data["slug"]
    key = control["key"]
    ident = f"{slug}-{key}"
    default = esc(control["value"])
    if control["type"] == "select":
        options = "".join(f'<option value="{esc(value)}"{" selected" if value == control["value"] else ""}>{esc(label)}</option>'
                          for value, label in control["options"])
        return (f'<div class="m3d-field"><label for="{ident}">{esc(control["label"])}</label>'
                f'<select id="{ident}" data-m3d-control="{key}" data-default="{default}">{options}</select></div>')
    unit = esc(control.get("unit", ""))
    return (f'<div class="m3d-field"><label for="{ident}">{esc(control["label"])} '
            f'<output for="{ident}">{default}{unit}</output></label>'
            f'<input id="{ident}" type="range" data-m3d-control="{key}" data-default="{default}" '
            f'data-unit="{unit}" min="{control["min"]}" max="{control["max"]}" '
            f'step="{control["step"]}" value="{default}"></div>')


def source(card_data):
    slug = card_data["slug"]
    title = esc(card_data["title"])
    description = esc(card_data["description"])
    controls = "\n".join(control_markup(card_data, c) for c in card_data["controls"])
    cfg = {"slug": slug, "scene": card_data["scene"], "height": card_data["height"]}
    cfg.update(card_data["camera"])
    config_json = json.dumps(cfg, ensure_ascii=False, separators=(",", ":"))
    css = f'''
#{slug}-root {{ --m3d-a:#67e8f9; --m3d-b:#fbbf24; color:var(--text,#e6faff); font-family:inherit; }}
#{slug}-root * {{ box-sizing:border-box; }}
#{slug}-root h2 {{ margin:0 0 8px; color:var(--m3d-a); font-size:clamp(1.25rem,3vw,1.65rem); line-height:1.2; }}
#{slug}-root .m3d-desc {{ margin:0 0 14px; color:var(--text-secondary,#a3a3a3); font-size:.92rem; line-height:1.6; }}
#{slug}-root .m3d-stage {{ position:relative; overflow:hidden; border:1px solid rgba(103,232,249,.3); border-radius:15px; background:#050914; box-shadow:0 14px 40px rgba(0,0,0,.28); }}
#{slug}-root canvas {{ display:block; width:100%; height:{card_data['height']}px; touch-action:none; cursor:grab; outline:none; }}
#{slug}-root canvas:active {{ cursor:grabbing; }}
#{slug}-root canvas:focus-visible {{ box-shadow:inset 0 0 0 3px var(--m3d-b); }}
#{slug}-root .m3d-hud {{ position:absolute; left:10px; top:10px; max-width:70%; padding:6px 9px; border-radius:8px; background:rgba(2,6,16,.66); color:#d7f3ff; font:11px/1.45 ui-monospace,Menlo,monospace; pointer-events:none; }}
#{slug}-root .m3d-hint {{ position:absolute; left:10px; bottom:8px; color:#91a4bd; font-size:10px; pointer-events:none; }}
#{slug}-root .m3d-tools {{ position:absolute; right:8px; top:8px; display:flex; gap:6px; }}
#{slug}-root .m3d-tools button {{ min-width:34px; min-height:32px; padding:5px 8px; border:1px solid rgba(103,232,249,.4); border-radius:8px; background:rgba(2,8,20,.78); color:#dff6ff; cursor:pointer; font:inherit; font-size:12px; }}
#{slug}-root .m3d-tools button:hover, #{slug}-root .m3d-tools button:focus-visible {{ border-color:var(--m3d-b); outline:none; }}
#{slug}-root .m3d-controls {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(145px,1fr)); gap:10px 14px; margin:14px 0; }}
#{slug}-root .m3d-field {{ min-width:0; }}
#{slug}-root .m3d-field label {{ display:flex; justify-content:space-between; gap:7px; margin-bottom:5px; color:var(--text-secondary,#a3a3a3); font-size:.76rem; line-height:1.35; }}
#{slug}-root .m3d-field output {{ color:var(--m3d-a); white-space:nowrap; font-variant-numeric:tabular-nums; }}
#{slug}-root .m3d-field input[type=range] {{ width:100%; accent-color:var(--m3d-a); cursor:pointer; }}
#{slug}-root .m3d-field select {{ width:100%; padding:8px; border:1px solid rgba(103,232,249,.3); border-radius:8px; background:#071019; color:#dff6ff; font:inherit; font-size:.82rem; }}
#{slug}-root .m3d-field input:focus, #{slug}-root .m3d-field select:focus {{ outline:2px solid var(--m3d-b); outline-offset:2px; }}
#{slug}-root .m3d-actions {{ display:flex; flex-wrap:wrap; gap:8px; margin:10px 0; }}
#{slug}-root .m3d-actions button {{ min-height:38px; padding:8px 13px; border:1px solid rgba(103,232,249,.4); border-radius:8px; background:rgba(103,232,249,.1); color:#e6faff; font:inherit; font-size:.8rem; font-weight:700; cursor:pointer; }}
#{slug}-root .m3d-actions button:hover, #{slug}-root .m3d-actions button:focus-visible {{ background:rgba(103,232,249,.22); outline:none; }}
#{slug}-root .m3d-readout {{ min-height:42px; margin:10px 0; padding:10px 12px; border-left:2px solid var(--m3d-a); border-radius:0 7px 7px 0; background:rgba(103,232,249,.06); color:var(--text-secondary,#b5c3d3); font-size:.8rem; line-height:1.55; }}
#{slug}-root .m3d-note {{ margin:8px 0 0; color:var(--text-tertiary,#707070); font-size:.72rem; line-height:1.5; }}
@media (max-width:520px) {{
  #{slug}-root canvas {{ height:{max(300, card_data['height'] - 70)}px; }}
  #{slug}-root .m3d-controls {{ grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; }}
  #{slug}-root .m3d-hud {{ max-width:62%; font-size:10px; }}
  #{slug}-root .m3d-hint {{ display:none; }}
}}
@media (prefers-reduced-motion:reduce) {{ #{slug}-root * {{ scroll-behavior:auto; }} }}
'''
    return f'''<!-- added: {ADDED} -->
<style>{css}</style>
<section id="{slug}-root" class="m3d-root" aria-labelledby="{slug}-title">
  <h2 id="{slug}-title">{title}</h2>
  <p id="{slug}-desc" class="desc m3d-desc">{description}</p>
  <div class="m3d-stage">
    <canvas id="{slug}-canvas" width="600" height="{card_data['height']}" tabindex="0" role="img" aria-label="{esc(card_data['title'])} interactive 3D visualisation. Drag or use arrow keys to orbit; plus and minus zoom." aria-describedby="{slug}-desc"></canvas>
    <div id="{slug}-hud" class="m3d-hud" data-m3d-hud aria-live="polite">Preparing the local 3D view…</div>
    <div class="m3d-tools">
      <button type="button" id="{slug}-spin" data-m3d-action="spin" aria-label="Toggle automatic rotation" aria-pressed="true" title="Auto-rotate">❚❚</button>
      <button type="button" id="{slug}-reset" data-m3d-action="reset" aria-label="Reset view and values" title="Reset">⌂</button>
      <button type="button" id="{slug}-png" data-m3d-action="png" aria-label="Save the 3D view as a PNG" title="Save PNG">⤓</button>
    </div>
    <div class="m3d-hint">drag to orbit · scroll / pinch to zoom · arrows + space when focused</div>
  </div>
  <div class="m3d-controls">{controls}</div>
  <div class="m3d-actions"><button type="button" data-m3d-action="reset">Reset view &amp; values</button><button type="button" data-m3d-action="png">Save PNG</button></div>
  <p id="{slug}-readout" class="m3d-readout" data-m3d-readout role="status" aria-live="polite">Preparing the mathematical readout…</p>
  <p class="m3d-note">Offline visualisation generated in your browser. No account, upload, analytics or third-party library. Drag, zoom, or use the keyboard; the text readout describes the current view.</p>
</section>
<script>
(function () {{
  'use strict';
  var root = document.getElementById('{slug}-root');
  if (!root || root.getAttribute('data-ready') === 'true') return;
  root.setAttribute('data-ready', 'true');
{ENGINE}
{SCENES}
  M3D.mount(root, {config_json});
}})();
</script>
'''


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for card_data in CARDS:
        (OUT / (card_data["slug"] + ".html")).write_text(source(card_data), encoding="utf-8")
    print(f"Generated {len(CARDS)} maths 3D cards in {OUT}")


if __name__ == "__main__":
    main()
