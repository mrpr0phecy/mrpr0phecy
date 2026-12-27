'use strict';
// Behavioral coverage for the ten world-wonder visualizations added 2026-12-19.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom is not installed (see AGENTS.md §2)';

function mount(slug) {
  const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
    runScripts: 'outside-only', pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/tool.html',
  });
  const { window } = dom, document = window.document;
  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  scripts.forEach(script => script.remove());
  const wrapper = document.createElement('div');
  while (parsed.body.firstChild) wrapper.appendChild(parsed.body.firstChild);
  document.getElementById('host').appendChild(wrapper);
  scripts.forEach(script => window.eval(script.textContent));
  document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return {
    dom, window, document,
    $: id => document.getElementById(slug + '-' + id),
    set(id, value) {
      const el = document.getElementById(slug + '-' + id);
      assert.ok(el, 'missing control ' + slug + '-' + id);
      el.value = String(value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    click(id) { document.getElementById(slug + '-' + id).click(); },
    text(id) { return document.getElementById(slug + '-' + id).textContent; },
  };
}
function close(t) { t.dom.window.close(); }

test('earth orbiter changes seasonal daylight and resets to the equinox', { skip }, () => {
  const t = mount('earth-day-night-orbiter');
  t.set('place', 'reykjavik'); t.set('date', '2026-06-21'); t.set('time', '12:00');
  const summer = parseFloat(t.text('daylight'));
  t.set('date', '2026-12-21');
  const winter = parseFloat(t.text('daylight'));
  assert.ok(summer > winter, 'Reykjavík has longer summer daylight');
  t.set('place', 'quito'); t.set('date', '2026-03-20');
  assert.match(t.text('daylight'), /^12\.\d h$/);
  t.click('reset');
  assert.equal(t.$('date').value, '2026-03-20');
  assert.match(t.text('status'), /Luton/);
  close(t);
});

test('cosmic zoom reaches both human scale and the observable universe', { skip }, () => {
  const t = mount('cosmic-distance-zoom');
  t.set('range', 0);
  assert.match(t.text('nearest'), /fingertip/i);
  t.set('milestone', 'universe');
  assert.match(t.text('nearest'), /Observable universe/);
  assert.match(t.text('distance'), /93 billion light-years/);
  t.click('reset');
  assert.equal(t.$('range').value, '58');
  close(t);
});

test('deep-sea lens calculates pressure and jumps between ocean zones', { skip }, () => {
  const t = mount('deep-sea-pressure-lens');
  t.set('depth', 10000);
  assert.match(t.text('pressure'), /100\.\d MPa/);
  assert.match(t.text('zone'), /Trench/);
  t.click('sunlight');
  assert.equal(t.$('depth').value, '200');
  assert.match(t.text('zone'), /Sunlight/);
  close(t);
});

test('urban heat lab responds to cooling design choices', { skip }, () => {
  const t = mount('urban-heat-island-lab');
  const before = parseFloat(t.text('temperature'));
  t.set('vegetation', 90);
  const after = parseFloat(t.text('temperature'));
  assert.ok(after < before, 'more canopy lowers the illustrative temperature');
  t.click('cool');
  assert.match(t.text('status'), /canopy 85%/);
  close(t);
});

test('river studio creates an oxbow only in the cutoff scenario', { skip }, () => {
  const t = mount('river-oxbow-studio');
  assert.match(t.text('outcome'), /Meander bend/);
  t.click('cutoff-button');
  assert.match(t.text('outcome'), /Oxbow cutoff/);
  assert.equal(t.$('oxbow').getAttribute('opacity'), '0.9');
  t.click('reset');
  assert.match(t.text('outcome'), /Meander bend/);
  close(t);
});

test('mycelium explorer inspects nodes and responds to rain', { skip }, () => {
  const t = mount('mycelium-network-explorer');
  t.set('focus', 4);
  assert.match(t.text('selected'), /Soil organic matter/);
  assert.match(t.text('selected'), /connection/);
  t.click('rain');
  assert.match(t.text('status'), /well-connected/);
  close(t);
});

test('coral lab distinguishes a heatwave from a mild scenario', { skip }, () => {
  const t = mount('coral-bleaching-scenario-lab');
  t.click('heatwave');
  assert.match(t.text('risk'), /Severe bleaching risk/);
  assert.match(t.text('appearance'), /Bleached/);
  t.click('mild');
  assert.match(t.text('risk'), /Lower stress/);
  close(t);
});

test('language constellation changes families and cycles branches', { skip }, () => {
  const t = mount('language-family-constellation');
  t.set('family', 'sino');
  assert.match(t.text('name'), /Sino-Tibetan/);
  assert.match(t.dom.window.document.getElementById('language-family-constellation-nodes').textContent, /Tibeto-Burman/);
  const before = t.text('name');
  t.click('next');
  assert.notEqual(t.text('name'), before);
  close(t);
});

test('microbiome dish favors acidophiles at low pH and fast growers at neutral pH', { skip }, () => {
  const t = mount('microbiome-petri-lab');
  t.set('ph', 3);
  assert.match(t.text('dominant'), /Acidophiles/);
  t.set('ph', 7);
  assert.match(t.text('dominant'), /Fast growers/);
  t.click('neutral');
  assert.equal(t.$('ph').value, '7');
  close(t);
});

test('ocean conveyor compares cold salty and warm fresh water density', { skip }, () => {
  const t = mount('ocean-current-conveyor');
  t.click('cold');
  const cold = parseFloat(t.text('density'));
  assert.match(t.text('mode'), /Deep-water formation/);
  t.click('warm');
  const warm = parseFloat(t.text('density'));
  assert.ok(warm < cold, 'warm fresh water is less dense in the model');
  assert.match(t.text('mode'), /Surface flow/);
  close(t);
});
