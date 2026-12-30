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
 *     property: "https://example.test/", // Search Console URL-prefix or sc-domain:example.test
 *     performanceStartDate: "YYYY-MM-DD", performanceEndDate: "YYYY-MM-DD",
 *     indexingCheckedDate: "YYYY-MM-DD",
 *     performanceExport: "search-console-performance.csv",
 *     performanceQueries: [{ query, page, clicks, impressions }],
 *     indexingExport: "page-indexing.csv",
 *     indexingSample: [{
 *       url, status: "Crawled - currently not indexed",
 *       distinctOffering, comparison
 *     }]
 *   },
 *   nearDuplicateAssessment: "How overlap among these and related tools was checked",
 *   nearDuplicateRecommendations: [{
 *     tools: [slug, slug], recommendation: "keep|improve|merge|hide",
 *     evidence, action: "recommendation"
 *   }],
 *   tools: [{
 *     slug, selectionEvidence: { type: "performance|indexing", row: 0, rationale },
 *     verifiedLogic, easyToFindResult, plainExplanation,
 *     workedExample, sources: [{ title, url }], dateChecked: "YYYY-MM-DD",
 *     limits, testValues: [{ name, input, expected, observed }]
 *   }]
 * }
 *
 * Exports are CSV files relative to the batch JSON. Performance CSV needs
 * query,page,clicks,impressions columns (genuine query–page rows, NOT a join
 * of separately aggregated Queries and Pages exports); indexing CSV needs
 * url,status columns. Each recorded sample must match an export row.
 * The checker cannot authenticate whether supplied files actually came from
 * Search Console: provenance and selection still require human verification.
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
function isHttpUrl(value) {
  if (!isText(value)) return false;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); }
  catch (_) { return false; }
}

function inProperty(url, property) {
  if (!isHttpUrl(url) || !isText(property)) return false;
  try {
    const page = new URL(url);
    if (property.startsWith('sc-domain:')) {
      const domain = property.slice('sc-domain:'.length).toLowerCase();
      return domain.length > 0 && (page.hostname === domain || page.hostname.endsWith('.' + domain));
    }
    const prefix = new URL(property);
    return ['http:', 'https:'].includes(prefix.protocol) &&
      page.href.startsWith(prefix.href);
  } catch (_) { return false; }
}

function isDate(value) {
  if (!isText(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isNonNegativeNumber(value) {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0;
  // Search Console clicks and impressions are counts, not percentages or
  // JavaScript numeric literals (hex, exponent, Infinity, etc.).
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]*)$/.test(value.trim())) return false;
  return Number.isSafeInteger(Number(value));
}

function pageBelongsToTool(url, slug) {
  if (!isHttpUrl(url) || !isText(slug)) return false;
  try {
    const page = new URL(url);
    const pathname = decodeURIComponent(page.pathname);
    return pathname === `/tool/${slug}.html` || pathname === `/tools/${slug}.html`;
  } catch (_) { return false; }
}

function validateSelection(tool, at, evidence, errors) {
  const selection = tool.selectionEvidence;
  if (!isObject(selection) || !['performance', 'indexing'].includes(selection.type) ||
      !Number.isInteger(selection.row) || selection.row < 0 || !isText(selection.rationale)) {
    errors.push(`${at}.selectionEvidence needs type (performance|indexing), a non-negative integer row and rationale`);
    return;
  }
  const rows = evidence && (selection.type === 'performance' ? evidence.performanceQueries : evidence.indexingSample);
  if (!Array.isArray(rows) || selection.row >= rows.length) {
    errors.push(`${at}.selectionEvidence.row has no corresponding evidence sample`);
    return;
  }
  const record = rows[selection.row];
  const url = isObject(record) && (selection.type === 'performance' ? record.page : record.url);
  if (!pageBelongsToTool(url, tool.slug)) {
    errors.push(`${at}.selectionEvidence row does not refer to this tool's canonical or guide URL`);
  }
}

