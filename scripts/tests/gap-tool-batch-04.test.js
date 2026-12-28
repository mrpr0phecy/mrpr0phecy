'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [
  'job-application-follow-through-board','interview-example-and-question-builder','invoice-follow-up-and-dispute-log','supplier-quote-request-brief','small-order-fulfilment-handoff',
  'backup-restore-drill-record','software-license-renewal-register','personal-data-request-deadline-log','phishing-report-first-actions','personal-information-exposure-response-map',
  'document-sharing-redaction-review','account-permission-review-ledger','shared-calendar-privacy-audit','event-change-notification-cascade','community-contact-tree-maintenance-check',
  'accessible-document-release-check','claim-source-verification-ledger','service-outage-impact-and-workaround-map','project-closeout-and-lessons-review','household-recall-and-safety-notice-check'
];
test('fourth twenty tools appear across catalogue, pages, and specs', () => {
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
test('fourth-batch tools preserve session privacy and safe accessible rendering', () => {
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    assert.match(card, /not sent to a server or saved after refresh/);
    assert.match(card, /createTextNode/);
    assert.match(card, /aria-live="polite"/);
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/);
  }
});
test('security and privacy tools explicitly avoid handling secrets', () => {
  const slugsWithCautions = ['phishing-report-first-actions','personal-information-exposure-response-map','document-sharing-redaction-review','account-permission-review-ledger','community-contact-tree-maintenance-check'];
  for (const slug of slugsWithCautions) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    assert.match(card, /never|do not|avoid|not enter|not include|not paste/i, slug);
  }
});
