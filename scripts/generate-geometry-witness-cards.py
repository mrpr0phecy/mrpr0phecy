#!/usr/bin/env python3
"""Twenty offline computational-geometry tools with live SVG witness diagrams."""
from pathlib import Path
import html
import json
import os
ROOT=Path(__file__).resolve().parent.parent
OUT=Path(os.environ.get('MP_CARD_OUT',str(ROOT/'cards')))
ENGINE=(ROOT/'scripts/geometry-witness-engine.js').read_text()
# slug, mode, title, purpose, main label, second label or None, sample A, sample B, limit
TOOLS=[
('convex-hull-vertex-witness','hull','Convex Hull Vertex Witness','Wrap a point set with the smallest convex boundary and see which points survive.','Points: x y, one per line',None,'0 0\n4 0\n4 4\n0 4\n2 2','','Monotone chain excludes interior collinear points; two-point sets give a segment, not an area.'),
('closest-pair-coordinate-audit','closest','Closest Pair Coordinate Audit','Compare pairwise Euclidean distances and highlight the minimum.','Points: x y, one per line',None,'0 0\n3 4\n0 1','','At most 40 points; quadratic brute force, not a scalable spatial index.'),
('point-set-diameter-witness','diameter','Point-Set Diameter Witness','Find the farthest two points and relate them to the convex hull.','Points: x y, one per line',None,'0 0\n3 0\n3 4\n0 4\n1 2','','Compares all hull pairs; a farthest pair can have multiple witnesses.'),
('minimum-enclosing-circle-certificate','enclosure','Minimum Enclosing Circle Certificate','Find the smallest disk containing a point set and show its boundary support.','Points: x y, one per line',None,'0 0\n2 0\n2 2\n0 2','','At most 20 points; enumerates candidate support circles rather than using a fast randomised solver.'),
('point-in-polygon-boundary-test','pointPoly','Point-in-Polygon Boundary Test','Classify a query as inside, outside or exactly on a simple polygon.','Polygon vertices: x y, one per line','Query x y','0 0\n4 0\n4 4\n0 4','2 2','No holes or self-intersecting rings; near-boundary floating-point comparisons have finite precision.'),
('polygon-area-centroid-witness','moments','Polygon Area & Centroid Witness','Calculate signed area, centroid and perimeter for a simple uniform polygon.','Polygon vertices: x y, one per line',None,'0 0\n4 0\n4 4\n0 4','','No holes, curved edges or nonuniform mass; invalid self-crossing rings are rejected.'),
('polygon-crossing-edge-audit','selfCross','Polygon Crossing Edge Audit','Find nonadjacent edges of a closed ring that cross or overlap.','Closed ring vertices: x y, one per line',None,'0 0\n4 4\n0 4\n4 0','','Adjacent shared endpoints are permitted; finite precision affects nearly coincident edges.'),
('segment-intersection-witness','seg','Segment Intersection Witness','Classify two finite segments as disjoint, crossing or overlapping.','Four endpoints: first segment then second; x y per line',None,'0 0\n4 4\n0 4\n4 0','','Segments are finite; overlapping collinear segments have an interval, not one intersection point.'),
('point-to-segment-foot','project','Point-to-Segment Projection','Project a query onto a finite segment, clamping to its endpoints.','Segment endpoints: x y per line','Query x y','0 0\n4 0','2 3','Euclidean planar coordinates; degenerate zero-length segments return their sole endpoint.'),
('liang-barsky-segment-clip','clipSegment','Segment–Rectangle Clipping','Clip a segment to an axis-aligned rectangle using parameter intervals.','Segment endpoints: x y per line','xmin ymin xmax ymax','-2 2\n6 2','0 0 4 4','Axis-aligned rectangle, finite line segment; boundary is inclusive.'),
('sutherland-hodgman-polygon-clip','clipPoly','Polygon–Rectangle Clipping','Clip a simple polygon against four rectangle half-planes.','Polygon vertices: x y per line','xmin ymin xmax ymax','-1 -1\n3 -1\n3 3\n-1 3','0 0 2 2','Simple polygons with no holes; degenerate tangencies may repeat output vertices.'),
('ear-clipping-triangle-witness','triangulate','Ear-Clipping Triangle Witness','Divide a simple polygon into triangles and inspect each added diagonal.','Polygon vertices: x y, one per line',None,'0 0\n4 0\n4 4\n0 4','','At most 30 vertices; simple polygons only, no holes or near-collinear fragile inputs.'),
('de-casteljau-bezier-layers','bezier','de Casteljau Bézier Layers','Evaluate a Bézier point through successive interpolation levels.','Control points: x y per line','Parameter t (0–1)','0 0\n2 4\n4 0','0.5','At most 12 control points; the drawn curve is a 41-point visual approximation.'),
('polyline-arc-length-position','arcLength','Polyline Arc-Length Position','Find the coordinate at a chosen fraction of total piecewise-linear length.','Ordered polyline vertices: x y per line','Fraction (0–1)','0 0\n3 0\n3 4','0.5','Polyline distance is not a time estimate or a smoothly interpolated path.'),
('rdp-polyline-simplification','simplify','Polyline Simplification Witness','Remove vertices within a tolerance while retaining the polyline endpoints.','Ordered polyline vertices: x y per line','Distance tolerance','0 0\n1 0.05\n2 0\n3 0','0.1','Ramer–Douglas–Peucker does not guarantee preservation of polygon topology.'),
('two-circle-intersection-audit','circles','Two-Circle Intersection Audit','Solve for zero, one or two crossings of two planar circles.','Two rows: centerX centerY radius',None,'0 0 5\n8 0 5','','Concentric equal circles have infinitely many points; near-tangencies are numerically sensitive.'),
('triangle-circumcircle-certificate','triangleCircle','Triangle Circumcircle Certificate','Find a circle passing through all three triangle vertices.','Triangle vertices: x y per line',None,'0 0\n4 0\n0 3','','Collinear or nearly collinear vertices cannot define a stable unique circumcircle.'),
('triangle-barycentric-coordinates','bary','Triangle Barycentric Coordinates','Express a query as a weighted combination of three vertices.','Triangle vertices: x y per line','Query x y','0 0\n4 0\n0 4','1 1','Weights depend on vertex order; negative weights indicate a point outside the triangle.'),
('lattice-segment-gcd-count','lattice','Lattice Segment GCD Count','Count integer-grid points on a segment using the gcd of coordinate steps.','Two integer endpoints: x y per line',None,'0 0\n6 4','','Only integer-coordinate endpoints; large counts are not all drawn on the diagram.'),
('nearest-site-query-witness','nearest','Nearest-Site Query Witness','Connect a query to the nearest site or show equal-distance ties.','Site points: x y per line','Query x y','0 0\n4 0\n0 4','1 1','One Euclidean nearest-neighbour query, not an entire Voronoi tessellation.'),
]
CSS='''<style>
#__SLUG__-root{max-width:880px;line-height:1.55;color:#e6faff}
#__SLUG__-root *{box-sizing:border-box}
#__SLUG__-root h2{margin:0 0 8px;color:#ffd45d}
#__SLUG__-root .gw-intro{max-width:74ch;color:#c5dce8;margin:0 0 16px}
#__SLUG__-root .gw-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(170px,1fr);gap:14px}
#__SLUG__-root .gw-grid.single{grid-template-columns:1fr}
#__SLUG__-root label{display:block;color:#95ecff;font-size:.88rem;font-weight:700;margin-bottom:6px}
#__SLUG__-root textarea,#__SLUG__-root input{width:100%;min-height:44px;border:1px solid #6193aa;border-radius:9px;background:#0b1b28;color:#f3fcff;padding:11px;font:inherit;font-size:16px}
#__SLUG__-root textarea{min-height:145px;resize:vertical}
#__SLUG__-root .gw-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
#__SLUG__-root button{min-height:44px;padding:9px 15px;border:1px solid #76e5ff;border-radius:9px;background:#17374b;color:#effaff;font:inherit;font-weight:700;cursor:pointer}
#__SLUG__-root button:hover{background:#22516b}
#__SLUG__-root :focus-visible{outline:3px solid #ffd66e;outline-offset:2px}
#__SLUG__-root svg{display:block;width:100%;height:300px;background:#071422;border:1px solid #386886;border-radius:11px;margin:0 0 12px}
#__SLUG__-root pre{min-height:78px;max-height:440px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:16px;border:1px solid #386886;border-radius:11px;background:#071422;color:#d8f7ff;font:inherit;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.87rem;margin:0}
#__SLUG__-root .gw-note{border-left:3px solid #49b9d8;padding-left:12px;color:#b8d2de;font-size:.85rem;margin-top:12px}
@media(max-width:600px){#__SLUG__-root .gw-grid{grid-template-columns:1fr}#__SLUG__-root .gw-actions button{flex:1 1 44%}#__SLUG__-root svg{height:245px}}
</style>'''
def render(t):
    slug,mode,title,purpose,label,second,a,b,limit=t
    esc=html.escape
    extra=(f'<div><label for="{slug}-extra">{esc(second)}</label><input id="{slug}-extra" data-extra type="text" spellcheck="false" autocomplete="off"></div>') if second else ''
    code=ENGINE.replace('__SLUG__',slug).replace('__MODE__',mode).replace('__SAMPLE_A__',json.dumps(a)).replace('__SAMPLE_B__',json.dumps(b))
    return (f'<!-- added: 2026-12-23 -->\n<section id="{slug}-root" aria-labelledby="{slug}-title"><h2 id="{slug}-title">◇ {esc(title)}</h2>'
        f'<p class="gw-intro">{esc(purpose)} Try the worked sample, move the coordinates and inspect the highlighted witness. Runs locally in your browser.</p>'
        f'<form><div class="gw-grid{"" if second else " single"}"><div><label for="{slug}-input">{esc(label)}</label><textarea id="{slug}-input" data-input spellcheck="false" autocomplete="off"></textarea></div>{extra}</div>'
        f'<div class="gw-actions"><button type="submit">Calculate &amp; draw</button><button type="button" data-sample>Load worked sample</button><button type="button" data-clear>Clear</button></div></form>'
        f'<svg data-plot role="img" aria-label="Coordinate diagram of the computed witness" viewBox="0 0 10 10"></svg>'
        f'<pre data-output role="status" aria-live="polite">Load the worked sample or enter coordinates.</pre>'
        f'<p class="gw-note"><strong>Scope:</strong> {esc(limit)} Inputs are capped at 2,500 characters per field and 40 rows. Diagram is explanatory, not to scale in physical units.</p>'
        f'</section>{CSS.replace("__SLUG__",slug)}<script>{code}</script>\n')
def main():
    assert len(TOOLS)==len({t[0] for t in TOOLS})==20
    OUT.mkdir(parents=True,exist_ok=True)
    for t in TOOLS:(OUT/(t[0]+'.html')).write_text(render(t))
    print('Generated 20 geometry witness tools')
if __name__=='__main__':main()
