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
