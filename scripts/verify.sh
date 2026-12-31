#!/usr/bin/env bash
# verify.sh — would this change break the site?
#
#   bash scripts/verify.sh          # the gate: 13 checks, ~8 s
#   bash scripts/verify.sh --deep   # gate + the slow audits, ~75 s with jsdom
#   bash scripts/verify.sh --live   # gate + ask the deployed site what it serves
#
# Local validation is task-based (AGENTS.md §1): batch edits before running
# this, and a docs-only change needs no gate.
#
# The gate: hygiene (secrets, placeholders, rel=noopener), catalogue
# consistency, card JavaScript, internal links, published counts, top-level
# SEO, Lantern contracts, card load. --deep adds egress, accessibility, cross-card
# collisions, CSS leaks, generated-surface drift, the full card-JS sweep, the
# product tests and the measured quality floors. CI runs the gate on PRs, and
# the full gate on main (the deploy) and nightly.
#
# Nothing here writes to the repository except check 5 (counts), which fixes
# drift in place and tells you to commit the result.
set -u
cd "$(dirname "$0")/.." || exit 1

DEEP=0; LIVE=0
for arg in "$@"; do
  case "$arg" in
    --deep) DEEP=1 ;;
    --live) LIVE=1 ;;
    # Print the header comment block (everything between the shebang and the
    # first line of code), without the leading '#'. Length-proof on purpose.
    -h|--help) sed -n '2,/^[^#]/p' "$0" | sed '$d' | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) printf 'verify.sh: unknown option "%s" (use --deep, --live)\n' "$arg" >&2; exit 2 ;;
  esac
done

FAILS=0; NOTES=0
NAMES=(); MS=()

now_ms() {
  # date +%s%N is GNU; fall back to whole seconds where it is not.
  local n
  n=$(date +%s%N 2>/dev/null)
  case "$n" in *N*|"") echo $(( $(date +%s) * 1000 )) ;; *) echo $(( n / 1000000 )) ;; esac
}

section() { printf '\n\033[1m== %s\033[0m\n' "$1"; }
ok()   { printf '  \033[32mOK\033[0m   %s\n' "$1"; }
note() { printf '  \033[33mNOTE\033[0m %s\n' "$1"; NOTES=$(( NOTES + 1 )); }
fail() { printf '  \033[31mFAIL\033[0m %s\n' "$1"; FAILS=$(( FAILS + 1 )); }

# expect "what passing means" "what to do about failing" cmd args…
# The command's own output is not suppressed: these checks print the offending
# file or line, and that detail is the point of running them.
expect() {
  local ok_msg="$1" fail_msg="$2"; shift 2
  if "$@"; then ok "$ok_msg"; else fail "$fail_msg"; fi
}

# Runs a check in this shell (not a subshell) so fail/note count directly, and
# times it: the summary names the slowest checks, so "what is making the gate
# slow" is answered by reading the output rather than by profiling it.
check() {
  local name="$1" fn="$2" t0 t1
  t0=$(now_ms)
  section "$name"
  "$fn"
  t1=$(now_ms)
  NAMES+=("$name"); MS+=( $(( t1 - t0 )) )
}

# ---------------------------------------------------------------------------
# The gate
# ---------------------------------------------------------------------------

sw_discipline() {
  # Nine rules, each one a shape the network layer had to keep after the
  # "stalls after five clicks, then shows the wrong page" report. The script's
  # docstring says what each rule costs when it is dropped; the behavioural half
  # (timing, which no static rule can see) is pinned by the session soak in
  # scripts/tests/, which npm test and this gate's --deep product suite run.
  expect "service worker obeys the nine discipline rules" \
         "sw.js drifted from the rules that stop it stalling a page — each violation names the rule and the user-visible failure it causes" \
         python3 scripts/check-sw-discipline.py
  if ! git diff --quiet HEAD -- sw.js 2>/dev/null; then
    note "sw.js changed — run the behavioural half too: node scripts/tests/service-worker.test.js scripts/tests/service-worker-session.test.js (npm test covers both)"
  fi
}

