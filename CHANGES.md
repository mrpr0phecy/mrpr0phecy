# Changes

## Living Mathematical Art Atlas — twenty new offline studios, not Round 3

Added **20 new interactive canvas tools** that render distinct local mathematical
patterns. Twelve are pixel-field explorations (Voronoi cells, Newton root basins,
interference ripples, polar roses, spiral bands, coordinate lace, Gaussian light,
moiré grids, caustic-like bands, synthetic contours, angular sectors and coupled
harmonics). Eight are discrete/path scenes (prime spiral, modular circle chords,
dragon and Hilbert curves, Hopalong and Clifford maps, rule 30 and recursive
branching). Each has a variation slider, scene seed, opt-in Play/Pause, a local
PNG export and a plain-language note distinguishing art from physical measurement.

The cards and full browse pages are generated from
`scripts/generate-living-math-atlas-cards.py` and
`scripts/living-math-atlas-engine.js`; their category registration is explicit.
Behavioral tests exercise every render path and control, with independent prime,
Hilbert and rule-30 checks. These are creative-coding tools, **not** a
Search Console-selected Round 3 batch or evidence of clinical/safety approval.

## Twenty offline text-inspection tools — catalogue batch, not Round 3

Added **20 distinct local-only developer utilities** in `cards/` with generated
browse pages at `tool/<slug>.html`. Each has an input, a bounded inspection
result, a clear control, an example and stated limits. No input is sent to a
server or stored by these cards. The group covers:

- **Text and Unicode (10):** `blank-line-run-audit`, `trailing-space-report`,
  `indentation-mix-audit`, `tab-column-preview`, `unicode-normal-form-check`,
  `unicode-codepoint-list`, `repeated-line-report`, `line-set-comparator`,
  `line-width-outlier-report`, `word-token-frequency-report`.
- **JSON and CSV (6):** `json-pointer-lookup`, `json-record-field-coverage`,
  `json-nesting-depth-report`, `csv-column-order-check`,
  `csv-blank-cell-audit`, `csv-header-collision-check`.
- **URL and line records (4):** `url-query-order-comparator`,
  `url-repeated-parameter-audit`, `colon-key-collision-report`,
  `path-segment-depth-report`.

A tracked generator and inlined analysis engine own all twenty card fragments;
category registration and derived pages/indexes are regenerated from the source.
Behavioral tests exercise all 20 operations and error/clearing paths. This is a
new-tools batch requested by the owner, **not** a Search Console-selected Round 3
improvement batch; the corresponding exports remain unavailable.

## Round 3 — improvement batch log

No completed improvement batch has been recorded yet. Batch 1 is **not started**:
the actual Search Console Performance export and the “Crawled - currently not
indexed” export/sample are unavailable. No tools have been selected for an
evidence-based Round-3 batch, added, removed, merged or hidden. The unrelated
converter validation maintenance below is not Batch 1.

A local Checker is available at `scripts/check-round3-batch.js`. When a batch is
ready, record its heading here and run:

```sh
node scripts/check-round3-batch.js path/to/batch.json
# or
npm run check:round3 -- path/to/batch.json
```

The Checker requires ten existing catalogue tools, a Search Console property,
a Performance date range, an indexing check date, measured performance and
indexing evidence, the requested explanation/source/date/limit fields, a matching
`CHANGES.md` entry, and recorded expected/observed test values. Its
`RECORD PASS` means only that the record is complete, its samples match rows in
supplied CSV files, and recorded test values agree. It does **not** authenticate
Search Console provenance, execute cards, or replace DOM tests, source
verification, professional review, owner approval, or browser checks at 360 and
1440 px. Near-duplicate merge/hide entries remain recommendations only.

### Checker evidence binding — maintenance, not Batch 1 (2026-12-23)

