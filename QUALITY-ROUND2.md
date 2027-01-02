# Round-2 highest-risk quality review

**Audit/check date:** 2026-12-29 (UTC)
**Branch / HEAD:** `arena/654a050e-mrpr0phecy` / `8f3bdd18c47e065ad9d8eda84ef49aab9039b916`
**Scope:** 50 tools in `QUALITY.csv`; PR #284 remains open.
**Decision state:** observations and proposals only. **Owner approval is required before any calculator change, wording or URL change, merge, hide, deletion, or PR merge.** No card or published UI text was changed in this pass.

## Ranking method and limits

This is the explicit Round-2 review order for the **ten highest-priority tools**, not a measured probability of harm. It prioritises potential safety/clinical/financial consequence, whether a contradiction was reproduced through the DOM, and whether a high-consequence source claim remains unverified. Demand labels are qualitative; no exported demand values were found. A passing arithmetic vector is not clinical, financial, legal, electrical, fire-safety, wording, or source approval.

| Rank | ID / tool | Why it is high priority | Register status after this audit |
|---:|---|---|---|
| 1 | Q030 — Firefighter Rehab & WBGT | Turnout + SCBA selection simultaneously says adjusted WBGT is invalid and displays “below limit / work can continue” with a contradictory margin. | `FAIL_EDGE_AND_VALIDATION` |
| 2 | Q018 — Arterial Blood Gas Interpreter | Normal vector shows PaO₂ 90 mmHg and P/F 429 as normal but also prints widened-gradient/“hypoxaemia” wording; citation and formula claims need review. | `IMPROVE_SOURCE` |
| 3 | Q019 — Anion Gap & Corrected Electrolytes | Corrected-calcium conclusion and formula attributions conflict with fetched evidence; Katz/Payne journal citations are wrong in the card. | `IMPROVE_SOURCE` |
| 4 | Q038 — UK Tax Estimator | A normal £40,000 / 5% pension vector confirms a £160 annual NI and net-pay discrepancy against HMRC’s gross-earnings rule. | `FAIL_SOURCE_AND_CALCULATION` |
| 5 | Q010 — Weight-Based Dose Calculator | Dose arithmetic passes, but the paediatric reference table is not verified by a current BNF/BNFC or by the product-specific SPCs fetched. | `REVIEW_SOURCE` |
| 6 | Q017 — CHA₂DS₂-VASc / HAS-BLED | Score arithmetic passes, but NICE recommends ORBIT for bleeding risk; treatment wording and the Friberg table remain unverified. | `IMPROVE_SOURCE` |
| 7 | Q008 — Blood Pressure Category Guide | Both 179/120 and 180/120 enter the crisis band although fetched AHA wording says “higher than 180/120”; NHS and AHA thresholds are mixed. | `IMPROVE_SOURCE` |
| 8 | Q036 — Compound Interest | A valid 0% rate produces interest instead of £0; a zero contribution reuses defaults; blank principal produces a large successful-looking result. | `FAIL_EDGE_AND_VALIDATION` |
| 9 | Q037 — Investment Calculator | A 0% comparison renders `£NaN`; a blank rate silently becomes 7% and produces early/late results. | `FAIL_EDGE_AND_VALIDATION` |
| 10 | Q035 — Debt Payoff | A nonnumeric balance, sanitised by the HTML input to blank, renders 0 months and £0.00 instead of validation. | `FAIL_VALIDATION` |

**Still queued, not cleared:** Q034, Q039, Q040, Q041, Q042–Q045, Q048, Q049 and the other fire/hazmat source reviews. Their observed failures and limits remain in `QUALITY.csv` and `HANDOFF.md`. This top-ten order does not hide or close them.

---

## 1. Q030 — `firefighter-rehab-wbgt-heat-stress`