hygiene() {
  # Patterns are assembled at runtime so this script does not match itself.
  local p1="gh""o_" p2="gh""p_" p3="github""_pat_" p4="gh""s_" hits
  if grep -rnE "$p1|$p2|$p3|$p4" --exclude-dir=.git . 2>/dev/null | grep -v '^Binary' | head -5 | grep -q .; then
    fail "possible token in a tracked file — scrub it and rotate it now"
  else
    ok "no credential-shaped string in the repository"
  fi
  # Hard placeholders anywhere; YOUR_ only inside URLs/attributes (demo text
  # like 'YOUR_SYSTEM_PROMPT' in the prompt-injection lab is legitimate copy).
  local ph="dQw4w9WgXcQ|VIDEO_ID|PLAYLIST_ID|your_video_id|(src|href)=['\"][^'\"]*YOUR_"
  hits=$(grep -rlE "$ph" --include='*.html' --exclude-dir=.git . 2>/dev/null || true)
  if [ -n "$hits" ]; then fail "placeholder IDs shipped: $(echo "$hits" | tr '\n' ' ')"; else ok "no placeholder IDs in any page"; fi
  local bad
  bad=$(grep -rn --include='*.html' --exclude-dir=.git -E '<a [^>]*target="_blank"' . 2>/dev/null | grep -v 'noopener' || true)
  if [ -n "$bad" ]; then fail "target=_blank without rel=noopener: $(echo "$bad" | head -5)"; else ok "every target=_blank carries rel=noopener"; fi
}

catalogue() {
  expect "cards/ is coherent (fragments, prefixes, required fields)" \
         "catalogue incoherent — read the output above" \
         python3 scripts/check-cards.py
  expect "cards.json matches the card files" \
         "catalogue metadata drift — run: node generate-cards-json.js" \
         node generate-cards-json.js --check
}

