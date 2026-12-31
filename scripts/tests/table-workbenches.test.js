'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('/tmp/tenv/node_modules/jsdom');
const ROOT=path.join(__dirname,'../..');
const cases=[
 ['column-projection-csv','city,name\nLuton,Ada'],
 ['column-rename-csv','name,town\nAda,Luton'],
 ['text-column-split-csv','name,first,last\nAda-Lovelace,Ada,Lovelace'],
 ['text-column-combine-csv','first,last,full\nAda,Lovelace,Ada Lovelace'],
 ['row-predicate-filter-csv','name,score\nAda,81\nCal,91'],
 ['stable-column-sort-csv','name,score\nCal,91\nAda,81'],
 ['key-deduplication-csv','id,value\nB,two\nA,new'],
 ['group-count-csv','team,count\nEast,2\nWest,1'],
 ['group-sum-csv','team,sum_amount\nEast,25'],
 ['group-mean-csv','team,avg_score\nEast,12'],
 ['group-range-csv','team,min_score,max_score\nEast,10,14'],
 ['weighted-group-mean-csv','team,weighted_mean_value,weight_total\nEast,14.5,4'],
 ['pivot-sum-csv','team,month=Jan,month=Feb\nEast,10,12\nWest,5,0'],
 ['pivot-count-csv','team,status=open,status=closed\nEast,2,1'],
 ['unpivot-wide-csv','id,variable,value\nA,Jan,10\nA,Feb,12'],
 ['inner-join-csv','id,name,city\nA,Ada,Luton'],
 ['left-join-csv','id,name,city\nA,Ada,Luton\nB,Bea,'],
 ['anti-join-csv','id,name\nB,Bea'],
 ['full-outer-join-csv','id,name,city\nA,Ada,Luton\nB,Bea,\nC,,York'],
 ['schema-aligned-append-csv','id,name,city\nA,Ada,\n,Bea,York'],
 ['row-set-intersection-csv','id,value\nA,1'],
 ['row-set-difference-csv','id,value\nB,2'],
 ['column-schema-compare-csv','column,in_first,in_second\nid,yes,yes\nname,yes,no\ncity,no,yes'],
 ['moving-average-csv','day,value,value_moving_2\n1,2,\n2,4,3'],
 ['lag-column-csv','day,value,value_lag_1\n1,2,\n2,4,2'],
 ['cumulative-sum-csv','3,6,12'],
 ['competition-rank-csv','name,score,score_rank\nAda,9,1\nBea,7,3\nCal,9,1'],
 ['interpolated-quantile-csv','column,percentile,interpolated_value,records\nscore,50,2.5,4'],
 ['numeric-histogram-csv','from_inclusive,to_exclusive,count\n0,2,1\n2,4,2\n8,10,1'],
 ['pearson-correlation-csv','column_x,column_y,pearson_r,pairs\nx,y,1,3'],
 ['iso-month-count-csv','month,count\n2026-01,2\n2026-02,1'],
 ['calendar-day-difference-csv','id,start,end,days_between\nA,2026-01-01,2026-01-04,3\nB,2026-02-01,2026-01-30,-2'],
 ['exact-value-replace-csv','id,status\nA,open\nB,done\nC,open'],
 ['text-normalization-csv','id,city\nA,  luton  \nB,york'],
];
function mount(slug){const html=fs.readFileSync(path.join(ROOT,'cards',slug+'.html'),'utf8'),dom=new JSDOM('<body>'+html+'</body>',{runScripts:'outside-only',url:'https://example.test/tool/'+slug+'.html'}),d=dom.window.document;dom.window.eval(d.querySelector('script').textContent);return {dom,d,solve(a,b){d.querySelector('[data-input]').value=a;d.querySelector('[data-config]').value=b;d.querySelector('form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));return {csv:d.querySelector('[data-result]').value,status:d.querySelector('[data-status]').textContent}}}}
test('34 distinct worked examples generate expected CSV and have catalogue/full-page output',()=>{
 assert.equal(cases.length,34);assert.equal(new Set(cases.map(x=>x[0])).size,34);
 const catalog=JSON.parse(fs.readFileSync(path.join(ROOT,'cards/cards.json'),'utf8'));
 for(const [slug,expected] of cases){const v=mount(slug);try{v.d.querySelector('[data-sample]').click();const csv=v.d.querySelector('[data-result]').value;assert.ok(csv.includes(expected),slug+': '+csv);assert.equal(catalog.find(c=>c.name===slug)?.category,'Algorithms & Computer Science');assert.ok(fs.existsSync(path.join(ROOT,'tool',slug+'.html')),slug+' full page');assert.equal(v.d.querySelectorAll('script[src]').length,0);v.d.querySelector('[data-clear]').click();assert.equal(v.d.querySelector('[data-result]').value,'');assert.equal(v.d.querySelector('[data-input]').value,'')}finally{v.dom.window.close()}}
});
test('RFC-style CSV quoted commas, newlines and escaped quotes round-trip through a transformation',()=>{
 const v=mount('column-projection-csv');try{const x=v.solve('name,note\n"Ada, A","said ""hi"""\n"Bea\nB",done\n','note | name');assert.equal(x.csv,'note,name\n"said ""hi""","Ada, A"\ndone,"Bea\nB"\n');assert.match(x.status,/result row\(s\)/)}finally{v.dom.window.close()}
});
test('join multiplicity, unmatched rows, header collisions and set semantics',()=>{
 let v=mount('inner-join-csv');try{const x=v.solve('id,city\nA,Luton\nA,York\nB,Leeds','id,city\nA,Bristol\nA,Oxford').csv;assert.equal(x,'id,city,city_right\nA,Luton,Bristol\nA,Luton,Oxford\nA,York,Bristol\nA,York,Oxford\n')}finally{v.dom.window.close()}
 v=mount('row-set-intersection-csv');try{assert.equal(v.solve('id,v\nA,1\nA,1\nB,2','v,id\n1,A').csv,'id,v\nA,1\n')}finally{v.dom.window.close()}
 v=mount('anti-join-csv');try{assert.equal(v.solve('id,v\nA,1\nB,2','id,w\nA,x\nA,y').csv,'id,v\nB,2\n')}finally{v.dom.window.close()}
});
test('strict validation prevents silent data loss, stale exports and CSV formula injection',()=>{
 let v=mount('column-projection-csv');try{
  assert.match(v.solve('a,b\n1','a').status,/Data row 1 has 1 cells/);
  assert.match(v.solve('a,a\n1,2','a').status,/Column names must be unique/);
  assert.match(v.solve('a,b\n"oops,2','a').status,/Unclosed quoted/);
  assert.match(v.solve('a,b\n1,2','missing').status,/Column not found/);
  const x=v.solve('id,note\nA,=1+2\nB,+SUM(A1:A2)\nC,-HYPERLINK(1)\nD,-3','note');
  assert.equal(x.csv,"note\n'=1+2\n'+SUM(A1:A2)\n'-HYPERLINK(1)\n-3\n");
  assert.equal(v.d.querySelector('[data-status] img'),null);
  assert.equal(v.solve('a,b\n1','a').csv,'','invalid run clears old export');
 }finally{v.dom.window.close()}
 v=mount('row-predicate-filter-csv');try{assert.match(v.solve('name,score\nA,not a number','score | >= | 4').status,/Row 1: score must contain a finite number/)}finally{v.dom.window.close()}
 v=mount('iso-month-count-csv');try{assert.match(v.solve('id,date\nA,2026-02-30','date').status,/Invalid calendar date/)}finally{v.dom.window.close()}
});
test('decimal histogram boundaries are exact, including near-boundary and negative values',()=>{
 const v=mount('numeric-histogram-csv');try{
  assert.equal(v.solve('x\n0.1\n0.2\n0.2999999999999999\n0.3','x | 0.1').csv,
    'from_inclusive,to_exclusive,count\n0.1,0.2,1\n0.2,0.3,2\n0.3,0.4,1\n');
  assert.equal(v.solve('x\n-0.30000000000000004\n-0.3\n-0.2999999999999999\n0\n0.1','x | 0.1').csv,
    'from_inclusive,to_exclusive,count\n-0.4,-0.3,1\n-0.3,-0.2,2\n0,0.1,1\n0.1,0.2,1\n');
  assert.equal(v.solve('x\n0.0000001\n0.0000002','x | 1e-7').csv,
    'from_inclusive,to_exclusive,count\n0.0000001,0.0000002,1\n0.0000002,0.0000003,1\n');
  assert.match(v.solve('x\n1\n2','x | 0').status,/positive/);
  assert.equal(v.d.querySelector('[data-result]').value,'','invalid width clears prior export');
 }finally{v.dom.window.close()}
});
test('download uses the generated CSV as an offline Blob and a bounded filename',()=>{
 const v=mount('column-projection-csv');try{v.solve('id\nA','id');let url=null,file=null;v.dom.window.URL.createObjectURL=blob=>{file=blob;return'blob:test'};v.dom.window.URL.revokeObjectURL=()=>{};v.dom.window.HTMLAnchorElement.prototype.click=function(){url={href:this.href,download:this.download}};v.d.querySelector('[data-download]').click();assert.equal(url.download,'column-projection-csv.csv');assert.equal(url.href,'blob:test');assert.equal(file.type,'text/csv;charset=utf-8')}finally{v.dom.window.close()}
});
