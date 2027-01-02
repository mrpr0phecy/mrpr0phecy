'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { ({ JSDOM } = require('jsdom')); }
const root = path.resolve(__dirname, '../..');
const source = file => fs.readFileSync(path.join(root, file), 'utf8');

test('comparison holds at most three tools and renders factual spec details in an accessible table', async () => {
  const dom = new JSDOM('<div data-xp-compare-tray hidden><p data-xp-compare-status role="status"></p><div data-xp-compare-items></div><button data-xp-compare-open disabled></button><button data-xp-compare-clear></button></div><ul>' +
    ['alpha','beta','gamma','delta'].map(slug => `<li><button data-xp-compare="${slug}" data-xp-title="${slug}"></button></li>`).join('') + '</ul>',
    { url: 'https://catalogue.test/tools.html', runScripts: 'outside-only', pretendToBeVisual: true });
  try {
    const w = dom.window;
    w.fetch = async url => ({ ok: true, json: async () => ({ inputs: [{ label: 'Amount' }, { label: 'Amount' }, { label: 'Term' }], outputs: [{ label: 'Monthly payment' }], formula: 'principal times rate', sources: ['https://example.test/method'] }) });
    w.mpExplore = { rows: () => ['alpha','beta','gamma','delta'].map((slug, i) => ({ slug, title: slug, desc: `Purpose ${i}`, catName: 'Test tools', tags: ['test'], updated: '2026-12-18', url: `tool/${slug}.html` })) };
    w.eval(source('compare-tools.js'));
    const buttons = [...w.document.querySelectorAll('[data-xp-compare]')];
    buttons[0].click(); buttons[1].click(); buttons[2].click(); buttons[3].click();
    assert.equal(w.mpCompare.count(), 3);
    assert.equal(buttons[3].disabled, true);
    assert.match(w.document.querySelector('[data-xp-compare-status]').textContent, /3 selected/);
    w.document.querySelector('[data-xp-compare-open]').click();
    await new Promise(resolve => setTimeout(resolve, 0));
    const table = w.document.querySelector('.xp-compare-table');
    assert.ok(table);
    assert.equal(table.querySelectorAll('thead th').length, 4);
    assert.match(table.textContent, /Purpose 0/);
    assert.match(table.textContent, /Amount, Term/);
    assert.match(table.textContent, /principal times rate/);
    assert.equal(table.querySelectorAll('a[href^="https://example.test/"][rel="noopener noreferrer"]').length, 3);
    assert.equal(table.querySelectorAll('a[href^="tool/"]').length, 3);
    assert.match(w.document.querySelector('.xp-compare-meta-status').textContent, /published details loaded/i);
    assert.equal(w.document.querySelector('.xp-compare-dialog').getAttribute('aria-modal'), 'true');
    assert.equal(w.document.querySelector('.xp-compare-table-wrap').getAttribute('role'), 'region');
    const dialog = w.document.querySelector('.xp-compare-dialog');
    const focusables = [...dialog.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')];
    focusables.at(-1).focus();
    dialog.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    assert.equal(w.document.activeElement, focusables[0], 'Tab cycles from the last control to the close button');
    dialog.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    assert.equal(w.document.activeElement, focusables.at(-1), 'Shift+Tab cycles in the other direction');
    dialog.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    assert.equal(w.document.querySelector('.xp-compare-dialog').hasAttribute('open'), false, 'Escape closes the legacy fallback dialog');
    assert.equal(w.document.activeElement, w.document.querySelector('[data-xp-compare-open]'), 'focus returns to the opener');
    w.document.querySelector('[data-xp-compare-clear]').click();
    assert.equal(w.mpCompare.count(), 0);
    assert.equal(w.document.querySelector('[data-xp-compare-tray]').hidden, true);
  } finally { dom.window.close(); }
});
