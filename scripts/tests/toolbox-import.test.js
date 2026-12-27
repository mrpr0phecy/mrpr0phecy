'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../../toolbox-import.js'), 'utf8');

function harness() {
  const calls = { imports: [], toasts: [], appended: [], clipboard: [] };
  let input;
  const document = {
    createElement(tag) {
      const el = { tag, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; },
        addEventListener(type, fn) { this[type] = fn; }, click() { this.clicked = true; } };
      if (tag === 'input') input = el;
      return el;
    },
    body: { appendChild(el) { calls.appended.push(el); }, removeChild() {} },
    execCommand() { return true; }
  };
  class FileReader {
    readAsText(file) { this.result = file.content; this.onload(); }
  }
  const navigator = { clipboard: { writeText(text) { calls.clipboard.push(text); return Promise.resolve(); } } };
  const context = { window: {}, document, navigator, FileReader, JSON, Date, encodeURIComponent, Promise };
  vm.runInNewContext(source, context);
  const api = {
    slugs: () => ['bmi'],
    importTools: (list) => calls.imports.push(list),
    toast: (message) => calls.toasts.push(message)
  };
  return { run: (mode, value, message) => context.window.mpToolboxImport(api, mode, value, message), calls,
    input: () => input };
}

test('toolbox import validates size and merges valid export payloads through the core API', () => {
  const h = harness();
  h.run();
  const input = h.input();
  assert.equal(input.accept, '.json,application/json');
  input.files = [{ size: 4, content: JSON.stringify({ tools: ['bmi', 'mortgage'] }) }];
  input.change();
  assert.deepEqual(h.calls.imports, [['bmi', 'mortgage']]);

  const large = harness();
  large.run();
  large.input().files = [{ size: 1024 * 1024 + 1, content: '[]' }];
  large.input().change();
  assert.deepEqual(large.calls.toasts, ['Toolbox import must be under 1 MB']);
});

test('toolbox export and copy actions stay on demand and preserve their payload', async () => {
  const h = harness();
  h.run('export');
  assert.match(h.calls.appended[0].href, /^data:application\/json/);
  assert.match(decodeURIComponent(h.calls.appended[0].href), /\"tools\"/);
  assert.equal(h.calls.appended[0].download, 'my-toolbox.json');
  assert.deepEqual(h.calls.toasts, ['Exported my-toolbox.json']);

  h.run('copy', 'saved list', 'Copied');
  await Promise.resolve();
  assert.deepEqual(h.calls.clipboard, ['saved list']);
  assert.deepEqual(h.calls.toasts, ['Exported my-toolbox.json', 'Copied']);
});
