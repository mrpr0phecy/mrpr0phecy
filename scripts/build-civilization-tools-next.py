#!/usr/bin/env python3
"""Generate another ten evidence-led ancient history explorers."""
from pathlib import Path
import html,json,sys
ROOT=Path(__file__).resolve().parent.parent
SOURCES=[
('UNESCO · Susa','https://whc.unesco.org/en/list/1455/'),
('UNESCO · Archaeological Sites of the Ancient Shu State','https://whc.unesco.org/en/tentativelists/5816/'),
('UNESCO · Yin Xu','https://whc.unesco.org/en/list/1114/'),
('UNESCO · Landmarks of the Ancient Kingdom of Saba, Marib','https://whc.unesco.org/en/list/1700/'),
('UNESCO · Etruscan Necropolises of Cerveteri and Tarquinia','https://whc.unesco.org/en/list/1158/'),
('UNESCO · Chavin Archaeological Site','https://whc.unesco.org/en/list/330/'),
('UNESCO · Monte Albán','https://whc.unesco.org/en/list/415/'),
('UNESCO · Ancient City of Byblos','https://whc.unesco.org/en/list/'),
('UNESCO · Petra','https://whc.unesco.org/en/list/326/'),
('UNESCO · Su Nuraxi di Barumini','https://whc.unesco.org/en/list/833/'),
('UNESCO · Hattusha, the Hittite Capital','https://whc.unesco.org/en/list/377/'),
('UNESCO · Mapungubwe Cultural Landscape','https://whc.unesco.org/en/list/1099/'),
('UNESCO · Lines and Geoglyphs of Nasca and Palpa','https://whc.unesco.org/en/list/700/'),
('UNESCO · Chan Chan Archaeological Zone','https://whc.unesco.org/en/list/366/'),
('UNESCO · Great Zimbabwe National Monument','https://whc.unesco.org/en/list/364/'),
('UNESCO · Rapa Nui National Park','https://whc.unesco.org/en/list/715/'),
('UNESCO · Complex of Koguryo Tombs','https://whc.unesco.org/en/list/1091/'),
('UNESCO · Archaeological Zone of Paquimé','https://whc.unesco.org/en/list/560/'),
('UNESCO · Hopewell Ceremonial Earthworks','https://whc.unesco.org/en/list/1689/'),
('UNESCO · Chaco Culture','https://whc.unesco.org/en/list/353/'),
]
# Correct UNESCO property page for Byblos (property 295); stable official record.
SOURCES[7]=('UNESCO · Byblos','https://whc.unesco.org/en/list/295/')
TOOLS=[
('elam-susa-crossroads-explorer','Elam & Susa Crossroads Explorer','Trace the long urban history of Susa and its Elamite, Mesopotamian and Iranian Plateau connections.','Susa / Elam',[0],{
'Successive city layers':('Susa preserves successive settlement layers across millennia; the city should not be treated as belonging to a single dynasty or period.','UNESCO describes a long sequence from the late fifth millennium BCE into the thirteenth century CE. Distinguish the site’s multi-period record from specifically Elamite evidence.'),
'Elamite capital':('Susa was an important Elamite capital before later empires used the city. Its history is not merely a preface to Achaemenid Persia.','The same place has different political roles across periods; archaeological context determines which remains support a claim.'),
'Exchange and influence':( 'Susa’s location linked the Iranian Plateau and Mesopotamian worlds, with exchange and mutual influence over time.','“Crossroads” describes interaction, not a single culture or a simple one-way transmission.') }),
('sanxingdui-ancient-shu-ritual-context','Sanxingdui & Ancient Shu Ritual Context Explorer','Explore the archaeological record of ancient Shu and Sanxingdui while keeping interpretations of ritual deposits qualified.','Sanxingdui',[1],{
'Walled settlement':('The UNESCO tentative-list record describes Sanxingdui as a large walled settlement with differentiated areas.','The record is a nomination document, not the same status as an inscribed World Heritage property.'),
'Bronze and gold objects':('Bronze, jade, gold and other objects from sacrificial pits show distinctive local artistic traditions.','The label “sacrificial pit” is an archaeological interpretation grounded in context; not every object’s exact use is known.'),
'Ancient Shu':( 'Sanxingdui is associated with ancient Shu history in Sichuan. This regional story complements, rather than replaces, other early Chinese histories.','Do not force all evidence into a single-centre model of early Chinese civilization.') }),
('shang-yinxu-oracle-bone-history-lab','Shang Yin Xu Oracle-Bone History Lab','Investigate the late Shang capital through oracle-bone inscriptions, royal sites and archaeological context.','Yin Xu / Shang',[2],{
'Oracle-bone inscriptions':('Inscriptions on oracle bones provide direct evidence for divination and aspects of late Shang royal practice.','They are not a complete chronicle of all Shang people or daily life.'),
'Capital and landscape':('Yin Xu includes palace and ancestral shrine remains, royal tombs and settlement evidence around Anyang.','UNESCO’s account identifies the site with the late Shang capital; preserve this chronological specificity.'),
'Fu Hao tomb':( 'The intact tomb of Fu Hao is an exceptional source for elite burial and material culture.','A richly furnished royal tomb cannot stand in for all women or all social groups in Shang society.') }),
('saba-marib-water-and-incense-routes','Saba & Marib Water and Incense Routes Explorer','Explore South Arabian statecraft through Ma’rib’s irrigation landscape, inscriptions and trade networks.','Saba / Marib',[3],{
'Ma’rib dam':('The ancient dam and irrigation system supported a large oasis and agricultural landscape in an arid region.','UNESCO describes the engineering and settlement record; avoid attributing every surviving feature to one construction phase.'),
'Inscriptions':('South Arabian inscriptions preserve evidence about administration, religious occasions and historical events.','Read inscriptions as situated records; they do not provide an unfiltered voice for every inhabitant.'),
'Incense route':( 'Saba’s position in trade networks connected South Arabia with Mediterranean and East African regions.','Trade was a changing network, not a single road controlled uniformly for all centuries.') }),
('etruscan-necropolis-daily-life-evidence','Etruscan Necropolis & Daily-Life Evidence Explorer','Use Etruscan tomb architecture and paintings to consider what survives and what is missing from written records.','Etruscan sites',[4],{
'Cerveteri tomb city':('Banditaccia’s tombs are arranged in a city-like plan and include forms that imitate houses.','Funerary architecture offers evidence, but a tomb is not a direct replica of every living household.'),
'Tarquinia paintings':('Painted tombs preserve scenes and visual traditions from pre-Roman central Italy.','Images are selective representations shaped by funerary context, not documentary photographs.'),
'Written evidence limits':( 'Etruscan writing and surviving texts are limited compared with Greek and Roman textual corpora.','Avoid treating later Roman accounts as neutral substitutes for Etruscan perspectives.') }),
('chavin-andes-pilgrimage-architecture','Chavín Andes Pilgrimage & Architecture Explorer','Explore Chavín de Huántar as a highland ceremonial centre and a meeting place in early Andean histories.','Chavín de Huántar',[5],{
'Gallery architecture':('The site’s terraces, plazas and internal galleries show sophisticated planning in a high Andean setting.','The use and movement through particular spaces remain interpretive questions.'),
'Iconography':('Carved stone imagery combines human and animal features in distinctive visual programs.','Do not assign a single fixed meaning to every motif without contextual evidence.'),
'Connections':( 'UNESCO describes Chavín as a centre of ideological, cultural and religious convergence across regions.','Influence and movement are supported by material and architectural evidence; the details of participants’ identities remain open.') }),
('zapotec-monte-alban-city-sequence','Zapotec Monte Albán City Sequence Explorer','Explore Monte Albán’s urban phases, landscape engineering and inscriptions without flattening its changing populations.','Monte Albán',[6],{
'Mountaintop landscape':('Terraces, dams, canals, platforms and plazas transformed the mountain into an urban and ceremonial landscape.','Built features reflect different phases; avoid assigning every element to a single building campaign.'),
'Zapotec capital':('Monte Albán became a major Zapotec capital, with a long sequence of occupation and political change.','UNESCO also notes successive Olmec, Zapotec and Mixtec presence; keep those histories distinct.'),
'Inscriptions':( 'Carved monuments and hieroglyphic inscriptions are part of the site’s evidence.','Do not assume all inscriptions are fully understood or that the current site name is the ancient name.') }),
('byblos-phoenician-port-and-writing','Byblos Phoenician Port & Writing Explorer','Explore Byblos as a long-lived coastal settlement and discuss the development of alphabetic writing carefully.','Byblos',[7],{
'Long-lived settlement':('Byblos contains archaeological layers from multiple periods, long before and after its prominence in Phoenician history.','The modern place name and ancient city history span more than one culture and political period.'),
'Port and exchange':('Its coastal position connected local communities to trade across the eastern Mediterranean.','Trade links do not mean the whole region shared one identity or language.'),
'Alphabetic traditions':( 'Early Phoenician inscriptions are significant to histories of alphabetic writing.','Avoid saying one people “invented writing”; distinguish scripts, earlier systems and later adaptations.') }),
('petra-nabataean-water-systems-explorer','Petra Nabataean Water Systems Explorer','Explore Nabataean Petra through water management, built landscape and trade, beyond the familiar rock-cut façades.','Petra / Nabataeans',[8],{
'Water management':('Channels, cisterns, dams and other installations helped manage scarce water in Petra’s landscape.','Water systems changed over time and require archaeological context; not all visible structures are Nabataean.'),
'Rock-cut architecture':('Petra’s façades and monuments reflect a distinctive Nabataean city shaped by regional contacts.','Architectural influence is not evidence that the Nabataeans lacked their own agency or traditions.'),
'Caravan exchange':( 'Petra’s prosperity related to regional trade routes and the movement of goods.','Avoid reducing Nabataean society to a single “caravan city” stereotype.') }),
('nuragic-sardinia-tower-and-village-explorer','Nuragic Sardinia Tower & Village Explorer','Explore Sardinia’s Nuragic communities through monumental towers, settlements and island landscapes.','Nuragic Sardinia',[9],{
'Nuraghe towers':('Nuraghi are distinctive stone structures found across Sardinia; Su Nuraxi is a prominent example.','Structures differ in form and date; do not assume a single purpose for every tower.'),
'Village phases':('Su Nuraxi includes a central complex and evidence for surrounding settlement across multiple periods.','UNESCO recognition concerns the site; interpretations of social organization continue to develop.'),
'Island networks':( 'Sardinia’s archaeology can be studied through local landscapes and connections across the Mediterranean.','External contact should not obscure the agency and diversity of island communities.') }),
('hittite-hattusha-capital-and-temples','Hittite Hattusha Capital & Temples Explorer','Explore Hattusha’s urban defenses, temples and rock sanctuary as evidence for Hittite political and religious life.','Hattusha',[10],{
'City organization':('Hattusha included a lower and upper city, monumental walls and distinct districts.','UNESCO describes the preserved remains of a capital; reconstructed functions should be tied to specific archaeological evidence.'),
'Yazılıkaya sanctuary':('The nearby rock sanctuary has carved reliefs of deities and the king, evidence for Hittite visual and religious traditions.','Relief identification relies on inscriptions and scholarship; avoid translating every image as certain.'),
'Imperial connections':('Hattusha’s influence extended through Anatolia and northern Syria in the second millennium BCE.','Political influence and direct administrative control are not interchangeable.') }),
('mapungubwe-southern-african-kingdom-explorer','Mapungubwe Southern African Kingdom Explorer','Explore the Mapungubwe landscape, settlement sequence and regional exchange in southern Africa.','Mapungubwe',[11],{
'Three capitals':('The landscape preserves evidence associated with Schroda, K2 and Mapungubwe as successive centres.','The sequence reflects changing political and settlement patterns, not one static capital.'),
'Landscape and exchange':('The confluence of the Limpopo and Shashe rivers formed part of a broader landscape supporting settlement and exchange.','UNESCO frames this as a cultural landscape; avoid reducing it to gold trade alone.'),
'Climate and change':('Climate shifts are one part of explanations for settlement change after Mapungubwe’s prominence.','Do not present a single-cause “collapse”; archaeological and environmental interpretations remain contextual.') }),
('nasca-geoglyph-landscape-evidence-lab','Nasca Geoglyph Landscape Evidence Lab','Explore the geoglyphs as a landscape shaped by Nasca communities, while treating proposed purposes as hypotheses.','Nasca / Palpa',[12],{
'How lines were made':('Many lines were created by moving darker surface stones to expose lighter ground beneath.','UNESCO describes the formation process; dates and individual design histories are studied through context.'),
'Figures and geometry':('The geoglyph landscape includes animal and plant figures, anthropomorphic forms and geometric lines.','Avoid sensational claims that lack archaeological support.'),
'Purpose hypotheses':('Ritual and social interpretations are discussed for the geoglyphs and their landscape.','Specific astronomical or water-related functions are hypotheses, not a single proven explanation.') }),
('chimu-chan-chan-urban-planning-explorer','Chimú Chan Chan Urban Planning Explorer','Explore Chan Chan’s earthen architecture, citadels and water systems as evidence for Chimú urban life.','Chan Chan / Chimú',[13],{
'Citadels':('Chan Chan’s monumental core includes large walled compounds with spaces for administration, ceremony, storage and residence.','UNESCO describes nine compounds; “palace” is a useful shorthand but can obscure debated functions.'),
'Earthen architecture':('Adobe walls and sculpted friezes make Chan Chan a major example of earthen architecture.','Conservation risks such as rainfall and erosion shape what survives and what archaeologists can study.'),
'Water and agriculture':('Canals and water management supported the city and surrounding agricultural landscape.','Do not assume every visible canal belonged to a single building phase.') }),
('great-zimbabwe-shona-architecture-and-trade','Great Zimbabwe Shona Architecture & Trade Explorer','Explore Great Zimbabwe as a Shona-built centre of power, craft and exchange, countering colonial-era denial of African authorship.','Great Zimbabwe',[14],{
'Dry-stone architecture':('Great Zimbabwe’s stone enclosures were built without mortar and form part of a large settlement landscape.','The architecture is evidence of local skill and organization, not a mystery requiring outside builders.'),
'Living city':('The site includes Hill Ruins, the Great Enclosure and valley settlement areas with different histories.','The archaeological record spans phases; avoid treating the entire complex as one construction event.'),
'Exchange networks':('Finds and regional context connect Great Zimbabwe to wider Indian Ocean exchange.','Imported objects show contact but do not mean the settlement was founded or governed by outsiders.') }),
('rapa-nui-moai-and-community-landscape','Rapa Nui Moai & Community Landscape Explorer','Explore moai and ahu within Rapa Nui histories, centring Polynesian heritage and rejecting simplistic collapse stories.','Rapa Nui',[15],{
'Moai and ahu':('Moai and ceremonial platforms are part of a distinctive Rapa Nui cultural landscape.','Individual statues and platforms have specific contexts; one explanation should not be projected onto all.'),
'Island chronology':('UNESCO describes a long sequence of settlement and monument building across the island.','Dates and cultural phases should be stated with sources and care.'),
'Living heritage':('Rapa Nui is the Indigenous name of the island and the name of its living people and culture.','Avoid “mystery island” framing and unsupported claims of a simple pre-contact ecological collapse.') }),
('koguryo-tombs-and-mural-evidence-explorer','Koguryo Tombs & Mural Evidence Explorer','Explore tomb architecture and wall paintings as rare evidence for the Koguryo kingdom and its communities.','Koguryo',[16],{
'Tomb architecture':('Stone-chambered tombs covered by mounds preserve varied construction techniques and burial practices.','UNESCO’s inscribed property includes only a subset of the many known Koguryo tombs.'),
'Wall paintings':('Paintings show clothing, food, dwellings, burial customs and religious imagery.','Tomb art reflects a funerary setting and elite contexts; it is not a complete portrait of society.'),
'Historical geography':('Koguryo history crossed areas of today’s Korean Peninsula and northeast China.','Use historically grounded terms and avoid projecting modern national borders onto ancient contexts.') }),
('paquime-casas-grandes-desert-city-explorer','Paquimé Casas Grandes Desert City Explorer','Explore Paquimé’s earthen architecture and its connections across northern Mexico and the Pueblo world.','Paquimé',[17],{
'Rooms and compounds':('The site preserves clusters of rooms, workshops, stores and ceremonial structures built largely in earthen materials.','Only part of the extensive site has been excavated.'),
'T-shaped doorways':('T-shaped doorways and planned compounds are distinctive features documented at Paquimé.','Architectural patterns should be compared with regional context, not treated as proof of a single origin.'),
'Exchange':('Paquimé connected communities in northern Mexico and the southwestern United States with wider Mesoamerican networks.','Trade and cultural contact are multidirectional; avoid calling neighbouring societies “less advanced.”') }),
('hopewell-earthworks-and-gathering-places','Hopewell Earthworks & Gathering Places Explorer','Explore monumental earthworks as Indigenous achievements and centres of gathering in ancient North America.','Hopewell',[18],{
'Geometric earthworks':('Hopewell complexes include precise geometric enclosures, plazas and hilltop earthworks.','UNESCO inscription covers eight complexes; there are many more Indigenous earthwork traditions.'),
'Long-distance materials':('Ritual objects made from materials sourced far away show extensive connections.','Material movement does not by itself establish political conquest or centralized rule.'),
'Community building':('Earthworks were built by dispersed groups and served ceremonial purposes over many generations.','Avoid imagining a single king or permanent urban capital without evidence.') }),
('chaco-canyon-ancestral-puebloan-community','Chaco Canyon Ancestral Puebloan Community Explorer','Explore Chaco Canyon’s great houses, roads and regional connections with respect for living Pueblo communities.','Chaco Canyon',[19],{
'Great houses':('Chaco’s monumental great houses include multi-storey masonry architecture and planned public spaces.','Construction and use extended over time; “great house” does not mean a European-style palace.'),
'Roads and connections':('Road segments and settlements connect Chaco to a broader regional landscape.','The function and extent of roads are debated; avoid assuming they were only trade highways.'),
'Living descendants':('Chaco is part of Ancestral Puebloan histories and remains significant to descendant communities.','Use current Indigenous community perspectives alongside archaeological and institutional sources.') }),
]

