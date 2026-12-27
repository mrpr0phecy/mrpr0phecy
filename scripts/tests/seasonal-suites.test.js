'use strict';

// Smoke-test the standalone seasonal suite pages as real user-facing tools.
// These pages do not execute inside the shared card harness, so a card-only
// test sweep would not catch a broken inline script or an inert primary action.
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) {
  try { ({ JSDOM, VirtualConsole } = require('jsdom')); } catch (_) { JSDOM = null; VirtualConsole = null; }
}

const ROOT = path.join(__dirname, '..', '..');
const skip = !JSDOM && 'jsdom is not installed (see AGENTS.md §2)';

function openPage(file) {
  const runtimeErrors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', error => {
    // jsdom intentionally does not navigate for window.print()/download links;
    // those are tested as browser-only affordances, not app-runtime failures.
    if (!/Not implemented: navigation to another Document/.test(error.message)) {
      runtimeErrors.push(error.message);
    }
  });
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, file), 'utf8'), {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: `https://example.test/${file}`,
    virtualConsole: vc,
    beforeParse(window) {
      window.alert = () => {};
      window.confirm = () => true;
      window.prompt = () => '';
      window.print = () => {};
      window.navigator.clipboard = { writeText: async () => {} };
      window.URL.createObjectURL = () => 'blob:https://example.test/smoke';
      window.URL.revokeObjectURL = () => {};
      window.document.execCommand = () => true;
      window.speechSynthesis = {
        getVoices: () => [], speak() {}, cancel() {}, pause() {}, resume() {},
        addEventListener() {},
      };
      window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    },
  });
  return { dom, document: dom.window.document, runtimeErrors };
}

function noRuntimeErrors(errors, page) {
  assert.deepEqual(errors, [], `${page} should run without uncaught browser errors`);
}

test('Christmas Corner filters its linked tool cards and links to the savings lab', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('christmas.html');
  const mood = document.getElementById('mood');
  mood.value = 'make';
  mood.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.ok([...document.querySelectorAll('.card')].some(card => !card.hidden));
  assert.ok([...document.querySelectorAll('.card')].filter(card => card.hidden).length > 0);
  assert.ok(document.querySelector('a[href="christmas-savings-3d.html"]'));
  noRuntimeErrors(runtimeErrors, 'christmas.html');
  dom.window.close();
});

test('Wellbeing suite produces a response for a selected mood', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('wellbeing.html');
  document.querySelector('[data-mood="settled"]').click();
  assert.match(document.getElementById('moodOut').textContent, /steadier moment/i);
  noRuntimeErrors(runtimeErrors, 'wellbeing.html');
  dom.window.close();
});

test('Futurecraft turns a user claim into a concrete verification checklist', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('futurecraft.html');
  document.getElementById('claim').value = 'This prediction will happen soon.';
  document.querySelector('button[onclick="checkClaim()"]').click();
  assert.match(document.getElementById('claimOut').textContent, /observable terms/i);
  noRuntimeErrors(runtimeErrors, 'futurecraft.html');
  dom.window.close();
});

test('Reader loads pasted text and enables navigation controls', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('reader.html');
  document.getElementById('paste').value = 'First paragraph.\n\nSecond paragraph.';
  document.getElementById('loadPaste').click();
  assert.match(document.getElementById('status').textContent, /loaded|ready|paragraph/i);
  assert.equal(document.getElementById('playBtn').disabled, false);
  assert.equal(document.getElementById('nextBtn').disabled, false);
  noRuntimeErrors(runtimeErrors, 'reader.html');
  dom.window.close();
});

test('Christmas faith tools build dates and accept an intention', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('christmas-faith.html');
  assert.match(document.getElementById('adventOut').textContent, /Hope/);
  document.getElementById('prayerInput').value = 'A peaceful gathering';
  document.querySelector('button[onclick="addPrayer()"]').click();
  assert.match(document.getElementById('prayerList').textContent, /peaceful gathering/i);
  noRuntimeErrors(runtimeErrors, 'christmas-faith.html');
  dom.window.close();
});

test('Christmas Faith Studio produces a pageant production pack', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('christmas-faith-studio.html');
  document.getElementById('showDate').value = '2026-12-24';
  document.getElementById('pageantForm').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  assert.match(document.getElementById('pageantResult').textContent, /Christmas Story|run.sheet|production/i);
  noRuntimeErrors(runtimeErrors, 'christmas-faith-studio.html');
  dom.window.close();
});

test('Christmas Visuals renders an editable SVG design', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('christmas-visuals.html');
  document.querySelector('button[onclick="drawTree()"]').click();
  assert.ok(document.querySelector('#treePreview svg'));
  assert.ok(document.querySelector('#treePreview svg [aria-label], #treePreview svg path, #treePreview svg circle'));
  noRuntimeErrors(runtimeErrors, 'christmas-visuals.html');
  dom.window.close();
});

test('New Year planner creates a timeline using worldwide time zones', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('new-years-eve.html');
  assert.ok([...document.querySelectorAll('select.zone option')].some(option => option.value === 'Pacific/Kiritimati'));
  assert.ok([...document.querySelectorAll('select.zone option')].some(option => option.value === 'Pacific/Pago_Pago'));
  document.getElementById('waveYear').value = '2027';
  document.querySelector('button[onclick="buildWave()"]').click();
  assert.ok(document.getElementById('waveOutput').textContent.trim().length > 0);
  noRuntimeErrors(runtimeErrors, 'new-years-eve.html');
  dom.window.close();
});

test('Christmas savings calculator returns a budget result from user inputs', { skip }, () => {
  const { dom, document, runtimeErrors } = openPage('christmas-savings-3d.html');
  document.querySelector('button[onclick="budgetRescue()"]').click();
  assert.match(document.getElementById('budgetResult').textContent, /over the cap/i);
  noRuntimeErrors(runtimeErrors, 'christmas-savings-3d.html');
  dom.window.close();
});
