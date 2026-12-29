'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { validateBatch } = require('../check-round3-batch.js');

const slugs = new Set([
  ...Array.from({ length: 10 }, (_, index) => `tool-${String(index + 1).padStart(2, '0')}`),
  'loan',
  'mortgage',
]);
const changesText = '# Changes\n\n## Round 3 — test batch\n';

function validBatch() {
  return {
    batch: 'Round 3 — test batch',
    changesEntry: '## Round 3 — test batch',
    evidence: {
      performanceExport: 'search-console-performance.csv',
      performanceQueries: [
        { query: 'loan calculator', page: '/tool/loan.html', clicks: '12', impressions: 100 },
      ],
      indexingExport: 'page-indexing.csv',
      indexingSample: [{
        url: 'https://example.test/tool/loan.html',
        status: 'Crawled - currently not indexed',
        distinctOffering: 'A worked fixed-rate example.',
        comparison: 'The other sampled page only gives a monthly payment.',
      }],
    },
    nearDuplicateRecommendations: [{
      tools: ['loan', 'mortgage'],
      recommendation: 'improve',
      evidence: 'Their inputs and outputs need separate review.',
      action: 'recommendation',
    }],
    tools: Array.from({ length: 10 }, (_, index) => ({
      slug: `tool-${String(index + 1).padStart(2, '0')}`,
      verifiedLogic: 'The stated arithmetic was checked against an independent example.',
      easyToFindResult: 'The result is below the input form.',
      plainExplanation: 'Enter the values and read the result.',
      workedExample: 'An input of 2 gives an output of 4.',
      sources: [{ title: 'Example source', url: 'https://example.test/source' }],
      dateChecked: '2026-12-23',
      limits: 'This example does not approve professional or source claims.',
      testValues: [{
        name: 'doubling',
        input: { value: 2 },
        expected: { output: 4 },
        observed: { output: 4 },
      }],
    })),
  };
}

test('accepts a complete ten-tool batch with measured evidence and matching recorded values', () => {
  const result = validateBatch(validBatch(), slugs, changesText);
  assert.deepEqual(result.errors, []);
  assert.equal(result.toolCount, 10);
  assert.equal(result.testCount, 10);
});

test('rejects new tools, missing fields and invalid check dates', () => {
  const batch = validBatch();
  batch.tools[0].slug = 'brand-new-tool';
  delete batch.tools[1].limits;
  batch.tools[2].dateChecked = '23 December 2026';
  const result = validateBatch(batch, slugs, changesText);
  assert.ok(result.errors.some(error => error.includes('not an existing catalogue tool')));
  assert.ok(result.errors.some(error => error.includes('limits is required')));
  assert.ok(result.errors.some(error => error.includes('dateChecked must be YYYY-MM-DD')));
});

test('rejects a mismatch between expected and observed test values', () => {
  const batch = validBatch();
  batch.tools[0].testValues[0].observed.output = 5;
  const result = validateBatch(batch, slugs, changesText);
  assert.ok(result.errors.some(error => error.includes('expected and observed values differ')));
});

test('rejects demand labels and an indexing sample that is not crawled-not-indexed', () => {
  const batch = validBatch();
  batch.evidence.performanceQueries[0].clicks = 'high';
  batch.evidence.indexingSample[0].status = 'Indexed';
  const result = validateBatch(batch, slugs, changesText);
  assert.ok(result.errors.some(error => error.includes('not a demand label')));
  assert.ok(result.errors.some(error => error.includes('status must be')));
});

test('requires a CHANGES.md entry and forbids an executed near-duplicate action', () => {
  const batch = validBatch();
  batch.changesEntry = '## Missing batch entry';
  batch.nearDuplicateRecommendations[0].recommendation = 'hide';
  batch.nearDuplicateRecommendations[0].action = 'hide';
  const result = validateBatch(batch, slugs, changesText);
  assert.ok(result.errors.some(error => error.includes('not recorded in CHANGES.md')));
  assert.ok(result.errors.some(error => error.includes('needs owner approval')));
});
