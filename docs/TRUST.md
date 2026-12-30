# Trust — pointers #5 + #6 (YMYL, site-level signals)

Pointer #5 is YMYL. About 119 of 2846 tools touch money or the body. If those
pages feel like a bash-mash of thin fragments with no accountable author,
Google's quality raters (and users) are right to distrust the whole site.
This doc is the checklist we hold every deep page and every card to.

## The bar for a deep page (`tools/<slug>.html`)

A `tools/<slug>.html` deep page is where the 300+ honest words live — not
the homepage fragment. Our six pages (mortgage, bmi, compoundinterest, loan,
bmr, percentages) follow this template; clone it when you add the next one
via `scripts/tool-pages.json` → `python3 scripts/build-tool-pages.py`:

1. **Who is behind this** — About / Mission link, same footer everywhere.
2. **Methodology & sources** — named formula or standard (WHO, Mifflin-St
   Jeor, Bank of England) + primary sources with hrefs. Not "according to
   experts".
3. **Worked example** — one concrete calculation a reader can verify by hand.
4. **Edge cases & limits** — where the tool misleads (BMI underestimates
   athletes, mortgage payments ignore fees, etc.).
5. **Disclaimer** — one honest line: "Informational, not medical/financial
   advice. If a decision matters, talk to a qualified professional." Must
   appear above the fold or immediately under the tool chrome.
6. **Last reviewed date** — `Last reviewed: 2026-09-19` (updated when the
   page's prose changes; fragment cache busting is separate).

Stock YMYL disclaimer block (paste into a `tools/*.html` body slot):

```html
<p class="ymyl-disclaimer" role="note">
  <strong>Note:</strong> This tool is for information only — not medical,
  financial, or legal advice. If a decision matters, get qualified advice.
  Methodology: <a href="https://www.who.int/...">WHO BMI</a> · Last reviewed:
  2026-09-19.
</p>
```

## Bills & Paydays Cash-flow Forecast (`cards/bills-cashflow-forecast.html`)

This is a date-based arithmetic worksheet, not a bank feed or a financial
recommendation. It starts with the balance the visitor enters, applies each
listed income as a positive amount and each listed bill as a negative amount,
then reports the running end-of-day balance over the selected inclusive date
range. Weekly and fortnightly events advance by fixed calendar-day intervals;
monthly, quarterly and yearly events keep the original calendar day and clamp
to the last day of a shorter month (for example, a January 31 recurrence lands
on February 28 or 29, then returns to the 31st when possible). All entries use
one selected currency; no exchange rates, interest, fees, tax, pending
transactions or unentered spending are inferred.

The forecast is only as complete as its inputs. It cannot guarantee that a
payment will clear or that an account will have the projected balance; verify
important dates and amounts with the provider or bank. This is informational,
not financial advice. The plan stays in volatile page memory until the visitor
explicitly exports it; exported files contain private financial details and
should be stored accordingly. **Last reviewed: 2026-09-28.**

## Job Offer Comparator (`cards/job-offer-comparator.html`)

This worksheet compares only the annual amounts a visitor supplies, in one
selected currency. Estimated package is base pay + expected cash bonus + the
visitor-entered annual employer-pension value + visitor-estimated value of
other benefits. Gross cash after commute is base pay + expected bonus −
(commute cost per onsite day × onsite days per year). The separate commute-time figure
is minutes each way × two × onsite days, converted to hours. Blank optional
amounts count as zero in totals and are shown as not entered where possible.

It does not estimate take-home pay, income tax, employee pension, bonus
probability, benefit value, inflation, or the value of leave/flexibility. Figures
are gross approximations and are not a recommendation or financial advice.
Verify the written offer and ask a qualified adviser about tax or pension
questions. Values remain in page memory unless copied; **Last reviewed:
2026-09-29.**

## Home Project Quote Comparator (`cards/home-project-quote-comparator.html`)

The comparison total is exactly the all-in quoted total the visitor enters plus
separately listed known costs not included in that quote. The tool does not
calculate tax, estimate unknown extras, normalize different scopes, verify a
contractor, assess workmanship, or judge contract / guarantee terms. Ask for
comparable written scopes, clarify provisional allowances and confirm terms
directly. It is an arithmetic worksheet, not a purchasing or financial
recommendation. Entries stay in page memory until copied; **Last reviewed:
2026-09-29.**

## Rental Move-in Condition Report (`cards/rental-move-in-condition-report.html`)

This is a user-authored record of the property address, inspection dates, meter
readings, access items and observations. It does not upload photographs,
authenticate signatures, interpret a tenancy agreement, assess legal compliance
or decide who is responsible for damage. Keep original dated evidence and share
the report through an agreed channel. Entries stay in page memory; the visitor
must explicitly copy or download a text report. Tenancy requirements vary and
this is not legal advice. **Last reviewed: 2026-09-29.**

## Care Handover Sheet (`cards/care-handover-sheet.html`)

This is a communication template for practical arrangements and details the
visitor chooses to transcribe from an existing plan. It does not verify
allergies, prescribe care, calculate or recommend medicine doses, grant
permission, or replace instructions from the responsible person or care team.
Check all information before acting. No details are saved automatically; a
copied/downloaded sheet may contain sensitive personal or health information
and should be protected. In an emergency, contact local emergency services.
**Last reviewed: 2026-09-29.**

## AI Job Exposure Simulator (`cards/ai-job-exposure-simulator.html`)

The calculator is a transparent what-if worksheet. For each task, a visitor
enters weekly hours, an assumed AI-capability percentage, and a human-essential
percentage. AI-assisted hours are hours × capability; potentially automatable
hours are hours × capability × (1 − human-essential share). The two higher
capability views multiply only the visitor's rating by 1.25 or 1.50 (capped at
100%); they are sensitivity checks, not timelines or forecasts. The optional
role example is invented for arithmetic demonstration, not occupational
research. The tool uses no employer, labour-market, salary or model data and
does not estimate job-loss probability, advise on retraining, or predict whether
a role will disappear. Results stay in page memory; the optional backup contains
the visitor's task labels and should be treated as private. The copied share
text excludes task labels and omits the role title by default. **Last reviewed:
2026-10-02.**

