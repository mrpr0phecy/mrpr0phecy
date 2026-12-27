'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('monetization keeps contribution optional and makes payment caveats clear', () => {
  const donate = read('donate.html');
  assert.match(donate, /One-off through PayPal/);
  assert.match(donate, /PayPal may\s+apply transaction or currency-conversion fees/);
  assert.match(donate, /whether you give anything or not/);
});

test('sponsor page uses current catalogue scale and preserves privacy rules', () => {
  const sponsor = read('sponsor.html');
  const catalogue = JSON.parse(read('cards/cards.json'));
  const categories = new Set(catalogue.map(card => card.category));
  assert.match(sponsor, new RegExp(`<b>${categories.size}<\\/b><span>Categories<\\/span>`));
  assert.doesNotMatch(sponsor, /all 98 Finance|all 40 Music/);
  assert.match(sponsor, /No third-party scripts/);
  assert.match(sponsor, /No pixels or beacons/);
  assert.match(sponsor, /Always labelled/);
});

test('support panel uses a direct, low-pressure sponsorship path without stale promises', () => {
  const home = read('index.html');
  assert.match(home, /class="xp-sponsor"/);
  assert.match(home, /<a href="sponsor\.html">Sponsor this list/);
  assert.doesNotMatch(home, /Your Legacy Tool|Built first, in 1-2 weeks|Support:<\/strong> Fixes and updates for 12 months|Usage Reporting/);
  assert.doesNotMatch(home, /premiumDetails|premiumSponsorship/);
});

test('radio copy invites intentional listening, never watch-hour farming', () => {
  const radio = read('radio.html');
  assert.match(radio, /press play when you’re ready/);
  assert.doesNotMatch(radio, /leave this tab open|generates watch hours|watch time/i);
  const income = read('INCOME.md');
  assert.match(income, /must never be designed, described, or promoted as a way to\s+manufacture YPP eligibility/);
  assert.match(income, /authentic user intent/);
});

test('income policy specifies disclosures, net-return measurement and no data sale', () => {
  const plan = read('docs/ETHICAL-INCOME-PLAN.md');
  for (const text of ['Ad” or “Advert”','net income per hour','visitor data','PayPal UK merchant fees','90-day experiment']) {
    assert.ok(plan.includes(text), `missing income-policy detail: ${text}`);
  }
  assert.match(plan, /public tools stay free/);
  assert.match(plan, /Never use fake scarcity/);
});
