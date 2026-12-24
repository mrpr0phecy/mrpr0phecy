'use strict';
// Behavioral coverage for the ten research-led cards added 2026-12-19.
// These tests execute the fragments, rather than checking only their markup.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');

const ROOT = path.join(__dirname, '..', '..');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); }
catch (_) { try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; } }
const skip = !JSDOM && 'jsdom is not installed (see AGENTS.md §2)';

function mount(slug) {
  const html = fs.readFileSync(path.join(ROOT, 'cards', slug + '.html'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
    runScripts: 'outside-only', pretendToBeVisual: true,
    url: 'https://www.themostusefulsiteintheworld.com/tool.html',
    beforeParse(window) { window.navigator.clipboard = { writeText: () => Promise.resolve() }; },
  });
  const { window } = dom, document = window.document;
  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  scripts.forEach(script => script.remove());
  const wrapper = document.createElement('div');
  while (parsed.body.firstChild) wrapper.appendChild(parsed.body.firstChild);
  document.getElementById('host').appendChild(wrapper);
  scripts.forEach(script => window.eval(script.textContent));
  // The production loader dispatches this after injecting a fragment. Cards
  // use the same initialization path, and dataset.ready prevents a double init.
  document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return {
    dom, window, document,
    $: id => document.getElementById(id),
    set(id, value) {
      const el = document.getElementById(id);
      el.value = String(value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    check(id, value) {
      const el = document.getElementById(id); el.checked = !!value;
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    submit(id) { document.getElementById(id).dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })); },
    click(id) { document.getElementById(id).click(); },
    text(id) { return document.getElementById(id).textContent; },
  };
}
function close(t) { t.dom.window.close(); }

test('hook lab creates five editable, audience-specific drafts and validates missing payoff', { skip }, () => {
  const t = mount('hook-lab');
  t.set('hook-lab-idea', 'a five-minute desk reset');
  t.set('hook-lab-audience', 'remote workers');
  t.set('hook-lab-payoff', 'they finish without losing their train of thought');
  t.set('hook-lab-style', 'question');
  t.submit('hook-lab-form');
  const out = t.text('hook-lab-output');
  assert.match(out, /What if a five-minute desk reset/);
  assert.equal((out.match(/^\d+\./gm) || []).length, 5);
  assert.match(out, /remote workers|train of thought/);
  t.set('hook-lab-payoff', ''); t.submit('hook-lab-form');
  assert.match(t.text('hook-lab-status'), /Enter the idea, audience and payoff/);
  close(t);
});

test('retention timeline finds the steepest consecutive drop and flags invalid ranges', { skip }, () => {
  const t = mount('retention-timeline');
  t.set('retention-timeline-data', '0,100\n5,80\n10,20\n20,70');
  t.set('retention-timeline-duration', 20); t.submit('retention-timeline-form');
  const out = t.text('retention-timeline-output');
  assert.match(out, /Steepest consecutive drop: 60 points from 5s \(80%\) to 10s \(20%\)/);
  assert.match(out, /Recovery\/rewatch points: 10s → 20s/);
  t.set('retention-timeline-data', '0,100\n30,20'); t.set('retention-timeline-duration', 20);
  t.submit('retention-timeline-form');
  assert.match(t.text('retention-timeline-status'), /cannot be after the video duration/);
  close(t);
});

test('loop ending planner produces the selected editorial recipe and requires both scenes', { skip }, () => {
  const t = mount('loop-worthy-ending');
  t.set('loop-worthy-ending-style', 'question'); t.submit('loop-worthy-ending-form');
  assert.match(t.text('loop-worthy-ending-output'), /End on the question or unresolved result/);
  assert.match(t.text('loop-worthy-ending-output'), /CHECK BEFORE EXPORT/);
  t.set('loop-worthy-ending-last-scene', ''); t.submit('loop-worthy-ending-form');
  assert.match(t.text('loop-worthy-ending-status'), /Describe both scenes/);
  close(t);
});

test('caption readability wraps cues, detects dense reading speed and exports WebVTT', { skip }, () => {
  const t = mount('caption-readability');
  t.set('caption-readability-input', '1\n00:00:00,000 --> 00:00:02,000\nThis caption contains far too many words for a comfortable two second reading window\n\n2\n00:00:02,000 --> 00:00:04,000\nShort and clear');
  t.set('caption-readability-format', 'vtt'); t.set('caption-readability-width', 24); t.set('caption-readability-cps', 10);
  t.submit('caption-readability-form');
  assert.match(t.text('caption-readability-output'), /dense: .*chars\/s/);
  assert.match(t.$('caption-readability-export').value, /^WEBVTT\n\n1\n00:00:00\.000 --> 00:00:02\.000/);
  assert.match(t.$('caption-readability-export').value, /\n.+\n.+/);
  t.set('caption-readability-input', '1\nnot-a-time --> 00:00:02,000\nBad'); t.submit('caption-readability-form');
  assert.match(t.text('caption-readability-status'), /Use HH:MM:SS,mmm timestamps/);
  close(t);
});

