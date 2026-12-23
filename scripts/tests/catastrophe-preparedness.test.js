'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) {
  try { ({ JSDOM } = require('jsdom')); }
  catch (_) { JSDOM = null; }
}

const ROOT = path.join(__dirname, '..', '..');
const TOOLS = [
  ['ready-earthquake-household-planner', 'ready-earthquake'],
  ['ready-flood-evacuation-planner', 'ready-flood'],
  ['ready-tsunami-evacuation-planner', 'ready-tsunami'],
  ['ready-wildfire-smoke-planner', 'ready-smoke'],
  ['ready-volcanic-ash-planner', 'ready-ash'],
  ['ready-pandemic-household-planner', 'ready-pandemic'],
  ['ready-food-stock-rotation-planner', 'ready-food'],
  ['ready-solar-storm-comms-planner', 'ready-solar'],
  ['ready-cyber-recovery-planner', 'ready-cyber'],
  ['ready-severe-storm-household-planner', 'ready-storm'],
];
const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);

async function mount(slug) {
  const prefix = TOOLS.find(tool => tool[0] === slug)[1];
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8'), {
    runScripts: 'dangerously', pretendToBeVisual: true,
    url: 'https://tools.example.test/tool.html',
  });
  if (dom.window.document.readyState !== 'complete') {
    await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
  }
  await new Promise(resolve => setTimeout(resolve, 10));
  const d = dom.window.document;
  const root = d.getElementById(prefix + '-root');
  assert.ok(root, slug + ' root mounts');
  assert.equal(root.getAttribute('data-ready'), 'true', slug + ' initialises');
  return {
    dom, d, prefix,
    set(name, value) {
      const element = d.getElementById(prefix + '-' + name);
      assert.ok(element, 'missing field ' + prefix + '-' + name);
      element.value = String(value);
      element.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      element.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    },
    click(name) {
      const element = d.getElementById(prefix + '-' + name);
      assert.ok(element, 'missing control ' + prefix + '-' + name);
      element.click();
    },
    text(name) {
      const element = d.getElementById(prefix + '-' + name);
      assert.ok(element, 'missing output ' + prefix + '-' + name);
      return element.textContent;
    },
    close() { dom.window.close(); },
  };
}

function assertCleanResult(t) {
  for (const name of ['comparison-output', 'plan-output', 'drill-output']) {
    const value = t.text(name);
    assert.ok(value.trim().length > 0, t.prefix + ' ' + name + ' is populated');
    assert.doesNotMatch(value, /\bNaN\b|\bundefined\b/, t.prefix + ' ' + name + ' has no invalid arithmetic');
  }
}

