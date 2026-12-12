/*
 * Traceable, research-led field guidance for the integrated-farming page.
 * References are curated with an explicit scope and source type. This is a
 * practical source map, not a claim of complete country-by-country coverage.
 */
(() => {
  'use strict';

  const REVIEWED_ON = '2026-12-11';
  const SOURCES = {
    'fao-soil-guidelines': {
      title: 'Voluntary Guidelines for Sustainable Soil Management', publisher: 'FAO · Global Soil Partnership',
      url: 'https://www.fao.org/land-water/land/land-governance/land-resources-planning-toolbox/category/details/en/c/1043063/',
      type: 'International technical framework', scope: 'Global principles; not a farm-specific fertiliser or amendment recommendation.',
      summary: 'A broad framework for soil health, erosion, organic matter, nutrients, salinity, contamination, compaction and water management.',
      limit: 'Translate the principles through representative field sampling, local crop needs, water quality and a competent local adviser.'
    },
    'glosolan-sops': {
      title: 'Standard Operating Procedures for soil laboratories', publisher: 'FAO · Global Soil Laboratory Network (GLOSOLAN)',
      url: 'https://www.fao.org/global-soil-partnership/Scientific-and-technical-support/networks/the-glosolan/standard-operating-procedures-(sops)/en',
      type: 'International laboratory methods', scope: 'Harmonised laboratory procedures; check that the chosen method fits the soil, analyte and local interpretation.',
      summary: 'Documented methods, staff training and quality-control exercises support repeatable, traceable soil measurements.',
      limit: 'A laboratory result is only comparable when sampling, preparation, analytical method and units are also recorded.'
    },
    'soilgrids': {
      title: 'SoilGrids global soil information', publisher: 'ISRIC · World Soil Information',
      url: 'https://docs.isric.org/globaldata/soilgrids/',
      type: 'Global modelled data', scope: '250 m model predictions for mapped soil properties and standard depths; pixel-level uncertainty is reported.',
      summary: 'Useful for screening and broad comparison of properties such as pH, organic carbon, texture, bulk density and cation-exchange capacity.',
      limit: 'A modelled pixel is not a field test. Documentation checked on 11 Dec 2026 reported the REST API paused; recheck service status and use stable access routes.'
    },
    'fao-crop-calendar': {
      title: 'FAO Crop Calendar', publisher: 'FAO · Plant Production and Protection',
      url: 'https://cropcalendar.apps.fao.org/#/home',
      type: 'Official crop-calendar platform', scope: 'The platform reports information for 100+ crops in 50+ countries, organised by agroecological zones where available.',
      summary: 'Search for local planting, sowing and harvesting windows and crop practices by country, crop and zone.',
      limit: 'Coverage is not worldwide. A calendar is a planning reference, not a field forecast; confirm the current season, cultivar, water and local advisories.'
    },
    'fao-ipm': {
      title: 'Integrated Pest Management (IPM)', publisher: 'FAO · Pest and Pesticide Management',
      url: 'https://www.fao.org/pest-and-pesticide-management/ipm/integrated-pest-management/en/',
      type: 'International technical framework', scope: 'General IPM principles; local pest identification, thresholds, registrations and laws still apply.',
      summary: 'Identify and monitor pests, combine appropriate cultural, physical and biological options, and use other interventions only when justified.',
      limit: 'The pest, crop, threshold and beneficial species are place- and season-specific. This guide gives no pesticide dose or spray schedule.'
    },
    'fao-approved-labels': {
      title: 'Finding nationally approved pesticide labels', publisher: 'FAO · Pesticide Registration Toolkit',
      url: 'https://www.fao.org/pesticide-registration-toolkit/information-sources/approved-labels/en/',
      type: 'Official-source directory', scope: 'Lists label-search sources for selected jurisdictions; it is not a complete register for every country.',
      summary: 'Use the current national regulator’s label to confirm the product, active ingredient, formulation, crop, target pest, precautions and permitted use.',
      limit: 'An active ingredient’s use abroad does not mean it is registered locally. Follow the exact current local label and law; do not rely on a supplier page alone.'
    },
    'fao-mrl': {
      title: 'Maximum Residue Limits (MRLs) and national databases', publisher: 'FAO · Pesticide Registration Toolkit',
      url: 'https://www.fao.org/pesticide-registration-toolkit/information-sources/maximum-residue-limits/en/',
      type: 'Official-source directory', scope: 'Links to Codex and selected national or regional MRL databases.',
      summary: 'For export crops, check the destination market’s current crop-specific residue limit as well as the producer-country label and use rules.',
      limit: 'Codex limits are a useful international reference, not a guarantee that a shipment meets every destination market’s current rule or buyer specification.'
    },
    'codex-residues': {
      title: 'Pesticide Residues in Foods and Feeds Database', publisher: 'Codex Alimentarius Commission · FAO/WHO',
      url: 'https://codex.fao.org/codex-texts/codex-online-databases/pesticides-residues',
      type: 'International standard database', scope: 'Codex MRLs/EMRLs for listed pesticide and commodity combinations.',
      summary: 'Search the relevant pesticide and commodity group, including applicable subgroups and parent groups.',
      limit: 'Use the importing market’s competent authority for its current legal requirement; Codex is not a substitute for national or regional rules.'
    },
    'fao-mechanization': {
      title: 'Promoting sustainable agricultural mechanization for smallholder farmers', publisher: 'FAO · 2024 guide',
      url: 'https://openknowledge.fao.org/handle/20.500.14283/cd2358en',
      type: 'International practitioner guide', scope: 'A five-step approach to local demand, business models, machine sizing, partnerships and collective know-how.',
      summary: 'Compare ownership with hiring, leasing, shared services, repair and mechanised value-addition; size equipment to the real task and scale.',
      limit: 'The best option depends on local crops, land, terrain, labour, fuel or power, service networks, spare parts, finance and safety requirements.'
    },
    'itc-export-potential': {
      title: 'Export Potential Map', publisher: 'International Trade Centre (ITC)',
      url: 'https://www.intracen.org/resources/tools/export-potential-map',
      type: 'Trade-analysis tool', scope: 'Ranks modelled product and market opportunities using supply, demand and bilateral trade factors.',
      summary: 'Use the map to shortlist products and destinations for further market research.',
      limit: 'A potential score is not a buyer, farm-gate price, export permit or profit forecast. Validate volumes, costs, standards, finance and logistics.'
    },
    'itc-market-access': {
      title: 'Market Access Map', publisher: 'International Trade Centre (ITC)',
      url: 'https://www.intracen.org/resources/tools/market-access-map',
      type: 'Trade and tariff tool', scope: 'Tariffs, preferences, quotas, trade remedies, rules of origin and selected regulatory requirements.',
      summary: 'Compare candidate markets using the correct product classification and the applicable agreement or tariff treatment.',
      limit: 'Verify current requirements with the importing authority, customs broker and buyer; product codes and rules can change.'
    },
    'eping': {
      title: 'ePing SPS & TBT Platform', publisher: 'WTO · ITC · UN',
      url: 'https://www.epingalert.org/en/',
      type: 'Official trade-notification platform', scope: 'Searches sanitary and phytosanitary (SPS) and technical barriers to trade (TBT) notifications and alerts.',
      summary: 'Track proposed or updated measures for a product and destination market; alerts can help surface a change early.',
      limit: 'A notification is not a complete import checklist. Confirm the final rule, effective date, commodity scope and national implementation.'
    },
    'ippc-country-portal': {
      title: 'IPPC country pages and phytosanitary reporting', publisher: 'International Plant Protection Convention (IPPC)',
      url: 'https://www.ippc.int/en/countries/',
      type: 'Official national contact and reporting directory', scope: 'Country pages can provide NPPO contacts, phytosanitary legislation, restrictions, regulated pests and official reports.',
      summary: 'Start with the exporting and importing countries’ National Plant Protection Organizations (NPPOs) for plant-health requirements.',
      limit: 'Country records are provided by national authorities and can be incomplete or time-sensitive. Confirm the current commodity-specific rule directly.'
    },
    'ippc-ephyto': {
      title: 'IPPC ePhyto Solution', publisher: 'International Plant Protection Convention (IPPC)',
      url: 'https://www.ippc.int/en/ephyto/',
      type: 'Official phytosanitary certificate system', scope: 'An electronic phytosanitary certificate exchange service for participating NPPOs.',
      summary: 'Learn how electronic phytosanitary certificates can be issued and exchanged by competent national plant-protection authorities.',
      limit: 'ePhyto is a certificate exchange mechanism, not an import approval or a substitute for the destination NPPO’s requirements.'
    },
    'fao-hydroponics': {
      title: 'Growing without soil: Hydroponics fundamentals, pros and cons', publisher: 'FAO · 2024',
      url: 'https://www.fao.org/plant-production-protection/news-and-events/news/news-detail/growing-without-soil--hydroponics-fundamentals--pros-and-cons/en',
      type: 'International technical overview', scope: 'Overview of opportunities, limits and feasibility factors for hydroponic systems.',
      summary: 'Assess affordable water and water chemistry, climate, reliable energy, skills, technical support, input access and the market before investing.',
      limit: 'Hydroponics can be capital- and labour-intensive, and failures can cause rapid crop loss. Compare with feasible soil-based improvements first.'
    },
    'fao-hydroponics-smallholder': {
      title: 'Hydroponics systems for smallholder vegetable production', publisher: 'FAO · 2023 technical factsheet',
      url: 'https://openknowledge.fao.org/handle/20.500.14283/cc7849en',
      type: 'Smallholder technical factsheet', scope: 'Design and adaptation prompts for small- and medium-scale horticulture in the Caribbean context.',
      summary: 'A practical starting reference that considers climate, soil, nutrients, water, pests, cultural practices, quality and farm economics.',
      limit: 'Adapt every design, crop, nutrient programme and cost to local water tests, materials, climate and competent technical advice.'
    },
    'fao-noncirculating': {
      title: 'Simple non-circulating hydroponic method for vegetables', publisher: 'FAO Science, Technology and Innovation Portal · TECA',
      url: 'https://sti-portal.fao.org/innovations/simple-non-circulating-hydroponic-method-vegetables',
      type: 'Specific small-scale technical example', scope: 'A non-circulating demonstration for selected short- and long-duration vegetables.',
      summary: 'Shows that some small systems can operate without a pump; it is one system example, not a universal commercial design.',
      limit: 'Check crop suitability, water salinity, safe materials, nutrient management and locally approved procedures before building or scaling.'
    },
    'fao-biodiversity': {
      title: 'Sustainable management of crop and crop-associated biodiversity', publisher: 'FAO · Plant Production and Protection',
      url: 'https://www.fao.org/agriculture/crops/thematic-sitemap/theme/biodiversity/cab/sustainable-management-of-crop-and-crop-associated-biodiversity/en/',
      type: 'International ecosystem-management framework', scope: 'Global description of ecological services and the need to manage beneficial and harmful species in context.',
      summary: 'Crop-associated biodiversity can support nutrient cycling, pollination, pest regulation, water quality and erosion control.',
      limit: 'Pests, diseases and competitors also affect production. Ecosystem effects depend on species, crop, landscape and season.'
    },
    'fao-pollination': {
      title: 'Global Action on Pollination Services for Sustainable Agriculture', publisher: 'FAO',
      url: 'https://www.fao.org/pollination/about/en',
      type: 'International ecosystem evidence and guidance', scope: 'Pollinator diversity, agriculture and the International Pollinators Initiative.',
      summary: 'Consider wild and managed pollinators when planning crop habitat, flowering periods and risk reduction.',
      limit: 'Pollinator needs and crop dependence vary. Avoid pesticide or habitat decisions without local species, label and flowering-crop context.'
    },
    'fao-faolex': {
      title: 'FAOLEX legal and policy database', publisher: 'FAO · Development Law Service',
      url: 'https://www.fao.org/faolex/en/',
      type: 'International legal discovery database', scope: 'Searchable collection of national, regional and international food, agriculture and natural-resource instruments.',
      summary: 'Use FAOLEX to discover relevant law or policy by country and subject, then follow its source citation to the current official text.',
      limit: 'A discovery record is not legal advice or proof that an instrument is current, complete or applicable to a specific farm.'
    },
    'fao-country-statistics': {
      title: 'FAO Statistics Country Profile Tool', publisher: 'FAO Statistics Division (FAOSTAT)',
      url: 'https://www.fao.org/statistics/country-profile-tool/en/',
      type: 'Official national statistics dashboard', scope: 'Curated country-level agriculture, trade, food-security, environmental and social indicators.',
      summary: 'Use published metadata and years to understand national context and identify research questions.',
      limit: 'National averages do not describe a particular district, farm, crop variety or buyer relationship. Check the indicator definition and year.'
    },
    'weedy-garden': {
      title: 'The Weedy Garden · YouTube', publisher: 'Australian food-gardening creator',
      url: 'https://www.youtube.com/c/TheWeedyGarden',
      type: 'Practitioner media · inspiration', scope: 'Practical garden experience from an Australian creator and growing context.',
      summary: 'A useful source of garden ideas and demonstrations, including soil and food-garden projects.',
      limit: 'Creator experience is not a local extension recommendation or controlled evidence. Verify species, climate, biosecurity and law for your location.'
    },
    'wikifarmer': {
      title: 'Wikifarmer · multilingual farming library', publisher: 'Wikifarmer · secondary reference',
      url: 'https://wikifarmer.com/',
      type: 'Secondary and user-contributed learning resource', scope: 'Broad multilingual agriculture and farming topics.',
      summary: 'Useful for discovering terminology and practical questions to investigate across crops and livestock.',
      limit: 'The platform is not a regulator or a substitute for current local technical advice. Check each article’s author, date, evidence and geographic scope.'
    },
    'rhs-soil-types': {
      title: 'Soil types', publisher: 'Royal Horticultural Society (RHS)',
      url: 'https://www.rhs.org.uk/soil-composts-mulches/soil-types',
      type: 'Regional horticultural guidance', scope: 'UK gardening context; not a commercial crop prescription.', region: 'GB',
      summary: 'Plain-language introduction to soil textures and properties relevant to UK gardens.',
      limit: 'Local field soil testing and farm-specific advice are still needed.'
    },
    'rhs-soil-testing': {
      title: 'Soil pH and testing', publisher: 'Royal Horticultural Society (RHS)',
      url: 'https://www.rhs.org.uk/soil-composts-mulches/ph-and-testing-soil',
      type: 'Regional horticultural guidance', scope: 'UK gardening context; not a universal method or commercial-field interpretation.', region: 'GB',
      summary: 'An entry point for UK gardeners considering soil pH tests.',
      limit: 'Use an appropriate local laboratory and crop-specific interpretation before applying lime or other amendments.'
    },
    'defra-ipm': {
      title: 'Integrated pest management in farming', publisher: 'UK Department for Environment, Food & Rural Affairs (DEFRA)',
      url: 'https://www.gov.uk/guidance/integrated-pest-management-ipm-in-farming',
      type: 'National extension guidance', scope: 'England-specific government guidance; not a complete UK or global legal checklist.', region: 'GB',
      summary: 'An England-focused reference for planning IPM on farms.',
      limit: 'Check the rules and extension services for the actual UK nation and current activity.'
    },
    'maryland-soil': {
      title: 'Soil and nutrient management guide', publisher: 'University of Maryland Extension',
      url: 'https://extension.umd.edu/sites/extension.umd.edu/files/2024-02/BFP%202024-2025-B-Soil-and-Nutrient-Management.pdf',
      type: 'State extension publication', scope: 'Maryland, United States; not nationwide US guidance.', region: 'US',
      summary: 'A regional US extension reference on soil and nutrient management.',
      limit: 'Use your own state or local extension service and soil-test interpretation for recommendations.'
    },
    'kementan-ginger': {
      title: 'Ginger cultivation technique', publisher: 'Indonesia Ministry of Agriculture · CYBEX extension',
      url: 'https://cybex.pertanian.go.id/mobile/artikel/70643/TEKNIK-BUDIDAYA-JAHE/',
      type: 'National crop-extension reference', scope: 'Indonesian ginger guidance; crop and locality specific.', region: 'ID',
      summary: 'A local-language extension starting point for ginger production.',
      limit: 'Confirm the recommendation, publication date, variety and district conditions with current local extension staff.'
    },
    'kementan-turmeric': {
      title: 'Turmeric site selection and land preparation SOP', publisher: 'Indonesia Ministry of Agriculture · CYBEX extension',
      url: 'https://cybex.pertanian.go.id/artikel/94881/standar-operasional-prosedur-sop-pemilihan--penetapan-lokasi-dan-penyiapan-lahan--budidaya-kunyit/',
      type: 'National crop-extension reference', scope: 'Indonesian turmeric site-selection and land-preparation reference.', region: 'ID',
      summary: 'A crop-specific local source for questions about turmeric site preparation.',
      limit: 'Check its current status and suitability for the actual district, soil, cultivar and production system.'
    },
    'kementan-banana': {
      title: 'Banana cultivation', publisher: 'Indonesia Ministry of Agriculture · CYBEX extension',
      url: 'https://cybex.pertanian.go.id/mobile/artikel/71568/Budidaya-Pisang/',
      type: 'National crop-extension reference', scope: 'Indonesian banana guidance; cultivar and locality still matter.', region: 'ID',
      summary: 'A local-language extension starting point for banana production.',
      limit: 'Verify advice against the cultivar, disease status, district climate and current local extension guidance.'
    }
  };

  const TOPICS = [
    {
      id: 'soil', label: 'Soil tests & amendments', title: 'Test first. Amend for a reason.',
      summary: 'Soil varies within a farm. Separate fields or beds with different history, slope, drainage or soil type, then use a representative sampling plan and a suitable local laboratory.',
      guidance: [
        'Record sample date, depth, field/bed, sampling pattern, lab, analytical method and units. Ask the lab or local extension service how many cores to combine and what to test for your crop.',
        'Use pH, nutrient, salinity/sodicity or contamination results only with crop, irrigation-water and local interpretation. Avoid blanket lime, fertiliser or manure rates.',
        'Use global soil maps for screening, not for deciding an amendment rate on a particular farm.'
      ], sourceIds: ['fao-soil-guidelines', 'glosolan-sops', 'soilgrids', 'rhs-soil-types', 'rhs-soil-testing', 'maryland-soil', 'kementan-turmeric']
    },
    {
      id: 'pesticides', label: 'Pests, pesticides & residues', title: 'Identify the problem before choosing an input.',
      summary: 'Chemical products and pesticide rules change by country, crop, pest, formulation, date and export destination. This guide does not provide application rates or mixing instructions.',
      guidance: [
        'Identify the pest, disease or weed and crop stage; scout and record incidence before acting. Combine locally suitable prevention, cultural, physical and biological measures.',
        'If a pesticide is justified, verify that the exact product is currently registered for the crop and target in the country, then follow its full local label and safety rules.',
        'For food sales, verify the destination market’s current residue limits, pre-harvest interval and buyer specifications. Codex is a reference, not a replacement for local law.'
      ], sourceIds: ['fao-ipm', 'fao-approved-labels', 'fao-mrl', 'codex-residues', 'eping', 'fao-faolex', 'defra-ipm']
    },
    {
      id: 'calendar', label: 'Crop calendars & local varieties', title: 'Plant by agroecological zone, not country name alone.',
      summary: 'A country can contain several rainfall, altitude, soil and irrigation zones. Use locally validated crop calendars where available, then check today’s conditions and the actual variety.',
      guidance: [
        'Search by country, crop and agroecological zone. Treat missing entries as a data-coverage gap, not proof that the crop cannot grow there.',
        'Record planting window, variety, seed source, irrigation/rainfall context and the local authority or extension source; update the record when seasons shift.',
        'Use a small local trial when an unfamiliar variety or production calendar is being considered.'
      ], sourceIds: ['fao-crop-calendar', 'kementan-ginger', 'kementan-turmeric', 'kementan-banana']
    },
    {
      id: 'sustainability', label: 'Sustainable farming', title: 'Measure outcomes, not labels.',
      summary: 'Soil cover, diverse rotations, nutrient cycling, water management and habitat can support resilience, but every practice has local trade-offs.',
      guidance: [
        'Start from the problem: erosion, low organic matter, nutrient loss, compaction, water stress, salinity or pest pressure. Choose a practice that addresses that measured constraint.',
        'Track the same indicators over time: yield and quality, input costs, soil cover, water use, runoff or erosion, nutrient balance and any relevant biodiversity effects.',
        'Pilot a manageable area and compare it with the current practice before scaling; account for labour, water, machinery and opportunity cost.'
      ], sourceIds: ['fao-soil-guidelines', 'fao-biodiversity', 'fao-ipm', 'fao-mechanization']
    },
    {
      id: 'wildlife', label: 'Wildlife & pollinators', title: 'Record both benefits and crop damage.',
      summary: 'Wildlife can pollinate crops, regulate pests or disperse seeds, and can also damage produce, compete with crops or create food-safety risks. The balance is species-, crop- and season-specific.',
      guidance: [
        'Identify the species where possible and record crop, growth stage, season, affected area, marketable-yield loss and useful services observed. Separate measured damage from perception.',
        'Consider locally suitable prevention first—such as timing, barriers, exclusion or habitat layout—and monitor whether it reduces damage without harming beneficial species.',
        'Before deterrence or control, check local protected-species, invasive-species, animal-welfare and pesticide rules. Do not assume a control method is legal or safe everywhere.'
      ], sourceIds: ['fao-biodiversity', 'fao-pollination', 'fao-ipm']
    },
    {
      id: 'machinery', label: 'Equipment & farmer resources', title: 'Solve the bottleneck before buying a machine.',
      summary: 'Mechanisation is a service and maintenance decision as much as an equipment decision. The right option depends on local scale, terrain, crop, timing and repair capacity.',
      guidance: [
        'Define the task, season, throughput and labour problem; compare the required capacity with the area and harvest window you actually have.',
        'Estimate whole-life cost: purchase or hire, finance, fuel/power, operator training, repairs, spare parts, downtime, storage and resale or replacement.',
        'Compare ownership with hire services, cooperatives, sharing, leasing, repair and local value-addition options before committing capital.'
      ], sourceIds: ['fao-mechanization', 'fao-country-statistics']
    },
    {
      id: 'export', label: 'Export & market access', title: 'A promising market is not yet a profitable export.',
      summary: 'Start with product, volume, buyer and destination; confirm the rules and build a conservative net-margin calculation before investing.',
      guidance: [
        'Model saleable volume and achievable price after grading and losses; subtract production, harvest, packing, testing, certification, cold-chain, transport, insurance, tariffs, finance and payment/FX costs.',
        'Check the correct HS/product code, tariffs and rules of origin, SPS/TBT measures, pesticide MRLs, packaging and phytosanitary conditions with the destination authority and buyer.',
        'A phytosanitary certificate or ePhyto is an official process, not proof that the commodity is admissible or that the business will be profitable.'
      ], sourceIds: ['itc-export-potential', 'itc-market-access', 'eping', 'ippc-country-portal', 'ippc-ephyto', 'fao-mrl', 'fao-faolex']
    },
    {
      id: 'hydroponics', label: 'Hydroponics', title: 'Check water, energy, skills and market before system design.',
      summary: 'Hydroponics can suit selected crops and constraints, but it is not automatically cheaper, lower-risk or more sustainable than improving soil-based production.',
      guidance: [
        'Test water quality and reliability; price energy, soluble nutrients, substrate, sanitation, waste handling, spares and technical support across the full crop cycle.',
        'Match crop, climate, scale and system type. Pump-dependent systems need a power-failure plan; non-circulating examples have narrower crop and scale limits.',
        'Run a small, measured pilot and compare saleable yield, labour, water, energy, input cost and market access with feasible soil-based alternatives.'
      ], sourceIds: ['fao-hydroponics', 'fao-hydroponics-smallholder', 'fao-noncirculating']
    },
    {
      id: 'gardening', label: 'Gardening & practical learning', title: 'Use creators and wikis for ideas, then verify locally.',
      summary: 'Gardening videos and broad farming libraries can help surface techniques and questions. They are not substitutes for local extension, current regulations or crop-specific evidence.',
      guidance: [
        'Check where, when and for which crop, cultivar, soil and scale the technique was used; climate and invasive-species rules can change whether it is appropriate.',
        'Use practical media to generate a small trial or question for a local adviser, not as proof that a method will work or be safe in another country.',
        'For consequential choices—soil amendments, pesticides, animal health, exports or legal duties—prefer current local primary sources and qualified advice.'
      ], sourceIds: ['weedy-garden', 'wikifarmer', 'fao-crop-calendar']
    },
    {
      id: 'data', label: 'Data quality & local law', title: 'Keep every claim attached to its place, date and source.',
      summary: 'A useful farming record needs enough context to reproduce or challenge it. Keep legal requirements, agronomic recommendations, modelled data and farmer observations in separate evidence classes.',
      guidance: [
        'Capture country and subnational zone, crop common and scientific names, cultivar, production system, scale, observation period and source jurisdiction.',
        'For measurements, preserve original value and unit plus method, sampling depth, lab, date, quality checks and uncertainty. Record missing or estimated values explicitly.',
        'For sources, retain title, publisher, URL, publication/effective date, date checked, evidence type, scope, reviewer role and review status. Collect only data needed; avoid names and precise farm coordinates unless essential and consented.'
      ], sourceIds: ['fao-country-statistics', 'fao-crop-calendar', 'glosolan-sops', 'soilgrids', 'fao-faolex', 'ippc-country-portal']
    }
  ];

  const TOPIC_LABELS = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic.label]));
  let currentContext = { alpha2: '', name: 'No country selected' };
  let initialized = false;

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function selectedSources(topic) {
    return topic.sourceIds.map((id) => SOURCES[id]).filter((source) => source && (!source.region || source.region === currentContext.alpha2));
  }

  function updateCoverageStatus() {
    const status = document.getElementById('knowledgeCoverageStatus');
    const country = document.getElementById('evidenceCountryContext');
    if (!status || !country) return;
    country.textContent = currentContext.name + (currentContext.alpha2 ? ' · ISO ' + currentContext.alpha2 : '');
    const localSourceCount = Object.values(SOURCES).filter((source) => source.region === currentContext.alpha2).length;
    if (!currentContext.alpha2) {
      status.textContent = 'No country is selected. Global references are shown as starting points; no local recommendation or law is inferred.';
    } else if (localSourceCount > 0) {
      const localLabel = currentContext.alpha2 === 'GB'
        ? 'UK horticultural references and England-only government guidance'
        : currentContext.alpha2 === 'US'
          ? 'one Maryland state-extension soil reference'
          : currentContext.alpha2 === 'ID'
            ? 'three Indonesia crop-extension references for ginger, turmeric and banana'
            : 'a limited set of regional references';
      status.textContent = currentContext.name + ' is selected. This page contains ' + localLabel + ' only; it is not a complete country, district, crop or legal review. Other links are global starting points, not local approvals.';
    } else {
      status.textContent = 'No local crop, soil or farm-law source has been curated here for ' + currentContext.name + '. This is an evidence gap, not evidence that no guidance or law exists. Use the relevant national and subnational authority or extension service.';
    }
  }

  function renderTopicCard(topic) {
    const card = make('article', 'knowledge-topic-card');
    card.dataset.topic = topic.id;
    const header = make('div', 'knowledge-topic-header');
    header.append(make('span', 'knowledge-topic-label', topic.label));
    header.append(make('h3', '', topic.title));
    header.append(make('p', '', topic.summary));
    card.append(header);

    const guide = make('ul', 'knowledge-guidance-list');
    for (const item of topic.guidance) guide.append(make('li', '', item));
    card.append(guide);

    const sources = selectedSources(topic);
    const sourceHeading = make('h4', 'knowledge-source-heading', 'Sources for this topic');
    card.append(sourceHeading);
    if (sources.length) {
      const list = make('ul', 'knowledge-source-list');
      for (const source of sources) {
        const item = make('li', 'knowledge-source-item');
        const link = make('a', '', source.title);
        link.href = source.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        item.append(link);
        item.append(make('small', 'knowledge-source-meta', source.publisher + ' · ' + source.type + ' · ' + source.scope + ' · source register reviewed ' + REVIEWED_ON));
        item.append(make('p', '', source.summary));
        item.append(make('p', 'knowledge-source-limit', 'Limit: ' + source.limit));
        list.append(item);
      }
      card.append(list);
    } else {
      card.append(make('p', 'knowledge-local-empty', 'No regional link is curated for this topic and selected country. Use the relevant local authority or extension service; global references above do not replace it.'));
    }
    return card;
  }

  function renderTopics() {
    const host = document.getElementById('knowledgeCards');
    const filter = document.getElementById('knowledgeTopicFilter');
    const search = document.getElementById('knowledgeSearch');
    const count = document.getElementById('knowledgeResultCount');
    if (!host || !filter || !search || !count) return;

    const query = search.value.trim().toLocaleLowerCase();
    const matches = TOPICS.filter((topic) => {
      if (filter.value !== 'all' && topic.id !== filter.value) return false;
      if (!query) return true;
      const sources = selectedSources(topic);
      const text = [topic.label, topic.title, topic.summary, ...topic.guidance,
        ...sources.flatMap((source) => [source.title, source.publisher, source.type, source.scope, source.summary, source.limit])]
        .join(' ').toLocaleLowerCase();
      return text.includes(query);
    });
    host.replaceChildren(...matches.map(renderTopicCard));
    count.textContent = matches.length
      ? 'Showing ' + matches.length + ' of ' + TOPICS.length + ' topics for ' + currentContext.name + '. Sources are guidance leads, not a complete local inventory.'
      : 'No topic or source matches that search. Try a broader term or clear the filters.';
  }

  function setContext(context) {
    const alpha2 = String(context && context.alpha2 || '').toUpperCase();
    currentContext = {
      alpha2: /^[A-Z]{2}$/.test(alpha2) ? alpha2 : '',
      name: String(context && context.name || 'No country selected')
    };
    updateCoverageStatus();
    if (initialized) renderTopics();
  }

  function safeValue(id) {
    const element = document.getElementById(id);
    return element ? String(element.value || '').trim() : '';
  }

  function createTemplate() {
    return {
      schemaId: 'fieldwork.farming-evidence',
      schemaVersion: '1.0.0',
      recordId: null,
      recordedAt: null,
      jurisdiction: { countryCode: null, countryName: null, administrativeArea: null, agroecologicalZone: null },
      crop: { commonName: null, scientificName: null, cultivar: null },
      productionSystem: null,
      observation: { topic: null, evidenceType: null, description: null, measuredValue: null, unit: null, methodAndSample: null, observedOn: null },
      source: { title: null, publisher: null, url: null, publishedOrEffectiveDate: null, retrievedOn: null },
      review: { status: 'not-reviewed', reviewerRole: null, confidence: 'unrated' },
      privacy: { personalNamesIncluded: false, preciseCoordinatesIncluded: false, permissionToShareConfirmed: false }
    };
  }

  function createRecord() {
    const record = createTemplate();
    const form = document.getElementById('evidenceRecordForm');
    if (!form) return null;
    const deidentificationCheck = document.getElementById('evidenceDeidentificationConfirmed');
    if (!deidentificationCheck || !deidentificationCheck.checked) {
      if (deidentificationCheck) deidentificationCheck.focus();
      throw new Error('Review every free-text field and confirm it contains no personal names, contact details, farm identifiers or precise coordinates before downloading.');
    }
    if (!form.checkValidity()) return null;

    const measuredText = safeValue('evidenceMeasuredValue');
    const unit = safeValue('evidenceUnit');
    if (measuredText && !unit) {
      document.getElementById('evidenceUnit').focus();
      throw new Error('Add a unit for every measured value. Keep the original unit used by the source or lab.');
    }
    const sourceUrl = safeValue('evidenceSourceUrl');
    if (sourceUrl) {
      try {
        if (new URL(sourceUrl).protocol !== 'https:') throw new Error('https required');
      } catch (error) {
        document.getElementById('evidenceSourceUrl').focus();
        throw new Error('Use a complete HTTPS source link, or leave the source URL blank.');
      }
    }
    if (!currentContext.alpha2) throw new Error('Choose a country in the page settings before creating a local evidence record.');

    const now = new Date();
    let recordId = '';
    try { recordId = window.crypto && typeof window.crypto.randomUUID === 'function' ? window.crypto.randomUUID() : ''; } catch (error) { /* use local fallback */ }
    if (!recordId) recordId = 'fw-' + now.getTime().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

    record.recordId = recordId;
    record.recordedAt = now.toISOString();
    record.jurisdiction = {
      countryCode: currentContext.alpha2,
      countryName: currentContext.name,
      administrativeArea: safeValue('evidenceArea') || null,
      agroecologicalZone: safeValue('evidenceZone') || null
    };
    record.crop = {
      commonName: safeValue('evidenceCrop'),
      scientificName: safeValue('evidenceScientific') || null,
      cultivar: safeValue('evidenceCultivar') || null
    };
    record.productionSystem = safeValue('evidenceSystem');
    record.observation = {
      topic: safeValue('evidenceTopic'),
      evidenceType: safeValue('evidenceType'),
      description: safeValue('evidenceDescription'),
      measuredValue: measuredText ? Number(measuredText) : null,
      unit: unit || null,
      methodAndSample: safeValue('evidenceMethod') || null,
      observedOn: safeValue('evidenceObservedOn') || null
    };
    record.source = {
      title: safeValue('evidenceSourceTitle') || null,
      publisher: safeValue('evidencePublisher') || null,
      url: sourceUrl || null,
      publishedOrEffectiveDate: safeValue('evidenceSourceDate') || null,
      retrievedOn: now.toISOString().slice(0, 10)
    };
    record.review = {
      status: safeValue('evidenceReviewStatus'),
      reviewerRole: safeValue('evidenceReviewerRole') || null,
      confidence: safeValue('evidenceConfidence')
    };
    record.privacy.permissionToShareConfirmed = Boolean(document.getElementById('evidenceSharePermission').checked);
    return record;
  }

  function downloadJSON(payload, filename) {
    const json = JSON.stringify(payload, null, 2) + '\n';
    const link = document.createElement('a');
    link.download = filename;
    let objectUrl = '';
    try {
      if (window.URL && typeof window.URL.createObjectURL === 'function') {
        objectUrl = window.URL.createObjectURL(new window.Blob([json], { type: 'application/json;charset=utf-8' }));
        link.href = objectUrl;
      } else {
        link.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(json);
      }
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
      if (objectUrl && window.URL && typeof window.URL.revokeObjectURL === 'function') {
        window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
      }
      return json;
    } catch (error) {
      link.remove();
      if (objectUrl && window.URL && typeof window.URL.revokeObjectURL === 'function') window.URL.revokeObjectURL(objectUrl);
      throw error;
    }
  }

  function init() {
    if (initialized) return;
    const filter = document.getElementById('knowledgeTopicFilter');
    const search = document.getElementById('knowledgeSearch');
    const form = document.getElementById('evidenceRecordForm');
    const status = document.getElementById('evidenceRecordStatus');
    const saveButton = document.getElementById('downloadEvidenceRecord');
    const templateButton = document.getElementById('downloadEvidenceTemplate');
    const clearButton = document.getElementById('clearEvidenceRecord');
    if (!filter || !search || !form || !status || !saveButton || !templateButton || !clearButton) return;

    filter.addEventListener('change', renderTopics);
    search.addEventListener('input', renderTopics);
    clearButton.addEventListener('click', () => {
      form.reset();
      status.textContent = 'Form entries cleared in this tab. Nothing was uploaded or stored by this page.';
    });
    saveButton.addEventListener('click', () => {
      status.textContent = '';
      try {
        const record = createRecord();
        if (!record) {
          const firstInvalid = form.querySelector(':invalid');
          if (firstInvalid) firstInvalid.focus();
          status.textContent = 'Complete the required crop, system, topic, evidence type and description fields before downloading.';
          return;
        }
        const filename = 'fieldwork-evidence-' + record.jurisdiction.countryCode.toLowerCase() + '-' + record.recordedAt.slice(0, 10) + '.json';
        downloadJSON(record, filename);
        form.reset();
        status.textContent = 'Evidence record downloaded to your device; the form has been cleared. Nothing was uploaded or stored by this page.';
      } catch (error) {
        status.textContent = error && error.message ? error.message : 'The record could not be downloaded in this browser.';
      }
    });
    templateButton.addEventListener('click', () => {
      try {
        downloadJSON(createTemplate(), 'fieldwork-farming-evidence-template-v1.json');
        status.textContent = 'Blank JSON template downloaded to your device. Nothing was uploaded.';
      } catch (error) {
        status.textContent = 'The template could not be downloaded in this browser.';
      }
    });
    updateCoverageStatus();
    renderTopics();
    initialized = true;
  }

  window.FIELDWORK_FARMING_KNOWLEDGE = Object.freeze({ init, setContext, reviewedOn: REVIEWED_ON, topicCount: TOPICS.length });
})();
