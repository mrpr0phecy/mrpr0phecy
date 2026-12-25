'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const slug='ancient-worlds-timeline-and-evidence-atlas';
test('visual ancient-worlds atlas is registered with a source-backed timeline and accessible controls',()=>{
  const cards=JSON.parse(fs.readFileSync(path.join(root,'cards/cards.json'),'utf8'));
  const card=fs.readFileSync(path.join(root,`cards/${slug}.html`),'utf8');
  const page=fs.readFileSync(path.join(root,`tool/${slug}.html`),'utf8');
  const spec=JSON.parse(fs.readFileSync(path.join(root,`api/tools/${slug}.json`),'utf8'));
  const match=card.match(/data-worlds="([^"]+)"/);
  assert.ok(match,'has embedded dataset');
  const entries=JSON.parse(match[1].replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>'));
  assert.equal(entries.length,30);
  assert.ok(entries.some(x=>x.name==='Jōmon'&&x.from===-13000));
  assert.ok(entries.every(x=>x.from<x.to&&/^https:\/\//.test(x.source)));
  assert.ok(cards.some(x=>x.name===slug&&x.category==='Museum & Collection'));
  assert.match(card,/aria-live="polite"/);assert.match(card,/role="group"/);assert.match(card,/Approximate spans/);
  assert.ok(page.includes('data-world-atlas'));
  assert.ok(spec.inputs.length&&spec.sources.length);
});
test('atlas renders chart rows with keyboard selection and an accessible list alternative',()=>{
  const engine=fs.readFileSync(path.join(root,'scripts/ancient-worlds-atlas-engine.js'),'utf8');
  assert.match(engine,/tabindex:0/);assert.match(engine,/ev\.key==='Enter'/);assert.match(engine,/ev\.key===' '/);
  assert.match(engine,/data-world-list/);assert.match(engine,/Approximate/);
});
