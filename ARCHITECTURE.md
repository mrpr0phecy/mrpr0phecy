# ARCHITECTURE.md — how this repository works

Day-to-day rules and validation are in **[AGENTS.md](AGENTS.md)**. This file is
the map you consult for a specific job: layout, the catalogue's architecture,
the verified music data, both design systems, SEO, the traps that have already
cost people time, and the protected list. For GitHub access in a fresh session
run `bash scripts/agent-auth.sh`. Money: `INCOME.md`.

## 1. What this repository actually is

One GitHub Pages site serving **two unrelated products** from one domain:

| | Product | Entry point |
|---|---|---|
| **A** | **The Most Useful Site In The World** — 3032 self-contained browser tools | `index.html` |
| **B** | **MrProphecy** — the owner's music project | `listen.html` |

**They are kept separate deliberately** (owner instruction): no music players,
artist banners or cross-promotional footers on the catalogue or any card; no
tool links on the music pages. If a task says "improve the site", establish
*which* site first.

- **Live:** <https://www.themostusefulsiteintheworld.com> · **Hosting:** GitHub
  Pages from `main` — no build step, no bundler, no framework. `.nojekyll` keeps
  that true: without it Pages runs Jekyll and silently drops every path starting
  with `.` or `_` (which is how `.well-known/ai.txt` once 404'd in production).
  Every tracked file is served at its own path.
- **Custom domain:** the `CNAME` file; deleting it breaks the domain.
- **Deploy:** ~30–60 s after a push. Verify live with `curl`; never assume.

## 2. Repository map

```text
index.html              Product A: tool catalogue (search/filter UI)
home-core.js            Home-page chrome: theme, panels, search bridge, deep links, sw registration
explore.js / explore.css  the list engine + its styles (rows, toolbar, empty state, sponsor slot)
toolbox.js              the visitor's saved list (slugs) and the ＋ buttons
voice-boot.js           ~6 KB always-present shim + floating Listen button; loads
                        voice.js (~70 KB) on demand — the site-wide speech layer
voice-model/            our own TTS artefact: CC0 Piper weights (16.6 MB), phoneme
                        table, CMU dictionary, MIT phonemizer, manifest — the
                        `local` provider speaks with these. See voice-model/README.md
vendor/ort/             onnxruntime-web 1.18.0 (MIT), pinned: the last release with
                        a single-threaded WASM build, which GitHub Pages can run
scripts/train-voice/    the fine-tune/export recipe, the artefact checker, the
                        hash-checked vendor scripts and the consent checklist for
                        making the voice genuinely ours
cards/
  cards-lite.json       generated critical-path tier: [name, title, category]
  cards.json            generated full index of all 3032 tools (descriptions feed search)
  <tool>.html           1312 fragments — NOT full documents
generate-cards-json.js  rebuilds cards.json + cards-lite.json from cards/
ai.html                 Lantern: standalone on-device AI (own name, mark, palette; no
                        catalogue data). Duty of care surfaces verified UK emergency help
                        when the visitor's own words describe danger; /duty off disables.
agents.html             machine-use guide for AI agents (the former /ai.html)

listen.html             Product B: music hub — the main entry point
radio.html              continuous player, all 47 tracks back to back
thisorthat.html         head-to-head voting game (shareable top 5)
youtubepromo{,1,2,3}.html  videos & visuals / stream free / long-form guide / Sons of South
luton.html              local SEO + FAQ schema      music.html   press kit, bio, booking
support.html            direct support (music)       donate.html  Wikipedia-style appeal (tools)
sponsor.html            sponsorship enquiries       mpnews.html  music news
embed.html              embed catalogue + licensing funnel + MUS1 activation (§6b)
embed-finance.html      GENERATED licence landing page — build-embed-landing.py, never hand-edit
licence-admin.html      owner console for signing MUS1 keys; noindex, no analytics
opensourcenews.html     live world-news broadcast from open RSS feeds

<12 language pages>     hindi marathi bengali punjabi chinese dutch french japanese
                        portuguese russian spanish thai — translated music landings
experiments (ask before deleting): sonicfansite, beachsimulator, citysimulator,
  fightsimulator, aiwalker, animation, birdapp, clock, eternalbeffudlementmachine,
  slideshowtest, token, tool, supaviewer, byte-realistic{,-v4}, local-ai
                        local-ai/byte-realistic* are noindex redirect stubs to ai.html;
                        supaviewer.html is a standalone virtual-world viewer (supaviewer/)
manifest.json           PWA manifest            robots.txt  allow all + sitemap
sw.js                   service worker — registered by home-core.js (§7)
sw-check.html           noindex self-check for that layer: a real click-through + mp:stats (§7)
sitemap.xml             generated (§6); noindex redirect stubs excluded
brand/                  mark.py (geometry/palette/SVG), gen_assets.py, check-mark.py,
                        spec.py, measure.py — see brand/README.md
favicon.svg/.ico, icon-192/512, icon-maskable-512, apple-touch-icon.png   the mark
logo-mark.svg (linked everywhere), logo-mark-mono-{dark,light}.svg,
logo-lockup-{dark,light}.svg (wordmark as outlines), logo.png (press only)
mrprophecypic.jpg (+-600), backgroundpic.jpg/.webp, og-brand/tools/ai/mp.png,
  luton-og.png, sonic-og.png                      social + hero images
images/                 ~50 MB of photos — excluded from sparse checkouts
README.md, CV.docx/CV.pdf/cv.pdf/latestcv.docx    public readme; owner's CVs
```

## 3. Product A — the tool catalogue

### How it works

**The home page lists tools; it does not run them. Every tool runs on
`tool.html`, one at a time.** Until 2026-09-21 the home page mounted the
catalogue in place (1,205 fragments injected and executed) and that whole class
of failure was removed: a page running every tool breaks differently for every
tool (half-drawn cards, clicks landing before listeners exist, phones out of
memory), and each way lost a visitor. What is left is a page that links:

- first paint waits for nothing but its own chrome;
- `tool.html` fails the same way for all 3,032 tools, and
  `scripts/check-tool-graph.py` proves every link into it lands on a real tool;
- filtering, sorting, keyboard nav, density and the toolbox are properties of a
  *list*, and were impossible while the catalogue's first job was executing;
- a tool is still reachable from `tools.html`, `tools-index.html`, its category
  page, `sitemap.xml`, `embed.html`, `sitemap.html` and `api/tools.json` — the
  surfaces `check-tool-graph.py` enumerates as `FULL_SURFACES`. The home page
  was never one of them, so dropping its grid orphaned nothing.

The tiers (`cards/cards-lite.json`, `cards/cards.json`) still matter:
`tool.html`'s shell and the toolbox's titles read the lite tier; generators read
the full tier.

### One page per tool — `tool/<slug>.html`

Since 2026-10-05 the **browse URL for every tool is its own full page**,
`tool/<slug>.html` — a real document, one per tool, built by
`scripts/build-tool-fullpages.py` (deterministic, `--check`-ed in
`verify.sh --deep`). Before the split, the only way to run a tool was the
shared shell `tool.html?card=<slug>`: one long-lived document that swaps card
fragments in and out. That had two costs — globals, listeners, timers and
styles surviving one card into the next (the "Card traps" in CONSTRAINTS.md,
which is why the shell carries a whole check fleet), and a query-param URL that
reads as an empty JS shell to every crawler and AI index.

The full page removes the second cost at once and shrinks the first: the card
fragment is the single implementation and is **inlined verbatim** (no fetch, no
iframe, no JavaScript needed for the tool to work), and a document that holds
exactly one card has no "next card" to leak into. Around the card the page adds
first-class navigation — breadcrumbs, previous/next in the category, a ranked
related grid, the category hub — plus the site search (a plain form), the
toolbox (`toolbox.js` + `toolbox.css`) and the YMYL risk notice
(`risk-notices.js`), and a crawlable head (canonical, OG, JSON-LD). The frame
styles live in one versioned `tool-page.css`, not a repeated inline block:
one download is reused across tool visits, and individual cards keep owning
their internal layout and controls.

`tool.html` is **not** deleted: it stays the *stateful* shell. Anything that
carries URL state — filled links (`&<control>=<value>&run=1`), multi-step jobs,
and `&embed=1` (the documented chrome-free embed contract) — must use it,
because a static page cannot answer a query string. Every filled-link surface
(jobs.json, intents.json, the share panel) keeps pointing at the shell; every
browse surface (the home list, `tools.html`, `tools-index.html`, category pages,
`sitemap.xml`, `embed.html`, `api/tools.json`, `llms-full.txt`, popular/new/
use-case) now points at the full page. `check-tool-graph.py` enforces the
bijection — one `tool/<slug>.html` per catalogue slug, nothing else — because
the page is the URL.

### The list layer

| file | job |
|---|---|
| `explore.css` | row, toolbar, empty state, sponsor slot — loaded by `index.html`, `tools.html`, `tools-index.html` and all category pages |
| `toolbox.css` | the toolbox panel, the ＋ buttons and the float toggle — loaded wherever `toolbox.js` runs, including the tool pages |
| `explore.js` | filters, sorts, keyboard, URL state, "show more" (`PAGE_SIZE = 60`) |
| `toolbox.js` | the saved list — add, remove, reorder, share, export/import — and the ＋ buttons |
| `home-core.js` | home-page chrome: theme, panels, the search bridge, deep links, service worker |

Two mount shapes:

- **`data-explore="json"` (home page).** Rows are **built** from
  `tools-index.json` when the visitor reaches the list — nothing fetched at
  parse time, 60 rows in the DOM at a time, "Show 60 more" extends. Three
  measured decisions (2026-09-24 A/B, 1.6 Mbps / 150 ms RTT / 4× CPU):
  - the fetch starts **on idle-with-a-bound, or `load`, whichever is first** —
    but never before first paint (waiting for true idle put the request at
    3.2 s against `load` at 2.1 s; the backstop moved the first row 4.6 s → 3.5 s);
  - rows carry **`content-visibility: auto` with a 96 px placeholder** — the
    measured median row height; laying out all 60 rows was 253 ms of one 920 ms
    frame, and skipping off-screen rows took layout 297 → 65 ms;
  - the **toolbox lite tier is fetched on intent** (pointer/focus/panel open/
    add), not at `DOMContentLoaded` — 123 KB of JSON for a closed panel.
- **`data-explore="static"`** (tools.html, tools-index.html, category pages).
  Rows are already in the served HTML; the engine decorates them in place and
  filters by hiding. The two large directories use a **per-group** progressive
  reveal: each category shows its first 60 and "Show 60 more" extends every one
  (a global "first 60" would empty most of the 46 categories). Category hubs
  set `data-explore-reveal="all"`, so every tool in the focused category remains
  visible after the enhancer runs rather than looking like a truncated page.

Rules that keep it honest, each pinned by a test:

- **A list is a list with JavaScript off.** Rows are real `<a>` elements written
  at build time. `tools-index.html` (the page `llms.txt` links, read by
  crawlers) keeps its zero-JS promise — the layer only *adds* filter, sort and ＋.
- **No dead controls** — every ＋, ▸ and ↗ is added by JS at load, so a
  scripts-off page never shows a button that cannot work.
- **`?card=<slug>` keeps working**: `home-core.js` forwards old home-page card
  links to the tool's own page (`tool/<slug>.html`) with `location.replace`,
  so shared links live on.

### What was removed, and must not come back

Deleted with the grid: `home-app.js` (197 KB), `home-features.js` (43 KB),
`discovery-app.js` (18 KB). `scripts/tests/no-live-tools.test.js` is the
tripwire: it fails if `index.html` fetches the catalogue or a card fragment, if a
mounting surface (`#dashboard`, `#standaloneModal`, `#directoryView`, a card
grid) reappears, or if any of the three files returns.

The park pass, warm-ahead trickle, per-frame load budget and the four density
machines all existed because a *running* tool is expensive. With nothing
running, density is a two-state list choice — **comfortable** (shows the
description) or **compact** (hides it until toggled), remembered in
`localStorage['density']`. If the park, warm-ahead or the trickle name comes
back, so has the architecture this section documents the removal of.

### The toolbox — a saved list

It stores **slugs**, nothing else:

- `localStorage['mp.toolbox.v1']` — an ordered slug array. Not an `__mp_` key;
  those are reserved for instrumentation (`docs/INSTRUMENTATION.md`).
- Works on every list page: `toolbox.js` finds the panel if one is shipped
  (`index.html` popover) and builds a floating one elsewhere.
- **A toolbox is a URL**: `?toolbox=<base64url slugs>`. The receiver is
  *offered* it and nothing is written until they click.
- **Nothing leaves the device** — no account, no sync, no upload. Export exists
  because clearing browser data clears the toolbox; say so rather than syncing it.

### The voice system — one speech layer

Every spoken tool on the site goes through `window.VoiceSystem`, so a visitor
hears the same voices everywhere and a tool never has to pick a voice itself.

- **`voice-boot.js`** (~6 KB, always present, deferred): the shim and the
  floating **Listen** button. The first `speak()`/`open()` loads `voice.js`
  on demand, so the engine is never on the first screen and never downloaded
  by a visit that does not ask for it. If it cannot load, `speak()` falls back
  to raw `speechSynthesis`.
- **`voice.js`** (~70 KB, loaded on demand): four providers behind one API —
  `device` (the browser's own voices, ranked so a neural/enhanced/Siri/Azure
  voice wins over a robotic one), `local` (our own trained voice, see below),
  and `elevenlabs` / `cartesia` (opt-in neural voices; the key lives in
  `localStorage['vs-settings-v1']` and is sent only to the chosen provider).
  Before any voice, `normaliseText` renders currency,
  dates, times, ordinals, units, percentages, phone digits and abbreviations;
  `splitSegments` keeps utterances short; a queue plays them in order and
  emits `boundary`/`segment`/`state`/`end` for follow-along and lip sync.
- **Off by default.** `autoRead` is forced off; nothing speaks until a visitor
  enables the Listen control or a tool is used for its own sake. The panel
  labels the speech as synthesised.
- **Cards call it, they do not ship it.** A card that needs speech calls
  `window.VoiceSystem.speak(text, {lang, rate})` and nothing else. There is no
  per-card `speechSynthesis` path: `voice-boot.js` is on every tool page before
  any card script can run, and its own fallback covers a failed engine load, so
  a second route in a card would be dead code with a second set of
  consequences — a different voice than the one chosen, and a fallback that
  bypasses the panel's "our voice is unavailable" message. Twenty-two cards
  carried one until 2026-12-24; `scripts/check-card-voice.py` (gate check "card
  voice routing") now fails on any card that grows another.
  `cards/text-to-speech.html` (the Voice Studio) is the one exempt card and the
  one card that exposes the whole engine: engine, voice, persona, speed, pitch,
  volume, follow-along. It has to enumerate and drive the platform's own voices
  to compare them against ours; its references are capped in the guard.
- `mpnews.html` and `opensourcenews.html` route their narration queues through
  the same system, keeping their own per-anchor rate/pitch/volume.

#### Our own voice (`local`)

The one provider that is not someone else's: a neural model served from this
origin and run on the device. It ships for real — `voice-model/` holds the
public-domain Piper voice `en_US-joe-medium` (16.6 MB int8, CC0), the MIT
`@piper-plus/g2p` phonemizer and a 3.7 MB CMU pronunciation dictionary, with
`vendor/ort/` holding onnxruntime-web 1.18.0. No key, no per-request fee, no
request leaves the device, and it works offline once cached.

`manifest.json` is the contract: `engine` selects the graph adapter (`piper` or
`kokoro`), and an unknown value is refused by name rather than discovered as a
runtime `TypeError`. Text becomes phoneme ids on the main thread (dictionary +
rules, then BOS/PAD/EOS encoding); a long-lived `Blob` worker owns the one ONNX
session and returns raw PCM, which the engine wraps as a WAV. The runtime is
loaded with `importScripts`, not `eval` — a classic script's top-level `var ort`
only becomes a global when it runs *as* a script.

Nothing is downloaded unless a visitor picks **Ours**; the whole stack is about
31 MB, warmed into Cache Storage (`mp-voice-model-v1`) at the moment they choose
it. A missing or broken artefact rejects loudly and leaves nothing "playing".
Because that is a real download, the provider note links to
`voice-samples/index.html` — six short clips rendered by the shipped model, so
the choice can be made on sound rather than on a description. The link is
shown only while **Ours** is selected.

**The timbre is not exclusive** — CC0 is public domain, so anyone may use it.
That is the trade for a voice with no licence review, no attribution obligation
and no vendor able to change the terms or switch it off. Replacing it with a
voice that is genuinely ours is `scripts/train-voice/`; the consent rules are in
`scripts/train-voice/consent-and-licence.md` — a synthesised voice is the
speaker's, and the grant must be written before any recording. Every licence and
hash is in `voice-model/NOTICES.md`.

### Generated first screen — do not hand-edit

`HOME-FEATURED` (12 rows), `HOME-TRENDING` (8) and `HOME-CATEGORIES` (29 links)
are written by `scripts/build-home-prerender.py`: plain links in the served
HTML, so they paint with the page and work without scripts. The generator
refuses to write from a `tools-index.json` that disagrees with
`cards/cards.json`. `python3 scripts/build-home-prerender.py --check` shows
drift. Everything below the fold is `[data-explore="json"]`, an empty container.

### The home page's four files and its head

| file | size | when |
|---|---|---|
| `home.css` | about 75 KB (18,121 B gzip) | first paint — render-blocking on purpose |
| `home-deferred.css` | about 7.5 KB | containers hidden at first paint; applied after it (13 KB gzip for the pair) |
| `explore.css` | about 23.5 KB | the list layer, shared with four other page types, plus the home shelves' arrow buttons |
| `toolbox.css` | about 14 KB | the toolbox panel, its ＋ buttons and optional accessibility presentation aids — split out of explore.css so the tool pages can load the panel without the list layer |
| `explore.js` | about 76 KB | list engine: fetch, filter, sort, reveal, keyboard, URL state; the shelves' wheel/drag/arrow controller |
| `toolbox.js` | about 46 KB | saved list, ＋ buttons, panel, lite-tier fetch on intent and the local accessibility profile |
| `home-core.js` | about 44 KB | theme, panels, search bridge, deep links, service worker |
| `voice-boot.js` | about 6 KB (2.4 KB gzip) | deferred on every page; the Listen button and the shim that loads the engine on first use — never on the first-paint budget |

`window.mpExplore` / `window.mpToolbox` are the public seams: `home-core.js`
calls `mpExplore.filter()` for the hero search; `mpExplore` calls
`mpToolbox.toggle()` on ＋. Neither reaches into the other's DOM.

`index.html`'s head is a budget (once 132,210 bytes, 71% of the document; now
~13 KB). **Bytes in the document cost every visitor on every navigation, so
rationale lives in this file, not in HTML comments** (comments alone once cost
2,664 bytes gzip, 19% of what the page sent). Hence: the list fetches
`tools-index.json` (one format, one source — titles, descriptions, categories,
tags, popularity); `home-core.js` is external and deferred (parses in parallel,
caches separately); gtag loads at idle with a `dataLayer` shim so nothing queues
in the wrong order and no event is lost; Inter is self-hosted and preloaded with
`unicode-range` and `font-display: swap` (the old head → Google CSS → woff2
chain cost ~700 ms of font swap on slow 4G); and the speculation rules
**prefetch but never prerender** (a prerender wedged behind the service worker
once hung the tab instead of opening the tool).

CSS split, enforced by `scripts/check-critical-css.py`:

1. rules that **hide** containers (`.panel`, `.toolbox`, `#directoryView`,
   modal `pointer-events`) stay in `home.css` — a late stylesheet must never
   decide visibility;
2. every selector in the deferred file must target a container hidden at first
   paint;
3. `home.css` carries the tokens the deferred file uses.

Every asset loads with `?v=N` where `N` = `CACHE_VERSION` in `sw.js` — a page
from one deploy must never run another deploy's CSS/JS. The number is read out
of `sw.js` by the generators; hard-coding it is how `tools.html` once shipped
`explore.css?v=1` against a `?v=16` homepage.

### Anatomy of a card

A card is an **HTML fragment** — no `<!doctype>`, `<html>`, `<head>` or `<body>`:

```html
<!-- cards/my-tool.html -->
<h2 id="mytl-title" style="margin-top:0;color:var(--accent);">🔧 My Tool</h2>
<p id="mytl-desc" class="small" style="color:var(--text-secondary);font-size:0.85rem;">
  One or two sentences on what the tool does.</p>
<form aria-describedby="mytl-desc" onsubmit="event.preventDefault();">
  <!-- controls -->
</form>
<script>(function(){ /* all logic here */ })();</script>
```

1. **Fragment only.** A nested full document breaks the shell's layout.
2. **IDs must be globally unique across all 3032 cards** (one shared DOM). Use a
   short per-tool prefix (`b3js-`, `cwf-`, `mytl-`) on every element — a
   collision silently makes another tool misbehave.
3. **Inline styles** plus the CSS variables in §5; there is no per-card stylesheet.
4. **Wrap all JS in an IIFE** — no global `let`/`const`/`function`.
5. **Self-contained**: no external JS/CSS, no network calls.
6. `onsubmit="event.preventDefault();"` on any form, or the page reloads.

### Adding a tool — the sequence

```bash
vim cards/my-tool.html                     # 1. the fragment
# 2. Add the slug to the right list in generate-cards-json.js FIRST, then:
node generate-cards-json.js
npm run build                              # 3. every generator, in dependency order
bash scripts/verify.sh                     # 4. gate (add --deep for shared changes)
```

The count is the number of `.html` files in `cards/`
(`python3 scripts/sync-counts.py count`); never hand-edit a published number —
`verify.sh` re-derives drift in place. Order matters: `build-home-prerender.py`
reads `tools-index.json` for the category hub links it writes into `index.html`.

> **Warning — `generate-cards-json.js` overwrites categories.** It assigns
> `category` from hardcoded filename lists near the top of the file; anything
> not in a list gets a default, so a hand-set category is silently lost on the
> next run. Add the filename to the right list.

### Card JSON shape

```json
{
  "id":          "acoustic-levitation-standing-wave-title",
  "name":        "acoustic-levitation-standing-wave",
  "title":       "🔊 Ultrasonic Acoustic Levitation",
  "description": "40 kHz ultrasonic standing wave acoustic trap...",
  "category":    "Science & Engineering",
  "file":        "acoustic-levitation-standing-wave.html",
  "path":        "cards/acoustic-levitation-standing-wave.html"
}
```

`title` and `description` are scraped from `#<prefix>-title` and
`#<prefix>-desc`; a card missing them shows up blank in the catalogue.

### Categories (3032 tools)

Derived from `cards/cards.json` — regenerate rather than hand-edit.

| Count | Category | | Count | Category |
|---|---|---|---|---|
| 345 | Algorithms & Computer Science | | 32 | Intelligence & Security |
| 301 | Productivity & Lifestyle | | 25 | Field Investigation & Evidence |
| 225 | Science & Engineering | | 23 | Reading & Learning |
| 186 | Wellbeing & Community | | 22 | Halloween |
| 140 | Finance & Money | | 22 | Trucking & Freight |
| 135 | Writing & Language | | 21 | Aquatics & Fishkeeping |
| 131 | Museum & Collection | | 20 | Birdwatching & Ornithology |
| 130 | Interactive Art & Living Worlds | | 17 | Mind-Blowing Demos |
| 127 | Mathematics | | 15 | Anime & Otaku Culture |
| 103 | SaaS & Business Killers | | 15 | Cats & Feline Care |
| 99 | Home & DIY | | 15 | Natural Remedies & Herbs |
| 95 | AI & Autonomous Agents | | 13 | Lucid Dreaming & Sleep |
| 86 | Health & Fitness | | 12 | Veterinary Practice |
| 85 | Survival & Emergency Readiness | | 11 | Dogs & Canine Care |
| 72 | Music & Audio | | 11 | RF Evidence Lab |
| 70 | Virtual Worlds & Gaming | | 10 | 5D Futures Lab |
| 68 | Sports | | 10 | Christmas Kitchen |
| 62 | Legal & Professional | | 10 | Fire & Rescue Service |
| 53 | Culinary & Food Science | | 10 | Hairdressing & Barbering |
| 50 | Astronomy & Space | | 10 | Horror & Paranormal |
| 44 | Accessibility & Assistive Tools | | 10 | Mobile Wireless Lab |
| 37 | Arcade | | 10 | Plumbing & Drainage |
| 34 | Education & Teaching | | 10 | Rocketry & Propulsion |

Total: 3032 tools in 46 categories.

## 4. Product B — MrProphecy music

### Verified facts

Confirmed against YouTube's oEmbed API. **Use these; never invent IDs.**

| Item | Value |
|---|---|
| YouTube channel | `@MrProphecy` (capitals are canonical) |
| Flagship video | `qL6X6n6FLuo` — "MrProphecy – Injection" |
| Animated Soundscapes | `PLasqsDl8vf8dX09ZHd9G33ihpdUV2h2G8` — 47 videos |
| In 2025: The Movie | `PLasqsDl8vf8eEUJVB923RSbXDJHazWLoZ` — 26 videos |
| Sons of South | `PLB68AB9B6E57C3FC1` — 100 videos |
| SoundCloud | `soundcloud.com/mrpr0phecy` (zero) |
| Instagram | `@mrpr0phecy` (zero) |
| TikTok | `@mrprophecy1212` |
| Base | Luton, England |

YouTube uses an `o`, SoundCloud and Instagram a `0`. **Not a typo — do not
"fix" it.** 26 of the 47 animated tracks start with "In" (Injection, Invincible,
Infighting, Incarnation, Inside, Inrush, Innersoul, Invested, Innovate,
Incursion, Infiltrate, Incompetence, Inherent, Introvert, Instinct, Indigo,
Init, Inhabited, Internal, Integrate, Incandescent, Inbound, Inhale,
Inauguration, Inferno, Invasion) — a deliberate signature `listen.html` is built
around.

### Video metadata without an API key

```bash
curl -s "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=VIDEO_ID&format=json"
# enumerate a playlist:
curl -s "https://www.youtube.com/playlist?list=PLAYLIST_ID" \
  | grep -oE '"videoId":"[A-Za-z0-9_-]{11}"' | grep -oE '[A-Za-z0-9_-]{11}' | awk '!seen[$0]++'
```

Thumbnails need no API: `https://i.ytimg.com/vi/<ID>/maxresdefault.jpg`
(also `hqdefault`, `mqdefault`).

### `listen.html` — the music hub

Hero built on the flagship's artwork; a video wall of all 47 videos (In- series
vs 21 collabs/remixes); **click-to-load players — no `<iframe>` exists on load,
nothing is requested from YouTube until the visitor clicks** (fast, and no
third-party cookies for people who never press play — *preserve this*); modal
player with Escape, focus restore, and the iframe destroyed on close so audio
stops; `MusicGroup` JSON-LD, canonical, OG and Twitter cards.

