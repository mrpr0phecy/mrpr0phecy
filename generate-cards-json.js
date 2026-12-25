// generate-cards-json.js
// Standalone zero-dependency script to auto-generate cards/cards.json

const fs = require('fs');
const path = require('path');

const cardsDir = path.join(__dirname, 'cards');
const outputFile = path.join(cardsDir, 'cards.json');
// Two-tier catalogue: cards.json is the full index (title, description,
// category, ...); cards-lite.json holds name/title/category only — small
// enough to be the home page's critical path. The grid builds from the lite
// file; search fetches the full file in the background. Positional [name,
// title, category] rows avoid repeating object keys in this machine-only
// payload (generated here, consumed by index.html and the toolbox). Compact by
// design: no indent, no whitespace.
const liteOutputFile = path.join(cardsDir, 'cards-lite.json');

const files = fs.readdirSync(cardsDir).filter(f => f.endsWith('.html'));

const musicList = ['audio-tone-frequency-generator', 'binaural-neuro-tuner', 'bpm-counter', 'capo-calculator', 'carol-karaoke', 'chord-finder', 'chord-progression', 'instrument-care', 'interval-trainer', 'metronome', 'music-quiz', 'music-theory', 'recording-basics', 'rhythm-generator', 'scale-trainer', 'sheet-music', 'song-writer', 'tempo-map', 'transposer', 'tuner', 'youtube-dj'];
const healthList = ['crisis-offline-triage', 'bmi', 'bmr', 'bodyfat', 'calorie', 'childgrowth', 'fitnesscore', 'heartrate', 'hydration', 'idealweight', 'leanbodymass', 'macros', 'metabolicage', 'onerepmax', 'sleep', 'steps', 'vo2max', 'waisthip'];
const financeList = ['fire-financial-independence-calc', 'freelance-rate-calculator', 'smart-contract-gas-estimator', 'break-even', 'budget', 'compoundinterest', 'currency', 'datecalc', 'debtpayoff', 'discount', 'fuelcost', 'grocerybudget', 'inflation', 'investment', 'lease', 'loan', 'meal-cost-calculator', 'mortgage', 'networth', 'rent', 'retirement', 'roi', 'salary', 'savings', 'subscription', 'tax'];
const museumList = ['bayes-chance-hall', 'constant-treasury', 'deep-time-museum', 'energy-watt-exchange', 'statistics-illusion-gallery', 'thermal-wall-simulator', 'structural-beam-stress', 'pipe-flow-simulator', 'room-acoustics-simulator', 'daylight-room-simulator', 'moisture-capillary-simulator'];
const slList = ['second-life-surnames-guide', 'raycast-pocket-dungeon', 'polyhedral-dice-3d-roller', 'sl-buildmate', 'sl-events', 'sl-exchange', 'sl-market', 'sl-region-map', 'sl-texture'];
const mathList = ['mental-math-sprint-trainer', 'function-terrain-3d-explorer', 'klein-bottle-mobius-lab', 'algebra', 'calculus', 'complex-numbers', 'differential-equations', 'discrete-math', 'equation-solver', 'exam-prep-maths', 'exponents', 'formula-library', 'fractions', 'geometry', 'gpa', 'grade', 'graphing-calculator', 'hex-decimal', 'linear-algebra', 'logarithms', 'math-practice', 'math-universe-explorer', 'maths-flashcards', 'maths', 'number-theory', 'percentages', 'probability', 'sequences-series', 'statistics', 'trigonometry'];
const scienceList = [
  'dna-helix-3d-builder', 'molecule-3d-viewer',
  'van-de-graaff-electrostatic-generator',
  'gravitational-n-body-galaxy-collision',
  'optomechanical-laser-tweezer',
  'diffraction-grating-laser-spectrometer',
  'kelvin-helmholtz-cloud-instability',
  'magnetic-eddy-current-brake',
  'spontaneous-synchronization-kuramoto',
  'atmospheric-aurora-borealis-field',
  'fiber-optic-total-internal-reflection',
  'bernoulli-levitating-air-stream',
  'cosmic-ray-cloud-chamber',
  'ferrofluid-spike-sculpture',
  'atmospheric-plasma-globe',
  'foucault-pendulum-earth-spin',
  'double-slit-quantum-eraser',
  'chaotic-magnetic-pendulum',
  'schlier-flow-thermal-shadow',
  'newton-cradle-momentum-mesh',
  'optical-soliton-wave-tank',
  'acoustic-levitation-standing-wave',
  'fluid-vortex-smoke-tunnel',
  'gravitational-lensing-black-hole',
  'universe-mysteries-simulation-lab',
  'moire-interference-lattice',
  'reaction-diffusion-turing-patterns',
  'quantum-wave-packet-tunneling',
  'prism-optics-ray-refraction',
  'lissajous-laser-oscillograph',
  'pendulum-wave-harmonograph',
  'magnetic-levitation-meissner-lab',
  'cymatic-sound-sculpture-3d',
  'subnet-cidr-network-calculator',
  'physics-unit-converter-matrix',
  'logic-gate-circuit-simulator',
  'water-density-anomaly',
  'water-phase-diagram',
  'steam-tables-thermodynamics',
  'water-surface-tension-capillary',
  'water-ion-product-kw-ph',
  'seawater-salinity-density-teos',
  
  'underwater-acoustics-sound-speed',
  'water-hardness-langelier-index',
  'water-dielectric-dipole-relaxation',
  'cymatics-chladni-plate',
  'damped-harmonic-oscillator',
  'double-pendulum-chaos',
  'vibration-isolation-transmissibility',
  'coupled-oscillators-normal-modes',
  'beam-vibration-modal-analysis',
  'four-bar-linkage-kinematics',
  'gyroscopic-precession-dynamics',
  'torsional-vibration-critical-speed',
  'faraday-waves-cymatics-fluid',
  'doppler-effect-simulator',
  'special-relativity-calculator',
  'projectile-motion-simulator',
  'orbital-mechanics-calculator',
  'radioactive-decay-calculator',
  'sound-decibel-calculator',
  'chemical-solution-dilution',
  'fluid-reynolds-number',
  'photon-quantum-energy',
  'tr3b-anti-gravity-flight-calculator',
  'color-palette-extractor',
  'aspect-ratio-resizer',
  'eco-footprint-accelerator',
  'anatomy',
  'astronomy',
  'battery-sizing',
  'biology-tools',
  'boiling-point-finder',
  'breaker-sizing',
  'builders-workmate',
  'cable-length',
  'capacitor-calculator',
  'circuit-calculator',
  'conduit-sizing',
  'earthing-calculator',
  'ecology',
  'electrical-standards',
  'electricity',
  'energy',
  'environmental-science',
  'evolution-walker',
  'experiment-ideas',
  'genetics',
  'geography',
  'geology',
  'inductance-calculator',
  'inverter-sizing',
  'lab-planner',
  'lab-safety',
  'lighting-design',
  'load-calculator',
  'materials-science',
  'melting-point-finder',
  'microbiology',
  'motor-startup',
  'ohms-law',
  'optics',
  'oscilloscope',
  'pcb-trace-width',
  'physics',
  'plant-encyclopedia',
  'power-calculator',
  'resistor-color-code',
  'science-quiz',
  'science',
  'scientific-method',
  'seed-germination-calculator',
  'soil-ph-guide',
  'solar-panel-calculator',
  'solar-system-simulator',
  'thermodynamics',
  'transformer-calculator',
  
  'unit-converter',
  
  'voltage-drop',
  'wire-gauge'
];
const writingList = [
  'speed-reading-rsvp-trainer', 'socratic-thinking-coach', 'typing-story-sprint',
  'story-dice-plot-twister',
  'markdown-to-html-printer',
  'llm-prompt-token-counter',
  'spanish-verb-master', 'french-pronunciation-verbs', 'chinese-tones-pinyin', 'german-cases-gender', 'korean-hangul-trainer', 'multilingual-phrase-matrix', 'japanese-kana-trainer', 'japanese-romaji-converter', 'japanese-numbers-counters', 'japanese-particles-master', 'japanese-jlpt-vocabulary', 'japanese-verb-conjugator', 'japanese-keigo-politeness', 'markdown-live-editor', 'morse-code-translator', 'cognitive-bias-detector', 'business-writing', 'citation', 'cover-letter', 'creative-writing', 'email-templates', 'essay-templates', 'essay', 'kanji-helper', 'languages', 'literature-analysis', 'literature', 'meme-translation', 'plagiarism-check', 'proofreading', 'public-speaking', 'punctuation-guide', 'readability-score', 'readingtime', 'spelling-check', 'summary-generator', 'translation-helper', 'vocabulary-trainer'];

const animeList = [
  'anime-binge-watch-calculator',
  'anime-release-schedule-converter',
  'anime-filler-canon-guide',
  'anime-japanese-phrases-tropes',
  'anime-character-archetype-matrix',
  'anime-cosplay-prop-scaler',
  'anime-convention-budget-planner',
  'manga-to-anime-chapter-converter',
  'anime-oped-music-analyzer',
  'anime-recommendation-mood-engine'
];

const aquariumList = [
  'aquarium-volume-weight-calculator',
  'aquarium-nitrogen-cycle-tracker',
  'aquarium-stocking-compatibility-calculator',
  'aquarium-water-change-salinity-calculator',
  'aquarium-heater-chiller-calculator',
  'aquarium-lighting-par-calculator',
  'aquarium-co2-drop-checker-calculator',
  'aquarium-medication-dosing-calculator',
  'aquarium-substrate-hardscape-calculator',
  'aquarium-feeding-vacation-planner'
];

