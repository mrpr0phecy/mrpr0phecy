#!/usr/bin/env node
/*
 * Round-3 batch Checker.
 *
 *   node scripts/check-round3-batch.js path/to/batch.json
 *   npm run check:round3 -- path/to/batch.json
 *
 * The input is a JSON batch record with this shape:
 * {
 *   batch: "Round 3 — Batch 1",
 *   changesEntry: "## Round 3 — Batch 1",
 *   evidence: {
 *     performanceExport: "search-console-performance.csv",
 *     performanceQueries: [{ query, page, clicks, impressions }],
 *     indexingExport: "page-indexing.csv",
 *     indexingSample: [{
 *       url, status: "Crawled - currently not indexed",
 *       distinctOffering, comparison
 *     }]
 *   },
 *   nearDuplicateRecommendations: [{
 *     tools: [slug, slug], recommendation: "keep|improve|merge|hide",
 *     evidence, action: "recommendation"
 *   }],
 *   tools: [{
 *     slug, verifiedLogic, easyToFindResult, plainExplanation,
 *     workedExample, sources: [{ title, url }], dateChecked: "YYYY-MM-DD",
 *     limits, testValues: [{ name, input, expected, observed }]
 *   }]
 * }
 *
 * A completed batch contains exactly ten existing catalogue cards. Test values
 * are recorded results: this script compares expected with observed, but does
 * not execute a card or certify its logic. Run the relevant DOM tests and the
 * required source, clinical, financial, legal, safety and owner reviews separately.
 * In particular, merge/hide recommendations never authorize an action.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');

const ROOT = path.join(__dirname, '..');
const REQUIRED_TEXT = [
  'verifiedLogic',
  'easyToFindResult',
  'plainExplanation',
  'workedExample',
  'limits',
];
const RECOMMENDATIONS = new Set(['keep', 'improve', 'merge', 'hide']);
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = value => typeof value === 'string' && value.trim().length > 0;

function isDate(value) {
  if (!isText(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isNonNegativeNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0;
  if (typeof value !== 'string' || value.trim() === '') return false;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0;
}

function validateNearDuplicate(review, at, existingSlugs, errors) {
  if (!isObject(review)) {
    errors.push(`${at} must be an object`);
    return;
  }
  if (!Array.isArray(review.tools) || review.tools.length < 2) {
    errors.push(`${at}.tools must name at least two existing tools`);
  } else {
    for (const slug of review.tools) {
      if (!isText(slug) || !existingSlugs.has(slug)) {
        errors.push(`${at}.tools contains a missing or new tool: ${String(slug)}`);
      }
    }
  }
  if (!RECOMMENDATIONS.has(review.recommendation)) {
    errors.push(`${at}.recommendation must be keep, improve, merge or hide`);
  }
  if (!isText(review.evidence)) errors.push(`${at}.evidence is required`);
  if (hasOwn(review, 'action') && review.action !== 'recommendation') {
    errors.push(`${at}.action must be "recommendation"; merge/hide/removal needs owner approval`);
  }
}

/**
 * Validate a batch without touching the card UI.
 * @param {object} batch parsed JSON batch record
 * @param {Set<string>} existingSlugs slugs in cards/cards.json
 * @param {string} changesText contents of CHANGES.md
 * @returns {{errors: string[], toolCount: number, testCount: number}}
 */
