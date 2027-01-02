# Homepage research — Round 2

Scope: the homepage of themostusefulsiteintheworld.com (`index.html`), read
against primary guidance. Each finding gives the source (with the date on
the page), what it means for this site, and how to test it. Where a page
could not be read, that is stated, and nothing is quoted from memory.

Placement: this file sits at the repo root because the owner asked for it
there. AGENTS.md says "no extra docs", so this is a conflict for the owner
to resolve.

## Findings (10)

### 1. "Latest" dates are not reliable — NEEDS OWNER DECISION
- **Source:** Google Search Central, "Creating helpful, reliable, people-first content" (chunk 0 of 3 read). It lists as a warning sign "changing page dates to seem fresh without substantial change".
- **Site meaning:** The "Latest" shelf is ordered by `<!-- added: YYYY-MM-DD -->` comments in `cards/*.html`. Measured on the tree at round 2:
  - 418 tools carry a comment date.
  - 167 carry `2026-12-23`, which is after the stated date of 19 Dec 2026.
  - The top 20 shelf entries are all `2026-12-23`.
  - Only 78 of 418 comment dates match the first git commit that added the file.
  - Round 1 said "Latest is real". That was too strong. It was checked against the comments, not against the history or the date.
  - The sandbox clock reads 29 Dec 2026, which conflicts with the stated date. The owner should confirm the true date.
- **Test:** For each card, compare the comment date with the first-add commit (`git log --diff-filter=A --format=%ad -- cards/<slug>.html`). Fail when any comment date is later than the build date. Owner decision: which date is true, and whether future-dated tools should be hidden from "Latest" until their date.
- **Status:** Not changed. Changing it alters what visitors see and which date is true is an owner fact.

### 2. A failed search needs a clear path forward — DONE (round 2)
- **Source:** NN/g, "3 Guidelines for Search Engine 'No Results' Pages" (Kathryn Whitenton, 5 Jan 2014, read). Say clearly that there are no results, and offer a way forward.
- **Site meaning:** The live status line said "No matches — try a shorter word", which offers only one path. The empty list below has links to calculator, converter, timer and the directory.
- **Test:** Type `qzxvbn` at 360 px and read `#heroSearchStatus`.
- **Change:** "No matches — try a shorter word" → "No matches — try a shorter or different word".

### 3. The H1 should say what the site is — DONE (round 2)
- **Source:** NN/g, "Homepage Design: 5 Fundamental Principles" (Huei-Hsin Wang, 15 Mar 2024, read). Principle 2.2: include a tagline that explicitly says what the site does; do not rely on a welcome line.
- **Site meaning:** The H1 said "Find a useful tool, right in your browser." It is an instruction, not a statement of what the site is. The title already says "Free Online Tools".
- **Test:** A five-second check: does the H1 name the service? Read the H1 at 360 and 1440 px.
- **Change:** "Find a useful tool, right in your browser." → "Free online tools, right in your browser." The H1 box is 63 px tall at 360 px and 195 px at 1440 px, both before and after, so there is no layout shift.

### 4. The homepage search should be a visible type-in box — PASS, no change
- **Source:** NN/g, "Search: Visible and Simple" (Jakob Nielsen, 12 May 2001, read; figures from older studies). NN/g, "Top 10 Guidelines for Homepage Usability" (Jakob Nielsen, 11 May 2002, read; the page update recommends 27 characters).
- **Site meaning:** The search is a box on the homepage, not a link. Its width is 293 px at 360 px and 471 px at 1440 px. It has an accessible name ("Search 2726 tools") and a visible placeholder. It does not show a visible text label.
- **Test:** `#tool-search` width and accessible name at both widths. Width is measured in px, not in characters, so the 27-character guidance is inferred, not measured.

### 5. Visible navigation: the header shows five links — OWNER DECISION
- **Source:** NN/g, "Hamburger Menus and Hidden Navigation Hurt UX Metrics" (Kara Pernice and Raluca Budiu, 26 Jun 2016, read). Hidden navigation was less discoverable. The article says: if there are four or fewer top-level links, show them; with more, hide some.
- **Site meaning:** The phone header has five visible links and no hamburger. That is visible, but over the four-link guidance.
- **Test:** Count the visible links in `header.hero-discovery` at 360 px. Owner decision: trim to four, or keep five and accept the guidance. Trimming changes navigation, so it is not made here.

