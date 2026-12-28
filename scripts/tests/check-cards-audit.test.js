'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../..');

test('card audit recognizes every live category and scopes ID checks to each card DOM', () => {
  const result = spawnSync('python3', ['scripts/check-cards.py'], {
    cwd: root,
    encoding: 'utf8',
    timeout: 30_000
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /CATALOGUE OK/);
  assert.doesNotMatch(result.stdout, /categories not in known set/);
  assert.doesNotMatch(result.stdout, /duplicate id/);
});
