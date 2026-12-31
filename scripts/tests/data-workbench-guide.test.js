'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'../..');
test('data-workbench guide is a real wayfinding path with valid local tool links',()=>{
 const rel='guides/data-workbench.html',html=fs.readFileSync(path.join(ROOT,rel),'utf8');
 const hrefs=[...html.matchAll(/href="([^"]+)"/g)].map(x=>x[1]);
 const curated=html.split('<!-- DATA-WORKBENCH-INDEX:START -->')[0];
 const tools=[...curated.matchAll(/href="(\.\.\/tool\/[^"]+)"/g)].map(x=>x[1]);
 assert.ok(tools.length>=25,'guide points to substantial curated task routes');
 assert.equal(new Set(tools).size,tools.length,'curated tools should not repeat');
 const directory=html.split('<!-- DATA-WORKBENCH-INDEX:START -->')[1]?.split('<!-- DATA-WORKBENCH-INDEX:END -->')[0];
 assert.ok(directory,'generated directory is present');
 const indexed=[...directory.matchAll(/href="\.\.\/tool\/([a-z0-9-]+)\.html"/g)].map(x=>x[1]+'.html');
 assert.equal(indexed.length,79,'all workbenches are listed once in the directory');
 assert.equal(new Set(indexed).size,79);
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
 const guide=fs.readFileSync(path.join(ROOT,'guides/data-workbench.html'),'utf8');
 const directory=guide.split('<!-- DATA-WORKBENCH-INDEX:START -->')[1]?.split('<!-- DATA-WORKBENCH-INDEX:END -->')[0];
 const indexed=[...directory.matchAll(/href="\.\.\/tool\/([a-z0-9-]+\.html)"/g)].map(x=>x[1]);
 assert.deepEqual(new Set(indexed),known,'directory exactly matches the generated workbenches');
 const examples={'csv-duplicate-key-audit.html':'prepare','inner-join-csv.html':'combine',
  'csv-numeric-summary.html':'summarise','time-series-missing-date-audit.html':'time',
  'time-series-moving-mean-forecast.html':'forecast'};
 const stages=new Map();
 for(const name of workbenches){
  const card=fs.readFileSync(path.join(ROOT,'cards',name),'utf8');
  const page=fs.readFileSync(path.join(ROOT,'tool',name),'utf8');
  const anchors=[card,page].map(markup=>[...markup.matchAll(/<a href="\/guides\/data-workbench\.html#([a-z]+)">Follow the CSV workflow: ([^<]+)<\/a>/g)]);
  for(const matches of anchors)assert.equal(matches.length,1,name+': exactly one contextual guide link');
  const stage=anchors[0][0][1];
  assert.equal(anchors[1][0][1],stage,name+': both routes agree');
  assert.match(guide,new RegExp('id="'+stage+'"'),name+': guide anchor resolves');
  assert.equal(stage,examples[name]||stage,name+': task-specific link');
  stages.set(stage,(stages.get(stage)||0)+1);
  const rail=page.split('<section class="tp-rel"')[1]?.split('</section>')[0];
  assert.ok(rail,name+': related-tools rail exists');
  const links=[...rail.matchAll(/class="tp-g" href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(links.length,8,name+': eight related tools');
  assert.equal(new Set(links).size,8,name+': distinct recommendations');
  for(const href of links)assert.ok(known.has(href),name+': related link '+href+' is a data workbench');
 }
 assert.deepEqual(Object.fromEntries(stages),{prepare:21,combine:9,summarise:16,time:28,forecast:5});
 for(const name of ['bmi.html','unit-converter.html']){
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT,'tool',name),'utf8'),/Follow the CSV data workflow/,name);
 }
});
test('both guide directories and generated category hero surface the route',()=>{
 for(const rel of ['guides.html','guides/index.html']){const html=fs.readFileSync(path.join(ROOT,rel),'utf8');assert.equal((html.match(/class="gcard"/g)||[]).length,21);assert.match(html,/data-workbench\.html/);assert.match(html,/21 practical routes/)}
 const category=fs.readFileSync(path.join(ROOT,'categories/algorithms-and-computer-science.html'),'utf8');assert.match(category,/\.\.\/guides\/data-workbench\.html/);
});