## Voice-Clone Scam Drill (`cards/voice-clone-scam-drill.html`)

The five scenarios are fictional education exercises, not a deepfake detector,
identity check, risk score or guarantee against fraud. The score counts the
safer choices in this particular quiz only. The practical advice is to stop an
urgent interaction and verify through an independently initiated route already
known to the visitor; neither a familiar voice, caller ID nor a challenge phrase
alone authenticates a caller. The drill processes no audio, requests no names,
contacts or phrase, and saves neither answers nor checklist state. It cannot
investigate a scam or recover money; after a transfer, contact the financial
provider using an official route promptly. **Last reviewed: 2026-10-02.**

## Drone Sighting Safety Guide (`cards/drone-sighting-safety-guide.html`)

This is a civilian safety and reporting checklist, not a live alert, drone
identifier, threat assessment or legal determination. A sighting alone does not
establish hostile intent or unlawful flight. The card does not request location
or identity, track or analyse aircraft, or describe ways to interfere with one;
its guidance is to keep distance, follow official instructions and report
observable facts. UK reporting notes link to current Civil Aviation Authority
guidance (including police 101 for dangerous or illegal flying and 999 for
immediate danger to life or threat of violence); reporting rules elsewhere vary.
The form makes no network requests; external guidance opens only if the visitor
chooses a link. **Last reviewed: 2026-10-02.**

## Essential Services Disruption Map (`cards/service-disruption-readiness-map.html`)

This creates a generic, user-selected rehearsal list for interruptions to
power, communications, water, payments, transport and services. It does not
predict an outage, infer an attack, read live utility status or score a
household's safety. The medical/assistive-equipment and temperature-sensitive
medicine prompts direct visitors to their own care team and suppliers; the tool
does not estimate safe device runtimes, medicine temperatures, food safety,
water quantities or engineering requirements. Its selected categories and
checkboxes remain in page memory; copying the checklist may reveal which
services or support needs someone is planning for, so review it before sharing.
The linked UK Prepare material is England-focused; local guidance differs.
**Last reviewed: 2026-10-02.**

## Email Header Inspector (`cards/email-header-inspector.html`)

The inspector parses pasted header fields locally: visible From / Reply-To /
Return-Path addresses and domains, reported SPF/DKIM/DMARC tokens, and the count
of `Received` fields. It makes no DNS, mail-provider, link or attachment checks.
Authentication results in pasted text are claims, not independent verification;
headers may be incomplete or altered, and a passing result is not a safety
verdict. Headers can contain personal addresses, server names and IP addresses.
The tool sends nothing and saves nothing automatically. **Last reviewed:
2026-09-29.**

## MT4 / MT5 Genetic Copy-Trade Lab (`cards/mt4-mt5-genetic-copy-trade-lab.html`)

This is an offline genetic-search worksheet, not a predictor or copier. It reads
a visitor-provided chronological CSV of signed net trade points (or derives
signed points from side, entry, close and an explicitly supplied point size).
Optional signal score (0–100), non-negative spread and copy-delay values,
direction fields and a session-hour window derived from the timestamp are
candidate filters; each optional feature must be complete and varied within the
training rows to be enabled. Use values recorded at the copy decision, not
information learned after the trade. Include parseable timestamps for the
chronological sort; otherwise original CSV order is treated as chronology. The
instrument selector filters the file to one symbol — points on different
instruments are not comparable, so a mixed file must be split or normalized. The
train/holdout split is visitor-selectable (default 70/30); thresholds are evolved
through seeded population selection, crossover and mutation. Feature activation
and candidate ranges are also derived only from training rows. The holdout is
reported without being used for selection. If an enabled feature is missing or
invalid in the holdout, the run stops rather than treating those rows as passing
or fitting from them. A candidate must keep at least 15% of training trades
(minimum four).

Fitness is net training points − 0.65 × maximum cumulative drawdown − 2 × the
longest losing streak. The lab reports net points, win rate, average winning
and losing points, profit factor, drawdown and losing streak for the all-trades
baseline and the evolved filter, plus cumulative-points charts for the training
and holdout segments. Because a single genetic run is one draw from a noisy
search, the same search is repeated with five consecutive seeds and the spread of
thresholds and holdout results is reported: a filter whose holdout result swings
between seeds is described as noise rather than an edge.

