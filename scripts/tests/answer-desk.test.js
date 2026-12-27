'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }

const ROOT = path.resolve(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const source = fs.readFileSync(path.join(ROOT, 'answer-desk.js'), 'utf8');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'intents.json'), 'utf8'));
const section = html.match(/<section class="random-band discovery-entry answer-desk"[\s\S]*?<\/section>/);
assert.ok(section, 'the homepage Answer desk must remain present');
const fixture = section[0];
const settle = () => new Promise(resolve => setTimeout(resolve, 25));

test('Answer desk publishes three native, route-validated example destinations', { skip: !JSDOM && 'jsdom is not installed' }, () => {
  const dom = new JSDOM(fixture, { url: 'https://catalogue.test/index.html' });
  try {
    const root = dom.window.document.querySelector('[data-answer-desk]');
    const tabs = [...root.querySelectorAll('[data-answer-route]')];
    assert.equal(tabs.length, 3);
    for (const tab of tabs) {
      const id = tab.getAttribute('data-answer-route');
      const route = DATA.intents.find(item => item.id === id);
      assert.ok(route, `missing published route ${id}`);
      const actual = new URL(tab.getAttribute('href'), 'https://catalogue.test/index.html');
      const expected = new URL(route.exampleUrl);
      assert.equal(actual.origin, 'https://catalogue.test');
      assert.equal(actual.pathname, expected.pathname);
      assert.equal(actual.search, expected.search, `${id} must open the exact published example`);
    }
    assert.match(root.textContent, /20% off £80/);
    assert.equal(root.querySelector('[data-answer-link]').getAttribute('href'), tabs[0].getAttribute('href'));
  } finally { dom.window.close(); }
});

test('Answer desk enhances examples without leaving the current host', { skip: !JSDOM && 'jsdom is not installed' }, async () => {
  const dom = new JSDOM(fixture, { url: 'https://catalogue.test/index.html', runScripts: 'outside-only' });
  try {
    const w = dom.window;
    let fetches = 0;
    w.fetch = url => {
      fetches += 1;
      assert.equal(url, 'intents.json');
      return Promise.resolve({ ok: true, json: () => Promise.resolve(DATA) });
    };
    w.eval(source);
    await settle();
    assert.equal(fetches, 0, 'the static preview must not fetch route data on page load');
    const root = w.document.querySelector('[data-answer-desk]');
    const units = root.querySelector('[data-answer-route="height-centimetres"]');
    const click = new w.MouseEvent('click', { bubbles: true, cancelable: true });
    units.dispatchEvent(click);
    assert.equal(click.defaultPrevented, true);
    await settle();
    assert.equal(fetches, 1, 'choosing an example should load the route data once');
    const content = root.querySelector('[data-answer-content]');
    assert.match(content.textContent, /height 180 cm to feet/);
    assert.match(content.textContent, /Height Converter/);
    assert.equal(content.querySelectorAll('[data-answer-fields] span').length, 1);
    const link = new URL(content.querySelector('[data-answer-link]').href);
    assert.equal(link.origin, 'https://catalogue.test');
    assert.equal(link.pathname, '/tool.html');
    assert.equal(link.searchParams.get('ftic-cm'), '180');
    assert.equal(units.getAttribute('aria-current'), 'true');
    assert.equal(root.querySelector('[data-answer-route="discount-price"]').hasAttribute('aria-current'), false);
    const modified = new w.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    units.dispatchEvent(modified);
    assert.equal(modified.defaultPrevented, false, 'modified clicks must remain native browser actions');
  } finally { dom.window.close(); }
});

test('Answer desk ignores a slower response for the previously selected example', { skip: !JSDOM && 'jsdom is not installed' }, async () => {
  const dom = new JSDOM(fixture, { url: 'https://catalogue.test/index.html', runScripts: 'outside-only' });
  try {
    const w = dom.window;
    let release;
    w.fetch = () => new Promise(resolve => { release = resolve; });
    w.eval(source);
    const root = w.document.querySelector('[data-answer-desk]');
    const units = root.querySelector('[data-answer-route="height-centimetres"]');
    const money = root.querySelector('[data-answer-route="discount-price"]');
    units.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
    money.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
    release({ ok: true, json: () => Promise.resolve(DATA) });
    await settle();
    assert.match(root.querySelector('[data-answer-content]').textContent, /20% off £80/);
    assert.doesNotMatch(root.querySelector('[data-answer-content]').textContent, /height 180 cm to feet/);
  } finally { dom.window.close(); }
});

test('Answer desk enhancement does not mount tools or inject markup', () => {
  assert.doesNotMatch(source, /innerHTML|toolContainer|cards\//);
  assert.match(source, /fetch\('intents\.json'/);
  assert.match(source, /textContent/);
});
