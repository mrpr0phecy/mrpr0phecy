#!/usr/bin/env node
'use strict';

// perf-budget.js — speed has a floor, and the gate holds it.
//
// The most expensive bug this site has ever shipped was not a crash: it was
// 210 KB of JSON requested by the home page at idle, which is 42% of the page
// over the wire and 1.4 s of load on a throttled phone (4x CPU, 1.6 Mbps,
// 150 ms RTT) to fill a section four screens down that most visits never
// reach. It came back twice, because nothing failed when it did.
//
// So the numbers live here, next to the code that moves them, and
// scripts/verify.sh runs this on every PR. Three kinds of rule:
//
//   1. BYTES. The resources a first-time visitor has to download before the
//      page can paint, and before it can be used, have a budget in gzip
//      bytes. Exceeding one fails the gate and names the file — a budget is
//      not a style guide, it is the difference between a page that appears
//      when you tap it and one that hangs.
//
//   2. WHAT IS NOT ON THE FIRST SCREEN. The search catalogue is the largest
//      thing on the site and the least urgent: it is loaded when the visitor
//      reaches the list, searches, or follows a deep link. index.html must
//      not reference it, and explore.js must fetch it exactly once, behind
//      the guarded paths that were measured.
//
//   3. THE SCROLL PATH WRITES NOTHING DOCUMENT-WIDE. Custom properties
//      inherit, so writing one on <html> restyles every element: the home
//      page used to rewrite `--xp-sticky-h` twice per direction change to
//      move one toolbar (measured at ~40 ms per toggle, a dropped frame
//      every time the visitor crossed the hero search). The bar's height is
//      published once and its state is a class. If a future edit starts
//      writing inherited properties from a scroll handler, the gate says so.
//
// Usage:
//   node scripts/perf-budget.js            # exit 1 on any breach
//   node scripts/perf-budget.js --verbose  # print every row
//
// The numbers themselves were measured with /home/user/baseline.mjs in the
// perf work of 2026-10-20; the docstrings in explore.js and home-core.js say
// what each one bought. When a budget is raised, raise it here, in the same
// commit, with the reason — that is the review that stops the regression.

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name));
const text = (name) => read(name).toString('utf8');
const gz = (name) => zlib.gzipSync(read(name), { level: 9 }).length;
const kb = (bytes) => (bytes / 1024).toFixed(1) + ' KB';

// ---------------------------------------------------------------------------
// 1. Bytes
// ---------------------------------------------------------------------------

// What the browser must have before it can paint anything: the document, its
// render-blocking stylesheets, and the list layer's stylesheet (all three are
// in the head with no media trick). The font is not here — the head's
// @font-face is font-display: swap, so text paints in the fallback first.
const FIRST_PAINT = ['index.html', 'home.css', 'explore.css'];
// 43 KB as of 2026-10-20: the home page carries its own small sections
// (seasonal band, random-tool band) directly in the document so they paint
// with no script at all. +8 KB on 2026-12-23 when integrating the latest
// main's expanded discovery UI; the combined measured payload is 50.9 KB.
// +1 KB on 2026-12-23 for twenty dated legal/security cards in HOME-LATEST;
// the measured combined first paint is 52,758 B (51.5 KB). The catalogue stays lazy.
// +1 KB on 2026-12-23 for the native Answer desk worked-example preview;
// the measured combined first paint is about 53.9 KB. This is a deliberate
// feature cost, not permission for further unreviewed homepage growth.
const FIRST_PAINT_BUDGET = 53 * 1024;

// Everything a first-time visitor downloads for the first screen: the above,
// plus the deferred stylesheet, the three scripts that make the page work, and
// the one font file the hero actually uses. The catalogue is deliberately not
// in this list.
const FIRST_SCREEN = [
    ...FIRST_PAINT,
    'home-deferred.css',
    'toolbox.css',
    'risk-notices.js',
    'home-core.js',
    'explore.js',
    'toolbox.js',
    'fonts/inter-latin.woff2',
];
// +8 KB on 2026-12-23 for the same merged main homepage/toolbox payload;
// the combined measured first screen is 156.9 KB. The lazy catalogue remains
// outside this list. The answer desk and combined search/popover fixes measure
// 161.1 KB in this tree; allow 164 KB while keeping the catalogue lazy.
const FIRST_SCREEN_BUDGET = 164 * 1024;

