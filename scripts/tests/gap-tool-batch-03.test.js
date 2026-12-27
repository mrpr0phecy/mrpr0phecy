'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [
  'repair-quote-scope-comparator','project-deadline-backplanner','variable-income-bill-calendar','household-repair-priority-triage','vehicle-service-history-and-next-check',
  'travel-packing-and-owner-list','device-transfer-privacy-checklist','care-visit-consent-and-handoff-note','appointment-preparation-question-sheet','school-event-volunteer-brief',
  'meeting-accessibility-run-sheet','community-issue-evidence-log','reusable-container-return-ledger','household-waste-sorting-reference','shared-trip-cost-settlement-notes',
  'product-unit-price-comparison','meal-recipe-batch-scaling-notes','lost-property-follow-up-log','home-visit-preparation-checklist','small-event-run-of-show-builder'
];
test('third twenty tools are registered across generated catalogue surfaces', () => {
  const cards = JSON.parse(fs.readFileSync(path.join(root, 'cards/cards.json'), 'utf8'));
  const catalog = fs.readFileSync(path.join(root, 'tools.html'), 'utf8');
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  for (const slug of slugs) {
    assert.ok(cards.some(card => card.name === slug), slug);
    assert.ok(catalog.includes(`data-slug="${slug}"`), slug);
    assert.ok(sitemap.includes(`/tool/${slug}.html`), slug);
    const page = fs.readFileSync(path.join(root, `tool/${slug}.html`), 'utf8');
    const spec = JSON.parse(fs.readFileSync(path.join(root, `api/tools/${slug}.json`), 'utf8'));
    assert.ok(page.includes('data-form'), slug);
    assert.equal(spec.slug, slug);
    assert.ok(spec.inputs.length, slug);
  }
});
test('cards remain session-only, accessible, and safe for entered text', () => {
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    assert.match(card, /not sent to a server or saved after refresh/);
    assert.match(card, /createTextNode/);
    assert.match(card, /aria-live="polite"/);
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/);
  }
});
test('comparison calculators validate inputs and explain limits', () => {
  const unit = fs.readFileSync(path.join(root, 'cards/product-unit-price-comparison.html'), 'utf8');
  const meal = fs.readFileSync(path.join(root, 'cards/meal-recipe-batch-scaling-notes.html'), 'utf8');
  assert.match(unit, /Unit prices/);
  assert.match(unit, /quantities above zero/);
  assert.match(unit, /fees, usable quantity and quality differences/);
  assert.match(meal, /Ingredient scale factor/);
  assert.match(meal, /separately verify cooking method, timing and food safety/);
  const device = fs.readFileSync(path.join(root, 'cards/device-transfer-privacy-checklist.html'), 'utf8');
  assert.match(device, /cannot confirm data erasure/);
  assert.match(device, /never record passwords or recovery codes/);
});