function validateBatch(batch, existingSlugs, changesText = '') {
  const errors = [];
  if (!isObject(batch)) return { errors: ['batch must be a JSON object'], toolCount: 0, testCount: 0 };

  if (!isText(batch.batch)) errors.push('batch is required');
  if (!isText(batch.changesEntry)) {
    errors.push('changesEntry is required');
  } else if (!changesText.includes(batch.changesEntry)) {
    errors.push(`changesEntry is not recorded in CHANGES.md: ${batch.changesEntry}`);
  }

  const evidence = isObject(batch.evidence) ? batch.evidence : null;
  if (!evidence) {
    errors.push('evidence is required (performance and indexing exports)');
  } else {
    if (!isText(evidence.performanceExport)) errors.push('evidence.performanceExport is required');
    if (!Array.isArray(evidence.performanceQueries) || evidence.performanceQueries.length === 0) {
      errors.push('evidence.performanceQueries must contain at least one measured query');
    } else {
      evidence.performanceQueries.forEach((query, index) => {
        const at = `evidence.performanceQueries[${index}]`;
        if (!isObject(query)) {
          errors.push(`${at} must be an object`);
          return;
        }
        if (!isText(query.query)) errors.push(`${at}.query is required`);
        if (!isText(query.page)) errors.push(`${at}.page is required`);
        for (const field of ['clicks', 'impressions']) {
          if (!isNonNegativeNumber(query[field])) {
            errors.push(`${at}.${field} must be a non-negative number, not a demand label`);
          }
        }
      });
    }
    if (!isText(evidence.indexingExport)) errors.push('evidence.indexingExport is required');
    if (!Array.isArray(evidence.indexingSample) || evidence.indexingSample.length === 0) {
      errors.push('evidence.indexingSample must contain at least one crawled-not-indexed page');
    } else {
      evidence.indexingSample.forEach((page, index) => {
        const at = `evidence.indexingSample[${index}]`;
        if (!isObject(page)) {
          errors.push(`${at} must be an object`);
          return;
        }
        if (!isText(page.url)) errors.push(`${at}.url is required`);
        if (page.status !== 'Crawled - currently not indexed') {
          errors.push(`${at}.status must be "Crawled - currently not indexed"`);
        }
        if (!isText(page.distinctOffering)) errors.push(`${at}.distinctOffering is required`);
        if (!isText(page.comparison)) errors.push(`${at}.comparison with other pages is required`);
      });
    }
  }

  if (hasOwn(batch, 'nearDuplicateRecommendations')) {
    if (!Array.isArray(batch.nearDuplicateRecommendations)) {
      errors.push('nearDuplicateRecommendations must be an array');
    } else {
      batch.nearDuplicateRecommendations.forEach((review, index) =>
        validateNearDuplicate(review, `nearDuplicateRecommendations[${index}]`, existingSlugs, errors));
    }
  }

  let toolCount = 0;
  let testCount = 0;
  if (!Array.isArray(batch.tools)) {
    errors.push('tools must be an array of exactly ten existing tools');
  } else {
    toolCount = batch.tools.length;
    if (toolCount !== 10) errors.push(`tools must contain exactly 10 entries; found ${toolCount}`);
    const seen = new Set();
    batch.tools.forEach((tool, index) => {
      const at = `tools[${index}]`;
      if (!isObject(tool)) {
        errors.push(`${at} must be an object`);
        return;
      }
      if (!isText(tool.slug)) {
        errors.push(`${at}.slug is required`);
      } else {
        if (seen.has(tool.slug)) errors.push(`${at}.slug is duplicated: ${tool.slug}`);
        seen.add(tool.slug);
        if (!existingSlugs.has(tool.slug)) errors.push(`${at}.slug is not an existing catalogue tool: ${tool.slug}`);
      }
      for (const field of REQUIRED_TEXT) {
        if (!isText(tool[field])) errors.push(`${at}.${field} is required`);
      }
      if (!isDate(tool.dateChecked)) errors.push(`${at}.dateChecked must be YYYY-MM-DD`);
      if (!Array.isArray(tool.sources) || tool.sources.length === 0) {
        errors.push(`${at}.sources must contain at least one source`);
      } else {
        tool.sources.forEach((source, sourceIndex) => {
          if (!isObject(source) || !isText(source.title) || !isText(source.url)) {
            errors.push(`${at}.sources[${sourceIndex}] needs a title and URL or repository path`);
          }
        });
      }
      if (!Array.isArray(tool.testValues) || tool.testValues.length === 0) {
        errors.push(`${at}.testValues must contain at least one test`);
      } else {
        tool.testValues.forEach((test, testIndex) => {
          const testAt = `${at}.testValues[${testIndex}]`;
          testCount += 1;
          if (!isObject(test)) {
            errors.push(`${testAt} must be an object`);
            return;
          }
          if (!isText(test.name)) errors.push(`${testAt}.name is required`);
          for (const field of ['input', 'expected', 'observed']) {
            if (!hasOwn(test, field)) errors.push(`${testAt}.${field} is required`);
          }
          if (hasOwn(test, 'expected') && hasOwn(test, 'observed') &&
              !isDeepStrictEqual(test.expected, test.observed)) {
            errors.push(`${testAt} expected and observed values differ`);
          }
        });
      }
    });
  }

  return { errors, toolCount, testCount };
}

function readExistingSlugs() {
  const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards', 'cards.json'), 'utf8'));
  return new Set(catalogue.map(entry => entry.name || entry.file.replace(/\.html$/, '')));
}

function main(args) {
  if (args.length !== 1) {
    console.error('Usage: node scripts/check-round3-batch.js path/to/batch.json');
    return 2;
  }
  let batch;
  try {
    batch = JSON.parse(fs.readFileSync(path.resolve(args[0]), 'utf8'));
  } catch (error) {
    console.error(`Checker: cannot read batch JSON: ${error.message}`);
    return 2;
  }
  let existingSlugs;
  let changesText = '';
  try {
    existingSlugs = readExistingSlugs();
    const changesPath = path.join(ROOT, 'CHANGES.md');
    if (fs.existsSync(changesPath)) changesText = fs.readFileSync(changesPath, 'utf8');
  } catch (error) {
    console.error(`Checker: cannot read repository metadata: ${error.message}`);
    return 2;
  }
  const result = validateBatch(batch, existingSlugs, changesText);
  const summary = {
    batch: isObject(batch) && isText(batch.batch) ? batch.batch : null,
    tools: result.toolCount,
    recordedTestValues: result.testCount,
    errors: result.errors,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (result.errors.length > 0) {
    console.error(`Checker: FAIL — ${result.errors.length} issue(s); no batch approval is claimed.`);
    return 1;
  }
  console.log('Checker: RECORD PASS — the batch contract and recorded test values agree.');
  console.log('Not checked here: DOM execution, source/professional review, owner approval, or merge/hide authorization.');
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { validateBatch, isDate, isNonNegativeNumber };