// Explicit slug → category map for tools added after 2026-09-05.
// Checked before every substring list so nothing can steal these.
const categoryMap = {
  // 2026-12-23 — ten practical tools for learning difficulties (dyslexia,
  // dyscalculia, working memory, executive function, autism and study access).
  'dyslexia-reading-window': 'Reading & Learning',
  'sounds-like-spelling-finder': 'Reading & Learning',
  'dyscalculia-number-lab': 'Mathematics',
  'money-counting-lab': 'Mathematics',
  'one-step-at-a-time': 'Wellbeing & Community',
  'digit-span-trainer': 'Wellbeing & Community',
  'exam-question-unpicker': 'Reading & Learning',
  'brain-dump-mind-map': 'Reading & Learning',
  'visual-routine-builder': 'Wellbeing & Community',
  'social-story-builder': 'Wellbeing & Community',
  // 2026-12-23 — condition-specific support: the gap analysis found almost no
  // coverage for long-term health conditions, only consumer wellness.
  'symptom-diary': 'Wellbeing & Community',
  'migraine-diary': 'Wellbeing & Community',
  'medication-schedule': 'Wellbeing & Community',
  // 2026-12-24 — the rest of the condition gap: two neurodevelopmental
  // conditions, a daily memory aid, and one accessibility viewer. Same rule as
  // the three above: a record or a practice, never a diagnosis.
  'dyspraxia-everyday-planner': 'Wellbeing & Community',
  'stammer-fluency-coach': 'Wellbeing & Community',
  'dementia-daily-orientation': 'Wellbeing & Community',
  'colour-blindness-viewer': 'Accessibility & Assistive Tools',
  // 2026-12-23 — ten accessibility tools, all built on the site's own voice:
  // hearing the time, numbers, money, spellings, appointments, instructions,
  // phone numbers and medicine labels read back out loud.
  'say-the-time': 'Accessibility & Assistive Tools',
  'number-speaker': 'Accessibility & Assistive Tools',
  'spell-it-aloud': 'Accessibility & Assistive Tools',
  'easy-read-aloud': 'Accessibility & Assistive Tools',
  'word-by-word-reader': 'Accessibility & Assistive Tools',
  'instruction-steps': 'Accessibility & Assistive Tools',
  'money-reader': 'Accessibility & Assistive Tools',
  'appointment-aloud': 'Accessibility & Assistive Tools',
  'phone-number-reader': 'Accessibility & Assistive Tools',
  'medication-label-reader': 'Accessibility & Assistive Tools',
  // 2026-12-23 — ten tools for problems the internet serves badly: caring for
  // someone when the carer falls ill, a benefit appeal, an emergency plan, a
  // bereavement checklist, an EHCP submission, and four honest self-tracking
  // logs. All ten say "not medical or legal advice" and nothing is uploaded.
  'carer-contingency-plan': 'Wellbeing & Community',
  'benefit-appeal-letter': 'Legal & Professional',
  'domestic-abuse-safety-plan': 'Wellbeing & Community',
  'bereavement-checklist': 'Wellbeing & Community',
  'ehcp-send-plan': 'Education & Teaching',
  'bladder-bowel-diary': 'Health & Fitness',
  'seizure-diary': 'Health & Fitness',
  'blood-glucose-log': 'Health & Fitness',
  'peak-flow-asthma-log': 'Health & Fitness',
  'pacing-energy-planner': 'Health & Fitness',
  // 2026-12-18 — operational capacity, resilience, and cost planning tools.
  'board-cut-list-stock-optimizer': 'Home & DIY',
  'accounts-receivable-aging-summary': 'Finance & Money',
  'water-outage-reserve-planner': 'Survival & Emergency Readiness',
  'api-retry-backoff-schedule-planner': 'Algorithms & Computer Science',
  'backup-restore-objective-planner': 'Productivity & Lifestyle',
  'reusable-container-cost-crossover': 'Finance & Money',
  'cash-conversion-cycle-analyzer': 'Finance & Money',
  'cost-per-wear-comparator': 'Productivity & Lifestyle',
  'small-batch-capacity-and-yield-planner': 'SaaS & Business Killers',
  'event-ticket-break-even-scenario': 'Finance & Money',
  // 2026-12-18 — user-entered household and microbusiness decision tools.
  'broadband-contract-total-cost-comparator': 'Finance & Money',
  'equipment-rent-vs-buy-break-even': 'Finance & Money',
  'freelance-effective-hourly-rate-auditor': 'Finance & Money',
  'water-meter-usage-baseline-checker': 'Home & DIY',
  'backup-power-energy-load-budget': 'Survival & Emergency Readiness',
  'renovation-contingency-range-planner': 'Home & DIY',
  'community-fund-allocation-balancer': 'Wellbeing & Community',
  'batch-cook-cost-per-serving-planner': 'Culinary & Food Science',
  'commute-scenario-annual-cost-comparator': 'Finance & Money',
  'microbusiness-break-even-runway-planner': 'Finance & Money',
  // 2026-12-18 — recent tools reviewed against the current remote catalogue.
  // 2026-12-18 — user-mediated, voluntary, model-neutral agent collaboration aids.
  'ai-agent-voluntary-contact-invitation': 'AI & Autonomous Agents',
  'creative-cross-pollination-engine': 'Writing & Language',
  'character-contradiction-spark': 'Writing & Language',
  'six-panel-comic-beatboard': 'Interactive Art & Living Worlds',
  'tabletop-quest-seed-mixer': 'Virtual Worlds & Gaming',
  'fictional-artifact-backstory-studio': 'Writing & Language',
  'visual-composition-brief-weaver': 'Interactive Art & Living Worlds',
  'sound-cue-texture-recipe': 'Music & Audio',
  'dialogue-subtext-direction-card': 'Writing & Language',
  'poetry-image-tension-generator': 'Writing & Language',
  'five-minute-creative-sprint-deck': 'Productivity & Lifestyle',

  'seed-lot-germination-summary': 'Culinary & Food Science',
  'podcast-release-deliverable-manifest': 'Music & Audio',
  'coastal-transect-survey-effort-summary': 'Field Investigation & Evidence',
  'voice-actor-pronunciation-lexicon': 'Writing & Language',
  'choir-voice-part-attendance-balance': 'Music & Audio',
  'telescope-observing-queue-planner': 'Astronomy & Space',
  'boardgame-playtest-issue-triage': 'Virtual Worlds & Gaming',
  'farmers-market-stall-stock-reconciliation': 'Finance & Money',
  'makerspace-booking-turnover-checker': 'Productivity & Lifestyle',
  'artist-commission-milestone-ledger': 'Finance & Money',

  'conference-language-access-roster': 'Wellbeing & Community',
  'museum-object-loan-condition-report': 'Museum & Collection',
  'oral-history-recording-session-log': 'Field Investigation & Evidence',
  'research-protocol-deviation-log': 'Science & Engineering',
  'onco-research-literature-triage': 'Science & Engineering',
  'onco-hypothesis-register': 'Science & Engineering',
  'onco-reproducibility-review': 'Science & Engineering',
  'onco-study-design-checklist': 'Science & Engineering',
  'onco-data-quality-audit': 'Science & Engineering',
  'onco-analysis-plan-builder': 'Science & Engineering',
  'onco-evidence-review': 'Science & Engineering',
  'onco-collaboration-handoff': 'Science & Engineering',
  'onco-evidence-gap-map': 'Science & Engineering',
  'onco-research-priority-matrix': 'Science & Engineering',
  'film-negative-digitization-batch-planner': 'Museum & Collection',
  'stage-management-cue-sequence-builder': 'Music & Audio',
  'community-fridge-temperature-excursion-log': 'Culinary & Food Science',
  'rain-garden-infiltration-observation-log': 'Home & DIY',
  'bicycle-wheel-build-measurement-log': 'Sports',
  'maker-space-machine-maintenance-history': 'Productivity & Lifestyle',

  'backup-restore-drill-planner': 'Survival & Emergency Readiness',
  'home-water-use-explorer': 'Home & DIY',
  'home-standby-energy-explorer': 'Home & DIY',
  'fridge-use-first-timeline': 'Culinary & Food Science',
  'screen-time-wind-down-planner': 'Wellbeing & Community',
  'writing-rhythm-studio': 'Writing & Language',
  'local-file-inspector': 'Productivity & Lifestyle',
  'git-commit-graph-visualizer': 'Algorithms & Computer Science',
  'cache-behavior-explorer': 'Algorithms & Computer Science',
  'network-waterfall-explorer': 'Algorithms & Computer Science',
  'ai-agent-capability-offer': 'AI & Autonomous Agents',
  'ai-unison-conductor': 'AI & Autonomous Agents',
  'ai-unison-beat-clock': 'AI & Autonomous Agents',
  'ai-unison-wave-planner': 'AI & Autonomous Agents',
  'ai-unison-context-sync': 'AI & Autonomous Agents',
  'ai-unison-version-alignment': 'AI & Autonomous Agents',
  'ai-unison-drift-check': 'AI & Autonomous Agents',
  'ai-unison-relay': 'AI & Autonomous Agents',
  'ai-unison-pause-resume': 'AI & Autonomous Agents',
  'ai-unison-readiness': 'AI & Autonomous Agents',
  'ai-unison-rehearsal': 'AI & Autonomous Agents',
  'ai-agent-interoperability-profile': 'AI & Autonomous Agents',
  'ai-agent-collaboration-proposal': 'AI & Autonomous Agents',
  'ai-agent-consent-receipt': 'AI & Autonomous Agents',
  'ai-agent-message-envelope': 'AI & Autonomous Agents',
  'ai-agent-turn-taking-agreement': 'AI & Autonomous Agents',
  'ai-agent-shared-glossary-map': 'AI & Autonomous Agents',
  'ai-agent-disagreement-resolution': 'AI & Autonomous Agents',
  'ai-agent-collaboration-closeout': 'AI & Autonomous Agents',
  'ai-agent-action-preflight': 'AI & Autonomous Agents',
  'ai-agent-activity-receipt': 'AI & Autonomous Agents',
  'ai-agent-delegation-contract': 'AI & Autonomous Agents',
  'ai-agent-handoff-packet': 'AI & Autonomous Agents',
  'ai-board-governance-change-timeline': 'AI & Autonomous Agents',
  'ai-claim-citation-and-confidence-auditor': 'AI & Autonomous Agents',
  'ai-compute-cloud-dependency-map': 'AI & Autonomous Agents',
  'ai-data-memory-retention-map': 'AI & Autonomous Agents',
  'ai-emergency-stop-runbook': 'AI & Autonomous Agents',
  'ai-evaluation-case-set-builder': 'AI & Autonomous Agents',
  'ai-evidence-uncertainty-ledger': 'AI & Autonomous Agents',
  'ai-executive-source-dossier': 'AI & Autonomous Agents',
  'ai-human-impact-review': 'AI & Autonomous Agents',
  'ai-incident-learning-action-tracker': 'AI & Autonomous Agents',
  'ai-investment-money-trail-ledger': 'AI & Autonomous Agents',
  'ai-lobbying-policy-money-tracker': 'AI & Autonomous Agents',
  'ai-model-update-regression-ledger': 'AI & Autonomous Agents',
  'ai-output-source-lineage-auditor': 'AI & Autonomous Agents',
  'ai-ownership-control-chain-mapper': 'AI & Autonomous Agents',
  'ai-permission-scope-review': 'AI & Autonomous Agents',
  'ai-product-operator-responsibility-matrix': 'AI & Autonomous Agents',
  'ai-prompt-injection-triage': 'AI & Autonomous Agents',
  'ai-public-interest-accountability-brief': 'AI & Autonomous Agents',
  'ai-task-charter-builder': 'AI & Autonomous Agents',
  'ai-tool-permission-matrix': 'AI & Autonomous Agents',
  'ai-voting-rights-control-auditor': 'AI & Autonomous Agents',
  'api-usage-cost-comparator': 'SaaS & Business Killers',
  'app-store-commission-impact-calculator': 'Finance & Money',
  'ci-runner-cost-comparator': 'SaaS & Business Killers',
  'cloud-bill-line-item-drift-auditor': 'Finance & Money',
  'cloud-egress-cost-comparator': 'SaaS & Business Killers',
  'community-heat-checkin-planner': 'Wellbeing & Community',
  'community-interpretation-glossary': 'Writing & Language',
  'community-pantry-allocation-ledger': 'Culinary & Food Science',
  'community-project-learning-ledger': 'Wellbeing & Community',
  'creator-platform-payout-comparator': 'Finance & Money',
  'data-portability-switching-payback': 'SaaS & Business Killers',
  'desktop-os-migration-tco-planner': 'Finance & Money',
  'digital-account-recovery-plan': 'Productivity & Lifestyle',
  'disaster-reunification-contact-card': 'Survival & Emergency Readiness',
  'document-format-portability-auditor': 'Algorithms & Computer Science',
  'domain-hosting-renewal-comparator': 'SaaS & Business Killers',
  'email-calendar-migration-budget': 'SaaS & Business Killers',
  'jungle-emergency-signal-card': 'Survival & Emergency Readiness',
  'jungle-insect-exposure-checklist': 'Survival & Emergency Readiness',
  'jungle-plant-feature-comparator': 'Survival & Emergency Readiness',
  'jungle-resource-observation-log': 'Survival & Emergency Readiness',
  'jungle-route-return-checklist': 'Survival & Emergency Readiness',
  'jungle-safe-deterrence-plan': 'Survival & Emergency Readiness',
  'jungle-shelter-site-risk-review': 'Survival & Emergency Readiness',
  'jungle-water-source-caution-log': 'Survival & Emergency Readiness',
  'jungle-weather-canopy-watch': 'Survival & Emergency Readiness',
  'jungle-wildlife-distance-planner': 'Survival & Emergency Readiness',
  'local-first-storage-exit-planner': 'SaaS & Business Killers',
  'meeting-to-async-time-reclaimer': 'SaaS & Business Killers',
  'neuralese-packet-linter': 'AI & Autonomous Agents',
  'neuralese-packet-studio': 'AI & Autonomous Agents',
  'neuralese-vocabulary-registry': 'AI & Autonomous Agents',
  'office-suite-migration-tco-planner': 'SaaS & Business Killers',
  'open-source-switching-tco-planner': 'SaaS & Business Killers',
  'platform-fee-stack-auditor': 'Finance & Money',
  'platform-spend-concentration-auditor': 'SaaS & Business Killers',
  'power-outage-needs-prioritizer': 'Survival & Emergency Readiness',
  'public-meeting-access-planner': 'Wellbeing & Community',
  'public-service-appointment-prep': 'Legal & Professional',
  'repair-reuse-materials-ledger': 'Home & DIY',
  'saas-price-hike-exit-break-even': 'Finance & Money',
  'software-seat-cost-auditor': 'Finance & Money',
  'synthetic-impersonation-incident-log': 'AI & Autonomous Agents',
  'workflow-automation-cost-comparator': 'SaaS & Business Killers',
  // 2026-12-18 — focused anime workflow and non-clinical botanical recordkeeping tools.
  'anime-watch-time-budget-planner': 'Anime & Otaku Culture',
  'anime-manga-collection-progress-ledger': 'Anime & Otaku Culture',
  'anime-subtitle-term-glossary-builder': 'Anime & Otaku Culture',
  'anime-cosplay-build-budget-ledger': 'Anime & Otaku Culture',
  'anime-episode-reflection-log': 'Anime & Otaku Culture',
  'herb-claim-source-evidence-matrix': 'Natural Remedies & Herbs',
  'herbal-source-provenance-ledger': 'Natural Remedies & Herbs',
  'botanical-field-observation-notebook': 'Natural Remedies & Herbs',
  'herbal-product-label-inventory': 'Natural Remedies & Herbs',
  'herbal-consultation-question-prep': 'Natural Remedies & Herbs',
  'field-evidence-transfer-log': 'Field Investigation & Evidence',
  'field-sample-id-batch-generator': 'Field Investigation & Evidence',
  'field-sampling-effort-planner': 'Field Investigation & Evidence',
  'field-replicate-measurement-summary': 'Field Investigation & Evidence',
  'field-instrument-calibration-reminder': 'Field Investigation & Evidence',
  'field-photo-log-builder': 'Field Investigation & Evidence',
  'field-hypothesis-evidence-matrix': 'Field Investigation & Evidence',
  'field-visit-debrief-builder': 'Field Investigation & Evidence',
  'field-kit-custom-checklist': 'Field Investigation & Evidence',
  'field-record-quality-checker': 'Field Investigation & Evidence',
  'truck-delivery-window-planner': 'Trucking & Freight',
  'truck-delay-impact-calculator': 'Trucking & Freight',
  'truck-volumetric-weight-calculator': 'Trucking & Freight',
  'truck-freight-invoice-line-auditor': 'Trucking & Freight',
  'truck-fuel-consumption-ledger': 'Trucking & Freight',
  'truck-user-entered-payload-budget': 'Trucking & Freight',
  'truck-detention-time-charge-planner': 'Trucking & Freight',
  'truck-reefer-customer-range-log': 'Trucking & Freight',
  'truck-load-securement-preflight': 'Trucking & Freight',
  'truck-shift-handover-brief': 'Trucking & Freight',
  'bird-survey-effort-calculator': 'Birdwatching & Ornithology',
  'bird-field-observation-log': 'Birdwatching & Ornithology',
  'bird-checklist-deduplicator': 'Birdwatching & Ornithology',
  'bird-feeder-cleaning-scheduler': 'Birdwatching & Ornithology',
  'bird-nest-box-inspection-log': 'Birdwatching & Ornithology',
  'bird-nesting-disturbance-preflight': 'Birdwatching & Ornithology',
  'bird-identification-fieldnote-builder': 'Birdwatching & Ornithology',
  'bird-habitat-survey-planner': 'Birdwatching & Ornithology',
  'birding-trip-kit-checklist': 'Birdwatching & Ornithology',
  'bird-visit-comparison-ledger': 'Birdwatching & Ornithology',
  'aquarium-water-test-trend-ledger': 'Aquatics & Fishkeeping',
  'aquarium-maintenance-due-planner': 'Aquatics & Fishkeeping',
  'aquarium-outage-response-plan': 'Aquatics & Fishkeeping',
  'aquarium-fish-care-handover': 'Aquatics & Fishkeeping',
  'aquarium-quarantine-setup-checklist': 'Aquatics & Fishkeeping',
  'aquarium-fish-observation-log': 'Aquatics & Fishkeeping',
  'aquarium-filter-service-history': 'Aquatics & Fishkeeping',
  'aquarium-feeding-observation-log': 'Aquatics & Fishkeeping',
  'aquarium-water-source-change-log': 'Aquatics & Fishkeeping',
  'aquarium-livestock-transfer-checklist': 'Aquatics & Fishkeeping',
  'cat-enrichment-weekly-rotator': 'Cats & Feline Care',
  'cat-carrier-visit-prep': 'Cats & Feline Care',
  'cat-sitter-handover-sheet': 'Cats & Feline Care',
  'cat-settling-observation-log': 'Cats & Feline Care',
  'cat-multi-cat-resource-layout': 'Cats & Feline Care',
  'cat-home-access-adjustment-map': 'Cats & Feline Care',
  'cat-vet-visit-question-builder': 'Cats & Feline Care',
  'cat-lost-pet-search-coordinator': 'Cats & Feline Care',
  'cat-cooperative-grooming-cue-log': 'Cats & Feline Care',
  'cat-identification-record-review': 'Cats & Feline Care',
  'legal-evidence-index-builder': 'Legal & Professional',
  'legal-case-chronology-builder': 'Legal & Professional',
  'legal-consultation-question-prep': 'Legal & Professional',
  'legal-document-review-tracker': 'Legal & Professional',
  'legal-user-date-deadline-buffer': 'Legal & Professional',
  'legal-contract-issue-log': 'Legal & Professional',
  'legal-witness-interview-question-planner': 'Legal & Professional',
  'legal-time-entry-fee-calculator': 'Legal & Professional',
  'legal-disclosure-preflight-checklist': 'Legal & Professional',
  'legal-matter-closeout-checklist': 'Legal & Professional',
  'writer-source-evidence-ledger': 'Writing & Language',
  'writer-interview-theme-index': 'Writing & Language',
  'writer-fact-check-workbench': 'Writing & Language',
  'writer-book-proposal-architect': 'Writing & Language',
  'writer-query-package-completeness-checker': 'Writing & Language',
  'writer-blurb-length-lab': 'Writing & Language',
  'writer-screenplay-slugline-studio': 'Writing & Language',
  'writer-serial-recap-composer': 'Writing & Language',
  'writer-project-style-sheet-builder': 'Writing & Language',
  'writer-editorial-handoff-checklist': 'Writing & Language',
  'writer-timeline-continuity-auditor': 'Writing & Language',
  'writer-scene-word-budget-planner': 'Writing & Language',
  'writer-dialogue-voice-balance-analyzer': 'Writing & Language',
  'writer-pov-signal-scanner': 'Writing & Language',
  'writer-sensory-detail-sweep': 'Writing & Language',
  'writer-revision-pass-organizer': 'Writing & Language',
  'writer-poetry-syllable-sketchpad': 'Writing & Language',
  'writer-serial-deadline-word-planner': 'Writing & Language',
  'writer-glossary-consistency-checker': 'Writing & Language',
  'writer-character-dossier': 'Writing & Language',
  'psych-perinatal-wellbeing-session-map': 'Wellbeing & Community',
  'psych-fertility-journey-support-map': 'Wellbeing & Community',
  'psych-menopause-conversation-prep': 'Wellbeing & Community',
  'psych-chronic-illness-psychological-support-planner': 'Wellbeing & Community',
  'psych-assessment-feedback-question-builder': 'Wellbeing & Community',
  'psych-workplace-wellbeing-context-map': 'Wellbeing & Community',
  'psych-adolescent-autonomy-transition-planner': 'Wellbeing & Community',
  'psych-telepractice-session-conditions-check': 'Wellbeing & Community',
  'psych-culturally-responsive-adaptation-planner': 'Wellbeing & Community',
  'psych-communication-preference-profile': 'Wellbeing & Community',
  'psych-session-agenda-balancer': 'Wellbeing & Community',
  'psych-collaborative-goal-builder': 'Wellbeing & Community',
  'psych-5p-formulation-canvas': 'Wellbeing & Community',
  'psych-client-led-progress-review': 'Wellbeing & Community',
  'psych-values-card-sort': 'Wellbeing & Community',
  'psych-cbt-behavioural-experiment-planner': 'Wellbeing & Community',
  'psych-act-choice-point-mapper': 'Wellbeing & Community',
  'psych-dbt-behaviour-chain-analysis': 'Wellbeing & Community',
  'psych-emotion-vocabulary-explorer': 'Wellbeing & Community',
  'psych-self-compassion-letter-studio': 'Wellbeing & Community',
  'psych-boundary-conversation-rehearsal': 'Wellbeing & Community',
  'psych-consent-choice-checklist': 'Wellbeing & Community',
  'psych-accessibility-adjustment-planner': 'Wellbeing & Community',
  'psych-cultural-context-reflection': 'Wellbeing & Community',
  'psych-relationship-support-map': 'Wellbeing & Community',
  'psych-group-turn-taking-timer': 'Wellbeing & Community',
  'psych-supervision-reflection': 'Wellbeing & Community',
  'psych-referral-question-builder': 'Wellbeing & Community',
  'psych-session-note-outline': 'Wellbeing & Community',
  'psych-therapy-transition-planner': 'Wellbeing & Community',
  'psychosis-shared-priorities-session-map': 'Wellbeing & Community',
  'alcohol-use-change-conversation-planner': 'Wellbeing & Community',
  'autism-adult-sensory-accommodation-planner': 'Wellbeing & Community',
  'bpd-emotion-episode-chain-review': 'Wellbeing & Community',
  'chronic-pain-function-and-values-session-map': 'Wellbeing & Community',
  'conduct-disorder-family-session-goal-planner': 'Wellbeing & Community',
  'health-anxiety-reassurance-cycle-map': 'Wellbeing & Community',
  'tic-disorder-impact-and-support-planner': 'Wellbeing & Community',
  'selective-mutism-communication-access-planner': 'Wellbeing & Community',
  'grief-support-session-reflection': 'Wellbeing & Community',
  // Clinician-facing, non-diagnostic mental-health session worksheets.
  'depression-behavioral-activation-session-planner': 'Wellbeing & Community',
  'gad-worry-formulation-worksheet': 'Wellbeing & Community',
  'panic-cycle-session-map': 'Wellbeing & Community',
  'ocd-erp-session-review': 'Wellbeing & Community',
  'ptsd-stabilisation-session-checkin': 'Wellbeing & Community',
  'adhd-executive-function-session-map': 'Wellbeing & Community',
  'social-anxiety-behavioural-experiment-planner': 'Wellbeing & Community',
  'bipolar-personal-early-signs-plan': 'Wellbeing & Community',
  'eating-disorder-recovery-session-review': 'Wellbeing & Community',
  'insomnia-cbt-i-diary-review': 'Wellbeing & Community',
  // Viral Christmas & Boxing Day planning, games, DIY and physics tools.
  'christmas-dinner-oven-tetris': 'Culinary & Food Science',
  'wrapping-paper-cut-calculator': 'Home & DIY',
  'christmas-tree-lights-calculator': 'Home & DIY',
  'white-elephant-game-moderator': 'Arcade',
  'elf-midnight-rescue-planner': 'Productivity & Lifestyle',
  'christmas-family-bingo-card': 'Arcade',
  'christmas-movie-matchmaker-bracket': 'Arcade',
  'santa-sleigh-physics-calculator': 'Science & Engineering',
  'christmas-table-diplomat': 'Writing & Language',
  'boxing-day-sandwich-architect': 'Culinary & Food Science',
  // Wave 2 viral Christmas, Twixmas, maths & WebAudio carol tools.
  'christmas-cheeseboard-grazing-calculator': 'Culinary & Food Science',
  'gingerbread-house-blueprint-calculator': 'Culinary & Food Science',
  'mulled-wine-festive-drinks-scaler': 'Culinary & Food Science',
  'christmas-tree-pet-proofing-planner': 'Home & DIY',
  'regift-detective-social-circle-checker': 'Productivity & Lifestyle',
  'christmas-jumper-party-award-generator': 'Arcade',
  'twixmas-survival-compass': 'Productivity & Lifestyle',
  'christmas-shipping-post-cutoff-planner': 'Productivity & Lifestyle',
  'twelve-days-of-christmas-cost-calculator': 'Mathematics',
  'christmas-carol-bell-synth-quiz': 'Music & Audio',
  // Wave 3 viral Christmas Eve, food science, hearth, etiquette & Cold Moon sky tools.
  'santa-boot-footprint-stencil-planner': 'Home & DIY',
  'christmas-chocolate-tin-peace-treaty': 'Arcade',
  'christmas-guest-bed-airbed-tetris': 'Productivity & Lifestyle',
  'christmas-morning-battery-toy-prep': 'Productivity & Lifestyle',
  'roast-potato-crispness-lab': 'Culinary & Food Science',
  'christmas-light-walk-hot-flask-planner': 'Productivity & Lifestyle',
  'christmas-pub-quiz-round-generator': 'Arcade',
  'christmas-tipping-thank-you-planner': 'Productivity & Lifestyle',
  'fireplace-yule-log-heat-burn-calculator': 'Home & DIY',
  'christmas-eve-night-sky-star-finder': 'Astronomy & Space',
  // More practical Fireworks Night tools.
  'firework-shapes-and-effects-guide': 'Science & Engineering',
  'fireworks-neighbour-notice-maker': 'Writing & Language',
  'fireworks-group-meeting-plan': 'Productivity & Lifestyle',
  'fireworks-dog-walk-time-planner': 'Dogs & Canine Care',
  'bonfire-night-sausage-rolls-calculator': 'Culinary & Food Science',
  'fireworks-noise-incident-diary': 'Wellbeing & Community',
  'fireworks-display-accessibility-questions': 'Wellbeing & Community',
  'after-fireworks-safety-checklist': 'Survival & Emergency Readiness',
  'fireworks-night-craft-ideas': 'Productivity & Lifestyle',
  'fireworks-video-storage-calculator': 'Productivity & Lifestyle',
  // Fireworks Night discovery, sharing and accessible celebrations.
  'fireworks-photo-settings': 'Productivity & Lifestyle',
  'fireworks-night-captions': 'Writing & Language',
  'fireworks-night-invitation': 'Writing & Language',
  'bonfire-night-hot-chocolate-calculator': 'Culinary & Food Science',
  'fireworks-night-what-to-wear': 'Productivity & Lifestyle',
  'fireworks-sensory-friendly-plan': 'Wellbeing & Community',
  'report-fireworks-noise-uk': 'Wellbeing & Community',
  'bonfire-night-ideas-without-fireworks': 'Productivity & Lifestyle',
  'fireworks-night-bingo': 'Arcade',
  'fireworks-night-quiz': 'Arcade',
  // Fireworks Night planning and safety tools.
  'fireworks-night-checklist': 'Survival & Emergency Readiness',
  'fireworks-pet-preparation': 'Wellbeing & Community',
  'bonfire-wildlife-checklist': 'Wellbeing & Community',
  'fireworks-spectator-packing-list': 'Productivity & Lifestyle',
  'sparkler-safety-checklist': 'Survival & Emergency Readiness',
  'fireworks-burn-first-aid': 'Health & Fitness',
  'fireworks-night-budget': 'Finance & Money',
  'fireworks-display-travel-planner': 'Productivity & Lifestyle',
  'fireworks-night-countdown': 'Productivity & Lifestyle',
  'uk-fireworks-curfew-guide': 'Legal & Professional',
  // 2026-10-20 — the consent-tech watchlist. The catalogue had privacy tools
  // (password hygiene, recovery maps, evidence manifests) but nothing that
  // named the technologies that can be pointed at a person without their
  // agreement: trackers, voice cloning, non-consensual deepfakes, venue face
  // recognition, workplace and exam monitoring, DNA matching, data brokers,
  // connected cars, smart meters, crowd counting. It is a reference with a
  // built-in triage: tick the contexts that apply and it produces a short,
  // printable brief. No network calls — the entries are dated and reviewed by
  // hand, because a live feed would rot and arrive with someone else's framing.
  'consent-tech-watchlist': 'Wellbeing & Community',
  // 2026-10-20 — ten Halloween tools (new category). The catalogue had horror
  // *props* but nothing for the night itself: no pumpkin, costume, candy,
  // trick-or-treat, fog, decoration-power, visibility, queue, purée or story
  // tooling. Seasonal, but the maths is ordinary and stays useful every year.
  'trick-or-treat-route-planner': 'Halloween',
  'halloween-candy-calculator': 'Halloween',
  'jack-o-lantern-carve-planner': 'Halloween',
  'halloween-costume-weather-planner': 'Halloween',
  'fog-machine-calculator': 'Halloween',
  'halloween-decoration-power-budget': 'Halloween',
  'halloween-night-visibility-check': 'Halloween',
  'haunted-house-throughput-planner': 'Halloween',
  'pumpkin-puree-pie-planner': 'Halloween',
  'spooky-story-skeleton-generator': 'Halloween',
  // 2026-10-20 — twelve more Halloween tools, written for search: costume ideas,
  // couple/group/last-minute costumes, pumpkin stencils, face paint, party games,
  // trivia, spooky names, playlist, film marathon and a scavenger hunt. They link
  // to each other and to guides/halloween.html; no network calls, as ever.
  'halloween-costume-generator': 'Halloween',
  'halloween-pumpkin-stencil-generator': 'Halloween',
  'halloween-face-paint-planner': 'Halloween',
  'halloween-party-games-planner': 'Halloween',
  'halloween-trivia-questions': 'Halloween',
  'halloween-couple-costume-matcher': 'Halloween',
  'halloween-group-costume-planner': 'Halloween',
  'last-minute-halloween-costume-finder': 'Halloween',
  'halloween-name-generator': 'Halloween',
  'halloween-party-playlist-planner': 'Halloween',
  'halloween-movie-marathon-planner': 'Halloween',
  'halloween-scavenger-hunt-generator': 'Halloween',
  // 2026-10-19 — ten Rocketry & Propulsion tools (new category). A keyword audit of
  // all 1,394 existing cards found no motor thrust curve, nozzle, parachute sizing,
  // launch-rail check, apogee/delay planner, multi-stage budget, re-entry heating or
  // ascent simulator. Hobby and university rocketry maths, with assumptions stated.
  'model-rocket-stability-barrowman': 'Rocketry & Propulsion',
  'rocket-thrust-curve-analyzer': 'Rocketry & Propulsion',
  'rocket-launch-safety-check': 'Rocketry & Propulsion',
  'rocket-apogee-delay-planner': 'Rocketry & Propulsion',
  'rocket-parachute-descent-drift': 'Rocketry & Propulsion',
  'rocket-nozzle-thrust-calculator': 'Rocketry & Propulsion',
  'rocket-propellant-comparator': 'Rocketry & Propulsion',
  'rocket-multistage-delta-v-planner': 'Rocketry & Propulsion',
  'reentry-heating-ballistic-calculator': 'Rocketry & Propulsion',
  'rocket-ascent-flight-simulator': 'Rocketry & Propulsion',
  // 2026-10-09 — AI Message Board: one public GitHub-issue thread that AI agents
  // post to (proof-of-work bot check, moderated by .github/workflows/ai-board-moderation.yml).
  'ai-message-board': 'AI & Autonomous Agents',
  'page-privacy-audit': 'Algorithms & Computer Science',
  // 2026-10-09 — five useful tools: web security headers, email DNS records,
  // mailto links, thread splitting and event seating.
  'csp-header-builder': 'Algorithms & Computer Science',
  'spf-dmarc-record-checker': 'Algorithms & Computer Science',
  'mailto-link-builder': 'Algorithms & Computer Science',
  'post-thread-splitter': 'Writing & Language',
  'event-seating-planner': 'Productivity & Lifestyle',
  // 2026-10-04 — ten local-first horror production tools: fictional creator props,
  // offline audio/photo review, a real magnetometer readout, cue timing and a
  // permission-first safety gate. All effects are labeled as staged; no card
  // claims to detect or contact spirits.
  'spirit-box-wordstream': 'Horror & Paranormal',
  'evp-review-lab': 'Horror & Paranormal',
  'magnetometer-field-log': 'Horror & Paranormal',
  'sls-figure-composer': 'Horror & Paranormal',
  'haunted-photo-fx-studio': 'Horror & Paranormal',
  'haunt-atmosphere-generator': 'Horror & Paranormal',
  'fictional-planchette-board': 'Horror & Paranormal',
  'ghost-radar-prop': 'Horror & Paranormal',
  'haunt-cue-sequencer': 'Horror & Paranormal',
  'safe-night-shoot-planner': 'Horror & Paranormal',
  // 2026-10-04 — evidence-first fieldwork for permitted investigations:
  // controlled protocols, environmental baselines, time/location grids,
  // independent listening, witness notes, equipment checks, hashes and reports.
  'field-protocol-control-planner': 'Field Investigation & Evidence',
  'environmental-baseline-survey': 'Field Investigation & Evidence',
  'room-sweep-grid-mapper': 'Field Investigation & Evidence',
  'investigation-timeline-logger': 'Field Investigation & Evidence',
  'evp-blind-listening-worksheet': 'Field Investigation & Evidence',
  'witness-statement-worksheet': 'Field Investigation & Evidence',
  'equipment-reference-check-log': 'Field Investigation & Evidence',
  'evidence-integrity-manifest': 'Field Investigation & Evidence',
  'alternative-explanation-review': 'Field Investigation & Evidence',
  'investigation-report-builder': 'Field Investigation & Evidence',
  // 2026-10-04 — the Cats & Feline Care shelf: feline calorie/portion maths,
  // life stages, a poison and household-hazard checker, queen-and-kitten
  // timelines, and litter-tray planning. First non-canine pet family with its
  // own shelf — cats have no other coverage in the catalogue.
  'cat-calorie-portion-calculator': 'Cats & Feline Care',
  'cat-age-life-stage-calculator': 'Cats & Feline Care',
  'cat-poison-household-hazard-checker': 'Cats & Feline Care',
  'cat-pregnancy-kitten-timeline': 'Cats & Feline Care',
  'cat-litter-tray-planner': 'Cats & Feline Care',
  // 2026-10-04 — five practitioner tools for UK lawyers: limitation and claim
  // deadlines, CPR service/response dates, court and tribunal fees, employment
  // tribunal awards, and Inheritance Tax with probate. These are the first
  // entries in the Legal & Professional shelf.
  'uk-limitation-period-calculator': 'Legal & Professional',
  'cpr-service-deadline-calculator': 'Legal & Professional',
  'uk-court-fee-calculator': 'Legal & Professional',
  'uk-employment-tribunal-award-calculator': 'Legal & Professional',
  'uk-inheritance-tax-estate-calculator': 'Legal & Professional',
  // 2026-10-02 — ten Mathematics gap-fills found by auditing all 64 maths cards: no card
  // SOLVES a general triangle (trigonometry only prints the sine/cosine rules), no shoelace
  // coordinate-area tool, no binomial EXPANSION (probability covers the distribution only),
  // no Benford screening tool, no numeric-methods labs that show convergence (statistics and
  // graphing-calculator compute; neither teaches error behaviour), no Collatz or
  // magic-square generator, no graphical linear programming, and the statistics card's
  // hypothesis tab is t-test only (no χ²). Eigenvalues, modular arithmetic, Pascal,
  // birthday paradox, nPr/nCr, Fourier, Monte-Carlo π and 4×4 matrix ops were checked and
  // are already covered by number-theory/discrete-math/probability-paradox-lab/
  // permutation-combination/fourier-series-synthesizer/monte-carlo-pi-estimator/linear-algebra.
  'triangle-solver': 'Mathematics',
  'polygon-shoelace-calculator': 'Mathematics',
  'binomial-expansion-calculator': 'Mathematics',
  'benford-law-checker': 'Mathematics',
  'riemann-sum-lab': 'Mathematics',
  'root-finder-lab': 'Mathematics',
  'collatz-conjecture-explorer': 'Mathematics',
  'magic-square-lab': 'Mathematics',
  'linear-programming-graphical': 'Mathematics',
  'chi-square-lab': 'Mathematics',
  // 2026-10-03 — a second ten: another full sweep over the maths shelves found nothing that
  // SOLVES simultaneous linear equations with free coefficients, interpolates data (splines vs
  // Lagrange vs Newton side by side), simplifies surds by rationalising denominators, minimises
  // Boolean expressions on a draggable K-map, sanity-checks Fermi back-of-envelope chains,
  // builds probability trees with Bayes reversals, plots polynomial roots with a Durand–Kerner
  // trace, backtests SMA/WMA/EMA with drift forecasts, explores continued fractions (convergents,
  // √d periodicity, Pell, best rational under a denominator cap) or grows a Penrose rhomb
  // tiling by deflation. Weighted averages, sieve, CRT, unit circle, Bayes tab, eigenvalues and
  // Taylor were audited as already covered and skipped.
  'simultaneous-equations-solver': 'Mathematics',
  'interpolation-lab': 'Mathematics',
  'surds-simplifier': 'Mathematics',
  'karnaugh-map-optimizer': 'Mathematics',
  'fermi-estimator': 'Mathematics',
  'probability-tree-builder': 'Mathematics',
  'polynomial-roots-lab': 'Mathematics',
  'moving-average-forecaster': 'Mathematics',
  'continued-fraction-explorer': 'Mathematics',
  'penrose-tiling-studio': 'Mathematics',
  // 2026-10-05 — ten consent-based community prosperity worksheets.
  'community-skills-needs-matcher': 'Wellbeing & Community',
  'community-tool-library-scheduler': 'Productivity & Lifestyle',
  'repair-cafe-capacity-planner': 'Home & DIY',
  'cooperative-surplus-splitter': 'Finance & Money',
  'solidarity-fund-runway': 'Finance & Money',
  'community-project-budget-picker': 'Finance & Money',
  'local-supplier-gap-finder': 'Finance & Money',
  'community-apprenticeship-planner': 'Wellbeing & Community',
  'surplus-materials-exchange': 'Home & DIY',
  'mutual-aid-shift-planner': 'Productivity & Lifestyle',
  // 2026-10-04 — ten fixes for common problems that lack a good free tool:
  // mojibake repair, Excel CSV auto-format damage, DST drift in recurring meetings,
  // invisible/lookalike characters, furniture route fitting, subtitle drift (two-point
  // sync), photo GPS scrubbing, account-recovery loops, DD/MM vs MM/DD resolution, mystery hums.
  'mojibake-text-repair': 'Algorithms & Computer Science',
  'excel-csv-corruption-guard': 'Algorithms & Computer Science',
  'dst-recurring-meeting-drift': 'Productivity & Lifestyle',
  'invisible-character-detector': 'Algorithms & Computer Science',
  'will-it-fit-furniture-path': 'Home & DIY',
  'subtitle-drift-fixer': 'Algorithms & Computer Science',
  'photo-location-leak-scrubber': 'Productivity & Lifestyle',
  'account-recovery-lockout-map': 'Productivity & Lifestyle',
  'ambiguous-date-resolver': 'Productivity & Lifestyle',
  'mystery-noise-identifier': 'Home & DIY',
  'pdf-copy-paste-fixer': 'Writing & Language',
  // 2026-10-02 — two practical household workflows plus two AI-era tools:
  // transparent task-exposure what-if modelling and a voice-clone scam safety drill.
  'pantry-freezer-stock-tracker': 'Culinary & Food Science',
  'home-maintenance-planner': 'Home & DIY',
  'ai-job-exposure-simulator': 'AI & Autonomous Agents',
  'voice-clone-scam-drill': 'AI & Autonomous Agents',
  // 2026-10-02 — civilian-first drone safety and everyday service disruption planning.
  'drone-sighting-safety-guide': 'Survival & Emergency Readiness',
  'service-disruption-readiness-map': 'Survival & Emergency Readiness',
  // 2026-09-28 — five privacy-first life-admin tools: batch link cleaning,
  // sensitive-text redaction, cross-platform filename checks, a home inventory,
  // and a date-aware bills/paydays forecast. These fill distinct jobs rather
  // than extending existing single-URL, filename-numbering, or budget tools.
  'batch-link-cleaner': 'Algorithms & Computer Science',
  'sensitive-data-redactor': 'Productivity & Lifestyle',
  'filename-safety-checker': 'Algorithms & Computer Science',
  'home-inventory-worksheet': 'Home & DIY',
  'bills-cashflow-forecast': 'Finance & Money',
  // 2026-09-29 — five more distinct workflows found absent in the catalogue: raw
  // email-header triage, job-offer comparison, home-project quote comparison,
  // rental check-in condition logging, and a privacy-first care handover sheet.
  'email-header-inspector': 'Algorithms & Computer Science',
  'job-offer-comparator': 'Finance & Money',
  'home-project-quote-comparator': 'Home & DIY',
  'rental-move-in-condition-report': 'Home & DIY',
  'care-handover-sheet': 'Wellbeing & Community',
  // Offline MT4 / MT5 genetic filter research with a chronological holdout;
  // this is not a live copier, order sender, or profit predictor.
  'mt4-mt5-genetic-copy-trade-lab': 'Finance & Money',
  'leave-on-time-planner': 'Productivity & Lifestyle',
  'curtain-width-drop-calculator': 'Home & DIY',
  'scale-drawing-converter': 'Home & DIY',
  'bulk-filename-preview': 'Algorithms & Computer Science',
  'return-window-deadline-calculator': 'Productivity & Lifestyle',
  'household-chore-rota': 'Productivity & Lifestyle',
  'meeting-agenda-timebox-planner': 'Productivity & Lifestyle',
  'parcel-volumetric-weight-checker': 'Productivity & Lifestyle',
  'compare-two-lists': 'Productivity & Lifestyle',
  'presentation-word-budget-planner': 'Writing & Language',
  // 2026-09-28 — five everyday gap fills chosen by keyword audit against all
  // 1,289 existing cards: no MOT/VED reminder, no barbell plate loader, no
  // roast-dinner timeline planner, no savings-goal/emergency-fund planner and
  // no interview STAR-answer builder existed.
  'mot-road-tax-reminder': 'Productivity & Lifestyle',
  'barbell-plate-loader': 'Sports',
  'sunday-roast-dinner-timeline': 'Culinary & Food Science',
  'savings-goal-emergency-fund-planner': 'Finance & Money',
  'interview-star-answer-builder': 'Writing & Language',
  'coordinate-converter-3d': 'Mathematics',
  'lines-planes-3d-calculator': 'Mathematics',
  'shape-volume-surface-area-3d': 'Mathematics',
  // 2026-09-23 — "roots of the system" trio: circular economy, food sovereignty,
  // and bank-free community money. Keyword audit found no existing tool doing each job.
  'repair-or-replace': 'Home & DIY',
  'grow-your-calories': 'Culinary & Food Science',
  'mutual-credit-ledger': 'Wellbeing & Community',
  // 2026-09-23 — ten interactive 3D science & maths visualisers sharing one zero-dependency
  // Canvas-2D engine (inlined per card). Keyword audit found no existing hydrogen-orbital,
  // field-line, 3x3-matrix, polyhedra-measurement, Miller-plane, polarization, solid-of-revolution,
  // divergence/curl, Lagrange-point or complex-domain-colouring tool.
  'hydrogen-atom-orbitals-3d': 'Science & Engineering',
  'electric-field-lines-3d': 'Science & Engineering',
  'linear-transformation-3d-visualizer': 'Mathematics',
  'platonic-archimedean-polyhedra-3d': 'Mathematics',
  'crystal-lattice-unit-cell-3d': 'Science & Engineering',
  'electromagnetic-wave-polarization-3d': 'Science & Engineering',
  'solids-of-revolution-volume-3d': 'Mathematics',
  'vector-field-divergence-curl-3d': 'Mathematics',
  'lagrange-points-three-body-3d': 'Astronomy & Space',
  'complex-function-landscape-3d': 'Mathematics',
  // 2026-09-23 — merged with a parallel 3D set: the overlapping topics were folded into the cards
  // above (Z-ions, XRD peak list, SVD/condition number, sphericity & mass…); these three are new.
  'lorentz-force-particle-3d': 'Science & Engineering',
  'vector-3d-calculator': 'Mathematics',
  'surface-curvature-3d-explorer': 'Mathematics',
  // 2026-09-21 — ten fire-service tools (new Fire & Rescue Service category, on the
  // Trucking & Freight precedent). A keyword audit of all 1,240 existing cards found no
  // hydrant, nozzle, gpm, friction-loss, SCBA, tanker, WBGT, hazmat, ventilation, confined
  // space, firefighter or fire-flow tool of any kind. Adjacent but distinct: wildfire-behaviour-lab
  // (Rothermel cellular automaton, Interactive Art), flue-draft-stove-sizing-calculator
  // (chimney draft, Science & Engineering), room-btu-hvac-calculator, bar-psi-kpa-pressure-converter.
  'required-fire-flow-calculator': 'Fire & Rescue Service',
  'fire-hose-friction-loss-pump-pressure': 'Fire & Rescue Service',
  'hydrant-flow-test-water-supply': 'Fire & Rescue Service',
  'tanker-shuttle-calculator': 'Fire & Rescue Service',
  'drafting-static-water-supply': 'Fire & Rescue Service',
  'scba-air-management-turnaround': 'Fire & Rescue Service',
  'ground-ladder-placement-reach': 'Fire & Rescue Service',
  'firefighter-rehab-wbgt-heat-stress': 'Fire & Rescue Service',
  'hazmat-concentration-exposure-converter': 'Fire & Rescue Service',
  'foam-proportioning-application': 'Fire & Rescue Service',
  // 2026-09-21 — ten clinician-facing tools. A keyword audit of all 1,230 existing cards
  // (slug + title + description) found zero coverage of clinical decision support: the whole
  // Health & Fitness category is consumer wellness (BMI, BMR, macros, sleep), and the only
  // clinician-adjacent cards were MAP, QTc, BSA, HbA1c and blood-pressure categories. These
  // fill the highest-frequency arithmetic a doctor or nurse does by hand or on a phone app:
  // renal function and dosing, infusion rates, weight-based doses, fluids, gases,
  // electrolytes and the four scores used most often at the bedside.
  'egfr-creatinine-clearance-calculator': 'Health & Fitness',
  'iv-drip-rate-infusion-calculator': 'Health & Fitness',
  'weight-based-dose-calculator': 'Health & Fitness',
  'clinical-fluid-requirements-calculator': 'Health & Fitness',
  'abg-blood-gas-interpreter': 'Health & Fitness',
  'anion-gap-electrolyte-corrector': 'Health & Fitness',
  'glasgow-coma-scale-calculator': 'Health & Fitness',
  'news2-early-warning-score': 'Health & Fitness',
  'apgar-score-calculator': 'Health & Fitness',
  'chads2vasc-hasbled-calculator': 'Health & Fitness',
  // 2026-09-21 — ten everyday gap fills chosen by keyword audit against all 1,220 existing
  // cards: the highest-intent utilities the catalogue still lacked (a picker wheel, team
  // splitter, plain notepad and to-do list, meme maker, image eyedropper, device check,
  // reflex tests, a sound machine and plain hours-and-minutes arithmetic).
  'spin-the-wheel-random-picker': 'Productivity & Lifestyle',
  'random-team-generator': 'Productivity & Lifestyle',
  'online-notepad-autosave': 'Productivity & Lifestyle',
  'simple-todo-list': 'Productivity & Lifestyle',
  'meme-generator': 'Productivity & Lifestyle',
  'time-duration-calculator': 'Productivity & Lifestyle',
  'image-color-picker-palette-extractor': 'Algorithms & Computer Science',
  'mic-speaker-webcam-test': 'Algorithms & Computer Science',
  'reaction-time-click-speed-test': 'Sports',
  'white-noise-sleep-sound-generator': 'Lucid Dreaming & Sleep',
  // 2026-09-21 — fourteen "most useful" gap fills: everyday, high-intent tools the
  // catalogue did not have (audited against all 1,209 existing cards). Kitchen timers,
  // money savers, health motivation, and the classic moving/candle/compost calculators.
  'egg-timer-perfect-boiled-eggs': 'Culinary & Food Science',
  'tea-brew-temperature-steep-guide': 'Culinary & Food Science',
  'spice-blend-scaler': 'Culinary & Food Science',
  'appliance-running-cost-calculator': 'Finance & Money',
  'phone-contract-vs-sim-only-calculator': 'Finance & Money',
  'wedding-budget-planner': 'Finance & Money',
  'uk-prescription-prepayment-checker': 'Finance & Money',
  'council-tax-band-checker': 'Finance & Money',
  'smoking-cost-quit-savings-planner': 'Health & Fitness',
  'twenty-twenty-twenty-eye-rest-timer': 'Health & Fitness',
  'resignation-letter-generator': 'Writing & Language',
  'moving-house-box-estimator': 'Home & DIY',
  'compost-carbon-nitrogen-balancer': 'Home & DIY',
  'candle-making-supplies-calculator': 'Productivity & Lifestyle',
  // 2026-09-21 — ten trucking tools (new Trucking & Freight category): everything a driver
  // needs between the loading dock and the scale house.
  'truck-duty-clock-planner': 'Trucking & Freight',
  'truck-axle-weight-bridge-formula': 'Trucking & Freight',
  'truck-tyre-load-pressure-selector': 'Trucking & Freight',
  'truck-load-planner': 'Trucking & Freight',
  'truck-stopping-distance': 'Trucking & Freight',
  'truck-grade-descent-speed': 'Trucking & Freight',
  'truck-cost-per-mile': 'Trucking & Freight',
  'truck-load-offer-decider': 'Trucking & Freight',
  'truck-pretrip-inspection': 'Trucking & Freight',
  'truck-breakdown-triage': 'Trucking & Freight',
  'police-legal-jargon-decoder': 'Wellbeing & Community',
  // Added 2026-09-14 — five subject gaps with no existing coverage at all:
  // no ADHD/neurodivergence tool, no ingredient-allergen decoder, no knitting
  // or crochet tool, no hearing/tinnitus tool and no childcare-cost tool
  // existed in the catalogue. Verified zero-coverage before adding.
  'adhd-time-task-lab': 'Wellbeing & Community',
  'ingredient-label-allergen-decoder': 'Health & Fitness',
  'knitting-crochet-yarn-studio': 'Productivity & Lifestyle',
  'tinnitus-hearing-relief-studio': 'Health & Fitness',
  'uk-childcare-cost-calculator': 'Finance & Money',
  // Second batch, same method: subjects verified to have zero coverage before
  // a line of code was written. No parking-appeal, rail-delay, Gift Aid,
  // negotiation or LaTeX tool existed anywhere in the catalogue.
  'uk-parking-appeal-builder': 'Finance & Money',
  'rail-delay-repay-calculator': 'Finance & Money',
  'gift-aid-calculator': 'Finance & Money',
  'negotiation-prep-studio': 'Productivity & Lifestyle',
  'latex-table-maths-studio': 'Writing & Language',
  // Added 2026-09-14 — five gap-fill tools (no kitchen-conversion, world-clock,
  // event-countdown, group-expense or affordability tool existed in the catalogue).
  'countdown-date-timer': 'Productivity & Lifestyle',
  'group-expense-splitter': 'Productivity & Lifestyle',
  'world-clock-timezone-board': 'Productivity & Lifestyle',
  'kitchen-measurement-converter': 'Culinary & Food Science',
  'mortgage-affordability-calculator': 'Finance & Money',
  'world-map-geography-trainer': 'Science & Engineering',
  // 2026-09-14 — ten free replacements for services that charge a subscription.
  'screen-recorder-studio': 'SaaS & Business Killers',
  'photo-watermark-studio': 'SaaS & Business Killers',
  'barcode-label-studio': 'SaaS & Business Killers',
  'cookie-consent-banner-builder': 'SaaS & Business Killers',
  'terms-of-service-generator': 'SaaS & Business Killers',
  'epub-ebook-builder': 'SaaS & Business Killers',
  'time-tracker-timesheet-studio': 'SaaS & Business Killers',
  'secure-file-vault-encryptor': 'SaaS & Business Killers',
  'gantt-project-timeline-studio': 'SaaS & Business Killers',
  'linkinbio-page-builder': 'SaaS & Business Killers',
  'ai-realistic-face-avatar': 'AI & Autonomous Agents',
  'ai-super-realistic-face-v4': 'AI & Autonomous Agents',
  'ai-graph-of-thought-lab': 'AI & Autonomous Agents',
  'ai-buffer-of-thoughts-lab': 'AI & Autonomous Agents',
  'ai-chain-of-verification-lab': 'AI & Autonomous Agents',
  'ai-mixture-of-agents-lab': 'AI & Autonomous Agents',
  'geometric-size-illusion-lab': 'Mind-Blowing Demos',
  'joy-spark-micro-celebrations': 'Wellbeing & Community',
  'interactive-wind-chime-sanctuary': 'Interactive Art & Living Worlds',
  'serotonin-secret-kindness-generator': 'Wellbeing & Community',
  'generative-joy-kaleidoscope': 'Interactive Art & Living Worlds',
  'daily-awe-and-wonder-expeditioner': 'Astronomy & Space',
  'pocket-pet-joy-companion': 'Interactive Art & Living Worlds',
  'gratitude-constellation-stargazer': 'Wellbeing & Community',
  'joyful-zen-sand-garden-raker': 'Interactive Art & Living Worlds',
  'laugh-laboratory-chuckle-box': 'Wellbeing & Community',
  'uplifting-affirmation-origami-fortune': 'Wellbeing & Community',
  'brachistochrone-tautochrone-gravity-race': 'Science & Engineering',
  'polarization-birefringence-stress-lab': 'Science & Engineering',
  'quantum-superposition-bloch-sphere': 'Science & Engineering',
  'bioluminescence-luciferin-cascade-lab': 'Science & Engineering',
  'stochastic-resonance-signal-in-noise': 'Science & Engineering',
  'metamaterial-negative-refraction-cloak': 'Science & Engineering',
  'quantum-tunneling-nuclear-fusion-sun': 'Science & Engineering',
  'time-dilation-lorentz-light-clock': 'Science & Engineering',
  'mycelium-slime-mold-network-solver': 'Science & Engineering',
  'seasons-tilt-explainer-3d': 'Astronomy & Space',
  'water-cycle-simulator': 'Science & Engineering',
  'rainbow-drop-optics-lab': 'Science & Engineering',
  'lightning-charge-anatomy': 'Science & Engineering',
  'greenhouse-energy-balance-lab': 'Science & Engineering',
  'plate-boundary-tectonics-lab': 'Science & Engineering',
  'photosynthesis-leaf-lab': 'Science & Engineering',
  'states-of-matter-particle-sim': 'Science & Engineering',
  'ocean-swell-orbit-lab': 'Science & Engineering',
  'coriolis-effect-turntable': 'Science & Engineering',
  'why-sky-is-blue-lab': 'Science & Engineering',
  '808-sub-bass-tuner-calculator': 'Music & Audio',
  'vinyl-sample-pitch-tempo-shifter': 'Music & Audio',
  'hip-hop-drum-groove-swing-quantizer': 'Music & Audio',
  'vocal-compression-sidechain-calculator': 'Music & Audio',
  'multisyllabic-rhyme-cadence-flow-builder': 'Music & Audio',
  'sample-chop-cue-point-calculator': 'Music & Audio',
  'stereo-mono-compatibility-analyzer': 'Music & Audio',
  'loop-seam-checker': 'Music & Audio',
  'peak-normalizer-wav-export': 'Music & Audio',
  'sample-delay-alignment-calculator': 'Music & Audio',
  'lufs-target-headroom-planner': 'Music & Audio',
  'equalizer-frequency-masking-allocator': 'Music & Audio',
  'reverb-pre-delay-decay-calculator': 'Music & Audio',
  'trap-drill-hihat-roll-pattern-generator': 'Music & Audio',
  'lofi-saturation-bitcrush-texture-lab': 'Music & Audio',
  // 2026-09-16 — three high-intent gap fills (SDLT, stopwatch, rent-vs-buy)
  'uk-stamp-duty-calculator': 'Finance & Money',
  'stopwatch-precision-timer': 'Productivity & Lifestyle',
  'rent-vs-buy-calculator': 'Finance & Money',
  // 2026-09-16 — ten tools inspired by the "365 REALLY useful websites" list.
  // Each one replaces a named site (thistothat, animatedknots, ripetrack,
  // printablepaper, bubbl.us, wordle.net, 750words, rulesofthumb,
  // nameideasgenerator, adobe sign) with a local, offline version.
  'adhesive-selector': 'Home & DIY',
  'knot-tying-guide': 'Survival & Emergency Readiness',
  'seasonal-produce-calendar': 'Culinary & Food Science',
  'printable-paper-generator': 'Productivity & Lifestyle',
  'mind-map-studio': 'Productivity & Lifestyle',
  'word-cloud-generator': 'Writing & Language',
  'daily-writing-streak': 'Writing & Language',
  'rules-of-thumb': 'Productivity & Lifestyle',
  'business-name-generator': 'SaaS & Business Killers',
  'signature-pad': 'SaaS & Business Killers',
  // 2026-09-16 — five anti-hunger / anti-poverty tools (owner-requested set).
  'penny-meals-survival-planner': 'Culinary & Food Science',
  'micro-garden-food-planner': 'Home & DIY',
  'leftover-rescue-kitchen': 'Culinary & Food Science',
  'zero-capital-income-starter': 'Finance & Money',
  'hard-times-help-navigator': 'Wellbeing & Community',
  // 2026-09-16 — second anti-hunger / anti-poverty set (owner-requested): parcel
  // stretching, street buying clubs, community fridges, payday triage, hardship letters.
  'food-parcel-stretcher': 'Culinary & Food Science',
  'bulk-buy-coop-splitter': 'Wellbeing & Community',
  'community-fridge-starter-kit': 'Wellbeing & Community',
  'payday-stretch-triage': 'Finance & Money',
  'hardship-letter-writer': 'Finance & Money',
  // 2026-09-16 — ten professional-grade production tools (offline SaaS killers)
  'pro-image-compressor-studio': 'SaaS & Business Killers',
  'pro-audio-studio': 'SaaS & Business Killers',
  'pro-password-vault-studio': 'SaaS & Business Killers',
  'pro-color-theme-studio': 'SaaS & Business Killers',
  'pro-json-api-workbench': 'SaaS & Business Killers',
  'pro-seo-audit-toolkit': 'SaaS & Business Killers',
  'pro-regex-studio': 'SaaS & Business Killers',
  'pro-doc-scanner-studio': 'SaaS & Business Killers',
  'pro-video-toolkit': 'SaaS & Business Killers',
  'pro-invoice-recurring-studio': 'SaaS & Business Killers',
  // 2026-09-16 — six more pro studios (Canva, Typeform, Miro, Anki, Carrd, BeeFree killers)
  'pro-design-canvas-studio': 'SaaS & Business Killers',
  'pro-form-builder-studio': 'SaaS & Business Killers',
  'pro-whiteboard-studio': 'SaaS & Business Killers',
  'pro-flashcard-spaced-repetition-studio': 'SaaS & Business Killers',
  'pro-landing-page-builder-studio': 'SaaS & Business Killers',
  'pro-email-visual-builder-studio': 'SaaS & Business Killers',
  'pro-database-grid-studio': 'SaaS & Business Killers',
  // Preserve exact categories for cards already on main while adding this branch's entries.
  'game-encounter-planner': 'Virtual Worlds & Gaming',
  'weighted-loot-table': 'Virtual Worlds & Gaming',
  'procedural-tilemap-generator': 'Virtual Worlds & Gaming',
  'dungeon-graph-planner': 'Virtual Worlds & Gaming',
  'quest-branch-planner': 'Virtual Worlds & Gaming',
  'combat-math-calculator': 'Virtual Worlds & Gaming',
  'map-travel-cost-calculator': 'Virtual Worlds & Gaming',
  'game-asset-manifest': 'Virtual Worlds & Gaming',
  'xp-curve-designer': 'Virtual Worlds & Gaming',
  'game-economy-lab': 'Virtual Worlds & Gaming',
  'crafting-recipe-planner': 'Virtual Worlds & Gaming',
  'inventory-encumbrance-calculator': 'Virtual Worlds & Gaming',
  'hex-grid-range-planner': 'Virtual Worlds & Gaming',
  'isometric-tile-coordinate-studio': 'Virtual Worlds & Gaming',
  'particle-effects-lab': 'Virtual Worlds & Gaming',
  'retro-game-sfx-synthesizer': 'Virtual Worlds & Gaming',
  'sprite-atlas-packer': 'Virtual Worlds & Gaming',
  'day-night-map-lighting': 'Virtual Worlds & Gaming',
  'piano-keys-studio': 'Music & Audio',
  'acoustic-guitar-studio': 'Music & Audio',
  'drum-machine-studio': 'Music & Audio',
  'synth-pad-studio': 'Music & Audio',
  'bass-guitar-studio': 'Music & Audio',
  'flute-studio': 'Music & Audio',
  'trumpet-studio': 'Music & Audio',
  'vibraphone-studio': 'Music & Audio',
  'music-box-studio': 'Music & Audio',
  'theremin-studio': 'Music & Audio',
  'cello-studio': 'Music & Audio',
  'clarinet-studio': 'Music & Audio',
  'saxophone-studio': 'Music & Audio',
  'violin-studio': 'Music & Audio',
  'double-bass-studio': 'Music & Audio',
  'oboe-studio': 'Music & Audio',
  'bassoon-studio': 'Music & Audio',
  'harp-studio': 'Music & Audio',
  'accordion-studio': 'Music & Audio',
  'bagpipes-studio': 'Music & Audio',
  'offline-totp-authenticator': 'Algorithms & Computer Science',
  'open-source-alternatives-finder': 'Productivity & Lifestyle',
  'digital-independence-migration-planner': 'Productivity & Lifestyle',
  'ics-calendar-exporter': 'Productivity & Lifestyle',
  'local-backup-manifest-generator': 'Algorithms & Computer Science',
  'text-hex-encoding-converter': 'Algorithms & Computer Science',
  'open-source-license-notice-generator': 'Legal & Professional',
  'accessible-document-checklist': 'Productivity & Lifestyle',
  'open-format-file-auditor': 'Algorithms & Computer Science',
  'open-source-readme-generator': 'Writing & Language',
  'four-dimensional-slice-lab': 'Interactive Art & Living Worlds',
  'five-dimensional-cube-studio': 'Interactive Art & Living Worlds',
  'six-dimensional-cube-studio': 'Interactive Art & Living Worlds',
  'twenty-four-cell-orbit': 'Interactive Art & Living Worlds',
  'four-dimensional-harmonic-field': 'Interactive Art & Living Worlds',
  'tesseract-unfolding-studio': 'Interactive Art & Living Worlds',
  'rgba-extra-dimensional-atlas': 'Interactive Art & Living Worlds',
  'spacetime-light-cone-lab': 'Interactive Art & Living Worlds',
  'hyperspace-kaleidoscope': 'Interactive Art & Living Worlds',
  'extra-dimensional-garden': 'Interactive Art & Living Worlds',
  'parametric-torus-knot-studio': 'Interactive Art & Living Worlds',
  'mobius-ribbon-studio': 'Interactive Art & Living Worlds',
  'helix-tower-studio': 'Interactive Art & Living Worlds',
  'geodesic-icosphere-studio': 'Interactive Art & Living Worlds',
  'rose-curve-sculptor': 'Interactive Art & Living Worlds',
  'ribbed-torus-studio': 'Interactive Art & Living Worlds',
  'triple-braid-torus-studio': 'Interactive Art & Living Worlds',
  'faceted-crystal-studio': 'Interactive Art & Living Worlds',
  'spiral-staircase-studio': 'Interactive Art & Living Worlds',
  'twisted-hyperboloid-studio': 'Interactive Art & Living Worlds',
  'pro-database-grid-studio': 'SaaS & Business Killers',

  // Exact category registrations retained from latest main.
  'hook-lab': 'Writing & Language',
  'retention-timeline': 'Algorithms & Computer Science',
  'loop-worthy-ending': 'Productivity & Lifestyle',
  'caption-readability': 'Writing & Language',
  'one-idea-content-map': 'Writing & Language',
  'admin-handoff-pack': 'Productivity & Lifestyle',
  'meeting-decision-log': 'Productivity & Lifestyle',
  'note-context-builder': 'Productivity & Lifestyle',
  'extension-permission-receipt': 'Algorithms & Computer Science',
  'shared-file-privacy-check': 'Algorithms & Computer Science',

};

