# Changes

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

The Checker requires ten existing catalogue tools, measured performance and
indexing evidence, the requested explanation/source/date/limit fields, a matching
`CHANGES.md` entry, and recorded expected/observed test values. Its
`RECORD PASS` means only that the batch record is complete and those recorded
values agree. It does **not** execute the cards or replace DOM tests, source
verification, professional review, owner approval, or browser checks at 360 and
1440 px. Near-duplicate merge/hide entries remain recommendations only.

## Near-duplicate recommendations — 2026-12-23

These are **review recommendations, not Batch 1 and not actions**. They use
repository inspection and the existing Round-2 regression register, not a
popularity ranking. No demand-based merge or hide decision is made.

| Tools | Recommendation | Evidence and remaining limits |
|---|---|---|
| `bmr` + `calorie` | **Improve both; do not merge or hide yet.** | Both cards use Mifflin-St Jeor and activity-based energy estimates. `cards/bmr.html` has age 15–80, an “other” average equation and unit toggles; `cards/calorie.html` has age 1–120, saved profiles and a weekly-goal calculation. Q002/Q003 already require source and age-scope review, so overlap alone is not enough to consolidate them. |
| `macros` + `protein-daily-intake-calculator` | **Keep both as distinct offerings; source review remains open.** | `cards/macros.html` calculates BMR/TDEE, goal-adjusted calories, custom percentage macros and a meal plan. `cards/protein-daily-intake-calculator.html` instead calculates a weight/activity g/kg target, unit conversion, per-meal amounts and a range. They overlap on protein output but are not interchangeable. Q004/Q005 nutrition-source limits are not cleared by this recommendation. |
| `mortgage` + `loan` | **Improve both first; consider a shared engine only after review.** | Both implement fixed-rate monthly payments and amortisation with extra payments. `cards/mortgage.html` adds property tax, insurance, regional presets and scenario comparisons; `cards/loan.html` supports mortgage, auto, personal and student loans and multiple currencies. Q033 records arithmetic coverage, while Q034 records a stale-result validation failure in `loan`; product terms, APR, fees and financial advice remain unapproved. |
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
