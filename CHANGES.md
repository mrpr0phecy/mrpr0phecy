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