- **Risk / jurisdiction:** high-consequence occupational heat assessment; international fire/occupational context, not a department-specific rehab protocol.
- **Sources / editions / URLs / independent corroboration:**
  - CCOHS, *Hot Environments — Assessment and Control Measures*, fact sheet revised **2026-06-30**, Canada: https://www.ccohs.ca/oshanswers/phys_agents/heat/heat_control.html. Its screening grid is attributed to the **2026 ACGIH TLVs/BEIs**. CCOHS and the DIR-hosted document independently retrieved here agree on the formulas and screening values; this is corroboration of the reproduced table, not direct retrieval of the original ACGIH booklet.
  - California DIR/DOSH-hosted ACGIH *Heat Stress and Heat Strain*: https://www.dir.ca.gov/dosh/doshreg/Heat-illness-prevention-indoors/heat-tlv.pdf. Reviewed chunks 0–1 contain the outdoor/indoor formulas, Table 2 grid, clothing exclusions, and screening limitations. The exact ACGIH edition/publication date in this PDF is **UNVERIFIED**.
- **Test inputs and observed results:** outdoor natural wet bulb 24 °C, globe 32 °C, dry bulb 28 °C, moderate work, 25–50% duty, acclimatised, work clothes: **26.0 °C WBGT, 30.0 °C TLV, +4 °C margin**. Indoor gives **26.4 °C**; unacclimatised moderate gives **27.0 °C action limit / +1 °C**; heavy work gives **29.0 °C / +3 °C**. Very heavy + 75–100% duty gives no invented threshold; natural wet bulb 30 °C gives **30.2 °C / OVER LIMIT**.
- **Reproduced failure:** with the same readings but `Turnout gear and SCBA` selected, the DOM shows `Adjusted WBGT not valid`, caption `30 − WBGT 26`, **Margin +6 °C**, and `below limit / work can continue with monitoring`. The bare-WBGT margin would be +4 °C, not +6 °C. Code inspection shows `adjusted = wbgt + cloth` (`24 °C`) is used for both branches even in turnout mode. This contradicts the card’s own warning and must not be treated as a defensible safety clearance.
- **Limits / UNVERIFIED:** direct original current ACGIH booklet and edition; the card’s NIOSH impermeable-ensemble and approximately 20 °C statement; NFPA 1584; two-cylinder/20-minute rehab baseline; individual physiological monitoring and local SOPs. **None is approved by this arithmetic pass.**
- **Proposal only:** withhold adjusted margin and “can continue” status for turnout + SCBA and add a regression assertion for that exact DOM state. Fire-safety owner approval required.

## 2. Q018 — `abg-blood-gas-interpreter`

- **Risk / jurisdiction:** critical-care acid–base interpretation; international clinical literature, not a single-jurisdiction treatment protocol.
- **Sources / editions / URLs / independent corroboration:**
  - Albert, Dell & Winters, *Quantitative displacement of acid-base equilibrium in metabolic acidosis*, **Ann Intern Med. 1967;66(2):312–322**, PubMed 6016545, no abstract: https://pubmed.ncbi.nlm.nih.gov/6016545/. This confirms the journal metadata; the card’s *NEJM* citation does not match it.
  - Gutowski et al., PubMed 33916476 and https://pmc.ncbi.nlm.nih.gov/articles/PMC8038584/ — ABG methods and limitations, including lack of consensus and delta-ratio limitations; not validation of every card rule.
  - Yuksel et al., **Eur Rev Med Pharmacol Sci. 2022;26(19):6985–6989**, PubMed 36263545: https://pubmed.ncbi.nlm.nih.gov/36263545/. The abstract uses Winter `1.5 × HCO₃ + 8` and reports a correlation; it does **not** validate the card’s ±2 range or general clinical use.
- **Test inputs and observed results:** kPa inputs pH 7.25, PaCO₂ 3.2, HCO₃ 12, PaO₂ 12, FiO₂ 21%, age 40, acute: **acidaemia, metabolic acidosis, Winter 24–28 mmHg, A–a 29.7 mmHg, expected ≈14, P/F 429**. PaCO₂ 4.5 kPa produces `added respiratory acidosis`; pH 6.2 is refused.
- **Observed logic/wording concern:** in that same normal-kPa output, PaO₂ is displayed as **90 mmHg** and P/F **429 normal**, yet the card also says the A–a gradient is wider than expected and refers to **“hypoxaemia.”** This is an observed output-consistency review item, not a diagnosis.
- **Limits / UNVERIFIED:** the original Winter full text and ±2 rule; age/4 + 4 expected A–a rule; Berlin/P-F thresholds and every classification/warning branch; the card’s journal citation. Arithmetic passes do not establish clinical validity.
- **Proposal only:** clinical owner review of the oxygenation wording and formula sources, then add an assertion for the normal-kPa vector. No wording changed.

