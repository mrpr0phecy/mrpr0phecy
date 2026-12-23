'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) { ({ JSDOM } = require('jsdom')); }
const source = fs.readFileSync(path.resolve(__dirname, '../../intent-finder.js'), 'utf8');

test('task finder opens native topic buttons, narrows to a query and keeps focus on search', () => {
  const dom = new JSDOM('<nav class="intent-choices"><a href="tools.html?q=converter" aria-expanded="false">Convert something</a><a href="tools.html?q=calculator" aria-expanded="false">Calculate a value</a></nav><div id="intent-refinements" hidden aria-live="polite"></div><input id="tool-search"><input id="stickySearchInput"><section id="all-tools-section"></section>', { url: 'https://catalogue.test/', runScripts: 'outside-only', pretendToBeVisual: true });
  try {
    const w = dom.window, filtered = [];
    w.document.getElementById('all-tools-section').scrollIntoView = () => {};
    let focusCalls = 0;
    w.mpExplore = { filter: q => filtered.push(q), focusInput: () => focusCalls++ };
    w.eval(source);
    const link = w.document.querySelector('.intent-choices a');
    w.mpIntentFinder.open('converter', link);
    const host = w.document.getElementById('intent-refinements');
    assert.equal(host.hidden, false);
    assert.equal(link.getAttribute('aria-expanded'), 'true');
    assert.match(host.textContent, /Goal: Convert something/);
    assert.equal(host.getAttribute('role'), 'region');
    assert.equal(w.document.activeElement.id, 'intent-refinement-title');
    assert.equal(host.querySelectorAll('button[data-intent-query]').length, 5);
    host.querySelector('[data-intent-query="unit converter"]').click();
    assert.equal(host.hidden, true);
    assert.deepEqual(filtered, ['unit converter']);
    assert.equal(w.document.getElementById('tool-search').value, 'unit converter');
    assert.equal(w.document.getElementById('stickySearchInput').value, 'unit converter');
    assert.equal(focusCalls, 1);
  } finally { dom.window.close(); }
});