### The music page cluster — one net, seven angles

The pages are deliberately separate: each targets a different intent, and no two
may compete for the same query.

| Page | Angle | Targets |
|---|---|---|
| `listen.html` | hub | brand searches |
| `radio.html` | continuous play | "listen continuously", background |
| `thisorthat.html` | interactive game | shares, repeat visits, "rank tracks" |
| `youtubepromo.html` | videos & visuals | "animated music video", "In- series" |
| `youtubepromo1.html` | free streaming | "stream free", SoundCloud, "no signup" |
| `youtubepromo2.html` | long-form guide | "who is MrProphecy" |
| `youtubepromo3.html` | Sons of South | crew names, "All Eyes On The South" |
| `luton.html` | local | "Luton rapper", "Bedfordshire hip hop" |
| `music.html` | press kit | bio, booking, curators |
| `support.html` | direct support | tipping, "support independent artist" |

All share a sticky nav (`.mp-nav`, generated by `nav()` in the build script) so
the cluster interlinks and ranking signal flows. **Adding a music page:**
distinct angle, add it to `NAV_PAGES`, regenerate the nav everywhere, add it to
the sitemap. If you cannot state its unique intent in one line, it is not a page.

### Conventions, analytics, money

- Always embed via `https://www.youtube-nocookie.com/embed/<ID>`.
- Every bare channel link gets `?sub_confirmation=1`.
- Never commit a placeholder video ID — link the channel or a playlist instead.
- GA `G-G058FVW6Z2` is on the 12 public pages that matter (home, all music
  pages, both money pages, news). Add it to any new public page — without it
  there is no way to price sponsorship.
