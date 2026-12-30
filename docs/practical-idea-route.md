# Practical idea route

Audited against the 100 supplied idea records on 2026-12-23. The Batch 1–4
practical-card and workbench work is implemented in this release; completed
batches must not be recreated. The generator and catalogue registrations are
the implementation source of truth.

## Built in the current local batches

- **Batch 1:** ideas 29–32, 34–41, and 44–47, plus 50–53 (20 cards).
- **Batch 2:** ideas 33, 42–43, 48–49, and 54–68 (20 cards). Together
  Batches 1 and 2 cover every idea from **29 through 68 exactly once**.
- **Batch 3:** ideas **69–88** (20 cards), in the order recorded by
  `scripts/practical_planning_batch3.py`.
- **Batch 4:** ideas **1–20**, routed as catalogue-wide local-first framework
  work rather than 20 unrelated planning cards. The workbench is
  `workspace.html`; its optional tool drawer is enabled with `?workspace=1`.

The source-ID audit has no gaps or duplicates across the completed batches:
1–20 in Batch 4 and 29–88 in Batches 1–3. Ideas 21–22 are implemented below;
23–28 remain framework-routed and 89–100 remain individual-card candidates.

## Batch 4 implementation and boundaries

| ID | Idea | Local route and honest boundary |
| --- | --- | --- |
| 1 | Tool Journey Builder | Two-to-five-step local recipes, optional output-to-input handoff, and shareable recipe links. |
| 2 | Constraint Search | Time, effort, cost, device, privacy, accessibility, and offline filters. Time/effort are estimates from published inputs, not benchmarks. |
| 3 | Reusable Input Presets | Named local presets, filled links, and preset-link import. Password, file, hidden, and disabled controls are excluded from capture. |
| 4 | What-If Scenario Bench | Sequential same-origin local runs with a comparison table. Network-dependent tools are refused; this is not a simultaneous in-card bench. |
| 5 | Input History & Rewind | Local input history, rewind controls, journals, and filled links. |
| 6 | Result Receipt | Copy, print, download, and save inputs, outputs, assumptions, sources, and review/update information. Missing metadata is stated rather than invented. |
| 7 | Calculation Explainer | Published method, inputs, outputs, sources, and derivation/unit trail; no formula is invented when none is published. |
| 8 | Range & Uncertainty Mode | Numeric endpoint/sample scans and observed output ranges. These are endpoint observations, not statistical confidence intervals. |
| 9 | Unit Chain Visualiser | Ordered input/method/output unit trail, using published derivation steps when available and warning when units are incomplete. |
| 10 | Data Freshness Labels | Explicit source-review dates are separated from catalogue/spec update dates. The generated specs currently contain 189 populated `reviewed` dates; other tools do not publish one. |
| 11 | Offline Field Kits | Explicitly created, bounded Cache Storage kits from the saved toolbox; caching only happens after the user presses the button. |
| 12 | Low-Bandwidth Mode | Opt-in lite catalogue payload plus reduced workbench animation and imagery. The ordinary home catalogue remains the full-payload default. |
| 13 | Catalogue Command Palette | Keyboard-first tool and action search with focus return. |
| 14 | Visual Tool Taxonomy | Interactive category map with an optional published relationship graph; the map remains usable if that graph is unavailable. |
| 15 | Time-to-Outcome Insights | Private local open-to-export measurements; no analytics service or automatic capture event is treated as an outcome. |
| 16 | Guided Tool Issue Reporter | Exportable local report with steps, captured inputs, observed/expected results, and browser details; review before sending. |
| 17 | Review Reminders | Local recheck dates, due reminders, and completion state. |
| 18 | Result Share Cards | Escaped text and self-contained static HTML cards with context, assumptions, sources where published, limitations, and freshness information. |
| 19 | Cross-Tool Data Portability | JSON export/import for workbench records and the toolbox. Toolbox import is a separate explicit opt-in; nothing is uploaded. |
| 20 | Offline Readiness Checker | Reviewed egress classification plus local kit-cache status. Offline-ready is not a guarantee that every third-party service remains available. |

The generated capability manifest is `workspace-metadata.json`, built by
`scripts/build-workspace-metadata.py`. It contains **2,846 tools**, with
**2,762 classified offline-ready** and **24 network-dependent** entries. The
manifest is workbench-only and is not added to the home page's critical path.

## Validation for the current release