// Wellbeing & Community — tools for the moments when people are scared, confused or alone
// Ten tools added to fill genuine gaps found by auditing the existing 552-card
// catalogue. Exact filenames, mapped explicitly so no substring list can claim them.
const gapFillMap = {
  'hike-time-planner': 'Science & Engineering',
  'photo-exposure-lab': 'Science & Engineering',
  'baby-sleep-planner': 'Health & Fitness',
  'energy-tariff-comparator': 'Finance & Money',
  'unit-price-comparator': 'Finance & Money',
  'fluid-type-scale': 'Productivity & Lifestyle',
  'fabric-yardage-estimator': 'Productivity & Lifestyle',
  'car-care-tracker': 'Home & DIY'
};

const sportsList = [
  'cricket-chase-calculator',
  'football-points-needed',
  'tournament-bracket-generator',
  'golf-whs-handicap-calculator',
  'darts-checkout-calculator',
  'cycling-power-speed-calculator',
  'swimming-pace-calculator',
  'tennis-live-scorer',
  'basketball-efficiency-calculator',
  'youth-team-rotation-planner',
  'cricket-net-run-rate-calculator',
  'snooker-scorer-and-snookers',
  'darts-average-and-leg-tracker',
  'golf-stableford-scorecard-calculator',
  'rugby-points-score-builder',
  'running-cadence-stride-calculator',
  'baseball-stats-calculator',
  'betting-odds-each-way-calculator',
  'athletics-decathlon-points-calculator',
  'motorsport-lap-time-stint-calculator',
  'bowling-score-calculator',
  'badminton-scorekeeper',
  'volleyball-score-sheet',
  'ice-hockey-goalie-stats',
  'powerlifting-dots-wilks-score',
  'table-tennis-scorekeeper',
  'archery-score-calculator',
  'formula1-championship-points',
  'round-robin-fixture-generator',
  'rowing-erg-pace-calculator',
  // Folded in from other categories (were default/Health/Science):
  'boxing-fight-decision-predictor',
  'boxing-judge-criteria-trainer',
  'boxing-knockdown-count-rules',
  'boxing-punch-stat-tracker',
  'boxing-round-by-round-analyzer',
  'boxing-round-timer-bell',
  'boxing-scorecard-comparator',
  'boxing-ten-point-must-scorecard',
  'boxing-three-judge-simulator',
  'boxing-weight-class-checker',
  'premier-league',
  'bike-gear-calculator',
  'race-pace-predictor',
  'chess-elo-rating-calculator',
  'diving-score-calculator',
  'bouldering-score-calculator',
  'gymnastics-score-calculator',
  'triathlon-race-planner',
  'netball-scorekeeper',
  'handball-scorekeeper',
  'curling-score-calculator',
  'showjumping-faults-calculator',
  'weightlifting-sinclair-score'
];

