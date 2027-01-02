# World-history teaching collection: ordered improvement plan

This plan covers the open collection on PR #297. It is a content and pedagogy plan, not a claim that any PR is merged or deployed. Work in order; do not count extra cards as a substitute for deeper history.

## 1. Audit and correct the foundation — complete (2026-12-23)

- The collection has sixteen places, 128 chapters, and eight reciprocal comparisons. The historical narrative in the chapters totals approximately **3,600 words**: most chapter accounts are only 21–40 words. The combination of a short account, evidence and a caution is honest, but is still an outline rather than the substantial teaching material requested.
- All sixteen pages point to a distinct UNESCO property record. These are heritage summaries, not an exhaustive historical bibliography or a substitute for community and specialist scholarship. Pairing two sites is an original teaching interpretation, not a comparison endorsed by UNESCO.
- Most urgent content work: deepen Pacific agricultural and oral histories and living Indigenous stewardship without implying that past communities vanished; deepen West African political/architectural history without treating the royal court as every person's experience. Keep approximate archaeological dates, chronology of restoration, and customary access restrictions explicit.
- Next source review: UNESCO records for Kuk (887), Taos Pueblo (492), Royal Palaces of Abomey (323), Chief Roi Mata’s Domain (1280). These are the source base for the first depth pilot. Do not silently add unverified claims about crops, ceremonies or individuals.

## 2. Depth pilot on four histories — complete (first increment)

Added twelve original, 105+-word readings (three per place) on Kuk, Taos Pueblo, Abomey and Roi Mata. Each connects facts across chapters, cites the relevant section of its UNESCO property record, and explains interpretive limits. Full text and links are in static card HTML. Minimum substance and source links are protected by generator assertions and targeted tests. **This is a pilot for four places, not a claim of equal depth in all sixteen.**

## 3. Learning sequence and comprehension — extended to all sixteen

Each explorer now offers a visible path from eight concise chapters to a comparison; all sixteen explorers now include three long readings in between. Long readings label their source basis and limits. Native HTML disclosures keep complete text and source links usable without JavaScript. Responsive standalone/embed and keyboard checks are part of release validation below.

## 4. Extend source diversity and geographic coverage — under way; broader work remains

Added the Taos Pueblo community’s public account of Blue Lake (https://taospueblo.com/about/) beside UNESCO; this community-authored source records the land’s 1906 taking and 1970 return. The Robben Island Museum’s Mayibuye oral-history archive (https://mayibuye.robben-island.org.za/explore/explore-cat-19) supports a reading on the preservation of former political prisoners’ accounts; Brazil’s heritage agency IPHAN (https://www.gov.br/iphan/pt-br/assuntos/noticias/iphan-reinstitui-comite-gestor-do-sitio-arqueologico-cais-do-valongo) supports a dated 2023 management-development claim for Valongo. An unrelated site purporting to cover Aapravasi Ghat led to hotel advertising and was **not** used; the separate Mauritius government-hosted Trust Fund site has now been checked and cited for its stated remit. Do **not** infer permission to enter restricted lands or repeat private ceremonial detail. Seek other local/community-authored sources and additional institutional scholarship before claiming more complete accounts. Prioritize histories underrepresented in this property-based selection; evaluate sources and access/consent boundaries before writing. UNESCO designation is a selection mechanism, not a world-history curriculum. Add new places only when enough reliable material supports substantive lessons, not a quota of cards.

## 5. Release readiness — complete for the larger round

After expanding the readings, `npm run build` passed, 3032 generated cards matched their generators, all 16 teaching cards passed smoke checks, 33 teaching/companion tests passed, and `npm run verify:deep` passed 18 checks with zero notes. All 16 explorers passed 64 Chromium visits at 360/1440 px in standalone/embed modes, including keyboard-opened long readings and no-JavaScript mobile standalone reading; zero failures or overflow. The throttled homepage performance check passed its budgets (lite catalogue 69,271 B gzip of a 69,632 B ceiling). Do not merge or claim deployment without owner approval and confirmation.

## Next sequential work after the expanded depth round

1. Seek local or specialist review of the complete set, especially living Indigenous and descendant histories; this is **not** completed by reading an institutional record.
2. Continue source diversification for the four histories still relying on the single UNESCO property record (Borobudur, Nalanda, Silk Roads Tian Shan and Gorée). For four more (Kilwa, Nan Madol, Qhapaq Ñan and Samarra), an additional UNESCO update supplies dated context but **not independent source diversity**. Do not insert generic crowdsourced summaries as authority.
3. Then expand into underrepresented regions and periods only when enough reliable material supports similarly substantial lessons. The original 128 chapter accounts remain short: long readings complement them, not rewrite them.
4. Re-run the build, deep verification, browser checks and performance budget for each subsequent source/content increment; keep PR #297 open until owner review.

## Larger depth round — built and validated

The remaining twelve UNESCO records were reviewed. Thirty-six new original readings (three per place) were added in `depth-one.py` and `depth-two.py`. With the previous twelve, all sixteen histories now have **48 readings** with at least 126 words of account each, totalling **6,623 words of long-form account** in addition to about 3,600 words of shorter chapter accounts and the eight comparisons. Each reading names a source basis and an interpretive limit. Specific traps avoided: conflicting component counts across language versions of Qhapaq Ñan, unsupported shipping totals at Gorée, conflating 1834 policy and 1849 depot at Aapravasi, taking Samarra’s conflict-era assessment as a current report, and presenting living custodians as vanished. These remain heritage-based histories requiring independent local and specialist review.

## Source-diversity increment — awaiting local or specialist review

Nine further histories have a cited supplementary reading: ANU Press archaeology on dated Kuk mounds and disputed earlier agriculture; Smith and Turk’s ANU Press account of the Roi Mata management plan (not a claim of present consensus); AFD’s 2024 interview with Benin’s museum director about **planned** Abomey interpretation; the Mauritius government-hosted Aapravasi Ghat Trust Fund’s statutory mission; and Lübeck’s own municipal description of the historic island. UNESCO’s separately dated Kilwa (2014 danger-list removal), Nan Madol (2018 funded studies), Samarra (2015 project agreement) and Qhapaq Ñan (nomination-stage oral-history methodology) updates are useful corrections and context, **not independent histories or proof of completed plans**. Added source URLs to generator allowlist and link assertions. Twelve of sixteen now link at least one supplementary source; only eight have a non-UNESCO supplementary source. The 6,623-word figure and 64-visit browser run above describe the **earlier** increment. For this increment `npm run build`, 19 focused tests, `npm run verify:deep` (18 checks, zero notes) and `node scripts/perf-budget.js` passed; all nine changed explorers passed 18 Chromium standalone visits (360 px without JavaScript and 1440 px with JavaScript), with all readings visible, supplementary links present, zero overflow and zero page errors. Embed-mode browser testing was not repeated for this increment. No living custodian, descendant or specialist has reviewed these new readings for this project.
