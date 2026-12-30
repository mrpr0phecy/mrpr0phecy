'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('/tmp/tenv/node_modules/jsdom');
const ROOT=path.join(__dirname,'../..');
const samples=[
 ['convex-hull-vertex-witness','convex hull (4 vertices)'],
 ['closest-pair-coordinate-audit','Distance: 1'],
 ['point-set-diameter-witness','Diameter: 5'],
 ['minimum-enclosing-circle-certificate','center (1, 1), radius 1.414214'],
 ['point-in-polygon-boundary-test','(2, 2): inside polygon'],
 ['polygon-area-centroid-witness','Centroid: (2, 2)'],
 ['polygon-crossing-edge-audit','Non-adjacent edge intersections: 1'],
 ['segment-intersection-witness','Segments intersect at (2, 2)'],
 ['point-to-segment-foot','Nearest point on segment: (2, 0)'],
 ['liang-barsky-segment-clip','(0, 2) → (4, 2)'],
 ['sutherland-hodgman-polygon-clip','4 output vertices'],
 ['ear-clipping-triangle-witness','triangulation: 2 triangles'],
 ['de-casteljau-bezier-layers','at t=0.5: (2, 2)'],
 ['polyline-arc-length-position','Point at 50% of arc length: (3, 0.5)'],
 ['rdp-polyline-simplification','4 → 2 vertices'],
 ['two-circle-intersection-audit','(4, 3) and (4, -3)'],
 ['triangle-circumcircle-certificate','Circumradius: 2.5'],
 ['triangle-barycentric-coordinates','Barycentric weights: [0.5, 0.25, 0.25]'],
 ['lattice-segment-gcd-count','Lattice points on the closed segment: 3'],
 ['nearest-site-query-witness','Nearest site: (0, 0)'],
];
function mount(slug){const html=fs.readFileSync(path.join(ROOT,'cards',slug+'.html'),'utf8'),dom=new JSDOM('<body>'+html+'</body>',{runScripts:'outside-only',url:'https://example.test/tool/'+slug+'.html'}),d=dom.window.document;dom.window.eval(d.querySelector('script').textContent);return {dom,d,solve(a,b){d.querySelector('[data-input]').value=a;let e=d.querySelector('[data-extra]');if(e)e.value=b||'';d.querySelector('form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));return d.querySelector('[data-output]').textContent}}}
test('20 distinct worked samples have rendered witnesses, category and full-page output',()=>{
 assert.equal(samples.length,20);assert.equal(new Set(samples.map(x=>x[0])).size,20);
 const cards=JSON.parse(fs.readFileSync(path.join(ROOT,'cards/cards.json'),'utf8'));
 for(const [slug,expected] of samples){const v=mount(slug);try{v.d.querySelector('[data-sample]').click();const result=v.d.querySelector('[data-output]').textContent,svg=v.d.querySelector('svg');assert.ok(result.includes(expected),slug+': '+result);assert.ok(svg.children.length>0,slug+' must draw');assert.equal(cards.find(c=>c.name===slug)?.category,'Algorithms & Computer Science');assert.ok(fs.existsSync(path.join(ROOT,'tool',slug+'.html')));assert.equal(v.d.querySelectorAll('script[src]').length,0);v.d.querySelector('[data-clear]').click();assert.equal(svg.children.length,0);assert.equal(v.d.querySelector('[data-input]').value,'')}finally{v.dom.window.close()}}
});
test('polygon orientation, concavity and boundary cases have independent expected answers',()=>{
 let v=mount('polygon-area-centroid-witness');try{assert.match(v.solve('0 0\n0 4\n4 4\n4 0'),/Signed area: -16 \(clockwise\)[\s\S]*Centroid: \(2, 2\)/);assert.match(v.solve('0 0\n4 4\n0 4\n4 0'),/Check input:/)}finally{v.dom.window.close()}
 v=mount('point-in-polygon-boundary-test');try{let sq='0 0\n4 0\n4 4\n0 4';assert.match(v.solve(sq,'4 2'),/boundary polygon/);assert.match(v.solve(sq,'5 2'),/outside polygon/)}finally{v.dom.window.close()}
 v=mount('ear-clipping-triangle-witness');try{let concave='0 0\n4 0\n4 4\n2 2\n0 4';assert.match(v.solve(concave),/3 triangles/);assert.match(v.solve('0 0\n0 4\n2 2\n4 4\n4 0'),/3 triangles/)}finally{v.dom.window.close()}
});
test('segment, circle and clipping degeneracies are classified, not invented',()=>{
 let v=mount('segment-intersection-witness');try{assert.match(v.solve('0 0\n4 0\n2 0\n6 0'),/Collinear overlap from \(2, 0\) to \(4, 0\)/);assert.match(v.solve('0 0\n1 0\n2 0\n3 0'),/Disjoint/)}finally{v.dom.window.close()}
 v=mount('liang-barsky-segment-clip');try{assert.match(v.solve('-2 -2\n-1 -1','0 0 4 4'),/misses the rectangle/);assert.match(v.solve('1 1\n3 3','0 0 4 4'),/Parameter interval: \[0, 1\]/)}finally{v.dom.window.close()}
 v=mount('two-circle-intersection-audit');try{assert.match(v.solve('0 0 2\n4 0 2'),/Tangent circles, one intersection: \(2, 0\)/);assert.match(v.solve('0 0 2\n0 0 2'),/infinitely many/);assert.match(v.solve('0 0 2\n10 0 2'),/do not intersect/)}finally{v.dom.window.close()}
 v=mount('minimum-enclosing-circle-certificate');try{assert.match(v.solve('0 0\n2 0\n1 0'),/center \(1, 0\), radius 1/);assert.match(v.solve('0 0\n0 0'),/radius 0/)}finally{v.dom.window.close()}
 v=mount('point-set-diameter-witness');try{assert.match(v.solve('1 1\n1 1'),/diameter: 0/)}finally{v.dom.window.close()}
});
test('query changes redraw SVG; limits and hostile text cannot become markup',()=>{
 let v=mount('nearest-site-query-witness');try{v.solve('0 0\n4 0','1 0');const before=v.d.querySelector('svg').outerHTML;assert.match(v.solve('0 0\n4 0','3 0'),/Nearest site: \(4, 0\)/);assert.notEqual(v.d.querySelector('svg').outerHTML,before);assert.match(v.solve('0 0\n4 0','2 0'),/sites \(tie\)/)}finally{v.dom.window.close()}
 v=mount('lattice-segment-gcd-count');try{assert.match(v.solve('0 0\n1.5 2'),/integer coordinates/)}finally{v.dom.window.close()}
 v=mount('point-to-segment-foot');try{assert.match(v.solve('0 0\n0 0','2 0'),/Distance: 2/);const res=v.solve('<img src=x onerror=alert(1)>\n1 1','0 0');assert.match(res,/Check input:/);assert.equal(v.d.querySelector('[data-output] img'),null);assert.equal(v.d.querySelector('svg').children.length,0)}finally{v.dom.window.close()}
});