- `npm test` — **871/871 tests passed**.
- `npm run verify:deep` — **18 checks passed**; `VERIFY PASSED` with one
  service-worker behavioural-test note. The behavioural suites are included
  in `npm test`.
- `node scripts/perf-budget.js --verbose` passed. First paint **41.3 KB**, first
  screen **151.1 KB**; `index.html` **14.0 / 25.9 KB**, `explore.js`
  **26.4 / 26.5 KB**, and `toolbox.js` **13.9 / 14.0 KB**. The lite-catalogue
  budget is **65 KiB**, based on its measured **63.5 KB gzip** payload.
- `python3 scripts/build-tool-fullpages.py --check` — **2,846 pages match the
  cards**.
- `node scripts/build-tool-specs.js --check` — **2,786 specs across 45
  categories; content matches**.
- `python3 scripts/build-workspace-metadata.py --check` — **2,846 tools**.
- Native Chromium on the current checkout: workspace desktop/mobile and drawer
  checks **6/6**, accessibility profile controls/JSON import/shared-chrome and
  ordinary-tool checks **5/5**, and catalogue-tour first-visit, replay,
  keyboard, fallback and mobile checks **3/3**.
- The earlier Batch 4 lite-catalogue and offline-kit harnesses also passed with
  **2,762 of 2,786** visible offline-ready rows, BMI samples **19.6, 22.9, 26.1**
  (observed range **19.6–26.1**), and **24** cached offline-kit entries.

This release uses `v76-2026-12-23` cache/version constants and `?v=76` shared
asset URLs. `scripts/sync-asset-versions.py` is the final build step that keeps
those references together; a future release must move `CACHE_VERSION`,
`home-core.js` `APP_VERSION`, and generated asset references together rather
than hand-editing generated pages.

## Remaining ideas — do not drop

### Catalogue-wide features and framework work (ideas 21–28)

These are not individual planning-card assignments. Route them through the
relevant catalogue, cross-tool, accessibility, or developer framework rather
than silently turning them into unrelated tools.

| ID | Idea | Route |
| --- | --- | --- |
| 21 | Accessibility Preference Profile | Accessibility framework (implemented) |
| 22 | First-Visit Catalogue Tour | Catalogue onboarding feature (implemented) |
| 23 | Search by Units & Outputs | Catalogue discovery feature |
| 24 | Tool Suitability Profiles | Catalogue metadata/framework |
| 25 | Method Comparison | Calculation-tool framework |
| 26 | Validation Explainer | Shared card/framework validation |
| 27 | Tool Payload Label | Catalogue performance feature |
| 28 | Tool Regression Test Builder | Developer tooling, not a catalogue card |

Idea 21 is implemented in the shared toolbox/chrome and the workbench's
Accessibility panel. Its five settings (motion, contrast, target size, input
guidance and reading size) persist in `mp.accessibility.preferences.v1` and
can be downloaded, copied or imported as a versioned JSON profile. The
presentation aids apply to the shared site chrome; input guidance does not
detect a visitor's input method, and higher contrast or larger controls are
not a WCAG-conformance claim or a guarantee for third-party tool content.

Idea 22 is implemented by `catalogue-tour.js` and `catalogue-tour.css`, with a
small loader only on `index.html`. Its four non-modal steps cover search,
browse shortcuts/categories, My toolbox, and the full list. A first visit may
open after `load`, but seen state, deep links, focused form controls, and open
panels suppress automatic launch. Dismissal is stored only in
`mp.catalogue-tour.v1`; the home replay link remains a native help fallback.
Only **Show me** highlights or scrolls, and the tour never fetches the
catalogue, opens/warms the toolbox, or schedules idle work. A failed or broken
replay follows `help.html#catalogue-tour-help` instead of leaving a dead
control. Ideas **23–28** remain framework candidates until their own
implementations are recorded.

### Remaining individual-card candidates (ideas 89–100)

These remain unbuilt and are candidates for a later twenty-card batch:

89. WebSocket Inspector
90. OpenAPI Playground
91. Schema Migration Dry-Run
92. ER Diagram Studio
93. Data Model Visualizer
94. Architecture Diagram Studio
95. Package Dependency Diff
96. Release Train Planner
97. Silent Brainstorm Timer
98. Receipt & Warranty Archive
99. Photo Metadata Viewer
100. API Contract Diff

Any future network-capable implementation must be explicitly scoped and
reviewed. The Batch 3 HTTP, webhook, and GraphQL cards are offline aids only.
