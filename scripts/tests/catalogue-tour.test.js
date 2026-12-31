'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) {
  try { ({ JSDOM } = require('jsdom')); }
  catch (_) { JSDOM = null; }
}

const ROOT = path.resolve(__dirname, '..', '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const TOUR = read('catalogue-tour.js');
const INDEX = read('index.html');
const VERSION = read('sw.js').match(/CACHE_VERSION\s*=\s*'v(\d+)-/)[1];
const skip = !JSDOM && 'jsdom is not installed';

function loaderSource() {
  const marker = INDEX.indexOf('window.mpCatalogueTourLoader = true');
  assert.notEqual(marker, -1, 'homepage must contain the tour loader');
  const start = INDEX.lastIndexOf('<script>', marker) + '<script>'.length;
  const end = INDEX.indexOf('</script>', marker);
  return INDEX.slice(start, end);
}

function environment(options = {}) {
  const dom = new JSDOM(`<!doctype html><html><head></head><body>
    <a id="replay" href="help.html#catalogue-tour-help" data-catalogue-tour>Catalogue tour</a>
    <input id="tool-search" type="search">
    <section id="categories-section"></section>
    <div id="stickyCommandBar"><button id="stickyToolboxToggle" type="button">My toolbox</button></div>
    <section id="all-tools-section"></section>
    ${options.panel ? '<div id="openPanel" role="dialog" aria-hidden="false">Open panel</div>' : ''}
  </body></html>`, {
    url: 'https://tour.test/index.html' + (options.search || '') + (options.hash || ''),
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  const calls = { fetch: [], idle: [], scroll: [], scrollTo: [], warm: 0, toolboxOpen: 0 };
  w.fetch = url => {
    calls.fetch.push(String(url));
    return Promise.resolve({ ok: false, status: 500, json: async () => ({}) });
  };
  w.requestIdleCallback = fn => { calls.idle.push(fn); return calls.idle.length; };
  w.cancelIdleCallback = () => {};
  w.matchMedia = () => ({ matches: false });
  w.scrollTo = (...args) => { calls.scrollTo.push(args); };
  w.HTMLElement.prototype.scrollIntoView = function (opts) { calls.scroll.push({ id: this.id, opts }); };
  w.mpExplore = { warm() { calls.warm++; return Promise.resolve(); } };
  w.mpToolbox = { open() { calls.toolboxOpen++; } };
  if (options.seen) w.localStorage.setItem('mp.catalogue-tour.v1', 'seen');
  return { dom, w, calls };
}

function installLoader(env) {
  const { w } = env;
  const appended = [];
  const head = w.document.head;
  const append = head.appendChild.bind(head);
  head.appendChild = node => { appended.push(node); return append(node); };
  w.eval(loaderSource());
  return appended;
}

function bootLoader(options = {}) {
  const env = environment(options);
  const appended = installLoader(env);
  env.w.dispatchEvent(new env.w.Event('load'));
  return { ...env, appended };
}

function finishLoader(env) {
  const script = env.appended.find(node => node.tagName === 'SCRIPT' && /catalogue-tour\.js/.test(node.src));
  assert.ok(script, 'the loader must request the tour controller');
  env.w.eval(TOUR);
  script.onload();
  return script;
}

function close(env) { env.dom.window.close(); }

test('tour assets are home-only, versioned, and retain a native help fallback', () => {
  assert.ok(INDEX.includes('href="help.html#catalogue-tour-help" data-catalogue-tour'));
  assert.ok(INDEX.includes(`catalogue-tour.js?v=${VERSION}`));
  assert.ok(INDEX.includes(`catalogue-tour.css?v=${VERSION}`));
  assert.ok(read('help.html').includes('id="catalogue-tour-help" open'));
  assert.ok(!read('help.html').includes('catalogue-tour.js'));
  assert.doesNotMatch(TOUR, /\bfetch\s*\(|requestIdleCallback|setTimeout|mpExplore|mpToolbox/);
});

test('the controller is lazy and only Show me highlights or scrolls', { skip }, () => {
  const env = environment();
  const { w, calls } = env;
  try {
    w.mpCatalogueTourLoader = true;
    w.eval(TOUR);
    assert.ok(w.mpCatalogueTour);
    assert.equal(w.document.getElementById('catalogueTour'), null, 'loading must not build the card');
    assert.equal(w.document.querySelector('link[data-catalogue-tour-style]'), null);
    w.document.getElementById('replay').focus();
    w.mpCatalogueTour.open({ replay: true });
    const card = w.document.getElementById('catalogueTour');
    assert.ok(card && !card.hidden);
    assert.equal(w.mpCatalogueTour.getStep(), 'search');
    assert.ok(w.document.querySelector(`link[data-catalogue-tour-style][href*="catalogue-tour.css?v=${VERSION}"]`));
    assert.equal(w.document.getElementById('tool-search').classList.contains('catalogue-tour-target'), false);
    assert.equal(calls.scroll.length, 0, 'opening must not scroll');
    assert.equal(calls.fetch.length, 0);
    assert.equal(calls.idle.length, 0);

    w.mpCatalogueTour.next();
    assert.equal(w.mpCatalogueTour.getStep(), 'categories');
    assert.equal(calls.scroll.length, 0, 'Next must not navigate');
    assert.equal(w.document.querySelectorAll('.catalogue-tour-target').length, 0, 'Next must not highlight');
    w.mpCatalogueTour.show();
    assert.ok(w.document.getElementById('categories-section').classList.contains('catalogue-tour-target'));
    assert.equal(calls.scroll.at(-1).id, 'categories-section');
    w.mpCatalogueTour.next();
    assert.equal(w.document.querySelectorAll('.catalogue-tour-target').length, 0, 'leaving a step clears its highlight');
    assert.equal(calls.warm, 0);
    assert.equal(calls.toolboxOpen, 0);

    w.document.getElementById('stickyCommandBar').classList.add('visible');
    assert.equal(w.mpCatalogueTour.getStep(), 'toolbox');
    w.mpCatalogueTour.show();
    assert.equal(calls.scroll.at(-1).id, 'stickyToolboxToggle');
    assert.equal(calls.toolboxOpen, 0, 'showing the command bar must not open or warm the toolbox');
    w.mpCatalogueTour.next();
    assert.equal(w.mpCatalogueTour.getStep(), 'list');
    card.querySelector('[data-tour-next]').click();
    assert.equal(w.mpCatalogueTour.isOpen(), false, 'Finish must dismiss the tour');
    assert.equal(w.localStorage.getItem('mp.catalogue-tour.v1'), 'seen');
    assert.equal(w.document.activeElement, w.document.getElementById('replay'));
    assert.equal(calls.fetch.length, 0);
    assert.equal(calls.idle.length, 0);
  } finally { close(env); }
});

test('Escape dismisses, restores focus, and replay still opens after seen state', { skip }, () => {
  const env = environment();
  const { w } = env;
  try {
    w.mpCatalogueTourLoader = true;
    w.eval(TOUR);
    const replay = w.document.getElementById('replay');
    replay.focus();
    w.mpCatalogueTour.open({ replay: true });
    const card = w.document.getElementById('catalogueTour');
    assert.equal(w.document.activeElement, card);
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    assert.equal(w.mpCatalogueTour.isOpen(), false);
    assert.equal(w.document.activeElement, replay);
    assert.equal(w.localStorage.getItem('mp.catalogue-tour.v1'), 'seen');
    w.mpCatalogueTour.open({ replay: true });
    assert.equal(w.mpCatalogueTour.isOpen(), true);
    assert.equal(w.mpCatalogueTour.getStep(), 'search');
    replay.focus();
    w.mpCatalogueTour.open({ replay: true });
    assert.equal(w.document.activeElement, card, 'replay must return focus to an already-open card');
    card.querySelector('[data-tour-close]').click();
    assert.equal(w.mpCatalogueTour.isOpen(), false);
  } finally { close(env); }
});

test('an explicit Catalogue tour click loads only the optional tour assets and opens non-modally', { skip }, () => {
  const env = bootLoader();
  const { w, calls } = env;
  try {
    assert.equal(env.appended.filter(node => node.tagName === 'SCRIPT').length, 0, 'nothing loads before the visitor asks');
    w.document.getElementById('replay').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    assert.equal(env.appended.filter(node => node.tagName === 'SCRIPT').length, 1);
    assert.ok(env.appended.some(node => node.tagName === 'LINK' && /catalogue-tour\.css/.test(node.href)));
    finishLoader(env);
    const card = w.document.getElementById('catalogueTour');
    assert.ok(card && !card.hidden);
    assert.equal(card.getAttribute('aria-modal'), 'false');
    assert.equal(calls.fetch.length, 0, 'the tour must not fetch the catalogue');
    assert.equal(calls.idle.length, 0, 'the tour must not schedule idle work');
    assert.equal(calls.warm, 0);
  } finally { close(env); }
});

test('the tour never launches on its own, not even on a first visit', { skip }, () => {
  const cases = [
    [{}, 'first visit'],
    [{ seen: true }, 'seen state'],
    [{ search: '?q=bmi' }, 'query deep link'],
    [{ hash: '#categories-section' }, 'hash deep link'],
    [{ panel: true }, 'open panel'],
  ];
  for (const [options, label] of cases) {
    const env = bootLoader(options);
    try { assert.equal(env.appended.length, 0, label + ' must not launch the tour'); }
    finally { close(env); }
  }
  const focused = environment();
  try {
    focused.w.document.getElementById('tool-search').focus();
    const appended = installLoader(focused);
    focused.w.dispatchEvent(new focused.w.Event('load'));
    assert.equal(appended.length, 0, 'a focused form control must suppress automatic launch');
  } finally { close(focused); }
});

test('a first visit downloads nothing for the tour and shows no card', { skip }, () => {
  const env = bootLoader();
  try {
    assert.equal(env.appended.some(node => node.tagName === 'SCRIPT' && /catalogue-tour\.js/.test(node.src)), false, 'no tour script on a first visit');
    assert.equal(env.appended.some(node => node.tagName === 'LINK'), false, 'no tour stylesheet on a first visit');
    assert.equal(env.w.document.getElementById('catalogueTour'), null);
  } finally { close(env); }
});

test('an explicit replay works with seen state and a failed enhancement follows the native fallback', { skip }, () => {
  const env = bootLoader({ seen: true });
  try {
    assert.equal(env.appended.length, 0, 'seen visitors must not be launched automatically');
    const replay = env.w.document.getElementById('replay');
    replay.dispatchEvent(new env.w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    assert.ok(env.appended.some(node => node.tagName === 'SCRIPT'), 'replay must load the enhancement');
    finishLoader(env);
    assert.equal(env.w.mpCatalogueTour.isOpen(), true, 'replay must override seen state');
  } finally { close(env); }

  const failed = environment({ seen: true });
  try {
    const replay = failed.w.document.getElementById('replay');
    replay.href = '#catalogue-tour-help';
    const appended = installLoader(failed);
    replay.dispatchEvent(new failed.w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    const script = appended.find(node => node.tagName === 'SCRIPT');
    assert.ok(script);
    script.onerror();
    assert.equal(failed.w.location.hash, '#catalogue-tour-help', 'a failed replay must use the real help anchor');
  } finally { close(failed); }

  const broken = environment({ seen: true });
  try {
    const replay = broken.w.document.getElementById('replay');
    replay.href = '#catalogue-tour-help';
    const appended = installLoader(broken);
    replay.dispatchEvent(new broken.w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    const script = appended.find(node => node.tagName === 'SCRIPT');
    broken.w.mpCatalogueTour = { open() { throw new Error('broken controller'); } };
    script.onload();
    assert.equal(broken.w.location.hash, '#catalogue-tour-help', 'a throwing controller must also use the help anchor');
  } finally { close(broken); }

  const existing = environment({ seen: true });
  try {
    existing.w.mpCatalogueTour = { open() { throw new Error('already loaded but broken'); } };
    const replay = existing.w.document.getElementById('replay');
    replay.href = '#catalogue-tour-help';
    installLoader(existing);
    replay.dispatchEvent(new existing.w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    assert.equal(existing.w.location.hash, '#catalogue-tour-help', 'an existing broken controller must retain the replay fallback');
  } finally { close(existing); }
});
