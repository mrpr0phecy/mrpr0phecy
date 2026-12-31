'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('/tmp/tenv/node_modules/jsdom');
const ROOT=path.join(__dirname,'../..');
const samples=[
 ['time-series-missing-date-audit','missing_date\n2026-01-02'],
 ['time-series-duplicate-date-audit','date,occurrences\n2026-01-01,2'],
 ['time-series-daily-sum','day,sum_value\n2026-01-01,5'],
 ['time-series-weekly-sum','week_start_monday,sum_value\n2026-01-05,5'],
 ['time-series-monthly-sum','month,sum_value\n2026-01,5'],
 ['time-series-moving-median','3,2,2\n4,8,3'],
 ['time-series-rolling-sum','2,3,4\n3,2,5'],
 ['time-series-rolling-range','2,3,1..3'],
 ['time-series-exponential-smoothing','1,2,2\n2,4,3\n3,6,4.5'],
 ['time-series-first-difference','2,4,2\n3,6,2'],
 ['time-series-percent-change','2,4,100\n3,6,50'],
 ['time-series-base-100-index','1,2,100\n2,4,200'],
 ['time-series-zscore-flags','4,10,1.697056275,review'],
 ['time-series-iqr-fences','5,100,review'],
 ['time-series-month-seasonality','01,3,2\n02,6,1'],
 ['time-series-weekday-pattern','Mon,3,2\nTue,6,1'],
 ['time-series-naive-forecast','future_row,forecast_value\n1,3\n2,3'],
 ['time-series-drift-forecast','future_row,forecast_value\n1,4\n2,5'],
 ['time-series-moving-mean-forecast','future_row,forecast_value\n1,4\n2,4.5'],
 ['time-series-level-forecast','future_row,forecast_value\n1,3.5\n2,3.5'],
 ['time-series-endpoint-cagr','2025-01-01,2026-01-01,0.9993360576,10.0069657'],
 ['time-series-peak-drawdown','1,10,0\n2,12,0\n3,9,-25'],
 ['time-series-log-return','2,2,0.6931471806'],
 ['time-series-year-over-year-month','2026-01,15,10,5,50'],
 ['time-series-threshold-streaks','2,3,2\n5,5,1'],
 ['time-series-equal-value-runs','1,2,open,2\n3,3,closed,1'],
 ['time-series-row-index-trend','slope_per_row,intercept_at_row_1,r_squared,records\n1,1,1,3'],
 ['time-series-lag-correlation','lag_rows,pearson_r,paired_rows\n1,1,3'],
];
function mount(slug){const html=fs.readFileSync(path.join(ROOT,'cards',slug+'.html'),'utf8'),dom=new JSDOM('<body>'+html+'</body>',{runScripts:'outside-only',url:'https://example.test/tool/'+slug+'.html'}),d=dom.window.document;dom.window.eval(d.querySelector('script').textContent);return{dom,d,solve(a,b){d.querySelector('[data-input]').value=a;d.querySelector('[data-config]').value=b;d.querySelector('form').dispatchEvent(new dom.window.Event('submit',{cancelable:true}));return{csv:d.querySelector('[data-result]').value,status:d.querySelector('[data-status]').textContent}}}}
test('28 worked time-series examples compute independently expected outputs and have catalogue/full-page coverage',()=>{
 assert.equal(samples.length,28);assert.equal(new Set(samples.map(x=>x[0])).size,28);
 const catalog=JSON.parse(fs.readFileSync(path.join(ROOT,'cards/cards.json'),'utf8'));
 for(const [slug,expected] of samples){const v=mount(slug);try{v.d.querySelector('[data-sample]').click();const result=v.d.querySelector('[data-result]').value;assert.ok(result.includes(expected),slug+': '+result);assert.equal(catalog.find(x=>x.name===slug)?.category,'Algorithms & Computer Science');assert.ok(fs.existsSync(path.join(ROOT,'tool',slug+'.html')));assert.equal(v.d.querySelectorAll('script[src]').length,0);v.d.querySelector('[data-clear]').click();assert.equal(v.d.querySelector('[data-result]').value,'')}finally{v.dom.window.close()}}
});
test('leap day gaps and ISO-style week start across a year boundary',()=>{
 let v=mount('time-series-missing-date-audit');try{assert.equal(v.solve('date,value\n2028-02-28,1\n2028-03-01,2','date').csv,'missing_date\n2028-02-29\n');assert.match(v.solve('date,value\n2026-02-30,1\n2026-03-01,2','date').status,/Invalid calendar date/)}finally{v.dom.window.close()}
 v=mount('time-series-weekly-sum');try{assert.equal(v.solve('date,v\n2025-12-31,2\n2026-01-01,3','date | v').csv,'week_start_monday,sum_v\n2025-12-29,5\n')}finally{v.dom.window.close()}
});
test('smoothing, rolling and forecast math uses full windows and recursive future values',()=>{
 let v=mount('time-series-moving-median');try{assert.match(v.solve('i,v\n1,1\n2,3\n3,9','v | 2').csv,/2,3,2\n3,9,6/)}finally{v.dom.window.close()}
 v=mount('time-series-exponential-smoothing');try{assert.match(v.solve('i,v\n1,2\n2,7\n3,1','v | 1').csv,/1,2,2\n2,7,7\n3,1,1/)}finally{v.dom.window.close()}
 v=mount('time-series-moving-mean-forecast');try{assert.equal(v.solve('i,v\n1,1\n2,3\n3,5','v | 3 | 2').csv,'future_row,forecast_v\n1,4\n2,4.5\n3,4.25\n')}finally{v.dom.window.close()}
});
test('undefined financial/statistical cases fail without retaining a stale export',()=>{
 let v=mount('time-series-percent-change');try{v.solve('i,v\n1,1\n2,2','v');const bad=v.solve('i,v\n1,0\n2,2','v');assert.equal(bad.csv,'');assert.match(bad.status,/Percentage change from zero is undefined/)}finally{v.dom.window.close()}
 v=mount('time-series-zscore-flags');try{assert.match(v.solve('i,v\n1,2\n2,2','v | 1').status,/constant series/)}finally{v.dom.window.close()}
 v=mount('time-series-year-over-year-month');try{assert.match(v.solve('date,v\n2026-01-01,1\n2026-01-02,2','date | v').status,/duplicate month/);assert.match(v.solve('date,v\n2025-01-01,0\n2026-01-01,2','date | v').csv,/2026-01,2,0,2,\n/)}finally{v.dom.window.close()}
 v=mount('time-series-row-index-trend');try{assert.match(v.solve('i,v\n1,3\n2,3','v').status,/constant series/)}finally{v.dom.window.close()}
 v=mount('time-series-endpoint-cagr');try{assert.match(v.solve('date,v\n2025-01-01,100\n2026-01-01,-5','date | v').status,/positive first\/last/)}finally{v.dom.window.close()}
});