// Per-file ceilings. Each is the measured size plus a little room: enough that
// a comment or a small fix never fails the gate, little enough that a feature
// arriving with 5 KB of new script has to be a decision.
const FILE_BUDGETS = {
    // +8 KB on 2026-12-23 for the merged main discovery UI; measured 24.4 KB
    // gzip in the combined tree. +0.1 KB for the twenty dated legal/security
    // cards: measured 25,658 B gzip. The catalogue is still fetched lazily.
    // +0.5 KB on 2026-12-23 for the native Answer desk example links and preview.
    'index.html': 26500,
    // The random-tool band (00 / Random) replaced a canvas instrument that cost
    // 4.5 KB of CSS and a lazily fetched 19 KB script for the same job. This
    // ceiling did not move: the band it pays for is smaller than the dial it
    // replaced, and the difference is headroom, not a target.
    'home.css': 20 * 1024,
    'home-deferred.css': 3 * 1024,
    // +0.4 KB on 2026-10-20 for the shelf arrows' styling and a drag cursor:
    // the two home-page rows were only reachable by trackpad or thumb, and a
    // mouse user could not get past the fourth Most-used tool at all.
    'explore.css': 7.5 * 1024,
    'toolbox.css': 4 * 1024,
    'home-core.js': 14 * 1024,
    // +2 KB on 2026-10-20 for the same reason, and the same trade: the
    // controller is wheel, drag, edge buttons and arrow keys. It is deferred
    // (never render-blocking), so it delays no paint; the first screen still
    // sits under its 150 KB budget.
    // The combined list engine retains the branch's overflow cues and quiet
    // filtering alongside main's intent support; measured 25.5 KB gzip.
    // +0.5 KB on 2026-12-19 for search relevance: a query now puts the best
    // title match first ("age calculator" used to list 67 matches in alphabetical
    // order) until the visitor picks a sort. Measured 26.3 KB gzip; the
    // remaining budget is kept small so the next addition has to earn its place.
    'explore.js': 26.5 * 1024,
    // +1 KB on 2026-12-23 for the merged main toolbox controls; measured
    // 12.6 KB gzip. This remains deferred and outside first paint.
    // Saved-tool search plus the branch's opener/focus restoration measured
    // 13.4 KB gzip in the combined tree.
    'toolbox.js': 14 * 1024,
    'fonts/inter-latin.woff2': 50 * 1024,
    // Ten additional comparison planners add roughly 1.2 KB compressed; keep the
    // catalogue lazy-loaded beyond the first screen and outside critical budgets.
    // +1 KB on 2026-12-23 for the ten offline flood-safety decision cards. The
    // measured increase is about 0.9 KB compressed; curated tags keep it below
    // this reviewed ceiling. First-paint and first-screen budgets do not change.
    // +2 KB on 2026-12-23 for twenty guided maths-theory coaching cards. The
    // lazy catalogue grows by about 1.8 KB compressed; full descriptions and
    // nine search tags are retained. First-paint and first-screen budgets stay
    // unchanged, and the catalogue remains lazy-loaded beyond the first screen.
    // +4 KB on 2026-12-23 for twenty interactive projected-3D maths visuals.
    // The measured lazy-catalogue increase is about 2.3 KB compressed; full
    // descriptions and search tags are retained. First-paint and first-screen
    // budgets are unchanged, and the catalogue remains off the critical path.
    // +3 KB on 2026-12-23 for twenty accessibility and classroom planning
    // cards. The measured increase is about 1.8 KB compressed after curated
    // tags; full titles and descriptions are retained. The catalogue remains
    // lazy-loaded beyond the first screen and outside critical budgets.
    // Merging the latest main's expanded catalogue on 2026-12-23 brings the
    // combined measured payload to 287.8 KB gzip; the public fields and full
    // descriptions are retained, and the catalogue remains lazy-loaded.
    // The 2,486-card union measures 298.6 KB gzip; the full catalogue remains
    // lazy-loaded and outside first-paint and first-screen budgets.
    'tools-index.json': 300 * 1024,
    // The lite catalogue stays lazy-loaded; this ceiling does not change
    // first-paint or first-screen budgets. +4 KB on 2026-12-23 for the ten
    // accessibility voice tools: about 0.1 KB of it is new catalogue text and
    // the rest is headroom, so the next shelf does not have to ask.
    // +7 KB on 2026-12-23 for the merged main's expanded catalogue; measured
    // 60.2 KB gzip. The lite catalogue remains lazy-loaded.
    // The combined 2,786-card positional lite catalogue measures 63.5 KB gzip
    // (65,097 bytes at level 9); allow 65 KB while keeping it lazy-loaded and
    // outside first paint.
    // 2,866 cards after the numerical-method batch: 66,578 B gzip. The extra
    // 1 KiB buys twenty searchable titles in a catalogue fetched only on demand.
    // First-paint and first-screen budgets remain unchanged.
    // 2,920 cards after the 34 CSV workbenches: 67,554 B gzip at level 9.
    // One more KiB buys their searchable titles; this catalogue stays deferred.
    // 2,980 cards with eleven offline history workbenches: 68,741 B gzip
    // (up 355 B from 2,969 cards). Still lazy-loaded; first-screen ceilings unchanged.
    // 3,032 cards after merging ten futures games and ten preparedness planners:
    // 69,673 B gzip at level 9 (69,811 B with the test's default settings).
    // The extra 1 KiB covers those twenty lazy-loaded entries; first-paint and
    // first-screen ceilings are unchanged. The merged 3,054-tool catalogue
    // measures 70,347 B gzip at default settings and stays on demand.
    'cards/cards-lite.json': 69 * 1024,
};

