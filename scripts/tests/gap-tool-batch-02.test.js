'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [
  'home-water-shutoff-map','home-filter-change-record','freezer-inventory-and-use-first','home-maintenance-seasonal-board','appliance-warranty-and-repair-ledger',
  'household-bill-due-date-board','subscription-renewal-audit','returns-and-refunds-deadline-tracker','moving-box-room-index','household-shared-task-rotation',
  'home-energy-use-trend-log','work-shift-handover-brief','meeting-decision-and-action-log','event-access-needs-coordinator','community-volunteer-shift-board',
  'document-renewal-lead-time-planner','digital-file-cleanup-plan','account-recovery-readiness-check','shared-equipment-loan-register','small-project-materials-and-waste-estimator'
];
test('second twenty tools are present across generated catalogue surfaces', () => {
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
test('second-batch cards keep entries session-only and avoid unsafe HTML rendering', () => {
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    assert.match(card, /not sent to a server or saved after refresh/);
    assert.match(card, /createTextNode/);
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/);
    assert.match(card, /aria-live="polite"/);
  }
});
test('sensitive workflows avoid asking for credentials or child identifying details', () => {
  const account = fs.readFileSync(path.join(root, 'cards/account-recovery-readiness-check.html'), 'utf8');
  const moving = fs.readFileSync(path.join(root, 'cards/moving-box-room-index.html'), 'utf8');
  const event = fs.readFileSync(path.join(root, 'cards/event-access-needs-coordinator.html'), 'utf8');
  assert.match(account, /Never enter passwords, one-time codes, recovery codes or full account identifiers/);
  assert.match(moving, /Avoid recording valuable-item details or security information/);
  assert.match(event, /Collect the minimum information necessary, with consent/);
});
