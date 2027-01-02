'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom not installed';
const root = path.join(__dirname, '..', '..');
const vectors = [
  ['blank-line-run-audit', 'a\n\n \nb', '', /From line 2: 2 blank line/],
  ['trailing-space-report', 'x  \ny\t', '', /Line 1: 2 trailing/],
  ['indentation-mix-audit', ' x\n\ty\n \tz', '', /Mixed on same line: 1/],
  ['tab-column-preview', 'abc\tZ', '4', /1: abc Z/],
  ['unicode-normal-form-check', 'é', '', /NFD: different/],
  ['unicode-codepoint-list', '😀', '', /U\+1F600/],
  ['repeated-line-report', 'x\ny\nx', '', /Lines 1, 3: "x"/],
  ['line-set-comparator', 'a\nb', 'b\nc', /Only in first \(1\):\na[\s\S]*Only in second \(1\):\nc/],
  ['line-width-outlier-report', 'abcd\nxy', '3', /Line 1: 4/],
  ['word-token-frequency-report', 'Apple apple Pear', '', /apple: 2/],
  ['json-pointer-lookup', '{"a/b":7}', '/a~1b', /^7$/],
  ['json-record-field-coverage', '[{"a":1},{"b":2}]', '', /a: 1\/2[\s\S]*b: 1\/2/],
  ['json-nesting-depth-report', '{"a":[1]}', '', /Maximum value depth: 2/],
  ['csv-column-order-check', 'a,b\n1,2', 'a\nb', /Exact order matches: true/],
  ['csv-blank-cell-audit', 'a,b\n1,\n2,3', '', /b: 1 blank of 2/],
  ['csv-header-collision-check', 'Name,name\nx,y', '', /"name": columns 1, 2/],
  ['url-query-order-comparator', 'https://example.test/?tag=a&tag=b', 'https://example.test/?tag=b&tag=a', /tag: \["a","b"\] → \["b","a"\]/],
  ['url-repeated-parameter-audit', 'https://example.test/?tag=a&tag=b', '', /tag: \["a","b"\]/],
  ['colon-key-collision-report', 'owner: A\nowner: B', '', /"owner": lines 1, 2/],
  ['path-segment-depth-report', 'a/b/c', '', /Line 1: 3 segments/],
];

function mount(slug) {
  const fragment = fs.readFileSync(path.join(root, 'cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body>' + fragment + '</body></html>',
    { runScripts: 'dangerously', url: 'https://example.test/tool.html' });
  const d = dom.window.document;
  function run(a, b) {
    d.getElementById(slug + '-a').value = a;
    const second = d.getElementById(slug + '-b');
    if (second) second.value = b;
    d.querySelector('#' + slug + '-root form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    return d.getElementById(slug + '-out').textContent;
  }
  return { dom, d, run };
}

test('exactly twenty new text inspection cards have distinct behaviour and metadata', { skip }, () => {
  assert.equal(vectors.length, 20);
  assert.equal(new Set(vectors.map(v => v[0])).size, 20);
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'cards', 'cards.json'), 'utf8'));
  for (const [slug, a, b, expected] of vectors) {
    const card = mount(slug);
    try {
      assert.match(card.run(a, b), expected, slug);
      assert.equal(catalogue.find(entry => entry.name === slug)?.category, 'Algorithms & Computer Science');
      assert.ok(fs.existsSync(path.join(root, 'tool', slug + '.html')), slug + ' full page');
    } finally { card.dom.window.close(); }
  }
});

test('CSV/JSON errors are visible, inputs are never interpreted as HTML, and clear resets output', { skip }, () => {
  const csv = mount('csv-blank-cell-audit');
  try {
    assert.match(csv.run('a,b\n"unterminated', ''), /Cannot inspect: Unclosed quoted CSV field/);
    assert.match(csv.run('a,b\n1', ''), /row 2 has 1 columns/);
    assert.match(csv.run('\uFEFFa,b\n"hello, world",', ''), /b: 1 blank of 1/);
  } finally { csv.dom.window.close(); }
  const json = mount('json-pointer-lookup');
  try {
    assert.match(json.run('{"a":null}', '/missing'), /Pointer segment not found/);
    assert.match(json.run('{"a":1}', '/~2'), /Invalid JSON Pointer escape/);
    assert.equal(json.run('{"x":"<img src=x onerror=alert(1)>"}', '/x'), '"<img src=x onerror=alert(1)>"');
    assert.equal(json.d.querySelector('#json-pointer-lookup-out img'), null);
    json.d.querySelector('#json-pointer-lookup-root [data-clear]').click();
    assert.equal(json.d.querySelector('#json-pointer-lookup-a').value, '');
    assert.equal(json.d.querySelector('#json-pointer-lookup-out').textContent, 'Inputs cleared.');
  } finally { json.dom.window.close(); }
});

test('URL comparator only reports changed keys and rejects unsafe URL protocols', { skip }, () => {
  const card = mount('url-query-order-comparator');
  try {
    assert.equal(card.run('https://example.test/?a=1', 'https://example.test/?a=1'), 'Query parameter values match in both URLs.');
    assert.match(card.run('javascript:alert(1)', 'https://example.test/'), /Use absolute HTTP\(S\) URLs/);
  } finally { card.dom.window.close(); }
});