- Payments go to **`paypal.me/russellhead`** (Russell Head). Amounts are
  **GBP** (`…/10GBP`) — without the suffix PayPal shows the viewer's currency.
- **Never gate the music**; everything stays free, no exclusive tracks for
  supporters. Lead with the free actions (subscribe, finish a video, share) —
  worth more than a tip to an unsigned artist. **No fake urgency**, no invented
  goals or supporter counts, and do not claim donations pay for hosting (GitHub
  Pages is free). Keep the ask on `support.html` and in the nav.

### `radio.html`, `thisorthat.html`, and growth

Watch time in embedded YouTube players counts toward YPP eligibility (public
videos), so the site is a watch-time surface: `radio.html` plays all 47 tracks
back to back via the IFrame API using `loadVideoById()` on one player (no iframe
swapping; `onError` skips unplayable videos), and `thisorthat.html` makes
watching a game (two tracks, play both, vote ×12, shareable top 5).

- Keep the **facade pattern** — no iframe until a click.
- On `thisorthat.html` the vote button and the video are **separate elements**
  (merged, the overlay swallowed the click and the card centre did nothing).
- **Never autoplay muted in a hidden element to farm watch time** — invalid
  traffic, filtered, risks the channel.

Growth is **legitimate only**: metadata, speed, structured data, honest CTAs,
internal links, translated pages. Out of bounds: view-bots, background-autoplay
tricks, hidden or 1×1 players, misleading thumbnails, engagement pods. They
break YouTube's ToS and risk the channel — do not implement them even if asked
indirectly.

