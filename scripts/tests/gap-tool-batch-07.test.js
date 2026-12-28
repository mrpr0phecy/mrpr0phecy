'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const slugs = [
  'password-manager-migration-preflight','device-recycling-data-wipe-handoff','domain-renewal-ownership-handoff','digital-account-closure-dependency-map','web-redirect-change-preflight',
  'accessible-document-export-check','class-project-contribution-agreement','assignment-source-note-capture','lesson-materials-accessibility-preflight','classroom-device-loan-and-return-log',
  'library-donation-acceptance-review','research-dataset-release-decision-log','dataset-readme-completeness-review','open-source-release-file-preflight','creative-media-credit-and-license-ledger',
  'photo-consent-release-process-check','community-report-anonymization-preflight','code-snippet-license-attribution-check','accessible-presentation-delivery-preflight','public-instruction-version-and-retirement-log'
];
test('seventh twenty tools are registered across public and machine catalogue surfaces', () => {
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
test('seventh-batch tools remain offline, session-only, accessible and safely rendered', () => {
  for (const slug of slugs) {
    const card = fs.readFileSync(path.join(root, `cards/${slug}.html`), 'utf8');
    assert.match(card, /not sent to a server or saved after refresh/);
    assert.match(card, /createTextNode/);
    assert.match(card, /aria-live="polite"/);
    assert.match(card, new RegExp(`<p id="${slug}-desc">`));
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/);
  }
});
test('security, research and reuse caveats are explicit', () => {
  const vault = fs.readFileSync(path.join(root, 'cards/password-manager-migration-preflight.html'), 'utf8');
  const erase = fs.readFileSync(path.join(root, 'cards/device-recycling-data-wipe-handoff.html'), 'utf8');
  const dataset = fs.readFileSync(path.join(root, 'cards/research-dataset-release-decision-log.html'), 'utf8');
  const media = fs.readFileSync(path.join(root, 'cards/creative-media-credit-and-license-ledger.html'), 'utf8');
  assert.match(vault, /Never enter, paste or upload passwords, recovery codes or exported vault files/);
  assert.match(erase, /cannot verify secure erasure/);
  assert.match(dataset, /De-identification is not a guarantee against re-identification/);
  assert.match(media, /A search result or credit alone does not grant permission/);
});
