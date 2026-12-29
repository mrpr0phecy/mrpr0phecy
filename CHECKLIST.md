# Quality gate checklist

Research basis reviewed 2026-12-18 (UTC). This is an engineering checklist, not a claim of WCAG conformance, legal compliance, or complete browser coverage. Automated results never replace human review with assistive technology and real devices.

## Research translated into checks

| Area | Practical review questions | Automation in this repository / limits |
|---|---|---|
| Accessible structure and operation | Do controls have useful names and relationships? Can a keyboard user reach and operate interactive items? Is focus visible and predictable? Are labels, headings, landmarks, contrast, target size and error feedback usable? Use native HTML first; use ARIA only to supply missing semantics, not to imitate native controls. | `python3 scripts/check-a11y.py` checks selected static markup rules (labels/IDs, image alt, `_blank` rel, some unreachable click handlers). `node scripts/test-card.js cards/<slug>.html --nameless` checks card control names. `scripts/audit-pages.cjs` runs axe-core and a Tab smoke test where a compatible browser is installed. None proves WCAG conformance, actual focus visibility, screen-reader behavior, usable touch targets, or every interaction. Human keyboard/AT review remains required. |
| Browser security and privacy | Is user input kept as data, never executable HTML or script? Are URL parameters parsed/validated and safely reflected? Are exceptional inputs and failure paths handled? Does any request, storage, cookie, or third-party code contradict the page's privacy promise? | `python3 scripts/check-egress.py`, card tests, `npm run verify:deep`, and source review provide static/regression coverage. They do not constitute a dynamic request capture, penetration test, complete injection fuzzing, or legal privacy assessment. Never add tracking, cookies, third-party scripts, or outbound card requests without the approvals/policies in `AGENTS.md`. |
| Web platform and compatibility | Do date, number, locale, storage, clipboard, download, and URL APIs behave as the UI promises? Are supported browser features confirmed against current compatibility data, with graceful fallback where needed? | Use MDN for API semantics and Can I Use for feature support. Compatibility is feature-specific; this checklist run did not exercise multiple browser engines or older devices. Avoid assuming a modern API is universal. |
| Functional correctness / safety | Are formulas and boundary cases independently checked? Are units, jurisdiction, limits, source, and last-checked/reviewed date clear for health, legal, money, survival, and safety use? | Existing product tests and `scripts/check-finance.js`, `scripts/check-ymyl.js`, plus the accuracy-audit regression vectors. Choose independent reference calculations and edge/boundary vectors; a green test suite does not independently validate every result. |
| Performance and responsive use | Does the page stay within the viewport at 360 CSS px without horizontal scrolling? Is the initial screen light and responsive? Do interactions avoid long blocking work? | `npm run verify` includes repository-specific speed budgets; `scripts/perf-home.mjs` measures the home path when Chromium dependencies work. The focused page audit checks overflow at 360 px. No mobile browser/device or throttled run was completed in this audit. |
| Basic discoverability / document health | Does each page have a non-empty title and description? Do internal references resolve and generated catalogue counts agree? | `scripts/audit-pages.cjs` checks title/description for the focused set; `python3 scripts/check-links.py` checks internal references repository-wide; `npm run verify` checks generated consistency/counts. Metadata presence does not establish accuracy or search ranking. |

## Source material (reviewed 2026-12-18)