### opensourcenews.html

A self-contained live news broadcast (3D globe, TTS anchors, tickers, no
backend) built from **80 open RSS feeds**, each `{ url, src, cat, weight,
region, direct? }` with `cat` ∈ world|science|tech|finance|weather|sport.

- **`direct: 1`** (43 feeds) means the feed serves `Access-Control-Allow-Origin:
  *` *and was confirmed fetchable from a real browser page*, so it bypasses the
  CORS proxy: no shared quota, works when every proxy is down. **Never mark a
  feed `direct` from a server-side check alone** — about a third that pass curl
  are still blocked in a browser; test with `fetch()` from a page.
- **Scheduling** is two-phase: direct feeds 12-wide, proxied feeds 8 per cycle
  through a paced queue; per-feed health backs a failing feed off 1/4/9…30 min.
- **Corroboration** by Jaccard similarity (0.22) over significant terms;
  machine-templated feeds (USGS/NWS/NOAA/GDACS) are excluded, or every
  earthquake "corroborates" every other.
- **Rendering happens on the progressive path**; end-of-cycle fires only after
  all batches finish.

## 5. Design language

Two aesthetics — match the page you are editing. **These rules are the design
contract**: read this section before changing anything visual, and look at the
hub pages at 360 px and 1440 px (no static check substitutes for that).

