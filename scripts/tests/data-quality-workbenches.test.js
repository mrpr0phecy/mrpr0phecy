'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('/tmp/tenv/node_modules/jsdom');
const ROOT=path.join(__dirname,'../..');
const samples={
'csv-missingness-profile':'city,1,2,33.33333333',
'csv-incomplete-row-audit':'2,1,3\n3,1,3',
'csv-value-frequency':'open,2,66.66666667',
'csv-duplicate-key-audit':'A,1;3,2',
'csv-identical-record-audit':'1;3,2,A,1',
'csv-allowed-value-audit':'2,pending,not_allowed',
'csv-numeric-range-audit':'2,-1,below_minimum\n3,12,above_maximum',
'csv-text-length-audit':'2,X,1,too_short\n3,ABCDEFG,7,too_long',
'csv-numeric-summary':'score,4,1,2.5,4,5.5,7,4,2.236067977',
'csv-group-median':'East,2,2\nWest,5,2',
'csv-group-distinct-count':'East,2,3\nWest,1,1',
'csv-fill-blank-cells':'B,unknown',
'csv-whitespace-audit':'1, Luton ,Luton\n3, Leeds,Leeds',
'csv-case-collision-audit':'luton, Luton;luton,1;2',
'csv-min-max-scaling':'A,2,0\nB,4,0.5\nC,6,1',
'csv-population-z-scores':'A,1,-1.224744871\nB,2,0\nC,3,1.224744871',
'csv-row-number':'A,open,1\nB,closed,2',
};
function mount(slug){const html=fs.readFileSync(path.join(ROOT,'cards',slug+'.html'),'utf8'),dom=new JSDOM('<body>'+html+'</body>',{runScripts:'outside-only',url:'https://example.test/tool/'+slug+'.html'}),d=dom.window.document;dom.window.eval(d.querySelector('script').textContent);return{dom,d,solve(a,b=''){d.querySelector('[data-input]').value=a;d.querySelector('[data-config]').value=b;d.querySelector('form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));return{csv:d.querySelector('[data-result]').value,status:d.querySelector('[data-status]').textContent}}}
}
test('all 17 worked audits are independently checked and discoverable',()=>{
 const catalog=JSON.parse(fs.readFileSync(path.join(ROOT,'cards/cards.json'),'utf8'));
 assert.equal(Object.keys(samples).length,17);
 for(const [slug,expected] of Object.entries(samples)){const v=mount(slug);try{v.d.querySelector('[data-sample]').click();const csv=v.d.querySelector('[data-result]').value;assert.ok(csv.includes(expected),slug+': '+csv);assert.equal(catalog.find(c=>c.name===slug)?.category,'Algorithms & Computer Science');assert.ok(fs.existsSync(path.join(ROOT,'tool',slug+'.html')),slug);assert.equal(v.d.querySelectorAll('script[src]').length,0);v.d.querySelector('[data-clear]').click();assert.equal(v.d.querySelector('[data-result]').value,'')}finally{v.dom.window.close()}}
});
test('audits distinguish blank cells, duplicates, empty result and original row numbers',()=>{
 let v=mount('csv-missingness-profile');try{assert.equal(v.solve('key,val\nA,  \nB,0').csv,'column,blank_cells,present_cells,blank_percent\nkey,0,2,0\nval,1,1,50\n')}finally{v.dom.window.close()}
 v=mount('csv-duplicate-key-audit');try{assert.equal(v.solve('id\nA\na','id').csv,'id,row_numbers,occurrences\n');assert.equal(v.solve('id\nA\nA','id').csv,'id,row_numbers,occurrences\nA,1;2,2\n')}finally{v.dom.window.close()}
 v=mount('csv-row-number');try{assert.equal(v.solve('id\nA\nB','id').csv,'');assert.match(v.d.querySelector('[data-status]').textContent,/unique/);assert.equal(v.solve('id\nA\nB','source').csv,'id,source\nA,1\nB,2\n')}finally{v.dom.window.close()}
 v=mount('csv-value-frequency');try{assert.equal(v.solve('count\nA\nB','count').csv,'');assert.match(v.d.querySelector('[data-status]').textContent,/Output column names would collide/)}finally{v.dom.window.close()}
});
test('numeric bounds, Unicode length, formula-like values and invalid numeric cells',()=>{
 let v=mount('csv-numeric-range-audit');try{assert.equal(v.solve('v\n-1\n0\n10\n11','v | 0 | 10').csv,'row_number,v,issue\n1,-1,below_minimum\n4,11,above_maximum\n');assert.match(v.solve('v\n1\n2','v | 10 | 0').status,/minimum <= maximum/);assert.equal(v.solve('v\n1\n2','v | 10 | 0').csv,'');assert.match(v.solve('v\n1\nfoo','v | 0 | 10').status,/finite number/)}finally{v.dom.window.close()}
 v=mount('csv-text-length-audit');try{assert.equal(v.solve('x\n😀\nAB','x | 2 | 2').csv,'row_number,x,code_points,issue\n1,😀,1,too_short\n')}finally{v.dom.window.close()}
 v=mount('csv-fill-blank-cells');try{assert.equal(v.solve('id,x\nA, \nB,=1+2','x | =3').csv,"id,x\nA,'=3\nB,'=1+2\n")}finally{v.dom.window.close()}
});
test('scalers reject zero denominator and leave no stale export',()=>{
 for(const slug of ['csv-min-max-scaling','csv-population-z-scores']){const v=mount(slug);try{assert.ok(v.solve('v\n1\n2','v').csv);const bad=v.solve('v\n1\n1','v');assert.equal(bad.csv,'');assert.match(bad.status,/constant series/)}finally{v.dom.window.close()}}
});