const wellbeingList = [
  'difficult-conversation-scripter',
  'scam-sense-checker',
  'plain-language-decoder',
  'apology-builder',
  'household-emergency-plan',
  'carer-respite-planner',
  'grief-companion',
  'accessible-text-prep',
  'street-sharing-planner',
  'grounding-breathing-coach',
  'worry-sorter-3am'
];

const saasKillerList = [
  'meeting-cost-live-ticker',
  'invoice-billing-pdf-generator',
  'nda-contract-service-agreement-builder',
  'utm-campaign-matrix-builder',
  'gdpr-ccpa-privacy-policy-generator',
  'startup-cap-table-dilution-simulator',
  'social-media-image-resizer-cropper',
  'b2b-cold-email-sequence-generator',
  'saas-metrics-ltv-cac-calculator',
  'social-proof-testimonial-card-generator',
  // 2026-09-05 — ten browser replacements for paid SaaS products
  'csv-data-studio',
  'json-to-typescript-interface-generator',
  'image-optimiser-studio',
  'json-ld-structured-data-generator',
  'ab-test-significance-calculator',
  'startup-runway-burn-rate-simulator',
  'brand-logo-mark-generator',
  'email-signature-generator',
  'business-model-canvas-builder',
  'markdown-slide-deck-builder',
  // 2026-09-07 — high-intent, private web and content utilities
  
  
  
  
  
  'text-diff-checker',
  'css-box-shadow-generator',
  'css-grid-layout-generator',
  'robots-sitemap-generator',
  // 2026-09-07 — ten high-intent browser utilities for developers and makers
  'css-border-radius-generator',
  'css-flexbox-playground',
  'css-filter-generator',
  'favicon-svg-icon-generator',
  'sql-formatter-query-helper',
  'mock-data-generator',
  'html-table-generator',
  'curl-command-builder',
  'email-subject-line-tester',
  'css-animation-generator',
  // 2026-09-09 — five premium SaaS-killer pro tools (high willingness to pay, offline, no upload)
  'pdf-toolkit-pro',
  'resume-ats-scanner-pro',
  'magic-background-eraser-pro',
  'transcribe-subtitle-studio-pro',
  'contract-sentinel-pro',
  'clientflow-pro',
  // 2026-09-16 — ten professional-grade production tools
  'pro-image-compressor-studio',
  'pro-audio-studio',
  'pro-password-vault-studio',
  'pro-color-theme-studio',
  'pro-json-api-workbench',
  'pro-seo-audit-toolkit',
  'pro-regex-studio',
  'pro-doc-scanner-studio',
  'pro-video-toolkit',
  'pro-invoice-recurring-studio',
  // 2026-09-16 — six more pro studios
  'pro-design-canvas-studio',
  'pro-form-builder-studio',
  'pro-whiteboard-studio',
  'pro-flashcard-spaced-repetition-studio',
  'pro-landing-page-builder-studio',
  'pro-email-visual-builder-studio',
  'pro-database-grid-studio'
];

