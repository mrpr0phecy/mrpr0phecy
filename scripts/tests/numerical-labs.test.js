'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('/tmp/tenv/node_modules/jsdom');
const ROOT=path.join(__dirname,'../..');
const checks=[
 ['partial-pivot-solver-lab','Solution: [2, 1]'],
 ['jacobi-iteration-trace','Jacobi simultaneous updates from zero:'],
 ['dominant-eigenvalue-iteration','Power iteration (normalised each step):'],
 ['polynomial-bracket-bisection','Root bracket:'],
 ['polynomial-newton-tangent','Last root estimate:'],
 ['composite-simpson-integral','Composite Simpson 1/3 estimate: 0.33333333'],
 ['composite-trapezoid-integral','Composite trapezoid estimate: 0.34375'],
 ['runge-kutta-ode-steps','RK4 for y′ = a·y + b·x'],
 ['quadratic-gradient-descent-trace','true minimum at 3'],
 ['least-squares-line-audit','Least-squares line y = 2x + 1'],
 ['lagrange-interpolation-basis','Lagrange interpolated value at x=3: 10'],
 ['euclid-bezout-certificate','gcd=6; Bézout: 30×(-1) + 18×(2) = 6'],
 ['modular-inverse-certificate','Inverse of 3 modulo 11: 4'],
 ['generalized-crt-merger','Smallest non-negative solution: 8; repeat every 15'],
 ['discrete-expectation-variance','Expected value: 2.5; variance: 2.75'],
 ['markov-transition-trace','3: [0.562, 0.438]'],
 ['markov-first-hit-time','Start 1: 2\nStart 2: 0'],
 ['shannon-surprisal-ledger','Shannon entropy: 1.5 bits'],
 ['discrete-convolution-steps','[1, 3, 5, 3]'],
 ['direct-fourier-bin-inspector','bin 1: real 2, imag 0, magnitude 2'],
];
function mount(slug){const html=fs.readFileSync(path.join(ROOT,'cards',slug+'.html'),'utf8'),dom=new JSDOM('<body>'+html+'</body>',{runScripts:'outside-only',url:'https://example.test/tool/'+slug+'.html'}),d=dom.window.document;dom.window.eval(d.querySelector('script').textContent);return {dom,d,solve(a,b){d.querySelector('[data-input]').value=a;let e=d.querySelector('[data-extra]');if(e)e.value=b||'';d.querySelector('form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));return d.querySelector('[data-output]').textContent}}}
function extract(s,label){let m=s.match(new RegExp(label+': ([+-]?[0-9.]+(?:e[+-]?[0-9]+)?)'));assert.ok(m,s);return Number(m[1])}
test('20 independent expected sample outcomes, catalogue/category/full page, local-only cards',()=>{
 assert.equal(checks.length,20);assert.equal(new Set(checks.map(x=>x[0])).size,20);
 const cards=JSON.parse(fs.readFileSync(path.join(ROOT,'cards/cards.json'),'utf8'));
 for(const [slug,expected] of checks){let v=mount(slug);try{v.d.querySelector('[data-sample]').click();let result=v.d.querySelector('[data-output]').textContent;assert.ok(result.includes(expected),slug+': '+result);assert.equal(cards.find(x=>x.name===slug)?.category,'Algorithms & Computer Science');assert.ok(fs.existsSync(path.join(ROOT,'tool',slug+'.html')));assert.equal(v.d.querySelectorAll('script[src]').length,0);v.d.querySelector('[data-clear]').click();assert.equal(v.d.querySelector('[data-input]').value,'');assert.equal(v.d.querySelector('[data-output]').textContent,'Inputs cleared.')}finally{v.dom.window.close()}}
});
test('independent analytic identities and equation residuals',()=>{
 let v=mount('partial-pivot-solver-lab');try{assert.match(v.solve('0 1 2\n1 0 3'),/Swap rows 1 and 2[\s\S]*Solution: \[3, 2\][\s\S]*residual: 0/)}finally{v.dom.window.close()}
 v=mount('jacobi-iteration-trace');try{let out=v.solve('4 1 9\n1 3 7','80 0.00000001');assert.ok(extract(out,'Max residual')<1e-7,out)}finally{v.dom.window.close()}
 v=mount('dominant-eigenvalue-iteration');try{let out=v.solve('2 0\n0 1','24');assert.ok(Math.abs(extract(out,'Eigenvalue estimate')-2)<1e-6,out);assert.ok(extract(out,'max \\|Av−λv\\|')<1e-5,out)}finally{v.dom.window.close()}
 v=mount('polynomial-bracket-bisection');try{let out=v.solve('1 0 -2','1 2');assert.ok(out.includes('1.4142136'),out)}finally{v.dom.window.close()}
 v=mount('polynomial-newton-tangent');try{let out=v.solve('1 0 -2','1');assert.match(out,/\|f\(x\)\|=0/)}finally{v.dom.window.close()}
 v=mount('runge-kutta-ode-steps');try{let out=v.solve('1 0 1','1 20');assert.ok(Math.abs(extract(out,'Last y')-Math.E)<1e-5,out)}finally{v.dom.window.close()}
});
test('arithmetic corner cases and distributions, not merely successful examples',()=>{
 let v=mount('generalized-crt-merger');try{assert.match(v.solve('1 4\n3 6'),/solution: 9; repeat every 12/);assert.match(v.solve('1 4\n2 6'),/Incompatible congruences/)}finally{v.dom.window.close()}
 v=mount('modular-inverse-certificate');try{assert.match(v.solve('6 9'),/No inverse/)}finally{v.dom.window.close()}
 v=mount('markov-first-hit-time');try{assert.match(v.solve('1 0\n0 1','2'),/not finite\/unique/)}finally{v.dom.window.close()}
 v=mount('shannon-surprisal-ledger');try{assert.match(v.solve('1 0'),/Shannon entropy: 0 bits/);assert.match(v.solve('.5 .4'),/summing to 1/)}finally{v.dom.window.close()}
 v=mount('composite-simpson-integral');try{assert.match(v.solve('1 0 0','0 1 3'),/even subinterval/)}finally{v.dom.window.close()}
 v=mount('partial-pivot-solver-lab');try{assert.match(v.solve('1 1 1\n2 2 2'),/Singular or nearly singular/)}finally{v.dom.window.close()}
});
test('input cap, malformed values and HTML rendering are safe',()=>{
 let v=mount('discrete-convolution-steps');try{assert.match(v.solve('1 '.repeat(1400),'1'),/Limit: 2,500/);assert.match(v.solve('Infinity','1'),/finite numbers/);v.solve('<img src=x onerror=alert(1)>','1');assert.equal(v.d.querySelector('[data-output] img'),null)}finally{v.dom.window.close()}
});