function validateNearDuplicate(review, at, existingSlugs, errors) {
  if (!isObject(review)) {
    errors.push(`${at} must be an object`);
    return;
  }
  if (!Array.isArray(review.tools) || review.tools.length < 2) {
    errors.push(`${at}.tools must name at least two existing tools`);
  } else {
    if (new Set(review.tools).size !== review.tools.length) errors.push(`${at}.tools must be distinct`);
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
  } else {
    const headings = changesText.split(/\r?\n/).map(line => line.trim());
    if (batch.changesEntry !== `## ${batch.batch}` || !headings.includes(batch.changesEntry.trim())) {
      errors.push(`changesEntry is not recorded in CHANGES.md as an exact batch heading: ${batch.changesEntry}`);
    }
  }

  const evidence = isObject(batch.evidence) ? batch.evidence : null;
  if (!evidence) {
    errors.push('evidence is required (performance and indexing exports)');
  } else {
    if (!isText(evidence.property) ||
        !(evidence.property.startsWith('sc-domain:') && /^sc-domain:[a-z0-9.-]+$/i.test(evidence.property)) &&
        !isHttpUrl(evidence.property)) {
      errors.push('evidence.property must be a Search Console URL-prefix or sc-domain property');
    }
    if (!isDate(evidence.performanceStartDate) || !isDate(evidence.performanceEndDate) ||
        evidence.performanceStartDate > evidence.performanceEndDate) {
      errors.push('evidence.performanceStartDate and performanceEndDate must be a valid ordered YYYY-MM-DD range');
    }
    if (!isDate(evidence.indexingCheckedDate)) errors.push('evidence.indexingCheckedDate must be YYYY-MM-DD');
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
        if (!isHttpUrl(query.page)) errors.push(`${at}.page must be the exact absolute URL reported by Search Console`);
        else if (isText(evidence.property) && !inProperty(query.page, evidence.property)) errors.push(`${at}.page is outside evidence.property`);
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
        if (!isHttpUrl(page.url)) errors.push(`${at}.url must be the exact absolute URL reported by Search Console`);
        else if (isText(evidence.property) && !inProperty(page.url, evidence.property)) errors.push(`${at}.url is outside evidence.property`);
        if (page.status !== 'Crawled - currently not indexed') {
          errors.push(`${at}.status must be "Crawled - currently not indexed"`);
        }
        if (!isText(page.distinctOffering)) errors.push(`${at}.distinctOffering is required`);
        if (!isText(page.comparison)) errors.push(`${at}.comparison with other pages is required`);
      });
    }
  }

  if (!isText(batch.nearDuplicateAssessment)) {
    errors.push('nearDuplicateAssessment must describe how overlap was reviewed, even when no pair is recommended');
  }
  if (!Array.isArray(batch.nearDuplicateRecommendations)) {
    errors.push('nearDuplicateRecommendations must be an array (empty if the review found none)');
  } else {
    batch.nearDuplicateRecommendations.forEach((review, index) =>
      validateNearDuplicate(review, `nearDuplicateRecommendations[${index}]`, existingSlugs, errors));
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
      validateSelection(tool, at, evidence, errors);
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

// RFC 4180-style quoted fields, including escaped quotes and line breaks.
// Reject malformed input rather than quietly treating an incomplete export as evidence.
function parseCsv(content) {
  const rows = [];
  let row = [], cell = '', quoted = false, closed = false;
  content = content.replace(/^\uFEFF/, '');
  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (quoted) {
      if (char === '"' && content[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else cell += char;
    } else if (char === '"') {
      if (cell !== '' || closed) throw new Error('unexpected quote');
      quoted = true;
    } else if (char === ',') {
      row.push(cell); cell = ''; closed = false;
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && content[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some(value => value.trim() !== '')) rows.push(row);
      row = []; cell = ''; closed = false;
    } else {
      if (closed && char !== ' ' && char !== '\t') throw new Error('text after closing quote');
      if (!closed) cell += char;
    }
  }
  if (quoted) throw new Error('unclosed quoted field');
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function readExport(batchDir, filename, fields, errors, label) {
  if (!isText(filename)) return null;
  try {
    const file = path.resolve(batchDir, filename);
    if (path.extname(file).toLowerCase() !== '.csv') throw new Error('expected a CSV file');
    const rows = parseCsv(fs.readFileSync(file, 'utf8'));
    if (rows.length < 2) throw new Error('CSV has no data rows');
    const headers = rows.shift().map(value => value.trim().toLowerCase());
    if (new Set(headers).size !== headers.length) throw new Error('duplicate CSV headers');
    for (const field of fields) if (!headers.includes(field)) throw new Error(`missing ${field} column`);
    return rows.map((cells, index) => {
      if (cells.length !== headers.length) throw new Error(`row ${index + 2} has ${cells.length} fields, expected ${headers.length}`);
      return Object.fromEntries(headers.map((field, column) => [field, cells[column].trim()]));
    });
  } catch (error) {
    errors.push(`${label}: cannot verify export ${filename}: ${error.message}`);
    return null;
  }
}

function verifyExports(evidence, batchDir) {
  const errors = [];
  if (!isObject(evidence)) return errors;
  const performance = readExport(batchDir, evidence.performanceExport,
    ['query', 'page', 'clicks', 'impressions'], errors, 'performanceExport');
  const indexing = readExport(batchDir, evidence.indexingExport,
    ['url', 'status'], errors, 'indexingExport');
  if (performance) {
    for (const [index, record] of (Array.isArray(evidence.performanceQueries) ? evidence.performanceQueries : []).entries()) {
      if (!isObject(record)) continue;
      const at = `evidence.performanceQueries[${index}]`;
      const match = performance.some(row => row.query === record.query && row.page === record.page &&
        isNonNegativeNumber(row.clicks) && isNonNegativeNumber(row.impressions) &&
        Number(row.clicks) === Number(record.clicks) && Number(row.impressions) === Number(record.impressions));
      if (!match) errors.push(`${at} does not match a measured row in performanceExport`);
    }
  }
  if (indexing) {
    for (const [index, record] of (Array.isArray(evidence.indexingSample) ? evidence.indexingSample : []).entries()) {
      if (!isObject(record)) continue;
      if (!indexing.some(row => row.url === record.url && row.status === record.status)) {
        errors.push(`evidence.indexingSample[${index}] does not match a URL and status in indexingExport`);
      }
    }
  }
  return errors;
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
  result.errors.push(...verifyExports(batch.evidence, path.dirname(path.resolve(args[0]))));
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
  console.log('Checker: RECORD PASS — samples match supplied CSV rows and recorded test values agree.');
  console.log('Not checked here: CSV provenance, DOM execution, source/professional review, owner approval, or merge/hide authorization.');
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { validateBatch, verifyExports, parseCsv, isDate, isNonNegativeNumber };