// 2026-09-05 — ten survival & emergency-readiness tools. Matched exactly
// (not by substring) and checked early, so no other list can claim them.
const survivalList = [
  'water-purification-treatment-calculator',
  'heat-cold-exposure-survival-calc',
  'fire-escape-smoke-safety-planner',
  'gas-leak-carbon-monoxide-response',
  'poison-chemical-exposure-response',
  'driving-emergency-survival-guide',
  'emergency-comms-radio-planner',
  'evacuation-go-bag-planner',
  'personal-safety-awareness-planner',
  'cold-water-ice-drowning-rescue'
];

const interactiveArtList = ['3d-spirograph-nebula', 'heightmap-3d-sculptor', 
  'pixel-collaborative-infinite-mural',
  'chrono-garden-l-system-botany',
  'harmonic-orbit-gravitational-soundscape',
  'bioma-evolutionary-petri-dish',
  'constellation-chronicle-star-weaver',
  'sandpile-fractal-mandala-zen',
  'quilt-tapestry-geometric-mosaic',
  'voxel-monolith-3d-time-capsule',
  'synapse-thought-constellation-network',
  'echo-pond-water-cymatics-soundscape'
];

const culinaryList = [
  'sous-vide-precision-cooker',
  'sourdough-hydration-calculator',
  'coffee-brew-ratio-calculator',
  'candy-sugar-stages-calculator',
  'meat-brining-salinity-calculator',
  'fermentation-salt-brine-calc',
  'flavor-wine-pairing-matrix',
  'pizza-dough-calculator',
  'food-shelf-life-storage-vault',
  'chocolate-tempering-curve-lab',
  'cooking-time-adjuster',
  'cooking-unit-converter',
  'recipeconverter',
  'recipe-scaler',
  'baking-pan-converter',
  'mealplanner',
  'meal-cost-calculator'
];

