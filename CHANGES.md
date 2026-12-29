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