A filename alone previously passed the batch contract even if no export existed.
The CLI now reads both CSVs relative to the batch JSON and matches each recorded
query/page/click/impression and sampled URL/status to a row. Include `property`
(the Search Console URL-prefix or `sc-domain:example.com`),
`performanceStartDate`, `performanceEndDate` and `indexingCheckedDate` in the
`evidence` object; sampled URLs must fall inside that recorded property.
These fields document context but cannot authenticate its provenance.
Performance CSV must
contain `query,page,clicks,impressions` columns together. Obtain genuine
query–page rows using a page-filtered Queries report or Search Analytics API
with both dimensions; **do not join separately aggregated Queries and Pages
exports** (their metrics are not per-query–page values). If adding a `page`
column to filtered Queries data, retain the original export and filter context
for provenance. Indexing CSV must contain `url,status` (record the exact issue
status alongside an issue-specific Examples export if the export has URLs only).
See [Google's Performance dimensions](https://support.google.com/webmasters/answer/17011259?hl=en),
[Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query)
and [Page indexing examples](https://support.google.com/webmasters/answer/7440203?hl=en).
Headers are case-insensitive; quoted CSV fields, BOM and CRLF are supported;
missing or malformed exports fail. Focused tests cover the record
contract, CSV parsing, missing files, matching rows, mismatches, exact headings,
absolute URLs, property scope, dates, count fields and malformed sample containers. Synthetic fixtures are
**tests only**, not Search Console evidence. Actual exports, provenance and exact
crawled-not-indexed sample are still unavailable, so Batch 1 remains unselected.

**Accuracy follow-up:** the earlier instruction to “join” Queries and Pages
exports was wrong: those tabs have different aggregation and joining their
counts would invent query–page metrics. The instructions above now specify a
page-filtered Queries report or genuine two-dimension API rows. The Checker
also rejects non-integer counts, relative URLs and substring-only `CHANGES.md`
headings, and handles malformed sample containers without crashing. The
near-duplicate table below was refreshed to reflect the later calorie-card
rewrite; it is not a new evidence-selected recommendation.

**Selection-link follow-up:** a batch with ten arbitrary cards and just one
unrelated Performance row used to pass. Each tool now needs a
`selectionEvidence` object with `type` (`performance` or `indexing`), zero-based
`row` in the corresponding sample array, and a selection `rationale`. The
sampled URL must refer to that tool's `/tool/<slug>.html` page or its
`/tools/<slug>.html` guide. The batch must also record a
`nearDuplicateAssessment` and an explicit `nearDuplicateRecommendations` array
(empty only if the assessment found no pairs); a pair cannot list one tool
twice. Twelve focused Checker tests cover this contract. A matching URL and
written rationale establish record traceability, **not** evidence provenance,
clinical approval, actual selection priority, or that a page is indexed.

## Near-duplicate recommendations — 2026-12-23

These are **review recommendations, not Batch 1 and not actions**. They use
repository inspection and the existing Round-2 regression register, not a
popularity ranking. No demand-based merge or hide decision is made.

| Tools | Recommendation | Evidence and remaining limits |
|---|---|---|
| `bmr` + `calorie` | **Improve `bmr`; do not merge or hide either yet.** | Both cards use Mifflin–St Jeor arithmetic. `cards/bmr.html` still has age 15–80, an “other” averaged coefficient, activity multipliers, diet goals and unit toggles. After the later Q003 safety pass, `cards/calorie.html` is limited to ages 19–78, optional non-prescriptive factor multiplication and a user-confirmed legacy-profile deletion control; it no longer gives weight-loss goals, macros or weekly predictions. Overlap alone is not enough to consolidate them, and Q002 still requires source review. |
| `macros` + `protein-daily-intake-calculator` | **Keep both as distinct offerings; source review remains open.** | `cards/macros.html` calculates BMR/TDEE, goal-adjusted calories, custom percentage macros and a meal plan. `cards/protein-daily-intake-calculator.html` instead calculates a weight/activity g/kg target, unit conversion, per-meal amounts and a range. They overlap on protein output but are not interchangeable. Q004/Q005 nutrition-source limits are not cleared by this recommendation. |
| `mortgage` + `loan` | **Improve both first; consider a shared engine only after review.** | Both implement fixed-rate monthly payments and amortisation with extra payments. `cards/mortgage.html` adds property tax, insurance, regional presets and scenario comparisons; `cards/loan.html` supports mortgage, auto, personal and student loans and multiple currencies. Q033 records arithmetic coverage and Q034 documents a historical stale-result failure in `loan` that later validation maintenance addressed; product terms, APR, fees and financial advice remain unapproved. |
| `gallons-litres-pints-converter`, `stone-pounds-kg-weight-converter`, `celsius-fahrenheit-kelvin-converter`, `speed-distance-time-calculator` | **Keep all four.** | They serve different unit families and user tasks: volume, mass, temperature and speed/distance/time. A shared conversion helper may be considered as engineering, but similarity is not evidence to merge or hide distinct tools. |

Sources checked: the complete four converter cards named above and the relevant
calculation sections of the health/finance cards, plus `QUALITY.csv` rows Q002–Q005,
Q033 and Q034. These are repository and regression observations, not clinical,
nutrition or financial approval. No card, URL, wording, merge, hide or deletion
was changed as part of this recommendation; every merge/hide action still requires owner approval.

## Input-validation maintenance — outside Round 3 Batch 1

Fixed the blank/invalid-input-to-zero behavior recorded as Q043–Q045 in
`gallons-litres-pints-converter`, `stone-pounds-kg-weight-converter`, and
`celsius-fahrenheit-kelvin-converter`. Each now clears stale dependent values,
marks the offending input invalid, and gives a live validation message; genuine
zero remains convertible. Added focused blank/negative/zero/recovery regressions
in `scripts/tests/quality-lead-tools.test.js`. This maintenance did not use
Search Console evidence or change the Round-3 batch status. The historical
`QUALITY.csv` audit remains a record of what was observed before this fix.

The `loan` card also now clears stale repayment, chart and copyable results on
blank/invalid inputs or a down payment at least equal to the loan amount;
it displays a persistent validation message and recalculates on recovery.
This addresses the stale-result validation case Q034, without approving loan
advice, fees, APR assumptions or an evidence-based Round-3 selection.

The `pro-rata-salary-calculator` now distinguishes a blank salary from a real
£0 salary and rejects invalid hours or paid weeks before showing a result.
Added missing-pay, zero-pay and recovery regressions for Q041; no tax or
employment-rights interpretation was added.

`notice-period-end-date-calculator` now replaces an old date result with a
validation message when its date or length is missing/invalid (Q042).
`uk-stamp-duty-calculator` rejects blank, nonnumeric, zero and negative prices
rather than reporting £0 SDLT; it recalculates on price edits so the prior
result is not shown for a different input (Q040 validation vectors). These are
input-state fixes, not an independent approval of notice law or tax bands.

`resistor-color-code` now validates every selected band before decoding,
clears previous output on changes or invalid selections, and shows a persistent
error instead of throwing or leaving an old value copyable (Q049). The focused
validation probe reports 35/35 vectors passing after these fixes, but its
vectors cover only their documented cases; the original `QUALITY.csv` remains
an historical audit, not a revised source or demand ranking.

`debtpayoff` now rejects a missing balance, rate or payment instead of showing
zero-month repayment, immediately hides old figures when inputs change, and
cancels a pending delayed calculation if newer inputs supersede it (Q035).
Normal zero-rate and interest examples and the insufficient-payment warning
still pass. The card's broader payment strategies and debt advice have not
been independently approved by this validation maintenance.

`salary` now removes the old payslip and blocks its copy/export when gross
income is zero, blank or invalid; a corrected salary can be recalculated (Q039).
`compoundinterest` now treats genuine zero return/contribution and zero
advanced rates as zero rather than silently substituting defaults, and clears
old output on invalid advanced inputs (Q036). `investment` now calculates its
comparison at a genuine 0% return without a divide-by-zero `NaN` and keeps
slider captions in sync with the run (Q037). These changes do **not** resolve
the separate UK pension/NI discrepancy Q038 or validate projected returns.

Diagnostic correction: `ci-principal` and `inv-rate` are HTML **range** inputs.
An invalid programmatic assignment is sanitized to the range midpoint, not a
blank value; the previous `nonsense-blank-principal`/`nonsense-blank-rate`
probe expectations were not valid browser interaction vectors. The diagnostic
now records that behavior explicitly. No demand ranking is implied. The
remaining finance-probe failure is Q038 (NI on pension), which needs a
source-/arrangement-specific decision rather than a guessed arithmetic patch.

Follow-up input-state checks: the notice card now seeds its date from the
visitor's local calendar day rather than UTC (tested over a UK summer midnight
boundary). The salary card also clears its old payslip when deductions or other
form controls change, not just when gross pay changes. The compound-interest
card now validates advanced numeric fields as they are edited and prevents an
older transient “copied” message from overwriting an input error. These remain
outside the Round-3 demand-based batch.

The `tax` card's pension input now explicitly assumes an ordinary **net pay**
employee contribution, not salary sacrifice or relief at source. HMRC NIM02365
requires Class 1 NI on gross earnings before that contribution; tax still uses
the reduced taxable pay. For the recorded £40,000 / 5% case, the card now shows
£2,194 NI, £5,086 income tax, £2,000 pension and £30,720 annual take-home.
Added a DOM regression for that case and the zero-pension control; the finance
probe now reports 38/38 PASS on its limited vectors. This is a targeted Q038
maintenance fix, **not** an evidence-selected Round 3 batch or payroll approval;
salary sacrifice, relief at source, pay-period rounding and other tax/loan
assumptions still need separate treatment.

## Safety wording and invalid-comparison maintenance — outside Round 3 Batch 1

Follow-up on the historical Q030/Q018/Q019 review (2026-12-23; no Search
Console ranking involved):

- `firefighter-rehab-wbgt-heat-stress`: for turnout gear + SCBA, show bare
  environmental WBGT but **no** adjusted-WBGT threshold, margin, or below-limit
  clearance. Mark screening status “not assessed” and direct users to their
  department's rehab process. The prior output incorrectly derived a +6 °C
  margin by using the `-2` selection sentinel as a clothing factor. Removed
  the unverified NIOSH/~20 °C claim. The DIR-hosted ACGIH heat-screening text
  excludes unrepresented/encapsulating ensembles from its table:
  https://www.dir.ca.gov/dosh/doshreg/Heat-illness-prevention-indoors/heat-tlv.pdf
- `abg-blood-gas-interpreter`: a widened calculated A-a gradient now prompts
  context review without automatically calling PaO₂ 90 mmHg “hypoxaemia”.
  Corrected the Winter/Albert journal to *Annals of Internal Medicine* 1967,
  per https://pubmed.ncbi.nlm.nih.gov/6016545/. This does not validate the
  compensation bounds, A-a age rule, Berlin classifications, or a diagnosis.
- `anion-gap-electrolyte-corrector`: kept the numerical albumin-adjusted calcium
  estimate but removed its unvalidated low/normal/high clinical classification
  and the worked example's “genuinely raised” conclusion. Corrected Katz's
  journal and qualified the later 0.8/0.02 adjustment as distinct from Payne's
  original formula. With a raised plasma anion gap or absent metabolic acidosis,
  the displayed urine gap no longer claims gastrointestinal loss or renal
  tubular acidosis. These are guardrails, not clinical verification of the
  remaining rules. Sources:
  https://pubmed.ncbi.nlm.nih.gov/4763428/ ·
  https://pubmed.ncbi.nlm.nih.gov/4758544/ ·
  https://pmc.ncbi.nlm.nih.gov/articles/PMC8340960/.

Added DOM regressions for turnout exclusion/recovery, ABG wording and journal,
calcium estimate classification and invalid urine-gap interpretation. The
focused Round-2 diagnostic now reports **25 PASS / 6 REVIEW / 0 FAIL** across
31 vectors; its remaining REVIEW entries require qualified source/clinical
review. These are not a completed Round-3 batch, medical advice, a fire-safety
certificate, or an owner-approved merge/hide action.

## NHS/AHA pressure and AF-guideline separation — outside Round 3 Batch 1

Follow-up on Q008 and Q017 (2026-12-23; no Search Console demand inference):

- The blood-pressure guide now asks whether a reading was taken **at home or in
  a clinic** and compares it only with the corresponding NHS threshold (135/85
  for a *home average*, 140/90 in clinic). It separately labels the AHA (US)
  category, including the strictly **above** 180 systolic and/or **above** 120
  diastolic severe boundary; 179/120 and 180/120 are not mislabelled as AHA
  severe. Repeated measurements, symptoms and the fact that one reading cannot
  diagnose hypertension are shown alongside the result. Invalid inputs clear
  the old output. Updated the generated guide's source copy and examples to
  match. Sources: https://www.nhs.uk/conditions/high-blood-pressure/ ·
  https://www.nice.org.uk/guidance/ng136/chapter/recommendations ·
  https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings.
- The adult AF card now uses the **UK NICE NG196** treatment thresholds rather
  than mixing NICE and ESC thresholds: at CHA₂DS₂-VASc ≥2, NICE recommends
  offering anticoagulation with bleeding risk taken into account; for men at 1,
  consider; under 65 with no risk factor except sex, do not offer solely for
  that score. Removed an unverified, falsely attributed cohort stroke-
  percentage table and patient-specific-looking percentages. HAS-BLED remains
  a clearly labelled supplementary checklist; **NICE recommends ORBIT** for
  absolute bleeding-risk assessment. Removed the unsourced "stop aspirin"
  instruction, replaced score-based treatment certainty with clinician/shared-
  decision wording, and rejected paediatric/fractional ages. Source:
  https://www.nice.org.uk/guidance/ng196/chapter/Recommendations (1.2 and 1.6).
  ORBIT is not calculated: the card lacks all required data, so no score was
  guessed. HAS-BLED component interpretation still needs specialist review.

Added DOM checks for home/clinic switching, strict AHA boundary and stale
results; AF female score 2, under-18 and fractional ages, ORBIT caveat and
removal of unverified rates. The focused diagnostic now reports **27 PASS /
5 REVIEW / 0 FAIL** across 32 vectors; its REVIEW findings are not approved
by passing arithmetic. This is not an evidence-selected Round 3 batch.

## Prescription-arithmetic safety pass — outside Round 3 Batch 1

The `weight-based-dose-calculator` (Q010) no longer displays an unverified
“typical BNF / BNFC” dosing table across ten medicines/routes. The product-
specific paracetamol tablet SmPCs reviewed have age, formulation and interval
rules that do not establish a universal paediatric mg/kg suspension table:
https://www.medicines.org.uk/emc/product/5164/smpc and
https://www.medicines.org.uk/emc/product/100828/smpc (sections 4.2–4.4).
These sources explain the withdrawal; they do **not** validate the arithmetic
example as a paracetamol order or substitute for a current formulary.

The calculator now starts with **empty** weight, prescribed dose, frequency,
strength and limits, rather than presenting a prefilled child-like medicine
order. A blank, zero, fractional or out-of-range 24-hour frequency cannot
silently default to one; invalid supplied strength or single/daily maximum
cannot be skipped; non-finite dose/volume calculations are rejected. When the
verified product strength is missing, no volume is displayed. The old syringe
recommendation and green “within maxima” reassurance are replaced with a
neutral arithmetic comparison that explicitly does not clear a prescription.
Small values no longer round to zero merely because they are below 0.01.

Expanded DOM regressions for the missing-input, recovery, maxima, strength,
microgram-precision and overflow paths. The Round-2 focused diagnostic now
reports **29 PASS / 5 REVIEW / 0 FAIL** over 34 vectors: withdrawal of the
unsourced table passes, but patient-/product-specific prescribing review is
still required. This is not a completed evidence-selected Round 3 batch or
clinical approval.

## Daily drink-log safety pass — outside Round 3 Batch 1

The `hydration` card (Q006) previously converted weight, age, activity and
climate into a personalised “daily target” using 35 mL/kg and unsupported
multipliers, then marked logged totals “dehydrated”, “optimal” or
“overhydrated”. Its tips included unverified metabolic, performance and
kidney-stone percentages; the page attributed the formula to WHO and sports
medicine without a verifiable source. These claims and the auto-generated
plan have been removed, not re-sourced.

The card is now a daily **drink log**: visitors can log or undo amounts, with
optional progress against a goal *they set themselves*. There is no computed
fluid prescription, diagnostic band, hourly consumption instruction or
celebration for reaching a target. Input and saved entries are bounded and
validated; the log rolls over on the local calendar day. An old saved
`hydrationPersonalPlan` cannot silently restore the retired target. The
separate `hydration-observation-log` remains a distinct tool. The related
calorie card's unsupported 35 mL/kg drinking tip and the use-case directory's
old calculator label have also been corrected; the curated guide-link label
now points to the log rather than implying a medical target.

Source boundary: the [NHS water and drinks guide](https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/water-drinks-nutrition/)
gives 6–8 cups/glasses as a *general guide*, counts other drinks and food, and
notes that needs vary; it does not endorse 35 mL/kg × activity × age × climate.
[NHS dehydration guidance](https://www.nhs.uk/conditions/dehydration/) addresses
symptoms and when to seek help. [EFSA 2010 dietary reference values](https://efsa.onlinelibrary.wiley.com/doi/10.2903/j.efsa.2010.1459)
concern *total water* from food and beverages under stated conditions, not a
personal drinking prescription. The new log does not claim clinical validation.
DOM tests cover no derived target, optional goal, invalid amounts, undo,
storage and daily rollover. This is safety maintenance, **not** an
evidence-selected Round 3 batch or clinical approval.

## Resistive voltage-drop safety pass — outside Round 3 Batch 1

The `voltage-drop` card (Q048) previously labelled a simplified two-conductor
70 °C resistance estimate “within acceptable range” below 3%, “borderline”
at 3–5%, and “exceeds recommended limit” above 5%, regardless of circuit or
supply. The fixed pass/fail bands have been **withdrawn**. The card now asks
for all inputs, including material, instead of starting with a ready-made design; it clears a prior
result on every input change, rejects missing/invalid/out-of-bounds values and
unknown material, and prints its temperature, route and two-conductor
assumptions. The output reports resistance-path arithmetic only; it no longer
claims exact equivalence to a BS 7671 table or a compliant installation.

The [IET Wiring Matters article on voltage drop and EV charging](https://electrical.theiet.org/wiring-matters/years/2023/96-july-2023/how-voltage-drop-can-affect-ev-charging-point-open-pen-detection-devices/)
explains that Appendix 4's recommended maximum values are informative and that
connected equipment can require a tighter design: even 5% can cause unwanted
tripping in its example. It does **not** validate the card's assumed resistance
values, cable construction, temperature or a specific installation. The
underlying 2.5 mm² / 20 A / 30 m arithmetic still renders 10.64 V and 4.63%;
the 17.73 mV/A/m resistance-path number differs from a separately quoted
rounded 18 mV/A/m table cross-check (10.80 V). No claim of exact agreement or
current-edition table verification is made. Qualified electrical design review
remains required before any installation decision.

Updated DOM tests and the focused validation probe cover arithmetic, no
pass/fail claim, required inputs, stale-result clearing, invalid material,
small area rejection and reset. Probe result: **36 PASS / 0 FAIL** across 36
vectors; this is implementation coverage, not source or design certification.
This is safety maintenance, **not** an evidence-selected Round 3 batch.

## Heart-rate estimate safety pass — outside Round 3 Batch 1

The `heartrate` card (Q007) formerly presented tap timing as live HRV, offered
camera/flashlight and metronome controls, derived a VO₂-max figure and a
one-minute recovery drop from demographic inputs, and generated personalised
training advice under a “professional-grade” claim. These features were
withdrawn rather than relabelled as verified measurements. The retained
calculator now distinguishes: (1) an adult age-predicted **maximum** (AHA's
220 − age or Tanaka et al.'s 208 − 0.7 × age), (2) illustrative AHA percentage
bands of **maximum**, and (3) a separately labelled 70% **heart-rate reserve**
arithmetic example that requires an entered resting pulse. A measured maximum
can replace the age prediction, but its provenance cannot be checked here.
Neither percentage is an individual training prescription. No result appears
until valid values and a method are explicitly entered; editing a field clears
old output. A former generated “worked example” containing only a method is
no longer emitted. The name and
curated guide links now say “Heart Rate Range Explorer”, not training zones.

Sources reviewed: the [AHA target heart rates chart](https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/target-heart-rates)
(last reviewed August 2024) provides about 220 − age and 50–70%/70–85% of
maximum as approximate ranges, with a medication/heart-condition caveat;
[Tanaka et al. 2001](https://pubmed.ncbi.nlm.nih.gov/11153730/) derives
208 − 0.7 × age in healthy adults, not an individual test; the
[University of Minnesota physical-activity text](https://open.lib.umn.edu/physicalactivity/chapter/1-3-measures-of-physical-activity/)
describes the distinct reserve formula. [CDC intensity guidance](https://www.cdc.gov/physical-activity-basics/measuring/index.html)
also explains the talk test, which does not require a predicted maximum. These
references do not validate the former HRV, VO₂-max, recovery or coaching
claims. DOM regressions cover the independent formulas, blank/invalid/child
inputs, stale results and withdrawn metrics. The retained interaction is
scoped to the mounted card rather than keeping the old top-level timer,
metronome, camera and profile handlers alive across tools. Safety maintenance only; no
clinical approval or Search-Console-selected Round 3 batch.

## Resting-energy calculator safety pass — outside Round 3 Batch 1

The `calorie` card (Q003) previously used an adult resting-energy equation at
ages as young as 1, applied preset activity multipliers to call the result a
“daily need”, prescribed fixed weight-loss/gain calorie targets and macro
ratios, promised weekly kilogram change from a fixed 7,700-kcal conversion,
and portrayed 1,200/1,500-kcal floors as if they conferred safety. It also
inserted locally stored profile names into `innerHTML`, where untrusted saved
text could be interpreted as markup. These features and claims are withdrawn.

The retained tool requires explicit age 19–78, height, weight and selection of
the equation coefficient, then shows **resting energy expenditure (REE)
arithmetic**. A visitor may optionally enter an activity factor to see a
*labelled illustrative multiplication*, not a maintenance target or a diet
plan. There are no default demographic values, automatic goals, prescribed
macros, weekly change predictions or saved-profile rendering. Old profiles
are not read or displayed; an explicit confirmation control can delete the
legacy localStorage key. Editing an input clears the last result. Validations
cover child ages, blanks, invalid factor and coefficient, and numerical
limits. The existing see-also links to separate macro and deficit tools remain,
but neither is represented as an endorsed plan. This calculator now overlaps
with `bmr` on the core Mifflin equation;
its distinct scope is a minimal transparent REE worked calculation with a
visitor-entered factor. **No near-duplicate is hidden, redirected or removed**
without evidence-based selection and owner review.

[Mifflin et al. 1990](https://pubmed.ncbi.nlm.nih.gov/2305711/) derived its
simplified equation from 498 healthy adults aged 19–78 (R² 0.71), not
children or a patient's individual prescription. The
[NIDDK Body Weight Planner](https://www.niddk.nih.gov/bwp) is also limited to
adults, excludes pregnancy/breastfeeding, uses more inputs and warns when
calorie plans are too low; it does not validate the former card's universal
floors or a guaranteed weekly weight change. This is an arithmetic safety
correction, not nutritional/clinical approval or a Search-Console-selected
Round 3 batch. DOM tests now cover scope, recovery, rounding, removal of
unsourced plans, stale results and opt-in legacy-data deletion. The rebuilt
home page was checked at 4× CPU / 1.6 Mbps / 150 ms RTT (three cold runs):
median FCP and LCP 1,272 ms, 166 KB gzip before the list is touched, 4,420 ms
full-page scroll; `perf-home --check` passed. These noisy local measurements
are not a before/after performance claim.


---

# CHANGES — search-led improvements (round 3)

Each batch records its date, what changed, and what data it was judged on.
Dates: the session states 2026-12-19. The sandbox clock reads 2026-12-29. Both
are shown where they differ.

## Rules for judging results

- A change is judged only after **at least 28 days** of data on both sides
  (before and after the change), from the same Search Console date ranges.
- A page is judged only if it has **at least 100 impressions** in each window.
  Below that, the result is reported as **too thin to judge**, not as a win or a loss.
- Position, clicks and CTR are compared only on the same query set.
- No claim is made from lab numbers alone.

## Blocking data (as of batch 0)

- **No Search Console data is available.** The Search Console connector is not
  supported here. Google Drive holds no Search Console or analytics export.
- Manual actions and Security issues: **not checked**. They cannot be read from here.
- Impressions, clicks, average position and query demand: **not available**.
  Nothing in this log estimates them.
- Shortlist (task 1) and the title and description work (task 3) wait on the exports.

## Batch 0 — audit, no content changed (2026-12-19; sandbox 2026-12-29)

Read-only checks. Nothing on the site was changed in this batch.

| Check | Result |
|---|---|
| Bare domain redirect | `themostusefulsiteintheworld.com/` resolves to `https://www.themostusefulsiteintheworld.com/`. |
| Canonical host | `www.` in the CNAME, robots.txt, canonical tags sampled, and the sitemap. Consistent. |
| Internal links, homepage | 130 links, 0 broken. |
| Internal links, all category pages | 4,213 links, 0 broken. |
| Sitemap entries | 5,616. All resolve to a local file. |
| Canonical match for sitemap entries | 2,882 match. 7 differ (see below). |
| Pages with no canonical (not noindex) | `brand/spec.html`, `voice-samples/index.html`. |

### Defects found, not fixed in batch 0

1. **`cards/*.html` in the sitemap (2,726 URLs).** 2,680 of these are fragments with
   no `<html>` element. They duplicate the `tool/` pages, and they carry no canonical
   and no noindex. The sitemap generator includes them on purpose, and
   `scripts/check-cards.py` **fails** if any card is missing from the sitemap. Removing
   them needs a decision on the check as well as the sitemap. **Owner decision.**
2. **Sitemap lists non-canonical forms (4 URLs).** `/index.html`, `blog/index.html` and
   `guides.html` are listed, while their canonicals are `/`, `blog/` and `guides/`.
   Google treats the canonical as the page, so the impact is small. The fix is
   a generator change, to be checked against `scripts/check-production.js`.
3. **Two pages have no canonical:** `brand/spec.html` and `voice-samples/index.html`.
   Both are in the sitemap.

### Checked and not defects

- `tool/pro-seo-audit-toolkit.html` and `cards/pro-seo-audit-toolkit.html` contain a
  canonical of `https://kitchen-notes.example/…`. This is inside the `DEMO_HTML` string
  of the audit tool's JavaScript, which is deliberate sample data. The page's real
  canonical is correct.
- The 11 "missing" homepage links and 45 "missing" category links from the first pass
  were query-string links (`tools.html?q=…`). Re-checked with the query stripped: none missing.

## Next

- Owner: Search Console exports (see the questions sent with this batch).
- Once the data arrives: batch 1 is the shortlist and the title and description check.

## Batch 1 — self-canonical on `brand/spec.html` (2026-12-19; sandbox 2026-12-29)

- Added `<link rel="canonical">` pointing at the page's own sitemap URL. Nothing else changed.
- Gate: `npm run verify` passed (0 notes).
- Not done: `voice-samples/index.html`. Its test (`voice-system.test.js`) expects links to
  `/voice-samples/`, but the sitemap lists `/voice-samples/index.html`. Choosing one
  canonical form also changes the sitemap, so it waits for the owner's decision on canonical forms.
- Impact on search: not measurable without Search Console data. Not judged yet.

## Round 4 — homepage accessibility and build check (2026-12-19; sandbox 2026-12-29)

Commit `45337b9a1`. Lab evidence only (axe-core 4.14.1, colour-contrast rule, full-page scroll).

- **Contrast, 360 px:** 1 node → 0.
- **Contrast, 1440 px:** 6 nodes → 0. Four were facet counts (`#7a7a7a` on `#111316`,
  4.33:1; the opacity was removed). The others were `kbd` keys at 3.05:1: the Enter key
  in the catalogue hint bar, the `.search-kbd` key and the "R" key in the answer-desk band.
  Each now uses the site's brighter text colour.
- **Decision:** colour fixes only. No layout, copy or motion change.
- **Budgets** (`perf-budget.js` gzip level 9): `home.css` 20,370 B of 20,480;
  `explore.css` 7,583 B; `home-core.js` 14,196 B. `perf-budget` OK. Note: plain `gzip -c`
  reads about 180 B higher than the budget's level 9, so use level 9 when checking.
- **Cache:** `APP_VERSION` 80, `CACHE_VERSION` `v80-2026-12-19`, `?v=80` across 2,780 files.
- **Generator check:** `npm run build` on a copy reproduces the `?v=80` sweep on every
  generator-owned page. Three files differ from the committed tree:
  1. `sitemap.xml` and the `tools-index.html` footer use the system date (29 Dec), not the session date.
  2. **`index.html` drifts.** `build-home-prerender.py` does not know the round 1
     "Tool of the day" and "For people and AI assistants" sections, which were added
     by hand. A full `npm run build` would remove them, and the season band also changes.
     CI does not run the build, so nothing catches this yet. **Owner decision:** teach the
     generator those two sections (my recommended fix, in a separate batch), or accept
     that `index.html` is hand-maintained and say so in AGENTS.md.
- **Validation:** `npm test` 849/849; `npm run verify` PASSED (1 note: `sw.js` changed,
  behavioural tests run by `npm test`).
- **Not measured:** no real-visitor test, no field data. Whether these changes move any
  search metric is unknown until Search Console data exists.

## Round 5 — correction and first-screen gate fix (2026-12-19; sandbox 2026-12-29)

- **Correction to round 4.** Round 4 said that `npm run build` would remove the
  "Tool of the day" and "For people and AI assistants" sections. That was wrong. Both
  sections survive the build. My line-based diff counted whitespace-only differences
  as deletions. Checked by comparing both files with all whitespace removed: identical
  before and after the fix below. The round 4 commit message and PR text repeated the
  wrong claim; this entry is the correction.
- **Real finding:** `index.html` was not in the generator's whitespace-compacted form.
  `scripts/build-home-prerender.py --check` returned STALE, and `npm run verify:deep`
  (the "stale first screen" check) FAILED. CI's deep job was skipped on the round 4 push
  (`agent-guardrails.yml` runs it on merge and nightly), so this was not caught on the PR.
- **Fix:** ran `python3 scripts/build-home-prerender.py` once. Diff is whitespace only.
  `index.html` 68,948 → 68,858 B; gzip level 9 about 14,859 → 14,832 B.
- **Gate result:** `npm run verify:deep` PASSED, 0 notes. `npm test` 849/849.
  `perf-budget` OK (149.6 KB first screen).
- **Environment note:** the sandbox was reset between turns. `/tmp/tenv` (jsdom, axe-core,
  puppeteer) was missing, so the product regression check failed with "jsdom missing".
  Reinstalled outside the repo. This was an environment failure, not a product failure.
- **Local checkout:** it had diverged from the pushed branch (old 2,486-tool tree, shallow
  clone). Backed up to `/tmp` and reset the branch to `origin/arena/4c4c79e2-mrpr0phecy`.
  No branch was renamed or created.
- **Generator-drift question closed.** The owner decision recorded in round 4 is no longer
  needed. No generator change is required for the homepage sections.

## Round 6 — canonical and sitemap agreement; date and shelf decisions (2026-12-29)

Decisions taken under delegation after the owner asked for the actual date. Each is
reversible.

- **Date.** Today is 29 Dec 2026. Three sources agree: the sandbox clock, GitHub's
  server time on PR #291, and the `Date` header of the live site. The 19 Dec in the
  brief is out of date. Dates in new entries use 29 Dec.
- **Sitemap lists the canonical URL.** `build-sitemap.py` now lists each page under the
  canonical it declares in its own `<head>`, and leaves out a page whose canonical is a
  different URL. Result: `/index.html` → `/`; `blog/index.html` → `blog/`;
  `guides/index.html` → `guides/`; `launch/index.html` → `launch/`;
  `voice-samples/index.html` → `voice-samples/`; `guides.html` removed (its canonical is
  `guides/`; the page still resolves). 5,616 → 5,615 URLs, no duplicates. No page is
  deleted or moved.
- **Voice samples.** `voice-samples/index.html` gets canonical `/voice-samples/`, the form
  its test expects.
- **Guide canonical.** `guides/workspace-utility-guide.html` canonical now ends `.html`,
  matching 18 of the 19 other guides.
- **Fragments.** Full documents are recognised by an opening `<html>`. The 2,726
  `cards/*.html` fragments have no head, so they keep their file-path listing. The
  decision to remove them from the sitemap is still open: they duplicate `tool/` pages,
  which are already listed. Owner decision.
- **Latest shelf.** Shown items unchanged. A guard keeps cards dated after today off the
  shelf, so a future date cannot appear early. No visible change today. The 20 shelf items
  are all dated 23 Dec 2026, now in the past. Whether those dates are the true
  publication dates is still unverified.
- **Seasonal check, in a browser** (clock overridden): 29 Dec shows no Halloween band and
  no Christmas tracker. 24 Dec 18:00 shows the tracker. 20 Oct shows the Halloween band.
  The earlier report of Christmas Eve copy on 29 Dec was not reproduced.
- **Sitemap `lastmod` kept, deliberately.** This clone was shallow, so the generator's
  git-history dates were wrong. The clone is now complete (`git fetch --unshallow`). Even
  with full history, the generator dates 2,778 pages to 29 Dec, because the `?v=80` cache
  sweep edited them today. A version-string change is not a content change, and dating
  those pages today would look fresh without substance. So the committed `lastmod` values
  are kept, and the commit changes only the six entries that really changed. Owner
  decision: should `build-sitemap.py` ignore version-only commits when it dates a page?
  The generator's own `--check` ignores `lastmod`, so this commit passes it.

## Round 6, batch 2 — navigation audit; decisions to keep (2026-12-29)

No code changed. Recorded so the next audit does not reopen these.

- **Relative `index.html` home links kept.** 8,556 links point at `../index.html` (the home
  link on generated tool pages), plus 97 on `about.html` and 8 on `help.html`. Each resolves
  to the homepage, whose canonical is `/`. Rewriting them would touch about 2,700
  generator-owned pages for no measurable gain, so this stays.
- **Links to `noindex` pages kept.** Four `noindex` pages are linked from indexable pages:
  29 links from the MRPROPHECY artist-site navigation (`thisorthat.html` to the promo pages)
  and one from `tool/second-life-visit-supadupaman.html`. AGENTS.md keeps the artist site
  separate from the tool site, and `noindex` already keeps those pages out of search. The
  homepage links to no `noindex` page.
- **Remaining sitemap question** is unchanged: the 2,726 `cards/*.html` fragments (owner
  decision, see round 6).

## Round 6, batch 3 — owner decisions applied (2026-12-29)

Owner answers (via ask_user, 29 Dec):

- **`cards/` fragments removed from the sitemap.** The 2,726 fragment URLs are gone; their
  `tool/<slug>.html` pages are listed and the pages stay live. `check-cards.py` now requires
  each card's `tool/` page in the sitemap, and fails if any `cards/` URL appears. Sitemap:
  5,615 → 2,889 URLs. No URL was added or moved.
- **`lastmod` ignores version-only commits.** `build-sitemap.py` now dates a page by its
  newest commit that changes content. Commits that only change `?v=`, `CACHE_VERSION` or
  `APP_VERSION` do not count. Adding a file always counts. Result: only six kept URLs changed
  `lastmod` (the homepage, brand spec and the guide edited today; `mpnews` and
  `opensourcenews` last changed 23 Dec; `supaviewer` is an older edit). The 2,778 pages moved
  only by the cache sweep keep their true dates.
- **Latest shelf: the dates are correct** (owner confirmed). No change to the shelf. The 20
  shown items and the 167 dated 23 Dec stay as they are.
- `ARCHITECTURE.md` sitemap description updated to match.

## Round 7 — phone start-card fix; first-screen measurements (2026-12-29)

Measured with headless Chromium at 360 px and 1440 px, on the page as shipped (`/tmp/r9/`).

- **Before (360 px):** the answer desk ("What are you trying to do?") starts at 693 px and is
  720 px tall. The first Start-here card is at 1,645 px, with 62 focusable elements above it.
  At 1440 px the first card is at 1,247 px, with 35 above it.
- **Defect fixed (360 px):** on a phone, the "+" and star buttons sat on top of the first
  start card's title ("WCAG Contrast & Vision"). Under `max-width: 600px` the card link now
  reserves 84 px on the right, so the title wraps to three lines and clears the buttons.
  The rule is scoped to phones: applied at all widths it made every desktop title wrap to two
  lines (21 px to 41 px tall). At 1440 px the titles are unchanged (21 px, one line).
- **Budget:** `home.css` is 20,376 B gzip against the critical-CSS budget of 20,400 B (was
  20,393 B before this round). The budget was not raised. The space came from shortening the
  answer-desk comment; its meaning is kept.
- **Not changed, needs the owner:** moving the answer desk below the start shelf would bring
  the first start card up by about the desk's 720 px height. That is not measured yet. It
  changes section order, which round 1 flagged as an owner decision, and
  `scripts/tests/home-discovery.test.js` pins the current order. Asked, not done.
- **Not changed:** the five-chip jump row (`Start with a goal`, `Learning paths`, `Guided jobs`,
  `Categories`, `A–Z directory`) stays in the hero. Two of its targets (`use-case.html` and
  `guides/learning-paths.html`) are linked from nowhere else on the homepage, so moving it
  would need a new home for those links first.

Validation: `npm run verify` PASSED (0 notes). `npm run verify:deep` PASSED (0 notes; critical
CSS OK; perf budget OK, 41.8 KB first paint, 149.6 KB first screen). `npm test` 849/849.
Evidence: `/tmp/r9/now-featured-360.png` and `/tmp/r9/after-featured-360.png`;
`/tmp/r9/now-featured-1440.png` and `/tmp/r9/after-d-featured-1440.png`.

## Round 7, batch 2 — answer desk moved below the start shelf (2026-12-29)

Owner decision (ask_user, 29 Dec): move the answer desk ("00 / Find a starting point",
"What are you trying to do?") below the Start-here shelf. Done in `index.html` only, and
`scripts/tests/home-discovery.test.js` updated to match: the desk must follow `#start-here` and
come before `#tool-of-the-day`. The desk markup and its content are unchanged.

Measured in headless Chromium on the shipped page; before = `HEAD` before this batch, after = this batch.

| Width | First Start-here card (before → after) | Controls above it (before → after) | Page height (before → after) |
|---|---|---|---|
| 360 px | 1,645 → 859 px | 62 → 51 | 8,884 → 8,884 px |
| 390 px | 1,557 → 810 px | 50 → 51 | 8,669 → 8,669 px |
| 1440 px | 1,247 → 737 px | 35 → 24 | 5,612 → 5,612 px |

The 390 px count rises by one because the card's own buttons sit at the card's top edge, so the
measure counts them. The page height is identical, so no content was added or removed. Horizontal
overflow is 0 at all three widths. Fold screenshots: `/tmp/r10/before-fold-360.png` and
`/tmp/r10/after-fold-360.png` (the after fold shows "01 / Featured · Start here"); desktop:
`/tmp/r10/after-shelf-1440.png`.

Found, not fixed (desktop, pre-existing): at 1440 px the "+" and star buttons overlap the end of
some long titles ("Compound Interest Calculator", "Exact Age Calculator (Years, Months, Days)").
The round 7 phone fix is scoped to under 600 px. A desktop fix needs its own measured change.

Validation: `npm run verify` PASSED; `npm run verify:deep` PASSED (0 notes); `npm test` 849/849.
`build-home-prerender.py` was run once to normalise whitespace only (the check compares whole-file
bytes; the lists were already current).

Repository note: the local clone had been reset to the base commit, so the branch was re-synced to
`origin` (the pushed tip). 2,495 untracked local copies of generated files were backed up to
`/tmp/r10-untracked-backup.tar.gz`; they are not part of this branch.

## Round 7, batch 3 — card + buttons no longer overlap titles, 360 to 1440 px (2026-12-29)

Problem (measured): the "+" and star buttons on the Start-here and Most-used cards sat top-right and
covered the ends of long titles at most widths above 600 px. Shelf sweep, overlaps between a title or
category tag and the buttons (before = `HEAD` before this batch):

| Width | Before | After |
|---|---|---|
| 360, 390, 600 px | 0 | 0 |
| 640, 700 px | 4 | 0 |
| 760, 761 px | 1, 2 | 0 |
| 1024, 1440 px | 1, 2 | 0 |

Change (`home.css`): the buttons move from top-right to bottom-right (`#featured .xp-actions`,
`#trending .xp-actions`). Titles keep 84 px of right padding up to 760 px, so they wrap clear of the
buttons.

Cost, measured: average row height in the 641–760 px range grows (640 px: 119 → 148 px; 700 px:
119 → 157 px; 760 px: 108 → 137 px). Widths of 761 px and up, and 360–600 px, are unchanged in
height (1440 px: 114 px). The page is taller only in the tablet range, which is the price of a
title wrapping onto a second line. Owner call if that trade is not wanted; the alternative is to
keep the overlap.

Critical CSS: `home.css` 20,381 B gzip against the 20,400 B budget (not raised).
Evidence: `/tmp/r11/before-featured-1440.png`, `/tmp/r11/after-featured-1440.png`,
`/tmp/r11/after-featured-360.png`.
Validation: `npm run verify` PASSED; `npm run verify:deep` and `npm test` are recorded in the commit message.

## Round 7, batch 4 — phone answer desk, shorter subtitle and inline random-tool hint (2026-12-29)

Measured with headless Chromium (before = `72c17f64`, after = this batch). The desk's height
was 720 px at 360 px, and 682 / 424 px at 390 / 1440 px. The desk is now below the Start-here shelf,
so this height sits between the start cards and "Most used".

| Width | Desk height (before → after) | "Most used" top (before → after) |
|---|---|---|
| 360 px | 720 → 699 px | 1,987 → 1,966 px |
| 390 px | 682 → 658 px | 1,882 → 1,858 px |
| 1440 px | 424 → 400 px | 1,933 → 1,910 px |

What changed:
- The subtitle reads "Pick a task for shortcuts, or open a worked example with its values already
  filled in." It is two lines at 360 px instead of three. The meaning is the same: the chips are tasks,
  and the example is pre-filled.
- The random-tool hint ("or press R") sits beside its button where there is room (390 px and
  wider). At 360 px the button and hint do not fit side by side, so the hint stays below.

What did not change, on purpose: the six task chips, the worked-example tabs, the preview, the
currency note and the random-tool button. Removing any of them would change what the desk offers
(for example, the note explains how the price is read). The desk is still about 700 px tall on a
phone. A bigger cut would mean hiding the worked examples behind a disclosure, which makes them harder
to find; that is a product call I have not taken.

`home.css` 20,391 B gzip (budget 20,400 B, not raised; the new rule was offset by the margin).
Screenshots: `/home/user/r12-backup/before-desk-360.png`, `/home/user/r12-backup/after-desk-360.png`.
Validation: `npm run verify` PASSED; `npm run verify:deep` PASSED (0 notes); `npm test` 849/849;
`build-home-prerender.py --check` OK.

## Round 8 — branch regression audit and decisions (2026-12-29)

Scope: check everything this branch changed against the `main` base (`cab90e4`), and record the
decisions taken without owner input. Lab measurements only; none is field data.

Regression checks (headless Chromium, `main` base vs this branch):
- axe-core (default rules), 360 px and 1440 px: `main` 0 violations at both widths; branch 0 at both.
- Layout shift, one scripted load and full-page scroll per width: `main` 360 px CLS 0.030 (one shift);
  branch 360 px 0. 1440 px: 0 on both. Single runs; not field CLS.
- Answer desk with JavaScript off: 10 links, none hidden; the desk sits between the Start-here
  shelf and "Most used" in the DOM, as intended.

Decisions:
1. **Worked-example panel stays open on phones.** Considered collapsing it behind a disclosure to
   cut the desk's ~700 px. Rejected. The desk is now below the Start-here shelf, so it no longer
   delays the first start card; it only delays "Most used". Collapsing hides a feature that is the
   desk's main proof of use. NN/g's hidden-navigation findings (2016; 2025 hamburger note, both read)
   show hidden content costs discoverability and time. That is an analogy for navigation, not a finding
   about worked examples, so no further cut is made.
2. **Tablet title padding stays (641–760 px rows 24–38 px taller).** Tested: without the padding,
   8 titles still run under the buttons at 700 px. The alternatives either add a fixed row to every card
   or shrink the 34 px buttons below the 44 px touch target the site uses. The overlap is the visible
   defect; the taller row is the cost.
3. **No further homepage layout change this round.** No measured change left that improves the
   first screen without trading against decision 1 or the touch targets.

Still blocked on the owner (not checked, not estimated): Search Console export (queries, pages, position,
impressions, clicks, date range); Manual actions and Security issues status; analytics export.
Field Core Web Vitals (CrUX/RUM) are not available from this sandbox.

## Round 9 — "Latest" shelf: action buttons no longer cover titles, 360 to 1440 px (2026-12-29)

Gap found by auditing every shelf, not just the two fixed in round 7. The "Latest" shelf's
action buttons still covered titles: 1 to 5 overlapping rows per width (360–1440 px). Featured,
Most-used and the full list were already clean.

Fix (`home.css`, three small edits):
- `#latest .xp-title` may not exceed its row (`max-width: 100%`). This is what stopped a long
  title ("Switch-Access Dwell-Time Planner") running past its padded edge.
- The 760 px rule that clears titles from the buttons now also covers `#latest .xp-row`.
- The phone rule (≤600 px) uses the same 84 px right padding, not 42 px.

Result (audit: buttons vs. title and category text, every shelf, 7 widths 360–1440 px):
overlapping rows 1–5 per width → 0 at every width. Featured, Most-used and the full list stay at 0.

Cost, measured (lab, one run): 360 px rows 64 → 65 px (shelf +10 px over 20 rows); 700 and 760 px rows
grow as on the other shelves; 1440 px unchanged (rows 108 px, shelf 464 px).

Budget: `home.css` 20,391 → 20,398 B gzip against 20,400 B. Not raised; the comment above the
rule was shortened to fit and now describes the buttons correctly (the "Latest" buttons are top-right).

Evidence: before/after screenshots, `/home/user/r14-before-latest-1440.png` and
`/home/user/r14-after-latest-1440.png` (and the 360 px pair). Remaining tight spot: "Vulnerability
Disclosure Coordinator" at 1440 px sits close to its button but does not overlap (audit: 0).

Validation: `npm run verify` PASSED; `npm run verify:deep` PASSED (0 notes); `npm test` 849/849.

## Round 10 — WCAG 2.2 target size: 24 px minimum on phones, 1440 px catalogue links (2026-12-29)

Target-size audit (WCAG 2.2 SC 2.5.8, 24 × 24 px minimum with spacing), measured in the lab.

Fixes:
- `home.css`: the "Keyboard shortcuts" disclosure gets `padding-block: 3px`. It was 19 px tall on
  phones; it is now 25 px. Nothing else moves.
- `explore.css`: `.xp-meta a` gets `padding-block: 4px` with `margin-block: -4px`. The hit area grows
  to about 26 px, but the layout does not change. The text stays where it was and the row height
  is unchanged.

Result (lab, one run each):
- Phone, 360 px with touch emulation (589 controls): under 24 px 1 → 0.
- Desktop, 1440 px with mouse (596 controls): under 24 px 61 → 1. The 60 catalogue "Open … →" links
  are now 25.8 px tall (minimum 25.8 px, none under 24). The one left is "Sponsor this list →" at
  20 px. It passes the spacing rule (0 failures), so it meets 2.5.8 without an exception. Not changed.
- Spacing failures at 1440 px: 47 → 0 (of the small targets).

Layout cost, checked properly: the first comparison looked like +84 to +110 px. That was lazy
rendering, not the CSS. When every row is rendered and settled, the 100 catalogue rows are
identical in height to `HEAD` at both 360 px and 1440 px (0 rows differ).

Budget: `home.css` 20,398 → 20,382 B gzip (budget 20,400, not raised). `explore.css` 7,676 B
(budget 7,680, not raised). The `?v=80` asset versions and the `sw.js` `v80` cache version are
unchanged, as in Round 9.

Evidence: before/after screenshots at 360 px and 1440 px (`/home/user/r15-before-*.png`,
`/home/user/r15-after-*.png`). The 1440 px catalogue pair is pixel-identical. The 360 px hero
disclosure is visibly unchanged apart from the larger hit area.

Validation: `npm run verify` PASSED; `npm run verify:deep` PASSED (0 notes); `npm test` 849/849.

## Round 11 — merge of `main` into the Round 10 branch; generated pages regenerated (2026-12-29)

The branch had fallen behind `main` (PRs #284, #292 and the offline-kit, catalogue-tour and tool
batches). PR #291 showed `CONFLICTING`, with about 2,780 conflicting paths, almost all of them
generated tool pages whose only difference was the `?v=` asset version and the tool count.

Decisions:
- Generated pages (`tool/`, `categories/`, `cards/`, `guides/`, `api/`, and the rest): took `main`,
  then ran `npm run build`. No generated page was hand-merged.
- `sw.js`: kept `main`'s code (offline workspace kits, catalogue tour). Cache version set to `v80`
  (not `v76`), so the asset versions stay above both sides' history. The branch's only `sw.js`
  change since the base was the version bump.
- `index.html`: kept the branch's homepage (Rounds 7–10); added `main`'s catalogue-tour loader
  and its "Catalogue tour" header link, which `scripts/tests/catalogue-tour.test.js` requires.
  The homepage generator (`build-home-prerender.py`) reports no change afterwards.
- `sitemap.xml`: regenerated by `build-sitemap.py`. The Round 6 decision (no `cards/` fragments)
  stands; `ARCHITECTURE.md` keeps the branch's sentence.
- `explore.js`: `main`'s rewritten comments. Branch code changes are all present.
- `CHANGES.md`: both logs kept. `main`'s log first, then this branch's log below a `---`
  separator. Neither log was edited.

Validation (after the merge, on the merged tree):
- `npm run verify` PASSED (1 note: `sw.js` changed, so the service-worker tests run under `npm test`).
- `npm run verify:deep` PASSED (1 note, the same one).
- `npm test` 912/912. The test-only dependency `jsdom` was missing in the sandbox and was installed
  in `/tmp/tenv` (outside the repo), as AGENTS.md §2 requires.

The PR was not merged. CI must pass on the new head before any merge decision.

## Round 12 — the catalogue tour no longer opens on a first visit (2026-12-30)

The catalogue tour merged from `main` opened by itself on a first visit. On a 360 px phone it covered
the search and the answer area; at 1440 px it sat over the first "Start here" cards. The owner asked for
an expert decision on this, so it was made here and is recorded as a decision.

Decision: the tour opens only when a visitor asks for it, from the "Catalogue tour" link in the
home-page header. It never starts on its own. The link is already one of the header chips on the first
screen, so the tour stays easy to find. Source: NN/g homepage guidance (read 15 Mar 2024), "Provide
immediate access to content", and "minimize motion" for interrupting movement.

What changed:
- `index.html` (inline loader): removed the automatic launch and its helpers. Clicking the header link
  still loads the tour and opens it non-modally.
- `scripts/tests/catalogue-tour.test.js`: the automatic-launch tests now assert that the tour never
  launches, including on a first visit. The first-visit test became an explicit-click test.
- `help.html`: the tour description now says it opens only from the header link.

Evidence (browser, fresh profile, one run each):
- Before (`main`, 360 px and 1440 px): the tour card opened on first load and covered the first screen.
  Shots: `/home/user/r17-now-first-360.png`, `/home/user/r17-now-first-1440.png`.
- After: first visit has no tour card and no tour script request. The first screen is clear.
  Shots: `/home/user/r17-after-first-360.png`, `/home/user/r17-after-first-1440.png`.
- After, header click: the card opens and is non-modal (`aria-modal="false"`) at both widths.
  Shots: `/home/user/r17-after-tour-360.png`, `/home/user/r17-after-tour-1440.png`.

Not changed: the tour's content, its assets, and the sitewide budgets. The homepage generator
(`build-home-prerender.py`) leaves `index.html` unchanged.

## Round 13 — phone browse row: five chips in two rows, first screen moves up (2026-12-30)

The phone hero showed six browse chips in three rows. The approved rule for phone chips is four or five,
with the rest moved to the directory. This round applies that rule.

Decision: on phones (600 px and narrower) Learning paths is hidden from the chip row. It stays on the page
and is reachable from the A–Z directory (two links) and from each of the 45 category pages. Guided jobs
stays visible because the homepage is its only route in. Five chips remain: Start with a goal, Guided
jobs, Categories, A–Z directory, Catalogue tour.

Phone padding on the chips goes from 13 px to 11 px on the same breakpoint, so five chips pack into two rows.

Measured (browser, 360 px touch and 1440 px, one run each):
- 360 px: chip row 142 → 92 px tall; chips visible 6 → 5; "Start here" heading top 916 → 850 px.
- 1440 px: unchanged (six chips on one row, 42 px tall; "Start here" top 718 px).

Budget: `home.css` gzip 20,400 B against the 20,400 B budget (base 20,382 B). The budget is not raised, and
the rule is written without a comment to fit. A shorter rule with a higher specificity (`.hero-jump-wide`
alone) was tested and rejected: the chip's own display rule won, so Learning paths still showed at 360 px.

Evidence: `/home/user/r18-before-first-360.png` and `/home/user/r18-after-first-360.png`, plus the 1440 px pair.
The homepage generator (`build-home-prerender.py`) leaves `index.html` unchanged.

## Round 19 — phone first screen: trust line on two lines, search placeholder fits, touch-only shortcuts hidden (2026-12-30)

Three small fixes to the phone first screen, from the list of open items.

1. **Trust line.** On phones (600 px and narrower) the letter-spacing on the trust line drops from .06em to .02em.
   At 360 px it goes from three lines to two (`.hero-facts` height 76 → 48 px). At 390 px and 1440 px the height is unchanged.
2. **Sticky search placeholder.** "Search 2806 tools…" is cut off beside the four icon buttons on phones. The placeholder
   now reads "Search tools…". The count stays in the hero line and in the input's accessible name ("Search 2806 tools").
3. **Keyboard shortcuts on touch-only devices.** The "Keyboard shortcuts" disclosure is hidden where the device has no
   hover and a coarse pointer (`hover: none` and `pointer: coarse`), so phones and touch tablets no longer show it.
   Desktop and any device with a fine pointer keep it. Keyboard use is unchanged.

Budget: `home.css` is 20,376 B gzip against the checker's 20,400 B limit (`scripts/check-critical-css.py`). The limit is not raised.
The room came from one comment that was trimmed to one line (meaning kept). The 20,400 figure is that checker's
limit; `scripts/perf-budget.js` separately allows 20 KiB for the same file.

Not done, with reasons:
- **Collapse the worked example on phones.** It would hide content on phones behind a disclosure. The owner was asked and did
  not answer, so it waits for a decision.
- **Random-tool button above the example.** A CSS `order` change would move it on screen without moving it in the DOM,
  so keyboard focus would no longer follow what is on screen (WCAG 2.4.3). It needs a markup change in the generated
  answer desk, which is not done here.
- **Task chips on one row.** Not changed. The chips are two rows at 360 px; no other width was measured.
- **Catalogue length on phones.** The homepage ships 40 catalogue rows in the static HTML, about 200 px each at 360 px,
  and the full list is about 8,000 px. Paging or collapsing the list changes how the catalogue behaves, so it waits for a decision.
- **Sideways shelf scrollers.** Checked: axe found no problem with keyboard access on them (the scrollable-region rule is among the rules run). No change.
- **Facet row on desktop.** Unchanged; it is a documented choice.
- **Sponsor link (20 px).** Passes the spacing exception. `explore.css` is 7,675 B against a 7,680 B budget, so there is no room
  for a size change. Left as it is.
- **Real-device performance.** No field data is available from this sandbox; the lab checks are the only evidence.

Measured (browser, one run each):
- 360 px: `.hero-facts` 76 → 48 px tall; the keyboard shortcuts disclosure is `none` (was `block`).
- 390 px: `.hero-facts` 48 px (unchanged); shortcuts `none`.
- 1440 px: `.hero-facts` 52 px (unchanged); shortcuts `block` (unchanged); sticky placeholder "Search tools…".
- axe-core, WCAG 2.0/2.1/2.2 A and AA plus best practice, homepage with the tour closed: 0 violations at 360 px and at 1440 px.

Evidence: `/home/user/r20-before-first-360.png` and `/home/user/r20-after-first-360.png`, plus the 1440 px pair.
The homepage generator (`build-home-prerender.py`) leaves `index.html` unchanged.

## Round 20 — the random-tool button sits above the worked example (2026-12-30)

The answer desk's "Pick a random tool" button was the last thing in the panel, under the worked example. A
visitor who wanted a random tool had to scroll past the example first. The button now sits between the example
tabs and the example, at every width.

Why it is a markup move, not a CSS `order` change: a CSS reorder would show the button first while keyboard focus
still followed the code order (example links first), which breaks WCAG 2.4.3 (focus order). Moving the element in
the markup keeps the two the same.

Measured (browser, one run each):
- Focus order matches on-screen order at 360 px and 1440 px (checked by sorting the panel's focusable controls by position).
- Panel height unchanged: 398 px at 360 px, 342 px at 1440 px.
- The button keeps its id (`randomToolBtn`) and its "or press R" hint, so the keyboard shortcut and script are unchanged.

Not changed: the worked example is still open on phones. Collapsing it behind a disclosure on phones is still an
owner decision, not made here.

Evidence: `/home/user/r21-desk-before-{360,1440}.png` and `/home/user/r21-desk-after-{360,1440}.png`.

## Round 21 — phone answer desk example collapses; phone catalogue pages are 40 rows (2026-12-30)

Two changes the owner approved: the worked example on the phone answer desk starts closed, and phone catalogue lists
show 40 rows a page instead of 60.

1. **Answer desk example (phones only).** The example is a `<details>` that is open in the HTML, so it works without JavaScript.
   On phones (600 px and narrower) `answer-desk.js` closes it on load. Its summary names the example ("20% off £80 · Discount
   Calculator") and follows the tabs. Choosing a tab opens it. The random-tool button stays visible above it.
   Measured at 360 px: the desk section is 514 px tall (was 699 px). The example is one tap away.
2. **Catalogue page size (phones only).** `explore.js` `PAGE_SIZE` is 40 at 600 px and narrower, and 60 above.
   Measured at 360 px: 40 rows and "Show 40 more (2846 left)". At 1440 px: 60 rows and "Show 60 more (2826 left)".
   The rule is shared by every list that uses the explore engine (homepage, catalogue, directory); the homepage list
   is lazy and starts empty. `scripts/tests/explore-list.test.js` now checks the phone rule instead of the literal 60.

Budget: `explore.js` 26,531 B gzip against 27,136 B (26.5 KiB). `home.css` is unchanged (20,376 B against the 20,400 B
critical-CSS limit). The desk's style comes from existing classes, so no new CSS was added.

Not changed: the random-tool button's position (Round 20); the desk's data; the sort order and relevance.

Evidence: `/home/user/r22-desk-collapsed-360.png`.

## Round 22 — the "did not load" page links to the front page, not to /tool/ (2026-12-30)

Report: clicking around from the front page, visitors see "This page did not load, and it is not your connection"
on tool pages such as `/tool/youtube-dj.html`. That page is the service worker's stall page (`stallPage()` in `sw.js`),
shown when an uncached navigation gets no answer within the patience window, twice.

Found: its "Go to the front page" link was `href="./"`. On a tool page that resolves to `/tool/`. There is no
`tool/index.html` in the repository, so the link led nowhere. Changed to `href="/"`, the site root, which is where the
front page is (`index.html`, `cachedIndex()` in the worker, and the canonical URLs all use the root).

Checked: the live `tool/youtube-dj.html` fetched successfully from outside the visitor's browser, and every other link
on tool pages is `../` (correct). The service-worker tests pass (3 of 3 files).

Not changed, and why: the stall itself. It is the worker giving up after 8 s (`UNCACHED_PATIENCE_MS`) twice, on a
63 KB page. Whether that is the visitor's connection, a busy origin, or the worker's own queue cannot be measured
from this sandbox. Changing the patience windows without field data would repeat the earlier stalls the comments in
`sw.js` describe, so it is left for a measured fix. To tell the cause apart, open the same tool link in a private
window (no service worker): if it loads there, the worker is the cause.

Evidence: the stall page's markup before and after (`href="./"` → `href="/"`), and the three worker test files passing.

## Round 23 — cache version bumped so returning visitors get matching code (2026-12-31)

Found: `explore.js`, `answer-desk.js` and `index.html` changed in Round 21 (`3a5ec6a42b`), but `CACHE_VERSION` stayed `v80`. The `?v=80` URLs were therefore the same for old and new code, so a returning visitor could be served a previous script beside a new page. `sw.js` also changed in Round 22 without a bump.

Changed: `CACHE_VERSION` `v80-2026-12-29` → `v82-2026-12-31` in `sw.js`, with `APP_VERSION` 80 → 82 in `home-core.js`. `main` took `v81-2026-12-23` after this branch was cut (PR #295 and others), so this bump skips to v82. `npm run build` then rewrote every `?v=` in the 2,940 HTML files and the JS that carries them. Checked with a normalised comparison: those files differ from HEAD only in the version token. `sitemap.xml` differs only in `lastmod` (now taken from each page's last real commit in the full clone, as `build-sitemap.py` intends). `tools-index.html` differs only in its generated date.

Checked: `verify` PASSED; `verify:deep` PASSED (critical CSS 89,771 B critical / 7,578 B deferred; first paint 15,696 B gzip HTML + 20,376 B gzip CSS); `npm test` 930 pass, 0 fail. The first deep run failed on the version mismatch above, and then on a missing test-only `jsdom` in `/tmp` after a sandbox reset. Both were fixed; neither was a site defect.

Stall check (Round 22 follow-up), a Chromium probe on a local server:
- Normal networking, homepage then six tool pages (and one real click from the homepage): no stall text.
- Forced slow origin (tool HTML delayed 20 s, uncached): the stall page appears, and "Go to the front page" lands on `/` with the homepage title and H1.
- Not checked: the live `/tool/` response. The live fetch failed from the sandbox. The local dev server lists `/tool/` as a directory (200), so "led nowhere" depends on the host.
- Not reproduced: the stall on normal networking. The cause is still open (see Round 22).

Not changed: copy on the stall page, the patience windows, and the homepage and footer. A draft "hire" page was not added (service promotion needs owner approval).

## Round 24 — the "did not load" page: where it starts (investigation only, 2026-12-31)

Question: why do visitors see "This page did not load, and it is not your connection" on tool pages?

Method: Chromium on a local server with a per-port delay on `/tool/*.html` only. Fresh profile per run; homepage first, so the worker is installed; the tool page was never visited. Results in `/home/user/r25-sweep.txt`:

| Origin delay | Stall page | Load time |
|---|---|---|
| 3 s | no | 3.1 s |
| 6 s | no | 6.1 s |
| 7.5 s | no | 7.6 s |
| 9 s | yes | 16.0 s |
| 12 s | yes | 16.0 s |

Reading `navigateFast` in `sw.js`: an uncached navigation has an 8 s bound (`UNCACHED_PATIENCE_MS`). If nothing answers, the worker aborts and retries once for another 8 s, then shows the stall page. So the page appears only when the origin takes more than 8 s to answer, and then after about 16 s. A 9 s answer would have arrived, but the worker had already abandoned it at 8 s, and the retry queues behind the same slow origin.

Findings:
- Normal networking (local server, all probes in Round 22 and here): no stall.
- The stall is the designed patience window, not a timing error below 8 s.
- The copy "it is not your connection" is not accurate when the origin is the slow part; the worker cannot tell the two apart.

Not changed: patience windows (`UNCACHED_PATIENCE_MS` 8000, `NETWORK_PATIENCE_MS` 2500) and the stall copy. Changing either changes visible behaviour and needs field data (Core Web Vitals and real stall reports) and owner approval. Options for the owner, with their trade-off:
1. Keep 8 s; change nothing.
2. Raise the uncached bound to about 15 s, so 9–15 s responses load instead of stalling. It costs a longer wait on a truly dead origin.
3. Keep the bound, but do not abort a response that has started arriving. The retry then only covers a stuck socket.
4. Change the copy to something true for both cases ("This page is taking too long to load").

## Round 25 — no sideways scrolling at 360 px on any checked page; labels and landmarks fixed (2026-12-31)

Found (audit of `main` after PR #296, at 360 and 1440 px, axe plus overflow):
- Sideways overflow at 360 px: `about.html` 592 px, `help.html` 428 px, `tool/youtube-dj.html` 416 px. Layout width was 360, so the content was the cause.
- Axe: `link-in-text-block` on the music category page; `label-content-name-mismatch` on the voice button (visible "Listen", name "Open voice controls"); `region` on the top bar of about, donate, help and sponsor; `color-contrast` in the tool-index footer (4.21:1).

Changed:
- `cards/youtube-dj.html` (source of `tool/youtube-dj.html`): the three-column master grid gets `id="dj-master-grid"` and stacks to one column at 768 px and below. At 360 px the three columns were about 79 px each, so Master Volume overlapped Tempo and the effect and sync buttons were clipped. Before/after: `/home/user/r26-shots/yt-360-{before,after}.png`.
- `about.html`: long unbreakable text (the mortgage URL, the email address, the footer link run) can wrap (`overflow-wrap: anywhere`, scoped to `main p`, `footer p` and the URL `code`).
- `help.html`: the email link can wrap inside `.contact` (overflow 428 → 360 px).
- Category pages (45) and `scripts/build-category-pages.js`: "Filter all N tools" is underlined, so it is not told apart by colour alone.
- Top bar on 18 pages: `role="navigation" aria-label="Site"` where the page already has a `<header class="hero">` (12 pages; a second banner would be a duplicate), and `role="banner"` on the other 6.
- `voice.js`, `voice-boot.js`: the voice button's name is "Listen: open voice controls", and "Listen: stop voice" / "Listen: resume voice" while playing. `scripts/tests/voice-system.test.js` updated to match.
- `tools-index.html` footer text (generated by `scripts/generate-ai-index.js`): `rgba(230, 250, 255, 0.45)` → `0.5`. Contrast 4.21 → 4.98:1. Only that page's footer rule changes.
- Cache: `CACHE_VERSION` `v82` → `v83`, `APP_VERSION` 82 → 83, `npm run build` rebuilt every `?v=`.

Checked after the change (`/home/user/r26-audit-final.out`): every page below has 0 axe violations and scrollWidth 360 at 360 px, and 0 at 1440 px. Pages: index (with the catalogue tour open, both widths), tools-index, music category, youtube-dj, about, donate, help, sponsor.
- `verify --deep` PASSED; 959 of 959 product tests pass; critical CSS 89,771 B / 7,578 B deferred, first paint unchanged.

Not changed, and why:
- The footer contrast on the other pages was not measured in this audit (only the tool index failed); a site-wide colour change needs its own pass.
- Pages not in the audit (tool pages in general, the other 40+ categories) were not checked for overflow here.
- Owner decisions still open: hire page, brand name, support copy, stall patience window (see Round 24).

## Round 26 — decisions from the owner: support wording, stall timing and copy, brand name recorded (2026-12-31)

Owner decisions (answers to the Round 24 questions):
- Hire page: keep as a draft. It stays outside the repo (not linked, not in the sitemap). Its unverified lines are still open.
- Brand: "Russell Head Digital" is chosen. It is not yet used on any public page. `about.html` ("maintains the project solo", "no company") and `donate.html` ("not a company") contradict it. Those lines are not changed here; they need the owner to confirm the business status before any public use.
- Support panel: the "£3 covers a domain renewal" line was already absent from `index.html`. Added the fee note from `donate.html` to the panel: one-off through PayPal, no subscription, PayPal may apply fees, the amount received can differ.
- Stall: changed to the option that fixes the cause measured in Round 24, plus accurate copy.
  - `UNCACHED_PATIENCE_MS` 8000 → 15000 (`sw.js`, comment carries the measurement).
  - Stall copy "This page did not load, and it is not your connection." → "This page is taking too long to load." (the title changes to match). The old copy was wrong when the origin was the slow part.
  - Measured with `/home/user/r27-sweep.txt` (origin delay on first visit, uncached tool page): 3, 6, 9, 12, 14 s all load with no stall (9 and 12 s stalled at 16 s before). A 40 s origin shows the new message after 30 s (two tries of 15 s).
  - Trade-off: a dead origin takes about 30 s to show the stall page, instead of about 16 s.
- `scripts/tests/sw-discipline.test.js`: the pinned constant moves to 15000 with the code.

Cache: `CACHE_VERSION` v83 → v84, `APP_VERSION` 83 → 84; `npm run build` rebuilt the `?v=` values.

Checks: `verify --deep` PASSED; 959 of 959 product tests; `sw-discipline` and `service-worker` tests pass; critical CSS 89,771 B / 7,578 B deferred; first paint 15,801 B gzip HTML (was 15,640 B, +161 B from the fee note) with the budget unchanged.

Not changed: the Round 25 audit findings on other pages; the `about.html` / `donate.html` company wording (owner to confirm); the "Support goes to the person" line in the panel (kept, not reviewed for brand).

### Round 26 evidence (re-measured this round; the earlier measurement files were not kept)

Stall sweep. Slow origin delays `/tool/` pages only. First visit to `tool/age-calculator.html` with the service worker active. Elapsed time is from navigation start.

| Origin delay | 8 s limit (main) | 15 s limit (this PR) |
|---|---|---|
| 3 s | loads, 3.1 s | loads, 3.1 s |
| 6 s | loads, 6.1 s | loads, 6.1 s |
| 9 s | stall page at 16.0 s | loads, 9.1 s |
| 12 s | stall page at 16.0 s | loads, 12.1 s |
| 14 s | stall page at 16.0 s | loads, 14.1 s |
| 40 s | stall page at 16.0 s | stall page at 30.0 s |

The stall page at 16 s is two 8 s tries. The new message is two 15 s tries.

Visible UI at 360 and 1440 px (before and after): support panel with the fee note scrolled into view, and the stall page. The screenshots were kept outside the repo and were lost when the sandbox was reset. The measured numbers above are the record.

- axe: 0 violations on the support panel at 360 and 1440 px, before and after.
- Sideways scroll: none. `scrollWidth` equals `clientWidth` at both widths.
- First paint: `main` 15,640 B gzip HTML; this PR 15,801 B (+161 B, the fee note). The CSS figure is 20,376 B against the 20,400 B budget, unchanged.
- PR diff: 3,030 files. Most of them are the `?v=83` → `?v=84` cache-busting change on every tool and category page, which a cache bump requires. Content changes are `sw.js`, `index.html`, `home-core.js`, the discipline test and this file.

## Round 27 — owner defaults: four header links on phones, "Latest" follows the stated date, sticky search named (2026-12-19)

Owner defaults (answers to the Round 26 questions):
- PR #300 merged. It had gone 11 commits behind `main`, so `main` was merged into the branch first. Conflicts: `index.html` (main's version kept, fee note re-added by exact match) and `sitemap.xml` (regenerated by the build). `verify --deep` passed: 1002/1002.
- Brand: no change. `about.html` and `donate.html` stay as they are until the owner confirms the status.
- "Latest": superseded in Round 28. The date pin was removed, because the owner confirmed the machine clock is correct and nothing should be hidden. The generator is back to its original date check.
- Header: on phones (360 px) it shows four links, not five. "Categories" is removed from the jump row. The categories section is still on the page, and the A–Z directory is still linked. At 1440 px the header still shows five links (Learning paths is visible there), as before.

Accessibility: the sticky search form is now `role="search"` with a label. axe had reported `region` on the homepage after scrolling, because the sticky search input sat outside any landmark. axe now reports 0 at 360 and 1440 px.

Measured (before, `main` at 387447b992 / after, this branch):

| Check | Before | After |
|---|---|---|
| Visible header links, 360 px | 5 | 4 |
| Visible header links, 1440 px | 6 (Learning paths shown) | 5 |
| Latest shelf rows, 360 px | 20, first row dated 2026-12-23 | 20, all dated 2026-12-19 (pinned build; pin removed in Round 28) |
| axe, 360 and 1440 px, after scroll | `region` 1 | 0 |
| Sideways scroll, 360 and 1440 px | none | none |

Decided in Round 28: nothing is hidden. The archive `new.html` keeps every dated tool, and the build uses the machine clock.

Checks (pinned build, before Round 28): `SITE_TODAY=2026-12-19

## Round 28 — owner decisions: nothing hidden, machine clock, personal brand (2026-12-19)

Owner decisions:
- Nothing is hidden. The "Latest" shelf and the full archive (`new.html`) show every dated tool. The date pin from Round 27 is removed. `scripts/build-home-prerender.py` is back to its original date check, against the build machine's clock.
- The machine clock is correct. No date override is used in any build.
- Brand: personal name only. "Russell Head Digital" is not used on any public page. `about.html` and `donate.html` stay as they are. The brand is not yet approved for public use.

Kept from Round 27, as decided: the phone header shows four links, and the sticky search is a named landmark (axe reports 0 at 360 and 1440 px after scroll).

Checks: see the deep-gate result in the PR description.

## Dependabot merges, PR clean-up and colour batch — 2026-12-19

Merged, one PR at a time, after checks passed:

- **#232** setup-node 7.0.0 → 7.2.0 (`c0afd1ebe6`).
- **#203** upload-artifact 7.0.1 → 7.0.2 (`94c633268d`). First merge attempt refused while `main` moved; merged on retry.
- **#202** download-artifact 8.0.1 → 8.0.2 (`406eddda8c`).
- **#303** `ai-board-moderation.yml`: `actions/checkout` pinned to the commit SHA `3d3c42e5…` (v7.0.1), matching the other workflows. Replaces #201, which proposed a tag pin and was closed as superseded.
- **#304** `poetryfordew.html` night-sky edition, re-based on current main. The footer keeps the approved "no tracking ads" wording. Replaces #229. The page is still not linked from the front page or the sitemap.
- **#305** palette batch: 149 tool cards moved from cyan/green to black and gold, colour only (`scripts/check-colour-only.py` passes against `origin/main`). Replaces #219. `ai-realistic-face-avatar` keeps its colours because main has accessibility fixes in that file.

Closed as superseded, with the reason in each PR comment:

- **#221** (flywheel removal): main already has no flywheel and the plain random-tool button.
- **#224** (v55 performance branch): would roll the cache back from v84 to v55.

Still open and **not merged**, because each adds new pages and needs owner approval: **#155** (28 tools, 58 new files), **#252** (7 tools, 21 new files), **#301** (chess and creative studios, 69 new files), and **#270** (futures games and preparedness tools, conflicting).

Checks: 360 px and 1440 px before and after on the recoloured tool page: no console errors, no sideways overflow. The poetry page: no console errors at either width, and its inline scripts pass a syntax check.