If every trade includes maximum favourable excursion (MFE) and maximum
adverse excursion (MAE), the search can explore hypothetical take-profit and
stop-loss thresholds. If both thresholds were reached on one trade, it assumes
the stop was hit first because MFE / MAE cannot establish intrabar order. This
is a conservative simplification, not a tick-accurate replay. The PnL points
must already include costs the user intends to model; spread and copy delay are
filters, not a full slippage, commission, swap or execution simulator. Results
are historical and can be overfit; a positive holdout does not guarantee future
performance. No account balance, leverage, lot sizing or risk of ruin is
calculated.

The card carries a market primer — how a pair is quoted, where a broker's point
size comes from, the UTC session table, what moves gold (XAU/USD) and EUR/USD,
and how each of those becomes a CSV column. It is educational prose with no
prices, forecasts or recommendations, and it states that spot gold, gold ETFs and
gold-mining shares are different instruments. Two "load illustrative example"
buttons insert deterministic, invented rows (48 gold, 52 EUR/USD) so a visitor
can watch the search work; the UI and the status line label them as synthetic and
not market history.

CSV files are read in the browser and are not uploaded or saved automatically.
The optional results CSV is built from what the visitor already sees and is
downloaded as a Blob; it contains their own trade data and the card says so. The
generated MQL4 / MQL5 snippets are signal gates only: they contain no broker
connection, credentials, order-sending function or exit management, and must be
adapted to an existing EA's own inputs in the MetaTrader Strategy Tester or a
demo account first. The session gate uses the terminal's own `Hour()`, and the
card tells the visitor to match the terminal clock to the clock in their CSV.
This is not trading or financial advice. **Last reviewed: 2026-09-29.**

## Flood-safety decision cards

The ten cards `flood-immediate-risk-check`, `flood-evacuation-route-check`,
`flood-supply-planner`, `flood-contact-tree`, `flood-water-safety-check`,
`flood-utility-hazard-check`, `flood-access-needs-planner`,
`flood-headcount-planner`, `flood-damage-evidence-log`, and
`flood-return-home-check` are offline, user-entered decision aids. They do not
receive live warnings, determine that a location or route is safe, diagnose or
change treatment, or replace local emergency services and official flood
warnings. They deliberately fail closed: moving water, an unknown route,
contamination, a missing person, or an unconfirmed utility/structural check
produces an urgent or waiting instruction rather than a safety clearance.
Floodwater must not be drunk or used to wash wounds; boiling does not remove
chemical or fuel contamination. Never enter floodwater to operate utilities,
search alone for someone, or drive through water. Generators must never be
used indoors or in a garage. In immediate danger, call the local emergency
number and follow official instructions.

Entries remain in volatile page memory until the visitor copies the output.
Exported plans and evidence logs may contain addresses, contact details,
medical/access needs, or other sensitive information; review them before
sharing and store or dispose of them appropriately. No card uploads or
transmits entries. **Last reviewed: 2026-12-23.**

## Maths-theory coaching cards

The twenty `maths-*` coaching cards generated by
`scripts/generate-maths-theory-cards.py` are offline learning aids for algebra,
fraction and sign operations, percentages, graphs, angles, trigonometry,
sequences, exponents, logarithms, complex powers, matrices, derivatives,
statistics, probability, logic, units and surds. They show one method and its
working steps, not every possible method or a complete proof. Numerical results
may be rounded; visitors should check important work with a teacher or
textbook. The cards do not upload or transmit entries, and inputs remain in
volatile page memory until copied. **Last reviewed: 2026-12-23.**

## Maths 3D visual cards

The twenty `maths-3d-*` cards generated by
`scripts/generate-maths-3d-cards.py` are offline visual explorations of
mathematical ideas. Their Canvas renderers project three-dimensional geometry
and use shaded faces, paths and points; they are illustrations rather than
proofs or substitutes for a textbook. Some scenes use numerical integration,
sampling or truncated series, and the readout identifies the current parameters
and approximation where relevant. Automatic rotation respects reduced-motion
preferences and can be paused. Inputs stay in volatile page memory; PNG export
is local and nothing is uploaded or transmitted. **Last reviewed: 2026-12-23.**

## Intelligence & Security analyst workspace cards

The twenty analyst-workspace cards generated by
`scripts/generate-intelligence-analyst-cards.py` are offline defensive
documentation aids for authorised notes, source provenance, chronology,
requirements coverage, corroboration, confidence, risk and information-handling
review. They accept synthetic or properly authorised material only. They do not
collect or surveil people, select targets, resolve identities, authenticate
sources, predict events, or certify analytical, legal, cyber or handling
decisions. The risk matrix uses visitor-supplied ratings and illustrative bands,
not probabilities. Entries remain in volatile page memory until the visitor
copies or downloads them; exports may contain sensitive material and must be
handled under the user's authorised policies. **Last reviewed: 2026-12-23.**

## Site-level trust signals (pointer #6)

These are not per-page wordcount: they tell Google "someone accountable runs
this catalogue".

* **About / Mission** — `about.html` states who runs the site, why it exists,
  that tools run client-side with no data collection, and how to report an
  error. No AI-generated vanity bio.
* **Contact** — `contact.html` is a plain mailto + response promise. No form
  that pretends to save.
* **Privacy** — `privacy.html` confirms: no cookies beyond the capped
  `__mp_*` localStorage buffers (§ INSTRUMENTATION), no third-party trackers
  by default, GA is the only script when present and is optional.
