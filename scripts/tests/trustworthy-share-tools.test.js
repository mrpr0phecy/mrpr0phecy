const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom unavailable';
function mount(slug) {
  const html = fs.readFileSync(path.join(__dirname, '../../cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', { runScripts: 'outside-only', url: 'https://example.test/' });
  dom.window.document.querySelector('#host').innerHTML = html;
  dom.window.eval(dom.window.document.querySelector('script').textContent);
  return dom;
}
function change(el, value) { el.value = value; el.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles: true })); }
test('AI disclosure requires specifics, keeps untrusted text as text, does not claim verification', { skip }, () => {
  const dom = mount('ai-media-disclosure-card'), d = dom.window.document;
  const get = id => d.getElementById('ai-media-disclosure-card-' + id);
  assert.equal(get('download').disabled, true);
  change(get('details'), 'AI generated the background; a human edited the subject.');
  assert.equal(get('download').disabled, false);
  assert.match(get('output').textContent, /Self-reported; not independently verified/);
  change(get('title-input'), '<img src=x onerror=alert(1)>');
  assert.equal(get('preview').querySelectorAll('img').length, 0);
  assert.match(get('preview').querySelector('svg').textContent, /<img src=x/);
  change(get('details'), 'abcdefghijklmnopqrstuvwxyzabcd '.repeat(4));
  assert.equal(get('download').disabled, true);
  assert.equal(get('copy').disabled, false);
  dom.window.close();
});
test('alt text drafts reflect roles and HTML attribute escapes input', { skip }, () => {
  const dom = mount('alt-text-writing-lab'), d = dom.window.document;
  const get = id => d.getElementById('alt-text-writing-lab-' + id);
  assert.equal(get('copy').disabled, true);
  change(get('essential'), 'Dog <runs> & "jumps"');
  assert.equal(get('output').textContent, 'Dog <runs> & "jumps"');
  assert.equal(get('attribute').textContent, 'alt="Dog &lt;runs&gt; &amp; &quot;jumps&quot;"');
  change(get('kind'), 'functional');
  assert.equal(get('copy').disabled, true);
  change(get('purpose'), 'Open the dog gallery');
  assert.equal(get('output').textContent, 'Open the dog gallery');
  change(get('kind'), 'decorative');
  assert.equal(get('attribute').textContent, 'alt=""');
  assert.equal(get('copy').disabled, false);
  dom.window.close();
});
