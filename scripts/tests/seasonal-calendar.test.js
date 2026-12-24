'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const calendar = require('../../seasonal-calendar.json');
const home = fs.readFileSync('index.html', 'utf8');
const controller = fs.readFileSync('seasonal.js', 'utf8');

test('annual calendar has a bounded Christmas Eve tracker and full Christmas Day window', () => {
  assert.equal(calendar.timezone, 'visitor-local');
  const tracker = calendar.events.find(event => event.id === 'santa-evening');
  const christmas = calendar.events.find(event => event.id === 'christmas-day');
  assert.equal(tracker.start, '12-24T17:00');
  assert.equal(tracker.end, '12-25T00:00');
  assert.equal(christmas.start, '12-25T00:00');
  assert.equal(christmas.end, '12-26T00:00');
});

test('seasonal tracker is hidden in static markup and labels its route simulated', () => {
  assert.match(home, /data-seasonal-tracker hidden/);
  assert.match(home, /simulated seasonal experience|simulated seasonal/i);
  assert.match(controller, /seasonal-calendar\.json/);
  assert.match(controller, /fail closed/i);
  assert.match(controller, /Midnight countdown/);
  assert.match(home, /tool\/xmas-gift-budget\.html/);
  assert.match(home, /tool\/christmas-dinner-oven-tetris\.html/);
  assert.match(home, /tool\/christmas-family-bingo-card\.html/);
  for (const route of ['tool/xmas-gift-budget.html', 'tool/christmas-dinner-oven-tetris.html', 'tool/christmas-family-bingo-card.html']) {
    assert.equal(fs.existsSync(route), true, `${route} should be a shipped seasonal destination`);
  }
});