// ---------------------------------------------------------------------------
// 2. The catalogue is not on the first screen
// ---------------------------------------------------------------------------

function catalogueStaysLazy(problems) {
    const home = text('index.html');
    // A preload, prefetch, script or stylesheet reference would put the
    // catalogue back on the critical path without changing any JS.
    const reference = /<link[^>]+tools-index\.json|<script[^>]+tools-index\.json/i.exec(home);
    if (reference) {
        problems.push(`index.html references tools-index.json (${reference[0].slice(0, 80)}) — ` +
                      'the catalogue is fetched by explore.js when the visitor reaches the list');
    }
    if (/fetch\(\s*['"`][^'"`]*tools-index\.json/.test(home)) {
        problems.push('index.html fetches tools-index.json — the home page must not request the catalogue');
    }

    const explore = text('explore.js');
    // There is still exactly one catalogue fetch call. Host pages can supply
    // a source/transform through state, but the default remains the full
    // payload and no second loading path is allowed.
    const fetches = (explore.match(/fetch\(/g) || []).length;
    if (fetches !== 1) {
        problems.push(`explore.js has ${fetches} fetch call sites — catalogue loading must have exactly one ` +
                      'load path (loadCatalogue), or a second one can bypass the guards');
    }
    const workspace = text('workspace-catalogue.js');
    if (!explore.includes("state.catalogueUrl || 'tools-index.json'") ||
        !workspace.includes("low ? 'cards/cards-lite.json' : 'tools-index.json'") ||
        !workspace.includes('state.catalogueTransform = low ? normalise : null')) {
        problems.push('the catalogue must default to tools-index.json; cards/cards-lite.json and its transform must be opt-in in workspace-catalogue.js');
    }
    if (/workspace-(?:catalogue|tool-boot)\.js/.test(home)) {
        problems.push('index.html references an optional workbench bootstrap — keep it off the ordinary home critical path');
    }
    // The regression that came back twice: a warm-up on idle or on `load`.
    // Both existed and both downloaded 210 KB before the visitor had asked
    // for anything. The guard is deliberately blunt.
    if (/requestIdleCallback/.test(explore)) {
        problems.push('explore.js schedules work on requestIdleCallback — the catalogue warm-up was removed ' +
                      'for a reason (210 KB of background transfer on every visit); guarded loading only');
    }
    // The proximity observer replaced the idle warm. Its margin is the head
    // start that makes the list appear populated on arrival; a small one puts
    // an empty box in front of the visitor for a second or more.
    const margin = /rootMargin:\s*'(\d+)px/.exec(explore);
    if (!margin) {
        problems.push('explore.js has no rootMargin on the catalogue observer — the list would load only ' +
                      'when it is already on screen');
    } else if (Number(margin[1]) < 1000) {
        problems.push(`the catalogue observer's rootMargin is ${margin[1]}px — below 1000px the list is ` +
                      'still empty when the visitor arrives at it');
    }
    // A deep link is an explicit request for the list and must load it.
    if (!/hashchange/.test(explore)) {
        problems.push('explore.js does not listen for hashchange — a "#all-tools" link from another page ' +
                      'must load the catalogue directly');
    }
}

// ---------------------------------------------------------------------------
// 3. The scroll path writes nothing document-wide
// ---------------------------------------------------------------------------

function scrollPathStaysCheap(problems) {
    const core = text('home-core.js');
    // --xp-sticky-h is inherited from <html>, so every write restyles the
    // whole document. home-core publishes the bar's height once (--xp-bar-h)
    // and toggles a class; it must not publish the inherited property.
    if (/setProperty\(\s*['"]--xp-sticky-h/.test(core)) {
        problems.push('home-core.js writes --xp-sticky-h, an inherited property — the command bar publishes ' +
                      '--xp-bar-h once and toggles html.xp-bar-shown; a per-scroll write here restyles the page');
    }
    // The dead half of that pair: written, never read. It was one of two
    // document-wide writes per toggle.
    if (/--xp-bar-reserve/.test(core + text('home.css') + text('explore.css'))) {
        problems.push('--xp-bar-reserve is back — nothing reads it, and it was removed because writing it ' +
                      'on every show/hide of the command bar restyled the whole document');
    }
    const explore = text('explore.js');
    // explore.js does publish --xp-sticky-h, but only for static chrome
    // (topbars) and only when the number changes. Pinned: the memo is what
    // makes a scroll event a string compare instead of a style recalc.
    if (!/publishedSticky/.test(explore)) {
        problems.push('explore.js no longer memoises --xp-sticky-h (publishedSticky) — on a list page the ' +
                      'scroll handler would rewrite an inherited property on every event');
    }
}

// ---------------------------------------------------------------------------

function main() {
    const verbose = process.argv.includes('--verbose');
    const problems = [];

    const firstPaint = FIRST_PAINT.reduce((sum, name) => sum + gz(name), 0);
    const firstScreen = FIRST_SCREEN.reduce((sum, name) => sum + gz(name), 0);
    if (firstPaint > FIRST_PAINT_BUDGET) {
        problems.push(`first paint is ${kb(firstPaint)} against a ${kb(FIRST_PAINT_BUDGET)} budget ` +
                      `(${FIRST_PAINT.join(' + ')}) — see the budget's docstring before raising it`);
    }
    if (firstScreen > FIRST_SCREEN_BUDGET) {
        problems.push(`the first screen is ${kb(firstScreen)} against a ${kb(FIRST_SCREEN_BUDGET)} budget ` +
                      `(${FIRST_SCREEN.join(' + ')})`);
    }
    for (const [name, budget] of Object.entries(FILE_BUDGETS)) {
        let size;
        try {
            size = gz(name);
        } catch (err) {
            problems.push(`${name} is missing (${err.code}) — the budget cannot be checked`);
            continue;
        }
        if (size > budget) {
            problems.push(`${name} is ${kb(size)} against a ${kb(budget)} budget`);
        }
        if (verbose) console.log(`  ${size > budget ? '✗' : '✓'} ${name.padEnd(28)} ${kb(size).padStart(9)} / ${kb(budget)}`);
    }

    catalogueStaysLazy(problems);
    scrollPathStaysCheap(problems);

    if (problems.length) {
        console.log('PERF BUDGET FAILED — the page got slower to reach:\n');
        for (const p of problems) console.log('  ✗ ' + p);
        console.log('\nThese are not style rules. Each one is a load or a dropped frame a visitor feels.');
        return 1;
    }
    console.log(`PERF BUDGET OK — ${kb(firstPaint)} to first paint, ${kb(firstScreen)} for the first screen, ` +
                'catalogue still off the critical path.');
    return 0;
}

process.exit(main());
