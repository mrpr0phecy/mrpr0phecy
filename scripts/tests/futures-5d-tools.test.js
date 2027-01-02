'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }

const ROOT = path.join(__dirname, '..', '..');
const SLUGS = [
  'fut-climate-chess', 'fut-pandemic-chess', 'fut-food-chess', 'fut-water-chess',
  'fut-biodiversity-chess', 'fut-ai-chess', 'fut-cyber-chess', 'fut-energy-chess',
  'fut-conflict-chess', 'fut-public-claims-chess',
];
const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);

async function mount(slug) {
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8'), {
    runScripts: 'dangerously', pretendToBeVisual: true,
    url: 'https://tools.example.test/tool.html',
  });
  if (dom.window.document.readyState !== 'complete') {
    await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
  }
  await new Promise(resolve => setTimeout(resolve, 10));
  return { dom, document: dom.window.document, close: () => dom.window.close() };
}

function set(d, id, value) {
  const element = d.getElementById(id);
  element.value = String(value);
  element.dispatchEvent(new d.defaultView.Event('change', { bubbles: true }));
}

function click(d, id) { d.getElementById(id).click(); }
function text(d, id) { return d.getElementById(id).textContent; }

test('5D Futures Lab catalogue contains exactly ten registered tools and a category page', () => {
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards', 'cards.json'), 'utf8'));
  const found = cards.filter(card => SLUGS.includes(card.name));
  assert.equal(found.length, 10);
  assert.ok(found.every(card => card.category === '5D Futures Lab'));
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools-index.json'), 'utf8'));
  const category = index.categories.find(item => item.name === '5D Futures Lab');
  assert.ok(category);
  assert.equal(category.count, 10);
  assert.equal(category.slug, '5d-futures-lab');
  assert.ok(fs.existsSync(path.join(ROOT, 'categories', '5d-futures-lab.html')), 'category page exists');
  const sprite = fs.readFileSync(path.join(ROOT, 'assets', 'icons', 'categories.svg'), 'utf8');
  assert.match(sprite, /id="icon-5d-futures-lab"/);
});

test('5D cards are local fragments with titles, descriptions and visible source limits', () => {
  for (const slug of SLUGS) {
    const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
    assert.match(html, /<h2[^>]*id="fut-[a-z]+-title"/, slug + ' has a title');
    assert.match(html, /id="fut-[a-z]+-desc"/, slug + ' has a description');
    assert.match(html, /What-if game, not a forecast/, slug + ' labels the game');
    assert.match(html, /NWO.*fictional opponent label/, slug + ' bounds the NWO theme');
    assert.doesNotMatch(html.replace(/<script\b[\s\S]*?<\/script>/gi, ''), /<!doctype\b|<html\b|<head\b|<body\b/i, slug + ' is a fragment');
    assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|<script[^>]+src\s*=|<img[^>]+src\s*=\s*["']https?:/i, slug + ' has no remote runtime dependency');
  }
  const pandemic = fs.readFileSync(path.join(ROOT, 'cards', 'fut-pandemic-chess.html'), 'utf8');
  assert.match(pandemic, /not a specific prediction of COVID-19/);
  assert.match(pandemic, /https:\/\/www\.ted\.com\/talks\/bill_gates_the_next_outbreak_we_re_not_ready/);
});

browserTest('all ten games calculate a 2027–2046 scenario and reject invalid horizons', async () => {
  for (const slug of SLUGS) {
    const t = await mount(slug);
    try {
      const d = t.document;
      const root = d.querySelector('section[id$="-root"]');
      const p = root.id.replace(/-root$/, '');
      click(d, p + '-run');
      assert.match(text(d, p + '-scenario'), /2027–2046/, slug + ' uses the requested horizon');
      assert.doesNotMatch(text(d, p + '-score'), /^—$/, slug + ' renders a score');
      assert.match(text(d, p + '-status'), /illustrative/i, slug + ' states that its output is illustrative');
      assert.match(text(d, p + '-range'), /index/, slug + ' renders an uncertainty range');
      set(d, p + '-years', 21);
      click(d, p + '-run');
      assert.match(text(d, p + '-status'), /1–20 year horizon/, slug + ' rejects an excessive horizon');
    } finally { t.close(); }
  }
});

browserTest('stronger strategy moves reduce the illustrative stress index', async () => {
  const t = await mount('fut-climate-chess');
  try {
    const d = t.document;
    const p = 'fut-climate';
    for (const name of ['mitigate', 'prepare', 'adapt', 'cooperate', 'review']) set(d, p + '-' + name, 0);
    set(d, p + '-mitigate', 1);
    click(d, p + '-run');
    const weak = Number.parseFloat(text(d, p + '-risk'));
    for (const name of ['mitigate', 'prepare', 'adapt', 'cooperate', 'review']) set(d, p + '-' + name, 100);
    click(d, p + '-run');
    const strong = Number.parseFloat(text(d, p + '-risk'));
    assert.ok(strong < weak, `strong strategy ${strong} should be lower than weak strategy ${weak}`);
    assert.match(text(d, p + '-move'), /not a guaranteed solution/);
  } finally { t.close(); }
});

browserTest('public-claim input is rendered as text and requires an HTTPS source', async () => {
  const t = await mount('fut-public-claims-chess');
  try {
    const d = t.document;
    const p = 'fut-claims';
    set(d, p + '-claim', '<img src=x onerror=alert(1)>');
    set(d, p + '-claim-source', 'https://example.com/primary-source');
    click(d, p + '-run');
    assert.match(text(d, p + '-claim-result'), /<img src=x onerror=alert\(1\)>/);
    assert.equal(d.querySelector('#fut-claims-claim-result img'), null, 'claim HTML is not injected');
    set(d, p + '-claim-source', 'http://example.com/insecure');
    click(d, p + '-run');
    assert.match(text(d, p + '-claim-result'), /HTTPS primary-source URL/);
  } finally { t.close(); }
});