### Product A — "cyan terminal"

Defined as CSS custom properties in `index.html`:

```css
--accent: #2dd4ff; --accent-dark: #1aa3cc; --text: #e6faff;
--text-secondary: rgba(230,250,255,.7); --bg-primary: #0a0f14; --bg-secondary: #141e28;
--bg-card: linear-gradient(145deg, rgba(255,255,255,.03), rgba(255,255,255,.05));
--border-light: rgba(255,255,255,.08); --success: #39ff14; --error: #ff4d4d;
--premium: #ffd700; --love: #9d4edd; --space-xs/sm/md/lg: 4/8/12/16px;
```

Dark, technical, high-contrast, dense. Inputs use `#070f18` with thin
translucent borders. A card title carries one leading emoji — the only ornament,
and a visual key in the list.

### Product B — "neon night"

Defined per page; `listen.html` is the reference:

```css
--bg: #08080c; --panel: #101018; --line: rgba(255,255,255,.10);
--txt: #f2f2f7; --dim: #9a9aad; --hot: #ff2e63; --gold: #ffc93c; --cyan: #25d8f0;
```

Cinematic and editorial: `font-weight:900` display type with tight negative
tracking, gradient text on the artist name, ~74px section padding, blurred
artwork behind a dark scrim, pill buttons that lift 2px on hover. YouTube red
`#ff0033` is reserved for subscribe actions.

### Shared rules

- **Mobile first** — everything survives a 360 px viewport.
- **Respect `prefers-reduced-motion`** (kill animations and smooth scrolling).
- **Keyboard reachable**, visible focus, real `aria-label`s on icon-only
  controls, one `<h1>` per page and a sensible heading order.
- **System font stack** (`Inter`, `system-ui`, `-apple-system`, `Segoe UI`).
  Webfonts must be self-hosted (the home page ships Inter in `fonts/`,
  preloaded, `unicode-range` subsets, SIL OFL — `fonts/OFL.txt`); no font CDNs.
- `loading="lazy"` below the fold; every `target="_blank"` needs
  `rel="noopener noreferrer"`.

Kept when editing the hub pages and `cards/card.css`:

