'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }
const root = path.resolve(__dirname, '../..');

test('personal start shelf pins locally, toggles, clears, and renders titles as text', () => {
  const html = '<section data-start-shelf hidden><span data-start-shelf-status></span><button data-start-shelf-clear>Clear</button><ul data-start-shelf-items></ul></section><ul id="featured"><li class="xp-row" data-toolbox-row="fixture-one"><a class="xp-open" href="tool/fixture-one.html"><span class="xp-title">A &lt;script&gt; title</span><span class="xp-cat">Demo</span></a></li><li class="xp-row" data-toolbox-row="fixture-two"><a class="xp-open" href="tool/fixture-two.html"><span class="xp-title">Second Tool</span><span class="xp-cat">Demo</span></a></li></ul><div id="all-tools"></div>';
  const dom = new JSDOM(html, { url: 'https://catalogue.test/', runScripts: 'outside-only', pretendToBeVisual: true });
  try {
    const w = dom.window;
    w.eval(fs.readFileSync(path.join(root, 'start-shelf.js'), 'utf8'));
    const pin = w.document.querySelector('[data-start-shelf-add]');
    assert.ok(pin);
    pin.click();
    assert.equal(w.localStorage.getItem('mp.start-shelf.v1').includes('fixture-one'), true);
    assert.equal(w.document.querySelector('[data-start-shelf]').hidden, false);
    assert.equal(w.document.querySelector('[data-start-shelf-items] .xp-title').textContent, 'A <script> title');
    assert.equal(w.document.querySelector('[data-start-shelf-items] script'), null);
    w.document.querySelector('[data-start-shelf-add="fixture-two"]').click();
    w.document.querySelector('[data-start-shelf-move="fixture-two"][data-direction="up"]').click();
    assert.deepEqual(JSON.parse(w.localStorage.getItem('mp.start-shelf.v1')).map(item => item.slug), ['fixture-two', 'fixture-one']);
    assert.equal(w.document.activeElement.dataset.startShelfMove, 'fixture-two', 'keyboard focus stays on the moved item control');
    assert.equal(w.document.activeElement.dataset.direction, 'down', 'focus moves to the next available control at the top edge');
    w.document.querySelector('[data-start-shelf-clear]').click();
    assert.equal(w.document.querySelector('[data-start-shelf]').hidden, true);
    assert.equal(JSON.parse(w.localStorage.getItem('mp.start-shelf.v1')).length, 0);
  } finally { dom.window.close(); }
});
