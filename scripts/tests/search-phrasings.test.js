// Everyday phrasings and typos for the homepage search. Two parts:
//   DRIVEN — canonicalQuery is pulled out of the shipped explore.js by name and
//            run on real phrasings. Question words drop out, and the synonyms
//            ("how old" → age calculator, "percent off" → discount) apply.
//   DRIVEN — search-assist.js (loaded in jsdom) corrects every misspelt word,
//            keeps short words, and leaves a valid query alone.
// Run with: node --test scripts/tests/search-phrasings.test.js
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }

const ROOT = path.join(__dirname, '..', '..');
const EXPLORE = fs.readFileSync(path.join(ROOT, 'explore.js'), 'utf8');
const ASSIST = fs.readFileSync(path.join(ROOT, 'search-assist.js'), 'utf8');

function extract(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} is in explore.js`);
  let depth = 0, end = -1;
  for (let i = source.indexOf('{', start); i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  assert.notEqual(end, -1, `${name} closes`);
  return source.slice(start, end);
}

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(['norm', 'canonicalQuery'].map(n => extract(EXPLORE, n)).join('\n') +
  '\nthis.canonicalQuery = canonicalQuery;', sandbox);
const canonical = sandbox.canonicalQuery;

test('everyday phrasings reduce to the words that find the tool', () => {
  const cases = [
    ['how much tip', 'tip'],
    ['find my missing values', 'missing values'],
    ['show me duplicate keys please', 'duplicate keys'],
    ['check my csv data', 'check csv data'],
    ['cm to feet', 'cm feet'],
    ['how old am i', 'age calculator'],
    ['days between two dates', 'days date'],
    ['percent off', 'discount'],
    ['celsius to fahrenheit', 'celsius fahrenheit'],
    ['body mass index', 'bmi'],
    ['mortgage payment', 'mortgage payment'],
    ['how much?', 'how much'],
  ];
  for (const [input, expected] of cases) {
    assert.equal(canonical(input), expected, `"${input}"`);
  }
});

test('a query made only of question words is kept as typed', () => {
  assert.equal(canonical('how'), 'how');
  assert.equal(canonical('a'), 'a');
});

test('"wi-fi" and hyphenated words are not split by the filler rule', () => {
  assert.equal(canonical('wireless password'), 'wi-fi password');
  assert.equal(canonical('in-app purchase'), 'in-app purchase');
});

// ---- spelling suggestions ------------------------------------------------
const rows = [
  { slug: 'mortgage', title: 'Mortgage Calculator', categoryName: 'Finance', tags: ['mortgage', 'loan'] },
  { slug: 'password-generator', title: 'Password Generator', categoryName: 'Security', tags: ['password'] },
  { slug: 'percentage-calculator', title: 'Percentage Calculator', categoryName: 'Maths', tags: ['percentage'] },
  { slug: 'tip-calculator', title: 'Tip & Split Calculator', categoryName: 'Money', tags: ['tip', 'calculator'] },
  { slug: 'bmi', title: 'BMI Calculator', categoryName: 'Health', tags: ['bmi'] },
];
const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
dom.window.eval(ASSIST.replace(/^\/\*[\s\S]*?\*\/\s*/, ''));
const assist = dom.window.mpSearchAssist;

test('every misspelt word is corrected, not only the worst one', () => {
  assert.equal(assist.suggest('mortage calculater', rows)[0].query, 'mortgage calculator');
  assert.equal(assist.suggest('pasword generater', rows)[0].query, 'password generator');
});

test('a short word that is already right stays in the suggested query', () => {
  assert.equal(assist.suggest('tip calcualtor', rows)[0].query, 'tip calculator');
});

test('a single misspelt word is still corrected', () => {
  assert.equal(assist.suggest('percentge', rows)[0].query, 'percentage');
});

test('a valid query gets no suggestion, and nonsense gets none either', () => {
  assert.equal(assist.suggest('mortgage calculator', rows).length, 0);
  assert.equal(assist.suggest('qzxvbn', rows).length, 0);
});
