#!/usr/bin/env python3
"""Generate ten self-contained Sumerian-history learning tools.

Source of truth: this list plus scripts/sumerian-tools-engine.js. Generated
fragments live in cards/ and remain the implementations used by the site's
existing card, standalone-page and catalogue pipelines.
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
CARDS = ROOT / "cards"
ENGINE = (ROOT / "scripts" / "sumerian-tools-engine.js").read_text(encoding="utf-8")

TOOLS = [
    ("sumerian-chronology-range-explorer", "Sumerian Chronology Range Explorer", "Compare commonly used date ranges for the Uruk, Jemdet Nasr, Early Dynastic, Akkadian and Ur III periods. Dates are approximate and use the Met’s Middle Chronology framework.", "timeline", '<label>Year BCE <input name="year" type="range" min="1800" max="4500" value="2600" step="10"></label>'),
    ("sumerian-city-state-context-explorer", "Sumerian City-State Context Explorer", "Explore the changing roles of Uruk, Ur, Lagash/Girsu, Nippur and Eridu without treating them as one timeless state or drawing unsupported borders.", "city", '<label>City <select name="city">' + ''.join(f'<option>{x}</option>' for x in ["Uruk", "Ur", "Lagash / Girsu", "Nippur", "Eridu"]) + '</select></label><label>Period <select name="period">' + ''.join(f'<option>{x}</option>' for x in ["Uruk period", "Early Dynastic", "Akkadian period", "Ur III", "Later periods"]) + '</select></label>'),
    ("sumerian-cuneiform-development-timeline", "Sumerian Cuneiform Development Timeline", "Move through a schematic timeline of early record-keeping, proto-cuneiform and later cuneiform use. The early tablets’ language and the transition dates are not certain in every case.", "script", '<label>Year BCE <input name="year" type="range" min="1000" max="4000" value="3200" step="50"></label>'),
    ("mesopotamian-sexagesimal-place-value-lab", "Mesopotamian Sexagesimal Place-Value Lab", "Convert modern base-60 place-value strings and whole numbers. This demonstrates a mathematical notation; it is not a claim that every Sumerian account used one uniform system.", "base60", '<label>Base-60 digits, most significant first <input name="sexagesimal" value="1:02:03" inputmode="numeric" autocomplete="off"></label><label>Or whole number in base 10 <input name="decimal" type="number" min="0" max="999999999" step="1" value="3723"></label>'),
    ("ur-iii-sila-capacity-assumption-calculator", "Ur III Sila₃ Capacity Assumption Calculator", "Explore a published approximate capacity relationship with your own litres-per-sila assumption. Historical metrology varied by unit, place and context; this is not a universal conversion.", "metrology", '<label>Quantity in sila₃ <input name="sila" type="number" min="0" step="any" value="60"></label><label>Assumed litres per sila₃ <input name="litres" type="number" min="0.01" step="0.01" value="1"></label>'),
    ("ur-iii-ration-ledger-sandbox", "Ur III Ration Ledger Sandbox", "Calculate totals from a user-entered group size, per-person quantity and number of months. No default ration is supplied: the arithmetic is a scenario, not a reconstruction of a standard historical allowance.", "ration", '<label>Group label <input name="group" maxlength="80" value="Example work group"></label><label>People <input name="people" type="number" min="1" max="100000" step="1" value="12"></label><label>Sila₃ per person per month (your assumption) <input name="amount" type="number" min="0" step="any" value="0"></label><label>Months <input name="months" type="number" min="1" max="120" step="1" value="3"></label>'),
    ("sumerian-claim-evidence-matrix", "Sumerian History Claim & Evidence Matrix", "Turn a historical claim into a transparent note that distinguishes contemporary inscriptions, objects, archaeological context, later copies, literary traditions and modern interpretation.", "evidence", '<label>One specific claim <textarea name="claim" rows="3" maxlength="500" placeholder="Example: this object was used in a procession"></textarea></label><label>Evidence type <select name="kind">' + ''.join(f'<option>{x}</option>' for x in ["Contemporary inscription or record", "Excavated object", "Archaeological context", "Later copy or compilation", "Literary tradition", "Modern interpretation"]) + '</select></label><label>Source, object ID or citation <input name="reference" maxlength="240" placeholder="Museum record, tablet ID, publication…"></label>'),
    ("gilgamesh-textual-layer-comparer", "Gilgamesh Textual Layer Comparer", "Separate the traditional king of Uruk from Sumerian stories, later copies and the Akkadian epic. A literary character is not automatically a contemporary biography.", "gilgamesh", '<label>Textual layer <select name="layer">' + ''.join(f'<option>{x}</option>' for x in ["King and city", "Sumerian tales", "Akkadian epic"]) + '</select></label>'),
    ("standard-of-ur-scene-context-explorer", "Standard of Ur Scene & Context Explorer", "Compare the object’s two famous inlaid panels using the British Museum’s catalogue while separating observed imagery from interpretation and unknown original function.", "standard", '<label>Panel <select name="side"><option>War panel</option><option>Banquet panel</option></select></label>'),
    ("sumerian-history-source-citation-builder", "Sumerian History Source & Citation Builder", "Build a local research note for a museum object, tablet record or scholarly source. Keep the item’s date, the text’s date and a modern interpretation distinct.", "citation", '<label>Source title <input name="title" maxlength="180"></label><label>Museum, archive or author <input name="institution" maxlength="120"></label><label>Source URL <input name="url" type="url" placeholder="https://…"></label><label>Accessed (optional) <input name="accessed" type="date"></label>'),
]

CITATIONS = [
    ("Metropolitan Museum of Art · Mesopotamia chronology", "https://www.metmuseum.org/toah/ht/02/wam.html"),
    ("Metropolitan Museum of Art · Uruk: The First City", "https://www.metmuseum.org/essays/uruk-the-first-city"),
    ("Metropolitan Museum of Art · Origins of Writing", "https://www.metmuseum.org/essays/the-origins-of-writing"),
    ("Cuneiform Digital Library Initiative · Numerical and Metrological Graphemes", "https://cdli.earth/articles/cdlj/2009-1"),
    ("British Museum · The Standard of Ur (1928,1010.3)", "https://www.britishmuseum.org/collection/object/W_1928-1010-3"),
    ("Metropolitan Museum of Art · Gilgamesh", "https://www.metmuseum.org/essays/gilgamesh"),
]


SOURCE_SETS = {
    "timeline": [0, 1], "city": [0, 1], "script": [1, 2],
    "base60": [3], "metrology": [3], "ration": [3, 6],
    "evidence": [0, 4, 5], "gilgamesh": [5], "standard": [4],
    "citation": [0, 1, 2, 3, 4, 5],
}
CITATIONS.append(("Metropolitan Museum of Art · Administrative barley account tablet", "https://www.metmuseum.org/toah/works-of-art/1988.433.1"))


def render(tool):
    slug, title, description, mode, controls = tool
    refs = " ".join(f'<li><a href="{CITATIONS[i][1]}" target="_blank" rel="noopener noreferrer">{CITATIONS[i][0]}</a></li>' for i in SOURCE_SETS[mode])
    field_number = 0
    def address(match):
        nonlocal field_number
        field_number += 1
        return f'id="sum-field-{field_number}" ' + match.group(0)
    controls = re.sub(r'name="[a-z0-9_-]+"', address, controls)
    return f'''<!-- added: 2026-12-18 -->
<section class="sum-tool" data-sumerian-tool="{mode}" aria-labelledby="sum-title-{slug}">
  <h2 id="sum-title-{slug}">📜 {title}</h2>
  <p class="small" style="color:var(--text-secondary);margin:0 0 14px;">{description}</p>
  <form onsubmit="event.preventDefault();">
    <div class="sum-controls">{controls}</div>
    <div class="sum-result" id="sum-result-{slug}" data-result aria-live="polite" aria-atomic="true"></div>
  </form>
  <details class="sum-sources"><summary>Sources and limits</summary>
    <p>Educational tool, not a primary source or a substitute for specialist editions. Period boundaries, identifications and translations are debated; claims here are scoped to the cited references.</p><ul>{refs}</ul>
    <p>Inputs stay in this page; the tools do not send or save them.</p>
  </details>
</section>
<style>
.sum-tool{{max-width:900px;margin:0 auto;padding:12px;color:var(--text,#ddd)}}
.sum-tool h2{{color:var(--accent,#ffd700);line-height:1.25}}
.sum-controls{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px;margin:14px 0}}
.sum-controls label{{display:grid;gap:5px;color:var(--text-secondary,#aaa);font-size:.82rem}}
.sum-controls input,.sum-controls select,.sum-controls textarea{{width:100%;min-width:0;padding:9px;border:1px solid var(--border-light,#555);border-radius:8px;background:#111;color:var(--text,#ddd);font:inherit}}
.sum-controls input[type=range]{{padding:4px}}
.sum-result{{min-height:100px;padding:14px;border:1px solid color-mix(in srgb,var(--accent,#ffd700) 35%,transparent);border-radius:10px;background:rgba(0,0,0,.2)}}
.sum-result h3{{margin:0 0 8px;color:var(--accent,#ffd700);font-size:1rem}}
.sum-result p{{margin:6px 0;line-height:1.55}}
.sum-result a,.sum-sources a{{color:var(--accent,#ffd700);overflow-wrap:anywhere}}
.sum-sources{{margin-top:14px;padding:12px;border:1px solid var(--border-light,#555);border-radius:8px;color:var(--text-secondary,#aaa);font-size:.82rem}}
.sum-sources summary{{cursor:pointer;color:var(--text,#ddd);font-weight:700}}
.sum-sources li{{margin:6px 0;overflow-wrap:anywhere}}
</style>
<script>\n{ENGINE}\n</script>'''


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    drift = []
    for tool in TOOLS:
        path = CARDS / (tool[0] + ".html")
        content = render(tool)
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != content:
                drift.append(str(path.relative_to(ROOT)))
        else:
            path.write_text(content, encoding="utf-8")
    if drift:
        print("Sumerian tool card drift: " + ", ".join(drift), file=sys.stderr)
        return 1
    print(("Sumerian cards OK — " if args.check else "Sumerian cards written — ") + str(len(TOOLS)) + " tools")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