test('one-idea map creates a shot plan and does not select a generic introduction', { skip }, () => {
  const t = mount('one-idea-content-map');
  t.set('one-idea-content-map-source', 'Most people begin with a long introduction. Prepare your clothes the night before. This saves ten minutes and reduces rushing. Finish on the result, not a long sign-off.');
  t.set('one-idea-content-map-length', 20); t.submit('one-idea-content-map-form');
  const out = t.text('one-idea-content-map-output');
  assert.match(out, /SHOT PLAN/); assert.match(out, /Result first/); assert.match(out, /One step only/);
  assert.doesNotMatch(out, /Suggested core idea \(edit for accuracy\):\nMost people begin/);
  close(t);
});

test('admin handoff calculates weekly effort and exposes missing ownership', { skip }, () => {
  const t = mount('admin-handoff-pack');
  assert.match(t.text('admin-handoff-pack-output'), /estimated admin time: 85 minutes\/week/);
  t.set('admin-handoff-pack-rows', 'Invoice follow-up |  | billing spreadsheet | Weekly | 2026-12-21 | 45');
  t.submit('admin-handoff-pack-form');
  assert.match(t.text('admin-handoff-pack-output'), /assign a named owner/);
  t.set('admin-handoff-pack-rows', 'Invoice follow-up | Sam | billing spreadsheet | Weekly | 2026-02-31 | 45');
  t.submit('admin-handoff-pack-form');
  assert.match(t.text('admin-handoff-pack-status'), /real next due date/);
  close(t);
});

test('meeting decision log separates decisions from actions and rejects vague owners and deadlines', { skip }, () => {
  const t = mount('meeting-decision-log');
  assert.match(t.text('meeting-decision-log-output'), /“Team” is not a named owner/);
  assert.match(t.text('meeting-decision-log-output'), /replace “ASAP” with a real date/);
  t.set('meeting-decision-log-rows', 'Decision | Ship the smaller release |  |  | Approved\nAction | Email the team | Priya | 2026-12-21 | Confirm the release date');
  t.submit('meeting-decision-log-form');
  assert.match(t.text('meeting-decision-log-output'), /Every action has a named owner, a real date and context/);
  assert.match(t.text('meeting-decision-log-output'), /DECISIONS[\s\S]*Ship the smaller release/);
  close(t);
});

test('note context builder links repeated concepts and retains missing-context warnings', { skip }, () => {
  const t = mount('note-context-builder');
  t.set('note-context-builder-rows', 'Photosynthesis | Sunlight + chlorophyll | Plants convert light energy into chemical energy.\nRespiration | Mitochondria + glucose | Cells release usable energy from glucose.\nLight reactions |  | Light energy is captured in the thylakoid membrane.');
  t.submit('note-context-builder-form');
  const out = t.text('note-context-builder-output');
  assert.match(out, /Possible shared terms: .*energy/);
  assert.match(out, /Light reactions.*MISSING/s);
  assert.match(out, /REVIEW IN THREE PASSES/);
  close(t);
});

test('extension permission receipt treats broad access as a review signal, not a malware verdict', { skip }, () => {
  const t = mount('extension-permission-receipt');
  t.click('extension-permission-receipt-example');
  const out = t.text('extension-permission-receipt-output');
  assert.match(out, /all_urls/); assert.match(out, /Pause and ask whether each broad or sensitive request/);
  assert.match(out, /not a security scan/);
  t.set('extension-permission-receipt-source', 'javascript:alert(1)'); t.submit('extension-permission-receipt-form');
  assert.match(t.text('extension-permission-receipt-status'), /valid http\(s\)/);
  close(t);
});

test('shared file privacy check screens pasted text locally without echoing secrets', { skip }, () => {
  const t = mount('shared-file-privacy-check');
  const input = 'Email alex@example.com or +44 7700 900123. Visit https://example.com/private?token=demo123. Coordinates: 51.9225, -0.4543. api_key=supersecret123';
  t.set('shared-file-privacy-check-input', input); t.submit('shared-file-privacy-check-form');
  const out = t.text('shared-file-privacy-check-output');
  assert.match(out, /Email addresses: 1/); assert.match(out, /Possible phone numbers: 1/);
  assert.match(out, /URLs: 1/); assert.match(out, /Coordinate pairs: 1/); assert.match(out, /Possible credentials or tokens: 1/);
  assert.ok(!out.includes('alex@example.com'), 'the report masks the email instead of repeating it');
  assert.ok(!out.includes('supersecret123'), 'the report masks the token');
  assert.match(out, new RegExp('Size screened: ' + input.length + ' characters'));
  close(t);
});

test('shared file privacy check reads a chosen text file with FileReader and no network', { skip }, async () => {
  const t = mount('shared-file-privacy-check');
  const file = new t.window.File(['Contact sam@example.com'], 'notes.txt', { type: 'text/plain' });
  Object.defineProperty(t.$('shared-file-privacy-check-file'), 'files', { value: [file], configurable: true });
  t.$('shared-file-privacy-check-file').dispatchEvent(new t.window.Event('change', { bubbles: true }));
  for (let i = 0; i < 40 && t.$('shared-file-privacy-check-input').value !== 'Contact sam@example.com'; i++) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.equal(t.$('shared-file-privacy-check-input').value, 'Contact sam@example.com');
  assert.match(t.text('shared-file-privacy-check-output'), /Source: notes.txt/);
  assert.match(t.text('shared-file-privacy-check-output'), /Email addresses: 1/);
  close(t);
});