def render(t):
 slug,title,desc,label,refs,entries=t
 options=''.join(f'<option>{html.escape(k)}</option>' for k in entries)
 payload=html.escape(json.dumps({k:{'title':k,'body':v[0],'note':v[1]} for k,v in entries.items()},ensure_ascii=False,separators=(',',':')),quote=True)
 links=''.join(f'<li><a href="{SOURCES[i][1]}" target="_blank" rel="noopener noreferrer">{html.escape(SOURCES[i][0])}</a></li>' for i in refs)
 return f'''<!-- added: 2026-12-18 -->
<section class="civilization-tool" data-civilization-tool="{label}" data-entries="{payload}" aria-labelledby="next-title-{slug}">
<h2 id="next-title-{slug}">🏺 {title}</h2><p class="small" style="color:var(--text-secondary);margin:0 0 14px">{desc}</p>
<label for="next-topic-{slug}">Choose an evidence topic</label><select id="next-topic-{slug}" name="topic">{options}</select><div class="civilization-result" data-result aria-live="polite" aria-atomic="true"></div>
<details class="civilization-sources"><summary>Sources and interpretation notes</summary><p>Evidence-led overview; dates and interpretations can change with research. These examples add to, rather than replace, local scholarship and living cultural histories.</p><ul>{links}</ul><p>Inputs remain in this page.</p></details></section>
<style>.civilization-tool{{max-width:900px;margin:auto;padding:12px;color:var(--text,#ddd)}}.civilization-tool h2{{color:var(--accent,#7dd3fc);line-height:1.25}}.civilization-tool label{{display:block;margin:12px 0 6px;color:var(--text-secondary,#aaa)}}.civilization-tool select{{width:100%;max-width:520px;padding:10px;border:1px solid #667;border-radius:8px;background:#111;color:inherit;font:inherit}}.civilization-result{{margin-top:14px;padding:14px;border:1px solid #557080;border-radius:10px;min-height:140px}}.civilization-result h3{{margin:0 0 8px;color:var(--accent,#7dd3fc);font-size:1rem}}.civilization-result p{{line-height:1.6;margin:7px 0}}.evidence-note{{color:var(--text-secondary,#aaa);font-size:.9rem}}.civilization-sources{{margin-top:14px;padding:12px;border:1px solid #555;border-radius:8px;font-size:.85rem;color:var(--text-secondary,#aaa)}}.civilization-sources summary{{cursor:pointer;color:var(--text,#ddd);font-weight:700}}.civilization-sources li{{margin:6px 0;overflow-wrap:anywhere}}.civilization-sources a{{color:var(--accent,#7dd3fc)}}</style>
<script>\n{(ROOT/'scripts/civilizations-engine.js').read_text()}\n</script>'''
def main():
 check='--check' in sys.argv; drift=[]
 for t in TOOLS:
  p=ROOT/'cards'/(t[0]+'.html');data=render(t)
  if check:
   if not p.exists() or p.read_text()!=data:drift.append(p.name)
  else:p.write_text(data)
 if drift:print('Additional civilization cards stale: '+', '.join(drift),file=sys.stderr);return 1
 print(('Additional civilization cards OK' if check else 'Additional civilization cards generated')+f' — {len(TOOLS)} tools');return 0
if __name__=='__main__':raise SystemExit(main())
