'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }

const ROOT = path.resolve(__dirname, '..', '..');
const fragment = fs.readFileSync(path.join(ROOT, 'cards/garden-planting-calendar.html'), 'utf8');

function mount() {
  const dom = new JSDOM('<!doctype html><div class="card"></div>', {
    url: 'https://example.test/tool/garden-planting-calendar.html',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const { document } = window;
  const card = document.querySelector('.card');
  const parsed = new window.DOMParser().parseFromString(fragment, 'text/html');
  const sourceScript = parsed.querySelector('script');
  const code = sourceScript.textContent;
  parsed.querySelectorAll('script').forEach(script => script.remove());
  card.innerHTML = parsed.body.innerHTML;
  const script = document.createElement('script');
  script.textContent = code;
  card.appendChild(script);
  Object.defineProperty(document, 'currentScript', { value: script, configurable: true });
  window.eval(code);
  const $ = id => card.querySelector('#' + id);
  const change = (id, value) => {
    $(id).value = value;
    $(id).dispatchEvent(new window.Event('change', { bubbles: true }));
  };
  const input = (id, value) => {
    $(id).value = value;
    $(id).dispatchEvent(new window.Event('input', { bubbles: true }));
  };
  return { dom, window, document, card, $, change, input };
}

function northernDates(ctx) {
  ctx.change('gpc-year', '2026');
  ctx.input('gpc-last-frost', '2026-05-01');
  ctx.input('gpc-first-frost', '2026-10-15');
}

test('local frost dates produce a dated, accessible task plan and timeline', () => {
  const ctx = mount();
  try {
    northernDates(ctx);
    assert.match(ctx.$('gpc-summary').textContent, /01 May 2026/);
    assert.match(ctx.$('gpc-summary').textContent, /15 Oct 2026/);
    assert.match(ctx.$('gpc-summary').textContent, /168 days/);
    assert.equal(ctx.card.querySelectorAll('.gpc-task').length, 8);
    assert.equal(ctx.card.querySelectorAll('.gpc-bar').length, 8);
    assert.match(ctx.card.querySelector('.gpc-task-list').textContent, /Tomato · Start seeds indoors/);
    assert.match(ctx.card.querySelector('.gpc-task-list').textContent, /06 Mar 2026/);
    assert.equal(ctx.$('gpc-download').disabled, false);
    assert.equal(ctx.card.querySelector('.gpc-timeline').getAttribute('aria-hidden'), 'true');
    assert.ok(ctx.card.querySelector('.gpc-task-list'));
  } finally { ctx.dom.window.close(); }
});

test('Southern Hemisphere seasons and autumn tasks roll into the following year', () => {
  const ctx = mount();
  try {
    ctx.change('gpc-year', '2026');
    ctx.change('gpc-hemisphere', 'south');
    assert.equal(ctx.$('gpc-last-frost').value, '2026-10-01');
    assert.equal(ctx.$('gpc-first-frost').value, '2027-04-15');
    assert.match(ctx.$('gpc-summary').textContent, /01 Oct 2026/);
    assert.match(ctx.$('gpc-summary').textContent, /15 Apr 2027/);
    assert.match(ctx.card.querySelector('.gpc-task-list').textContent, /2027/);
    assert.match(ctx.card.querySelector('.gpc-task-list').textContent, /Autumn sowing/);

    ctx.input('gpc-first-frost', '2026-01-01');
    assert.match(ctx.$('gpc-season-help').textContent, /must be after/);
    assert.equal(ctx.$('gpc-download').disabled, true);
    assert.match(ctx.card.querySelector('.gpc-plan, #gpc-plan').textContent, /valid/);
  } finally { ctx.dom.window.close(); }
});

test('custom crops are escaped and spacing converts without losing the plan', () => {
  const ctx = mount();
  try {
    northernDates(ctx);
    ctx.input('gpc-custom-name', 'Kale <test>');
    ctx.change('gpc-custom-anchor', 'first');
    ctx.change('gpc-custom-method', 'sow');
    ctx.input('gpc-custom-start', '-30');
    ctx.input('gpc-custom-end', '-20');
    ctx.input('gpc-custom-spacing', '12');
    ctx.$('gpc-add-custom').click();
    assert.equal(ctx.card.querySelectorAll('.gpc-task').length, 9);
    assert.match(ctx.$('gpc-selected-crops').textContent, /Kale <test>/);
    assert.equal(ctx.card.querySelector('test'), null);
    assert.match(ctx.card.querySelector('.gpc-task-list').textContent, /Kale <test> · Sow outdoors/);

    ctx.$('gpc-imperial').click();
    assert.equal(ctx.$('gpc-custom-spacing-unit').textContent, 'in');
    assert.equal(ctx.$('gpc-custom-spacing').value, '4.7');
    assert.match(ctx.$('gpc-selected-crops').textContent, /4.7 in/);
    assert.equal(ctx.card.querySelectorAll('.gpc-task').length, 9);
  } finally { ctx.dom.window.close(); }
});

test('calendar export contains all-day events and the selected crop tasks', () => {
  const ctx = mount();
  try {
    northernDates(ctx);
    let exported = '';
    let filename = '';
    ctx.window.Blob = function (parts, options) {
      this.parts = parts;
      this.options = options;
    };
    ctx.window.URL.createObjectURL = blob => {
      exported = blob.parts[0];
      assert.equal(blob.options.type, 'text/calendar;charset=utf-8');
      return 'blob:garden-test';
    };
    ctx.window.URL.revokeObjectURL = () => {};
    ctx.window.HTMLAnchorElement.prototype.click = function () { filename = this.download; };
    ctx.$('gpc-download').click();
    assert.equal(filename, 'garden-planting-2026.ics');
    assert.match(exported, /BEGIN:VCALENDAR\r\n/);
    assert.match(exported, /DTSTART;VALUE=DATE:20260306\r\n/);
    assert.match(exported, /DTEND;VALUE=DATE:20260321\r\n/);
    assert.match(exported, /SUMMARY:Tomato — Start seeds indoors\r\n/);
    assert.match(exported, /END:VCALENDAR\r\n$/);
    assert.match(ctx.$('gpc-status').textContent, /8 planting tasks/);
  } finally { ctx.dom.window.close(); }
});

test('changing the season year preserves manually entered month and day', () => {
  const ctx = mount();
  try {
    northernDates(ctx);
    ctx.change('gpc-year', '2027');
    assert.equal(ctx.$('gpc-last-frost').value, '2027-05-01');
    assert.equal(ctx.$('gpc-first-frost').value, '2027-10-15');
    assert.match(ctx.$('gpc-summary').textContent, /01 May 2027/);
  } finally { ctx.dom.window.close(); }
});