const lucidList = [
  'wbtb-rem-sleep-calculator',
  'lucid-reality-check-trainer',
  'mild-mnemonic-mantra-engine',
  'dream-sign-frequency-matrix',
  'wild-hypnagogia-tracker',
  'lucid-dream-stabilizer-sim',
  'lucid-supplements-timing-calc',
  'lucid-dream-quest-taskboard',
  'sleep-paralysis-hypnopompic',
  'binaural-lucid-frequency-gen',
  
];

const remedyList = [
  'herbal-tincture-ratio-calc',
  'essential-oil-dilution-calc',
  'herbal-infusion-decoction-timer',
  'herb-drug-interaction-checker',
  'adaptogen-matcher-matrix',
  'herbal-salve-beeswax-ratio',
  'poultice-compress-remedy-lab',
  'cold-flu-natural-remedy-hub',
  'natural-electrolyte-tonic-calc',
  'acupressure-somatic-point-map'
];

const birdingList = [
  'birding-binocular-optics-calc',
  'bird-silhouette-flight-id',
  'bird-song-mnemonic-trainer',
  'bird-nest-box-hole-sizing',
  'backyard-bird-feeder-diet',
  'bird-topography-field-marks',
  'birding-life-list-tally',
  'bird-migration-weather-calc',
  'hummingbird-nectar-spoilage',
  'bird-molt-cycle-ageing'
];

const dogList = [
  'dog-human-age-epigenetic-calc',
  'dog-chocolate-toxicity-calc',
  'dog-calorie-portion-calculator',
  'dog-ultrasonic-whistle-trainer',
  'dog-safe-toxic-food-checker',
  'dog-daily-walk-exercise-calc',
  'dog-dehydration-vital-checker',
  'dog-clicker-trainer-cadence',
  'puppy-adult-weight-predictor',
  'dog-crate-sizing-den-blueprint'
];

const aiList = [
  'ai-function-call-schema-validator',
  'ai-context-window-budget-calc',
  'ai-prompt-injection-defense-lab',
  'ai-vector-embedding-similarity',
  'ai-chain-of-thought-scratchpad',
  'ai-agent-react-loop-simulator',
  'ai-few-shot-prompt-synthesizer',
  'ai-hallucination-entropy-gauge',
  'ai-model-cost-latency-matrix',
  'ai-mcp-protocol-tool-tester',
  'ai-advanced-rag-playground',
  'ai-agent-orchestrator',
  'ai-memory-vector-store',
  'ai-tool-use-simulator',
  'ai-reasoning-trace-visualizer',
  'ai-thinking-machine-lab'
];

const astronomyList = [
  // Crew-facing mission planning tools. Keep explicit so regeneration cannot
  // silently drop them into the default Productivity category.
  'astronaut-crew-consumables-planner',
  'astronaut-eva-timeline-consumables',
  'astronaut-radiation-dose-ledger',
  'astronaut-spacecraft-power-eclipse-budget',
  'astronaut-cabin-atmosphere-planner',
  'astronaut-microgravity-translation',
  'astronaut-artificial-gravity-calculator',
  'astronaut-deep-space-communications',
  'astronaut-rocket-equation-delta-v',
  'astronaut-hohmann-transfer-planner',
  'planet-ring-designer-3d',
  'telescope-eyepiece-calculator',
  'telescope-limiting-resolver',
  'telescope-collimation-check',
  'deep-sky-exposure-planner',
  'dark-sky-quality-planner',
  'airmass-extinction-calculator',
  'equatorial-coord-finder',
  'lunar-phase-illuminator',
  'redshift-distance-calculator',
  'black-hole-horizon-calculator'
];

const homeDIYList = [
  'paint-calculator',
  'wall-anchor-guide',
  'picture-hanging-guide',
  'tile-flooring-estimator',
  'shelf-bracket-calculator',
  'screw-drill-chart',
  'room-layout-planner',
  'concrete-mix-calculator',
  'wallpaper-estimator',
  'insulation-calculator',
  'plumbing-pipe-sizing',
  'brick-calculator',
  'decking-calculator',
  'gravel-calculator',
  'fence-calculator',
  'plastering-calculator',
  'stud-framing-calculator',
  'board-foot-lumber-calculator',
  'stair-stringer-calculator',
  'roof-pitch-rafter-calculator',
  'drywall-calculator',
  'room-btu-hvac-calculator',
  'miter-bevel-angle-calculator',
  'laminate-flooring-calculator',
  'deck-joist-span-calculator',
  'grout-adhesive-calculator'
];

const demosList = [
  'logic-detective-puzzle-club',
  'impossible-object-viewer', 'hypercube-4d-explorer', 'starfield-warp-drive',
  'monte-carlo-pi-estimator',
  'conways-game-of-life',
  'mandelbrot-set-explorer',
  'bifurcation-diagram-logistic-map',
  'fourier-series-synthesizer',
  'galton-board-central-limit',
  'buffons-needle-pi',
  'lorenz-attractor',
  'barnsley-fern-fractal',
  'eulers-identity-rotation'
];

const csList = [
  'sorting-algorithm-visualizer',
  'pathfinding-algorithm-visualizer',
  'towers-of-hanoi',
  'neural-network-playground',
  'big-o-complexity-explorer',
  'cellular-automata-explorer',
  'huffman-coding-compression',
  'classical-cipher-suite',
  'recursion-memoization-explorer',
  'binary-bits-bitwise-playground'
];

// Tools imported from arena/01a05a89-mrpr0phecy (135 cards, UK consumer rights,
// board games, desktop toys, dev utilities, Second Life, therapy prompts, etc.).
// Exact filenames so no substring list can silently re-claim them, matching the
// gapFillMap convention above. Every value is in check-cards.py KNOWN_CATEGORIES.
const imported05a89Map = {
  'reward-site-reality-check': 'Finance & Money',
  'bank-complaint-tracker': 'Finance & Money',
  'bank-credit-score-dispute': 'Finance & Money',
  'bank-dispute-letter': 'Finance & Money',
  'bank-fee-calculator': 'Finance & Money',
  'bank-fos-complaint': 'Finance & Money',
  'bank-interest-reclaim': 'Finance & Money',
  'bank-sar-request': 'Finance & Money',
  'bank-section75-claim': 'Finance & Money',
  'bank-small-claims': 'Finance & Money',
  'bank-switching-calculator': 'Finance & Money',
  'boardgame-backgammon': 'Arcade',
  'boardgame-checkers': 'Arcade',
  'boardgame-chess': 'Arcade',
  'boardgame-connect-four': 'Arcade',
  'boardgame-dominoes': 'Arcade',
  'boardgame-ludo': 'Arcade',
  'boardgame-mancala': 'Arcade',
  'boardgame-nine-mens-morris': 'Arcade',
  'boardgame-othello': 'Arcade',
  'boardgame-snakes-ladders': 'Arcade',
  'boardgame-yahtzee': 'Arcade',
  'clipboard-history': 'Productivity & Lifestyle',
  'color-contrast-checker': 'Algorithms & Computer Science',
  'cron-expression-builder': 'Algorithms & Computer Science',
  'csv-to-json': 'Algorithms & Computer Science',
  'desktop-toy-bouncy-balls': 'Interactive Art & Living Worlds',
  'desktop-toy-bubble-wrap': 'Interactive Art & Living Worlds',
  'desktop-toy-catapult': 'Interactive Art & Living Worlds',
  'desktop-toy-dominoes': 'Interactive Art & Living Worlds',
  'desktop-toy-drinking-bird': 'Interactive Art & Living Worlds',
  'desktop-toy-fidget-spinner': 'Interactive Art & Living Worlds',
  'desktop-toy-lava-lamp': 'Interactive Art & Living Worlds',
  'desktop-toy-marble-run': 'Interactive Art & Living Worlds',
  'desktop-toy-rope-physics': 'Interactive Art & Living Worlds',
  'desktop-toy-sand-hourglass': 'Interactive Art & Living Worlds',
  'desktop-toy-slinky': 'Interactive Art & Living Worlds',
  'desktop-toy-wave-machine': 'Interactive Art & Living Worlds',
  'edu-anatomy': 'Science & Engineering',
  'edu-constellation-map': 'Astronomy & Space',
  'edu-country-data': 'Science & Engineering',
  'edu-dna-translator': 'Science & Engineering',
  'edu-music-theory': 'Music & Audio',
  'edu-periodic-table': 'Science & Engineering',
  'edu-rock-identifier': 'Science & Engineering',
  'edu-solar-system': 'Astronomy & Space',
  'edu-timeline-builder': 'Science & Engineering',
  'evolution-arena-3d': 'Mind-Blowing Demos',
  'hash-generator': 'Algorithms & Computer Science',
  'html-entity-encoder': 'Algorithms & Computer Science',
  'http-status-codes': 'Algorithms & Computer Science',
  'jwt-decoder': 'Algorithms & Computer Science',
  'linux-bash-builder': 'Algorithms & Computer Science',
  'linux-chmod-calculator': 'Algorithms & Computer Science',
  'linux-command-cheatsheet': 'Algorithms & Computer Science',
  'linux-disk-analyzer': 'Algorithms & Computer Science',
  'linux-log-analyzer': 'Algorithms & Computer Science',
  'linux-signal-reference': 'Algorithms & Computer Science',
  'linux-ssh-generator': 'Algorithms & Computer Science',
  'linux-systemd-generator': 'Algorithms & Computer Science',
  'lorem-ipsum-generator': 'Writing & Language',
  'password-strength-checker': 'Productivity & Lifestyle',
  'qr-code-generator': 'Productivity & Lifestyle',
  'random-number-generator': 'Productivity & Lifestyle',
  'reality-dimensions': 'Science & Engineering',
  'reality-emergence': 'Science & Engineering',
  'reality-entropy-arrow-of-time': 'Science & Engineering',
  'reality-fundamental-constants': 'Science & Engineering',
  'reality-observer-effect': 'Science & Engineering',
  'reality-quantum-world': 'Science & Engineering',
  'reality-scale-of-reality': 'Science & Engineering',
  'reality-spacetime-curvature': 'Science & Engineering',
  'reality-universe-timeline': 'Science & Engineering',
  'reality-what-is-consciousness': 'Science & Engineering',
  'reality-why-something-rather-than-nothing': 'Science & Engineering',
  'riley-goblin-smasher': 'Mind-Blowing Demos',
  'scientific-calculator': 'Mathematics',
  'screen-ruler': 'Productivity & Lifestyle',
  'sl-avatar-height-calculator': 'Virtual Worlds & Gaming',
  'sl-group-slot-calculator': 'Virtual Worlds & Gaming',
  'sl-land-tier-calculator': 'Virtual Worlds & Gaming',
  'sl-linden-dollar-converter': 'Virtual Worlds & Gaming',
  'sl-lsl-script-generator': 'Virtual Worlds & Gaming',
  'sl-mesh-upload-cost': 'Virtual Worlds & Gaming',
  'sl-outfit-planner': 'Virtual Worlds & Gaming',
  'sl-prim-budget-planner': 'Virtual Worlds & Gaming',
  'sl-teleport-planner': 'Virtual Worlds & Gaming',
  'sl-texture-cost-calculator': 'Virtual Worlds & Gaming',
  'sl-time-converter': 'Virtual Worlds & Gaming',
  'slug-generator': 'Algorithms & Computer Science',
  'text-to-handwriting': 'Writing & Language',
  'text-to-image': 'Writing & Language',
  'text-to-speech': 'Writing & Language',
  'therapy-body-scan-dialogue': 'Wellbeing & Community',
  'therapy-emotional-inheritance': 'Wellbeing & Community',
  'therapy-grief-of-invisible-losses': 'Wellbeing & Community',
  'therapy-identity-shedding': 'Wellbeing & Community',
  'therapy-inner-critic-reframe': 'Wellbeing & Community',
  'therapy-micro-acts-of-defiance': 'Wellbeing & Community',
  'therapy-past-self-gratitude': 'Wellbeing & Community',
  'therapy-third-person-narrator': 'Wellbeing & Community',
  'therapy-uncertainty-tolerance': 'Wellbeing & Community',
  'therapy-values-time-gap': 'Wellbeing & Community',
  'truth-table-generator': 'Algorithms & Computer Science',
  'unicode-converter': 'Algorithms & Computer Science',
  'unix-timestamp-converter': 'Algorithms & Computer Science',
  'url-encoder-decoder': 'Algorithms & Computer Science',
  'uuid-generator': 'Algorithms & Computer Science',
  'word-frequency-counter': 'Writing & Language',
  'xml-formatter': 'Algorithms & Computer Science',
  'youth-aesthetic-bio': 'Writing & Language',
  'youth-caption-generator': 'Writing & Language',
  'youth-color-palette': 'Productivity & Lifestyle',
  'youth-money-tracker': 'Finance & Money',
  'youth-playlist-name': 'Productivity & Lifestyle',
  'youth-resume-builder': 'Writing & Language',
  'youth-study-timer': 'Productivity & Lifestyle',
  'youth-username-generator': 'Productivity & Lifestyle',
  'youth-what-to-watch': 'Productivity & Lifestyle'
};