- [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) — W3C Recommendation dated 12 December 2024; use its testable success criteria as the baseline, not automated scans as proof of conformance.
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) — patterns, names/descriptions, keyboard support; prefer native HTML and follow the pattern's full interaction model when ARIA widgets are necessary.
- [OWASP Top 10:2025](https://owasp.org/Top10/) — current awareness taxonomy, including access control, misconfiguration, supply-chain, injection, insecure design, and exceptional-condition risks. It is not a complete security standard.
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) — concise topic-specific secure implementation guidance; consult the relevant sheet for a concrete risk rather than applying generic slogans.
- [MDN Web Docs](https://developer.mozilla.org/) — authoritative practical reference for HTML, CSS, JavaScript and Web APIs; verify behavior and fallback paths against the actual API.
- [Can I Use](https://caniuse.com/) — browser support tables; check the exact feature and browser range required by a change.
- [Playwright documentation](https://playwright.dev/) — browser automation with role-based locators, auto-waiting and browser engines; no Playwright package was installed for this run.
- [axe-core project documentation](https://github.com/dequelabs/axe-core) — automated WCAG checks; project reports an average 57% of WCAG issues found automatically and flags some cases as incomplete. It cannot establish conformance.
- [Lighthouse](https://developer.chrome.com/docs/lighthouse) — browser audits for performance, accessibility, SEO and best practices; use failures as investigation leads, not as the user's full experience.
- [UK Information Commissioner's Office](https://ico.org.uk/) — UK privacy/cookie regulator guidance. For consent and storage questions, consult the relevant ICO guidance; this checklist is not legal advice.

## Tools and versions in this audit

- Node.js `v22.22.3`; npm `10.9.8`; Python `3.11.2`.
- Scratch-only packages in `/tmp/tenv`: Puppeteer Core `26.3.0`, axe-core `4.14.1`, jsdom `31.3.0`, `@sparticuz/chromium` package `158.0.1`; the launched browser reported `HeadlessChrome/158.0.8127.0`.
- Playwright: not installed. The initial audit runner failed because `libnspr4.so` was absent; after adapting it to unpack the Chromium package's bundled shared libraries, Chromium launched successfully. axe-core and Puppeteer remain scratch-only; no production dependency was added.

## Focused run record — 2026-12-18

Scope: homepage plus 20 selected high-risk full tool pages. Risk selection intentionally covers high-consequence health/clinical calculations and jurisdiction/date-sensitive finance/legal calculations; it is a focused set, not a proven statistical ranking of all 2,726 tools.

Pages: `index.html`; `tool/bmi.html`; `tool/pregnancy-due-date-calculator.html`; `tool/egfr-creatinine-clearance-calculator.html`; `tool/news2-early-warning-score.html`; `tool/clinical-fluid-requirements-calculator.html`; `tool/weight-based-dose-calculator.html`; `tool/iv-drip-rate-infusion-calculator.html`; `tool/qtc-heart-interval-calculator.html`; `tool/chads2vasc-hasbled-calculator.html`; `tool/apgar-score-calculator.html`; `tool/abg-blood-gas-interpreter.html`; `tool/mortgage.html`; `tool/salary.html`; `tool/tax.html`; `tool/uk-stamp-duty-calculator.html`; `tool/tenancy-deposit-calculator.html`; `tool/debtpayoff.html`; `tool/uk-court-fee-calculator.html`; `tool/uk-limitation-period-calculator.html`; `tool/redundancy-notice-calculator.html`.

| Check | Result | Evidence / qualification |
|---|---|---|
| Title + meta description | **PASS — 21/21** | Python `HTMLParser` check on the named files. This verifies non-empty presence only, not copy quality. |
| Internal links | **PASS** | `python3 scripts/check-links.py`: 133,824 internal references across 5,637 pages resolved. Repository-wide, not limited to the focused set. |
| Card form accessible names | **PARTIAL — full catalogue sweep run** | Focused 20-card review passes after the mortgage currency fix. Fresh `node --max-old-space-size=6144 scripts/test-card.js --all --nameless` scanned all 2,726 cards and flagged 597 role-only controls across 258 cards (`/tmp/round3-card-sweep-ultimate.log`). This harness heuristic is not human screen-reader validation; triage by severity/context and fix in reviewed batches. |
| Regression guard | **PASS** | `node --test scripts/tests/a11y.test.js`; assertions now cover the prior astronomy and mortgage findings. |
| Accessibility static checks | **PASS (limited)** | `python3 scripts/check-a11y.py` scanned 2,816 files without a reported failure. It checks only its documented rules; card accessible-name check is separate. |
| Egress classifications | **PASS (static only)** | `python3 scripts/check-egress.py`: 25 classified, 0 problems. Not runtime traffic capture. |
| YMYL source + last-checked metadata | **FAIL — confirmed for 2 selected tools** | QTc (`cards/qtc-heart-interval-calculator.html`, `tools/qtc-heart-interval-calculator.html`) has no external source/checked date; redundancy (`cards/redundancy-notice-calculator.html`) only says “Check GOV.UK or ACAS” without a specific citation/date. Logged in `BUGS.md` and routed to the content specialist in `HANDOFF.md`; no legal/medical wording was changed. |
| Product tests | **PASS — 841/841** | `npm test` after Round 3 code and regression changes, including the sitemap-date regression; 0 failures. |
| Build and deep verification | **PASS** | `npm run build`; `npm run verify:deep` passed, 0 notes. Build regenerated published surfaces for the accessibility fixes in astronomy, mortgage, debt payoff, tax, eGFR, NEWS2, and weight-based dosing. |
| Counts / generated surfaces | **PASS (gate)** | Included in passing deep verification; no count drift reported. |
| Axe-core browser scan | **PASS — 20/20 tools; homepage axe clean** | `node scripts/audit-pages.cjs` ran HeadlessChrome 158 / axe-core 4.14.1. Initial run found shared voice-label, table-scroll, heading-order and target-size issues; after fixes, every selected tool page has zero reported axe violations. |
| Console errors / uncaught runtime exceptions | **PARTIAL / environment-limited** | No uncaught page errors on the 20 tools. Homepage had one `console.error` from failed `www.googletagmanager.com` request (`ERR_CONNECTION_CLOSED`) in the sandbox. This is a failed external request, not proof of a live-page error; production network behavior remains untested. |
| Mobile overflow at 360 px | **PASS — 20/20 tools + homepage** | Chromium audit at 360 CSS px; mortgage initially overflowed to 417px, fixed by wrapping the amortization chart header, then all 20 tools passed. |
| Desktop overflow at 1440 px | **PASS — 20/20 tools + homepage** | Same browser audit at 1440 CSS px; no horizontal overflow reported. |
| Keyboard smoke / actual assistive technology | **PARTIAL** | Automated audit pressed Tab eight times on each page and verified focus reached interactive elements; selected tools all pass. This is not a full keyboard task completion test and no human screen-reader review was performed. |
| Independent expected-value regression vectors for selected 20 tools | **PASS — automated output checks for all 20** | The focused set's results are covered by `scripts/check-ymyl.js` (BMI + tenancy deposit), `scripts/tests/accuracy-audit-001.test.js` (pregnancy + SDLT), `scripts/tests/clinical-tools.test.js` (eGFR, NEWS2, fluids, weight dose, IV drip, CHA₂DS₂-VASc, APGAR, ABG), `scripts/check-finance.js` (mortgage, salary, tax, debt payoff), `scripts/tests/legal-tools.test.js` (court fees + limitation periods), and `scripts/tests/accuracy-audit-007.test.js` (QTc + redundancy). These were run in this continuation; reference/derived expected values and boundary cases are documented in the test sources. This is automated interaction through jsdom—not a human hand calculation or real-browser session. |
| Human hand calculation / interactive browser review of 20 tools | **NOT TESTED** | Independent expected-value regressions now cover outputs for each selected tool, but no person manually operated all 20 in a browser or independently re-derived every vector during this run. Chromium remains blocked by missing `libnspr4.so`. |
| Dynamic URL/input security fuzzing and runtime request capture | **NOT TESTED** | Static egress and deep checks are not penetration testing or a browser network audit. |
| Cross-browser/device support and Lighthouse | **PARTIAL — Chromium only** | HeadlessChrome 158 was exercised at 360px/1440px and with 4× CPU + 3G-like network emulation on repeated navigation. No Firefox, WebKit/Safari engine, real mobile device, or Lighthouse binary is available in this sandbox; do not claim cross-browser certification. |

### Local browser runner

`scripts/audit-pages.cjs` is a focused Chromium + axe-core runner for the 21 paths listed above. It expects the scratch dependencies noted above and extracts the Chromium package's bundled Linux libraries into `/tmp` when needed. It reports missing title/description, 360px and 1440px overflow, axe violations, console/page errors and an eight-Tab keyboard smoke. The 20 tool pages pass; the homepage run exits non-zero for the blocked external analytics request in this sandbox. Do not treat that request failure as a verified production failure or silently suppress it.

## Follow-up order

1. Rerun `node scripts/audit-pages.cjs` in an environment with a compatible Chromium and Linux shared libraries; resolve and log actual failures, not inferred ones.
2. Complete a human keyboard and 360px review of the homepage plus this 20-tool set; use screen-reader spot checks for controls and dynamic results.
3. Regression vectors now exercise the selected 20 tools; finish the remaining human spot-checks by independently re-deriving representative normal/boundary/unit cases and operating the tools in a real browser when Chromium works.
4. Capture runtime requests and probe URL/input reflection safely; reconcile with the site's privacy statements and report any mismatch.
5. Triage the fresh full-sweep nameless-control report (`/tmp/round3-card-sweep-ultimate.log`, 597 flagged controls in 258 cards) by high consequence/common control patterns; verify actual labels and assistive-tech output before fixing in small batches with regression tests.

## Round 3: indexing, security, and template performance baseline — 2026-12-18

### Indexing signals, grouped by cause

| Cause | Result | Evidence / action |
|---|---|---|
| Robots exclusions / access control | **PASS for crawl directives; FAIL as confidentiality control** | `robots.txt` allows the site except selected internal markdown/docs paths and `_build/`, and points to `sitemap.xml`. Its comment correctly says those paths remain directly accessible. The repository is public; do not treat `Disallow` as access control. Internal-material intent is handed to the owner in `HANDOFF.md`. |
| Intentional noindex | **PASS** | Sitemap generator excludes 21 pages with `noindex`, including `404.html`, redirect/retired stubs, and specified noindex pages. `404.html` is `noindex,follow` and excluded. No noindex URL was found in the sitemap set. |
| Sitemap coverage / duplicates | **FAIL / specialist decision** | `python3 scripts/build-sitemap.py --check`: 5,616 unique URLs, 2,726 card-source fragments, 21 noindex pages excluded; set matches the generator. The source fragments are present as `/cards/<slug>.html` despite `tool/<slug>.html` being the documented full visitor page. Handed to Tools Specialist; no URL change made pending quality decision. |
| Canonical agreement | **FAIL / specialist decision** | Static comparison: 2,882 listed page canonicals match exact sitemap URLs; 6 sitemap URLs disagree with canonical paths; 2 other listed pages (`brand/spec.html`, `voice-samples/index.html`) have no canonical. All 5,616 local files exist and there are no duplicate sitemap URLs. Route-policy decisions are in `HANDOFF.md`; no URLs changed. |
| Redirects | **PASS (static)** | Found 11 meta-refresh pages; all have `noindex`, and all local targets exist. `python3 scripts/check-links.py` also passed 133,824 internal references across 5,637 pages. Live HTTP status/redirect behavior was not tested. |
| 404 behavior | **PASS (source-level)** | `404.html` carries `noindex,follow` and is excluded from the sitemap. No live HTTP 404 response was tested in production. |
| JavaScript-rendered content | **MIXED** | Homepage's first-screen content is server/static HTML and has repository lazy-catalogue tests. `tools-index.html` is a no-JS directory; `tool/<slug>.html` pages are generated full documents. `voice-samples/index.html` is sitemap-listed but inserts its clip list with JavaScript and lacks a description/canonical; handed to Tools Specialist to decide if it is intended as a search landing page. |
| Search Console manual actions | **NOT TESTED** | No Search Console evidence/access was available. Local SEO and sitemap checks cannot establish the Manual Actions panel or live index coverage. Owner/Tools Specialist to inspect and record. |
| SEO metadata scan | **PASS (limited)** | `python3 scripts/scan-seo.py`: 90 top-level pages scanned; zero warnings/failures. This scanner excludes nested pages and card fragments. |
| Internal link integrity | **PASS** | `python3 scripts/check-links.py`: all 133,824 internal references resolved. `python3 scripts/check-tool-graph.py`: 2,726 tools and 45 categories; all graph references resolve. |
| Sitemap `lastmod` | **PASS — no future dates; PARTIAL history provenance** | Added `--as-of` / `MP_SITEMAP_AS_OF` support and clamped future commit timestamps. Rebuilt with `MP_SITEMAP_AS_OF=2026-12-18`: 5,616 URLs unchanged, latest `lastmod=2026-12-18`, future count 0. `scripts/tests/sitemap-lastmod.test.js` passes. Shallow checkout still falls back to the supplied as-of date for paths without local history; a full-history release build is preferred. |

### Core Web Vitals / lab measurements by template

PageSpeed Insights could not be queried from this environment. The following are **local lab measurements only**, each a single cold run from `scripts/perf-home.mjs` at 4× CPU slowdown, 1.6 Mbps down and 150 ms RTT. They are not field CrUX data, not PSI results, and one run is noisy. Values in ms/KB gzip:

| Template / representative URL | FCP | LCP | Initial transfer | Main-thread blocked / longest task | Full-scroll duration / long tasks / blocked | Result |
|---|---:|---:|---:|---:|---:|---|
| Homepage `index.html` | 1,164 | 1,164 | 159 KB | 374 / 323 | 3,560 / 9 / 289 | Lab only; first paint/LCP within the local 1.8s/2.5s budgets (`historical-size`, measured 2026-12-18 before later regeneration). |
| Interactive directory `tools.html` | 780 | 780 | 306 KB | 832 / 631 | 69,073 / 112 / 1,372 | Lab only; heavy scroll time and 306 KB initial transfer (`historical-size`, measured 2026-12-18 before later regeneration). |
| Static no-JS directory `tools-index.html` | 888 | 888 | 326 KB | 908 / 477 | 100,380 / 456 / 8,489 | Lab only; substantial long-scroll work, handoff for low-risk template review (`historical-size`, measured 2026-12-18 before later regeneration). |
| Full tool `tool/mortgage.html` | 832 | 832 | 93 KB | 83 / 133 | 540 / 0 / 0 | Lab only; first-paint/LCP and scroll are within harness thresholds (`historical-size`, measured 2026-12-18 before later regeneration). |
| Long-form tool guide `tools/mortgage.html` | 760 | 760 | 105 KB | 546 / 284 | 1,002 / 0 / 0 | Lab only; first-paint/LCP and scroll within harness thresholds (`historical-size`, measured 2026-12-18 before later regeneration). |

Repository `npm run verify:deep` also exercises deterministic homepage byte/performance budgets; that is not a field Core Web Vitals measurement. The complete raw audit outputs are in `/tmp/round3-perf-lab.log` and `/tmp/page-audit-round3-final.log` during this session.

### Round 3 fixes and remaining results

- Fresh full-catalogue card harness run: `node --max-old-space-size=6144 scripts/test-card.js --all --nameless` completed **ALL PASSED (2,726 cards)** for its card/runtime contracts. Its name heuristic flagged 597 controls across 258 cards; 86 cards also produced expected empty-input, console, or unavailable-network notes. Details: `/tmp/round3-card-sweep-ultimate.log`. This does not substitute for screen-reader review.
- Remediated all eight flagged controls in `cards/networth.html` with an accessible currency name and associations from visible calculation labels. `node scripts/test-card.js cards/networth.html --nameless` now reports no unnamed controls. Added this finance dashboard to the accessibility regression test.
- Remediated four flagged fields in `cards/rent.html`: named the currency selector and added dynamic person-specific names to custom split-ratio inputs. Focused `--nameless` rerun reports no unnamed controls. Regression test covers the rent card.
- The rent disclaimer currently displays a review date of 2026-12-23, five days after this audit date 2026-12-18. No date/content change made; verify actual review/source evidence and get owner approval before changing money wording (handoff in `HANDOFF.md`).
- Deeper Chromium testing exposed a real 360px issue on `tool/networth.html`: 385px overflow, seven axe target-size findings in narrow amount inputs, and its temporary toast outside landmarks while animating horizontally. Fixed the mobile grid and field widths, 44px remove-button targets, notification landmark/ARIA behavior, and offscreen horizontal motion. Focused rerun (`node scripts/audit-pages.cjs tool/networth.html tool/rent.html`) passed both pages at 360px/1440px with axe clean and passed **24/24 successive tool loads** under 4× CPU throttle and 3G-like network emulation. Before/after logs: `/tmp/networth-audit-deep.log`, `/tmp/networth-rent-stress.log`.
- This browser stress run is **Chromium-only**. Firefox/WebKit/Safari engines are not installed or available here, so cross-engine behavior remains unverified; the runner now accepts paths from its fixed audit list for focused page checks and includes repeated constrained-network navigation.
- Final validation after the layout fix: `npm test` **841 passed, 0 failed**; `MP_SITEMAP_AS_OF=2026-12-18 npm run verify:deep` passed with **0 notes**. `scripts/check-size-claims.py` also passed after marking pre-regeneration performance figures as historical, and `git diff --check` is clean.
- After both finance-card accessibility fixes and regeneration: `npm test` **841 passed, 0 failed**; `MP_SITEMAP_AS_OF=2026-12-18 npm run verify:deep` passed with **0 notes**.
- `python3 scripts/check-a11y.py` scanned 2,816 files and passed.
- Fixed the shared voice control's accessible name so it contains its visible label, and added regression coverage.
- Fixed three horizontally scrollable clinical-reference regions with named keyboard focus targets, restored heading order in the tax card, increased the debt range slider target height, and made the mortgage chart tabs wrap on small screens.
- Latest Chromium/axe rerun: **21/21 pages pass** (homepage plus 20 selected tool pages), including axe, 360px/1440px overflow, metadata, console/page checks and the eight-Tab focus smoke. An earlier run logged a sandbox-blocked external Google Tag Manager request; it did not recur. Do not infer production network status from that earlier sandbox failure. Latest results: `/tmp/page-audit-final-ultimate.log`.
- `npm audit --omit=dev`: **0 reported vulnerabilities** in the production dependency graph. This is a dependency advisory check, not a source-code security review or live-site Security Issues / Manual Actions check.
- The source/currency documentation gaps for QTc and redundancy remain open in `BUGS.md` / `HANDOFF.md`; calculations passing tests do not close that trust issue.
- No URL paths, redirects, robots directives, or page indexing directives were changed. Nothing is released or live from these local changes.
