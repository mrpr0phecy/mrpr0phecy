'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('home page keeps a compact 20-item newest shelf and preserves the full archive', () => {
  const home = read('index.html');
  const start = home.indexOf('<!--HOME-LATEST:BEGIN');
  const end = home.indexOf('<!--HOME-LATEST:END-->', start);
  assert.ok(start >= 0 && end > start, 'generated latest shelf markers exist');
  const shelf = home.slice(start, end);
  assert.equal((shelf.match(/class="xp-row"/g) || []).length, 20);
  assert.match(shelf, /Full archive: new\.html/);
  assert.match(home, /href="new\.html"/);

  const cards = JSON.parse(read('cards/cards.json'));
  const dated = cards.filter(card => card.added).length;
  const archive = read('new.html');
  const links = (archive.match(/href="tool\/[a-z0-9-]+\.html"/g) || []).length;
  assert.ok(dated > 20, 'this regression test covers a genuinely large archive');
  assert.ok(links >= dated, `archive has ${links} tool links for ${dated} dated cards`);
});
