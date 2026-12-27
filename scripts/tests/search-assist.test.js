'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) { ({ JSDOM } = require('jsdom')); }
const source = fs.readFileSync(path.resolve(__dirname, '../../search-assist.js'), 'utf8');

test('zero-result spelling suggestions use catalogue vocabulary and require explicit selection', () => {
  const dom = new JSDOM('<ul><li><div class="xp-empty">Try a broader phrase.</div></li></ul>', { runScripts: 'outside-only', url: 'https://catalogue.test/' });
  try {
    const w = dom.window;
    w.eval(source);
    const rows = [
      { slug: 'password-strength-checker', title: 'Password Strength Checker', categoryName: 'Security', tags: ['password', 'security'] },
      { slug: 'salary-calculator', title: 'Salary Calculator', categoryName: 'Finance', tags: ['salary'] }
    ];
    const suggestions = w.mpSearchAssist.suggest('pasword checker', rows);
    assert.equal(suggestions[0].query, 'password checker');
    const original = 'pasword checker';
    const buttons = w.mpSearchAssist.render(w.document.querySelector('ul'), original, rows);
    assert.equal(buttons[0].from, 'pasword');
    assert.equal(w.document.querySelector('.xp-spelling-suggestion').textContent.includes(original), true);
    assert.equal(w.document.querySelector('[data-xp-suggest]').getAttribute('data-xp-suggest'), 'password checker');
    assert.equal(w.mpSearchAssist.suggest('qzxvbn', rows).length, 0);
    assert.equal(w.mpSearchAssist.distance('calulator', 'calculator', 2), 1);
    assert.equal(w.mpSearchAssist.distance('caluclator', 'calculator', 2), 1, 'adjacent transposition costs one edit');
  } finally { dom.window.close(); }
});
