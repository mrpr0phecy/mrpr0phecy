'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [
  'rental-move-in-condition-evidence-log','rental-move-out-return-handoff','warranty-claim-evidence-pack','personal-record-retention-map','email-attachment-pre-send-review',
  'calendar-invitation-minimum-detail-check','qr-poster-destination-and-expiry-review','unexpected-payment-request-pause-plan','public-service-call-preparation-card','care-preference-handoff-with-consent',
  'travel-itinerary-offline-essentials-card','online-resale-listing-privacy-review','charitable-donation-receipt-and-restriction-log','shared-food-stock-transfer-record','published-correction-and-retraction-log',
  'land-access-permission-and-condition-log','small-team-remote-outage-continuity-card','home-access-visit-verification-plan','document-version-and-approval-register','community-accessibility-feedback-closeout'
];
test('sixth twenty tools are registered in the catalogue, page set and machine specs', () => {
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
test('sixth-batch tools stay session-only and safe for user-entered text', () => {
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    assert.match(card, /not sent to a server or saved after refresh/);
    assert.match(card, /createTextNode/);
    assert.match(card, /aria-live="polite"/);
    assert.match(card, new RegExp(`<p id="${slug}-desc">`));
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/);
  }
});
test('sensitive scenarios provide specific boundaries and safe next steps', () => {
  const payment = fs.readFileSync(path.join(root, 'cards/unexpected-payment-request-pause-plan.html'), 'utf8');
  const food = fs.readFileSync(path.join(root, 'cards/shared-food-stock-transfer-record.html'), 'utf8');
  const land = fs.readFileSync(path.join(root, 'cards/land-access-permission-and-condition-log.html'), 'utf8');
  const care = fs.readFileSync(path.join(root, 'cards/care-preference-handoff-with-consent.html'), 'utf8');
  assert.match(payment, /not financial advice/);
  assert.match(payment, /Do not use contact details supplied in the suspicious message/);
  assert.match(food, /does not establish that food is safe to distribute/);
  assert.match(land, /Obtain permission from the authorized landholder before entry/);
  assert.match(care, /specific, informed permission/);
});
