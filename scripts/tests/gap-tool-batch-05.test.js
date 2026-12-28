'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [
  'public-feedback-evidence-to-action','consultation-response-evidence-map','community-survey-question-bias-review','multilingual-material-review-log','volunteer-shift-coverage-and-rest-board',
  'community-event-operations-checklist','pop-up-event-weather-decision-plan','accessible-event-arrival-path-check','venue-technology-check-and-cue-log','event-equipment-pack-and-return-ledger',
  'community-asset-loan-and-care-register','grant-deliverable-evidence-index','restricted-fund-spend-review','supplier-delivery-discrepancy-record','building-maintenance-request-followup',
  'service-complaint-timeline-builder','community-response-consent-tracker','interpretation-booking-requirements-brief','group-decision-and-dissent-record','neighbourhood-notice-distribution-plan'
];
test('fifth twenty tools are registered through the catalogue and full-page build', () => {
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
test('community and event workflows are session-only, locally rendered and accessible', () => {
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    assert.match(card, /not sent to a server or saved after refresh/);
    assert.match(card, /createTextNode/);
    assert.match(card, /aria-live="polite"/);
    assert.match(card, new RegExp(`<p id="${slug}-desc">`));
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/);
  }
});
test('consent, public decision, safety and finance boundaries are explicit', () => {
  const consent = fs.readFileSync(path.join(root, 'cards/community-response-consent-tracker.html'), 'utf8');
  const vote = fs.readFileSync(path.join(root, 'cards/group-decision-and-dissent-record.html'), 'utf8');
  const weather = fs.readFileSync(path.join(root, 'cards/pop-up-event-weather-decision-plan.html'), 'utf8');
  const finance = fs.readFileSync(path.join(root, 'cards/restricted-fund-spend-review.html'), 'utf8');
  assert.match(consent, /Consent is specific and may be withdrawn/);
  assert.match(vote, /does not replace a valid vote, consent process or delegated authority/);
  assert.match(weather, /current official warnings/);
  assert.match(finance, /not financial advice, accounting advice or legal advice/);
});
