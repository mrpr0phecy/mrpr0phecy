'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validateBatch, verifyExports, parseCsv } = require('../check-round3-batch.js');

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
      property: 'https://example.test/',
      performanceStartDate: '2026-12-01',
      performanceEndDate: '2026-12-22',
      indexingCheckedDate: '2026-12-23',
      performanceExport: 'search-console-performance.csv',
      performanceQueries: [
        ...Array.from({ length: 10 }, (_, index) => ({
          query: `query for tool ${index + 1}`,
          page: `https://example.test/tool/tool-${String(index + 1).padStart(2, '0')}.html`,
          clicks: '12', impressions: 100,
        })),
        { query: 'loan calculator', page: 'https://example.test/tool/loan.html', clicks: '12', impressions: 100 },
      ],
      indexingExport: 'page-indexing.csv',
      indexingSample: [{
        url: 'https://example.test/tool/loan.html',
        status: 'Crawled - currently not indexed',
        distinctOffering: 'A worked fixed-rate example.',
        comparison: 'The other sampled page only gives a monthly payment.',
      }],
    },
    nearDuplicateAssessment: 'Compared selected cards and related catalogue offerings for duplicate inputs and results.',
    nearDuplicateRecommendations: [{
      tools: ['loan', 'mortgage'],
      recommendation: 'improve',
      evidence: 'Their inputs and outputs need separate review.',
      action: 'recommendation',
    }],
    tools: Array.from({ length: 10 }, (_, index) => ({
      slug: `tool-${String(index + 1).padStart(2, '0')}`,
      selectionEvidence: { type: 'performance', row: index, rationale: 'A matching measured query–page row selected this tool.' },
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

test('CSV parser handles BOM, CRLF, commas, escaped quotes and quoted line breaks', () => {
  assert.deepEqual(parseCsv('\uFEFFquery,page\r\n"calorie, ""adult""","/tool/calorie.html"\r\n"two\nlines",/tool/loan.html\r\n'), [
    ['query', 'page'], ['calorie, "adult"', '/tool/calorie.html'], ['two\nlines', '/tool/loan.html'],
  ]);
  assert.throws(() => parseCsv('query,page\n"unclosed,page'), /unclosed/);
});

test('batch samples must match supplied CSV rows; paths alone are not evidence', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'round3-check-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const batch = validBatch();
  assert.ok(verifyExports(batch.evidence, dir).some(error => error.includes('cannot verify export')));
  fs.writeFileSync(path.join(dir, 'search-console-performance.csv'),
    'Query,Page,Clicks,Impressions\r\n' + batch.evidence.performanceQueries.map(row =>
      `${row.query},${row.page},${row.clicks},${row.impressions}\r\n`).join(''));
  fs.writeFileSync(path.join(dir, 'page-indexing.csv'),
    'URL,Status\r\nhttps://example.test/tool/loan.html,Crawled - currently not indexed\r\n');
  assert.deepEqual(verifyExports(batch.evidence, dir), []);
  batch.evidence.performanceQueries[0].clicks = 13;
  batch.evidence.indexingSample[0].url = 'https://example.test/tool/other.html';
  const errors = verifyExports(batch.evidence, dir);
  assert.ok(errors.some(error => error.includes('measured row')));
  assert.ok(errors.some(error => error.includes('URL and status')));
  fs.writeFileSync(path.join(dir, 'page-indexing.csv'), 'URL,Status\n"unterminated');
  assert.ok(verifyExports(batch.evidence, dir).some(error => error.includes('unclosed quoted field')));
});

test('CLI rejects a batch with named but missing exports', t => {
  const { spawnSync } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'round3-cli-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'batch.json');
  fs.writeFileSync(file, JSON.stringify(validBatch()));
  const result = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-round3-batch.js'), file], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout.slice(0, result.stdout.indexOf('\nChecker:')));
  assert.ok(report.errors.some(error => error.includes('performanceExport: cannot verify export')));
  assert.ok(report.errors.some(error => error.includes('indexingExport: cannot verify export')));
});

test('rejects substring-only CHANGES references, relative URLs and non-count metrics', () => {
  const batch = validBatch();
  batch.changesEntry = '## Round 3'; // appears only inside the real heading
  batch.evidence.performanceQueries[0].page = '/tool/loan.html';
  batch.evidence.performanceQueries[0].clicks = '1e2';
  batch.evidence.performanceQueries[0].impressions = 1.5;
  batch.evidence.indexingSample[0].url = '/tool/loan.html';
  const errors = validateBatch(batch, slugs, changesText).errors;
  assert.ok(errors.some(error => error.includes('exact batch heading')));
  assert.ok(errors.some(error => error.includes('performanceQueries[0].page must be')));
  assert.ok(errors.some(error => error.includes('performanceQueries[0].clicks must be')));
  assert.ok(errors.some(error => error.includes('performanceQueries[0].impressions must be')));
  assert.ok(errors.some(error => error.includes('indexingSample[0].url must be')));
});

test('malformed sample containers report errors without crashing the CSV verifier', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'round3-malformed-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'search-console-performance.csv'),
    'query,page,clicks,impressions\nloan,https://example.test/loan,1,2\n');
  fs.writeFileSync(path.join(dir, 'page-indexing.csv'),
    'url,status\nhttps://example.test/loan,Crawled - currently not indexed\n');
  const batch = validBatch();
  batch.evidence.performanceQueries = { fake: 'row' };
  batch.evidence.indexingSample = { fake: 'row' };
  assert.ok(validateBatch(batch, slugs, changesText).errors.some(error => error.includes('must contain at least one')));
  assert.deepEqual(verifyExports(batch.evidence, dir), []);
});

