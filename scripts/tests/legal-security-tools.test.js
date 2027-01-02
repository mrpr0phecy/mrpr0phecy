#!/usr/bin/env node
'use strict';
// Behaviour and design coverage for the twenty legal/security planning tools.
// Run with: node --test scripts/tests/legal-security-tools.test.js
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
const CARDS = path.join(ROOT, 'cards');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }

const SLUGS = [
  'contract-clause-cross-reference-checker', 'court-bundle-pagination-planner',
  'legal-citation-format-checker', 'conflict-of-interest-disclosure-worksheet',
  'legal-hold-scope-recorder', 'legal-document-retention-schedule-planner',
  'matter-budget-time-entry-reconciliation', 'signature-completeness-checker',
  'legal-document-version-supersession-checker', 'legal-privilege-label-consistency-checker',
  'security-incident-tabletop-facilitator', 'security-awareness-lesson-planner',
  'security-asset-ownership-criticality-register', 'security-patch-exception-register',
  'vulnerability-remediation-rollout-planner', 'security-incident-stakeholder-update-builder',
  'access-recertification-campaign-planner', 'security-control-test-evidence-recorder',
  'security-vulnerability-disclosure-coordinator', 'security-metrics-definition-checker',
];

function mount(slug) {
  const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="grid"></div></body></html>', {
    runScripts: 'outside-only', pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/',
    beforeParse(window) {
      window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      window.navigator.clipboard = { writeText: () => Promise.resolve() };
      window.URL.createObjectURL = () => 'blob:legal-security-test';
      window.URL.revokeObjectURL = () => {};
    },
  });
  const { window } = dom;
  const doc = window.document;
  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  scripts.forEach(s => s.remove());
  const wrapper = doc.createElement('div');
  wrapper.innerHTML = parsed.body.innerHTML;
  doc.getElementById('grid').appendChild(wrapper);
  for (const s of scripts) window.eval(s.textContent);
  return {
    window, doc,
    close() { window.close(); },
    $(id) { return doc.getElementById(slug + '-' + id); },
    raw(id) { return (this.$(id).textContent || '').trim(); },
    text(id) { return this.raw(id).replace(/\s+/g, ' '); },
    set(id, value) {
      const el = this.$(id);
      el.value = String(value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    check(id, checked = true) {
      const el = this.$(id); el.checked = checked;
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    click(id) { this.$(id).click(); },
  };
}

function run(slug, values = {}) {
  const t = mount(slug);
  for (const [id, value] of Object.entries(values)) t.set(id, value);
  t.click('BUILD');
  return t;
}

const browserTest = (name, fn) => test(name, { skip: !JSDOM && 'jsdom is not installed (see AGENTS.md §2)' }, fn);

test('all twenty legal and security cards follow the repository instrument design contract', () => {
  for (const slug of SLUGS) {
    const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
    const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
    assert.ok(css, slug + ' has scoped card CSS');
    assert.doesNotMatch(css, /#(?:67e8f9|fbbf24)|linear-gradient|min-height:40px|border-radius:(?:8|11|13)px/i, slug + ' retained a non-repository style');
    assert.match(css, /--ae-action:var\(--accent,#ffd700\)/, slug + ' action token');
    assert.match(css, /--ae-readout:var\(--readout,#d4af37\)/, slug + ' readout token');
    assert.match(css, /--ae-line:var\(--grey-soft,rgba\(85,85,85,\.82\)\)/, slug + ' structural grey token');
    assert.match(css, new RegExp(`#${slug}-root button\\{[^}]*min-height:44px`), slug + ' button target');
    assert.match(css, /font-family:var\(--ae-mono\)/, slug + ' instrument readout font');
    assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, slug + ' reduced motion');
    assert.match(css, /@media \(forced-colors:active\)/, slug + ' forced colours');
    assert.ok(html.includes(`id="${slug}-BUILD" aria-controls="${slug}-OUT"`), slug + ' build/output relationship');
  }
});

test('all twenty new cards are registered in their existing categories', () => {
  const cards = JSON.parse(fs.readFileSync(path.join(CARDS, 'cards.json'), 'utf8'));
  const found = cards.filter(card => SLUGS.includes(card.name));
  assert.equal(found.length, 20);
  for (const slug of SLUGS.slice(0, 10)) assert.equal(found.find(c => c.name === slug).category, 'Legal & Professional');
  for (const slug of SLUGS.slice(10)) assert.equal(found.find(c => c.name === slug).category, 'Intelligence & Security');
});

browserTest('all twenty cards initialise offline with local reports and unique ids', () => {
  for (const slug of SLUGS) {
    const t = mount(slug);
    try {
      assert.ok(t.doc.getElementById(slug + '-root').getAttribute('data-ready'), slug);
      assert.ok(t.raw('OUT').length > 0, slug + ' did not initialise');
      assert.match(t.text('STATUS'), /Updated locally/);
      const ids = Array.from(t.doc.querySelectorAll('[id]')).map(e => e.id);
      assert.strictEqual(ids.length, new Set(ids).size, slug + ' duplicate id');
    } finally { t.close(); }
  }
});

browserTest('contract checker reports missing targets and self references', () => {
  const t = run('contract-clause-cross-reference-checker', { CLAUSES: '1.1 | Payment | 1.2\n1.2 | Confidentiality | 1.1, 9.9\n1.3 | Termination | 1.3' });
  assert.match(t.raw('OUT'), /1\.2 → 9\.9/);
  assert.match(t.raw('OUT'), /1\.3 → 1\.3/);
  t.set('CLAUSES', '1.1 | Payment | —\n1.1 | Duplicate | —'); t.click('BUILD');
  assert.match(t.text('STATUS'), /Duplicate clause ID: 1\.1/);
  t.close();
});

browserTest('bundle planner calculates continuous page ranges and validates counts', () => {
  const t = run('court-bundle-pagination-planner', { START_PAGE: '10', ITEMS: 'Cover | 2\nStatement | 12\nExhibit | 8' });
  assert.match(t.raw('OUT'), /Cover \| 10–11/);
  assert.match(t.raw('OUT'), /Statement \| 12–23/);
  assert.match(t.raw('OUT'), /Exhibit \| 24–31/);
  assert.match(t.raw('OUT'), /Total bundle pages: 22/);
  t.set('ITEMS', 'Cover | 0'); t.click('BUILD');
  assert.match(t.text('STATUS'), /positive whole number/);
  t.close();
});

browserTest('citation checker reports field and duplicate issues', () => {
  const t = run('legal-citation-format-checker', { CITATIONS: 'case | Smith v Jones | 2024 | \ncase | Smith v Jones | 2024 | EWCA\nstatute | Act | 20x | Parliament' });
  assert.match(t.raw('OUT'), /court or issuer is required/);
  assert.match(t.raw('OUT'), /Duplicate citation: Smith v Jones/);
  assert.match(t.raw('OUT'), /year must be four digits/);
  t.close();
});

browserTest('conflict worksheet keeps open mitigation visible and rejects duplicate people', () => {
  const t = mount('conflict-of-interest-disclosure-worksheet');
  assert.match(t.raw('OUT'), /OPEN MITIGATION \/ REVIEW[\s\S]*B\. Chair/);
  t.set('DISCLOSURES', 'A. Reviewer | Partner | Recuse\nA. Reviewer | Partner | Recuse'); t.click('BUILD');
  assert.match(t.text('STATUS'), /Duplicate person: A\. Reviewer/);
  t.close();
});

browserTest('legal hold recorder validates its date range and flags missing systems', () => {
  const t = mount('legal-hold-scope-recorder');
  assert.match(t.raw('OUT'), /Confirm systems for Carol/);
  t.set('END_DATE', '2025-12-31'); t.click('BUILD');
  assert.match(t.text('STATUS'), /End date cannot be before the start date/);
  t.close();
});

browserTest('retention planner uses trigger dates and preserves legal holds', () => {
  const t = mount('legal-document-retention-schedule-planner');
  assert.match(t.raw('OUT'), /Contracts \| review 2026-12-31/);
  assert.match(t.raw('OUT'), /Correspondence \| review 2026-06-30[\s\S]*LEGAL HOLD — RETAIN/);
  t.set('DOCUMENTS', 'Contracts | 7 | 2020-02-29 | no'); t.click('BUILD');
  assert.match(t.raw('OUT'), /review 2027-02-28/);
  t.set('DOCUMENTS', 'Contracts | 7 | 2026-02-30 | no'); t.click('BUILD');
  assert.match(t.text('STATUS'), /valid YYYY-MM-DD date/);
  t.close();
});

browserTest('matter budget reconciles amounts, duplicates and invalid dates', () => {
  const t = mount('matter-budget-time-entry-reconciliation');
  assert.match(t.raw('OUT'), /Total entered: 350\.00/);
  assert.match(t.raw('OUT'), /Remaining: 650\.00/);
  t.set('BUDGET', '100'); t.click('BUILD');
  assert.match(t.raw('OUT'), /OVER BUDGET by 250\.00/);
  t.set('ENTRIES', '2026-02-30 | Alice | 2 | 100'); t.click('BUILD');
  assert.match(t.text('STATUS'), /valid YYYY-MM-DD date/);
  t.set('ENTRIES', '2026-12-01 | Alice | 2 | 100\n2026-12-01 | Alice | 2 | 100'); t.click('BUILD');
  assert.match(t.raw('OUT'), /POSSIBLE DUPLICATES/);
  t.close();
});

browserTest('signature checker validates dates and required witness details', () => {
  const t = mount('signature-completeness-checker');
  assert.match(t.raw('OUT'), /Bob: required signature is not signed/);
  assert.match(t.raw('OUT'), /Bob: witness or notary is missing/);
  t.set('SIGNATORIES', 'Alice | required | signed | 2026-02-30 | no | \nBob | required | signed | 2026-12-01 | yes | '); t.click('BUILD');
  assert.match(t.raw('OUT'), /Alice: signed date must be a valid YYYY-MM-DD date/);
  assert.match(t.raw('OUT'), /Bob: witness or notary is missing/);
  t.close();
});

browserTest('version checker finds current versions, missing links and cycles', () => {
  const t = mount('legal-document-version-supersession-checker');
  assert.match(t.raw('OUT'), /Current version\(s\): v3/);
  t.set('VERSIONS', 'v1 | 2026-01-01 | v2\nv2 | 2026-02-01 | v1'); t.click('BUILD');
  assert.match(t.raw('OUT'), /CIRCULAR DEPENDENCY/);
  t.set('VERSIONS', 'v1 | 2026-01-01 | —\nv2 | 2026-02-01 | v9'); t.click('BUILD');
  assert.match(t.raw('OUT'), /v2 → v9/);
  t.close();
});

browserTest('privilege checker flags external distribution without deciding privilege', () => {
  const t = run('legal-privilege-label-consistency-checker', { DOCUMENTS: 'Secret | privileged | solicitor-client | external\nReview me | review | — | internal' });
  assert.match(t.raw('OUT'), /external distribution requires review/);
  assert.match(t.raw('OUT'), /Review me: privilege basis is missing/);
  t.close();
});

browserTest('tabletop facilitator requires objectives and retains inject evidence prompts', () => {
  const t = mount('security-incident-tabletop-facilitator');
  assert.match(t.raw('OUT'), /Hour 30 \| Containment decision/);
  assert.match(t.raw('OUT'), /EVIDENCE TO CAPTURE/);
  t.set('OBJECTIVES', ''); t.click('BUILD');
  assert.match(t.text('STATUS'), /Add at least one objective/);
  t.close();
});

browserTest('awareness planner schedules topics and flags a time mismatch', () => {
  const t = run('security-awareness-lesson-planner', { MINUTES: '30', TOPICS: 'Phishing | 10\nPasswords | 20' });
  assert.match(t.raw('OUT'), /Phishing \| 00:00–00:10/);
  assert.match(t.raw('OUT'), /Passwords \| 00:10–00:30/);
  assert.match(t.raw('OUT'), /Topic durations match the session/);
  t.set('MINUTES', '45'); t.click('BUILD');
  assert.match(t.raw('OUT'), /REVIEW: topic durations do not match/);
  t.close();
});

browserTest('asset register reports an unowned asset instead of rejecting the row', () => {
  const t = run('security-asset-ownership-criticality-register', { ASSETS: 'Unowned laptop |  | high | internal | MDM' });
  assert.match(t.raw('OUT'), /Unowned laptop \| owner: UNASSIGNED/);
  assert.match(t.raw('OUT'), /Unowned assets: Unowned laptop/);
  t.close();
});

browserTest('patch exceptions flag expiry and missing compensating controls', () => {
  const t = mount('security-patch-exception-register');
  assert.match(t.raw('OUT'), /Server B[\s\S]*EXPIRED/);
  t.set('EXCEPTIONS', 'Server A | CVE-2026-0001 | high | 2026-12-31 | '); t.click('BUILD');
  assert.match(t.raw('OUT'), /compensating control is missing/);
  t.set('EXCEPTIONS', 'Server A | CVE-2026-0001 | high | 2026-02-30 | Isolated'); t.click('BUILD');
  assert.match(t.text('STATUS'), /valid YYYY-MM-DD date/);
  t.close();
});

browserTest('remediation planner sorts risk waves and marks overdue targets', () => {
  const t = run('vulnerability-remediation-rollout-planner', { VULNERABILITIES: 'Low | low | 1 | 2027-01-01 | IT\nCritical | critical | 2 | 2026-12-01 | Security' });
  assert.ok(t.raw('OUT').indexOf('Wave 1 | Critical') < t.raw('OUT').indexOf('Wave 3 | Low'));
  assert.match(t.raw('OUT'), /Critical[\s\S]*OVERDUE/);
  assert.match(t.raw('OUT'), /Total affected assets entered: 3/);
  t.close();
});

browserTest('stakeholder update keeps incident status and validates the next update', () => {
  const t = run('security-incident-stakeholder-update-builder', { INCIDENT_STATUS: 'Contained' });
  assert.match(t.raw('OUT'), /Status: Contained/);
  t.set('NEXT_UPDATE', ''); t.click('BUILD');
  assert.match(t.text('STATUS'), /Next update is required/);
  t.close();
});

browserTest('access recertification batches users and reports missing managers', () => {
  const t = mount('access-recertification-campaign-planner');
  assert.match(t.raw('OUT'), /Missing managers: Bob/);
  t.set('USERS', 'Alice | Finance |  | 2025-01-01\nBob | Engineering | Manager | 2026-12-01');
  t.set('BATCH_SIZE', '1'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Missing managers: Alice/);
  assert.match(t.raw('OUT'), /Reviews over one year old[\s\S]*Alice/);
  assert.match(t.raw('OUT'), /Batch 1 \| Alice/);
  assert.match(t.raw('OUT'), /Batch 2 \| Bob/);
  t.close();
});

browserTest('control evidence recorder counts results and flags missing evidence', () => {
  const t = mount('security-control-test-evidence-recorder');
  assert.match(t.raw('OUT'), /Passed: 1 \| Failed: 1 \| Not tested: 0/);
  assert.match(t.raw('OUT'), /EVIDENCE MISSING[\s\S]*Access review/);
  t.set('CONTROL_TESTS', 'MFA enforcement | 2026-12-01 | Alice | pass | MFA report #42'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Every completed test has an evidence reference/);
  t.close();
});

browserTest('disclosure coordinator calculates targets and rejects reversed dates', () => {
  const t = mount('security-vulnerability-disclosure-coordinator');
  assert.match(t.raw('OUT'), /TRIAGE TARGET\n2026-12-02/);
  assert.match(t.raw('OUT'), /REMEDIATION TARGET\n2026-12-08/);
  t.set('DISCLOSURE', '2026-11-01'); t.click('BUILD');
  assert.match(t.text('STATUS'), /Disclosure date cannot be before the received date/);
  t.close();
});

browserTest('metric checker calculates rates and reports incomplete definitions', () => {
  const t = mount('security-metrics-definition-checker');
  assert.match(t.raw('OUT'), /Mean time to respond \| rate: 12\.00/);
  assert.match(t.raw('OUT'), /Access review completion \| rate: 0\.90/);
  t.set('METRICS', 'Zero denominator | 5 | 0 | A rate |  | Monthly'); t.click('BUILD');
  assert.match(t.raw('OUT'), /denominator is zero; rate is undefined/);
  assert.match(t.raw('OUT'), /owner is missing/);
  t.set('METRICS', 'Metric | 1 | 2 | Definition | Owner | Fortnightly'); t.click('BUILD');
  assert.match(t.raw('OUT'), /unsupported cadence Fortnightly/);
  t.close();
});
