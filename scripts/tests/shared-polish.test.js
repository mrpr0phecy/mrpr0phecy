'use strict';

// Behavioural coverage for the shared shell polish. The DOM tests use the
// repository's scratch-only JSDOM dependency; the source-contract checks still
// run when that optional dependency is not installed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const SHELL = fs.readFileSync(path.join(ROOT, 'tool.html'), 'utf8');
const EXPLORE = fs.readFileSync(path.join(ROOT, 'explore.js'), 'utf8');
const CARD_CSS = fs.readFileSync(path.join(ROOT, 'cards', 'card.css'), 'utf8');
const EXPLORE_CSS = fs.readFileSync(path.join(ROOT, 'explore.css'), 'utf8');
const VERSION = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')
  .match(/CACHE_VERSION\s*=\s*'v(\d+)-/)[1];

let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) {
  try { ({ JSDOM } = require('jsdom')); }
  catch (_) { JSDOM = null; }
}

function extract(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} must remain in the shared source`);
  let depth = 0;
  let end = -1;
  for (let i = source.indexOf('{', start); i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}' && --depth === 0) { end = i + 1; break; }
  }
  assert.notEqual(end, -1, `${name} must have a complete body`);
  return source.slice(start, end);
}

test('shared surfaces use the current palette and retain accessible dialog hooks', () => {
  assert.match(SHELL, new RegExp(`cards\\/card\\.css\\?v=${VERSION}`));
  assert.doesNotMatch(SHELL, /deep-blue|deep-purple|#2dd4ff|rgba\(\s*45\s*,\s*212\s*,\s*255/);
  assert.match(SHELL, /id="sharePanel"[^>]*aria-hidden="true"[^>]*tabindex="-1"/);
  assert.match(SHELL, /id="embedPanel"[^>]*aria-hidden="true"[^>]*tabindex="-1"/);
  assert.match(SHELL, /id="toast"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(CARD_CSS, /input\[type="search"\]/);
  assert.match(CARD_CSS, /outline: 2px solid var\(--accent\)/);
  assert.doesNotMatch(CARD_CSS, /rgba\(45,\s*212,\s*255/);
  assert.doesNotMatch(EXPLORE, /#2dd4ff|rgba\(\s*45\s*,\s*212\s*,\s*255/);
  assert.match(EXPLORE_CSS, /\.xp-pager button \{[\s\S]*?min-width: 44px;[\s\S]*?min-height: 44px;/);
});

test('the catalogue keyboard move function focuses the highlighted link', { skip: !JSDOM && 'jsdom is not installed' }, () => {
  const dom = new JSDOM(`<!doctype html><ul id="list">
    <li class="xp-row" data-slug="one"><a data-xp-open href="one.html">One</a></li>
    <li class="xp-row" data-slug="two"><a data-xp-open href="two.html">Two</a></li>
  </ul>`, { runScripts: 'dangerously' });
  const { window } = dom;
  const source = [
    'var state = { current: -1 };',
    'var els = { list: document.getElementById("list") };',
    'var keyboardRows = null;',
    'var currentElement = null;',
    extract(EXPLORE, 'move'),
    extract(EXPLORE, 'navigableRows'),
    'window.moveForTest = move;',
  ].join('\n');
  window.eval(source);
  const links = window.document.querySelectorAll('a[data-xp-open]');
  window.moveForTest(1);
  assert.equal(window.document.activeElement, links[0], 'first j press focuses the first tool');
  window.moveForTest(1);
  assert.equal(window.document.activeElement, links[1], 'the next j press moves focus too');
  assert.ok(links[1].closest('.xp-row').classList.contains('xp-current'));
  window.moveForTest(-1);
  assert.equal(window.document.activeElement, links[0], 'k moves focus back to the previous tool');
  dom.window.close();
});

test('share dialog traps Tab, closes on Escape, and restores trigger focus', { skip: !JSDOM && 'jsdom is not installed' }, () => {
  const dom = new JSDOM(`<!doctype html><body>
    <button id="shareBtn" type="button">Share</button>
    <div id="sharePanel" class="share-panel" role="dialog" aria-hidden="true" tabindex="-1">
      <div class="share-panel-card">
        <button id="shareClose" type="button">Close</button>
        <a id="shareLink" href="#share">Share link</a>
        <button id="hiddenAction" type="button" hidden>Hidden action</button>
      </div>
    </div>
  </body>`, { runScripts: 'dangerously' });
  const { window } = dom;
  const start = SHELL.indexOf('        /* Share and Embed are modal surfaces');
  const end = SHELL.indexOf('        // Six older cards end with', start);
  assert.ok(start !== -1 && end > start, 'dialog helper block must remain identifiable');
  window.eval(SHELL.slice(start, end));
  const dialogs = window.toolDialogs;
  assert.ok(dialogs, 'the encapsulated dialog controller must be available to the shell');
  const document = window.document;
  const trigger = document.getElementById('shareBtn');
  const panel = document.getElementById('sharePanel');
  const close = document.getElementById('shareClose');
  const link = document.getElementById('shareLink');
  trigger.focus();
  dialogs.open(panel, trigger);
  assert.ok(panel.classList.contains('open'));
  assert.equal(panel.getAttribute('aria-hidden'), 'false');
  assert.equal(document.activeElement, close, 'opening focuses the first dialog control');

  link.focus();
  const tab = new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
  link.dispatchEvent(tab);
  assert.ok(tab.defaultPrevented, 'Tab at the end is wrapped by the dialog');
  assert.equal(document.activeElement, close, 'hidden controls are not part of the focus loop');

  const escape = new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  close.dispatchEvent(escape);
  assert.ok(escape.defaultPrevented, 'Escape is consumed by the dialog');
  assert.ok(!panel.classList.contains('open'));
  assert.equal(panel.getAttribute('aria-hidden'), 'true');
  assert.equal(document.activeElement, trigger, 'closing returns focus to the Share button');
  assert.ok(!document.body.classList.contains('tool-dialog-open'));
  dom.window.close();
});
