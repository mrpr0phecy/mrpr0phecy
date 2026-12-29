# Tool quality lead handoff

**Branch:** `arena/654a050e-mrpr0phecy`
**Audit date:** 2026-12-29
**Scope:** the first 50 tools in `QUALITY.csv`; PR #284 remains open. The explicit Round-2 top-ten review order and detailed source/test observations are in `QUALITY-ROUND2.md`.
**Owner approval:** required before changing calculator code, deleting, merging, hiding, changing URLs, or changing published wording. No such changes were made in this pass. Entries below are proposals only.

## Selection and evidence rules

The 50-tool inventory is preserved in `QUALITY.csv` order. **Demand labels are qualitative high/medium/low triage labels, not measured demand**: no exported demand values were found. Risk labels similarly guide review priority; they are not probability estimates.

This is a quality/review register, not a medical, clinical, financial, legal, electrical, or fire-safety certificate. A formula pass covers only the listed DOM vectors. It does not approve every source claim, classification, recommendation, product term, or use case. The source register is `QUALITY-SOURCES.md`; exact inputs, expected outputs, observed outputs, source IDs/URLs, last-checked dates, and rerun commands are in `QUALITY.csv`.

## Current verification results

- `scripts/tests/quality-lead-tools.test.js`: **10/10 passing**.
- Round-2 targeted clinical/fire/flood/quality-lead run: **24/24 passing**; the focused probe separately catches the turnout margin missing from the older fire assertion.
- Full `npm test`: **881/881 passing**, **0 skipped**.
- Existing clinical/fire/flood baseline: exit 0; flood **14/14** (check the PASS output, not just the exit code).
- Existing accuracy/BMI baseline: **27/27 passing**.
- `node scripts/check-finance.js`: **100 checks passed**; this is a static/regression check, not financial approval.
- `scripts/quality-round2-probe.js`: **31 focused vectors, 23 PASS / 7 REVIEW / 1 FAIL**. The sole FAIL is Q030 turnout + SCBA margin/clearance; REVIEW rows preserve clinical/source uncertainty. Full expected/observed output: `/tmp/round2-focused-probe.log`.
- `scripts/quality-probe.js`: **38 vectors, 30 PASS / 8 FAIL**. Full expected/observed output: `/tmp/round2-finance-probe.log`.
- `scripts/quality-validation-probe.js`: **35 vectors, 25 PASS / 10 FAIL**. Full expected/observed output: `/tmp/round2-validation-probe.log`.
- The CSV has **50 unique rows / 18 columns** and **14 rows with explicit FAIL status**, plus additional rows requiring source or owner review (including the voltage-drop rounding/source review). The diagnostics are deliberately non-approval probes: they print failures and can exit 0; inspect their JSON summaries. Missing jsdom is a skip/error, not a pass.

## Improve findings — owner review required

