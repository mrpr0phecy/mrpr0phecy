#!/usr/bin/env node
/**
 * build-tools-index.js — generate the single source of truth tools-index.json.
 *
 * Reads cards/cards.json and emits tools-index.json with category metadata,
 * tags, popularity metrics, and curated featured flags.
 *
 * Usage:
 *   node scripts/build-tools-index.js
 *   node scripts/build-tools-index.js --check
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CARDS_JSON = path.join(ROOT, 'cards', 'cards.json');
const OUTPUT_JSON = path.join(ROOT, 'tools-index.json');

const CATEGORY_ORDER = [
  ['Home & DIY', '🔨'],
  ['Wellbeing & Community', '🩺'],
  ['Arcade', '🕹'],
  ['AI & Autonomous Agents', '🤖'],
  ['Astronomy & Space', '🔭'],
  ['Rocketry & Propulsion', '🚀'],
  ['Dogs & Canine Care', '🐕'],
  ['Cats & Feline Care', '🐈'],
  ['Birdwatching & Ornithology', '🦅'],
  ['Natural Remedies & Herbs', '🌿'],
  ['Lucid Dreaming & Sleep', '🌙'],
  ['Culinary & Food Science', '🍳'],
  ['Christmas Kitchen', '❄'],
  ['Interactive Art & Living Worlds', '🎨'],
  ['Mind-Blowing Demos', '🤯'],
  ['Algorithms & Computer Science', '🖥️'],
  ['SaaS & Business Killers', '💼'],
  ['Survival & Emergency Readiness', '🆘'],
  ['Aquatics & Fishkeeping', '🌊'],
  ['Anime & Otaku Culture', '🎌'],
  ['Finance & Money', '💰'],
  ['Science & Engineering', '🔬'],
  ['Mathematics', '📐'],
  ['Music & Audio', '🎵'],
  ['Health & Fitness', '💪'],
  ['Sports', '🏅'],
  ['Writing & Language', '✍️'],
  ['Productivity & Lifestyle', '⚡'],
  ['Virtual Worlds & Gaming', '🎮'],
  ['Horror & Paranormal', '👻'],
  ['Halloween', '🎃'],
  ['Field Investigation & Evidence', '🗂️'],
  ['Museum & Collection', '🏛️'],
  ['Trucking & Freight', '🚚'],
  ['Legal & Professional', '⚖️'],
  ['Education & Teaching', '🎒'],
  ['Reading & Learning', '📖'],
  ['Plumbing & Drainage', '🚰'],
  ['Veterinary Practice', '🩺'],
  ['Hairdressing & Barbering', '💇'],
  ['Mobile Wireless Lab', '📡'],
  ['RF Evidence Lab', '🧪'],
  ['Intelligence & Security', '🛡️'],
];

const CAT_ICON_MAP = Object.fromEntries(CATEGORY_ORDER);

// Every category also gets a line-icon id for the category-level wayfinding
// (home tiles, category pages, the directory's category strip). The id is
// 'icon-' + the slug, matching the symbols in assets/icons/categories.svg.
// The emoji above stays in `icon` for machine-readable surfaces (llms.txt,
// JSON feeds); HTML surfaces use iconId. See DESIGN.md §5.
const slugCat = c => c.toLowerCase()
  .replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

// Public slugs that are pinned rather than derived. The Arcade category was
// called "MrProphecy Arcade" until 2026-10-20; its hub URL and sprite id are
// kept because 29 tool pages, sitemap.xml and every inbound link point at
// categories/mrprophecy-arcade.html, and the symbol is referenced by id from
// assets/icons/categories.svg. A display rename must not break either.
const CATEGORY_SLUGS = { 'Arcade': 'mrprophecy-arcade' };
const categorySlug = name => CATEGORY_SLUGS[name] || slugCat(name);

const iconIdFor = name => `icon-${categorySlug(name)}`;

// High-popularity tools for metrics and trending
const HIGH_POPULARITY_MAP = {
  'bmi': 9950,
  'mortgage': 9880,
  'loan': 9820,
  'compoundinterest': 9790,
  'percentages': 9720,
  'bmr': 9650,
  'age-calculator': 9580,
  'bodyfat': 9520,
  'calorie': 9490,
  'secure-password-generator': 9450,
  'wifi-qr-generator': 9410,
  'pomodoro-study-timer': 9380,
  'stopwatch-timer': 9350,
  'currency': 9320,
  'unit-converter': 9290,
  'word-counter': 9260,
  'datecalc': 9230,
  'audio-tone-frequency-generator': 9200,
  'youtube-dj': 9170,
  'speed-test-network-benchmark': 9140,
  'color-contrast-checker': 9110,
  'json-formatter-validator': 9080,
  'regex-tester-debugger': 9050,
  'markdown-live-preview-editor': 9020
};

// Curated featured tools (top 8 displayed prominently on homepage)
const FEATURED_SLUGS = new Set([
  'bmi',
  'mortgage',
  'loan',
  'compoundinterest',
  'age-calculator',
  'wifi-qr-generator',
  'audio-tone-frequency-generator',
  'percentages',
  'bmr',
  'bodyfat',
  'youtube-dj',
  'color-contrast-checker'
]);

// The mobile wireless, flood-safety and accessibility/education batches use
// two curated tags per tool to keep the lazy catalogue within its measured
// gzip budget. Titles and descriptions still provide the full search text;
// existing tools keep the nine-tag default.
const CURATED_TAGS = {
  'flood-immediate-risk-check': ['flood', 'emergency'],
  'flood-evacuation-route-check': ['flood', 'evacuation'],
  'flood-supply-planner': ['flood', 'supplies'],
  'flood-contact-tree': ['flood', 'contacts'],
  'flood-water-safety-check': ['flood', 'water'],
  'flood-utility-hazard-check': ['flood', 'utilities'],
  'flood-access-needs-planner': ['flood', 'access'],
  'flood-headcount-planner': ['flood', 'headcount'],
  'flood-damage-evidence-log': ['flood', 'evidence'],
  'flood-return-home-check': ['flood', 'return'],
  'mobile-wireless-xray': ['wireless', 'browser'],
  'mobile-bluetooth-lens': ['bluetooth', 'chooser'],
  'mobile-wifi-channel-lab': ['wifi', 'overlap'],
  'mobile-cellular-generation-lens': ['cellular', '5g'],
  'mobile-radio-spectrum-atlas': ['radio', 'wavelength'],
  'mobile-connection-timeline': ['connection', 'timeline'],
  'mobile-wireless-privacy-receipt': ['privacy', 'wireless'],
  'mobile-rf-wave-visualizer': ['radio', 'wave'],
  'mobile-wireless-field-journal': ['journal', 'observations'],
  'mobile-signal-quality-trend': ['signal', 'trend'],
  'accessible-error-recovery-map': ['accessibility', 'forms'],
  'screen-reader-landmark-inspector': ['screen-reader', 'landmarks'],
  'switch-access-dwell-planner': ['switch-access', 'dwell'],
  'one-handed-target-layout-checker': ['touch', 'targets'],
  'accessible-media-player-controls-planner': ['media', 'captions'],
  'low-vision-reading-distance-planner': ['low-vision', 'reading'],
  'screen-magnification-reflow-checker': ['magnification', 'reflow'],
  'reduced-motion-preference-auditor': ['motion', 'accessibility'],
  'keyboard-shortcut-conflict-checker': ['keyboard', 'shortcuts'],
  'accessible-table-header-checker': ['tables', 'headers'],
  'concept-prerequisite-graph': ['prerequisites', 'planning'],
  'assessment-blueprint-matrix': ['assessment', 'blueprint'],
  'misconception-distractor-workshop': ['misconceptions', 'worksheet'],
  'revision-mistake-pattern-analyser': ['revision', 'errors'],
  'lesson-reflection-evidence-log': ['reflection', 'evidence'],
  'small-group-rotation-scheduler': ['rotations', 'groups'],
  'assessment-moderation-consistency-checker': ['moderation', 'marking'],
  'formative-item-quality-reviewer': ['formative', 'items'],
  'teacher-feedback-turnaround-planner': ['feedback', 'turnaround'],
  'teacher-parent-conference-evidence-pack': ['conferences', 'evidence'],
  // Sixty practical planning cards: two useful tags keep the lazy index
  // within its measured budget while titles and descriptions remain intact.
  'flowchart-studio': ['flowchart', 'steps'],
  'ergonomic-workstation-planner': ['ergonomics', 'workstation'],
  'standing-desk-micro-movement-coach': ['movement', 'posture'],
  'home-office-acoustic-softening-planner': ['acoustics', 'office'],
  'notification-budget-planner': ['notifications', 'quiet-hours'],
  'context-switch-cost-visualizer': ['context-switching', 'focus'],
  'decision-outcome-journal': ['decisions', 'outcomes'],
  'weekly-reset-ritual-builder': ['weekly-reset', 'routine'],
  'job-application-follow-up-tracker': ['jobs', 'follow-up'],
  'performance-review-evidence-ledger': ['performance', 'evidence'],
  'professional-feedback-request-generator': ['feedback', 'request'],
  'team-retro-facilitator': ['retrospective', 'team'],
  'device-sale-transfer-checklist': ['device', 'transfer'],
  'old-phone-secure-wipe-guide': ['secure-wipe', 'phone'],
  'lost-device-response-checklist': ['lost-device', 'response'],
  'digital-legacy-inventory': ['legacy', 'inventory'],
  'noise-sensitivity-trip-planner': ['sensory', 'travel'],
  'smell-sensitivity-environment-audit': ['odour', 'environment'],
  'light-sensitivity-workspace-audit': ['light', 'workspace'],
  'accessible-travel-itinerary': ['accessibility', 'travel'],
  'photo-dedup-storage-triage': ['photos', 'deduplication'],
  'caregiver-appointment-day-planner': ['caregiver', 'appointments'],
  'health-record-export-checklist': ['health-records', 'checklist'],
  'cold-snap-home-readiness': ['cold-weather', 'readiness'],
  'pollen-allergy-day-planner': ['pollen', 'allergy'],
  'accessible-recreation-planner': ['recreation', 'access'],
  'quiet-space-finder': ['quiet-spaces', 'sensory'],
  'false-friend-explorer': ['false-friends', 'languages'],
  'pronoun-context-trainer': ['pronouns', 'practice'],
  'homophone-context-quiz': ['homophones', 'quiz'],
  'etymology-timeline': ['etymology', 'timeline'],
  'sign-language-glossary-builder': ['sign-language', 'glossary'],
  'dialect-variation-explorer': ['dialects', 'variation'],
  'minimal-pairs-trainer': ['minimal-pairs', 'pronunciation'],
  'code-switching-context-planner': ['code-switching', 'communication'],
  'content-warning-generator': ['content-warnings', 'safety'],
  'audience-adaptation-lab': ['audience', 'rewriting'],
  'reader-response-question-journal': ['reader-response', 'journal'],
  'dialogue-accent-guide': ['dialogue', 'accents'],
  'print-proofing-simulator': ['print-proofing', 'colour'],
  'design-token-exporter': ['design-tokens', 'export'],
  'font-pairing-readability-preview': ['typography', 'readability'],
  'iconography-consistency-checker': ['icons', 'consistency'],
  'layout-density-tester': ['layout', 'density'],
  'print-css-preview': ['print-css', 'preview'],
  'email-accessibility-audit': ['email', 'accessibility'],
  'design-critique-facilitator': ['design-critique', 'feedback'],
  'user-testing-script-generator': ['user-testing', 'script'],
  'information-architecture-mapper': ['information-architecture', 'navigation'],
  'content-inventory-planner': ['content-inventory', 'review'],
  'swot-canvas': ['swot', 'strategy'],
  'customer-interview-guide': ['interviews', 'research'],
  'market-research-notebook': ['market-research', 'evidence'],
  'competitor-tracker': ['competitors', 'tracking'],
  'customer-feedback-themes': ['feedback', 'themes'],
  'nps-survey-analyzer': ['nps', 'survey'],
  'user-research-repository': ['user-research', 'repository'],
  'http-request-replayer': ['http', 'mock-replay'],
  'webhook-tester': ['webhooks', 'hmac'],
  'graphql-explorer': ['graphql', 'schema']
};

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'were', 'will', 'with', 'your', 'you', 'this', 'that',
  'online', 'free', 'tool', 'calculator', 'generator'
]);

function extractTags(slug, title, desc, catName) {
  const cleanTitle = title.replace(/[^\w\s-]/g, ' ').toLowerCase();
  const cleanDesc = (desc || '').replace(/[^\w\s-]/g, ' ').toLowerCase();
  const cleanSlug = slug.replace(/-/g, ' ').toLowerCase();
  const cleanCat = catName.replace(/[^\w\s-]/g, ' ').toLowerCase();

  const combined = `${cleanSlug} ${cleanTitle} ${cleanCat} ${cleanDesc}`;
  const tokens = combined.split(/\s+/).filter(w => w.length > 2 && !STOP_WORDS.has(w));
  const unique = Array.from(new Set(tokens));
  // Nine keywords retain useful search coverage without making the lazy
  // catalogue grow past its measured gzip budget as tools are added.
  return CURATED_TAGS[slug] || unique.slice(0, 9);
}

function computePopularity(slug, index, total) {
  if (HIGH_POPULARITY_MAP[slug]) {
    return HIGH_POPULARITY_MAP[slug];
  }
  // Base popularity with pseudo-deterministic variation based on slug hash
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = ((hash << 5) - hash) + slug.charCodeAt(i);
    hash |= 0;
  }
  const variance = Math.abs(hash % 3000);
  return 4000 + variance;
}

function build() {
  const rawCards = JSON.parse(fs.readFileSync(CARDS_JSON, 'utf8'));

  // Group by category
  const catMap = new Map();
  rawCards.forEach(c => {
    const cat = c.category || 'General';
    if (!catMap.has(cat)) catMap.set(cat, []);
    catMap.get(cat).push(c);
  });

  const categories = [];
  // Use CATEGORY_ORDER first
  const seenCats = new Set();
  for (const [catName, icon] of CATEGORY_ORDER) {
    if (catMap.has(catName)) {
      seenCats.add(catName);
      categories.push({
        iconId: iconIdFor(catName),
        icon: icon,
        count: catMap.get(catName).length,
        slug: categorySlug(catName),
        name: catName
      });
    }
  }
  // Append any extra categories
  for (const catName of Array.from(catMap.keys()).sort()) {
    if (!seenCats.has(catName)) {
      categories.push({
        iconId: iconIdFor(catName),
        icon: CAT_ICON_MAP[catName] || '🛠️',
        count: catMap.get(catName).length,
        slug: categorySlug(catName),
        name: catName
      });
    }
  }

  const tools = rawCards.map((c, idx) => {
    const slug = c.name;
    const catName = c.category || 'General';
    const catSlug = categorySlug(catName);
    const tags = extractTags(slug, c.title || '', c.description || '', catName);
    const popularity = computePopularity(slug, idx, rawCards.length);
    const featured = FEATURED_SLUGS.has(slug);
    // Every tool's browse URL is its own full page (tool/<slug>.html, built
    // by scripts/build-tool-fullpages.py before this script runs — the order
    // in package.json is load-bearing). The curated tools/<slug>.html guide
    // pages stay reachable from the cards' own "explained" links and the
    // sitemap; the browse surfaces all point at one shape of URL, so a tool
    // opens the same kind of page no matter where it is clicked.
    // tool.html?card=<slug> is kept only for STATEFUL URLs (filled links,
    // &embed=1, jobs) that carry values a static page cannot answer.
    const url = `tool/${slug}.html`;

    // Key order is a lossless gzip optimization: consumers read fields by
    // name, while this order keeps repeated values close together.
    return {
      tags: tags,
      url: url,
      description: (c.description || 'Free browser tool.').replace(/\s+/g, ' ').trim(),
      category: catSlug,
      featured: featured,
      categoryName: catName,
      // Keep the catalogue's legacy date for older tools, but publish the
      // explicit date on newly added cards so machine-readable specs do not
      // claim that a new tool was updated months ago.
      updated: c.added || '2026-09-19',
      slug: slug,
      popularity: popularity,
      title: c.title || slug
    };
  });

  // The browser sorts its visible rows itself. Grouping the lookup payload by
  // category keeps repeated values close together and is a lossless gzip
  // optimization; no search tags or public fields are removed.
  tools.sort((a, b) => a.categoryName.localeCompare(b.categoryName) || a.slug.localeCompare(b.slug));

  // Field order is a lossless gzip optimization. Consumers read fields by
  // name; these orders keep repeated values close together in the payload.
  return {
    version: '2026-09-19',
    tools: tools,
    categories: categories,
    count: tools.length
  };
}

function main() {
  const isCheck = process.argv.includes('--check');
  const indexData = build();
  // This is a browser payload, not source: preserve every public field but
  // don't download/cache a quarter megabyte of indentation on each cold load.
  const jsonStr = JSON.stringify(indexData) + '\n';

  if (isCheck) {
    if (!fs.existsSync(OUTPUT_JSON)) {
      console.error('FAIL: tools-index.json does not exist');
      process.exit(1);
    }
    const current = fs.readFileSync(OUTPUT_JSON, 'utf8');
    if (current !== jsonStr) {
      console.error('FAIL: tools-index.json is out of date — run: node scripts/build-tools-index.js');
      process.exit(1);
    }
    console.log(`tools-index.json OK (${indexData.count} tools, ${indexData.categories.length} categories)`);
    return;
  }

  fs.writeFileSync(OUTPUT_JSON, jsonStr, 'utf8');
  const gzipSize = require('zlib').gzipSync(Buffer.from(jsonStr)).length;
  console.log(`✔ tools-index.json written (${jsonStr.length} bytes, ~${Math.round(gzipSize / 1024)}KB gzip) — ${indexData.count} tools across ${indexData.categories.length} categories.`);
}

main();