card_js() {
  if [ "$DEEP" = "1" ]; then
    expect "every card's JavaScript parses (full sweep)" \
           "a card would be dead in production — fix the syntax error above" \
           python3 scripts/check-card-js.py --all
  else
    expect "the changed cards' JavaScript parses (--deep for the full sweep)" \
           "a card would be dead in production — fix the syntax error above" \
           python3 scripts/check-card-js.py
  fi
card_voice() {
  # One voice layer, used by every card. The docstring of the guard says what a
  # second path costs; the short version is that a card which speaks for itself
  # is not covered by the engine's fallback messaging and can read with a voice
  # the visitor never chose.
  expect "no card synthesises speech itself — every card speaks through VoiceSystem" \
         "a card has a second voice path — read scripts/check-card-voice.py" \
         python3 scripts/check-card-voice.py
}

card_id_case() {
  # Ids are case-sensitive, and a card guards its lookups, so asking for
  # #status against id="STATUS" returns null silently. Twenty-four cards did
  # exactly that and dropped every status message they had. The guard's
  # docstring tells the whole story.
  expect "every id a card asks for exists, or differs by more than case" \
         "a card asks for an id by the wrong case — the lookup returns null and the message is dropped" \
         python3 scripts/check-card-id-case.py
}

card_generators() {
  # Generated cards live with their generators in scripts/. This proves the
  # committed cards are exactly what they emit — otherwise a card hand-edited
  # after generation is one regeneration away from being reverted.
  expect "the committed generated cards are what their generators emit" \
         "a generated card drifted from its generator — edit the generator, then regenerate" \
         python3 scripts/check-card-generators.py
}

thin_content() {
  # A card about money, health or law that says nothing about what it is not
  # reads as advice, and 1,750 of them are one paragraph long. The guard walks
  # every card for an honest "not advice" signal or a deep tools/ page, and
  # fails on any card that claims a superlative the site cannot stand behind —
  # "WORLD'S FIRST" and "Used by universities worldwide!" both shipped once.
  # Its own --json report is the backlog of cards worth deepening.
  expect "every YMYL card is honest about what it is, and no card overclaims" \
         "a card reads as advice or as an advertisement it cannot back — see above" \
         python3 scripts/check-thin-content.py --gate
}

  # Parsing is not the same as being reachable. An inline on*="…" handler runs
  # in the window scope, so a card that defines its controls inside an IIFE —
  # or calls a function that was never written — ships a button that throws
  # ReferenceError. Clicking catches the ones the card renders; this reads the
  # source, so a handler in generated markup is covered too. Changed cards only
  # in the gate; `node scripts/handler-check.js --all` before a big push.
  if [ "$DEEP" = "1" ]; then
    expect "every card's inline handler resolves (full sweep)" \
           "an inline handler would throw ReferenceError when pressed — see above" \
           node scripts/handler-check.js --all
  else
    expect "the changed cards' inline handlers resolve" \
           "an inline handler would throw ReferenceError when pressed — see above" \
           node scripts/handler-check.js --changed
  fi
  # Parsing and reachability still do not say the card has the data it indexes.
  # creative-writing.html drew one index from 12 plot titles and used it on 8
  # descriptions and 8 structures: four clicks in ten read undefined and the
  # generator threw. Only a check that compares array LENGTHS sees that, so it
  # runs here on every changed card and over cards/ on --deep.
  if [ "$DEEP" = "1" ]; then
    expect "no card indexes parallel arrays of different lengths (full sweep)" \
           "a card picks one index into arrays that are not the same length — see above" \
           node scripts/check-parallel-arrays.js --all
  else
    expect "the changed cards' parallel arrays agree" \
           "a card picks one index into arrays that are not the same length — see above" \
           node scripts/check-parallel-arrays.js --changed
  fi
  # A <button> with no type inside a <form> is a submit button, and on this site
  # submitting the form reloads the tool: fitnesscore's "Calculate BMI" showed
  # its answer, navigated to its own URL and came back empty. jsdom does not
  # implement form submission, so the harness cannot see this one at all.
  if [ "$DEEP" = "1" ]; then
    expect "no button submits the form it sits in (full sweep)" \
           "a click would run the tool and then reload it — see the button above" \
           node scripts/check-form-buttons.js --all
  else
    expect "the changed cards' buttons do not submit their own forms" \
           "a click would run the tool and then reload it — see the button above" \
           node scripts/check-form-buttons.js --changed
  fi
  # `if (document.readyState === 'loading') { addEventListener(…) }` with no else
  # never runs: tool.html injects the fragment into a document that finished
  # loading long ago and *then* dispatches DOMContentLoaded, so the listener is
  # never registered and the card never starts. Forty-three cards shipped that,
  # left behind by the bulk edit that wrapped their init — tic-tac-toe drew no
  # board at all. A card that starts and does nothing is silent under every
  # runtime check, so the rule lives here.
  if [ "$DEEP" = "1" ]; then
    expect "every card can start in an already-loaded document (full sweep)" \
           "a card never initialises for a visitor — give the guard an else branch" \
           node scripts/check-card-init.js --all
  else
    expect "the changed cards can start in an already-loaded document" \
           "a card never initialises for a visitor — give the guard an else branch" \
           node scripts/check-card-init.js --changed
  fi
  # tool.html clears the card's container on every navigation, never the
  # document. A modal, a share dialog or a toast a card parks in document.body
  # therefore outlives it and sits over the next tool — and a stale
  # mrprophecy-*.html audio wrapper kept its iframe, and its music, playing.
  # The harness sees only the leftovers its own clicks made, so the rule is
  # static: an append documented.body/head with no removal of the same
  # reference. A transient copy helper, a self-removing toast and a third-party
  # <script src> are the three shapes that stay quiet.
  if [ "$DEEP" = "1" ]; then
    expect "nothing a card adds to the document outlives it (full sweep)" \
           "a node parked in document.body stays over the next tool — append it into the card" \
           node scripts/check-card-leftovers.js --all
  else
    expect "nothing the changed cards add to the document outlives them" \
           "a node parked in document.body stays over the next tool — append it into the card" \
           node scripts/check-card-leftovers.js --changed
  fi
}

links() {
  expect "every internal href/src resolves to a shipped file" \
         "broken internal links — visitors would hit 404s" \
         python3 scripts/check-links.py
}

counts() {
  # cards/ is the single source of truth for the tool count; every published
  # number is a derivation from it. Drift is re-derived in place rather than
  # failed: a hand-edited count is never required, ever.
  if python3 scripts/sync-counts.py --check >/dev/null 2>&1; then
    ok "every published count matches the cards/ folder"
  else
    note "count drift — re-deriving from the cards/ folder"
    if python3 scripts/sync-counts.py && python3 scripts/sync-counts.py --check >/dev/null 2>&1; then
      ok "counts re-derived — commit the updated files"
    else
      fail "counts could not be re-derived — inspect the sync-counts.py output"
    fi
  fi
}

seo() {
  expect "no top-level page is missing a <title>" \
         "SEO regressions — see the warnings above" \
         python3 scripts/scan-seo.py
}

