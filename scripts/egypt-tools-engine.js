(() => {
  const root = document.currentScript?.previousElementSibling?.closest('[data-egypt-tool]') || document.querySelector('[data-egypt-tool]');
  if (!root) return;
  const form = root.querySelector('form'), out = root.querySelector('[data-result]'), mode = root.dataset.egyptTool;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const data = {
    chronology: {'Early Dynastic':'c. 3100–2686 BCE', 'Old Kingdom':'c. 2686–2181 BCE', 'Middle Kingdom':'c. 2055–1650 BCE', 'New Kingdom':'c. 1550–1070 BCE', 'Late Period':'c. 664–332 BCE'},
    magic: {Protection:'Amulets and spoken or written formulae could serve protective purposes. Meanings depended on object, wearer, setting and period.', Healing:'Healing combined practical remedies, ritual speech and divine appeal; surviving prescriptions do not map neatly onto modern medicine.', Afterlife:'Funerary texts and objects changed over time and were not a single universal handbook.'},
    text: {'Pyramid Texts':'Royal funerary compositions inscribed in Old Kingdom pyramids; not a one-volume book.', 'Coffin Texts':'A diverse body of funerary spells written on coffins, especially in the Middle Kingdom.', 'Book of the Dead':'Modern label for collections of funerary spells copied on papyri and other objects; selection and order varied.'},
    royalty: {Hatshepsut:'Eighteenth Dynasty ruler whose kingship used established royal forms; depictions and titulary changed over her career.', Akhenaten:'Eighteenth Dynasty ruler associated with major changes in royal religious policy and artistic conventions.', 'Ramesses II':'Nineteenth Dynasty ruler whose long reign is known through monuments, inscriptions and later traditions.', CleopatraVII:'Ptolemaic ruler in a Greek-speaking dynasty; Egyptian kingship and Hellenistic politics intersected in her reign.'},
    women: {Hatshepsut:'A female king who ruled as pharaoh; avoid reducing her reign to a simple exception or “regency.”', Nefertiti:'Royal woman of the Amarna period; her later role and possible rule remain debated.', 'Nefertari':'Great Royal Wife of Ramesses II, represented in monuments including her tomb at the Valley of the Queens.', 'Ahmose-Nefertari':'Early Eighteenth Dynasty queen with exceptional religious and royal status.'},
    stone: {'Before 196 BCE':'The Rosetta decree was issued in 196 BCE under Ptolemy V.', '1799–1822':'The trilingual decree became central to decipherment; Champollion announced a breakthrough in 1822. It was a collaborative scholarly process.', 'Three scripts':'The stone carries Greek, Demotic and hieroglyphic versions of a decree; it is not a dictionary giving direct one-to-one equivalents for all texts.'},
    afterlife: {'Heart and feather':'In funerary imagery, the heart is weighed against the feather associated with Ma’at; scenes are religious imagery, not a universal literal report.', 'Akh and ba':'Egyptian ideas of personhood and postmortem existence were complex and changed; modern summaries are necessarily simplified.', 'Tomb goods':'Objects could support, protect or represent the deceased, but their use varied by status, period and burial context.'},
    titulary: {Horus:'A royal name associated with Horus, often written within a serekh.', 'Two Ladies':'A name linking the king with protective goddesses of Upper and Lower Egypt.', 'Throne name':'The prenomen, commonly introduced by the sedge-and-bee title; often enclosed in a cartouche.', 'Birth name':'The nomen, commonly introduced by “son of Re”; also enclosed in a cartouche.'},
    pyramids: {'Giza':'The major pyramids at Giza belong to the Fourth Dynasty Old Kingdom; precise construction logistics remain subjects of research.', 'Saqqara':'Saqqara preserves monuments from many periods, including Djoser’s Step Pyramid complex.', 'Dahshur':'Dahshur includes Sneferu’s Bent and Red Pyramids and illustrates experimentation in pyramid design.'},
    hieroglyphs: {'Direction':'Hieroglyphic writing can run left-to-right or right-to-left, and in columns. Figures generally face toward the beginning of the line.', 'Sign roles':'Signs may function as sound signs, word signs, or semantic classifiers; a sign’s role depends on context.', 'Caution':'This learning aid explains reading principles, not a reliable translator. Transliteration and translation require language, date and inscription context.'}
  };
  const render = () => {
    const key = new FormData(form).get('topic');
    let heading = key, body = data[mode]?.[key] || '';
    if (mode === 'chronology') body = `Approximate conventional range: ${body}. Boundaries and chronology vary across scholarship; this is a broad orientation, not an exact date calculator.`;
    out.innerHTML = `<h3>${esc(heading)}</h3><p>${esc(body)}</p>`;
  };
  form.addEventListener('change', render); form.addEventListener('input', render); render();
})();
