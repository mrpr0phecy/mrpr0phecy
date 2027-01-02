'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let JSDOM;try{({JSDOM}=require('/tmp/tenv/node_modules/jsdom'))}catch(_){try{({JSDOM}=require('jsdom'))}catch(_){}}
const root=path.resolve(__dirname,'../..');
const fear=['spider-fear-distance-ladder','flight-fear-journey-script','heights-safe-ground-plan','needle-visit-communication-plan','public-speaking-small-rehearsal','enclosed-space-choice-card','crowd-anxiety-access-plan','storm-fear-facts-and-shelter','darkness-evening-comfort-routine','germ-worry-hygiene-boundary'];
const wild=['wilderness-trip-ten-essentials','wilderness-lost-stop-assess','wilderness-shelter-site-selector','wilderness-water-treatment-choice','wilderness-cold-wet-response','wilderness-heat-illness-triage','wilderness-lightning-shelter-decision','wilderness-rescue-contact-signal','wilderness-river-flood-stop','wilderness-wildlife-distance-plan'];
const read=s=>fs.readFileSync(path.join(root,'cards',s+'.html'),'utf8');
function mount(slug){const dom=new JSDOM('<div id="slot"></div>',{url:'https://example.test/',runScripts:'outside-only'});const d=dom.window.document;d.querySelector('#slot').innerHTML=read(slug);const script=d.querySelector('script');Object.defineProperty(d,'currentScript',{configurable:true,get:()=>script});dom.window.eval(script.textContent);delete d.currentScript;const card=d.querySelector('.field-guide');return {dom,card};}
test('twenty unique offline source-linked cards are catalogued and published',()=>{
 const catalogue=JSON.parse(fs.readFileSync(path.join(root,'cards/cards.json')));
 assert.equal(new Set([...fear,...wild]).size,20);
 for(const [group,slugs,category] of [['fear',fear,'Wellbeing & Community'],['wilderness',wild,'Survival & Emergency Readiness']]) for(const slug of slugs){
  const source=read(slug),entry=catalogue.find(c=>c.name===slug);
  assert.equal(entry?.category,category,slug);
  assert(source.includes(`data-field-guide="${group}"`),slug);
  assert.equal((source.match(/target="_blank"/g)||[]).length,(source.match(/rel="noopener noreferrer"/g)||[]).length,slug);
  assert(!/\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage)\s*\(/.test(source),slug);
  assert(fs.readFileSync(path.join(root,'tool',slug+'.html'),'utf8').includes(`data-field-guide="${group}"`),slug);
  const noJs=new JSDOM(source); const plain=noJs.window.document.querySelector('.field-guide');
  assert.match(plain.querySelector('[data-step]').textContent,/Step 1 of 4/,slug);
  assert.equal(plain.querySelectorAll('[data-reference] article').length,4,slug);
  assert.equal(plain.querySelectorAll('.field-scenario-all p').length,3,slug);
  const data=JSON.parse(plain.dataset.steps);
  assert.equal(data.length,4,slug);
  noJs.window.close();
  assert(data.every(s=>s.guide.length>80&&s.question.length>15),slug);
 }
});
test('navigation, writable notes, reset and boundaries work for every card',{skip:!JSDOM},()=>{
 for(const slug of [...fear,...wild]){
  const {dom,card}=mount(slug);
  assert.equal(card.querySelectorAll('[data-nav] button').length,4,slug);
  assert.equal(card.querySelectorAll('textarea').length,4,slug);
  assert.equal(card.querySelectorAll('[data-case-buttons] button').length,3,slug);
  assert.equal(card.querySelectorAll('[data-reference] article').length,4,slug);
  assert.equal(card.querySelectorAll('[data-print-reference] article').length,4,slug);
  assert.equal(card.querySelectorAll('.field-scenario-all p').length,3,slug);
  const scenario=card.querySelector('[data-case-buttons] button');
  scenario.click();
  assert.equal(scenario.getAttribute('aria-pressed'),'true',slug);
  assert(card.querySelector('[data-case-result]').textContent.length>80,slug);
  card.querySelectorAll('[data-case-buttons] button')[1].click();
  assert.equal(scenario.getAttribute('aria-pressed'),'false',slug);
  assert(card.querySelector('[data-prev]').disabled,slug);
  card.querySelector('[data-next]').click();
  assert.match(card.querySelector('[data-step]').textContent,/Step 2 of 4/,slug);
  card.querySelector('[data-nav] button:last-child').click();
  assert(card.querySelector('[data-next]').disabled,slug);
  card.querySelector('textarea').value='Personal plan';
  card.querySelector('[data-reset]').click();
  assert.equal(card.querySelector('textarea').value,'',slug);
  assert.match(card.querySelector('[data-step]').textContent,/Step 1 of 4/,slug);
  dom.window.close();
 }
});
test('red-flag guidance never proposes unsafe substitutions',()=>{
 assert.match(read('wilderness-lightning-shelter-decision'),/No outdoor position is safe/);
 assert.match(read('wilderness-water-treatment-choice'),/does not make it safe/);
 assert.match(read('wilderness-heat-illness-triage'),/Call local emergency services immediately/);
 assert.match(read('wilderness-lost-stop-assess'),/stay put/i);
 assert.match(read('needle-visit-communication-plan'),/fainted/);
 assert.match(read('germ-worry-hygiene-boundary'),/repeated washing/);
});