lantern() {
  # Runs the shipped engine, not a copy of it: the chunker cannot hang or lose
  # text, safeEval is not a code-execution hole, dates clamp, and every
  # helpline in the duty registry is populated and looks like a real UK number.
  expect "Lantern engine contracts hold (chunker, tools, guard, duty of care)" \
         "Lantern regression — see scripts/tests/lantern-core.test.js" \
         node scripts/tests/lantern-core.test.js
}

# ---------------------------------------------------------------------------
# Speed
# ---------------------------------------------------------------------------

perf() {
  # The site's speed floor, in bytes and in rules: the first paint and the
  # first screen have budgets, the 210 KB search catalogue stays off the
  # critical path, and the scroll path keeps its document-wide writes at zero.
  # Each rule in scripts/perf-budget.js says what it cost when it was broken.
  expect "the first screen stays inside its byte and scroll-path budgets" \
         "performance regression — see scripts/perf-budget.js (run it with --verbose)" \
         node scripts/perf-budget.js
}

card_load() {
  # A card's first job is to appear. Cards are fragments inlined into the
  # generated page, so anything they do at parse time is the page's first
  # impression: a parser-blocking CDN <script src> stops the HTML parser at
  # that line, and a fetch() with no AbortController waits for as long as the
  # browser will — minutes on a stalled socket. Both shipped (evolution-walker
  # and motor-startup rendered nothing without their CDN; the photo and API
  # cards sat on their spinners), so the rule is a gate rather than a note.
  # The script's docstring names the three shapes and the exception list.
  expect "cards always paint: nothing at parse time waits on the network" \
         "a card can hold the page hostage while it loads — see scripts/check-card-load.py" \
         python3 scripts/check-card-load.py
}

# ---------------------------------------------------------------------------
# --deep: shared infrastructure audits and the CI gate
# ---------------------------------------------------------------------------

deep_card_safety() {
  expect "every network-touching card is a classified, reviewed exception" \
         "unclassified card egress — see the check-egress.py header" \
         python3 scripts/check-egress.py
  expect "labels resolve, images have alt text, _blank is safe, every click target is focusable" \
         "accessibility regressions in cards/ — a control a keyboard cannot reach" \
         python3 scripts/check-a11y.py
  expect "no cross-card top-level name can throw in the shared DOM" \
         "name collision — the second-loaded card would die with a SyntaxError" \
         python3 scripts/check-card-collisions.py
  expect "no card CSS leaks onto the host grid" \
         "card CSS restyles the shared page — run: python3 scripts/scope-card-css.py <slug>" \
         python3 scripts/check-card-css-leaks.py
}

