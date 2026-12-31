'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {JSDOM}=require('/tmp/tenv/node_modules/jsdom');
const ROOT=path.join(__dirname,'../..'),source=fs.readFileSync(path.join(ROOT,'explore.js'),'utf8');
function extract(name){const start=source.indexOf('function '+name+'(');assert.notEqual(start,-1);let depth=0,end=0;for(let i=source.indexOf('{',start);i<source.length;i++){if(source[i]==='{')depth++;else if(source[i]==='}'&&--depth===0){end=i+1;break}}assert.ok(end);return source.slice(start,end)}
const sandbox={};vm.createContext(sandbox);vm.runInContext(['norm','canonicalQuery','matches','relevanceScore'].map(extract).join('\n')+'\nthis.search=function(q,rows){var text=canonicalQuery(q),w=text.split(/\\s+/).filter(Boolean);return rows.filter(r=>matches(r,text,w)).map((r,i)=>({r,i,score:relevanceScore(r,text,w)})).sort((a,b)=>b.score-a.score||a.r.title.length-b.r.title.length||a.i-b.i).map(x=>x.r)}',sandbox);
const rows=JSON.parse(fs.readFileSync(path.join(ROOT,'tools-index.json'),'utf8')).tools.map(t=>({slug:t.slug,title:t.title,desc:t.description,catName:t.categoryName,tags:t.tags,_hay:[t.title,t.description,t.categoryName,t.tags.join(' '),t.slug].join(' ').toLowerCase()}));
const assist=fs.readFileSync(path.join(ROOT,'search-assist.js'),'utf8');
function page(query,tools=rows,url='https://www.themostusefulsiteintheworld.com/tools.html'){
 const dom=new JSDOM('<ul><li><div class="xp-empty">No exact matches.</div></li></ul>',{runScripts:'outside-only',url});dom.window.eval(assist);const host=dom.window.document.querySelector('ul');dom.window.mpSearchAssist.render(host,query,tools);return{dom,host}}
test('ordinary missing-value phrasing finds the right audit without a fallback',()=>{
 const hits=sandbox.search('find my missing values',rows);
 assert.equal(hits[0]?.slug,'csv-missingness-profile');
 assert.equal(sandbox.search('missing csv values',rows)[0]?.slug,'csv-missingness-profile');
});
test('zero-result data tasks offer explicit, working local routes instead of unrelated generic suggestions',()=>{
 const tasks=[
  ['clean messy spreadsheet',['csv-missingness-profile','csv-data-studio']],
  ['merge two csv files',['schema-aligned-append-csv','inner-join-csv']],
  ['compare two csv files',['column-schema-compare-csv','row-set-difference-csv']],
  ['forecast csv',['time-series-naive-forecast']],
  ['decimal histogram',['numeric-histogram-csv']],
 ];
 for(const [query,slugs] of tasks){assert.equal(sandbox.search(query,rows).length,0,query+' must be a genuine zero-result case');const {dom,host}=page(query);try{
  const actual=[...host.querySelectorAll('.xp-task-suggestion a')].map(a=>a.getAttribute('href'));
  for(const slug of slugs)assert.ok(actual.includes('/tool/'+slug+'.html'),query+': '+slug);
  assert.ok(actual.includes('/guides/data-workbench.html'),query+' has a route to the guide');
  assert.match(host.textContent,/No exact matches/);
 }finally{dom.window.close()}}
});
test('suggested routes cannot inherit unsafe catalogue URLs or leave the site root on category pages',()=>{
 const hostile=rows.map(t=>t.slug==='csv-missingness-profile'?{...t,url:'javascript:alert(1)',title:'<img src=x>'}:t);
 const {dom,host}=page('clean messy spreadsheet',hostile,'https://www.themostusefulsiteintheworld.com/categories/algorithms-and-computer-science.html');try{
  assert.equal(host.querySelector('a[href="/tool/csv-missingness-profile.html"]').href,'https://www.themostusefulsiteintheworld.com/tool/csv-missingness-profile.html');
  assert.equal(host.querySelector('img'),null);
 }finally{dom.window.close()}
 const malicious=page('<img src=x onerror=alert(1)> csv');try{assert.equal(malicious.host.querySelector('img'),null);assert.match(malicious.host.textContent,/img src=x/)}finally{malicious.dom.window.close()}
 const unrelated=page('purple aardvark',[]);try{assert.equal(unrelated.host.querySelector('.xp-task-suggestion'),null)}finally{unrelated.dom.window.close()}
});
