/*
 * Deliberately limited, primary-source-led references for farm-animal welfare.
 * Reviewed 2026-12-11. This is not a global agricultural law inventory.
 * Keep the explicit unknown state for any jurisdiction not listed here.
 */
window.FIELDWORK_LEGAL_SOURCES = {
  reviewedOn: '2026-12-11',
  scope: 'This register covers only selected official references about animal welfare on farms. It does not catalogue all laws for crops, land use, water, environment, permits, biosecurity, animal movement, aquaculture, food safety, transport, slaughter, labour, tax or trade. Rules can depend on species, production system, activity, scale, location, exceptions and amendments.',
  countries: {
    ID: {
      name: 'Indonesia',
      status: 'limited',
      summary: 'The official Ministry of Agriculture JDIH record for Permentan No. 32 of 2025 is marked in force. This is a limited source review, not a complete statement of Indonesian animal-welfare law; this page has not mapped every article, species, activity, exception, implementing rule or province/regency requirement.',
      sources: [
        {
          title: 'Peraturan Menteri Pertanian Nomor 32 Tahun 2025 tentang Penyelenggaraan Kesejahteraan Hewan',
          publisher: 'Kementerian Pertanian · official JDIH record',
          url: 'https://jdih.pertanian.go.id/peraturan/permentan-32-2025',
          note: 'The JDIH record describes animal-welfare implementation and lists the regulation status as Berlaku (in force). Read the official Indonesian text and confirm it applies to your species and activity.'
        },
        {
          title: 'JDIH Kementerian Kelautan dan Perikanan',
          publisher: 'KKP · official legal-information portal',
          url: 'https://jdih.kkp.go.id/',
          note: 'Search the current fisheries and aquaculture instruments relevant to the species, waterbody and activity. This portal link is a research starting point, not a verified aquaculture-law checklist.'
        }
      ],
      jurisdictionNote: 'National references only. Provincial, regency/city, land, water, environment, animal-health and fisheries rules are not inventoried here.',
      fishNote: 'The Kementan record alone does not establish which requirements apply to a farmed-fish species or aquaculture activity. Check current KKP rules and any local water/environment permits; this page has not verified those requirements.',
      speciesNote: 'The selected species is a reminder to check the regulation’s definitions, scope, implementing rules and any species-specific guidance. This page does not determine the duties for an individual farm.'
    },
    GB: {
      name: 'United Kingdom',
      status: 'devolved',
      summary: 'Animal-welfare rules for farmed animals are devolved. A UK country selection alone is not enough to identify the applicable farmed-animal regulations. Choose England, Wales, Scotland or Northern Ireland; the source list then shows a limited set of official references for that nation.',
      jurisdictions: [
        {
          id: 'england',
          name: 'England',
          summary: 'Animal Welfare Act 2006 and Welfare of Farmed Animals (England) Regulations 2007; England-specific guidance.',
          sources: [
            { title: 'Animal Welfare Act 2006', publisher: 'UK legislation · applies to England and Wales', url: 'https://www.legislation.gov.uk/ukpga/2006/45/contents', note: 'Primary legislation. Its territorial extent is not the same as “all UK”; check the provisions and current text.' },
            { title: 'Welfare of Farmed Animals (England) Regulations 2007', publisher: 'UK Statutory Instrument 2007/2078 · England only', url: 'https://www.legislation.gov.uk/uksi/2007/2078/contents', note: 'Farmed-animal requirements include species-specific schedules and defined scope. Check the current amended text and the rules for the species/system you keep.' },
            { title: 'Farm animals: looking after their welfare', publisher: 'GOV.UK · applies to England', url: 'https://www.gov.uk/guidance/farm-animals-looking-after-their-welfare', note: 'Official overview links legislation and species codes. Codes are guidance, not legislation; the page warns some code references may be out of date.' }
          ],
          fishNote: 'This limited review has not verified how the 2007 England Regulations apply to farmed fish or mapped all fish-related welfare duties. Check current definitions, scope, exceptions and amendments, plus aquaculture, fisheries, water and environmental requirements with the competent authority.',
          speciesNote: 'The Regulations include species-specific schedules. The exact schedule and any other rules depend on species, production type, scale and activity; use the current text and relevant official code.'
        },
        {
          id: 'wales',
          name: 'Wales',
          summary: 'Animal Welfare Act 2006 and Welfare of Farmed Animals (Wales) Regulations 2007; Welsh guidance.',
          sources: [
            { title: 'Animal Welfare Act 2006', publisher: 'UK legislation · applies to England and Wales', url: 'https://www.legislation.gov.uk/ukpga/2006/45/contents', note: 'Primary legislation. Its territorial extent is not the same as “all UK”; check the provisions and current text.' },
            { title: 'Welfare of Farmed Animals (Wales) Regulations 2007', publisher: 'Welsh Statutory Instrument 2007/3070 · Wales only', url: 'https://www.legislation.gov.uk/wsi/2007/3070/contents', note: 'Farmed-animal requirements include species-specific provisions and defined scope. Check the current amended text and the rules for the species/system you keep.' },
            { title: 'Animal welfare', publisher: 'Welsh Government · official guidance', url: 'https://www.gov.wales/animal-welfare', note: 'Welsh Government guidance and services; distinguish guidance and codes from legislation.' }
          ],
          fishNote: 'This limited review has not verified how the 2007 Wales Regulations apply to farmed fish or mapped all fish-related welfare duties. Check current definitions, scope, exceptions and amendments, plus aquaculture, fisheries, water and environmental requirements with the competent authority.',
          speciesNote: 'The Regulations contain species-specific provisions. The exact schedule and any other rules depend on species, production type, scale and activity; use the current text and relevant Welsh guidance.'
        },
        {
          id: 'scotland',
          name: 'Scotland',
          summary: 'Animal Health and Welfare (Scotland) Act 2006 and Welfare of Farmed Animals (Scotland) Regulations 2010; Scottish guidance.',
          sources: [
            { title: 'Animal Health and Welfare (Scotland) Act 2006', publisher: 'Scottish Act 2006 asp 11 · Scotland', url: 'https://www.legislation.gov.uk/asp/2006/11/contents', note: 'Primary Scottish legislation. Check the current text and provisions relevant to the animal and activity.' },
            { title: 'Welfare of Farmed Animals (Scotland) Regulations 2010', publisher: 'Scottish Statutory Instrument 2010/388 · Scotland', url: 'https://www.legislation.gov.uk/ssi/2010/388/contents', note: 'Farmed-animal requirements, with species-specific schedules and subsequent amendments. Check the current amended text.' },
            { title: 'Animal health and welfare', publisher: 'Scottish Government · official guidance', url: 'https://www.gov.scot/policies/animal-health-welfare/animal-welfare/', note: 'Scottish Government overview links farm-animal regulations and species guidance.' }
          ],
          fishNote: 'This limited review has not verified how the 2010 Scotland Regulations apply to farmed fish or mapped all fish-related welfare duties. Check current definitions, scope, exceptions and amendments, plus aquaculture, fisheries, water and environmental requirements with the competent authority.',
          speciesNote: 'The Regulations include species-specific schedules and guidance. The exact schedule and other rules depend on species, production type, scale and activity; use the current amended text.'
        },
        {
          id: 'northern-ireland',
          name: 'Northern Ireland',
          summary: 'Welfare of Animals Act (Northern Ireland) 2011 and Welfare of Farmed Animals Regulations (Northern Ireland) 2012; DAERA guidance.',
          sources: [
            { title: 'Welfare of Animals Act (Northern Ireland) 2011', publisher: 'Northern Ireland Act 2011 c.16 · Northern Ireland', url: 'https://www.legislation.gov.uk/nia/2011/16/contents', note: 'Primary Northern Ireland legislation. Check the current text and provisions relevant to the animal and activity.' },
            { title: 'Welfare of Farmed Animals Regulations (Northern Ireland) 2012', publisher: 'Northern Ireland Statutory Rule 2012/156 · Northern Ireland', url: 'https://www.legislation.gov.uk/nisr/2012/156/contents', note: 'Farmed-animal requirements include species-specific schedules. This page does not determine the application of every provision; inspect the current text and amendments.' },
            { title: 'Farmed animal welfare', publisher: 'DAERA · official guidance', url: 'https://www.daera-ni.gov.uk/articles/farmed-animal-welfare', note: 'DAERA overview describes the 2011 Act and 2012 Regulations and links relevant farmed-animal codes.' }
          ],
          fishNote: 'The exact application of Northern Ireland’s farmed-animal regulations to fish is not verified in this summary. Do not infer it from other UK nations; check the definitions and schedules in the current Northern Ireland text and consult DAERA for aquaculture rules.',
          speciesNote: 'The 2012 Regulations include species-specific schedules. The exact schedule and other rules depend on species, production type, scale and activity; use the current text and relevant DAERA code.'
        }
      ],
      jurisdictionNote: 'This is a limited animal-welfare source list, not a full inventory of UK-wide, devolved, local or species/activity-specific law. Other areas such as animal health, movement, transport, slaughter, food safety, water and environmental permits need separate checks.'
    }
  }
};