- **`cards/card.css`** carries the responsive hardening: `.field` and every
  direct child of an inline `grid-template-columns` container gets
  `min-width:0; max-width:100%`, and form controls `min-width:0` — this stops
  fragment layouts (e.g. BMI's two-column fields) blowing past a 390 px
  viewport. Do not remove it while restyling.
- **`:focus-visible`** outline (2 px accent, 2–3 px offset) on the hubs —
  additive, never remove a custom focus treatment or the outline.
- **`scroll-margin-top` ≈72 px** on anchored `section`/`main` targets so sticky
  navs never cover them.
- **`color-scheme: dark`**, accent `::selection` and a thin accent scrollbar are
  part of the system on the four hubs, `tool.html` and `404.html`.
- **Tap targets ≥40 px** (sticky-bar actions, pills, `listen.html` nav,
  `tool.html` `.nav-brand`, `donate.html` topbar); card widgets get a 44 px
  touch boost via `setupMobileOptimizations`.
- **`tool.html`**: `.tool-card-box` and its injected container are
  `min-width:0; max-width:100%` (the card-overflow fix's second half).
- **Hero order** (`index.html`): `.hero-brand` → `h1.futuristic-title` (the
  promise, not the site name; `clamp(1.6rem,6.4vw,3.35rem)`, 26ch) →
  `.hero-subtitle` → search → popular chips → `.hero-facts` → `.hero-keys`.
  The badge, its sheen and the 🔍 glyph are gone; the search icon is inline SVG
  taking the accent colour. A tool's own emoji belongs to the tool.
- **One chip per emoji on headings and tiles** (`.section-emoji`, `.cat-icon`);
  sticky-bar buttons, panels and rows keep their own emoji deliberately.
- **The mark** is one geometry in `brand/mark.py`, rendered by
  `brand/gen_assets.py` — the finder: two corner brackets holding a white
  four-point star on a dark tile. `logo-mark.svg` and `favicon.svg` are
  byte-identical to mark.py's drawing; `python3 brand/check-mark.py` (in
  `verify.sh --deep`) fails otherwise. **Edit the mark in `brand/`, never in
  the SVG.**
- Decorative extras live in classes, not inline styles (`.no-results`,
  `.music-spotlight`).

## 6. SEO and metadata

Every public page: unique `<title>` and meta description, `rel="canonical"`,
Open Graph (`og:title/description/image/url/type`), `twitter:card =
summary_large_image` and `theme-color`. Music pages additionally carry
`MusicGroup` JSON-LD. **Always `https://` and the `www.` host** — mixed
`http://` references have broken share previews here.

The 12 language pages are an **hreflang cluster**: each lists all twelve
siblings plus `en` and `x-default` → `listen.html`. Add a language in all
thirteen pages or Google treats them as duplicates competing with each other.

`sitemap.xml` lists each indexable page under the canonical URL it declares; each card's full page `tool/<slug>.html` is listed, and the `cards/` fragments are not (they have no head). It is built by
`python3 scripts/build-sitemap.py` **from git, not the working tree**, so a
sparse checkout cannot silently drop the card pages. URLs are percent-encoded —
some `images/` filenames contain spaces. `scan-seo.py` scans every root `*.html`;
`cards/` are fragments and are skipped; `404.html`'s missing OG tags are a
warning, not a failure.

### §6b Embed licensing

Static, with these parts:

- **`embed.html#pricing`** — free-forever (credit line stays), £99/yr single
  tool, £299/yr category, £899/yr white-label. Tier CTAs are pre-filled
  `mailto:` enquiries; GA records `embed_copy`, `pricing_view`,
  `licence_enquiry`, `licence_key_valid/invalid`. `embed.html?cat=<cat>&tool=<slug>`
  deep-links into the catalogue filter, which is what the landing page links to.
- **The credit line is the price of the free tier** — every snippet from
  `embed.html` or `tool.html` carries a `[data-mus-credit]` element linking back
  to the tool, and `scripts/check-finance.js` FAILS if either stops emitting it.
  Do not weaken that check.
- **MUS1 keys**: `MUS1.<payload>.<signature>`, ECDSA P-256/SHA-256 over
  `{v,d,t,e}` (domain, tier, expiry). CLI: `scripts/licence-keys.mjs`
  (`keygen|pubkey|sign|verify`); browser issuer `licence-admin.html` (owner-only,
  noindex, no analytics, private key in localStorage). A buyer pastes their key
  at `embed.html#activate`; snippets then drop the credit line only on the
  licensed domain before expiry. Tamper-evident, not DRM. Until the owner pastes
  their **public** JWK into `embed.html`'s `mus-licence-pubkey` meta, activation
  is off and everything is the free credited tier.
- **`embed-finance.html`** is generated (`scripts/build-embed-landing.py`,
  `--check` in verify.sh); counts and the statutory-check figure derive from
  `cards/cards.json` and `check-finance.js` at build time. Never hand-edit.

## 7. Traps and gotchas

Each has already cost someone real time.

**`sw.js` caching contracts.** It is registered by `home-core.js` at idle on
every list page (§2). Its rules:

- **Network-first for HTML** — cache-first serves stale pages for days after a
  deploy. Precache entries are added **individually**, never `cache.addAll()`,
  which is atomic: one 404 aborts the install and the worker never activates.
- **The catalogue may never come from a stale cache.** The tiers, card
  fragments and first-party code go through `freshFast()`: the cached copy
  answers only inside GitHub Pages' 10-minute freshness window, then the network
  decides, with the cache as fallback past `NETWORK_PATIENCE_MS` (2.5 s) or
  offline. This replaced stale-while-revalidate, which always served the
  previous deploy and made every new tool invisible until a second visit.
- **Nothing waits on the network forever, and nothing keeps a connection after
  the wait is over.** Past `UNCACHED_PATIENCE_MS` (8 s) a stalled navigation
  request is aborted and tried once more on a fresh connection — a stall is
  normally the queued traffic of the *previous* clicks, not a dead origin — and
  only a network that failed twice (or rejected outright, i.e. offline) falls
  back to the cached index. An uncached catalogue, fragment, script, font or
  fallback fetch fails fast (503) so the page renders its error UI. The list's
  own catalogue fetch has a 12 s abort over headers *and* body, re-arms on
  failure, and offers a retry in the empty state; the toolbox lookup does the
  same. Pinned by `service-worker.test.js` and `explore-list.test.js`.
- **A cache hit must cost nothing, and background work must be bounded.** A
  cached copy inside the freshness window is served with no request at all, a
  revalidation nobody awaits goes through one queue (two at a time, one per URL,
  dropped when a navigation arrives), every store is capped at `MAX_ENTRIES`
  entries, and no cache call may reject a `respondWith()` — a quota error that
  throws out of the handler is an error page for the URL the visitor clicked.
  This is what the "stalls after five or six clicks, then shows me a different
  page" report came from: the worker queued a revalidation per intercepted
  request and abandoned every one it timed out on, so each click left more
  traffic in front of the next.
- **The worker may stall a page, never cause it** — enforced in three places, so
  a regression has to fail on purpose rather than by accident:
  `scripts/check-sw-discipline.py` (in the fast gate; nine textual rules — every
  `fetch()` carries a signal, no cache call may reject `respondWith()`, no wait
  bound is infinite, the cached index is an *offline* fallback only, all
  `respondWith()` calls sit inside the guarded `route()`) — the deployed worker
  violated 31 of them; `scripts/tests/sw-discipline.test.js` keeps the guard
  honest by breaking one rule at a time; and
  `scripts/tests/service-worker-session.test.js`, which drives a 12-click
  session against a congested origin and asserts the two things a visitor
  notices — the right page, and nothing left running behind it.
  `sw.js` also bows out: after `STUCK_LIMIT` fallbacks it cool-offs for ten
  minutes and unregisters itself, and any exception while routing hands the
  request back to the browser. `sw-check.html` is the same check from the
  visitor's side — its one meaningful number is `fallbacks`, which must be 0.
- **Precache only what the fetch handler reads from that cache** — entries are
  fetched with `cache: 'reload'`, so a URL served from another cache is
  downloaded twice per install.
- **`PAGE_ASSET_PATHS`**: `home.css`, `home-deferred.css`, `risk-notices.js`,
  `explore.css`, `toolbox.css`, `explore.js`, `toolbox.js`, `home-core.js` and
  the shared `tool-page.css` frame are fetched
  before the worker controls anything (the tool frame is warmed at install),
  so they are precached into `STATIC_CACHE`
  and served from there — **without** `cache: 'reload'`, because their `?v=` URL
  makes a stale entry impossible and lets the precache reuse the response the
  page just downloaded. **Bump `CACHE_VERSION` (and the matching `?v=`) or a
  deploy quietly precaches the previous version.**

**`index.html`'s link blocks are generated** — never hand-edit inside
`HOME-FEATURED` / `HOME-TRENDING` / `HOME-CATEGORIES`; `verify.sh` fails until
they match the catalogue. The list itself is built at runtime and is not in the
document at all.

**One search box per page, one place it goes.** Every search input is a view
onto `mpExplore.filter()`, bridged by `home-core.js` (boxes resolved by id:
`#tool-search`, `#stickySearchInput`). **A new search box is an entry in the
bridge, never a fresh `getElementById`** (the old page looked for
`#mainSearchInput` on a page shipping `#tool-search`, so the hero box filtered
nothing and `/` threw). The list is the only result surface; a query also steps
the browse sections aside.

**`tools-index.json` is about 1.2 MB and every list's data.** It is compact
JSON, with the full public schema preserved; indentation belongs in source,
not in a downloaded browser payload. The home page fetches it when the visitor
reaches the list; the static pages already contain its output and never fetch
it. It duplicates the full catalogue tier's title/description/category (about
205 KB gzip vs 168 KB) — de-duplicating needs a new signals file plus a drift
gate: deliberate or not at all, never half-way.

