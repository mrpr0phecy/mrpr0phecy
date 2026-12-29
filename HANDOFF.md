# Handoff requests

## YMYL source and currency review: QTc and redundancy calculators

**To:** Health / legal-money content specialist

**Why this is being handed off:** The quality-gate review confirmed that two high-consequence tool surfaces do not meet the site's source-and-currency bar. The QTc card and its deep page present Bazett/Fridericia formulas and clinical threshold language but do not cite an external source or show a last-checked date. The redundancy calculator says “Check GOV.UK or ACAS” without identifying a specific publication or date.

**Please review:**

1. `cards/qtc-heart-interval-calculator.html` and `tools/qtc-heart-interval-calculator.html` — verify the formulas, threshold/interpretation statements, and safety language against current primary or authoritative clinical sources; add specific source names/links and a checked date only after content review.
2. `cards/redundancy-notice-calculator.html` — verify statutory age bands, service cap, current weekly pay cap, notice and tax treatment against current GOV.UK / ACAS primary guidance; identify jurisdiction and effective dates; propose specific citations and checked date.
3. `cards/rent.html` — the visible financial disclaimer says “Last reviewed: 2026-12-23”, later than this audit's authoritative date (2026-12-18 UTC). Verify the actual review date and any source/currency basis; correct the date only after an actual review and owner approval for money wording. No content/date claim was changed here.

**Guardrails:** Do not present either calculator as diagnosis or legal/financial advice. The arithmetic regressions are not clinical/legal validation. The quality gatekeeper did not edit substantive source wording. Obtain the owner's approval before changing money/legal wording; keep existing limits clear. Add regression vectors for any corrected boundary or effective-date behavior.

**Evidence already run:** `scripts/tests/accuracy-audit-007.test.js` checks independent arithmetic vectors; `scripts/tests/clinical-tools.test.js` provides related clinical calculations. These validate only the tested arithmetic, not the accuracy or sufficiency of the source wording.

## Indexing quality questions for the Tools Specialist

No URL path was changed in this audit. Please decide the intended search treatment before changing the sitemap, canonicals, robots rules, or published route behavior.

1. Sitemap includes all 2,726 `cards/<slug>.html` source fragments. The documented visitor page is `tool/<slug>.html`, and card fragments have no canonical/metadata. Decide whether fragments are intentional crawl targets or should be excluded/otherwise handled.
2. Static sitemap comparison found six URL/canonical mismatches (`index.html`, `blog/index.html`, `guides.html`, `guides/index.html`, `guides/workspace-utility-guide.html`, `launch/index.html`) and two listed pages with no canonical (`brand/spec.html`, `voice-samples/index.html`). Confirm which routes are canonical and whether duplicates/no-canonical pages are intentional before proposing changes.
3. `voice-samples/index.html` is in the sitemap but the clip/audio list is written into the page by JavaScript; it has no canonical or description. Decide whether this is an intended search landing page (then consider a static text fallback/metadata) or a utility that should not be indexed.
4. A single throttled lab run found heavy full-scroll work in `tools-index.html` (326 KB gzip, 456 long tasks, 8,489 ms blocked scroll) and `tools.html` (306 KB, 112 long tasks, 1,372 ms blocked scroll). These figures are lab data, not field CWV or PSI; their file-size values are `historical-size` from 2026-12-18 before later regeneration. Recommend a content-safe optimization that preserves no-JS discovery and does not alter URLs without approval.

## Owner / security decision: operational materials

`robots.txt` disallows internal markdown/docs paths, but those files remain fetchable because the repository and static hosting are public; robots directives are not access control. `launch/index.html` is explicitly `index, follow`, appears in the sitemap, and describes itself as a collection of launch drafts. I did not assume the content is private or remove/alter it. Owner: confirm which internal documents and launch materials are intentionally public, then approve any move, page removal, noindex, or route change. A move/removal is not a substitute for an owner-approved disclosure decision.

## Sitemap date provenance: partial fix, full-history review remains

The build runner's shell clock reported 2026-12-29 while the authoritative session date is 2026-12-18. To prevent future `lastmod` values, `scripts/build-sitemap.py` now accepts `--as-of` / `MP_SITEMAP_AS_OF`, clamps later Git timestamps, and has a regression test. The working `sitemap.xml` was regenerated with `MP_SITEMAP_AS_OF=2026-12-18`; all 5,616 entries are at or before that date and the URL set is unchanged. The checkout is still shallow, so older missing-history dates use the explicit as-of date rather than verified per-file history. The release operator should regenerate from a full-history checkout with a trustworthy date source; no URL change is involved.

## Owner / content specialist: future review-date claims across YMYL pages

A category-scoped source scan on 2026-12-18 UTC found 85 pages across Finance & Money, Health & Fitness and other safety/legal-sensitive catalogue categories with visible review dates later than the audit date (84 marked 2026-12-23; one marked 2026-12-19). There was no evidence substantiating those future review claims. As a conservative correction, the unsupported date phrases were removed from those 85 card sources and generated tool pages; no substantive formula, health, legal or financial guidance was changed. A regression test now rejects future `Last reviewed` / `Last checked` dates across all card/tool pages. Owners can reinstate a date once they verify the actual review event, evidence and date. Other source completeness and content-accuracy concerns remain open.

## Manual actions / production evidence unavailable

The repository cannot establish Google Search Console manual-action status or live index coverage. No Search Console evidence was available in this run. `scripts/scan-seo.py`, local sitemap checks, and the static link checks are not a Search Console review. A local `npm audit --omit=dev` reported 0 dependency vulnerabilities; this is not a source-code review or a Search Console Security Issues check. Latest focused browser audit passed 21/21 pages, but that also does not establish production security status. Owner/Tools Specialist: verify Search Console → Security & Manual Actions and indexing reports, then record whether any issue is present; do not infer “none” from local tests.