## 3. Q019 — `anion-gap-electrolyte-corrector`

- **Risk / jurisdiction:** clinical electrolyte interpretation; SI/US units and laboratory-specific ranges. FICM is a UK clinical education source; the papers have their own study populations and are not jurisdiction-specific approval.
- **Sources / editions / URLs / independent corroboration:**
  - FICM Case of the Month #44: https://www.ficm.ac.uk/documents/what-is-the-albumin-correction-for-the-anion-gap — supports `corrected AG = AG + 0.25 × (40 − albumin g/L)`.
  - Katz, **NEJM 1973;289:843–844**, no abstract: https://pubmed.ncbi.nlm.nih.gov/4763428/. The card’s *Diabetes Care* citation does not match PubMed; the original equation/full text was not directly retrieved.
  - Hillier et al., **Am J Med. 1999;106(4):399–403**: https://pubmed.ncbi.nlm.nih.gov/10225241/. Six healthy subjects; overall mean 2.4 mEq/L per 100 mg/dL, nonlinear above 400 mg/dL where 4.0 was better. It does not establish universal clinical superiority.
  - RCPA, *Comparison of commonly used equations for sodium adjustment in hyperglycaemia* (2024): https://www.pathologyjournal.rcpa.edu.au/article/S0031-3025(24)00242-3/fulltext — substantial equation differences above 30 mmol/L glucose and no mortality-based clinical-superiority conclusion.
  - Payne et al., **Br Med J. 1973;4(5893):643–646**: https://pubmed.ncbi.nlm.nih.gov/4758544/. The fetched abstract derives `calcium − albumin + 4.0` using a 1.0 mg/dL coefficient. The card instead labels the later 0.8/0.02 form as “Payne’s formula” and cites *Lancet*, whereas PubMed identifies *BMJ*.
  - *Things We Do for No Reason: Calculating a “Corrected Calcium” Level*: https://pmc.ncbi.nlm.nih.gov/articles/PMC8340960/ — reports poor corrected-calcium agreement with ionised calcium and recommends direct ionised calcium when management depends on it.
- **Test inputs and observed results:** SI Na 130, K 4, Cl 100, HCO₃ 12, albumin 25, glucose 28, urea 8, calcium 2.10: **AG 18; with K 22; corrected AG 21.8; delta 0.50; Katz 136.4; Hillier 139.6; corrected Ca 2.40; calculated osmolality 296**. Urine Na 40/K 25/Cl 80 gives **−15 mmol/L** and `not interpretable` with the raised plasma gap.
- **Limits / UNVERIFIED:** original Katz equation; Payne 0.02 attribution and corrected-calcium classification; delta-ratio bands; osmolar-gap threshold; urine-gap interpretation; “better-evidenced” and “largely dilutional” conclusions; reference ranges and clinical use. The card’s statement that corrected calcium reveals a “genuinely raised” value is particularly **UNVERIFIED** against the fetched ionised-calcium evidence.
- **Proposal only:** clinical/source review of every coefficient, citation, band and conclusion before approval. No card text changed.

## 4. Q038 — `tax`

- **Risk / jurisdiction:** UK employee tax estimate for **2026/27**, using the rest-of-UK tax case and standard category-A employee NIC assumptions; Scotland, student loans, salary sacrifice and individual payroll cases are excluded.
- **Sources / editions / URLs / independent corroboration:**
  - HMRC, *Rates and thresholds for employers 2026 to 2027*, published 2026-01-30, updated 2026-12-01: https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027. Lists the annual primary threshold **£12,570**, upper earnings limit **£50,270**, employee rates 8% then 2%, and PAYE deduction.
  - HMRC NIM02365: https://www.gov.uk/hmrc-internal-manuals/national-insurance-manual/nim02365 — NICs must be assessed on **gross earnings before pension contributions**, for net-pay and other arrangements.
  - HMRC income-tax rates: https://www.gov.uk/income-tax-rates and National Insurance rates/allowances: https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions — 2026/27 rUK PA £12,570 and NI threshold corroboration. These sources do not approve every card feature.