test('records date range and property; rejects cross-property URL samples', () => {
  const batch = validBatch();
  batch.evidence.performanceEndDate = '2026-11-30';
  batch.evidence.indexingCheckedDate = 'not-a-date';
  batch.evidence.performanceQueries[0].page = 'https://example.test.evil.test/tool/loan.html';
  batch.evidence.indexingSample[0].url = 'https://other.test/tool/loan.html';
  const errors = validateBatch(batch, slugs, changesText).errors;
  assert.ok(errors.some(error => error.includes('valid ordered')));
  assert.ok(errors.some(error => error.includes('indexingCheckedDate')));
  assert.equal(errors.filter(error => error.includes('outside evidence.property')).length, 2);
  batch.evidence.property = 'sc-domain:example.test';
  batch.evidence.performanceQueries[0].page = 'https://www.example.test/tool/loan.html';
  batch.evidence.indexingSample[0].url = 'https://www.example.test/tool/loan.html';
  assert.equal(validateBatch(batch, slugs, changesText).errors.filter(error => error.includes('outside evidence.property')).length, 0);
});

test('ten unrelated cards cannot pass on one evidence row; near-duplicate review is explicit', () => {
  const batch = validBatch();
  batch.tools[0].selectionEvidence = { type: 'indexing', row: 0, rationale: 'Unrelated indexing URL' };
  batch.tools[1].selectionEvidence.row = 500;
  batch.tools[2].selectionEvidence.rationale = '';
  batch.nearDuplicateAssessment = '';
  batch.nearDuplicateRecommendations[0].tools = ['loan', 'loan'];
  const errors = validateBatch(batch, slugs, changesText).errors;
  assert.ok(errors.some(error => error.includes('row does not refer to this tool')));
  assert.ok(errors.some(error => error.includes('row has no corresponding evidence sample')));
  assert.ok(errors.some(error => error.includes('selectionEvidence needs')));
  assert.ok(errors.some(error => error.includes('nearDuplicateAssessment')));
  assert.ok(errors.some(error => error.includes('tools must be distinct')));
});
