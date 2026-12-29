'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
// Pin the review to the authoritative release/audit date: the sandbox host
// clock can be ahead of the trusted date, so do not silently use host time.
const AS_OF = process.env.MP_SITEMAP_AS_OF || '2026-12-18';
const REVIEW_DATE = /\b(?:last\s+(?:reviewed|checked)|reviewed|checked)\s*:?\s*(20\d{2}-\d{2}-\d{2})\b/gi;

function htmlFiles(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => path.join(ROOT, dir, entry.name));
}

test('published card and tool review dates are not in the future', () => {
  const violations = [];
  for (const file of [...htmlFiles('cards'), ...htmlFiles('tool')]) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(REVIEW_DATE)) {
      if (match[1] > AS_OF) violations.push(`${path.relative(ROOT, file)}: ${match[1]} > ${AS_OF}`);
    }
  }
  assert.deepEqual(violations, [], `Future review-date claims found:\n${violations.join('\n')}`);
});