- **Test inputs and observed results:** gross salary £40,000, pension 5%, code 1257L, rUK, no student loan. Pension £2,000; taxable £38,000; rUK tax £5,086. Gross-NIC cross-check: `(40,000 − 12,570) × 8% = £2,194.40`, rounded **£2,194**; net **£30,720**; monthly **£2,560**. The card instead displays **NI £2,034, net £30,880, monthly £2,573**—a confirmed **£160 annual NI and £160 annual net discrepancy**, £13.33/month. The zero-pension and zero/blank-salary guard vectors pass.
- **Limits / UNVERIFIED:** ordinary pension versus salary-sacrifice handling, exact payroll-period rounding, NIC category exceptions, Scottish bands, student loans, personal-allowance taper, and financial/legal advice. This is not financial approval of the expected result beyond the stated cross-check.
- **Proposal only:** correct the NI path to gross earnings and add the pension vector to regression tests after owner financial review. No code changed.

## 5. Q010 — `weight-based-dose-calculator`

- **Risk / jurisdiction:** high-consequence paediatric dosing in a UK/British National Formulary context; formulation, indication, age, organ function and local formulary all matter.
- **Sources / editions / URLs / independent corroboration:** BNF/BNFC direct fetches failed, so the displayed “typical UK BNF / BNFC” table remains **UNVERIFIED**. Fetched product-specific SPCs are:
  - emc product 5164, *Paracetamol 500 mg Tablets*, updated 2025-01-29: https://www.medicines.org.uk/emc/product/5164/smpc. Adults/children over 16: two tablets every four hours as required, not more than eight tablets/24 h; children 10–15: one tablet every 4–6 h, maximum four doses; not recommended under 10.
  - emc product 100828, *Paracetamol Tablets B.P. 500 mg*, updated 2025-08-20: https://www.medicines.org.uk/emc/product/100828/smpc. Adults/children 15+: one or two tablets every 4–6 h, maximum four doses; children 10–15: one tablet every 4–6 h; not recommended under 10; daily dose must not exceed 4 g.
  These are different product/age instructions, not independent verification of an 18 kg weight-based suspension table.
- **Test inputs and observed results:** 18 kg, 15 mg/kg per dose, four doses/24 h, 50 mg/mL: **270 mg, 5.4 mL, 1080 mg/24 h, 60 mg/kg/day**. Maximum 250 mg and maximum 1000 mg/24 h produce the expected STOP guards. The arithmetic does not establish that 270 mg or 1080 mg is an appropriate paracetamol dose for this child.
- **Limits / UNVERIFIED:** every BNF/BNFC reference-table row, current edition, age/indication/formulation/route, renal/hepatic adjustment, maximum-dose selection, and the card’s “safe” language. Product SPCs must not be generalised into a universal dose table.
- **Proposal only:** obtain exact current BNF/BNFC/SPC/formulary sources or remove/qualify the reference table after pharmacy owner review. No table or dose wording changed.

## 6. Q017 — `chads2vasc-hasbled-calculator`

