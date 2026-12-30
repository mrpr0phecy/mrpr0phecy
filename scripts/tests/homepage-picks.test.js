'use strict';
// Tool of the day and the machine-readable block on the homepage. Each pick
// must be a real catalogue entry with the same title, the markup must show a
// working first pick without JavaScript, and the inline script must set the
// day's pick in a real DOM.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }

const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards', 'cards.json'), 'utf8'));
const items = Array.isArray(cards) ? cards : Object.values(cards)[0];
const byName = new Map(items.map(item => [item.name, item]));

const pickScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(code => code.includes('var PICKS'));
assert.ok(pickScript, 'the tool-of-the-day script is inline on the homepage');
const PICKS = new Function(`return ${pickScript.match(/var PICKS = (\[[\s\S]*?\]);/)[1]};`)();

test('every tool of the day is a real catalogue entry with the same title and a page', () => {
  assert.ok(PICKS.length >= 8, 'enough picks to rotate');
  for (const [slug, title, blurb] of PICKS) {
    const entry = byName.get(slug);
    assert.ok(entry, `${slug} is in cards.json`);
    assert.equal(entry.title, title, `${slug} title matches the catalogue`);
    assert.ok(fs.existsSync(path.join(ROOT, 'tool', `${slug}.html`)), `tool/${slug}.html exists`);
    assert.ok(blurb.length > 20 && blurb.length < 160, `${slug} blurb length`);
  }
  assert.equal(new Set(PICKS.map(p => p[0])).size, PICKS.length, 'no pick is repeated');
});

test('without JavaScript the first pick is already a working link', () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  const doc = dom.window.document;
  const [slug, title] = PICKS[0];
  assert.equal(doc.getElementById('potd-link').getAttribute('href'), `tool/${slug}.html`);
  assert.equal(doc.getElementById('potd-title').textContent, title);
  assert.equal(dom.window.document.getElementById('potd-blurb').textContent, PICKS[0][2]);
});

test('the script sets the same pick for everyone on a given UTC day', () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  dom.window.eval(pickScript);
  const doc = dom.window.document;
  const link = doc.getElementById('potd-link');
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000);
  const expected = PICKS[day % PICKS.length];
  assert.equal(link.getAttribute('href'), `tool/${expected[0]}.html`);
  assert.equal(doc.getElementById('potd-title').textContent, expected[1]);
});

test('the machine-readable links all point at real files', () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  const links = [...dom.window.document.querySelectorAll('#for-agents a')].map(a => a.getAttribute('href'));
  assert.ok(links.length >= 4, 'the block links the catalogue formats');
  for (const href of links) {
    assert.ok(fs.existsSync(path.join(ROOT, href)), `${href} exists`);
  }
});
