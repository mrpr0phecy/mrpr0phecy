#!/usr/bin/env node
'use strict';
// Behaviour tests for the ten local oncology-research operations cards.
// Run with: node --test scripts/tests/oncology-research-tools.test.js
// jsdom is installed outside the repository (AGENTS.md §2).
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
    console.log('NOTE: jsdom not installed — oncology-research tests skipped');
    process.exit(0);
  }
}

function mount(slug) {
  const html = fs.readFileSync(path.join(CARDS, slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="grid"></div></body></html>', {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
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
    window,
    doc,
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
      const el = this.$(id);
      el.checked = checked;
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    click(id) { this.$(id).click(); },
  };
}

test('literature triage builds a bounded review queue without verifying sources', () => {
  const t = mount('onco-research-literature-triage');
  t.set('CITATIONS', 'DOI A | cohort | confounding\nDOI B | trial | small sample');
  t.set('REVIEWER', 'Research team'); t.set('QUEUE', '1'); t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Entries: 2/);
  assert.match(out, /1\. DOI A/);
  assert.doesNotMatch(out, /2\. DOI B/);
  assert.match(out, /not an efficacy assessment/);
  t.close();
});

test('hypothesis register preserves the falsification criterion and draft status', () => {
  const t = mount('onco-hypothesis-register');
  t.set('HYPOTHESIS', 'A biomarker is associated with response');
  t.set('ENDPOINT', 'Response at week 12'); t.set('FALSIFY', 'No association in an adequately powered cohort');
  t.set('OWNER', 'Dr Example'); t.set('STATE', 'Ready for review'); t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Falsification criterion: No association/);
  assert.match(out, /Draft status: Ready for review/);
  assert.match(out, /does not establish efficacy/);
  t.close();
});

test('reproducibility review counts documented items and renders every row', () => {
  const t = mount('onco-reproducibility-review');
  assert.match(t.raw('OUT'), /0 of 8 items \(0%\)/);
  t.check('DATA'); t.check('CODE'); t.click('BUILD');
  assert.match(t.raw('OUT'), /2 of 8 items \(25%\)/);
  assert.match(t.raw('OUT'), /Outstanding: Protocol and version/);
  assert.strictEqual(t.doc.querySelectorAll('#onco-reproducibility-review-REVIEW_ROWS .or-row').length, 8);
  assert.match(t.raw('OUT'), /does not certify reproducibility/);
  t.close();
});

test('study design readiness requires every checklist item before independent review', () => {
  const t = mount('onco-study-design-checklist');
  ['PROTOCOL', 'OVERSIGHT', 'ENDPOINTS', 'ANALYSIS', 'SAFETY', 'DATA'].forEach(id => t.check(id));
  t.click('BUILD');
  assert.match(t.raw('OUT'), /6 of 6 items \(100%\)/);
  assert.match(t.raw('OUT'), /independent review is still required/);
  assert.match(t.raw('OUT'), /not a clinical protocol/);
  t.close();
});

test('CSV audit finds missing cells, duplicate IDs and numeric problems', () => {
  const t = mount('onco-data-quality-audit');
  t.set('CSV', 'id,score,group\n1,10,A\n2,,B\n1,20,C\n3,abc,D');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Data rows: 4 · Columns: 3/);
  assert.match(out, /Missing cells: 1/);
  assert.match(out, /Duplicate IDs: 1/);
  assert.match(out, /row 5, score/);
  assert.match(out, /not validation of scientific accuracy/);
  t.close();
});

test('CSV parser handles quoted commas and reports malformed input', () => {
  const t = mount('onco-data-quality-audit');
  t.set('CSV', 'id,score,group\n1,10,"A, B"\n2,20,C');
  t.click('BUILD');
  assert.match(t.raw('OUT'), /Data rows: 2 · Columns: 3/);
  assert.match(t.raw('OUT'), /Missing cells: 0/);
  t.set('CSV', 'id,score'); t.click('BUILD');
  assert.match(t.text('STATUS'), /header and at least one data row/);
  t.close();
});

test('analysis plan carries the entered assumptions and requests statistical review', () => {
  const t = mount('onco-analysis-plan-builder');
  t.set('ENDPOINT', 'Overall response'); t.set('HYPOTHESIS', 'The intervention improves response');
  t.set('MISSING', 'Multiple imputation'); t.set('MULTIPLICITY', 'Hierarchical testing'); t.set('SAMPLE', 'Planned power calculation');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Primary endpoint: Overall response/);
  assert.match(out, /Missing data: Multiple imputation/);
  assert.match(out, /Multiplicity: Hierarchical testing/);
  assert.match(out, /Review with a statistician/);
  t.close();
});

test('evidence review records a human disposition rather than an automated verdict', () => {
  const t = mount('onco-evidence-review');
  t.set('CLAIM', 'A finding supports further study'); t.set('SOURCES', 'Citation A');
  t.set('LIMITATIONS', 'Single centre'); t.set('REVIEWER', 'Reviewer'); t.set('DECISION', 'Needs more evidence');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Disposition: Needs more evidence/);
  assert.match(out, /Sources have not been independently verified/);
  assert.match(out, /No efficacy, diagnosis or treatment conclusion/);
  t.close();
});

test('collaboration handoff includes oversight and the next bounded action', () => {
  const t = mount('onco-collaboration-handoff');
  t.set('PROTOCOL', 'Protocol v1'); t.set('DATA', 'Dataset 2026-01');
  t.set('OVERSIGHT', 'Ethics ref'); t.set('OWNER', 'Receiving lab'); t.set('NEXT', 'Verify code version');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Protocol \/ version: Protocol v1/);
  assert.match(out, /Next bounded action: Verify code version/);
  assert.match(out, /does not transfer files, grant access/);
  t.close();
});

test('evidence gap map groups supplied questions without searching literature', () => {
  const t = mount('onco-evidence-gap-map');
  t.set('QUESTIONS', 'Biomarker question | cohort | no replication\nResponse question | trial | no independent review\nBiomarker follow-up | cohort | no prospective validation');
  t.click('BUILD');
  const out = t.raw('OUT');
  assert.match(out, /Questions mapped: 3/);
  assert.match(out, /cohort/);
  assert.match(out, /No literature search or automatic verification/);
  assert.strictEqual(t.doc.querySelectorAll('#onco-evidence-gap-map-GAP_ROWS .or-row').length, 2);
  t.close();
});

test('priority matrix uses visible weights and reverses the risk component', () => {
  const t = mount('onco-research-priority-matrix');
  t.click('BUILD');
  assert.match(t.text('SCORE'), /6\.6\/10/);
  assert.match(t.raw('OUT'), /Risk adjustment: \(10 − 5\) × 20% = 1\.00/);
  ['FEASIBILITY', 'NOVELTY', 'IMPACT'].forEach(id => t.set(id, '10'));
  t.set('RISK', '0'); t.click('BUILD');
  assert.match(t.text('SCORE'), /10\.0\/10/);
  t.set('FEASIBILITY', '11'); t.click('BUILD');
  assert.match(t.text('STATUS'), /values from 0 to 10/);
  assert.match(t.raw('OUT'), /not a probability of cure/);
  t.close();
});