- **Risk / jurisdiction:** atrial-fibrillation stroke/bleeding risk; NICE/NHS guidance, 2020 ESC/EACTS European guidance, and a Swedish derivation cohort. Local clinical applicability remains required.
- **Sources / editions / URLs / independent corroboration:**
  - NICE NG196, published **2021-04-27**, updated **2021-06-30**, recommendations chunks 0–1: https://www.nice.org.uk/guidance/ng196/chapter/Recommendations. Uses CHA₂DS₂-VASc for stroke risk and **ORBIT**, not the card’s HAS-BLED presentation, for bleeding-risk assessment.
  - ACC summary of the **2020 ESC/EACTS** guideline: https://www.acc.org/Latest-in-Cardiology/ten-points-to-remember/2020/08/29/13/29/2020-ESC-Guidelines-for-Atrial-Fibrillation-ESC-2020. Corroborates low-risk 0 men/1 women, consider at 1 man/2 women, recommend at ≥2 men/≥3 women, and high bleeding risk prompting follow-up rather than withholding OAC absent contraindication. This is a secondary summary, not the full current 2026 guideline.
  - Friberg et al., **Eur Heart J. 2012;33(12):1500–1510**, Swedish cohort 182,678: https://pubmed.ncbi.nlm.nih.gov/22246443/. Abstract supports risk-factor/discrimination findings, not direct retrieval of the card’s complete annual-rate table.
  - Pisters et al., **Chest. 2010;138(5):1093–1100**, Euro Heart Survey: https://pubmed.ncbi.nlm.nih.gov/20299623/. Supports development of HAS-BLED and its limitations; does not overturn NICE’s ORBIT recommendation.
- **Test inputs and observed results:** age 72 female + hypertension + diabetes + prior TIA + drugs + alcohol gives **CHA₂DS₂-VASc 6/9, non-sex 5, displayed Friberg 9.7%, HAS-BLED 3/9**. Age 60 female alone gives 1/no anticoagulation; age 60 man with hypertension gives 1/consider.
- **Limits / UNVERIFIED:** the complete Friberg annual-rate table, current guideline edition, HAS-BLED component definitions/high-risk threshold, treatment wording, valvular exclusions, and whether to add ORBIT or otherwise revise the presentation. Score arithmetic is not treatment approval.
- **Proposal only:** clinical owner selects the guideline basis and aligns sources/wording. No card text changed.

## 7. Q008 — `blood-pressure-category-guide`

- **Risk / jurisdiction:** adults’ blood-pressure categories and urgent-action wording; NHS/UK and AHA/US sources are distinct and must not be merged.
- **Sources / editions / URLs / independent corroboration:**
  - NHS, *High blood pressure*, page retrieved 2026-12-29: https://www.nhs.uk/conditions/high-blood-pressure/ — clinic **140/90 or higher**, home **135/85 or higher**, with symptom-dependent NHS 111/999 advice.
  - AHA, *What are the Signs and Symptoms of High Blood Pressure?*, last reviewed **2025-08-14**: https://www.heart.org/en/health-topics/high-blood-pressure/know-your-risk-factors-for-high-blood-pressure/what-are-the-symptoms-of-high-blood-pressure. US categories use **higher than 180 and/or higher than 120** for severe hypertension; hypertensive emergency requires symptoms and says call 911. Repeat measurement and symptom context matter.
- **Test inputs and observed results:** 128/82 gives pulse pressure 46 and approximate MAP 97 mmHg. **Both 179/120 and 180/120** produce `possible hypertensive crisis band`; 180/121 also produces it. Code inspection confirms `>=180 || >=120`.
- **Limits / UNVERIFIED:** the intended crisis boundary and whether it is NHS-style or AHA-based, symptom-dependent emergency wording, home-versus-clinic interpretation, and all category labels. The arithmetic PASS does not approve the clinical band.
- **Proposal only:** separate NHS and AHA tables and obtain clinical owner review of the exact boundary/emergency wording. No wording changed.

## 8. Q036 — `compoundinterest`

- **Risk / jurisdiction:** UK GBP illustration; general financial arithmetic, not product-specific financial advice.
- **Source / edition / URL / independent corroboration:** MoneyHelper, *Interest rates explained*, UK general guidance, retrieved 2026-12-29: https://www.moneyhelper.org.uk/en/savings/how-to-save/interest-rates-explained. It explains interest and compounding but does **not** validate this card’s monthly frequency, inflation, tax or contribution conventions. Independent expected values below come from the probe’s arithmetic engine, not from financial advice.
- **Test inputs and observed results:** principal £1,000, monthly £100, 12 months, inflation 1%, tax 10%, increase 1%:
  - rate 0%: expected future **£2,200 / interest £0 / contributions £2,200 / real £2,178**; observed **£2,312 / £112 / £2,200 / £2,289**.
  - monthly 0 at 12%: expected **£1,127 / £127 / £1,000 / £1,116**; observed reused-default **£2,395 / £195 / £2,200 / £2,371**. The separate pure engine’s zero-contribution value, 1126.825…, passes; the DOM fallback fails.
  - blank principal after HTML sanitisation: expected validation, observed **future £564,737 / contributions £501,250 / “Calculation complete”**, silently defaulting rather than rejecting.
