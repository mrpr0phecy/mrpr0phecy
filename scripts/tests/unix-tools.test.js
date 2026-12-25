'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('/tmp/tenv/node_modules/jsdom');

const cases = [
  ['unix-umask-permission-planner', { umask: '027' }, /New regular file: 0640.*New directory:   0750/s],
  ['unix-path-search-auditor', { path: '/usr/bin::/bin:/usr/bin' }, /EMPTY component.*duplicate of entry 1/s],
  ['unix-shell-argument-quoting-lab', { arg: "it's safe" }, /'it'"'"'s safe'/],
  ['unix-find-expression-builder', { root: '/tmp/my files', pattern: '*.log', kind: 'f' }, /find '\/tmp\/my files' -type f -name '\*\.log' -print/],
  ['unix-tar-archive-command-planner', { action: 'create', archive: 'my backup.tar.gz', paths: 'project dir\nnotes.txt' }, /tar -czf 'my backup\.tar\.gz' -- 'project dir' 'notes\.txt'/],
  ['unix-pipeline-exit-status-guide', { shell: 'bash', pipe: 'cat file | grep needle' }, /pipefail.*PIPESTATUS/],
  ['unix-shebang-selector', { interpreter: 'bash', strict: true }, /#!\/usr\/bin\/env bash\nset -euo pipefail/],
  ['unix-file-descriptor-redirection-visualizer', { mode: 'err' }, /stderr still points to the original stdout/],
  ['unix-link-type-planner', { type: 's', target: '/tmp/a', link: 'b' }, /ln -s -- '\/tmp\/a' 'b'/],
  ['unix-text-file-diagnostics', { text: 'one\ntwo\n' }, /UTF-8 bytes: 8.*CRLF: 0 · LF: 2.*Ends with newline: yes/s],
];

function runCard(slug, values) {
  const dom = new JSDOM(fs.readFileSync(`cards/${slug}.html`, 'utf8'), { runScripts: 'outside-only' });
  const { window } = dom;
  const root = window.document.getElementById(`${slug}-root`);
  for (const [key, value] of Object.entries(values)) {
    const control = root.querySelector(`#${slug.replaceAll('-', '_')}_${key}`);
    if (control.type === 'checkbox') control.checked = value === true;
    else control.value = value;
  }
  const script = window.document.querySelector('script');
  window.eval(script.textContent);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  root.querySelector('[data-run]').click();
  const result = root.querySelector('[data-out]').textContent;
  dom.window.close();
  return result;
}

for (const [slug, values, expected] of cases) {
  test(`${slug} produces a safe, useful local preview`, () => {
    assert.match(runCard(slug, values), expected);
  });
}
