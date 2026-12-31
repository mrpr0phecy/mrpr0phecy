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
test('all 79 browser workbenches link back to the workflow in both browse and legacy shells',()=>{
 const cards=fs.readdirSync(path.join(ROOT,'cards')).filter(n=>n.endsWith('.html'));
 const workbenches=cards.filter(n=>fs.readFileSync(path.join(ROOT,'cards',n),'utf8').includes('class="tw-intro"'));
 assert.equal(workbenches.length,79,'only the three deliberate data-workbench batches');
 const known=new Set(workbenches);
 for(const name of workbenches){
  const card=fs.readFileSync(path.join(ROOT,'cards',name),'utf8');
  const page=fs.readFileSync(path.join(ROOT,'tool',name),'utf8');
  for(const markup of [card,page])assert.match(markup,/<a href="\/guides\/data-workbench\.html">Follow the CSV data workflow →<\/a>/,name);
  const rail=page.split('<section class="tp-rel"')[1]?.split('</section>')[0];
  assert.ok(rail,name+': related-tools rail exists');
  const links=[...rail.matchAll(/class="tp-g" href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(links.length,8,name+': eight related tools');
  assert.equal(new Set(links).size,8,name+': distinct recommendations');
  for(const href of links)assert.ok(known.has(href),name+': related link '+href+' is a data workbench');
 }
 for(const name of ['bmi.html','unit-converter.html']){
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT,'tool',name),'utf8'),/Follow the CSV data workflow/,name);
 }
});
test('both guide directories and generated category hero surface the route',()=>{
 for(const rel of ['guides.html','guides/index.html']){const html=fs.readFileSync(path.join(ROOT,rel),'utf8');assert.equal((html.match(/class="gcard"/g)||[]).length,21);assert.match(html,/data-workbench\.html/);assert.match(html,/21 practical routes/)}
 const category=fs.readFileSync(path.join(ROOT,'categories/algorithms-and-computer-science.html'),'utf8');assert.match(category,/\.\.\/guides\/data-workbench\.html/);
});