test('the catastrophe batch is exactly ten registered readiness tools, separate from 5D Futures Lab', () => {
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards', 'cards.json'), 'utf8'));
  const found = cards.filter(card => TOOLS.some(tool => tool[0] === card.name));
  assert.equal(found.length, 10);
  assert.ok(found.every(card => card.category === 'Survival & Emergency Readiness'));
  assert.ok(found.every(card => card.added === '2026-12-19'));
  assert.equal(cards.filter(card => card.category === '5D Futures Lab').length, 10);
  for (const [slug] of TOOLS) {
    const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
    assert.doesNotMatch(html.replace(/<script\b[\s\S]*?<\/script>/gi, ''), /<!doctype\b|<html\b|<head\b|<body\b/i);
    assert.match(html, /Next-ten-years planning horizon/);
    assert.match(html, /Sources, assumptions &amp; limits/);
    assert.match(html, /ready-check/);
    assert.match(html, /Run tabletop drill/);
    assert.doesNotMatch(html, /<script[^>]+src\s*=|\bfetch\s*\(|XMLHttpRequest|sendBeacon/i);
  }
});

browserTest('all ten tools calculate, build a plan and produce a tabletop drill', async () => {
  for (const [slug] of TOOLS) {
    const t = await mount(slug);
    try {
      t.click('compare');
      assert.match(t.text('comparison-output'), /BASE SCENARIO/);
      assert.match(t.text('comparison-output'), /PREPARED SCENARIO/);
      t.click('build');
      assert.match(t.text('plan-output'), /LOCAL CHECKLIST/);
      t.click('drill');
      assert.match(t.text('drill-output'), /TABLETOP DRILL/);
      assert.match(t.text('drill-output'), /PAPER EXERCISE/);
      assert.match(t.text('drill-output'), /never delay evacuation/);
      assertCleanResult(t);
    } finally { t.close(); }
  }
});

browserTest('household supply comparisons use the entered people, days, allowances and reserve', async () => {
  const t = await mount('ready-earthquake-household-planner');
  try {
    for (const [name, value] of Object.entries({ people: 2, days: 2, water: 4, portions: 2, buffer: 50 })) t.set(name, value);
    t.click('compare');
    assert.match(t.text('comparison-output'), /Water at your chosen allowance: 16 L/);
    assert.match(t.text('comparison-output'), /Food portions at your chosen rate: 8/);
    assert.match(t.text('comparison-output'), /Water with your reserve: 24 L/);
    assert.match(t.text('comparison-output'), /Food portions with your reserve: 12/);
    t.set('assisted', 3);
    t.click('compare');
    assert.match(t.text('status'), /cannot exceed household size/);
    assert.equal(t.text('comparison-output'), '');
  } finally { t.close(); }
});

browserTest('flood and tsunami route arithmetic never becomes evacuation advice', async () => {
  const flood = await mount('ready-flood-evacuation-planner');
  try {
    flood.set('distance', 1000); flood.set('speed', 100);
    flood.click('compare');
    assert.match(flood.text('comparison-output'), /Map-route walking comparison only \(not evacuation guidance\): 10 min/);
    assert.match(flood.text('comparison-output'), /Slower arithmetic comparison \(80% speed; not evacuation guidance\): 12.5 min/);
    flood.click('build');
    assert.match(flood.text('plan-output'), /never use them to delay evacuation/);
  } finally { flood.close(); }
  const tsunami = await mount('ready-tsunami-evacuation-planner');
  try {
    tsunami.set('distance', 1000); tsunami.set('speed', 100);
    tsunami.click('compare');
    assert.match(tsunami.text('comparison-output'), /Arithmetic route comparison only — NOT an evacuation time: 10 min/);
    assert.match(tsunami.text('comparison-output'), /not evacuation times or safety guarantees/);
    tsunami.click('build');
    assert.match(tsunami.text('plan-output'), /Do not wait for this estimate/);
  } finally { tsunami.close(); }
});

browserTest('smoke CADR follows the EPA two-thirds room-area rule and flags high ceilings', async () => {
  const t = await mount('ready-wildfire-smoke-planner');
  try {
    t.set('roomL', 4); t.set('roomW', 4); t.set('ceiling', 2.5);
    t.set('people', 4); t.set('trips', 1); t.set('days', 5); t.set('buffer', 20);
    t.click('compare');
    assert.match(t.text('comparison-output'), /Cleaner-air room floor area: 16 m²/);
    assert.match(t.text('comparison-output'), /Tobacco-smoke CADR target \(room-area basis\): 114.81 cfm/);
    assert.match(t.text('comparison-output'), /Respirators with your reserve: 24/);
    t.set('ceiling', 3); t.click('build');
    assert.match(t.text('plan-output'), /above 8 ft.*larger-rated cleaner/);
    assert.match(t.text('plan-output'), /one-per-trip planning count, not a reuse or fit recommendation/);
  } finally { t.close(); }
});

browserTest('ash estimates are scenario arithmetic and never certify a roof', async () => {
  const t = await mount('ready-volcanic-ash-planner');
  try {
    assert.equal(t.d.getElementById('ready-ash-roofSafe'), null);
    t.set('roofL', 8); t.set('roofW', 6); t.set('depth', 20); t.set('density', 1000); t.set('waterAdded', 100);
    t.click('compare');
    assert.match(t.text('comparison-output'), /Roof plan area: 48 m²/);
    assert.match(t.text('comparison-output'), /Ash volume at entered depth: 0.96 m³/);
    assert.match(t.text('comparison-output'), /Estimated ash mass at entered density: 960 kg/);
    assert.match(t.text('comparison-output'), /Ash plus entered water mass: 1,060 kg/);
    assert.match(t.text('comparison-output'), /not a structural load rating/);
    t.click('build');
    assert.match(t.text('plan-output'), /Do not go on the roof/);
    assert.match(t.text('plan-output'), /does not assess roof safety or ash load/);
  } finally { t.close(); }
});

browserTest('pandemic, food and severe-storm plans use household inputs without disease-specific directives', async () => {
  const pandemic = await mount('ready-pandemic-household-planner');
  try {
    pandemic.click('compare');
    assert.match(pandemic.text('comparison-output'), /Water at your chosen allowance: 168 L/);
    assert.match(pandemic.text('comparison-output'), /Water with your reserve: 201.6 L/);
    pandemic.click('build');
    assert.match(pandemic.text('plan-output'), /current local public-health guidance/);
    assert.doesNotMatch(pandemic.text('plan-output'), /quarantine for 14 days|isolate for 14 days/i);
  } finally { pandemic.close(); }

  const food = await mount('ready-food-stock-rotation-planner');
  try {
    food.click('compare');
    assert.match(food.text('comparison-output'), /Target energy at your entered rate: 112,000 kcal/);
    assert.match(food.text('comparison-output'), /Packages required at entered package size: 224/);
    assert.match(food.text('comparison-output'), /Packages with your reserve: 269/);
    food.set('onHand', 300); food.click('compare');
    assert.match(food.text('comparison-output'), /Surplus above this scenario: 31/);
  } finally { food.close(); }

  const storm = await mount('ready-severe-storm-household-planner');
  try {
    storm.set('shelter', 'no'); storm.click('compare');
    assert.match(storm.text('comparison-output'), /No suitable interior room is identified/);
    storm.click('build');
    assert.match(storm.text('plan-output'), /official public shelter if directed/);
  } finally { storm.close(); }
});

browserTest('solar and cyber tools calculate budgets and gaps while rejecting inconsistent targets', async () => {
  const solar = await mount('ready-solar-storm-comms-planner');
  try {
    solar.set('battery', 100); solar.click('compare');
    assert.match(solar.text('comparison-output'), /Charging demand at entered assumptions: 240 Wh/);
    assert.match(solar.text('comparison-output'), /Demand with your reserve: 288 Wh/);
    assert.match(solar.text('comparison-output'), /Battery shortfall with your reserve: 188 Wh/);
  } finally { solar.close(); }

  const cyber = await mount('ready-cyber-recovery-planner');
  try {
    cyber.click('compare');
    assert.match(cyber.text('comparison-output'), /Accounts without MFA at current coverage: 5/);
    assert.match(cyber.text('comparison-output'), /Accounts without MFA at your target coverage: 0/);
    cyber.set('targetMfa', 80); cyber.click('compare');
    assert.match(cyber.text('comparison-output'), /Accounts without MFA at your target coverage: 2/);
    cyber.set('targetMfa', 40); cyber.click('compare');
    assert.match(cyber.text('status'), /cannot be lower/);
    cyber.set('targetMfa', 100); cyber.set('offline', 'tested'); cyber.click('build');
    assert.match(cyber.text('plan-output'), /offline procedures are marked tested/);
    assert.doesNotMatch(cyber.text('plan-output'), /password:|account name:/i);
  } finally { cyber.close(); }
});

browserTest('checklists, reset and downloads retain a local, reviewable plan', async () => {
  const t = await mount('ready-earthquake-household-planner');
  const downloads = [];
  const blobs = [];
  try {
    t.dom.window.URL.createObjectURL = blob => { blobs.push(blob); return 'blob:local-plan'; };
    t.dom.window.URL.revokeObjectURL = () => {};
    t.dom.window.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
    const first = t.d.getElementById('ready-earthquake-check-0');
    const second = t.d.getElementById('ready-earthquake-check-1');
    first.checked = true; first.dispatchEvent(new t.dom.window.Event('change', { bubbles: true }));
    second.checked = true; second.dispatchEvent(new t.dom.window.Event('change', { bubbles: true }));
    assert.match(t.text('check-status'), /2 of 5 checklist items complete/);
    t.click('download');
    assert.deepEqual(downloads, ['ready-earthquake-household-planner-plan.txt']);
    assert.equal(blobs.length, 1);
    assert.match(t.text('plan-output'), /\[x\] Secured heavy furniture/);
    assert.match(t.text('plan-output'), /\[ \] Family meeting place/);
    t.click('reset-checks');
    assert.match(t.text('check-status'), /0 of 5 checklist items complete/);
    assert.equal(t.text('drill-output'), '');
  } finally { t.close(); }
});