- **Limits / UNVERIFIED:** contribution timing, rate/frequency conversion, inflation, tax and goal assumptions, and financial advice. General MoneyHelper guidance is not card-specific arithmetic approval.
- **Proposal only:** distinguish numeric zero from missing values, repair DOM zero-rate/contribution paths, and validate blank principal after owner financial review.

## 9. Q037 — `investment`

- **Risk / jurisdiction:** UK GBP investment-growth illustration; not a forecast or personalised investment advice.
- **Source / edition / URL / independent corroboration:** MoneyHelper, *Thinking about investing? Make sure you understand the risks*, UK general guidance, retrieved 2026-12-29: https://www.moneyhelper.org.uk/en/savings/investing/thinking-about-investing-make-sure-you-understand-the-risks. It warns that investments can lose value; it does not validate fixed-rate projections or this card’s early/late comparison.
- **Test inputs and observed results:** principal £1,200, 12 monthly contributions, one year:
  - 0% comparison: expected numeric early/late values without NaN; observed **early £NaN / late £NaN / “£NaN more!”**.
  - blank rate after HTML sanitisation: expected validation; observed silent **7% default**, future **£2.6k**, early **£95k**, late **£3k**.
  - the main zero-rate and 12% monthly-interest vectors pass.
- **Limits / UNVERIFIED:** fixed-return assumption, fees, inflation, tax, contribution timing, early/late comparison semantics, risk and financial advice.
- **Proposal only:** implement the zero-rate comparison and reject missing rates after owner financial review; do not present projections as guaranteed returns.

## 10. Q035 — `debtpayoff`

- **Risk / jurisdiction:** UK GBP debt-repayment illustration; not debt advice or a lender statement.
- **Source / edition / URL / independent corroboration:** MoneyHelper, *How to reduce borrowing on credit* (the fetched alias displays canonical `/en/everyday-money/credit/reduce-borrowing-on-credit`), UK general guidance, retrieved 2026-12-29: https://www.moneyhelper.org.uk/en/everyday-money/credit/should-i-save-or-pay-off-debt. It supports general interest-aware repayment decisions, not this card’s schedule or blank-input behaviour.
- **Test inputs and observed results:** normal balance £1,200 at 0% with £100/month gives **12 months / £0.00 interest / £1,200 total**; 12% gives **13 months / £84.78 / £1,284.78**; payment £10 triggers the insufficient-payment warning. After HTML sanitises nonnumeric balance to blank, observed **0 months / £0.00 interest / £0.00 total** instead of validation.
- **Limits / UNVERIFIED:** payment timing, fees, rate changes, final-payment rounding, and personalised debt advice. A zero-month success for a missing balance is not evidence that debt is cleared.
- **Proposal only:** reject blank/invalid balance and clear results after owner financial review.

## Evidence and rerun

- Focused DOM probe: `node scripts/quality-round2-probe.js`; source and observations are registered as S52 in `QUALITY-SOURCES.md`.
- Finance diagnostic: `node scripts/quality-probe.js`; rerun summary remains **38 vectors / 30 PASS / 8 FAIL** (S53).
- Validation diagnostic: `node scripts/quality-validation-probe.js`; rerun summary remains **35 vectors / 25 PASS / 10 FAIL** (S54).
- The probes deliberately print expected and observed results and can exit 0 with FAIL rows. Their exit code is not approval. Exact register updates are in `QUALITY.csv`; full source statuses and limitations are in `QUALITY-SOURCES.md`.