deep_generated() {
  # Every derived surface, checked against the catalogue it is generated from.
  # `npm run build` regenerates all of them; these prove none of them drifted.
  expect "sitemap.xml parses and matches the indexable page set" \
         "sitemap stale — run: python3 scripts/build-sitemap.py" \
         python3 scripts/build-sitemap.py --check
  expect "index.html's pre-rendered first screen matches the catalogue" \
         "stale first screen — run: python3 scripts/build-home-prerender.py" \
         python3 scripts/build-home-prerender.py --check
  expect "new.html archive matches the dated catalogue cards" \
         "new-tool archive drift — run: python3 scripts/build-new-page.py" \
         python3 scripts/build-new-page.py --check
  expect "embed.html grid matches the catalogue (every tool, true count)" \
         "embed grid drift — run: python3 scripts/build-embed-catalog.py" \
         python3 scripts/build-embed-catalog.py --check
  expect "embed-finance.html matches the catalogue and the finance checks" \
         "embed-finance.html stale — run: python3 scripts/build-embed-landing.py" \
         python3 scripts/build-embed-landing.py --check
  expect "tools.html links every tool in every category" \
         "tools.html is missing tools — run: python3 scripts/build-tools-page.py" \
         python3 scripts/build-tools-page.py --check
  expect "sitemap.html lists every tool, category and machine-readable file" \
         "sitemap.html drift — run: python3 scripts/build-html-sitemap.py" \
         python3 scripts/build-html-sitemap.py --check
  expect "related.json has one ranked entry per tool" \
         "related.json drift — run: python3 scripts/build-related.py" \
         python3 scripts/build-related.py --check
  expect "tools/ deep pages match scripts/tool-pages.json" \
         "tools/ pages drifted — run: python3 scripts/build-tool-pages.py" \
         python3 scripts/build-tool-pages.py --check
  expect "tool/ full pages match the catalogue (one deterministic page per tool)" \
         "tool/ pages drifted — run: python3 scripts/build-tool-fullpages.py" \
         python3 scripts/build-tool-fullpages.py --check
  expect "data workbench guide lists every tool in the right task stage" \
         "guide directory drift — run: python3 scripts/build-data-workbench-index.py" \
         python3 scripts/build-data-workbench-index.py --check
  expect "machine indexes (tools-index, categories, llms.txt) match the catalogue" \
         "discovery indexes stale — run: npm run build" \
         node scripts/build-tools-index.js --check
  expect "category pages match the catalogue" \
         "category pages stale — run: node scripts/build-category-pages.js" \
         node scripts/build-category-pages.js --check
  expect "llms.txt / llms-full.txt / tools-index.html match the catalogue" \
         "AI indexes stale — run: node scripts/generate-ai-index.js" \
         node scripts/generate-ai-index.js --check
  expect "per-tool machine specs (api/tools*.json) match the catalogue" \
         "per-tool specs stale — run: node scripts/build-tool-specs.js" \
         node scripts/build-tool-specs.js --check
  # A job is a promise about ids: "read the number out of #gma-dep and put it
  # into #mortgage-down". The builder re-reads every card and fails if either
  # end of a carry is gone, so a renamed field can never ship as a link that
  # opens the next tool empty.
  expect "jobs.json / jobs.html match the cards their steps use" \
         "jobs stale or referencing a control no card has — run: node scripts/build-jobs.js" \
         node scripts/build-jobs.js --check
  # The solve box is the same promise as a job, in one step: a pattern that
  # says "fill pct-a and press Calculate". A card that renames the control
  # turns the home page's answer into a link that opens an empty tool.
  expect "intents.json matches the cards it routes to" \
         "solve-box routes stale or referencing a control no card has — run: node scripts/build-intents.js" \
         node scripts/build-intents.js --check
  expect "no dead ends and no orphans: every tool link lands, every tool is linked" \
         "tool graph broken — a click from a static page would land nowhere" \
         python3 scripts/check-tool-graph.py
  # The homepage's CSS is split into a render-blocking half and a deferred half.
  # That is only safe while the deferred half styles nothing the first paint can
  # show; ARCHITECTURE.md has always promised this guard runs, and until now
  # nothing called it.
  expect "the homepage CSS split is still safe (deferred half styles nothing above the fold)" \
         "critical-CSS regression — see scripts/check-critical-css.py" \
         python3 scripts/check-critical-css.py
  # agents.html is the contract an agent writes its parser from, and it is the
  # one surface no generator owns: its JSON samples were showing a count from
  # three catalogue-generations ago, a key name the files do not use, and three
  # slugs that are not tools.
  expect "agents.html's JSON samples match the files they describe" \
         "agents.html documents a shape the files do not have — see scripts/check-agents-docs.py" \
         python3 scripts/check-agents-docs.py
  # sync-counts.py owns every category number; nothing owned a category list.
  expect "index.html and ARCHITECTURE.md enumerate every category in the catalogue" \
         "a category list drifted — run: python3 scripts/build-category-lists.py" \
         python3 scripts/build-category-lists.py --check
  # sync-counts owns every count; nothing owned a size. explore.js was described
  # as 27 KB in the architecture document while being 47.9 KB on disk.
  expect "prose that says how big a file is matches the file" \
         "a size claim drifted — see scripts/check-size-claims.py" \
         python3 scripts/check-size-claims.py
}

deep_tests() {
  # Use the same preflighted entry point as local contributors. The harness
  # dependency stays in /tmp/tenv rather than becoming a repo dependency.
  expect "the product test suite passes (homepage, loader, tool shell, QR, monitor)" \
         "product regression — read the failing test above" \
         npm test
}

