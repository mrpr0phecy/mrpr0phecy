// search-typed-text.test.js — text typed while the full catalogue is loading
// must survive the moment the catalogue arrives.
//
// The bug: explore.js's finish() wrote the engine's query over every search box.
// Typed text reaches the engine only after the box's 80 ms filter timer, so a
// fast catalogue load (a local or cached tools-index.json) wiped what the
// visitor had typed: "BMI" showed as "I" or as nothing. Reproduced in a browser
// on HEAD (6 of 6 runs wrong) and fixed (0 of 6). This guard keeps the fix in
// the source; the browser run is the behavioural proof.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const explore = fs.readFileSync(path.join(ROOT, 'explore.js'), 'utf8');

// 1. the helper exists and reads the live boxes, not just the engine state
assert.ok(/function liveSearchText\s*\(\s*\)\s*\{/.test(explore),
  'explore.js must define liveSearchText() — the text in the search boxes is the query');
const helper = explore.slice(explore.indexOf('function liveSearchText'));
for (const id of ['tool-search', 'stickySearchInput', 'mainSearchInput']) {
  assert.ok(helper.slice(0, 400).includes(`'${id}'`),
    `liveSearchText() must read #${id}`);
}

// 2. finish() keeps the typed text when the engine has no queued query
const finishAt = explore.indexOf('function finish(');
assert.ok(finishAt > 0, 'explore.js must define finish()');
const finishBody = explore.slice(finishAt, finishAt + 6000);
const queuedAt = finishBody.indexOf('if (queuedQuery == null) applyFromUrl();');
const guardAt = finishBody.indexOf('if (!state.q) state.q = liveSearchText();');
assert.ok(queuedAt > 0, 'finish() must keep the queuedQuery / applyFromUrl branch');
assert.ok(guardAt > queuedAt,
  'finish() must call liveSearchText() after the queuedQuery branch, before syncOtherInputs');
assert.ok(finishBody.indexOf('syncOtherInputs(state.q)') > guardAt,
  'syncOtherInputs(state.q) must run after the typed-text guard, or it overwrites the boxes');

console.log('search-typed-text: finish() keeps the text typed during the catalogue load');
