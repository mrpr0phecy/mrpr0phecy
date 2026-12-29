'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');

test('static directory skips off-screen category rendering without removing real links', () => {
  const generated = fs.readFileSync(path.join(ROOT, 'tools-index.html'), 'utf8');
  const source = fs.readFileSync(path.join(ROOT, 'scripts', 'generate-ai-index.js'), 'utf8');
  const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'cards', 'cards.json'), 'utf8'));
  assert.match(source, /content-visibility:\s*auto/);
  assert.match(source, /contain-intrinsic-size:\s*auto\s+700px/);
  assert.match(generated, /content-visibility:\s*auto/);
  assert.match(generated, /contain-intrinsic-size:\s*auto\s+700px/);
  const exploreCss = fs.readFileSync(path.join(ROOT, 'explore.css'), 'utf8');
  const toolboxCss = fs.readFileSync(path.join(ROOT, 'toolbox.css'), 'utf8');
  assert.match(exploreCss, /--xp-muted:\s*#9b9b9b/);
  assert.match(toolboxCss, /\.xp-actions\s*\{[^}]*gap:\s*8px;[^}]*z-index:\s*1;/);
  assert.equal((generated.match(/class="xp-row"/g) || []).length, catalogue.length,
    'every catalogue entry remains a server-rendered row');
  assert.equal((generated.match(/class="xp-open" href="tool\//g) || []).length, catalogue.length,
    'every static row remains a direct tool link');
});
