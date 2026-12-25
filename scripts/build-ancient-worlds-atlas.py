#!/usr/bin/env python3
"""Generate a visual, source-linked comparative timeline for ancient worlds."""
from pathlib import Path
import html,json,sys
ROOT=Path(__file__).resolve().parent.parent
DATA=[
('Sumerian urban cultures','West Asia',-4000,-2004,'A broad schematic span for southern Mesopotamian urban and political histories; it is not a single unchanging Sumerian state.','https://www.metmuseum.org/toah/ht/02/wam.html'),
('Ancient Egypt','Africa',-3100,-30,'A deliberately broad dynastic-era span; political periods, regional rule and cultural change are not uniform across these millennia.','https://www.metmuseum.org/toah/hd/phar/hd_phar.htm'),
('Mature Indus / Harappan phase','South Asia',-2600,-1900,'The mature urban phase is often dated around 2600–1900 BCE. The Indus script remains undeciphered.','https://whc.unesco.org/en/list/138/'),
('Kerma and Kush','Africa',-2500,350,'Nubian histories include distinct kingdoms and periods; this bar is a wide overview, not one continuous regime.','https://www.metmuseum.org/essays/nubia'),
('Caral-Supe','South America',-3000,-1800,'UNESCO places Caral-Supe broadly in the Late Archaic period, around 3000–1800 BCE.','https://whc.unesco.org/en/list/1269/'),
('Olmec cultural florescence','North America',-1200,-400,'The Met describes a major Olmec florescence from about 1200 to 400 BCE; regional histories vary.','https://www.metmuseum.org/toah/hd/olmc/hd_olmc.htm'),
('Lapita','Pacific',-1500,-500,'A broad period for Lapita pottery and settlement expansion; dates differ among island sites.','https://www.metmuseum.org/essays/lapita-pottery-ca-1500-500-b-c'),
('Jōmon','East Asia',-13000,-400,'Jōmon is a very long, diverse sequence; this broad bar follows the UNESCO overview and hides considerable regional variation.','https://whc.unesco.org/en/list/1632/'),
('Nok','Africa',-1500,1,'Chronologies are revised as new archaeological work appears; dates here are intentionally broad.','https://oxfordre.com/africanhistory/display/10.1093/acrefore/9780190277734.001.0001/acrefore-9780190277734-e-1380'),
('Tiwanaku','South America',400,1100,'UNESCO describes Tiwanaku’s planned city as flourishing particularly between about 400 and 900 CE; this wider bar notes continued regional history.','https://whc.unesco.org/en/list/567/'),
('Dilmun at Qal’at al-Bahrain','West Asia',-2300,-800,'This schematic range highlights Bronze Age Dilmun contexts; the archaeological tell has much later occupation too.','https://whc.unesco.org/en/list/1192/'),
('Aksumite kingdom','Africa',100,800,'UNESCO describes Aksumite remains across a wider span; the kingdom’s height and chronology depend on which evidence is considered.','https://www.metmuseum.org/essays/monumental-architecture-and-stelae-of-the-aksumite-empire'),
('Elam and Susa','West Asia',-3200,-539,'Susa’s sequence spans many societies; this bar is a broad Elam-focused reference, not the full history of the city.','https://whc.unesco.org/en/list/1455/'),
('Kingdom of Saba','Africa',-1000,630,'UNESCO’s Saba property covers South Arabian history from the first millennium BCE into the early seventh century CE.','https://whc.unesco.org/en/list/1700/'),
('Hittite Empire at Hattusha','West Asia',-1650,-1180,'Approximate second-millennium BCE imperial-era orientation; individual Hittite histories and successor states exceed this span.','https://whc.unesco.org/en/list/377/'),
('Etruscan city-states','Europe',-900,-100,'A broad span for Etruscan urban culture in central Italy; local histories and Roman incorporation varied.','https://whc.unesco.org/en/list/1158/'),
('Mapungubwe kingdom','Africa',900,1300,'UNESCO places the kingdom’s rise and fall roughly between 900 and 1300 CE.','https://whc.unesco.org/en/list/1099/'),
('Nasca geoglyph landscape','South America',-500,800,'The UNESCO property concerns geoglyphs made across a long period; this is not a claim that one polity controlled them all.','https://whc.unesco.org/en/list/700/'),
('Chimú kingdom / Chan Chan','South America',900,1470,'A broad orientation to the Chimú state and capital; Chan Chan’s occupation phases are more detailed than this bar.','https://whc.unesco.org/en/list/366/'),
('Koguryo','East Asia',-37,668,'A conventional broad kingdom span; UNESCO’s tomb properties represent only part of its extensive history.','https://whc.unesco.org/en/list/1091/'),
('Great Zimbabwe','Africa',1100,1450,'UNESCO describes the major stone city from roughly the eleventh to fifteenth centuries.','https://whc.unesco.org/en/list/364/'),
('Hopewell tradition','North America',-100,500,'UNESCO dates the inscribed earthwork complexes to approximately 2,000–1,600 years ago; this is not the full span of Indigenous histories in the region.','https://whc.unesco.org/en/list/1689/'),
('Chaco regional system','North America',850,1250,'A broad orientation to Chaco’s major florescence; Ancestral Puebloan histories continue and remain living.','https://whc.unesco.org/en/list/353/'),
('Rapa Nui monumental era','Pacific',1000,1600,'A broad schematic period for monumental traditions, not a claim that Rapa Nui history begins or ends here.','https://whc.unesco.org/en/list/715/'),
('Paquimé / Casas Grandes','North America',700,1475,'UNESCO places the site’s development roughly from 700 to 1475 CE.','https://whc.unesco.org/en/list/560/'),
('Sanxingdui / ancient Shu','East Asia',-1800,-400,'The ancient Shu record covers multiple phases; Sanxingdui is one key site, not a synonym for all early Sichuan history.','https://whc.unesco.org/en/tentativelists/5816/'),
('Late Shang at Yin Xu','East Asia',-1300,-1046,'UNESCO identifies Yin Xu with the late Shang capital; the bar isolates that site’s prominent phase.','https://whc.unesco.org/en/list/1114/'),
('Chavín de Huántar','South America',-1500,-300,'UNESCO dates the Chavín cultural development broadly from 1500 to 300 BCE.','https://whc.unesco.org/en/list/330/'),
('Monte Albán','North America',-500,850,'UNESCO describes the Zapotec capital flourishing from about 500 BCE to 850 CE, amid earlier and later regional histories.','https://whc.unesco.org/en/list/415/'),
('Nuragic Sardinia at Su Nuraxi','Europe',-1700,-500,'A specific site’s multi-phase sequence; the broader Nuragic tradition is diverse and debated.','https://whc.unesco.org/en/list/833/'),
]
REGIONS=['all','Africa','East Asia','Europe','North America','Pacific','South America','South Asia','West Asia']

