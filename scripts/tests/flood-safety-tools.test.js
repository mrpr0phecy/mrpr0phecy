#!/usr/bin/env node
'use strict';
// Behaviour tests for the ten offline flood-safety decision cards.
// Run with: node --test scripts/tests/flood-safety-tools.test.js
// jsdom is installed outside the repository (AGENTS.md §2).
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
const CARDS = path.join(ROOT, 'cards');
let JSDOM;
try {
  ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom'));
} catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (e) {
    console.log('NOTE: jsdom not installed — flood-safety tests skipped');
    process.exit(0);
  }
}

const SLUGS = [
  'flood-immediate-risk-check',
  'flood-evacuation-route-check',
  'flood-supply-planner',
  'flood-contact-tree',
  'flood-water-safety-check',
  'flood-utility-hazard-check',
  'flood-access-needs-planner',
  'flood-headcount-planner',
  'flood-damage-evidence-log',
  'flood-return-home-check',
];

function mount(slug) {
  const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="grid"></div></body></html>', {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/',
    beforeParse(window) {
      window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      window.navigator.clipboard = { writeText: () => Promise.resolve() };
    },
  });
  const { window } = dom;
  const doc = window.document;
  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  scripts.forEach(s => s.remove());
  const wrapper = doc.createElement('div');
  wrapper.innerHTML = parsed.body.innerHTML;
  doc.getElementById('grid').appendChild(wrapper);
  for (const s of scripts) window.eval(s.textContent);
  return {
    window,
    doc,
    close() { window.close(); },
    $(id) { return doc.getElementById(slug + '-' + id); },
    raw(id) { return (this.$(id).textContent || '').trim(); },
    text(id) { return this.raw(id).replace(/\s+/g, ' '); },
    set(id, value) {
      const el = this.$(id);
      el.value = String(value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    check(id, checked = true) {
      const el = this.$(id);
      el.checked = checked;
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    click(id) { this.$(id).click(); },
  };
}

test('all ten cards initialise offline and produce an initial decision', () => {
  for (const slug of SLUGS) {
    const t = mount(slug);
    assert.ok(t.doc.getElementById(slug + '-root').getAttribute('data-ready'));
    assert.ok(t.raw('OUT').length > 0, slug + ' did not initialise');
    t.close();
  }
});

test('immediate-risk check escalates danger and never calls no input safe', () => {
  const t = mount('flood-immediate-risk-check');
  assert.match(t.raw('OUT'), /NOT a safety clearance/);
  t.check('TRAPPED'); t.set('EMERGENCY', '999'); t.click('BUILD');
  assert.match(t.raw('OUT'), /URGENT/);
  assert.match(t.raw('OUT'), /Call 999 now/);
  assert.match(t.raw('OUT'), /do not wait/);
  t.check('MISSING'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Do not search alone/);
  t.close();
});

test('route check fails closed for moving water and unknown conditions', () => {
  const t = mount('flood-evacuation-route-check');
  t.set('ROUTE', 'yes'); t.set('FLOW', 'no'); t.set('CLOSED', 'no'); t.set('EVAC', 'no');
  t.click('BUILD');
  assert.match(t.raw('OUT'), /not a safety guarantee/);
  t.set('FLOW', 'yes'); t.click('BUILD');
  assert.match(t.raw('OUT'), /DO NOT USE THIS ROUTE/);
  assert.match(t.raw('OUT'), /Never drive through floodwater/);
  t.set('FLOW', 'unknown'); t.click('BUILD');
  assert.match(t.raw('OUT'), /DO NOT USE THIS ROUTE/);
  t.close();
});

test('supply planner calculates person-days and rejects invalid quantities', () => {
  const t = mount('flood-supply-planner');
  t.set('PEOPLE', '2'); t.set('DAYS', '3'); t.set('LITRES', '4');
  t.check('BABY'); t.check('MEDS'); t.check('POWER'); t.click('BUILD');
  assert.match(t.raw('OUT'), /24\.0 litres total/);
  assert.match(t.raw('OUT'), /6 person-day portions/);
  assert.match(t.raw('OUT'), /Infant/);
  assert.match(t.raw('OUT'), /Never run a petrol generator indoors/);
  t.set('LITRES', 'not-a-number'); t.click('BUILD');
  assert.match(t.text('STATUS'), /0\.5 to 20/);
  t.set('LITRES', '4'); t.set('PEOPLE', '2.5'); t.click('BUILD');
  assert.match(t.text('STATUS'), /whole people/);
  t.close();
});

test('contact tree keeps an out-of-area route and warns about sensitive details', () => {
  const t = mount('flood-contact-tree');
  t.set('NEARBY', 'Alex'); t.set('FARAWAY', 'Sam');
  t.set('MEETING', 'Community hall'); t.set('CHECKIN', '18:00');
  t.set('PHONE', 'text'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Out-of-area contact: Sam/);
  assert.match(t.raw('OUT'), /send one short text/);
  assert.match(t.raw('OUT'), /Do not include sensitive medical details/);
  t.close();
});

test('water check rejects floodwater and chemical contamination', () => {
  const t = mount('flood-water-safety-check');
  t.set('SOURCE', 'flood'); t.click('BUILD');
  assert.match(t.raw('OUT'), /DO NOT DRINK THIS WATER/);
  t.set('SOURCE', 'tap'); t.check('CHEMICAL'); t.click('BUILD');
  assert.match(t.raw('OUT'), /boiling does not make it safe/);
  t.set('SOURCE', 'sealed'); t.check('CHEMICAL', false); t.click('BUILD');
  assert.match(t.raw('OUT'), /Sealed bottled water/);
  assert.match(t.raw('OUT'), /container is intact/);
  t.close();
});

test('utility check keeps people away from gas, electrics and generators', () => {
  const t = mount('flood-utility-hazard-check');
  t.check('GAS_SMELL'); t.set('GAS_NUMBER', '0800 111 999'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Leave the area if safe/);
  assert.match(t.raw('OUT'), /0800 111 999/);
  assert.match(t.raw('OUT'), /Never enter floodwater/);
  t.check('GAS_SMELL', false); t.check('GENERATOR'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Never use a petrol generator indoors or in a garage/);
  t.close();
});

test('access planner communicates needs without changing care', () => {
  const t = mount('flood-access-needs-planner');
  t.set('MOBILITY', 'unable'); t.set('TRANSPORT', 'unknown');
  t.check('EQUIPMENT'); t.check('MEDICATION'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Do not attempt to carry someone through floodwater/);
  assert.match(t.raw('OUT'), /Powered equipment/);
  assert.match(t.raw('OUT'), /Do not stop or change a dose/);
  assert.match(t.raw('OUT'), /does not replace a care plan/);
  t.close();
});

test('headcount planner calculates missing people and rejects inconsistent counts', () => {
  const t = mount('flood-headcount-planner');
  t.set('GROUP', '4'); t.set('ACCOUNTED', '2'); t.set('LAST', 'North door, 16:00'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Unaccounted for: 2/);
  assert.match(t.raw('OUT'), /URGENT: tell emergency services immediately/);
  assert.match(t.raw('OUT'), /North door, 16:00/);
  t.set('ACCOUNTED', '5'); t.click('BUILD');
  assert.match(t.text('STATUS'), /cannot exceed/);
  t.set('ACCOUNTED', '4'); t.click('BUILD');
  assert.match(t.raw('OUT'), /NOT a safety clearance/);
  t.close();
});

test('damage log preserves entered text as text and keeps return safety warning', () => {
  const t = mount('flood-damage-evidence-log');
  t.set('DATE', '23 December 2026, 16:00'); t.set('DAMAGE', '<b>not markup</b> — water at skirting');
  t.set('PHOTOS', 'safe-view-01.jpg'); t.set('INSURER', 'Claim reference'); t.click('BUILD');
  assert.match(t.raw('OUT'), /<b>not markup<\/b>/);
  assert.strictEqual(t.$('OUT').querySelector('b'), null);
  assert.match(t.raw('OUT'), /Do not return until officials say it is safe/);
  t.close();
});

test('return check requires every confirmation and still disclaims clearance', () => {
  const t = mount('flood-return-home-check');
  assert.match(t.raw('OUT'), /DO NOT RETURN YET/);
  ['CLEARANCE', 'UTILITIES', 'STRUCTURE', 'CONTAMINATION', 'WATER_DOWN'].forEach(id => t.check(id));
  t.click('BUILD');
  assert.match(t.raw('OUT'), /Checklist complete — this is NOT a safety clearance/);
  assert.match(t.raw('OUT'), /Return only if officials say it is safe/);
  t.close();
});

test('copy uses the current output and reports clipboard success', async () => {
  const t = mount('flood-supply-planner');
  let copied = '';
  t.window.navigator.clipboard = { writeText: text => { copied = text; return Promise.resolve(); } };
  t.click('COPY');
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.match(copied, /FLOOD SUPPLY PLAN/);
  assert.match(t.text('STATUS'), /Copied/);
  t.close();
});
