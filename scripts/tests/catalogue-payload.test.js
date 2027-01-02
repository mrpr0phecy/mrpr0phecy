'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { gzipSync } = require('node:zlib');

const root = path.resolve(__dirname, '../..');

test('search catalogue is compact JSON without losing tools or public metadata', () => {
  const payload = fs.readFileSync(path.join(root, 'tools-index.json'), 'utf8');
  const index = JSON.parse(payload);
  const cards = JSON.parse(fs.readFileSync(path.join(root, 'cards/cards.json'), 'utf8'));
  assert.equal(payload, JSON.stringify(index) + '\n', 'do not ship indentation in the search payload');
  assert.equal(index.count, cards.length);
  assert.equal(index.tools.length, cards.length);
  assert.equal(index.categories.reduce((sum, category) => sum + category.count, 0), cards.length);
  const bySlug = new Map(index.tools.map((tool) => [tool.slug, tool]));
  assert.equal(bySlug.size, cards.length, 'every tool has exactly one search entry');
  for (const card of cards) {
    const tool = bySlug.get(card.name);
    assert(tool, `missing ${card.name}`);
    assert.equal(tool.title, card.title || card.name);
    assert.equal(tool.description, (card.description || 'Free browser tool.').replace(/\s+/g, ' ').trim());
    assert.equal(tool.categoryName, card.category || 'General');
    assert.equal(tool.url, `tool/${card.name}.html`);
    assert(Array.isArray(tool.tags));
    assert(tool.tags.length <= 1, `${card.name} keeps search tags compact; the full title, description and slug remain indexed`);
    assert.equal(typeof tool.popularity, 'number');
    assert.equal(typeof tool.featured, 'boolean');
    assert.equal(typeof tool.updated, 'string');
  }
  const pretty = JSON.stringify(index, null, 2) + '\n';
  assert(Buffer.byteLength(payload) < Buffer.byteLength(pretty));
  assert(gzipSync(payload).length < gzipSync(pretty).length, 'compaction must also save compressed bytes');
});

test('homepage lite catalogue round-trips every title and category inside its gzip budget', () => {
  const file = path.join(root, 'cards/cards-lite.json');
  const payload = fs.readFileSync(file);
  const lite = JSON.parse(payload.toString('utf8'));
  const cards = JSON.parse(fs.readFileSync(path.join(root, 'cards/cards.json'), 'utf8'));
  assert.deepEqual(lite.categories, [...new Set(cards.map(card => card.category))].sort((a, b) => a.localeCompare(b)));
  assert.equal(lite.tools.length, lite.categories.length, 'rows are grouped by category to omit repeated category IDs');
  const byName = new Map();
  for (const [categoryIndex, group] of lite.tools.entries()) {
    assert(Array.isArray(group));
    for (const row of group) {
      assert(Array.isArray(row) && row.length === 2);
      const [name, compactTitle] = row;
      const derivedTitle = name.split('-').map(part => part ? part[0].toUpperCase() + part.slice(1) : '').join(' ');
      byName.set(name, { title: compactTitle || derivedTitle, category: lite.categories[categoryIndex] });
    }
  }
  assert.equal(byName.size, cards.length, 'every catalogue slug appears exactly once in the grouped lite tier');
  for (const card of cards) {
    const actual = byName.get(card.name);
    assert(actual, `missing ${card.name}`);
    assert.equal(actual.title, card.title || card.name, `title preserved for ${card.name}`);
    assert.equal(actual.category, card.category || 'General', `category preserved for ${card.name}`);
  }
  // Keep the reviewed ceiling from scripts/perf-budget.js. The combined
  // 3,032-card catalogue remains lazy-loaded; its gzip size is 69,811 bytes
  // with these settings and 69,673 bytes at level 9.
  assert(gzipSync(payload).byteLength <= 69 * 1024, 'the lite catalogue stays inside its 69 KiB gzip budget');
});