**The only size the list engine assumes is `PAGE_SIZE = 60`.** Row height comes
from the row's own content. The park, warm-ahead and the per-frame budget are
gone; a container a *running tool* measures from must never be hidden with
`display: none` (a canvas sizes itself from `clientWidth` and reads zero).

**Top-level name collisions across cards.** `tool.html` injects one card at a
time into a shared document, and a global `let`/`const`/`class` cannot be
undeclared — a name two cards share kills whichever loads second with
`SyntaxError: Identifier 'X' has already been declared` (it renders and does
nothing). `scripts/check-card-collisions.py` is the guard. Ids are no longer a
live hazard (one card at a time) but prefix them anyway — `check-cards.py`
enforces it and it costs nothing.

**Sparse checkout gives false "broken image" results.** `images/` is ~50 MB and
usually excluded, so local tooling reports 404s. Confirm with `curl` against the
live site before "fixing" anything.

**Filenames contain spaces and en-dashes** (`images/SOSMrWolfs 21.jpg`). Quote
paths; URL-encode in HTML and XML. **A literal `%` in a filename is
double-encoded when served** — a name storing `%2F` publishes as `…%252F…`, and
requesting the single-encoded form 404s on a file that exists (issue #91). Any
tooling turning repo paths into URLs must encode each segment; see
`encodeRelUrl()` in `scripts/check-production.js`.

## 8. Working on this repo

### Clone — always sparse (a full clone is ~125 MB, mostly `images/`)

```bash
git clone --depth 1 --filter=blob:none --sparse \
    git@github.com:mrpr0phecy/mrpr0phecy.git r && cd r
git sparse-checkout set --no-cone '/*' '!/images/' '!/cards/'   # music work
git sparse-checkout set --no-cone '/*' '!/images/'              # tool work
```

Cone mode does not work here (`'index.html' is not a directory`) — use
`--no-cone` with leading-slash patterns.

### Test and check locally

```bash
python3 -m http.server 8891     # serve over HTTP — file:// breaks fetch() of cards.json
bash scripts/verify.sh          # the gate; --deep for shared changes; --live adds production curls
```

For card work the six questions (AGENTS.md §1) are run by
`scripts/check-card-js.py`, `handler-check.js`, `check-parallel-arrays.js`,
`check-form-buttons.js`, `check-card-init.js` and `check-card-leftovers.js`
(`--all` for the whole catalogue). The hand-maintained surfaces no generator
owns — `agents.html`'s JSON samples, the category enumerations and quoted
sizes — are checked by `check-agents-docs.py`, `build-category-lists.py --check`
and `check-size-claims.py`: a bare size figure must be exactly right, a hedged
one ("about 89 MB") may be 15% out.

### Verify after pushing

Pages takes 30–60 s; a green push is not proof. `node scripts/check-production.js`
compares deployed bytes with this repository, parses the live catalogue and
sitemap, checks the custom 404 and the https upgrade, and raises one alert issue
on mismatch. It runs itself on every push to `main` (waiting 45 s, then retrying
for about a minute) and every six hours; failure modes are pinned by
`scripts/tests/production-monitor.test.js`. Triage, rollback and fix-forward:
[docs/OPERATIONS.md](docs/OPERATIONS.md).

## 9. Current state

3032 tools in `cards/` across 46 categories, one shared DOM, every derived
surface regenerated by `npm run build`. Gate: `npm run verify`; `verify:deep`
for shared infrastructure. CI runs the fast gate on PRs and pushes, and the deep
gate on `main` (the deploy) and nightly. Local validation: AGENTS.md §1.

**Do not delete or rename:** `CNAME`, `sw.js` (live service worker), the CV
files, `opensourcenews.html`, or any tool in `cards/`. Adding is
free; retiring is an owner decision.

Deleted 2026-09-20 with owner approval, after confirming no page, sitemap entry
or robots rule referenced them: `indexbeta.html`, `hokidea.html`, `guide.txt`,
`substitutions/`, `system/`, `digitaldetoxcardshtml/` (in git history).
Deleted 2026-10-09 with owner approval: `token.html`, the $MRPROPHECY token
page with its "Estimated Bag Value" projector, and its sitemap entry (FINANCE.md
§ 3). No page linked to it by then. This
section used to be a 725-line dated changelog; `git log` is the changelog now —
this file describes the site as it is.

## 10. Speed

Speed is a product requirement here, not a polish item: the home page is a
launcher, and a launcher that takes three seconds has failed before anyone taps
it. Three things make the page fast, and all three are enforced rather than
remembered.

**The catalogue is not on the first screen.** `tools-index.json` is about 259 KB
gzipped — the largest single thing the page can load — and it fills a section
four screens down. The home
page loads it when the visitor is within 1500 px of that section, searches,
follows a `#all-tools` or `?q=` deep link, or has no `IntersectionObserver` at
all. `scripts/tests/home-catalogue-lazy.test.js` drives the shipped file in
jsdom and fails if mounting the page, `DOMContentLoaded`, `load` or an idle
callback fetches it. (It was removed twice and came back twice before that test
existed.)

**The scroll path writes nothing document-wide.** `--xp-sticky-h` is inherited
from `<html>`, so writing it restyles the whole document; the command bar
publishes `--xp-bar-h` once and toggles `html.xp-bar-shown` instead, and
`explore.js` memoises the offset it publishes for static chrome. The home page
has no per-scroll style work left to do.

**Content is painted when it exists, not when its animation starts.** The hero's
entrance keyframes begin at `opacity: 0.01`, never `0`: at 0 the element is not
painted, so first contentful paint waits for the fade to begin and LCP waits for
it to end.

Budgets: `scripts/perf-budget.js` (in `npm run verify`) holds the first paint at
42 KB gzip and the first screen at 150 KB, pins the catalogue's single guarded
fetch site, and rejects an inherited custom-property write from `home-core.js`.
Numbers, measured on 2026-10-20 with `scripts/perf-home.mjs`, cold, at 4x CPU /
1.6 Mbps / 150 ms RTT:

| | with the catalogue at idle | now |
|---|---|---|
| transfer before the list is touched | 352 KB gzip | **216 KB** |
| first contentful paint | 1128 ms | 1324 ms |
| one full-page scroll | 4280 ms, 485 ms style, 674 ms layout | **1967 ms, 189 ms style, 306 ms layout** |

`scripts/perf-home.mjs` is the harness: it serves the working tree the way
GitHub Pages does (gzip, ETag/304, `max-age=600` — a server without those makes
every number wrong), throttles the browser, and reports load, FCP, LCP, blocked
main-thread time, transfer, and what a full-length scroll costs. It needs
`puppeteer-core` and `@sparticuz/chromium` in `/tmp/tenv` (never a repository
dependency, AGENTS.md §2) and exits 2 rather than skipping silently when they
are missing. Run it before and after anything that touches the first screen.

### The random-tool band — section 00

The home page's first section is one button: *Pick a random tool*. It replaced a
fidget-spinner dial on 2026-10-23 at the owner's request. The dial's angle was
the catalogue index (one turn walked all 3,032 tools), and that idea was the
reason it cost what it did: a 19 KB canvas instrument fetched on intent, 4.5 KB
of CSS and a resting SVG, all to answer "give me something I did not come for".

The band keeps the answer and drops the instrument. `home-core.js` owns the
pick (`pickRandomTool()`) and three things call it — the hero's *Surprise Me*
chip, the sticky bar's die, and the band's button — plus the `R` key. One
picker, so the three cannot drift. Nothing loads until the button is pressed,
and what loads then is a page, not a script.

The lesson worth keeping from the dial: a feature that is fetched on intent and
painted on a canvas is still budgeted like anything else. When it was removed,
`scripts/perf-budget.js` lost its `spin.js` ceiling and its "index.html must not
reference it" rule, because a rule that guards a deleted file only teaches the
next reader to ignore the gate.

**A single tool has the same rule.** The home page is not the only place a
visitor waits. A card is inlined into `tool/<slug>.html`, so anything it does
before paint is the page's first impression, and the visitor's network decides
how long it lasts. Three shapes shipped and cost real time: a parser-blocking
`<script src="https://cdn…">` stops the HTML parser at that line, so a stalled
CDN renders nothing at all (`evolution-walker`, `motor-startup` — both now
inject the script with `async = true` and paint without it); a `fetch()` with
no `AbortController` waits for the browser's own timeout on a stalled socket,
leaving a spinner up for minutes (`cat-photo-viewer`, `dog-photo-viewer` and
the eight API cards now stop at ten seconds and take their error path); and a
synchronous warm-up loop in the card's boot blocks the first frame
(`3d-spirograph-nebula` drew 1,200 warm-up particles before its first visible
one — 7.5–8.3 s to 155–233 ms without it). `scripts/check-card-load.py` (in
`npm run verify`) enforces the first two and rejects synchronous XHR, with a
named-exception list for cards whose `fetch()` cannot reach a socket. Do not
fix a card because one contended audit said it was slow: revert the patch,
re-probe the original three times on a quiet machine, and only then keep it.

## MostUsefulMaps (`maps.html`)

The site's own open-data map, built so the catalogue's tools can use it too.
Dependency-free engine in `maps/core/` (WGS84 geodesics, Plus Codes, OS grid
references, NOAA sun times, offline place search). Two renderers on purpose:
`maps/localmap.js` draws Natural Earth boundaries on canvas with no library and
no network (what every card uses), and `maps/livemap.js` layers MapLibre GL with
OpenFreeMap vector tiles when online — a failed live layer is invisible because
the offline map is already there. The canvas renderer is built like a tile
engine: both Natural Earth generalisations are kept and chosen per zoom, the
geometry is projected once and cached, and vertices below the pixel grid are
not drawn. Place search runs on a fragment index over the offline gazetteer, so
a keystroke is answered locally in well under a millisecond while the geocoder
waits for a pause in typing. What it costs, measured: `docs/MAPS.md` §2. `maps/embed.js` exposes
`window.MostUsefulMaps` (`mount(...)`, plus `distance`, `measure`, `plusCode`,
`sunTimes`, `parse`, `searchPlaces`) and loads nothing until a card asks. The
driving layer (`maps/core/speed.js`, `drive.js`) is vehicle-aware speed limits
(OSM `maxspeed`, national defaults, the Welsh 20 mph default, every answer with
its basis) and an entirely on-device navigation session. Routing chains
Valhalla → OSRM → a labelled straight line; speed limits come from Overpass,
traffic only from a key-free feed that exists (TfL), weather from Open-Meteo —
and where no key-free feed exists the page says so rather than estimating.
Provenance, licences, providers, the offline matrix and CI's limits:
`docs/MAPS.md`.