| ID | Tool | Observed finding | Proposal |
|---|---|---|---|
| Q030 | `firefighter-rehab-wbgt-heat-stress.html` | Turnout + SCBA shows **Adjusted WBGT not valid** but also **Margin +6 °C / below limit / work can continue**; the bare-WBGT margin is +4 °C, not +6. Formula/table vectors otherwise pass. | **Immediate fire-safety review:** withhold adjusted margin and clearance for this mode and add the exact DOM regression; original ACGIH edition and NIOSH/NFPA claims remain UNVERIFIED. |
| Q018 | `abg-blood-gas-interpreter.html` | Normal vector shows PaO₂ 90 mmHg and P/F 429 normal but also widened-gradient/“hypoxaemia” wording. PubMed identifies Albert/Winter as *Ann Intern Med* 1967, not NEJM; ±2 and other rules are unverified. | **Improve / clinical source and wording review:** check output consistency and exact formula sources; no diagnosis is made by this audit. |
| Q019 | `anion-gap-electrolyte-corrector.html` | Arithmetic vectors pass, but Katz/Payne journal citations are wrong, Payne’s original coefficient differs from the card’s attribution, and fetched corrected-calcium evidence challenges the “genuinely raised” conclusion. | **Improve / clinical source review:** verify every coefficient, citation, band and conclusion before approval. |
| Q034 | `loan.html` | A nonnumeric amount after a valid £12,000 calculation leaves the stale £12,000 total and a down-payment warning; no NaN is not sufficient validation. | **Improve:** validate before calculating and clear stale results; owner financial review. |
| Q035 | `debtpayoff.html` | Blank/nonnumeric balance renders **0 months, £0.00 interest, £0.00 total** instead of a validation error. | **Improve:** reject blank/invalid balance; do not show a zero-month success. |
| Q036 | `compoundinterest.html` | Zero rate and zero contribution fall back to defaults; blank principal silently produces large contributions and “Calculation complete”. The pure zero-contribution engine is correct, but the UI path is not. | **Improve:** separate zero from missing values and validate the UI; retain the pure-engine regression separately. |
| Q037 | `investment.html` | Zero-rate comparison renders `£NaN`; blank rate silently falls back to 7% and large early/late values. | **Improve:** handle zero-rate comparison and reject missing rates; owner financial review. |
| Q038 | `tax.html` | £40,000 salary with 5% pension produces NI £2,034/net £30,880; the gross-NIC expectation from HMRC NIM02365 is NI £2,194/net £30,720. | **Improve:** verify ordinary pension versus salary-sacrifice treatment and correct the NI path; owner financial review. |
| Q039 | `salary.html` | After a valid UK calculation, gross income zero shows a warning but leaves the previous net result visible. US brackets are illustrative, not officially verified. | **Improve:** clear invalid results and source/label the US bracket table; owner financial review. |
| Q040 | `uk-stamp-duty-calculator.html` | Blank, nonnumeric, and −1 prices render **SDLT due £0 on £0** rather than validation. Standard/FTB/additional boundary arithmetic otherwise passes the listed vectors. | **Improve:** reject invalid prices; eligibility and relief still need owner review. |
| Q041 | `pro-rata-salary-calculator.html` | Nonnumeric salary renders FTE/pro-rata/hourly values of £0 instead of validation. Zero hours does show “Enter salary and hours”. | **Improve:** distinguish blank from numeric zero and clear stale output. |
| Q042 | `notice-period-end-date-calculator.html` | Calendar vectors pass, but blanking the date after a valid calculation leaves the previous end date visible. | **Improve:** clear or explicitly invalidate the result; legal/contract wording remains owner review. |
| Q043–Q045 | liquid, stone/pound, and temperature converters | Normal UK/US and edge vectors pass, but nonnumeric input is sanitised to blank and then treated as zero (0 litres, 0 kg, or 0 °C). | **Improve:** validate blank input rather than silently converting it to zero. |
| Q048 | `voltage-drop.html` | The card renders **10.64 V / 4.63%** for 20 A, 30 m, 2.5 mm² copper at 230 V. The existing test allows 10.5–11.1 V; the card’s rounded 18 mV/A/m citation gives a **10.80 V** cross-check. The 0.16 V difference is consistent with table rounding and is not proof of an arithmetic defect. | **Review:** reconcile the resistance path with the cited table and record the exact source/edition; owner electrical review. |
| Q049 | `resistor-color-code.html` | An invalid third band value throws `TypeError: Cannot read properties of undefined (reading 'multiplier')` and leaves the prior 1 kΩ result visible. Valid no-band and grey-multiplier vectors pass. | **Improve:** validate band selections and clear stale output; owner electrical review. |
| Q003 | `calorie.html` | Adult Mifflin arithmetic/floor vectors pass, but the card’s age scope is not supported by the fetched adult study for children. | **Improve / hide candidate:** restrict to a sourced adult scope or implement a child-specific clinically reviewed equation. |
| Q002 | `bmr.html` | Mifflin arithmetic passes; the “other” male/female average, activity multipliers, and calorie-goal wording lack complete source support. | **Improve:** narrow/qualify scope and source assumptions. |
| Q006 | `hydration.html` | Neutral 35 ml/kg arithmetic passes; personalised activity/age/climate multipliers and quantified health claims are not substantiated by the fetched NHS/EFSA pages. | **Improve / hide candidate:** remove or source multipliers and claims; retain only a labelled estimate if owner approves. |
| Q007 | `heartrate.html` | Fox/Haskell arithmetic passes; the fitness-menu VO₂-max estimate and training/recovery classifications are not a measured Cooper test or validated diagnosis. | **Improve / hide candidate:** obtain a valid exercise/clinical source and correct the presentation. |
| Q008 | `blood-pressure-category-guide.html` | Pulse-pressure/MAP arithmetic and malformed-pair guard pass; NHS clinic/home guidance and AHA categories/crisis wording are mixed. | **Improve / hide candidate:** separate NHS and AHA tables and source crisis/symptom wording. |
| Q009 | `idealweight.html` | Devine arithmetic passes; “approved by medical associations” and ideal-weight framing lack verified primary references. | **Improve:** remove unsupported approval wording or supply primary references and limitations. |
| Q010 | `weight-based-dose-calculator.html` | Dose arithmetic and entered-maximum guards pass; the displayed BNF/BNFC reference table was not independently verified. | **Improve / hide candidate:** verify against current BNF/BNFC/SPC/formulary or remove the table; pharmacy review. |
| Q017 | `chads2vasc-hasbled-calculator.html` | Score arithmetic passes; NICE NG196 recommends CHA2DS2-VASc for stroke risk and **ORBIT**, not HAS-BLED, for bleeding-risk assessment. | **Improve:** accurately label HAS-BLED, add ORBIT or revise guidance, and verify anticoagulation wording. |
| Q020 | `pregnancy-due-date-calculator.html` | LMP calendar vectors pass; fixed conception/IVF offsets, fetal-size labels, and milestone wording are not all covered by the fetched NHS page. | **Improve:** source or qualify extras; preserve midwife/scan dating warning. |
| Q021 | `baby-formula-mixing-calculator.html` | Scoop arithmetic passes; NHS requires product instructions/supplied scoop and explicit water-first, ≥70°C, fresh-feed and leftover-discarding steps. | **Improve:** follow the tin/product instructions and make safety steps explicit. |
| Q005, Q012, Q013, Q016, Q022 | protein, IV fluids, clinical fluids, Apgar, heat index | Listed arithmetic regressions pass, but full primary sources/standards or some clinical/safety claims remain open. | **Improve / source review:** do not represent the arithmetic suite as clinical or safety approval. |
| Q011, Q014, Q015 | eGFR, NEWS2, GCS | Executed formula/boundary vectors pass; individual care, later guidance, and clinical judgement remain separate. | **Keep with clinical source review.** |
| Q023–Q032 | fire and hazmat cards | Executed hydraulics, shuttle, drafting, SCBA, ladder, WBGT, hazmat, and foam vectors pass; current full standards/tables were not independently retrieved. | **Keep with fire/hazmat source review.** |

