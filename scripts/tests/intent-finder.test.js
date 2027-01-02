'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) { ({ JSDOM } = require('jsdom')); }
const source = fs.readFileSync(path.resolve(__dirname, '../../intent-finder.js'), 'utf8');
const DATA = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../intents.json'), 'utf8'));
const fixture = '<nav class="intent-choices"><a href="tools.html?q=converter" aria-expanded="false">Convert something</a><a href="tools.html?q=calculator" aria-expanded="false">Calculate a value</a></nav><div id="intent-refinements" hidden aria-live="polite"></div><input id="tool-search"><input id="stickySearchInput"><section id="all-tools-section"></section>';

test('task finder opens native topic buttons, narrows to a query and keeps focus on search', () => {
  const dom = new JSDOM(fixture, { url: 'https://catalogue.test/', runScripts: 'outside-only', pretendToBeVisual: true });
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

test('every topic example id is a published route', () => {
  const dom = new JSDOM(fixture, { url: 'https://catalogue.test/', runScripts: 'outside-only' });
  try {
    dom.window.eval(source);
    const ids = new Set(DATA.intents.map(intent => intent.id));
    for (const [topic, routeIds] of Object.entries(dom.window.mpIntentFinder.examples)) {
      assert.ok(routeIds.length, `${topic} has no worked examples`);
      for (const id of routeIds) assert.ok(ids.has(id), `${topic} references missing route ${id}`);
    }
  } finally { dom.window.close(); }
});

test('a task link opens the lazy panel and shows same-host worked example links', async () => {
  const dom = new JSDOM(fixture, { url: 'https://catalogue.test/index.html', runScripts: 'outside-only', pretendToBeVisual: true });
  try {
    const w = dom.window;
    w.mpExplore = { filter: () => {}, focusInput: () => {} };
    w.fetch = url => {
      assert.equal(url, 'intents.json');
      return Promise.resolve({ ok: true, json: () => Promise.resolve(DATA) });
    };
    w.eval(source);
    const link = w.document.querySelector('.intent-choices a');
    const click = new w.MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    assert.equal(click.defaultPrevented, true);
    const host = w.document.getElementById('intent-refinements');
    assert.equal(host.hidden, false);
    await new Promise(resolve => setTimeout(resolve, 20));
    const examples = [...host.querySelectorAll('.intent-example-link')];
    assert.equal(examples.length, 3);
    assert.match(examples[0].textContent, /5 km in miles/);
    for (const example of examples) {
      const url = new URL(example.href);
      assert.equal(url.origin, 'https://catalogue.test');
      assert.equal(url.pathname, '/tool.html');
      assert.ok(url.searchParams.get('card'));
    }
    // Changing topics invalidates an in-flight or already-rendered example set.
    const calculator = w.document.querySelector('.intent-choices a[href*="calculator"]');
    calculator.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.match(host.querySelector('.intent-example-link').textContent, /20% of 340/);
    // Modified clicks remain native browser actions, not task-finder commands.
    const modified = new w.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    calculator.dispatchEvent(modified);
    assert.equal(modified.defaultPrevented, false);
  } finally { dom.window.close(); }
});