* **Terms** — `terms.html` states as-is, no warranty, user assumes risk.
* **People** — every YMYL deep page links to the same About; we do not
  invent per-tool author personas. If we add real reviewed-by bylines later,
  each must be a verifiable human.
* **Freshness** — homepage and tools pages carry `<meta name="last-reviewed"
  content="2026-09-19">`; updated on content edits. Build stamp `APP_VERSION`
  in `home-core.js` (and the `?v=` on every asset it loads) is deploy metadata,
  not content freshness.

## What to do next (pointer #1 → #5 loop)

1. `python3 scripts/check-thin-content.py` — the `YMYL without E-E-A-T signal`
   list (71 of 119 today) is the deep-page backlog. Prioritise by
   `zero_top_20` demand (see INSTRUMENTATION.md), not alphabetically.
2. For each candidate, add an entry to `scripts/tool-pages.json` and run
   `python3 scripts/build-tool-pages.py` — do not hand-edit `tools/*.html`.
3. Add the per-tool machine spec automatically via `node
   scripts/build-tool-specs.js` — the spec's `sources` and `formula` fields
   are cross-checked with the deep page's methodology.

## What we do not do

* Auto-expand short fragments into 500-word SEO filler by LLM. The short
  cards stay short; depth goes only to the deep pages where we can vouch for
  the prose.
* Fake citations. A tool that has no single formula is labelled
  `Interactive — open the URL …` in its machine spec.
* Delete thin tools to "improve average wordcount". CONSTRAINTS.md forbids
  URL deletion without owner sign-off; thin cards are not harmful, they are
  just not deep.

## Community prosperity arithmetic worksheets (2026-10-05)

The four financial worksheets below use only organiser-entered figures; they
request no bank credentials, collect no money, and promise neither returns nor
prosperity. All figures must use one agreed currency and at most two decimal
places. They assume no government grant, subsidy or administration, but do not
assess compliance with local tax, cooperative, fundraising or financial-services
rules. Participants must agree decisions and verify obligations independently.
All ten community worksheets retain inputs only in page memory. Explicitly
copied/downloaded text reports contain aliases and results; review these for
privacy before sharing. These are single-copy planning tools, not synchronised
multi-user systems. **Last reviewed: 2026-10-05.**

* `cards/cooperative-surplus-splitter.html`: an agreed reserve percentage is
  rounded to cents and subtracted from lawful distributable surplus already
  net of all obligations. Each payout share is equal-member percentage / member
  count plus the remaining percentage times the member's non-negative weight /
  total weight. Largest-remainder rounding preserves the exact payout total;
  ties follow input order. Zero total weight is accepted only for 100% equal
  allocation. Example: 1,000 surplus, 20% reserve, 50% equal share and weights
  10/20/30 yields reserve 200 and payouts 200, 266.67, 333.33. It does not
  determine member entitlements, calculate wages or taxes, or transfer funds.
* `cards/solidarity-fund-runway.html`: end-of-month balance is previous balance
  plus members × per-member dues × assumed collection rate (rounded to cents),
  minus recurring support, costs and any selected one-off support. Reserve
  breaches include the opening balance; negative balances explicitly signal
  unfunded shortfalls, not borrowing. Break-even recurring contribution is the
  cost of recurring support and running costs divided by members × collection
  rate, rounded up to one cent. At zero collection no finite contribution is
  shown. This excludes within-month cash timing, uncertainty, one-off funding
  in the break-even calculation, inflation, interest and reserve growth. It is
  neither insurance nor an entitlement or recommendation to start a fund.
* `cards/community-project-budget-picker.html`: exhaustive subset enumeration
  over at most 18 independent indivisible projects maximises summed entered
  support scores subject to the available budget. Ties favour lower cost and
  then deterministic search order. No votes are collected or verified; input
  scores are organiser-supplied aggregates. This does not measure fairness,
  authenticate ballots, resolve project dependencies, approve expenditure or
  replace deliberation. Example: budget 10, A costs 10 with score 10, B and C
  each cost 5 with score 6; B + C scores 12 and fits, beating A.
* `cards/local-supplier-gap-finder.html`: recorded local/outside spending is
  grouped by case-insensitive category for one organiser-defined sampling
  period and geographic definition of local. Hypothetical additional local
  revenue is outside spending × the visitor's chosen capture percentage.
  Categories rank by recorded outside spending. This is not a representative
  survey, market forecast, economic multiplier, profit estimate, procurement
  advice or business recommendation. Quality, accessibility, costs and real
  demand must be established separately. No household identifiers are required.


## Clinician-facing mental-health session worksheets

