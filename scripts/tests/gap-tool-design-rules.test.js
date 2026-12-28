'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].flatMap(n => {
  const batch = n < 10 ? `0${n}` : String(n);
  const source = fs.readFileSync(path.join(root, `scripts/build-gap-tool-batch-${batch}.py`), 'utf8');
  return [...source.matchAll(/^\('([a-z0-9-]+)'/gm)].map(match => match[1]);
});

test('all 240 gap tools follow the catalogue visual, responsive, and accessible card contract', () => {
  assert.equal(slugs.length, 240);
  assert.equal(new Set(slugs).size, 240, 'tool slugs are unique');
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    assert.match(card, new RegExp(`<section class="gap-tool" id="${slug}"`), slug);
    assert.match(card, new RegExp(`<p id="${slug}-desc">`), `${slug}: catalogue description hook`);
    assert.match(card, /--gap-accent:var\(--accent,#ffd700\)/, slug);
    assert.match(card, /--gap-readout:#d4af37/, slug);
    assert.match(card, /--gap-line:rgba\(85,85,85,\.9\)/, slug);
    assert.match(card, /min-height:44px/, `${slug}: touch target`);
    assert.match(card, /font-size:16px/, `${slug}: mobile input zoom prevention`);
    assert.match(card, /:focus-visible/, `${slug}: keyboard focus`);
    assert.match(card, /forced-colors:active/, `${slug}: forced-colors support`);
    assert.match(card, /aria-live="polite"/, `${slug}: announced status`);
    assert.match(card, /not sent to a server or saved after refresh/, `${slug}: privacy disclosure`);
    assert.doesNotMatch(card, /#(?:a8dcc7|f1d29a|50947d|14231f|11191b|526d63|61776b|1c2b25)/i, `${slug}: no off-palette green treatment`);
    const ids = [...card.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${slug}: unique IDs`);
    for (const match of card.matchAll(/<label for="([^"]+)"/g)) {
      assert.ok(ids.includes(match[1]), `${slug}: label target ${match[1]} exists`);
    }
  }
});
