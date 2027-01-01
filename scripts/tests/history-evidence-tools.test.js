const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom unavailable';
const slugs = [
  'history-photograph-evidence-lab','history-map-comparison-lab','history-newspaper-claim-lab',
  'history-letter-context-lab','history-speech-rhetoric-lab','history-object-context-lab',
  'history-account-corroboration-lab','history-chronology-range-lab','history-period-boundary-lab',
  'history-census-category-comparator','history-oral-interview-prompts'
];
function mount(slug) {
  const html = fs.readFileSync(path.join(__dirname, '../../cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><div id="slot"></div>', { url:'https://example.test/', runScripts:'outside-only' });
  const d = dom.window.document;
  d.getElementById('slot').innerHTML = html;
  dom.window.eval(d.querySelector('#' + slug + '-root script').textContent);
  return { dom, d, at: id => d.getElementById(slug + '-' + id) };
}
function set(el, value) {
  el.value = value;
  el.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles:true }));
}
for (const slug of slugs) test(`${slug}: required fields, output and clear work`, { skip }, () => {
  const { dom, d, at } = mount(slug);
  assert.equal(at('copy').disabled, true);
  d.querySelectorAll('#' + slug + '-root [required]').forEach(el => set(el, el.type === 'number' ? '1' : 'Test source'));
  assert.equal(at('copy').disabled, false, at('status').textContent);
  assert.match(at('report').textContent, /Research worksheet/);
  assert.match(at('report').textContent, /Method starting point/);
  at('clear').click();
  assert.equal(at('copy').disabled, true);
  dom.window.close();
});
test('dates cross BCE/CE correctly without year zero; invalid ranges rejected', { skip }, () => {
  const { dom, at } = mount('history-chronology-range-lab');
  for (const k of ['a','b','c']) { set(at(k+'-name'), k); set(at(k+'-start'), '1'); set(at(k+'-end'), '1'); }
  set(at('a-start-era'), 'BCE'); set(at('a-end-era'), 'BCE');
  set(at('b-start-era'), 'CE'); set(at('b-end-era'), 'CE');
  set(at('c-start-era'), 'CE'); set(at('c-end-era'), 'CE');
  assert.match(at('report').textContent, /a \/ b: no range overlap; 0 whole calendar year/);
  assert.doesNotMatch(at('report').textContent, /0 CE|0 BCE/);
  set(at('b-start'), '0');
  assert.equal(at('copy').disabled, true);
  assert.match(at('status').textContent, /valid start and end/);
  dom.window.close();
});
test('census only computes a raw difference when user category labels agree', { skip }, () => {
  const { dom, at } = mount('history-census-category-comparator');
  for (const k of ['record-a','record-b']) set(at(k), 'Archive table');
  set(at('category-a'), 'Households'); set(at('category-b'), 'Persons');
  set(at('earlier'), '10'); set(at('later'), '15');
  assert.match(at('report').textContent, /No difference calculated/);
  set(at('category-b'), 'Households');
  assert.match(at('report').textContent, /difference of entered counts: 5/);
  set(at('earlier'), '-1');
  assert.equal(at('copy').disabled, true);
  dom.window.close();
});
test('untrusted source text cannot create markup and oral worksheet never grants release', { skip }, () => {
  const { dom, at, d } = mount('history-oral-interview-prompts');
  set(at('topic'), '<img src=x onerror=alert(1)>');
  assert.equal(d.querySelector('#history-oral-interview-prompts-report img'), null);
  assert.match(at('report').textContent, /<img src=x/);
  assert.match(at('report').textContent, /not a release or permission to publish/);
  dom.window.close();
});
