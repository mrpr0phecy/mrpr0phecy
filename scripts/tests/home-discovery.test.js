'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const html = fs.readFileSync(path.resolve(__dirname, '../../index.html'), 'utf8');
function block(name) {
  const match = html.match(new RegExp(`<!--HOME-${name}:BEGIN[\\s\\S]*?-->([\\s\\S]*?)<!--HOME-${name}:END-->`));
  assert(match, `missing HOME-${name} generated block`);
  return match[1];
}
function slugs(name) { return [...block(name).matchAll(/data-toolbox-row="([^"]+)"/g)].map(m => m[1]); }

test('homepage featured and popularity shelves surface different tools', () => {
  const featured = slugs('FEATURED'), popular = slugs('TRENDING');
  assert.equal(featured.length, 12);
  assert.equal(popular.length, 8);
  assert.equal(new Set([...featured, ...popular]).size, featured.length + popular.length,
    'a tool should not occupy both first-screen discovery shelves');
});

test('first-screen discovery is concise, task-led, mobile-readable and honest', () => {
  const hero = html.slice(html.indexOf('<header class="hero-discovery"'), html.indexOf('</header>'));
  assert.match(hero, /Search by name, task or category/);
  assert.doesNotMatch(hero, /all in your browser/i);
  assert.match(hero, /<details class="hero-shortcuts">/);
  assert.match(hero, /<a href="jobs.html">Guided jobs<\/a>/, 'multi-step workflows are reachable without JavaScript');
  assert.doesNotMatch(hero, /heroSurpriseBtn/);
  const stickyStart = html.indexOf('<div class="sticky-actions">');
  const stickyEnd = html.indexOf('</div>', stickyStart);
  const stickyActions = html.slice(stickyStart, stickyEnd);
  assert.equal((stickyActions.match(/<svg aria-hidden="true"/g) || []).length, 4,
    'sticky shortcuts use stable vector icons instead of missing emoji glyphs');
  const popularSearches = [...hero.matchAll(/class="popular-chip" data-query=/g)];
  assert.equal(popularSearches.length, 3, 'keep homepage query shortcuts to a short, fully visible set');
  const featured = html.indexOf('id="start-here"');
  const start = html.indexOf('<section class="random-band discovery-entry answer-desk"');
  assert(featured >= 0 && start > featured && start < html.indexOf('id="most-used"'),
    'the answer desk follows the Start-here shelf (phone: start cards first)');
  const entry = html.slice(start, html.indexOf('</section>', start) + '</section>'.length);
  assert.match(entry, /id="randomToolBtn"/);
  assert.match(entry, /worked example/i, 'task discovery advertises the worked examples in the lazy panel');
  assert.equal([...entry.matchAll(/href="tools\.html\?q=/g)].length, 6,
    'task links must retain direct no-JavaScript destinations');
});
