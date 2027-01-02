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
  'home-document-renewal-register','small-space-storage-fit-planner','household-stock-reorder-planner','variable-income-cash-flow-week-map','recurring-bill-change-review',
  'secondhand-total-cost-comparator','household-bill-responsibility-agreement','room-clearout-action-planner','home-handover-essentials-pack','community-equipment-lending-ledger',
  'microgrant-application-readiness','community-feedback-action-closeout','workload-capacity-conversation-planner','role-continuity-handover-map','workplace-adjustment-conversation-notes',
  'new-starter-first-month-planner','team-decision-roles-charter','volunteer-commitment-boundary-planner','service-referral-handoff-summary','public-instruction-retirement-log'
];
const file = p => fs.readFileSync(path.join(root, p), 'utf8');

test('eighth batch is discoverable as cards, standalone pages and tool specs', () => {
  const cards = JSON.parse(file('cards/cards.json'));
  const catalog = file('tools.html');
  const sitemap = file('sitemap.xml');
  for (const slug of slugs) {
    assert.ok(cards.some(card => card.name === slug), `${slug} in cards.json`);
    assert.ok(catalog.includes(`data-slug="${slug}"`), `${slug} in the crawlable catalogue`);
    assert.ok(sitemap.includes(`/tool/${slug}.html`), `${slug} in sitemap`);
    assert.ok(fs.existsSync(path.join(root, `tool/${slug}.html`)), `${slug} standalone route exists`);
    const spec = JSON.parse(file(`api/tools/${slug}.json`));
    assert.equal(spec.slug, slug);
    assert.ok(spec.inputs.length, `${slug} has addressable tool inputs`);
  }
});

test('all eighth-batch tools are session-only and render user content as text', () => {
  for (const slug of slugs) {
    const card = file(`cards/${slug}.html`);
    assert.match(card, /not sent to a server or saved after refresh/, slug);
    assert.match(card, /createTextNode/, slug);
    assert.match(card, /aria-live="polite"/, slug);
    assert.doesNotMatch(card, /fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=/, slug);
  }
});

async function run(slug, values) {
  const dom = new JSDOM(`<main>${file(`cards/${slug}.html`)}</main>`, {
    runScripts: 'dangerously', url: 'https://tools.test/cards/test.html'
  });
  const w = dom.window, form = w.document.querySelector('form[data-form]');
  for (const [label, value] of Object.entries(values)) {
    const input = [...w.document.querySelectorAll('[data-field]')].find(node => node.dataset.label === label);
    assert.ok(input, `${slug} has field ${label}`);
    input.value = value;
  }
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const result = w.document.querySelector('[data-entries] .computed')?.textContent || '';
  dom.window.close();
  return result;
}

test('date, space, stock, bill-change and second-hand comparisons calculate bounded results', async () => {
  assert.match(await run('home-document-renewal-register', {
    'Expiry date': '2027-06-30', 'Planned departure date': '2027-01-01', 'Reminder lead time in days': '30'
  }), /180 day\(s\).*2026-12-02/);
  assert.match(await run('small-space-storage-fit-planner', {
    'Cargo length': '2', 'Cargo width': '3', 'Cargo height': '4', 'Number of identical items': '1', 'Usable vehicle volume': '30'
  }), /24\.000 vs 30\.000.*available/);
  assert.match(await run('household-stock-reorder-planner', {
    'Usable stock and units': '10', 'Typical units distributed per week': '2'
  }), /5\.0 weeks/);
  assert.match(await run('recurring-bill-change-review', {
    'Old bill total (currency)': '75', 'New bill total (same currency)': '90'
  }), /\+15\.00 \(20\.0%\)/);
  assert.match(await run('secondhand-total-cost-comparator', {
    'Option A purchase price': '10', 'Option A delivery / fees': '2', 'Option A parts or repair estimate': '3',
    'Option B purchase price': '12', 'Option B delivery / fees': '0', 'Option B parts or repair estimate': '1'
  }), /Estimated totals: A 15\.00, B 13\.00\. Lower entered total: B/);
});
