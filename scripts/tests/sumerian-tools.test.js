'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }
const root = path.resolve(__dirname, '../..');
const slugs = [
  'sumerian-chronology-range-explorer', 'sumerian-city-state-context-explorer',
  'sumerian-cuneiform-development-timeline', 'mesopotamian-sexagesimal-place-value-lab',
  'ur-iii-sila-capacity-assumption-calculator', 'ur-iii-ration-ledger-sandbox',
  'sumerian-claim-evidence-matrix', 'gilgamesh-textual-layer-comparer',
  'standard-of-ur-scene-context-explorer', 'sumerian-history-source-citation-builder'
];

test('ten sourced Sumerian-history cards are generated, listed, and runnable', () => {
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'cards/cards.json'), 'utf8'));
  const lite = JSON.parse(fs.readFileSync(path.join(root, 'cards/cards-lite.json'), 'utf8'));
  const liteRows = Array.isArray(lite) ? lite : (lite.tools || []).flatMap((group, categoryIndex) =>
    Array.isArray(group) && group.some(Array.isArray)
      ? group.map(row => [row[0], row[1], categoryIndex])
      : group
  );
  const index = JSON.parse(fs.readFileSync(path.join(root, 'tools-index.json'), 'utf8'));
  for (const slug of slugs) {
    const cardPath = path.join(root, 'cards', slug + '.html');
    const card = fs.readFileSync(cardPath, 'utf8');
    const entry = catalogue.find(item => item.name === slug);
    assert.ok(entry, `${slug} is registered`);
    assert.equal(entry.category, 'Museum & Collection');
    assert.ok(liteRows.some(item => Array.isArray(item) ? item[0] === slug : item.n === slug));
    assert.ok(index.tools.some(item => item.slug === slug), `${slug} is in the search index`);
    assert.ok(fs.existsSync(path.join(root, 'tool', slug + '.html')), `${slug} has a standalone page`);
    assert.ok(fs.readFileSync(path.join(root, 'new.html'), 'utf8').includes(`tool/${slug}.html`), `${slug} is in the new-tools archive`);
    assert.ok(fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').includes(`/tool/${slug}.html`), `${slug} is in the sitemap`);
    assert.match(card, /https:\/\//, `${slug} cites external references`);
    assert.match(card, /data-sumerian-tool=/);
    assert.match(card, /data-result/);
    const specPath = path.join(root, 'api/tools', slug + '.json');
    const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
    assert.ok(spec.inputs.length > 0, `${slug} publishes addressable controls`);
    assert.ok(spec.sources.length > 0, `${slug} publishes relevant source URLs`);
  }
});

test('published specs keep source lists specific to each historical tool', () => {
  const standard = JSON.parse(fs.readFileSync(path.join(root, 'api/tools/standard-of-ur-scene-context-explorer.json'), 'utf8'));
  const gilgamesh = JSON.parse(fs.readFileSync(path.join(root, 'api/tools/gilgamesh-textual-layer-comparer.json'), 'utf8'));
  const measures = JSON.parse(fs.readFileSync(path.join(root, 'api/tools/ur-iii-sila-capacity-assumption-calculator.json'), 'utf8'));
  assert.deepEqual(standard.sources, ['https://www.britishmuseum.org/collection/object/W_1928-1010-3']);
  assert.ok(gilgamesh.sources.includes('https://www.metmuseum.org/essays/gilgamesh'));
  assert.ok(!gilgamesh.sources.some(url => url.includes('britishmuseum.org')));
  assert.ok(measures.sources.includes('https://cdli.earth/articles/cdlj/2009-1'));
});

test('Sumerian timeline, context, and uncertainty notices render for the selected period', () => {
  const file = path.join(root, 'cards/sumerian-city-state-context-explorer.html');
  const dom = new JSDOM(fs.readFileSync(file, 'utf8'), { runScripts: 'dangerously' });
  try {
    const { document, Event } = dom.window;
    const root = document.querySelector('[data-sumerian-tool="city"]');
    const city = root.querySelector('[name="city"]'); city.value = 'Ur';
    const period = root.querySelector('[name="period"]'); period.value = 'Ur III';
    period.dispatchEvent(new Event('change', { bubbles: true }));
    assert.match(root.querySelector('[data-result]').textContent, /centre of the Third Dynasty of Ur/);
    assert.match(root.querySelector('[data-result]').textContent, /not a map of borders/);
  } finally { dom.window.close(); }
});

test('base-60 converter performs place-value arithmetic and rejects malformed strings', () => {
  const dom = new JSDOM(fs.readFileSync(path.join(root, 'cards/mesopotamian-sexagesimal-place-value-lab.html'), 'utf8'), { runScripts: 'dangerously' });
  try {
    const { document, Event } = dom.window;
    const root = document.querySelector('[data-sumerian-tool="base60"]');
    const input = root.querySelector('[name="sexagesimal"]');
    input.value = '1:02:03'; input.dispatchEvent(new Event('input', { bubbles: true }));
    assert.match(root.querySelector('[data-result]').textContent, /3,723 \(base 10\)/);
    input.value = '1:88'; input.dispatchEvent(new Event('input', { bubbles: true }));
    assert.match(root.querySelector('[data-result]').textContent, /Use base-60 digits from 0 to 59/);
  } finally { dom.window.close(); }
});

test('rations use visitor assumptions and safe literal text; they do not invent a fixed historical allowance', () => {
  const dom = new JSDOM(fs.readFileSync(path.join(root, 'cards/ur-iii-ration-ledger-sandbox.html'), 'utf8'), { runScripts: 'dangerously' });
  try {
    const { document, Event } = dom.window;
    const root = document.querySelector('[data-sumerian-tool="ration"]');
    root.querySelector('[name="group"]').value = '<script>bad</script>';
    root.querySelector('[name="people"]').value = '12';
    root.querySelector('[name="amount"]').value = '30';
    root.querySelector('[name="months"]').value = '3';
    root.querySelector('[name="months"]').dispatchEvent(new Event('input', { bubbles: true }));
    const output = root.querySelector('[data-result]');
    assert.match(output.textContent, /1,080 sila₃/);
    assert.equal(output.querySelector('script'), null);
    assert.match(output.textContent, /not a claim that this was a standard Sumerian ration/);
  } finally { dom.window.close(); }
});