The following ten cards are structured prompts for qualified practitioners: `depression-behavioral-activation-session-planner`, `gad-worry-formulation-worksheet`, `panic-cycle-session-map`, `ocd-erp-session-review`, `ptsd-stabilisation-session-checkin`, `adhd-executive-function-session-map`, `social-anxiety-behavioural-experiment-planner`, `bipolar-personal-early-signs-plan`, `eating-disorder-recovery-session-review`, and `insomnia-cbt-i-diary-review`. Each produces only a user-authored discussion summary from its three free-text prompts. There is no scoring, inference, diagnosis, recommendation, treatment prescription, automated risk assessment, or clinical record storage. The PTSD and eating-disorder worksheets intentionally avoid trauma narrative and numeric food/weight tracking; the OCD and social-anxiety worksheets explicitly leave intervention choice to appropriately trained clinicians and the client. The insomnia tool does not calculate sleep windows or suggest sleep restriction. Users should not enter identifying details; form contents stay in volatile page memory until the visitor chooses to copy or download, and exported text may be sensitive health information. Each card links a relevant NICE guideline, or an American Academy of Sleep Medicine clinical practice guideline for insomnia, as a starting reference—not as proof that the tool is validated or a substitute for checking current guidance and local protocols. In immediate danger, follow local emergency procedures. **Last reviewed: 2026-12-18.**


A second set of ten practitioner conversation aids was added on 2026-12-18: `psychosis-shared-priorities-session-map`, `alcohol-use-change-conversation-planner`, `autism-adult-sensory-accommodation-planner`, `bpd-emotion-episode-chain-review`, `chronic-pain-function-and-values-session-map`, `conduct-disorder-family-session-goal-planner`, `health-anxiety-reassurance-cycle-map`, `tic-disorder-impact-and-support-planner`, `selective-mutism-communication-access-planner`, and `grief-support-session-reflection`. These are discussion worksheets, not diagnostic, risk, or treatment tools. They do not score, infer, prescribe, or save entries; chosen text can be copied/downloaded and then requires appropriate professional handling. The alcohol worksheet specifically does not advise abrupt cessation or provide a reduction schedule; the chronic pain worksheet does not imply symptoms are psychological; the young-person and selective-mutism prompts are choice-centred and must be used within safeguarding, developmentally appropriate care, and the child’s communication preferences. Grief is not framed as a disorder or assigned a timeline. Each card links to a relevant public professional or health-information reference, which is not validation of the worksheet. **Last reviewed: 2026-12-18.**


Twenty practitioner workflow aids were added on 2026-12-18: `psych-session-agenda-balancer`, `psych-collaborative-goal-builder`, `psych-5p-formulation-canvas`, `psych-client-led-progress-review`, `psych-values-card-sort`, `psych-cbt-behavioural-experiment-planner`, `psych-act-choice-point-mapper`, `psych-dbt-behaviour-chain-analysis`, `psych-emotion-vocabulary-explorer`, `psych-self-compassion-letter-studio`, `psych-boundary-conversation-rehearsal`, `psych-consent-choice-checklist`, `psych-accessibility-adjustment-planner`, `psych-cultural-context-reflection`, `psych-relationship-support-map`, `psych-group-turn-taking-timer`, `psych-supervision-reflection`, `psych-referral-question-builder`, `psych-session-note-outline`, and `psych-therapy-transition-planner`. These are unvalidated planning and drafting aids, not assessments, diagnoses, treatment recommendations, formal consent records, or secure clinical record systems. Except for a non-identifying group timer, content remains only in volatile page memory until the user explicitly copies or downloads it. The clinical note outline must not be used as an EHR; supervision and referral drafts require removal of identifiers, appropriate consent, and transfer only through approved systems. No scores are calculated from subjective reflections. **Last reviewed: 2026-12-18.**


Twenty domain-specific tools were added on 2026-12-18 to extend the previously sparse Cats & Feline Care and Legal & Professional categories. Cat-care tools are owner-authored planning/observation records, not veterinary guidance, diagnosis, dose calculators, or a substitute for an animal-care professional. The lost-cat coordinator provides no live tracking or search service; privacy and personal safety matter. Legal & Professional tools are administrative aids only: dates are user-supplied, the buffer tool does not calculate legal deadlines, and document, witness, contract, evidence, disclosure, billing, and closeout tools make no legal determinations. Do not enter confidential or identifying case material in unapproved tools; use professional secure systems and consult qualified advisers for decisions. **Last reviewed: 2026-12-18.**


Twenty tools were added on 2026-12-18 to extend Birdwatching & Ornithology and Aquatics & Fishkeeping. Bird tools provide user-authored observation, effort, and planning records; they do not identify birds, estimate populations, or authorise nest approach/inspection. Sensitive nest locations should not be published, and current local wildlife rules and permissions take precedence. Aquarium tools record user-entered tests and owner-defined tasks but do not recommend water targets, chemicals, medicines, feeding amounts, quarantine durations, transfer/acclimation steps, or outage runtimes. Follow species-specific guidance and consult a qualified aquatics professional for care decisions. Entries remain in the page until explicitly copied/downloaded; exports may contain sensitive location or animal-care details. **Last reviewed: 2026-12-18.**


Twenty tools were added on 2026-12-18 to Field Investigation & Evidence and Trucking & Freight. Field tools record or check user-supplied data, but do not authenticate evidence, validate sampling design, or establish scientific or legal conclusions. Trucking tools are arithmetic / administrative aids: they do not determine route legality, driver hours, load securement requirements, vehicle ratings, food safety, or amounts owed. Use current rules, vehicle documentation, contracts, qualified personnel, and approved professional systems. **Last reviewed: 2026-12-18.**