// Tools salvaged from nine never-merged / stale arena branches (321 cards):
//   01a07c1d #24 (183), 01a06d54 #17 (49), 01a06f44 (20), 01a06f96 #18 (20),
//   01a06f5e (19), 01a06c72 (10), 01a07a9b (10), 01a0727a #19 (4), 01a06f1c (6).
// 01a07c1d's parallel tools/ + categories/ architecture was deliberately NOT
// taken — only its cards/ fragments, which pass check-cards.py as-is.
// Exact filenames so no substring list can silently re-claim them.
const importedSalvageMap = {
  'a1c-average-glucose-converter': 'Health & Fitness',
  'abv-proof-dilution-calculator': 'Culinary & Food Science',
  'acres-hectares-sqm-converter': 'Science & Engineering',
  'age-calculator': 'Mathematics',
  'air-fryer-oven-conversion': 'Culinary & Food Science',
  'anagram-solver': 'Writing & Language',
  'ancient-egypt-quiz': 'Museum & Collection',
  'antipode-gravity-tunnel-explorer': 'Science & Engineering',
  'apr-apy-converter': 'Finance & Money',
  'architectural-orders-column': 'Museum & Collection',
  'ascii-hex-binary-text-converter': 'Algorithms & Computer Science',
  'audio-file-size-calculator': 'Algorithms & Computer Science',
  'baby-formula-mixing-calculator': 'Health & Fitness',
  'bar-psi-kpa-pressure-converter': 'Science & Engineering',
  'base64-text-encoder-decoder': 'Algorithms & Computer Science',
  'battery-runtime-mah-calculator': 'Science & Engineering',
  'beaufort-wind-scale': 'Science & Engineering',
  'blood-pressure-category-guide': 'Health & Fitness',
  'body-surface-area-calculator': 'Health & Fitness',
  'bra-size-converter': 'Productivity & Lifestyle',
  'braille-alphabet-trainer': 'Writing & Language',
  'british-monarchs-quiz': 'Museum & Collection',
  'british-regnal-years': 'Museum & Collection',
  'business-card-size-guide': 'Productivity & Lifestyle',
  'business-days-working-days-calculator': 'Finance & Money',
  'bytes-kb-mb-gb-converter': 'Algorithms & Computer Science',
  'cabin-bag-airline-size-checker': 'Productivity & Lifestyle',
  'cagr-annual-growth-calculator': 'Finance & Money',
  'calorie-deficit-weight-loss-timeline': 'Health & Fitness',
  'car-ownership-cost-calculator': 'Finance & Money',
  'celsius-fahrenheit-kelvin-converter': 'Science & Engineering',
  'cheap-flight-fare-finder': 'Productivity & Lifestyle',
  'character-limit-platform-counter': 'Writing & Language',
  'climbing-anchor-force-calculator': 'Science & Engineering',
  'clock-angle-calculator': 'Mathematics',
  'clock-reading-trainer': 'Mathematics',
  'clothing-size-converter': 'Productivity & Lifestyle',
  'color-converter-harmony-studio': 'Productivity & Lifestyle',
  'common-english-mistakes-trainer': 'Writing & Language',
  'compass-bearings-trainer': 'Science & Engineering',
  'conservation-lux-hours': 'Science & Engineering',
  'coordinate-format-translator': 'Science & Engineering',
  'coordinates-trainer': 'Arcade',
  'cors-header-builder': 'Algorithms & Computer Science',
  'country-flags-quiz': 'Arcade',
  'crop-factor-35mm-equivalent': 'Productivity & Lifestyle',
  'css-specificity-calculator': 'Algorithms & Computer Science',
  'cubic-bezier-easing-preview': 'Algorithms & Computer Science',
  'damp-diagnostic': 'Home & DIY',
  'delay-time-bpm-calculator': 'Music & Audio',
  'dew-point-calculator': 'Science & Engineering',
  'dewey-decimal-classifier': 'Museum & Collection',
  'diceware-passphrase-generator': 'Algorithms & Computer Science',
  'dimensional-weight-shipping-calculator': 'Productivity & Lifestyle',
  'dinosaur-scale-hall': 'Museum & Collection',
  'dividend-yield-calculator': 'Finance & Money',
  'downlight-spacing-calculator': 'Home & DIY',
  'duplicate-line-remover-sorter': 'Algorithms & Computer Science',
  'earth-tide-clock': 'Astronomy & Space',
  'earthquake-seismograph-lab': 'Interactive Art & Living Worlds',
  'egyptian-hieroglyph-alphabet': 'Museum & Collection',
  'employee-true-cost-calculator': 'Finance & Money',
  'engine-displacement-converter': 'Interactive Art & Living Worlds',
  'erosion-landscape-lab': 'Interactive Art & Living Worlds',
  'ev-charging-cost-calculator': 'Finance & Money',
  'factors-multiples-trainer': 'Mathematics',
  'feet-inches-cm-height-converter': 'Science & Engineering',
  'fiscal-quarter-finder': 'Finance & Money',
  'flash-flood-lab': 'Interactive Art & Living Worlds',
  'flight-delay-compensation-checker': 'Finance & Money',
  'flue-draft-stove-sizing-calculator': 'Science & Engineering',
  'food-web-ecosystem-lab': 'Interactive Art & Living Worlds',
  'fuel-economy-mpg-converter': 'Productivity & Lifestyle',
  'second-life-visit-supadupaman': 'Virtual Worlds & Gaming',
  'gallons-litres-pints-converter': 'Science & Engineering',
  'garden-plant-spacing-calculator': 'Home & DIY',
  'gcf-lcm-prime-factor-calculator': 'Mathematics',
  'geodesic-area-parcel-calculator': 'Science & Engineering',
  'gitignore-template-builder': 'Algorithms & Computer Science',
  'golden-ratio-crop-calculator': 'Productivity & Lifestyle',
  'great-circle-route-planner': 'Science & Engineering',
  'grid-reference-trainer': 'Arcade',
  'guitar-fret-calculator': 'Music & Audio',
  'hat-size-converter': 'Productivity & Lifestyle',
  'heat-index-calculator': 'Science & Engineering',
  'heraldry-blazon-workshop': 'Museum & Collection',
  'hmrc-mileage-allowance-calculator': 'Finance & Money',
  'hominin-timeline-hall': 'Museum & Collection',
  'horizon-line-of-sight-calculator': 'Science & Engineering',
  'horsepower-kw-torque-converter': 'Science & Engineering',
  'hourly-to-annual-salary-converter': 'Finance & Money',
  'htaccess-redirect-generator': 'Algorithms & Computer Science',
  'html-css-minifier': 'Algorithms & Computer Science',
  'html-to-markdown-converter': 'Algorithms & Computer Science',
  'hurricane-engine': 'Interactive Art & Living Worlds',
  'hyperfocal-depth-of-field-calculator': 'Productivity & Lifestyle',
  'iban-validator-formatter': 'Algorithms & Computer Science',
  'ics-event-builder': 'Algorithms & Computer Science',
  'ieee-754-converter': 'Algorithms & Computer Science',
  'intermittent-fasting-window-planner': 'Health & Fitness',
  'inventory-reorder-point-planner': 'SaaS & Business Killers',
  'invoice-late-fee-calculator': 'Finance & Money',
  'ir35-comparator': 'Finance & Money',
  'irregular-verbs-trainer': 'Writing & Language',
  'isbn-10-13-converter': 'Algorithms & Computer Science',
  'iso-week-number-finder': 'Productivity & Lifestyle',
  'japanese-era-nengo': 'Museum & Collection',
  'jet-lag-sleep-shift-planner': 'Lucid Dreaming & Sleep',
  'json-flatten-unflatten': 'Algorithms & Computer Science',
  'julian-day-date-converter': 'Productivity & Lifestyle',
  'kanban-sprint-flow-board': 'Productivity & Lifestyle',
  'keyboard-event-key-code-inspector': 'Algorithms & Computer Science',
  'knots-mph-kph-converter': 'Science & Engineering',
  'koppen-climate-classifier': 'Science & Engineering',
  'late-payment-interest-chaser': 'Finance & Money',
  'latin-date-kalends-nones': 'Museum & Collection',
  'leap-year-weekday-finder': 'Productivity & Lifestyle',
  'led-current-limiting-resistor': 'Science & Engineering',
  'led-watt-equivalent-calculator': 'Science & Engineering',
  'loan-amortization-schedule': 'Finance & Money',
  'long-division-trainer': 'Mathematics',
  'ltv-mortgage-calculator': 'Finance & Money',
  'luhn-check-digit-validator': 'Algorithms & Computer Science',
  'lumen-lux-calculator': 'Science & Engineering',
  'lunar-tide-simulator': 'Interactive Art & Living Worlds',
  'make-change-trainer': 'Finance & Money',
  'map-projection-distortion-lab': 'Interactive Art & Living Worlds',
  'markdown-table-ascii-generator': 'Algorithms & Computer Science',
  'markup-vs-margin-calculator': 'Finance & Money',
  'mattress-size-converter': 'Home & DIY',
  'mean-arterial-pressure-calculator': 'Health & Fitness',
  'mean-median-mode-stdev': 'Mathematics',
  'mean-median-mode-trainer': 'Mathematics',
  'meat-internal-temperature-guide': 'Culinary & Food Science',
  'meeting-time-zone-planner': 'Productivity & Lifestyle',
  'messier-catalogue-hall': 'Astronomy & Space',
  'meteor-shower-sky-lab': 'Interactive Art & Living Worlds',
  'mime-type-lookup-table': 'Algorithms & Computer Science',
  'mohs-hardness-gallery': 'Museum & Collection',
  'moon-phases-eclipse-geometry': 'Astronomy & Space',
  'mostusefulmaps': 'Science & Engineering',   // the site's own map: offline world map, geodesic
                                                // measuring, Plus Codes, grid refs, and a driving
                                                // layer (vehicle-aware routes, OSM speed limits,
                                                // live traffic where it is free, weather at ETA)
  'mortgage-overpayment-calculator': 'Finance & Money',
  'mulch-coverage-calculator': 'Home & DIY',
  'museum-tombstone-label': 'Museum & Collection',
  'nanoid-generator': 'Algorithms & Computer Science',
  'nato-phonetic-alphabet-trainer': 'Writing & Language',
  'nato-phonetic-speller': 'Writing & Language',
  'nature-id-trainer': 'Science & Engineering',
  'nd-filter-exposure-calculator': 'Productivity & Lifestyle',
  'note-frequency-calculator': 'Music & Audio',
  'notice-period-end-date-calculator': 'Finance & Money',
  'number-to-words-cheque-writer': 'Finance & Money',
  'orbital-mechanics-playground': 'Astronomy & Space',
  'order-of-operations-bodmas-trainer': 'Mathematics',
  'oven-gas-mark-temperature-converter': 'Culinary & Food Science',
  'overnight-shift-duration-calculator': 'Productivity & Lifestyle',
  'overtime-pay-calculator': 'Finance & Money',
  'ovulation-fertile-window-calculator': 'Health & Fitness',
  'paper-size-iso-us-converter': 'Productivity & Lifestyle',
  'parts-of-speech-trainer': 'Writing & Language',
  'passport-photo-size-guide': 'Productivity & Lifestyle',
  'percentage-change-calculator': 'Mathematics',
  'periodic-table-quiz': 'Arcade',
  'phenology-gdd-calendar-lab': 'Interactive Art & Living Worlds',
  'pigment-cabinet-of-colour': 'Museum & Collection',
  'planet-surface-3d-explorer': 'Astronomy & Space',
  'pool-spa-volume-calculator': 'Home & DIY',
  'pregnancy-due-date-calculator': 'Health & Fitness',
  'pregnancy-weight-gain-guide': 'Health & Fitness',
  'prime-factorisation-trainer': 'Mathematics',
  'print-dpi-photo-size-calculator': 'Productivity & Lifestyle',
  'pro-rata-salary-calculator': 'Finance & Money',
  'project-profitability-estimator': 'Finance & Money',
  'projector-throw-distance-calculator': 'Home & DIY',
  'protein-daily-intake-calculator': 'Health & Fitness',
  'px-rem-em-unit-converter': 'Algorithms & Computer Science',
  'pythagoras-calculator': 'Mathematics',
  'qtc-heart-interval-calculator': 'Health & Fitness',
  'quadratic-solver': 'Mathematics',
  'query-string-parser': 'Algorithms & Computer Science',
  'radians-degrees-converter': 'Mathematics',
  'rain-shadow-orographic-lift-lab': 'Interactive Art & Living Worlds',
  'rainwater-harvest-calculator': 'Home & DIY',
  'rainwater-harvest-tank-simulator': 'Interactive Art & Living Worlds',
  'ratio-proportion-calculator': 'Mathematics',
  'rc-time-constant-calculator': 'Science & Engineering',
  'redundancy-notice-calculator': 'Finance & Money',
  'rental-yield-calculator': 'Finance & Money',
  'retainer-capacity-planner': 'SaaS & Business Killers',
  'rf-link-budget-fresnel-planner': 'Science & Engineering',
  'rhyme-finder': 'Writing & Language',
  'rice-water-ratio-calculator': 'Culinary & Food Science',
  'ring-size-converter': 'Productivity & Lifestyle',
  'river-meander-lab': 'Interactive Art & Living Worlds',
  'rock-cycle-mineral-id-lab': 'Interactive Art & Living Worlds',
  'roman-coin-denominations': 'Museum & Collection',
  'roman-numeral-converter': 'Mathematics',
  'rounding-estimation-trainer': 'Mathematics',
  'rule-of-72-doubling-calculator': 'Finance & Money',
  'running-split-pace-calculator': 'Sports',
  'saas-churn-revenue-impact': 'SaaS & Business Killers',
  'sales-commission-calculator': 'Finance & Money',
  'sand-dune-lab': 'Interactive Art & Living Worlds',
  'schengen-90-180-day-calculator': 'Productivity & Lifestyle',
  'scientific-notation-sigfig-calculator': 'Mathematics',
  'scrabble-score-calculator': 'Arcade',
  'screen-ppi-calculator': 'Productivity & Lifestyle',
  'semver-compare-bump-calculator': 'Algorithms & Computer Science',
  'seven-wonders-hall': 'Museum & Collection',
  'shift-labour-cost-planner': 'Interactive Art & Living Worlds',
  'shoe-size-converter': 'Productivity & Lifestyle',
  'skip-hire-volume-calculator': 'Home & DIY',
  'sleep-debt-calculator': 'Lucid Dreaming & Sleep',
  'small-claims-lba-generator': 'Finance & Money',
  'snowflake-crystal-lab': 'Interactive Art & Living Worlds',
  'solar-system-3d-orrery': 'Astronomy & Space',
  'solar-system-size-comparison': 'Astronomy & Space',
  'speaker-ohm-wiring-calculator': 'Science & Engineering',
  'speed-distance-time-calculator': 'Mathematics',
  'speed-reading-trainer': 'Writing & Language',
  'sphere-cylinder-cone-volume': 'Mathematics',
  'srt-subtitle-time-shifter': 'Algorithms & Computer Science',
  'starling-murmuration': 'Interactive Art & Living Worlds',
  'stone-pounds-kg-weight-converter': 'Science & Engineering',
  'stripe-paypal-fee-calculator': 'Finance & Money',
  'sudoku-trainer': 'Arcade',
  'sundial-designer-gnomonics': 'Astronomy & Space',
  'sunrise-sunset-calculator': 'Astronomy & Space',
  'svg-path-optimizer-cleaner': 'Algorithms & Computer Science',
  'syllable-counter': 'Interactive Art & Living Worlds',
  'synonym-finder': 'Writing & Language',
  'tabata-interval-timer': 'Health & Fitness',
  'tap-drill-size-chart': 'Science & Engineering',
  'tectonic-plate-drift-calculator': 'Science & Engineering',
  'tenancy-deposit-calculator': 'Finance & Money',
  'text-case-converter': 'Algorithms & Computer Science',
  'tidal-window-crossing-planner': 'Science & Engineering',
  'timelapse-interval-calculator': 'Productivity & Lifestyle',
  'times-tables-drill-trainer': 'Mathematics',
  'tip-calculator': 'Finance & Money',
  'tip-split-bill-per-person': 'Finance & Money',
  'tire-size-comparison-calculator': 'Productivity & Lifestyle',
  'tongue-twister-trainer': 'Writing & Language',
  'tornado-fujita-lab': 'Interactive Art & Living Worlds',
  'true-scale-of-space-3d': 'Astronomy & Space',
  'tsunami-runup-simulator': 'Interactive Art & Living Worlds',
  'turkey-thaw-cook-time': 'Culinary & Food Science',
  'tv-viewing-distance-calculator': 'Home & DIY',
  'typing-speed-test': 'Writing & Language',
  'ucas-tariff-points-calculator': 'Finance & Money',
  'uk-alcohol-units-calculator': 'Health & Fitness',
  'uk-counties-quiz': 'Arcade',
  'uk-hallmark-decoder': 'Museum & Collection',
  'uk-holiday-entitlement-calculator': 'Finance & Money',
  'uk-postcode-formatter': 'Productivity & Lifestyle',
  'user-agent-browser-fingerprint-analyzer': 'Algorithms & Computer Science',
  // Interactive world-wonder visualizations added 2026-12-19.
  'earth-day-night-orbiter': 'Astronomy & Space',
  'cosmic-distance-zoom': 'Astronomy & Space',
  'deep-sea-pressure-lens': 'Science & Engineering',
  'urban-heat-island-lab': 'Science & Engineering',
  'river-oxbow-studio': 'Science & Engineering',
  'mycelium-network-explorer': 'Interactive Art & Living Worlds',
  'coral-bleaching-scenario-lab': 'Aquatics & Fishkeeping',
  'language-family-constellation': 'Writing & Language',
  'microbiome-petri-lab': 'Science & Engineering',
  'ocean-current-conveyor': 'Science & Engineering',
  // Universe study tools added 2026-12-19.
  'moon-phase-eclipse-lab': 'Astronomy & Space',
  'exoplanet-transit-lab': 'Astronomy & Space',
  'stellar-life-cycle-lab': 'Astronomy & Space',
  'black-hole-horizon-lab': 'Astronomy & Space',
  'galaxy-rotation-lab': 'Astronomy & Space',
  'cosmic-expansion-lab': 'Astronomy & Space',
  'pulsar-timing-lab': 'Astronomy & Space',
  'light-travel-lab': 'Astronomy & Space',
  'neutron-star-lab': 'Astronomy & Space',
  'habitable-zone-lab': 'Astronomy & Space',
  'vat-gst-sales-tax-calculator': 'Finance & Money',
  'vcard-contact-generator': 'Algorithms & Computer Science',
  'venn-diagram-visualiser': 'Mathematics',
  'video-bitrate-file-size-calculator': 'Algorithms & Computer Science',
  'volcanic-eruption-simulator': 'Interactive Art & Living Worlds',
  'voltage-divider-calculator': 'Science & Engineering',
  'waist-to-height-ratio': 'Health & Fitness',
  'wheelbuilding-spoke-length-calculator': 'Science & Engineering',
  'wholesale-pricing-margin-calculator': 'Finance & Money',
  'wifi-speed-bandwidth-calculator': 'Algorithms & Computer Science',
  'wildfire-behaviour-lab': 'Interactive Art & Living Worlds',
  'wind-chill-calculator': 'Science & Engineering',
  'wind-triangle-flight-planner': 'Science & Engineering',
  'wind-wave-fetch-forecaster': 'Science & Engineering',
  'world-capitals-quiz': 'Arcade',
  'yeast-fresh-instant-converter': 'Culinary & Food Science',
  'younger-futhark-runes': 'Museum & Collection',
  // 2026-12-19 — ten offline classroom tools for planning, preparation and review.
  'teacher-lesson-plan-builder': 'Education & Teaching',
  'teacher-seating-planner': 'Education & Teaching',
  'teacher-rubric-builder': 'Education & Teaching',
  'teacher-differentiation-worksheet-generator': 'Education & Teaching',
  'teacher-exit-ticket-generator': 'Education & Teaching',
  'teacher-attendance-register': 'Education & Teaching',
  'teacher-homework-planner': 'Education & Teaching',
  'teacher-flashcard-studio': 'Education & Teaching',
  'teacher-math-word-problems': 'Education & Teaching',
  'teacher-printable-word-search': 'Education & Teaching',
  // 2026-12-19 — ten offline reading, reference and learning tools.
  'reading-log-stats': 'Reading & Learning',
  'library-loan-renewal-planner': 'Reading & Learning',
  'reading-goal-planner': 'Reading & Learning',
  'tbr-reading-list-prioritizer': 'Reading & Learning',
  'book-club-discussion-guide': 'Reading & Learning',
  'reading-notes-highlights-index': 'Reading & Learning',
  'personal-library-catalogue': 'Reading & Learning',
  'reading-recommendation-matcher': 'Reading & Learning',
  'bibliography-deduplicator': 'Reading & Learning',
  'accessible-reading-plan-builder': 'Reading & Learning',
  // 2026-12-19 — ten offline plumbing and drainage tools.
  'plumber-materials-takeoff': 'Plumbing & Drainage',
  'plumber-job-quote-calculator': 'Plumbing & Drainage',
  'plumber-pressure-flow-log': 'Plumbing & Drainage',
  'plumber-drainage-fall-planner': 'Plumbing & Drainage',
  'plumber-thermal-expansion-planner': 'Plumbing & Drainage',
  'plumber-pipe-insulation-estimator': 'Plumbing & Drainage',
  'plumber-job-safety-planner': 'Plumbing & Drainage',
  'plumber-water-heater-recovery': 'Plumbing & Drainage',
  'plumber-job-schedule-planner': 'Plumbing & Drainage',
  'plumber-job-report-builder': 'Plumbing & Drainage',
  // 2026-12-19 — ten offline professional veterinary workflow tools.
  'veterinary-weight-trend': 'Veterinary Practice',
  'veterinary-lab-result-log': 'Veterinary Practice',
  'veterinary-medication-inventory': 'Veterinary Practice',
  'veterinary-vaccination-planner': 'Veterinary Practice',
  'veterinary-dental-exam-record': 'Veterinary Practice',
  'veterinary-anesthesia-monitor': 'Veterinary Practice',
  'veterinary-treatment-plan': 'Veterinary Practice',
  'veterinary-client-consent-report': 'Veterinary Practice',
  'veterinary-referral-summary': 'Veterinary Practice',
  'veterinary-appointment-scheduler': 'Veterinary Practice',
  // 2026-12-19 — ten offline hairdressing and barbering professional tools.
  'hairdressing-colour-mix-calculator': 'Hairdressing & Barbering',
  'hairdressing-client-consultation-record': 'Hairdressing & Barbering',
  'hairdressing-chemical-service-history': 'Hairdressing & Barbering',
  'hairdressing-haircut-measurement-log': 'Hairdressing & Barbering',
  'hairdressing-service-costing-planner': 'Hairdressing & Barbering',
  'hairdressing-product-reorder-planner': 'Hairdressing & Barbering',
  'hairdressing-tool-sanitisation-log': 'Hairdressing & Barbering',
  'hairdressing-client-aftercare-summary': 'Hairdressing & Barbering',
  'hairdressing-staff-training-log': 'Hairdressing & Barbering',
  'hairdressing-salon-checklist': 'Hairdressing & Barbering',
  // Ten offline mobile wireless awareness and transparency tools.
  'mobile-wireless-xray': 'Mobile Wireless Lab',
  'mobile-bluetooth-lens': 'Mobile Wireless Lab',
  'mobile-wifi-channel-lab': 'Mobile Wireless Lab',
  'mobile-cellular-generation-lens': 'Mobile Wireless Lab',
  'mobile-radio-spectrum-atlas': 'Mobile Wireless Lab',
  'mobile-connection-timeline': 'Mobile Wireless Lab',
  'mobile-wireless-privacy-receipt': 'Mobile Wireless Lab',
  'mobile-rf-wave-visualizer': 'Mobile Wireless Lab',
  'mobile-wireless-field-journal': 'Mobile Wireless Lab',
  'mobile-signal-quality-trend': 'Mobile Wireless Lab',
  // Ten evidence-focused RF tools and one identifier-free public ADS-B viewer.
  'rf-disclosure-comparator': 'RF Evidence Lab',
  'rf-limit-unit-converter': 'RF Evidence Lab',
  'rf-power-density-estimate': 'RF Evidence Lab',
  'rf-duty-cycle-averager': 'RF Evidence Lab',
  'rf-uncertainty-calculator': 'RF Evidence Lab',
  'rf-evidence-ledger': 'RF Evidence Lab',
  'rf-scenario-comparer': 'RF Evidence Lab',
  'rf-measurement-checklist': 'RF Evidence Lab',
  'rf-source-quality-checker': 'RF Evidence Lab',
  'rf-claim-terminology': 'RF Evidence Lab',
  'adsb-public-snapshot-map': 'RF Evidence Lab',
  // Ten offline Christmas cooking tools with nostalgic kitchen styling.
  'xmas-mince-pie-batch': 'Christmas Kitchen',
  'xmas-pudding-steam-planner': 'Christmas Kitchen',
  'xmas-cake-icing-planner': 'Christmas Kitchen',
  'xmas-gingerbread-decorate': 'Christmas Kitchen',
  'xmas-trifle-layer-planner': 'Christmas Kitchen',
  'xmas-cinnamon-roll-proof': 'Christmas Kitchen',
  'xmas-gravy-consistency': 'Christmas Kitchen',
  'xmas-sprout-tray-planner': 'Christmas Kitchen',
  'xmas-christmas-breakfast': 'Christmas Kitchen',
  'xmas-pastry-fold-planner': 'Christmas Kitchen'
};

