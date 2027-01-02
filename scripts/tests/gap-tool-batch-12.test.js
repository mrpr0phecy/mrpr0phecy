'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [
  'tenant-checkout-condition-record','rental-deposit-document-question-list','event-food-allergy-communication-plan','meeting-participation-agreement-planner','care-review-question-preparation-card',
  'small-organization-web-content-review-queue','neighbor-conversation-preparation-card','insurance-claim-fact-timeline','public-service-call-script-builder','family-care-coordination-board',
  'community-donation-distribution-planner','grant-outcome-reporting-closeout','home-service-visit-preparation-sheet','school-transition-handover-pack','transport-assistance-request-planner',
  'organizational-data-incident-first-notes','event-volunteer-accessibility-roles','personal-document-access-request-tracker','home-repair-work-completion-checklist','shared-property-decision-record'
];
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('twelfth batch appears in searchable catalogue, sitemap, standalone routes and API', () => {
  const cards = JSON.parse(read('cards/cards.json'));
  const list = read('tools.html'), sitemap = read('sitemap.xml');
  for (const slug of slugs) {
    assert.ok(cards.some(card => card.name === slug), `${slug} in cards.json`);
    assert.ok(list.includes(`data-slug="${slug}"`), `${slug} crawlable in the directory`);
    assert.ok(sitemap.includes(`/tool/${slug}.html`), `${slug} in sitemap`);
    assert.ok(fs.existsSync(path.join(root, `tool/${slug}.html`)), `${slug} standalone page`);
    assert.equal(JSON.parse(read(`api/tools/${slug}.json`)).slug, slug);
  }
});

test('twelfth batch keeps entries local and includes specific boundaries for sensitive tasks', () => {
  for (const slug of slugs) {
    const card = read(`cards/${slug}.html`);
    assert.match(card, /not sent to a server or saved after refresh/, slug);
    assert.match(card, /createTextNode/, slug);
    assert.match(card, /aria-live="polite"/, slug);
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/, slug);
  }
  assert.match(read('cards/care-review-question-preparation-card.html'), /not medical advice/);
  assert.match(read('cards/insurance-claim-fact-timeline.html'), /not financial or legal advice/);
  assert.match(read('cards/organizational-data-incident-first-notes.html'), /Do not upload or copy affected data/);
});
