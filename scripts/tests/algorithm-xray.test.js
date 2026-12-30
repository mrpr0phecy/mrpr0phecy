'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('/tmp/tenv/node_modules/jsdom');
const ROOT = path.join(__dirname, '../..');
const cases = [
  ['topological-order-witness', 'Valid topological order: A → B → C → D'],
  ['strong-components-map', 'Strongly connected components (2):'],
  ['minimum-spanning-forest-audit', 'Total weight: 6; components: 1'],
  ['shortest-route-certificate', 'Shortest distance: 6\nPath: A → B → C → D'],
  ['maximum-flow-cut-witness', 'Maximum flow: 5'],
  ['bipartite-match-witness', 'Maximum bipartite matching: 2 pair(s)'],
  ['graph-colour-greedy-audit', 'Greedy degree-order colouring: 3 colours'],
  ['union-find-query-trace', 'Query A, C: connected'],
  ['interval-schedule-witness', 'Maximum number of non-overlapping half-open intervals: 3'],
  ['weighted-interval-optimum', 'Optimal total value: 14'],
  ['zero-one-knapsack-witness', 'Maximum value: 7\nChosen items: A, B'],
  ['coin-change-counterexample', 'Fewest coins: 2\nOne optimal combination: 3 + 3'],
  ['edit-distance-witness', 'Levenshtein distance: 3'],
  ['common-subsequence-witness', 'Longest common subsequence length: 4'],
  ['prefix-trie-coverage', 'Prefix "app": 2 of 4 unique entries'],
  ['bloom-filter-false-positive-lab', 'alpha: possibly present (inserted)'],
  ['consistent-hash-ring-witness', 'Key assignments (first clockwise node):'],
  ['lru-eviction-trace', 'Hits: 1; misses: 5'],
  ['top-k-stream-trace', 'Final top 3 (duplicates retained): 10, 9, 9'],
  ['run-length-structure-report', 'Input code points: 6\nRuns: 3'],
];
function mount(slug) {
  const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body>' + html + '</body></html>', {
    runScripts: 'outside-only', url: 'https://example.test/tool/' + slug + '.html'
  });
  const { document: doc } = dom.window;
  dom.window.eval(doc.querySelector('script').textContent);
  const input = doc.querySelector('[data-input]'), extra = doc.querySelector('[data-extra]'), output = doc.querySelector('[data-output]');
  return { dom, doc, input, extra, output,
    solve(a, b) { input.value = a; if (extra) extra.value = b || ''; doc.querySelector('form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })); return output.textContent; }
  };
}
test('20 distinct worked samples, catalogue registration and independent expected results', () => {
  assert.equal(cases.length, 20);
  assert.equal(new Set(cases.map(c => c[0])).size, 20);
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards/cards.json'), 'utf8'));
  for (const [slug, expected] of cases) {
    const v = mount(slug);
    try {
      v.doc.querySelector('[data-sample]').click();
      assert.ok(v.output.textContent.includes(expected), slug + ': ' + v.output.textContent);
      assert.equal(cards.find(c => c.name === slug)?.category, 'Algorithms & Computer Science', slug);
      assert.ok(fs.existsSync(path.join(ROOT, 'tool', slug + '.html')), slug + ' full page');
      assert.equal(v.doc.querySelectorAll('script[src]').length, 0, slug + ' must work offline');
      v.doc.querySelector('[data-clear]').click();
      assert.equal(v.input.value, '');
      assert.equal(v.output.textContent, 'Inputs cleared.');
    } finally { v.dom.window.close(); }
  }
});
test('cycle witness and disconnected cases, not bogus solutions', () => {
  let v = mount('topological-order-witness');
  try { assert.match(v.solve('A B\nB C\nC A'), /directed cycle A → B → C → A/); } finally { v.dom.window.close(); }
  v = mount('minimum-spanning-forest-audit');
  try { assert.match(v.solve('A B 1\nC D 2'), /Total weight: 3; components: 2/); } finally { v.dom.window.close(); }
  v = mount('shortest-route-certificate');
  try { assert.match(v.solve('A B 2\nC D 3', 'A D'), /No directed route/); } finally { v.dom.window.close(); }
  v = mount('coin-change-counterexample');
  try { assert.match(v.solve('4 6', '5'), /unreachable/); } finally { v.dom.window.close(); }
});
test('flow cut equals independent maximum, matching rematches, and 0/1 choices cannot repeat', () => {
  let v = mount('maximum-flow-cut-witness');
  try {
    let result = v.solve('S A 2\nS B 2\nA B 1\nA T 1\nB T 2', 'S T');
    assert.match(result, /Maximum flow: 3/); assert.match(result, /Cut capacity: 3/);
    result = v.solve('S T 4\nS T 3', 'S T');
    assert.match(result, /Maximum flow: 7/); assert.match(result, /Cut capacity: 7/);
  } finally { v.dom.window.close(); }
  v = mount('bipartite-match-witness');
  try { assert.match(v.solve('A X\nA Y\nB X'), /Maximum bipartite matching: 2/); } finally { v.dom.window.close(); }
  v = mount('zero-one-knapsack-witness');
  try { assert.match(v.solve('A 2 9', '4'), /Maximum value: 9/); } finally { v.dom.window.close(); }
});
test('boundary and malformed input are rejected; untrusted text stays text', () => {
  let v = mount('shortest-route-certificate');
  try {
    assert.match(v.solve('A B -1', 'A B'), /Check input:/);
    assert.match(v.solve('A B 2', 'A Z'), /must occur/);
    assert.match(v.solve('A B 2\n'.repeat(101), 'A B'), /At most 100 rows/);
    assert.match(v.solve('A B 2'.repeat(1001), 'A B'), /Limit: 5,000 characters/);
  } finally { v.dom.window.close(); }
  v = mount('run-length-structure-report');
  try {
    const s = '<img src=x onerror=alert(1)>';
    assert.match(v.solve(s), /Input code points: 28/);
    assert.equal(v.output.querySelector('img'), null);
  } finally { v.dom.window.close(); }
  v = mount('edit-distance-witness');
  try { assert.match(v.solve('😀', '😃'), /Levenshtein distance: 1/); } finally { v.dom.window.close(); }
});