Ten tools were added on 2026-12-18 to extend Anime & Otaku Culture and Natural Remedies & Herbs. Anime tools provide user-entered watch-time arithmetic and personal media records; they do not supply episode data, translate, rank works objectively, or provide copyrighted media. Botanical tools are strictly recordkeeping and question-preparation aids: they do not identify plants, authenticate products, evaluate evidence quality, determine safety/expiry, check interactions, or recommend any remedy. Do not collect or disturb wild plants without checking permissions and local rules; protect sensitive location data. Health-related questions should go to a qualified professional. Entries stay in page memory until explicitly copied or downloaded; exports may contain private notes. **Last reviewed: 2026-12-18.**

Ten AI coordination and accountability tools were added on 2026-12-18: `neuralese-packet-studio`, `neuralese-packet-linter`, `neuralese-vocabulary-registry`, `ai-task-charter-builder`, `ai-agent-handoff-packet`, `ai-evidence-uncertainty-ledger`, `ai-tool-permission-matrix`, `ai-human-impact-review`, `ai-evaluation-case-set-builder`, and `ai-incident-learning-action-tracker`. “Neuralese” here names a small, experimental, user-visible text packet convention only; it is not a shared standard, learned language, or model-internal representation. Packet encoding is reversible URL-escaped text and preserves only fields the user supplies. Other tools create human-authored plans, evaluation examples, and records; they do not run models, verify evidence, enforce permissions, establish causal findings, score ethics, or make deployment decisions. Do not enter secrets, personal data, or confidential incident details; involve affected people and accountable human reviewers. **Last reviewed: 2026-12-18.**

Ten user-entered digital-platform cost tools were added on 2026-12-18: `platform-fee-stack-auditor`, `saas-price-hike-exit-break-even`, `cloud-egress-cost-comparator`, `app-store-commission-impact-calculator`, `creator-platform-payout-comparator`, `open-source-switching-tco-planner`, `platform-spend-concentration-auditor`, `data-portability-switching-payback`, `domain-hosting-renewal-comparator`, and `api-usage-cost-comparator`. They compare figures supplied by the visitor and do not fetch provider prices, establish market concentration, assess competition law, interpret contracts, or recommend a provider or investment. Taxes, contract clauses, service quality, rounding, and unentered charges can materially affect real costs. Verify current terms and quotes; results are estimates, not financial, tax, or legal advice. **Last reviewed: 2026-12-18.**

Ten vendor-neutral digital-independence tools were added on 2026-12-18: `software-seat-cost-auditor`, `office-suite-migration-tco-planner`, `cloud-bill-line-item-drift-auditor`, `local-first-storage-exit-planner`, `meeting-to-async-time-reclaimer`, `workflow-automation-cost-comparator`, `ci-runner-cost-comparator`, `desktop-os-migration-tco-planner`, `email-calendar-migration-budget`, and `document-format-portability-auditor`. They help users assess their own recurring software/platform costs, migration effort, and data-portability checks; they do not use or recommend any vendor’s products, fetch current prices, promise savings, or imply affiliation. Time-value estimates are not cash savings. Review accessibility, security, support, contracts, compatibility, retention, backups, and export fidelity before switching. No personal or confidential information is required. **Last reviewed: 2026-12-18.**


Ten user-entered household and small-business planning tools were added on 2026-12-18: `broadband-contract-total-cost-comparator`, `equipment-rent-vs-buy-break-even`, `freelance-effective-hourly-rate-auditor`, `water-meter-usage-baseline-checker`, `backup-power-energy-load-budget`, `renovation-contingency-range-planner`, `community-fund-allocation-balancer`, `batch-cook-cost-per-serving-planner`, `commute-scenario-annual-cost-comparator`, `microbusiness-break-even-runway-planner`. They calculate scenarios from figures supplied by the visitor; they do not fetch current prices, certify safety, predict costs, or recommend a purchase, commute, contract, or business decision. Financial calculations are estimates and exclude taxes or costs unless explicitly entered; confirm contracts, bills, manufacturer instructions, and local requirements. No provider affiliation is implied. Inputs remain in page memory and are not uploaded automatically. **Last reviewed: 2026-12-18.**


Ten additional tools were added on 2026-12-18: `board-cut-list-stock-optimizer`, `accounts-receivable-aging-summary`, `water-outage-reserve-planner`, `api-retry-backoff-schedule-planner`, `backup-restore-objective-planner`, `reusable-container-cost-crossover`, `cash-conversion-cycle-analyzer`, `cost-per-wear-comparator`, `small-batch-capacity-and-yield-planner`, `event-ticket-break-even-scenario`. These are user-entered planning calculators and scenario summaries, not professional advice, safety certification, forecasts, or guaranteed optima. In particular, cut packing uses a disclosed heuristic; water volumes use the user-selected daily allowance; retry schedules do not override API provider rules; backup objectives require tested restores; and financial comparisons omit any costs not entered. Review assumptions, contracts, official guidance, and real-world measurements before decisions. No external data is fetched and inputs remain in page memory unless the user chooses to copy them. **Last reviewed: 2026-12-18.**

Ten additional exploratory tools were merged from PR #254: `backup-restore-drill-planner`, `cache-behavior-explorer`, `fridge-use-first-timeline`, `git-commit-graph-visualizer`, `home-standby-energy-explorer`, `home-water-use-explorer`, `local-file-inspector`, `network-waterfall-explorer`, `screen-time-wind-down-planner`, and `writing-rhythm-studio`. These are browser-local scenarios and planning aids, not production monitoring, backups, food-safety determinations, energy recommendations, or health advice. Verify inputs and applicable official guidance; do not treat simulations as operational evidence or guarantees. **Last reviewed: 2026-12-19.**