### 6. Starting points for the 1–4 main tasks — OWNER DECISION
- **Source:** NN/g, "Top 10 Guidelines for Homepage Usability" (11 May 2002, read), guideline 4: clear starting points for the main 1–4 tasks.
- **Site meaning:** The homepage has eight sections: answer desk, start here, tool of the day, popular, latest, categories, catalogue, and "for people and AI agents". Round 1 moved search and starting points to the top. Deciding which sections to cut is an owner decision.
- **Test:** Count the top-level sections on the phone page, in order, and the taps needed to reach a tool from the first screen (round 1: 45 tap targets above the first Start-here card at 360 px).

### 7. Link names should start with a distinct keyword — PASS, no change
- **Source:** NN/g, "Top 10 Guidelines for Homepage Usability" (11 May 2002, read), guideline 7.
- **Site meaning:** The homepage has 122 visible links. None has a duplicate accessible name and none is unnamed. The names are the tool names and section names, not "Open" or "More" repeated.
- **Test:** Collect `a[href]` names with `aria-label` or `textContent` at 360 px; count duplicates.

### 8. Interaction responsiveness (INP) — lab only, no field data
- **Source:** web.dev, "Interaction to Next Paint (INP)" (published 6 May 2022, updated 2 Sep 2025, chunk 0 of 3 read). Good is 200 ms or less at the 75th percentile of field page loads.
- **Site meaning:** Lab taps under 4× CPU throttling and a throttled phone profile: 96–168 ms before the change, 104–160 ms after. These are single-device lab runs, not field data. The site has no field measurement, and the no-tracking promise limits what can be collected without an owner decision.
- **Test:** Real taps on a Popular chip and on the search box, under the same throttling. Field data would need an owner decision.

### 9. Largest Contentful Paint (LCP) — lab only, within noise
- **Source:** web.dev, "Largest Contentful Paint (LCP)" (published 8 Aug 2019, updated 4 Sep 2025, chunk 0 of 3 read). Good is 2.5 s or less at the 75th percentile.
- **Site meaning:** Phone lab LCP was 596 ms before and 380 ms after. Desktop was 284 ms before and 240 ms after. Both are single runs; the changes are within run-to-run noise, so no improvement is claimed.
- **Test:** Five or more runs per width under the same throttling, reported as a median.

### 10. Scaled, thin tool pages — OWNER DECISION
- **Source:** Google Search Central, "Spam policies for Google Web Search" (chunks 0 and 3 of 5 read). Chunk 3 covers how content is presented, its quality and its authorship when a section sits on a host site. The scaled-content section is in a chunk NOT read this round, so it is not quoted.
- **Site meaning:** The site's own audit (`scripts/check-thin-content.py`, exit 0, context report with no verdict) reports 2,726 cards with a median of 115 words; 74% are under 150 words; 16 have a deep page. The audit lists YMYL cards that need a note and a review date. Deepening the thinnest tools, or removing them, is an owner decision.
- **Test:** Run `scripts/check-thin-content.py`. Read the scaled-content chunk before quoting Google on this point.

## Done in round 2

| Change | Before | After | Test |
|---|---|---|---|
| Search status, no results (finding 2) | "No matches — try a shorter word" | "No matches — try a shorter or different word" | Type `qzxvbn`, read `#heroSearchStatus` at 360 px |
| H1 (finding 3) | "Find a useful tool, right in your browser." | "Free online tools, right in your browser." | Read H1 at 360 and 1440 px; box height unchanged |
| Cache | `APP_VERSION` 78, `CACHE_VERSION` v78, `?v=78` | 79, v79, `?v=80` | `npm test` (includes the version tests) |

Evidence: `/tmp/r2/before-hero-360.png`, `/tmp/r2/after-hero-360.png`, `/tmp/r2/before-hero-1440.png`, `/tmp/r2/after-hero-1440.png`, `/tmp/r2/before-zero-360.png`, `/tmp/r2/after-zero-360.png` (and 1440). Probe: `/tmp/r2-evidence.js`.

Not done, and why: the third candidate, correcting "Latest" (finding 1), needs the owner to say which date is true. Changing it would change what visitors see, so it is reported rather than guessed.

## Sources not read (do not quote)

- GOV.UK content design and writing guidance (`gov.uk/guidance/content-design`, `writing-to-gov-uk-standards`): both pages returned navigation only. No body text read.
- NN/g "Mobile navigation patterns": linked from the 2025 hamburger article, not fetched.
- Google helpful-content chunks 1–2 and spam-policy chunks 1, 2 and 4: not read.
- Two guessed NN/g URLs (mobile and homepage pages) returned errors; the correct URLs came from search and were fetched.
- Google retired the sitelinks search box from results on 21 Nov 2024 (announced 21 Oct 2024). We keep the WebSite JSON-LD and add no SearchAction.

## Not yet available

- The owner's Search Console and analytics exports. Without them, no finding here is backed by real visitor or query data.