## Merge proposals — owner decision required

- `bmr.html` + `calorie.html`: both use Mifflin-St Jeor and energy-expenditure estimates. Merge only after adult/child scope and source wording are resolved.
- `macros.html` + `protein-daily-intake-calculator.html`: overlapping protein/macro outputs. Consolidate only if athlete ranges and nutrition claims are sourced.
- `mortgage.html` + `loan.html`: both implement fixed-rate amortisation. A shared arithmetic engine could be considered, but product-specific assumptions, validation failures, and UI need separate review.
- The four simple converter cards (`gallons-litres-pints-converter`, `stone-pounds-kg-weight-converter`, `celsius-fahrenheit-kelvin-converter`, `speed-distance-time-calculator`) could share a conversion framework, but this is **not** a recommendation to hide distinct tools without demand evidence and owner approval.

No merge has been performed.

## Hide candidates — owner decision required

If the owner cannot obtain clinical/source approval, review hiding `hydration.html`, `heartrate.html`, `blood-pressure-category-guide.html`, and `weight-based-dose-calculator.html`. `calorie.html` also needs a child-scope decision. The finance/validation failures in Q034–Q045 and Q049 should be improved first; Q048 needs source/rounding review. Hiding is a separate owner decision, not an automatic consequence of a failed probe. These are proposals, not actions taken.

## Keep with source review

The clinical and fire cards have useful executed vectors, including NEWS2, GCS, eGFR, fire flow, hydraulics, hydrant, shuttle, drafting, SCBA, ladder, WBGT, hazmat, and foam checks. Keep them under review until the named current standards are checked; do not represent the tests as full standards certification. The finance linter and both diagnostics are regression/observation aids, not proof of every tax, investment, debt, mortgage, or salary rule.

## Source gaps

Full current IFSTA/NFPA/ACGIH/ISO tables, the original ACGIH edition and NIOSH statement, BNF/BNFC entries, primary Winter/Katz full texts, current AF guideline/rate tables, primary Devine and other ideal-weight references, a heart-rate/VO₂-max source, and an authoritative hydration-multiplier source remain unverified. US salary brackets, Scottish tax, student-loan treatment, salary-sacrifice/NI interaction, Q018 oxygenation wording, Q019 formula attributions/corrected-calcium conclusions, and Q008 crisis boundary also need exact current sources. See `QUALITY-ROUND2.md` and `QUALITY-SOURCES.md` for the explicit UNVERIFIED limits; search snippets are leads, not completed verification.

## Rerun commands

```sh
node scripts/quality-round2-probe.js > /tmp/round2-focused-probe.log 2>&1
node scripts/quality-probe.js > /tmp/round2-finance-probe.log 2>&1
node scripts/quality-validation-probe.js > /tmp/round2-validation-probe.log 2>&1
node --test scripts/tests/quality-lead-tools.test.js
node --test scripts/tests/clinical-tools.test.js scripts/tests/fire-tools.test.js scripts/tests/flood-safety-tools.test.js
node --test scripts/tests/accuracy-audit-001.test.js scripts/tests/accuracy-audit-002.test.js scripts/tests/accuracy-audit-003.test.js scripts/tests/accuracy-audit-004.test.js scripts/tests/accuracy-audit-005.test.js scripts/tests/accuracy-audit-006.test.js scripts/tests/bmi.test.js
node scripts/check-finance.js
```

The probes print expected and observed values even when they differ. Their exit status is not an approval signal; read the final JSON summary. Older harnesses can skip loudly and exit 0 when jsdom is absent, so check their output as well.

## Next owner actions

1. Review the explicit ten-tool order in `QUALITY-ROUND2.md`, starting with Q030 turnout clearance and the Q018/Q019 clinical wording/source issues; decide whether cards should be improved, hidden, or left unchanged pending review.
2. Assign clinical/pharmacy/electrical/financial review for the findings above, prioritising the explicit validation failures and Q038 NI/pension mismatch.
3. Supply exact source editions/tables and reviewers for the open gaps in `QUALITY-SOURCES.md`.
4. Approve or reject each merge/hide proposal; preserve URLs and published wording until then.
5. Add measured demand evidence before using popularity to prioritise merges or removals.
