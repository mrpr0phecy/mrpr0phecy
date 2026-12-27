'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }
const root = path.resolve(__dirname, '../..');
const slugs = [
  'home-first-week-priority-planner','pet-travel-care-handover','sensory-accessibility-outing-preflight','appointment-followup-action-sheet','rental-viewing-observation-ledger',
  'volunteer-expense-reimbursement-log','community-project-succession-handover','exam-feedback-practice-planner','interview-evidence-story-bank','notification-batching-trial-planner',
  'accessible-user-testing-session-planner','bilingual-terminology-approval-ledger','creative-collaborator-attribution-agreement','volunteer-shift-cover-coordinator','shared-calendar-change-comms-plan',
  'contractor-quote-scope-comparison','utility-service-move-transfer-checklist','community-event-volunteer-handover','customer-complaint-escalation-timeline','public-consultation-evidence-submission-planner'
];
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('eleventh batch is discoverable in the catalogue, standalone routes and API', () => {
  const cards = JSON.parse(read('cards/cards.json'));
  const list = read('tools.html'), sitemap = read('sitemap.xml');
  for (const slug of slugs) {
    assert.ok(cards.some(card => card.name === slug), `${slug} in catalogue`);
    assert.ok(list.includes(`data-slug="${slug}"`), `${slug} in crawlable list`);
    assert.ok(sitemap.includes(`/tool/${slug}.html`), `${slug} in sitemap`);
    assert.ok(fs.existsSync(path.join(root, `tool/${slug}.html`)), `${slug} standalone route`);
    assert.equal(JSON.parse(read(`api/tools/${slug}.json`)).slug, slug);
  }
});

test('eleventh-batch tools are session-only, accessible and safely rendered', () => {
  for (const slug of slugs) {
    const card = read(`cards/${slug}.html`);
    assert.match(card, /not sent to a server or saved after refresh/, slug);
    assert.match(card, /createTextNode/, slug);
    assert.match(card, /aria-live="polite"/, slug);
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/, slug);
  }
  assert.match(read('cards/appointment-followup-action-sheet.html'), /not medical advice/);
  assert.match(read('cards/rental-viewing-observation-ledger.html'), /not legal, housing or financial advice/);
  assert.match(read('cards/pet-travel-care-handover.html'), /not veterinary advice/);
});

async function run(slug, values) {
  const dom = new JSDOM(`<main>${read(`cards/${slug}.html`)}</main>`, {
    runScripts: 'dangerously', url: 'https://tools.test/cards/test.html'
  });
  const w = dom.window;
  for (const [label, value] of Object.entries(values)) {
    const field = [...w.document.querySelectorAll('[data-field]')].find(node => node.dataset.label === label);
    assert.ok(field, `${slug} includes ${label}`);
    field.value = value;
  }
  w.document.querySelector('form[data-form]').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const result = w.document.querySelector('[data-entries] .computed')?.textContent || '';
  dom.window.close();
  return result;
}

test('volunteer reimbursement totals only non-negative entered amounts and states the limits', async () => {
  assert.match(await run('volunteer-expense-reimbursement-log', {
    'Expense amount one (currency)': '12.50', 'Expense amount two (currency)': '7.25',
    'Expense amount three (currency)': '0'
  }), /Entered expense total: 19\.75.*not tax advice/);
  assert.match(await run('volunteer-expense-reimbursement-log', {
    'Expense amount one (currency)': '-1'
  }), /Expense amounts must be non-negative/);
});