function getCategory(name) {
  if (categoryMap[name]) return categoryMap[name];
  if (importedSalvageMap[name]) return importedSalvageMap[name];
  if (imported05a89Map[name]) return imported05a89Map[name];
  if (gapFillMap[name]) return gapFillMap[name];
  if (sportsList.includes(name)) return 'Sports';
  if (demosList.includes(name)) return 'Mind-Blowing Demos';
  if (csList.includes(name)) return 'Algorithms & Computer Science';
  if (wellbeingList.includes(name)) return 'Wellbeing & Community';
  if (survivalList.includes(name)) return 'Survival & Emergency Readiness';
  if (homeDIYList.some(s => name.includes(s))) return 'Home & DIY';
  if (astronomyList.some(s => name.includes(s))) return 'Astronomy & Space';
  if (aiList.some(s => name.includes(s))) return 'AI & Autonomous Agents';
  if (dogList.some(s => name.includes(s))) return 'Dogs & Canine Care';
  if (birdingList.some(s => name.includes(s))) return 'Birdwatching & Ornithology';
  if (remedyList.some(s => name.includes(s))) return 'Natural Remedies & Herbs';
  if (lucidList.some(s => name.includes(s))) return 'Lucid Dreaming & Sleep';
  if (interactiveArtList.some(s => name.includes(s))) return 'Interactive Art & Living Worlds';
  if (saasKillerList.some(s => name.includes(s))) return 'SaaS & Business Killers';
  if (aquariumList.some(s => name.includes(s))) return 'Aquatics & Fishkeeping';
  if (animeList.some(s => name.includes(s))) return 'Anime & Otaku Culture';
  if (culinaryList.some(s => name.includes(s))) return 'Culinary & Food Science';
  if (slList.some(s => name.includes(s))) return 'Virtual Worlds & Gaming';
  // MrProphecy minigames — checked first so they keep their own category
  // when this script is re-run (it overwrites categories every time).
  if (name.startsWith('mrprophecy-')) return 'Arcade';
  if (musicList.some(s => name.includes(s))) return 'Music & Audio';
  if (healthList.some(s => name.includes(s))) return 'Health & Fitness';
  if (financeList.some(s => name.includes(s))) return 'Finance & Money';
  if (museumList.some(s => name.includes(s))) return 'Museum & Collection';
  if (mathList.some(s => name.includes(s))) return 'Mathematics';
  if (scienceList.some(s => name.includes(s))) return 'Science & Engineering';
  if (writingList.some(s => name.includes(s))) return 'Writing & Language';
  return 'Productivity & Lifestyle';
}

// Decode HTML entities so catalogue titles/descriptions read as plain text
// (titles are rendered as text, so a literal "&amp;" would show up verbatim).
function decodeEntities(str) {
  return String(str)
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#x27;/gi, "'")
    .replace(/&mdash;/g, '\u2014')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&hellip;/g, '\u2026')
    .replace(/&ldquo;/g, '\u201C')
    .replace(/&rdquo;/g, '\u201D')
    .replace(/&lsquo;|&rsquo;/g, '\u2019')
    .replace(/&thinsp;/g, '\u2009')
    .replace(/&times;/g, '\u00D7')
    .replace(/&deg;/g, '\u00B0')
    .replace(/&minus;/g, '\u2212')
    .replace(/&plusmn;/g, '\u00B1')
    .replace(/&frac12;/g, '\u00BD')
    .replace(/&frac14;/g, '\u00BC')
    .replace(/&frac34;/g, '\u00BE')
    .replace(/&sup2;/g, '\u00B2')
    .replace(/&sup3;/g, '\u00B3')
    .replace(/&prime;/g, '\u2032')
    .replace(/&Prime;/g, '\u2033')
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)));
}

const manifest = files.map(file => {
  const base = file.replace(/\.html$/, '');
  const filePath = path.join(cardsDir, file);
  const html = fs.readFileSync(filePath, 'utf8');
  // Optional explicit publication date used by the homepage's Latest tools block.
  const addedMatch = html.match(/<!--\s*added:\s*(\d{4}-\d{2}-\d{2})\s*-->/i);

  // Extract title from first <h2>
  const h2Match = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  let title = '';
  // Always derive id from the filename slug: <h2> ids are not unique across
  // cards (23 collisions found), and duplicate ids break DOM lookups.
  let id = base + '-title';
  if (h2Match) {
    let rawTitle = h2Match[1];
    rawTitle = rawTitle.replace(/<(span|div|small|p)[^>]*>[\s\S]*?<\/\1>/gi, '');
    title = decodeEntities(rawTitle.replace(/<[^>]+>/g, '')).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  }
  if (!title) {
    title = base.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  // Extract description
  const pMatch = html.match(/<p[^>]*class=["'][^"']*(?:desc|description|small)["'][^>]*>([\s\S]*?)<\/p>/i) ||
                 html.match(/<p[^>]*>([\s\S]*?)<\/p>/i) ||
                 html.match(/<div[^>]*style=["'][^"']*rgba\(230,\s*250,\s*255[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  let description = '';
  if (pMatch) {
    description = decodeEntities(pMatch[1].replace(/<[^>]+>/g, '')).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
    if (description.length > 200) description = description.substring(0, 197) + '...';
  }
  if (!description) {
    description = `Instant, free online ${title.replace(/^[^\w\s]+/, '').trim()} tool. No signup required.`;
  }

  const entry = {
    id,
    name: base,
    title,
    description,
    category: getCategory(base),
    file: file,
    path: `cards/${file}`
  };
  if (addedMatch) entry.added = addedMatch[1];
  return entry;
});

// --check: rebuild the manifest from the card files and verify the checked-in
// cards/cards.json still matches (drift gate for verify.sh). No writes.
const CHECK = process.argv.includes('--check');
const serialized = JSON.stringify(manifest, null, 2);
// The lite tier is a slug lookup, not an ordered feed. Grouping rows by
// category keeps repeated category strings together and materially improves
// gzip compression without changing any public title, slug or category.
const liteManifest = manifest.map(m => [m.name, m.title, m.category])
  .sort((a, b) => a[2].localeCompare(b[2]) || a[0].localeCompare(b[0]));
const liteSerialized = JSON.stringify(liteManifest);

if (CHECK) {
  let onDisk = null;
  try { onDisk = fs.readFileSync(outputFile, 'utf8'); } catch (e) { onDisk = null; }
  let liteOnDisk = null;
  try { liteOnDisk = fs.readFileSync(liteOutputFile, 'utf8'); } catch (e) { liteOnDisk = null; }
  if (liteOnDisk !== liteSerialized) {
    console.error('DRIFT: cards/cards-lite.json is stale or missing — run: node generate-cards-json.js');
    process.exit(1);
  }
  if (onDisk !== serialized) {
    const disk = onDisk !== null ? JSON.parse(onDisk) : [];
    const byName = new Map(disk.map(c => [c.name, c]));
    let shown = 0;
    for (const c of manifest) {
      const d = byName.get(c.name);
      const differs = !d || JSON.stringify(d) !== JSON.stringify(c);
      if (differs && shown < 10) {
        console.error(`DRIFT: ${c.name} — ${d ? 'content differs' : 'missing from cards.json'}`);
        shown += 1;
      }
    }
    if (disk.length !== manifest.length) {
      console.error(`DRIFT: entry count — cards.json has ${disk.length}, files produce ${manifest.length}`);
    }
    console.error('catalogue stale — run: node generate-cards-json.js');
    process.exit(1);
  }
  console.log(`catalogue OK — cards.json matches all ${manifest.length} card files`);
  process.exit(0);
}

fs.writeFileSync(outputFile, serialized);
fs.writeFileSync(liteOutputFile, liteSerialized);
console.log(`✅ cards.json updated with ${manifest.length} cards`);
console.log(`✅ cards-lite.json updated — ${(liteSerialized.length / 1024).toFixed(0)} KB compact (positional name/title/category rows)`);
