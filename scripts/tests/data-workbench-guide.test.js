'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'../..');
test('data-workbench guide is a real wayfinding path with valid local tool links',()=>{
 const rel='guides/data-workbench.html',html=fs.readFileSync(path.join(ROOT,rel),'utf8');
 const hrefs=[...html.matchAll(/href="([^"]+)"/g)].map(x=>x[1]);
 const tools=hrefs.filter(h=>h.startsWith('../tool/'));
 assert.ok(tools.length>=25,'guide points to substantial curated task routes');
 assert.equal(new Set(tools).size,tools.length,'curated tools should not repeat');
 for(const href of hrefs){if(href.startsWith('#')){assert.ok(html.includes('id="'+href.slice(1)+'"'),href);continue}if(href.startsWith('http'))continue;const target=path.resolve(ROOT,'guides',href);assert.ok(target.startsWith(ROOT+path.sep),'path stays in repository');assert.ok(fs.existsSync(target),href+' resolves')}
 assert.match(html,/first column of your first CSV/);
 assert.match(html,/forecast/i);
 assert.match(html,/formula-injection risk/);
});
test('both guide directories and generated category hero surface the route',()=>{
 for(const rel of ['guides.html','guides/index.html']){const html=fs.readFileSync(path.join(ROOT,rel),'utf8');assert.equal((html.match(/class="gcard"/g)||[]).length,21);assert.match(html,/data-workbench\.html/);assert.match(html,/21 practical routes/)}
 const category=fs.readFileSync(path.join(ROOT,'categories/algorithms-and-computer-science.html'),'utf8');assert.match(category,/\.\.\/guides\/data-workbench\.html/);
});