deep_floors() {
  expect "Lantern quality: every measured floor met (retrieval, tools, guard, duty)" \
         "Lantern quality floor breached — see scripts/evaluate-lantern.js" \
         node scripts/evaluate-lantern.js
  expect "YMYL checks: BMI WHO bands, deposit cap rule, caveats" \
         "YMYL regression — see scripts/check-ymyl.js" \
         node scripts/check-ymyl.js
  expect "growth surfaces are intact (no fake urgency, no dark patterns)" \
         "growth-surface regression — see scripts/check-growth.py" \
         python3 scripts/check-growth.py
  expect "finance surfaces keep their disclaimers and sources" \
         "finance regression — see scripts/check-finance.js" \
         node scripts/check-finance.js
  # brand/measure.py answers "does the hero fit at 360 px?" without a browser,
  # and it measures strings READ OUT OF index.html. When those were six
  # constants in the tool, two silently went stale and it spent months
  # measuring "Search 1220 tools…" against a page that said 1250. This asserts
  # it can still find the copy, so going stale is a failed check rather than
  # a plausible-looking table of widths.
  expect "brand/measure.py still points at copy index.html carries" \
         "measure.py is measuring copy the site does not have — see brand/measure.py" \
         python3 brand/measure.py --check
  # brand/check-mark.py proves every shipped brand file is still ONE drawing:
  # logo-mark.svg, favicon.svg and the mono SVGs byte-exact to brand/mark.py,
  # both lockups carrying the exact mark with an outlined wordmark, and the
  # PNG icons sampled (zlib, no Pillow) where the star, brackets, tile and
  # corners must be. It is stdlib-only and takes a third of a second, but it
  # only has something to say when somebody touches brand/, so it lives in
  # --deep, which CI runs on every push. Added 2026-09-24 with the redraws.
  expect "the brand assets are all still the same drawing" \
         "brand drift — the SVGs and the rasters disagree; see brand/check-mark.py" \
         python3 brand/check-mark.py
}

live() {
  local n
  n=$(curl -s --max-time 20 https://www.themostusefulsiteintheworld.com/cards/cards.json 2>/dev/null \
      | python3 -c 'import json,sys; d=json.load(sys.stdin); print(len(d if isinstance(d, list) else d.get("cards", [])))' 2>/dev/null || echo ERR)
  if [ "$n" = "ERR" ] || [ -z "$n" ]; then
    note "could not read the live card count (offline, or the site is down)"
  else
    ok "live card count: $n"
  fi
}

# ---------------------------------------------------------------------------

T_START=$(now_ms)
printf '\033[1mverify.sh\033[0m — %s\n' "$([ "$DEEP" = "1" ] && echo "gate + deep audits" || echo "the 10-check gate")"

check "hygiene: secrets, placeholders, rel=noopener" hygiene
check "catalogue consistency"                      catalogue
check "card JavaScript syntax"                     card_js
check "card voice routing"                          card_voice
check "card id case"                              card_id_case
check "card generators"                           card_generators
check "thin content and claims"                   thin_content
check "card load: nothing waits on the network before paint" card_load
check "internal links"                             links
check "published tool counts"                      counts
check "top-level SEO"                              seo
check "Lantern engine contracts"                   lantern
check "service worker discipline"                  sw_discipline
check "speed: first screen + lazy catalogue"       perf

if [ "$DEEP" = "1" ]; then
  check "card safety audits (egress, a11y, collisions, CSS leaks)" deep_card_safety
  check "generated surfaces (drift)"                              deep_generated
  check "product test suite"                                      deep_tests
  check "measured quality floors"                                 deep_floors
fi

[ "$LIVE" = "1" ] && { section "the deployed site"; live; }

T_END=$(now_ms)
WALL=$(( (T_END - T_START) ))

# Slowest three, so the next slowdown is obvious instead of a mystery.
printf '\n== timing — %s.%ss for %d checks ==\n' \
  "$(( WALL / 1000 ))" "$(printf '%03d' $(( WALL % 1000 )) | sed 's/0*$//;s/^$/0/')" "${#NAMES[@]}"
if [ "${#NAMES[@]}" -gt 0 ]; then
  for i in "${!NAMES[@]}"; do printf '%d %s\n' "${MS[$i]}" "${NAMES[$i]}"; done \
    | sort -rn | head -3 | while read -r ms name; do
        printf '   slowest  %s.%ss  %s\n' "$(( ms / 1000 ))" "$(printf '%03d' $(( ms % 1000 )) | cut -c1)" "$name"
      done
fi

printf '\n'
if [ "$FAILS" -gt 0 ]; then
  printf '\033[31mVERIFY FAILED\033[0m — %d check(s) failed, %d note(s). Fix them before pushing.\n' "$FAILS" "$NOTES"
  exit 1
fi
if [ "$DEEP" = "1" ]; then
  printf '\033[32mVERIFY PASSED\033[0m — gate and deep audits, %d note(s). Safe to push.\n' "$NOTES"
else
  printf '\033[32mVERIFY PASSED\033[0m — the gate, %d note(s). Use --deep for shared infrastructure changes (AGENTS.md §1); CI runs it too.\n' "$NOTES"
fi
