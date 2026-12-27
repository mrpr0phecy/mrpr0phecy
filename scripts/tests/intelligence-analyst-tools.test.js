#!/usr/bin/env node
'use strict';
// Behaviour tests for the twenty offline intelligence-analyst workspace cards.
// Run with: node --test scripts/tests/intelligence-analyst-tools.test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
const CARDS = path.join(ROOT, 'cards');
let JSDOM;
try {
  ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom'));
} catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (e) {
    console.log('NOTE: jsdom not installed — intelligence-analyst tests skipped');
    process.exit(0);
  }
}

const SLUGS = [
  'analyst-case-brief',
  'intelligence-notebook',
  'chronology-conflict-reviewer',
  'source-provenance-register',
  'source-reliability-worksheet',
  'entity-alias-cross-reference',
  'requirements-coverage-matrix',
  'corroboration-independence-grid',
  'confidence-calibration-log',
  'red-team-review-checklist',
  'indicator-warning-log',
  'risk-assessment-matrix',
  'threat-model-worksheet',
  'cyber-risk-readiness-checklist',
  'data-minimisation-planner',
  'information-handling-review',
  'disclosure-release-review',
  'analysis-quality-gate',
  'collection-requirements-brief',
  'analyst-handover-brief',
];

function mount(slug) {
  const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="grid"></div></body></html>', {
    runScripts: 'outside-only', pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/',
    beforeParse(window) {
      window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      window.navigator.clipboard = { writeText: () => Promise.resolve() };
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

test('all twenty analyst cards initialise offline with local reports', () => {
  for (const slug of SLUGS) {
    const t = mount(slug);
    assert.ok(t.doc.getElementById(slug + '-root').getAttribute('data-ready'), slug);
    assert.ok(t.raw('OUT').length > 0, slug + ' did not initialise');
    const ids = Array.from(t.doc.querySelectorAll('[id]')).map(e => e.id);
    assert.strictEqual(ids.length, new Set(ids).size, slug + ' duplicate id');
    t.close();
  }
});

test('case brief keeps facts, assumptions and limitations distinct', () => {
  const t = run('analyst-case-brief', { FACTS: 'A dated observation', ASSUMPTIONS: 'An assumption', LIMITS: 'No verification' });
  assert.match(t.raw('OUT'), /RECORDED FACTS \(as entered\)\nA dated observation/);
  assert.match(t.raw('OUT'), /ASSUMPTIONS — NOT FINDINGS\nAn assumption/);
  assert.match(t.raw('OUT'), /LIMITATIONS \/ OPEN QUESTIONS\nNo verification/);
  t.set('QUESTION', ''); t.click('BUILD');
  assert.match(t.text('STATUS'), /Decision question is required/);
  t.close();
});

test('notebook formats dated observation and assessment separately', () => {
  const t = run('intelligence-notebook', { OBSERVATION: 'Received report', ASSESSMENT: 'Needs review' });
  assert.match(t.raw('OUT'), /DIRECT OBSERVATION \/ FACT\nReceived report/);
  assert.match(t.raw('OUT'), /ASSESSMENT — INTERPRETATION, NOT FACT\nNeeds review/);
  t.close();
});

test('chronology sorts ISO dates and rejects malformed rows', () => {
  const t = run('chronology-conflict-reviewer', { EVENTS: '2026-02-01 | Later | B\n2026-01-01 | Earlier | A' });
  assert.ok(t.raw('OUT').indexOf('2026-01-01') < t.raw('OUT').indexOf('2026-02-01'));
  t.set('EVENTS', 'not-a-date | Bad | A'); t.click('BUILD');
  assert.match(t.text('STATUS'), /date \| event \| source/);
  t.close();
});

test('provenance record does not claim authenticity or custody', () => {
  const t = run('source-provenance-register', { SOURCE: 'SRC-X', NOTES: 'Copied from approved report' });
  assert.match(t.raw('OUT'), /Source ID: SRC-X/);
  assert.match(t.raw('OUT'), /does not authenticate the source or prove custody/);
  t.close();
});

test('reliability worksheet counts checked factors without a score', () => {
  const t = mount('source-reliability-worksheet');
  t.check('C1'); t.check('C3'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Factors checked \(2 of 5\)/);
  assert.match(t.raw('OUT'), /not a credibility rating/);
  t.close();
});

test('alias cross-reference validates rows and never merges identities', () => {
  const t = run('entity-alias-cross-reference', { MAPPINGS: 'Example | Example Org | A | synthetic' });
  assert.match(t.raw('OUT'), /no identity matching performed/);
  t.set('MAPPINGS', 'missing separators'); t.click('BUILD');
  assert.match(t.text('STATUS'), /label \| alias/);
  t.close();
});

test('requirements matrix reports covered, partial and gap counts', () => {
  const t = run('requirements-coverage-matrix', { REQUIREMENTS: 'Q1 | A | covered\nQ2 | B | partial\nQ3 | — | gap' });
  assert.match(t.raw('OUT'), /Covered: 1/);
  assert.match(t.raw('OUT'), /Partial: 1/);
  assert.match(t.raw('OUT'), /Gap: 1/);
  t.close();
});

test('corroboration review warns that shared sources are not independent', () => {
  const t = run('corroboration-independence-grid', { RELATION: 'Shared source / collector' });
  assert.match(t.raw('OUT'), /Do not count this pair as independent corroboration/);
  t.close();
});

test('confidence log preserves analyst judgement and flags unsupported high confidence', () => {
  const t = run('confidence-calibration-log', { CONFIDENCE: 'High', DISCONFIRM: '' });
  assert.match(t.raw('OUT'), /Confidence label entered by analyst: High/);
  assert.match(t.raw('OUT'), /No numerical probability is inferred/);
  assert.match(t.raw('OUT'), /Warning: high confidence/);
  t.close();
});

test('red-team review leaves unchecked challenges visible', () => {
  const t = mount('red-team-review-checklist');
  t.check('C1'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Checks completed: 1 of 5/);
  assert.match(t.raw('OUT'), /STILL OPEN[\s\S]*plausible alternative/);
  t.close();
});

test('indicator log counts observations without making a prediction', () => {
  const t = run('indicator-warning-log', { INDICATORS: 'A | observed | S1\nB | unresolved | —\nC | observed | S2' });
  assert.match(t.raw('OUT'), /Observed entries: 2 of 3/);
  assert.match(t.raw('OUT'), /does not predict an event or issue a warning/);
  t.close();
});

test('risk matrix multiplies entered ratings and labels the band illustrative', () => {
  const t = run('risk-assessment-matrix', { LIKELIHOOD: '4', IMPACT: '5' });
  assert.match(t.raw('OUT'), /Likelihood: 4 × impact: 5 = score 20/);
  assert.match(t.raw('OUT'), /Critical \(illustrative\)/);
  assert.match(t.raw('OUT'), /not a probability/);
  t.$('LIKELIHOOD').innerHTML = '<option value="0">0</option><option value="4">4</option>';
  t.set('LIKELIHOOD', '0'); t.click('BUILD');
  assert.match(t.text('STATUS'), /ratings from 1 to 5/);
  t.close();
});

test('threat model accepts defensive scenarios and no attack method', () => {
  const t = run('threat-model-worksheet', { ASSET: 'Training records', SCENARIOS: 'Unauthorised access | Low | High | Review access' });
  assert.match(t.raw('OUT'), /DEFENSIVE THREAT MODEL/);
  assert.match(t.raw('OUT'), /mitigation: Review access/);
  assert.match(t.raw('OUT'), /No attack method is provided/);
  t.close();
});

test('cyber readiness checklist reports open gaps', () => {
  const t = mount('cyber-risk-readiness-checklist');
  t.check('C1'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Checks completed: 1 of 6/);
  assert.match(t.raw('OUT'), /OPEN GAPS[\s\S]*Backups are tested/);
  t.close();
});

test('data minimisation planner surfaces fields marked no and review', () => {
  const t = run('data-minimisation-planner', { FIELDS: 'Reference | Training | Yes | 30 days\nIdentifier | Not required | No | Do not collect\nSource | Review | Review | Policy' });
  assert.match(t.raw('OUT'), /Fields marked not necessary: 1/);
  assert.match(t.raw('OUT'), /Fields needing review: 1/);
  t.close();
});

test('information handling incomplete checks are not a clearance', () => {
  const t = mount('information-handling-review');
  t.check('C1'); t.click('BUILD');
  assert.match(t.raw('OUT'), /NOT A HANDLING CLEARANCE/);
  t.close();
});

test('disclosure review blocks release while authority checks are incomplete', () => {
  const t = mount('disclosure-release-review');
  t.click('BUILD');
  assert.match(t.raw('OUT'), /NOT CLEARED/);
  for (let i = 1; i <= 5; i++) t.check('C' + i);
  t.click('BUILD');
  assert.match(t.raw('OUT'), /release still requires authorised approval/);
  t.close();
});

test('analysis quality gate records incomplete independent review', () => {
  const t = mount('analysis-quality-gate');
  t.check('C1'); t.click('BUILD');
  assert.match(t.raw('OUT'), /Checks completed: 1 of 5/);
  assert.match(t.raw('OUT'), /OPEN ITEMS[\s\S]*Independent review/);
  t.close();
});

test('collection brief refuses an unauthorised source environment', () => {
  const t = run('collection-requirements-brief', { SOURCES: 'Needs authorisation' });
  assert.match(t.text('STATUS'), /Obtain authorisation/);
  t.close();
});

test('handover brief carries decisions, open questions and dependencies', () => {
  const t = run('analyst-handover-brief', { CURRENT: 'Under review', DECISIONS: 'No conclusion', OPEN: 'Corroboration?', DEPENDENCIES: 'Provenance review' });
  assert.match(t.raw('OUT'), /DECISIONS MADE\nNo conclusion/);
  assert.match(t.raw('OUT'), /OPEN QUESTIONS\nCorroboration\?/);
  assert.match(t.raw('OUT'), /DEPENDENCIES \/ NEXT ACTIONS\nProvenance review/);
  t.close();
});
