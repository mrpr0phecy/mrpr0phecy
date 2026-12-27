'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('/tmp/tenv/node_modules/jsdom');

const cases = [
  ['macos-launchd-agent-plist-builder', { label: 'com.example.daily', program: '/usr/bin/true', interval: '3600' }, /<key>StartInterval<\/key><integer>3600<\/integer>/],
  ['macos-homebrew-bundle-planner', { formulae: 'git\nripgrep', casks: 'firefox' }, /brew "git".*cask "firefox"/s],
  ['macos-unified-log-predicate-builder', { process: 'Finder', subsystem: 'com.apple.finder', level: 'error' }, /process == "Finder".*messageType == "error"/s],
  ['macos-plist-conversion-command-planner', { action: 'json', file: 'Library/Preferences/a.plist' }, /plutil -convert json -o - 'Library\/Preferences\/a\.plist'/],
  ['macos-quarantine-gatekeeper-check-planner', { path: '/Applications/Example App.app' }, /xattr -p com\.apple\.quarantine[\s\S]*spctl --assess/],
  ['macos-sips-image-command-planner', { source: 'photo.jpg', width: '1600', dest: 'photo-small.jpg' }, /sips --resampleWidth 1600 'photo\.jpg' --out 'photo-small\.jpg'/],
  ['macos-open-command-builder', { target: 'https://example.com/a b', app: 'Safari' }, /open -a 'Safari' 'https:\/\/example\.com\/a b'/],
  ['macos-time-machine-status-guide', { status: 'Running = 1\nBackupPhase = Copying' }, /A backup appears to be running.*Phase: Copying/s],
  ['macos-keyboard-shortcut-notation-converter', { shortcut: '⌘⇧G' }, /Readable: Command \+ Shift \+ G.*Symbol form: ⌘⇧G/s],
  ['macos-codesign-verification-planner', { app: '/Applications/Demo.app' }, /codesign --verify --deep --strict.*spctl --assess/s],
];

function runCard(slug, values) {
  const dom = new JSDOM(fs.readFileSync(`cards/${slug}.html`, 'utf8'), { runScripts: 'outside-only' });
  const { window } = dom;
  const root = window.document.getElementById(`${slug}-root`);
  for (const [key, value] of Object.entries(values)) root.querySelector(`#${slug.replaceAll('-', '_')}_${key}`).value = value;
  window.eval(window.document.querySelector('script').textContent);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  root.querySelector('[data-run]').click();
  const result = root.querySelector('[data-out]').textContent;
  dom.window.close();
  return result;
}

for (const [slug, values, expected] of cases) {
  test(`${slug} creates an offline macOS command or guidance preview`, () => {
    assert.match(runCard(slug, values), expected);
  });
}