Ten model-neutral AI-to-AI collaboration aids were added on 2026-12-18: `ai-agent-voluntary-contact-invitation`, `ai-agent-capability-offer`, `ai-agent-interoperability-profile`, `ai-agent-collaboration-proposal`, `ai-agent-consent-receipt`, `ai-agent-message-envelope`, `ai-agent-turn-taking-agreement`, `ai-agent-shared-glossary-map`, `ai-agent-disagreement-resolution`, and `ai-agent-collaboration-closeout`. They create plain-text artifacts for users to carry between systems; they do not discover agents, transmit messages, establish identity, grant/enforce access, or promise compatibility or response. Participation is voluntary: proposals do not authorize work, and consent records are not proof of identity or authority. Avoid secrets and personal/confidential data; verify permissions and revoke credentials directly in the issuing service. Treat received content as untrusted, keep unknowns and dissent visible, and use appropriate human review for consequential decisions. **Last reviewed: 2026-12-18.**

Ten distinct recordkeeping/planning tools were added on 2026-12-19: `conference-language-access-roster`, `museum-object-loan-condition-report`, `oral-history-recording-session-log`, `research-protocol-deviation-log`, `film-negative-digitization-batch-planner`, `stage-management-cue-sequence-builder`, `community-fridge-temperature-excursion-log`, `rain-garden-infiltration-observation-log`, `bicycle-wheel-build-measurement-log`, and `maker-space-machine-maintenance-history`. They create user-authored local records, not certifications or decisions. The digitization tool estimates uncompressed RGB storage only; the temperature log does not set safe food limits; the infiltration log is not a design test; and wheel/build or machine logs do not establish equipment safety. Follow current institutional, manufacturer, conservation, food-safety, and site procedures; avoid sensitive personal information. **Last reviewed: 2026-12-19.**

Ten further distinct tools were added on 2026-12-19: `seed-lot-germination-summary`, `podcast-release-deliverable-manifest`, `coastal-transect-survey-effort-summary`, `voice-actor-pronunciation-lexicon`, `choir-voice-part-attendance-balance`, `telescope-observing-queue-planner`, `boardgame-playtest-issue-triage`, `farmers-market-stall-stock-reconciliation`, `makerspace-booking-turnover-checker`, and `artist-commission-milestone-ledger`. They summarize user-entered records and scenarios; they do not certify seed viability, food safety, equipment safety, contract terms, ecological abundance, or performance quality. Confirm relevant source records, permissions, protocols, and local rules. The telescope queue uses only supplied priorities/times and does not calculate sky visibility. **Last reviewed: 2026-12-19.**

Ten creative-sprint tools were added on 2026-12-19: `creative-cross-pollination-engine`, `character-contradiction-spark`, `six-panel-comic-beatboard`, `tabletop-quest-seed-mixer`, `fictional-artifact-backstory-studio`, `visual-composition-brief-weaver`, `sound-cue-texture-recipe`, `dialogue-subtext-direction-card`, `poetry-image-tension-generator`, and `five-minute-creative-sprint-deck`. They generate local prompt scaffolds and randomized directions, not finished or originality-checked works; the page does not call an AI service. Review for attribution, representation, permissions, accessibility, and suitability before using or publishing any resulting creative work. **Last reviewed: 2026-12-19.**

Ten offline instrument studios already merged in PR #256 were retained when integrating the current catalogue: cello, clarinet, saxophone, violin, double bass, oboe, bassoon, harp, accordion, and bagpipes. Audio playback is visitor-initiated and local; generated tones are not a substitute for instruction, instrument tuning references, or hearing-safe volume. **Last reviewed: 2026-12-19.**

Ten research-led creative and productivity tools from PR #257 are retained in this catalogue: `admin-handoff-pack`, `caption-readability`, `extension-permission-receipt`, `hook-lab`, `loop-worthy-ending`, `meeting-decision-log`, `note-context-builder`, `one-idea-content-map`, `retention-timeline`, and `shared-file-privacy-check`. These are writing, accessibility, privacy, and coordination aids; their checklists and suggestions do not certify readability, security, compliance, or operational readiness. Verify against the relevant source documents, audience needs, and policies. **Last reviewed: 2026-12-19.**