def render():
 payload=html.escape(json.dumps([{'name':n,'region':r,'from':a,'to':b,'note':note,'source':src} for n,r,a,b,note,src in DATA],ensure_ascii=False,separators=(',',':')),quote=True)
 opts=''.join(f'<option value="{r}">{r if r != "all" else "All regions"}</option>' for r in REGIONS)
 sources=sorted({src for *_,src in DATA})
 refhtml=''.join(f'<li><a href="{u}" target="_blank" rel="noopener noreferrer">{html.escape(next((n for n,r,a,b,no,s in DATA if s==u),u))}</a></li>' for u in sources)
 engine=(ROOT/'scripts/ancient-worlds-atlas-engine.js').read_text()
 return f'''<!-- added: 2026-12-18 -->
<section class="world-atlas" data-world-atlas data-worlds="{payload}" aria-labelledby="atlas-title">
<header class="atlas-hero"><div class="atlas-kicker">A visual field guide · evidence before myth</div><h2 id="atlas-title">Ancient Worlds, in Motion</h2><p>Compare selected cultures across time. Filter by region, then select a timeline to read the date range, context note and source record.</p><div class="atlas-stat"><span data-count></span><span>Approximate spans · not political borders</span></div></header>
<div class="atlas-controls"><label for="atlas-region">Region</label><select id="atlas-region" name="region">{opts}</select><span class="atlas-key"><i style="--key:#e7a654"></i>Africa <i style="--key:#72d1c6"></i>Asia <i style="--key:#a9a5ff"></i>Europe <i style="--key:#ed91bb"></i>Pacific <i style="--key:#f29b6c"></i>Americas</span></div>
<div class="atlas-chart-wrap"><svg viewBox="0 0 960 500" role="group" aria-label="Keyboard-accessible comparative timeline"></svg></div>
<div class="atlas-lower"><article class="atlas-detail" data-world-detail aria-live="polite" aria-atomic="true"></article><aside class="atlas-guide"><span class="atlas-kicker">How to read this</span><h3>Orientation, not a league table</h3><p>Bars summarize a cited period or site focus. They do not imply one continuous state, equal evidence, or exact start and end dates.</p><p>BCE is plotted left of year zero; CE to the right. Sources use different chronologies and scopes, so treat overlaps as prompts for comparison—not proof of contact.</p></aside></div>
<details class="atlas-list"><summary>Browse the timeline as a list</summary><div data-world-list></div></details>
<details class="atlas-sources"><summary>Source records and limits</summary><p>Starting points for further reading, drawn from UNESCO, museum and scholarly records. World Heritage descriptions summarize properties for heritage evaluation; they are not substitutes for specialist research or community perspectives.</p><ul>{refhtml}</ul><p>Dates are approximate and source-specific. Some entries represent a site or archaeological tradition rather than a unified “civilization.”</p></details></section>
<style>
.world-atlas{{--atlas-ink:#eaf3fb;--atlas-muted:#a9bacb;--atlas-line:#26394a;max-width:1100px;margin:0 auto;padding:clamp(14px,3vw,30px);color:var(--atlas-ink);background:radial-gradient(ellipse at 84% 0%,#17354a 0,transparent 38%),linear-gradient(145deg,#0b1521,#0c1b29 65%,#102535);border:1px solid #294252;border-radius:22px;box-shadow:0 18px 60px #0005;font-family:inherit}}
.atlas-hero{{position:relative;overflow:hidden;padding:clamp(20px,4vw,42px);border:1px solid #426071;border-radius:18px;background:linear-gradient(125deg,#102536dd,#132b38bb),repeating-linear-gradient(135deg,transparent 0 16px,#ffffff06 17px 18px)}}
.atlas-kicker{{display:block;color:#85dfd2;text-transform:uppercase;letter-spacing:.13em;font-size:.7rem;font-weight:800}}
.atlas-hero h2{{margin:.55rem 0;color:#f5f4e9;font-size:clamp(1.65rem,4vw,2.9rem);letter-spacing:-.035em;line-height:1.05}}
.atlas-hero p{{max-width:680px;color:#c3d3dd;line-height:1.65}}
.atlas-stat{{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}}.atlas-stat span{{padding:7px 11px;border:1px solid #4b7180;border-radius:99px;background:#0b1a24aa;color:#daebe7;font-size:.78rem}}
.atlas-controls{{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:18px 0;padding:12px 14px;border:1px solid #304958;border-radius:13px;background:#0d1b27}}
.atlas-controls label{{font-weight:700;color:#d9e7ed}}.atlas-controls select{{min-width:175px;padding:9px 12px;border:1px solid #557080;border-radius:9px;background:#102331;color:#f1f6fa;font:inherit}}
.atlas-key{{display:flex;align-items:center;gap:6px 9px;flex-wrap:wrap;color:#aabcc7;font-size:.72rem;margin-left:auto}}.atlas-key i{{width:9px;height:9px;background:var(--key);border-radius:50%;display:inline-block;margin-left:4px}}
.atlas-chart-wrap{{overflow-x:auto;border:1px solid #293c4c;border-radius:15px;background:linear-gradient(180deg,#0b1722,#0c1925)}}.world-atlas svg{{display:block;width:100%;min-width:710px;height:auto}}.world-atlas svg text{{font-family:inherit}}.atlas-row{{cursor:pointer;outline:none}}.atlas-row:hover .atlas-bar,.atlas-row:focus .atlas-bar{{filter:brightness(1.35);stroke:#fff;stroke-width:1.5}}.atlas-row:focus rect:first-child{{stroke:#fff;stroke-width:1.5}}
.atlas-lower{{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(250px,.8fr);gap:14px;margin-top:14px}}.atlas-detail,.atlas-guide{{min-height:160px;padding:18px;border:1px solid #304958;border-radius:15px;background:linear-gradient(145deg,#112532,#0e1b27)}}.atlas-detail h3,.atlas-guide h3{{margin:6px 0 10px;color:#f2c27c;font-size:1.15rem}}.atlas-detail p,.atlas-guide p{{line-height:1.6;color:#c1d0d9;font-size:.9rem}}.atlas-meta{{color:#8bded2!important;font-size:.78rem!important;font-weight:700}}.atlas-detail a,.atlas-sources a{{color:#89ded4;overflow-wrap:anywhere}}
.atlas-list,.atlas-sources{{margin-top:14px;border:1px solid #304958;border-radius:13px;background:#0d1b27;color:#bbcbd4;font-size:.86rem}}.atlas-list summary,.atlas-sources summary{{padding:13px 15px;cursor:pointer;color:#e3edf1;font-weight:700}}.atlas-list [data-world-list]{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:6px;padding:0 12px 14px}}.atlas-list-button{{text-align:left;padding:9px 11px;border:1px solid #314858;border-radius:9px;background:#102331;color:#d9e8ed;font:inherit;font-size:.8rem;cursor:pointer}}.atlas-list-button:hover,.atlas-list-button:focus-visible{{border-color:#84dacf;outline:2px solid #84dacf55}}
.atlas-sources p{{margin:8px 15px;line-height:1.55}}.atlas-sources ul{{columns:2;column-gap:34px;padding:0 35px 0 32px}}.atlas-sources li{{break-inside:avoid;margin:7px 0}}
@media(max-width:680px){{.atlas-lower{{grid-template-columns:1fr}}.atlas-key{{margin-left:0}}.atlas-sources ul{{columns:1}}}}
@media(prefers-reduced-motion:no-preference){{.atlas-bar{{transition:filter .18s ease}}.atlas-row:hover{{filter:brightness(1.08)}}}}
</style><script>\n{engine}\n</script>'''
def main():
 p=ROOT/'cards/ancient-worlds-timeline-and-evidence-atlas.html';expected=render()
 if '--check' in sys.argv:
  if not p.exists() or p.read_text()!=expected:print('Ancient Worlds Atlas stale',file=sys.stderr);return 1
 else:p.write_text(expected)
 print(('Ancient Worlds Atlas OK' if '--check' in sys.argv else 'Ancient Worlds Atlas generated')+f' — {len(DATA)} dated examples');return 0
if __name__=='__main__':raise SystemExit(main())
