'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; }
}
const skip = !JSDOM && 'jsdom is not installed (see AGENTS.md §2)';
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'cards', 'ancient-egypt-quiz.html'), 'utf8');

test('Ancient Egypt quiz locks each response, advances once, and closes the last reveal cleanly', { skip }, () => {
  const w = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true }).window;
  const $ = id => w.document.getElementById(id);
  $('aeq-start').click();
  assert.equal($('aeq-opts').children.length, 4, 'a question should show four answer choices');
  assert.equal($('aeq-next').style.display, 'none', 'cannot advance before answering');

  $('aeq-opts').children[0].click();
  const scoreAfterAnswer = $('aeq-score').textContent;
  const firstCorrectCount = Number(scoreAfterAnswer.match(/Score (\d+)\/1/)[1]);
  assert.ok([...$('aeq-opts').children].every(option => option.disabled), 'answer choices remain active after submission');
  $('aeq-opts').children[1].click();
  assert.equal($('aeq-score').textContent, scoreAfterAnswer, 'a second click scored the same question twice');
  assert.notEqual($('aeq-next').style.display, 'none', 'Next should appear after answering');
  $('aeq-next').click();
  assert.match($('aeq-q').textContent, /^2\./, 'Next did not advance exactly one question');

  for (let i = 1; i < 10; i++) {
    $('aeq-show').click();
    if (i < 9) $('aeq-next').click();
  }
  assert.notEqual($('aeq-end').style.display, 'none', 'the tenth reveal should finish the round');
  assert.equal($('aeq-next').style.display, 'none', 'Next remained active after the round finished');
  assert.equal($('aeq-show').style.display, 'none', 'Reveal remained active after the round finished');
  assert.ok($('aeq-final').textContent.includes(`${firstCorrectCount} out of 10 correct`), 'skips changed the recorded correct-answer count');
  w.close();
});
