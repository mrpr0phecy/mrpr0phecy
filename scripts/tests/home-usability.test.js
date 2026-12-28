'use strict';

// Mainpage interaction regressions: the search must remain useful when a
// shared script is unavailable, and the toolbox must behave like a dialog in
// both native-popover and fallback environments.

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }

const ROOT = path.resolve(__dirname, '..', '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const wait = (ms = 120) => new Promise(resolve => setTimeout(resolve, ms));

async function boot(html, scripts = []) {
  const dom = new JSDOM(html, {
    url: 'https://home.test/index.html',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  await new Promise(resolve => w.document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  w.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
  for (const script of scripts) w.eval(read(script));
  return dom;
}

test('both mainpage search fields have a native directory-form fallback', () => {
  const dom = new JSDOM(read('index.html'));
  try {
    for (const id of ['tool-search', 'stickySearchInput']) {
      const input = dom.window.document.getElementById(id);
      assert(input, `${id} exists`);
      assert.equal(input.getAttribute('name'), 'q');
      const form = input.closest('form');
      assert(form, `${id} is inside a form`);
      assert.equal(form.getAttribute('action'), 'tools.html');
      assert.equal(form.getAttribute('method'), 'get');
    }
    const opener = dom.window.document.getElementById('stickyToolboxToggle');
    assert.equal(opener.getAttribute('aria-controls'), 'toolbox');
    assert.equal(opener.getAttribute('aria-expanded'), 'false');
  } finally { dom.window.close(); }
});

test('a missing catalogue engine does not navigate in the middle of typing', async () => {
  const dom = await boot(`
    <input id="tool-search" type="search">
    <input id="stickySearchInput" type="search">
    <p id="heroSearchStatus"></p>
    <button id="mainSearchClear" type="button">Clear</button>
  `, ['home-core.js']);
  try {
    const w = dom.window;
    const box = w.document.getElementById('tool-search');
    box.value = 'B';
    box.dispatchEvent(new w.Event('input', { bubbles: true }));
    await wait();
    assert.equal(w.location.href, 'https://home.test/index.html');
    assert.equal(box.value, 'B');
    assert.match(w.document.getElementById('heroSearchStatus').textContent, /Press Enter/);
  } finally { dom.window.close(); }
});

test('the fallback toolbox closes on Escape and restores its opener', async () => {
  const dom = await boot(`
    <button id="opener" type="button" popovertarget="toolbox" data-xp-toolbox>Toolbox</button>
    <div id="toolbox" class="panel toolbox" role="dialog" aria-hidden="true"
         popover="manual" data-popover-fallback>
      <button id="toolboxClose" type="button">Close</button>
      <div id="toolboxContent"></div>
    </div>
  `, ['toolbox.js', 'home-core.js']);
  try {
    const w = dom.window;
    const opener = w.document.getElementById('opener');
    const panel = w.document.getElementById('toolbox');
    opener.focus();
    opener.dispatchEvent(new w.FocusEvent('focusin', { bubbles: true }));
    opener.click();
    assert(panel.classList.contains('open'));
    assert.equal(panel.getAttribute('aria-hidden'), 'false');
    assert.equal(opener.getAttribute('aria-expanded'), 'true');

    w.document.dispatchEvent(new w.KeyboardEvent('keydown', {
      key: 'Escape', bubbles: true, cancelable: true,
    }));
    assert(!panel.classList.contains('open'));
    assert.equal(panel.getAttribute('aria-hidden'), 'true');
    assert.equal(opener.getAttribute('aria-expanded'), 'false');
    assert.equal(w.document.activeElement, opener);

    opener.click();
    w.document.getElementById('toolboxClose').click();
    assert(!panel.classList.contains('open'));
    assert.equal(w.document.activeElement, opener);
  } finally { dom.window.close(); }
});

test('the two search fields share one debounced query', async () => {
  const dom = await boot(`
    <input id="tool-search" type="search">
    <input id="stickySearchInput" type="search">
    <p id="heroSearchStatus"></p>
    <button id="mainSearchClear" type="button">Clear</button>
  `);
  try {
    const w = dom.window;
    const calls = [];
    w.mpExplore = {
      filter(value, opts) { calls.push({ value, opts }); return Promise.resolve(); },
      rows() { return []; }, ready() { return true; }, warm() { return Promise.resolve(); },
      failed() { return false; }, clear() {},
    };
    w.eval(read('home-core.js'));
    const hero = w.document.getElementById('tool-search');
    const sticky = w.document.getElementById('stickySearchInput');
    hero.value = 'B';
    hero.dispatchEvent(new w.Event('input', { bubbles: true }));
    sticky.value = 'BMI';
    sticky.dispatchEvent(new w.Event('input', { bubbles: true }));
    await wait(140);
    assert.deepEqual(calls.map(call => call.value), ['BMI']);
    assert.equal(hero.value, 'BMI');
  } finally { dom.window.close(); }
});

test('a popular chip quiet-filters and scrolls once after readiness', async () => {
  const dom = await boot(`
    <input id="tool-search" type="search">
    <input id="stickySearchInput" type="search">
    <button class="popular-chip" data-query="BMI">BMI</button>
    <section id="all-tools-section"></section>
  `);
  try {
    const w = dom.window;
    const calls = [];
    let scrolls = 0;
    w.mpExplore = {
      filter(value, opts) { calls.push({ value, opts }); return Promise.resolve(); },
      rows() { return []; }, ready() { return true; }, warm() { return Promise.resolve(); },
      failed() { return false; }, clear() {},
    };
    w.document.getElementById('all-tools-section').scrollIntoView = () => { scrolls += 1; };
    w.eval(read('home-core.js'));
    w.document.querySelector('.popular-chip').click();
    await wait();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].value, 'BMI');
    assert.equal(calls[0].opts.quiet, true);
    assert.equal(scrolls, 1);
  } finally { dom.window.close(); }
});

test('fallback panels hand off without restoring stale toolbox focus', async () => {
  const dom = await boot(`
    <button id="toolboxOpener" type="button" popovertarget="toolbox" data-xp-toolbox>Toolbox</button>
    <button id="paletteOpener" type="button" popovertarget="palettePanel">Themes</button>
    <div id="toolbox" class="panel toolbox" role="dialog" aria-hidden="true"
         popover="manual" data-popover-fallback>
      <button id="toolboxClose" type="button">Close</button>
      <div id="toolboxContent"></div>
    </div>
    <div id="palettePanel" class="panel" role="dialog" aria-hidden="true"
         popover="auto" data-popover-fallback></div>
  `, ['toolbox.js', 'home-core.js']);
  try {
    const w = dom.window;
    const toolboxOpener = w.document.getElementById('toolboxOpener');
    const paletteOpener = w.document.getElementById('paletteOpener');
    const toolbox = w.document.getElementById('toolbox');
    const palette = w.document.getElementById('palettePanel');

    toolboxOpener.focus();
    toolboxOpener.dispatchEvent(new w.FocusEvent('focusin', { bubbles: true }));
    toolboxOpener.click();
    assert(toolbox.classList.contains('open'));

    paletteOpener.focus();
    paletteOpener.click();
    assert(!toolbox.classList.contains('open'));
    assert(palette.classList.contains('open'));
    assert.equal(w.document.activeElement, paletteOpener);

    toolboxOpener.focus();
    toolboxOpener.click();
    assert(toolbox.classList.contains('open'));
    assert(!palette.classList.contains('open'));

    w.document.dispatchEvent(new w.KeyboardEvent('keydown', {
      key: 'Escape', bubbles: true, cancelable: true,
    }));
    assert(!toolbox.classList.contains('open'));
    assert.equal(w.document.activeElement, toolboxOpener);
  } finally { dom.window.close(); }
});

test('the script-created toolbox keeps the same open and close contract', async () => {
  const dom = await boot('<main></main>', ['toolbox.js']);
  try {
    const w = dom.window;
    const toggle = w.document.querySelector('[data-toolbox-toggle]');
    const panel = w.document.getElementById('toolbox');
    assert(toggle && panel);
    w.mpToolbox.open();
    assert(!panel.hasAttribute('hidden'));
    assert.equal(panel.getAttribute('aria-hidden'), 'false');
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    w.mpToolbox.close();
    assert(panel.hasAttribute('hidden'));
    assert.equal(panel.getAttribute('aria-hidden'), 'true');
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(w.document.activeElement, toggle);
  } finally { dom.window.close(); }
});