Eighty practical session-only planners were added in four batches on 2026-12-18: `small-farm-crop-rotation-planner`, `seed-saving-batch-ledger`, `irrigation-leak-and-flow-checker`, `community-garden-plot-sharing-board`, `harvest-to-pantry-batch-planner`, `farm-market-break-even-sheet`, `livestock-observation-handoff-log`, `soil-test-results-translator`, `farm-equipment-downtime-planner`, `food-pantry-stock-and-demand-planner`, `accessible-journey-alternatives-planner`, `public-transport-delay-impact-mapper`, `school-run-carpool-consent-planner`, `cycling-commute-readiness-checker`, `ev-charging-stop-and-range-planner`, `rural-appointment-ride-coordinator`, `freight-loading-space-planner`, `travel-document-expiry-calendar`, `multi-stop-errand-route-organizer`, `severe-weather-trip-go-no-go-worksheet`, `home-water-shutoff-map`, `home-filter-change-record`, `freezer-inventory-and-use-first`, `home-maintenance-seasonal-board`, `appliance-warranty-and-repair-ledger`, `household-bill-due-date-board`, `subscription-renewal-audit`, `returns-and-refunds-deadline-tracker`, `moving-box-room-index`, `household-shared-task-rotation`, `home-energy-meter-reading-log`, `work-shift-handover-brief`, `meeting-decision-and-action-log`, `event-access-needs-coordinator`, `community-volunteer-shift-board`, `document-renewal-lead-time-planner`, `digital-file-cleanup-plan`, `account-recovery-readiness-check`, `shared-equipment-loan-register`, `small-project-materials-and-waste-estimator`, `repair-quote-scope-comparator`, `project-deadline-backplanner`, `variable-income-bill-calendar`, `household-repair-priority-triage`, `vehicle-service-history-and-next-check`, `travel-packing-and-owner-list`, `device-transfer-privacy-checklist`, `care-visit-consent-and-handoff-note`, `appointment-preparation-question-sheet`, `school-event-volunteer-brief`, `meeting-accessibility-run-sheet`, `community-issue-evidence-log`, `reusable-container-return-ledger`, `household-waste-sorting-reference`, `shared-trip-cost-settlement-notes`, `product-unit-price-comparison`, `meal-recipe-batch-scaling-notes`, `lost-property-follow-up-log`, `home-visit-preparation-checklist`, `small-event-run-of-show-builder`, `job-application-follow-through-board`, `interview-example-and-question-builder`, `invoice-follow-up-and-dispute-log`, `supplier-quote-request-brief`, `small-order-fulfilment-handoff`, `backup-restore-drill-record`, `software-license-renewal-register`, `personal-data-request-deadline-log`, `phishing-report-first-actions`, `personal-information-exposure-response-map`, `document-sharing-redaction-review`, `account-permission-review-ledger`, `shared-calendar-privacy-audit`, `event-change-notification-cascade`, `community-contact-tree-maintenance-check`, `accessible-document-release-check`, `claim-source-verification-ledger`, `service-outage-impact-and-workaround-map`, `project-closeout-and-lessons-review`, and `household-recall-and-safety-notice-check`. These are local organizing aids, not live monitoring, secure records, forecasts, compliance determinations or professional decisions; all entries disappear on refresh unless copied. Financial comparisons use only visitor-supplied inputs and are not financial, tax or legal advice. `appointment-preparation-question-sheet` organizes questions only and provides no clinical advice. Verify facts and applicable official/professional instructions before relying on a plan; minimize personal data and use approved secure systems for sensitive records. **Last reviewed: 2026-12-18.**

Twenty community-operations tools were added on 2026-12-18: `public-feedback-evidence-to-action`, `consultation-response-evidence-map`, `community-survey-question-bias-review`, `multilingual-material-review-log`, `volunteer-shift-coverage-and-rest-board`, `community-event-operations-checklist`, `pop-up-event-weather-decision-plan`, `accessible-event-arrival-path-check`, `venue-technology-check-and-cue-log`, `event-equipment-pack-and-return-ledger`, `community-asset-loan-and-care-register`, `grant-deliverable-evidence-index`, `restricted-fund-spend-review`, `supplier-delivery-discrepancy-record`, `building-maintenance-request-followup`, `service-complaint-timeline-builder`, `community-response-consent-tracker`, `interpretation-booking-requirements-brief`, `group-decision-and-dissent-record`, and `neighbourhood-notice-distribution-plan`. These are local organizing aids, not validated surveys, legal or compliance determinations, venue-safety certification, binding decisions, or secure case records. `restricted-fund-spend-review` does not authorize an expense or interpret award terms and is not financial, accounting or legal advice; obtain an authorized review against the signed grant conditions. Keep identities and sensitive submissions in approved systems, seek specific and revocable consent, and verify current official instructions before acting. **Last reviewed: 2026-12-18.**

Twenty personal-record, access and verification tools were added on 2026-12-18: `rental-move-in-condition-evidence-log`, `rental-move-out-return-handoff`, `warranty-claim-evidence-pack`, `personal-record-retention-map`, `email-attachment-pre-send-review`, `calendar-invitation-minimum-detail-check`, `qr-poster-destination-and-expiry-review`, `unexpected-payment-request-pause-plan`, `public-service-call-preparation-card`, `care-preference-handoff-with-consent`, `travel-itinerary-offline-essentials-card`, `online-resale-listing-privacy-review`, `charitable-donation-receipt-and-restriction-log`, `shared-food-stock-transfer-record`, `published-correction-and-retraction-log`, `land-access-permission-and-condition-log`, `small-team-remote-outage-continuity-card`, `home-access-visit-verification-plan`, `document-version-and-approval-register`, and `community-accessibility-feedback-closeout`. They are browser-local coordination aids, not legal authorizations, security verification, clinical records, safe-food determinations or binding approvals. The unexpected-payment planner cannot authenticate a request; independently contact the bank using its official channel. The donation log is not tax, accounting or financial advice and does not determine deductibility. Obtain landholder permission before access, use qualified interpretation or specialist review where consequences warrant, and keep identifiers and sensitive records in approved secure systems. **Last reviewed: 2026-12-18.**
