'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }

const ROOT = path.resolve(__dirname, '..', '..');
const source = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const fullPayload = {
  tools: [
    { slug: 'bmi', title: 'BMI Calculator', description: 'Body mass index.', category: 'health', categoryName: 'Health & Fitness', tags: ['bmi'], popularity: 9 },
    { slug: 'loan', title: 'Loan Calculator', description: 'Monthly repayments.', category: 'money', categoryName: 'Finance & Money', tags: ['loan'], popularity: 8 },
  ],
  categories: [
    { name: 'Health & Fitness', slug: 'health', count: 1 },
    { name: 'Finance & Money', slug: 'money', count: 1 },
  ],
};
const litePayload = [
  ['bmi', 'BMI Calculator', 'Health & Fitness'],
  { n: 'loan', t: 'Loan Calculator', c: 'Finance & Money' },
];
const groupedLitePayload = {
  categories: ['Health & Fitness', 'Finance & Money'],
  tools: [
    [['body-mass-index', ''], ['bmi-advanced', 'Advanced BMI']],
    [['loan', 'Loan Calculator']],
  ],
};
const settle = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));

async function boot({ adapter = true, lite = litePayload } = {}) {
  const dom = new JSDOM(
    '<!doctype html><html><body><main><div id="explore" data-explore="json"></div></main></body></html>',
    { url: 'https://catalogue.test/workspace.html', runScripts: 'outside-only', pretendToBeVisual: true },
  );
  const w = dom.window;
  await new Promise((resolve) => w.document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  w.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; this.observed = []; }
    observe(el) { this.observed.push(el); }
    unobserve() {}
    disconnect() {}
  };
  const requests = [];
  w.fetch = async (url) => {
    const value = String(url);
    requests.push(value);
    if (value.includes('cards/cards-lite.json')) return { ok: true, status: 200, json: async () => lite };
    if (value.includes('tools-index.json')) return { ok: true, status: 200, json: async () => fullPayload };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.eval(source('toolbox.js'));
  w.eval(source('explore.js'));
  if (adapter) w.eval(source('workspace-catalogue.js'));
  await settle();
  return { dom, w, requests };
}

test('the ordinary catalogue keeps the full payload and has no workbench adapter', async () => {
  const { dom, w, requests } = await boot({ adapter: false });
  try {
    assert.equal(typeof w.mpExplore.setLowBandwidth, 'undefined');
    await w.mpExplore.warm();
    await settle();
    assert.equal(w.mpExplore.ready(), true);
    assert.deepEqual(requests, ['tools-index.json']);
    assert.equal(w.mpExplore.state.rows[0].desc, 'Body mass index.');
  } finally { dom.window.close(); }
});

test('the workbench lite adapter normalises positional and object rows', async () => {
  const { dom, w, requests } = await boot();
  try {
    w.mpExplore.setLowBandwidth(true);
    await w.mpExplore.warm();
    await settle();
    assert.equal(w.mpExplore.ready(), true);
    assert.deepEqual(requests, ['cards/cards-lite.json']);
    assert.deepEqual(Array.from(w.mpExplore.state.rows, (row) => row.slug), ['bmi', 'loan']);
    assert.equal(w.mpExplore.state.rows[0].catName, 'Health & Fitness');
    assert.equal(w.mpExplore.state.rows[1].title, 'Loan Calculator');
  } finally { dom.window.close(); }
});

test('the workbench lite adapter reads grouped rows and derives omitted titles', async () => {
  const { dom, w } = await boot({ lite: groupedLitePayload });
  try {
    w.mpExplore.setLowBandwidth(true);
    await w.mpExplore.warm();
    await settle();
    assert.equal(w.mpExplore.ready(), true);
    assert.deepEqual(Array.from(w.mpExplore.state.rows, (row) => row.slug), [
      'body-mass-index', 'bmi-advanced', 'loan',
    ]);
    assert.deepEqual(Array.from(w.mpExplore.state.rows, (row) => row.title), [
      'Body Mass Index', 'Advanced BMI', 'Loan Calculator',
    ]);
    assert.deepEqual(Array.from(w.mpExplore.state.rows, (row) => row.catName), [
      'Health & Fitness', 'Health & Fitness', 'Finance & Money',
    ]);
    assert.equal(w.mpExplore.state.rows[0].url, 'tool/body-mass-index.html');
  } finally { dom.window.close(); }
});

test('constraint predicates filter visible rows without replacing the catalogue state', async () => {
  const { dom, w } = await boot();
  try {
    w.mpExplore.setLowBandwidth(true);
    await w.mpExplore.warm();
    await settle();
    w.mpExplore.setExtra((row) => row.slug === 'bmi');
    assert.deepEqual(Array.from(w.mpExplore.rows(), (row) => row.slug), ['bmi']);
    assert.equal(w.mpExplore.state.rows.length, 2);
    w.mpExplore.setExtra(null);
    assert.equal(w.mpExplore.rows().length, 2);
  } finally { dom.window.close(); }
});

test('accessibility preferences persist, apply to shared chrome, and reject invalid imports', async () => {
  const { dom, w } = await boot({ adapter: false });
  try {
    const api = w.mpAccessibility;
    assert.equal(api.get().motion, 'system');
    api.set('motion', 'reduce');
    api.set('contrast', 'high');
    api.set('targetSize', 'large');
    api.set('input', 'keyboard');
    api.set('reading', 'large');
    assert.equal(w.document.documentElement.getAttribute('data-access-motion'), 'reduce');
    assert.equal(w.document.documentElement.getAttribute('data-access-contrast'), 'high');
    assert.equal(w.document.documentElement.getAttribute('data-access-target'), 'large');
    assert.equal(w.document.documentElement.getAttribute('data-access-reading'), 'large');
    const stored = JSON.parse(w.localStorage.getItem(api.key));
    assert.equal(stored.format, 'mrp-accessibility-profile');
    assert.equal(stored.version, 1);
    assert.equal(stored.preferences.reading, 'large');
    const exported = JSON.parse(JSON.stringify(api.exportProfile()));
    assert.equal(exported.format, 'mrp-accessibility-profile');
    assert.equal(exported.preferences.input, 'keyboard');
    api.reset();
    assert.equal(api.get().contrast, 'standard');
    api.importProfile(exported);
    assert.equal(api.get().contrast, 'high');
    assert.throws(() => api.importProfile({ format: 'mrp-accessibility-profile', version: 1, preferences: { motion: 'invalid' } }));
    assert.throws(() => api.importProfile({ format: 'mrp-accessibility-profile', version: 1, preferences: null }));
    assert.throws(() => api.importProfile({ format: 'mrp-accessibility-profile', version: 1, motion: 'reduce' }));
    assert.equal(api.get().motion, 'reduce');
    w.localStorage.removeItem(api.key);
    w.dispatchEvent(new w.StorageEvent('storage', { key: api.key, newValue: null }));
    assert.equal(api.get().motion, 'system');
  } finally { dom.window.close(); }
});

test('the bootstrap is included by tool surfaces, not by home or risk notices', () => {
  const bootstrap = 'workspace-tool-boot.js';
  assert.equal(source('index.html').includes(bootstrap), false);
  assert.equal(source('risk-notices.js').includes(bootstrap), false);
  assert.ok(source('tool.html').includes(bootstrap));
  assert.ok(source('tool/bmi.html').includes(bootstrap));
  assert.ok(source('scripts/build-tool-fullpages.py').includes(bootstrap));
});
