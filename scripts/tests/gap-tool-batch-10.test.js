'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }
const root = path.resolve(__dirname, '../..');
const slugs = [
  'reusable-asset-rotation-planner','food-storage-label-drafter','translation-request-organizer','itinerary-sharing-minimizer','temporary-absence-home-checklist',
  'support-network-check-in-planner','health-source-comparison-card','routine-change-experiment-log','podcast-research-citation-ledger','oral-history-consent-planner',
  'translation-review-checklist','workshop-run-of-show-planner','creative-version-decision-log','photo-archive-metadata-cleanup-plan','exhibition-interpretation-planner',
  'neighborhood-skill-swap-organizer','public-space-observation-log','professional-development-evidence-diary','work-interruption-recovery-card','portfolio-project-story-builder'
];
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('tenth batch is discoverable as cards, standalone pages and API specs', () => {
  const cards = JSON.parse(read('cards/cards.json'));
  const catalogue = read('tools.html'), sitemap = read('sitemap.xml');
  for (const slug of slugs) {
    assert.ok(cards.some(card => card.name === slug), `${slug} in catalogue`);
    assert.ok(catalogue.includes(`data-slug="${slug}"`), `${slug} in crawlable list`);
    assert.ok(sitemap.includes(`/tool/${slug}.html`), `${slug} in sitemap`);
    assert.ok(fs.existsSync(path.join(root, `tool/${slug}.html`)), `${slug} has standalone route`);
    assert.equal(JSON.parse(read(`api/tools/${slug}.json`)).slug, slug);
  }
});

test('tenth-batch tools stay session-only, escape user content and disclose appropriate boundaries', () => {
  for (const slug of slugs) {
    const card = read(`cards/${slug}.html`);
    assert.match(card, /not sent to a server or saved after refresh/, slug);
    assert.match(card, /createTextNode/, slug);
    assert.match(card, /aria-live="polite"/, slug);
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/, slug);
  }
  assert.match(read('cards/food-storage-label-drafter.html'), /does not determine whether food is safe/);
  assert.match(read('cards/itinerary-sharing-minimizer.html'), /Do not enter booking references/);
  assert.match(read('cards/oral-history-consent-planner.html'), /informed, voluntary/);
});

async function run(slug, values) {
  const dom = new JSDOM(`<main>${read(`cards/${slug}.html`)}</main>`, {
    runScripts: 'dangerously', url: 'https://tools.test/cards/test.html'
  });
  const w = dom.window;
  for (const [label, value] of Object.entries(values)) {
    const field = [...w.document.querySelectorAll('[data-field]')].find(node => node.dataset.label === label);
    assert.ok(field, `${slug} includes field ${label}`);
    field.value = value;
  }
  w.document.querySelector('form[data-form]').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const result = w.document.querySelector('[data-entries] .computed')?.textContent || '';
  dom.window.close();
  return result;
}

test('food labels stay literal and workshop timing totals are transparent', async () => {
  const label = await run('food-storage-label-drafter', {
    'Contents': '<soup & beans>', 'Prepared or opened date': '2026-12-18',
    'Storage location': 'fridge shelf', 'Use-by or discard date from a trusted source': '2026-12-19',
    'Allergen / handling note to preserve': 'Contains wheat'
  });
  assert.match(label, /LABEL DRAFT/);
  assert.match(label, /<soup & beans>/, 'the draft remains literal text rather than markup');
  assert.match(label, /Verify every detail against the package/);
  assert.match(await run('workshop-run-of-show-planner', {
    'Activity one minutes': '20', 'Activity two minutes': '25', 'Activity three minutes': '15',
    'Activity four minutes': '10', 'Time available minutes': '90'
  }), /70 minutes; 20 minutes remain/);
});
