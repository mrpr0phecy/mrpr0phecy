"""Definitions for the second twenty practical, local-first planning cards.

This module contains data and small JavaScript builders only. The shared
renderer and validation helpers live in generate-practical-planning-cards.py.
"""
from __future__ import annotations


def f(key, label, default="", kind="text", wide=False, **extra):
    item = {"key": key, "label": label, "kind": kind, "default": default}
    if wide:
        item["wide"] = True
    item.update(extra)
    return item


def t(slug, title, description, category, fields, template, prepare="",
      required=None, note=None, build=None):
    item = {
        "slug": slug, "title": title, "description": description,
        "category": category, "fields": fields, "template": template,
        "required": required if required is not None else [x["key"] for x in fields],
    }
    if prepare:
        item["prepare"] = prepare
    if note is not None:
        item["note"] = note
    if build is not None:
        item["build"] = build
    return item


PHOTO_BUILD = r"""    var files = values.photosFiles || [];
    if (!files.length) throw new Error('Choose at least one local photo.');
    var threshold = num(values, 'threshold', 'Perceptual threshold', 0, true, 64);
    function readBytes(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { reject(new Error('Could not read ' + file.name + '.')); };
        reader.readAsArrayBuffer(file);
      });
    }
    function pixels(bitmap, width, height) {
      var canvas = document.createElement('canvas');
      canvas.width = 8; canvas.height = 8;
      var context = canvas.getContext('2d');
      if (!context) throw new Error('This browser cannot read the photo pixels.');
      context.drawImage(bitmap, 0, 0, 8, 8);
      if (typeof bitmap.close === 'function') bitmap.close();
      var data = context.getImageData(0, 0, 8, 8).data, gray = [], sum = 0, bits = [];
      for (var i = 0; i < data.length; i += 4) {
        var value = Math.round(data[i] * .299 + data[i + 1] * .587 + data[i + 2] * .114);
        gray.push(value); sum += value;
      }
      var average = sum / gray.length;
      gray.forEach(function (value) { bits.push(value >= average ? '1' : '0'); });
      return {width: width, height: height, bits: bits.join('')};
    }
    function inspect(file) {
      return new Promise(function (resolve, reject) {
        function fallback() {
          var url = URL.createObjectURL(file), image = document.createElement('img');
          image.onload = function () {
            try {
              var result = pixels(image, image.naturalWidth, image.naturalHeight);
              URL.revokeObjectURL(url); resolve(result);
            } catch (e) { URL.revokeObjectURL(url); reject(e); }
          };
          image.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Could not decode ' + file.name + '.')); };
          image.src = url;
        }
        if (typeof createImageBitmap === 'function') {
          createImageBitmap(file).then(function (bitmap) {
            try { resolve(pixels(bitmap, bitmap.width, bitmap.height)); }
            catch (e) { reject(e); }
          }).catch(reject);
        } else { fallback(); }
      });
    }
    return Promise.all(files.map(function (file) {
      return Promise.all([readBytes(file), inspect(file)]).then(function (parts) {
        var bytes = new Uint8Array(parts[0]), hash = 2166136261;
        for (var i = 0; i < bytes.length; i += 1) {
          hash ^= bytes[i]; hash = Math.imul(hash, 16777619) >>> 0;
        }
        return {name: file.name, size: file.size, hash: hash.toString(16),
          exactHash: hash.toString(16), bits: parts[1].bits,
          width: parts[1].width, height: parts[1].height, exact: '', near: []};
      });
    })).then(function (items) {
      var groups = [], nearPairs = [];
      items.forEach(function (item) {
        var group = null;
        groups.forEach(function (candidate) {
          if (candidate.hash === item.exactHash) group = candidate;
        });
        if (!group) {
          group = {hash: item.exactHash, id: 'E' + (groups.length + 1), items: []};
          groups.push(group);
        }
        group.items.push(item); item.exact = group.id;
      });
      for (var i = 0; i < items.length; i += 1) {
        for (var j = i + 1; j < items.length; j += 1) {
          if (items[i].exactHash === items[j].exactHash) continue;
          var distance = 0;
          for (var b = 0; b < 64; b += 1) if (items[i].bits[b] !== items[j].bits[b]) distance += 1;
          if (distance <= threshold) {
            nearPairs.push({a: items[i], b: items[j], distance: distance});
            items[i].near.push(items[j].name + ' (' + distance + ')');
            items[j].near.push(items[i].name + ' (' + distance + ')');
          }
        }
      }
      values.photoSummary = items.length + ' photo(s); ' + groups.length + ' exact-byte group(s); ' + nearPairs.length + ' perceptual review pair(s).';
      values.photoReport = items.map(function (item, index) {
        return (index + 1) + '. ' + item.name + ' — ' + item.size + ' bytes, ' + item.width + '×' + item.height +
          ' px; exact group ' + item.exact + '; perceptual candidates: ' + (item.near.length ? item.near.join(', ') : 'none');
      }).join('\n') + '\n\nSafe cleanup list: review one candidate from each exact or perceptual group before deleting anything. Keep originals until you have confirmed the choice.';
      return format(TEMPLATE, values);
    });"""


BATCH2_TOOLS = [
    t("photo-dedup-storage-triage", "📷 Photo Dedup & Storage Triage",
      "Compare locally selected photos by exact bytes and an 8×8 perceptual hash, then export a review-only cleanup list.",
      "Productivity & Lifestyle",
      [f("photos", "Local photos (choose one or more)", kind="file", wide=True),
       f("threshold", "Perceptual review threshold (0–64 bits)", 6, "number", min=0, max=64),
       f("action", "Cleanup approach", "review", "select", options=[["review", "Make a review list only"], ["keep-one", "Identify one keeper per group"]])],
      "PHOTO DEDUP & STORAGE TRIAGE\n{photoSummary}\n{photoReport}\nCleanup approach: {actionLabel}\nNo files were changed or deleted. Perceptual matches are review candidates, not confirmed duplicates.",
      build=PHOTO_BUILD,
      note="Photos are processed locally in this browser and are not uploaded. Perceptual similarity can have false positives; review every candidate and keep originals until you confirm."),

    t("caregiver-appointment-day-planner", "🫂 Caregiver Appointment Day Planner",
      "Coordinate appointments, travel time, medication reminders, and questions into one caregiver day plan.",
      "Health & Fitness",
      [f("date", "Appointment date", "2026-12-24", "date"),
       f("appointments", "Time | Appointment | Location | Travel minutes | Notes", "09:00 | GP appointment | Clinic | 20 | Bring records\n14:00 | Pharmacy | Local pharmacy | 10 | Collect prescription", "textarea", True),
       f("transport", "Transport plan", "car", "select", options=[["car", "Car"], ["public", "Public transport"], ["walking", "Walking"], ["other", "Other / arranged"]]),
       f("medication", "Medication instructions available", "yes", "select", options=[["yes", "Yes — follow the prescriber’s instructions"], ["no", "No — add a question for the clinician"]]),
       f("questions", "Questions for the clinician or pharmacist", "What should we watch for afterwards?\nWho should we contact with concerns?", "textarea", True)],
      "CAREGIVER APPOINTMENT DAY PLAN\nDate: {dateText}\nTransport: {transportLabel}\n{schedule}\nTotal listed travel: {travelTotal} minutes\nMedication: {medicationNote}\nQuestions to take:\n{questionList}\nLeave a buffer for delays and confirm the appointment details with the provider.",
      prepare=r"""    var dateText = dateValue(values.date, 'Appointment date'), rows = records(values.appointments, 'appointment', 5), schedule = [], total = 0;
    rows.forEach(function (p, i) {
      timeValue(p[0], 'Appointment time on row ' + (i + 1));
      var travel = numberRaw(p[3], 'Travel minutes on row ' + (i + 1), 0, true, 240);
      if (!p[1] || !p[2]) throw new Error('Row ' + (i + 1) + ': appointment and location are required.');
      total += travel;
      schedule.push((i + 1) + '. ' + p[0] + ' — ' + p[1] + ' at ' + p[2] + ' (travel ' + travel + ' min)' + (p[4] ? '; ' + p[4] : ''));
    });
    schedule.sort();
    values.dateText = dateText; values.schedule = schedule.join('\n'); values.travelTotal = total;
    values.medicationNote = values.medication === 'yes' ? 'Bring the prescribed medicines and follow the prescriber’s instructions; do not change doses from this plan.' : 'Add a medication question to the appointment; do not start, stop, or change a medicine from this plan.';
    values.questionList = numbered(values.questions);""",
      note="Planning aid only; not medical advice. Follow your clinician’s or pharmacist’s instructions and seek urgent help for severe or worsening symptoms."),

    t("health-record-export-checklist", "🗂️ Health Record Export Checklist",
      "Organise requested health records by provider, date, format, and inclusion before an appointment.",
      "Health & Fitness",
      [f("appointmentDate", "Appointment date", "2026-12-24", "date"),
       f("records", "Record | Provider | Record date | Format | Included", "Blood test summary | GP surgery | 2026-12-01 | PDF | yes\nMedication list | Pharmacy | 2026-12-20 | Paper | yes", "textarea", True),
       f("exportFormat", "Preferred export format", "pdf", "select", options=[["pdf", "PDF"], ["paper", "Printed paper"], ["both", "Both if available"]]),
       f("questions", "Records or questions still to request", "Latest referral letter\nAllergy and medication review", "textarea", True)],
      "HEALTH RECORD EXPORT CHECKLIST\nAppointment: {appointmentDate}\nPreferred format: {exportFormatLabel}\n{recordList}\nMissing or to request:\n{questionList}\nCheck names, dates, and formats with the provider before relying on an export.",
      prepare=r"""    values.appointmentDate = dateValue(values.appointmentDate, 'Appointment date');
    var rows = records(values.records, 'record', 5), missing = [];
    values.recordList = rows.map(function (p, i) {
      if (p[2]) dateValue(p[2], 'Record date on row ' + (i + 1));
      if (!p[0] || !p[1] || !p[3]) missing.push('Row ' + (i + 1) + ' needs a record, provider, and format.');
      if (p[4].toLowerCase() !== 'yes') missing.push('Row ' + (i + 1) + ' is not marked included.');
      return (i + 1) + '. ' + p[0] + ' — ' + p[1] + ' · ' + (p[2] || 'date unknown') + ' · ' + p[3] + ' · included: ' + (p[4] || 'unknown');
    }).join('\n');
    values.questionList = numbered(values.questions) + (missing.length ? '\nChecklist flags: ' + missing.join(' ') : '\nAll listed records are marked included; still confirm the export with the provider.');""",
      note="Planning aid only; not medical advice. Do not include passwords or unnecessary sensitive details. Ask the provider how to obtain and share records securely."),

    t("cold-snap-home-readiness", "❄️ Cold Snap Home Readiness",
      "Plan heating, pipe checks, and vulnerable-neighbour contacts for a cold spell using local official guidance.",
      "Survival & Emergency Readiness",
      [f("location", "Home or area", "Luton"),
       f("temperature", "Forecast low (°C)", -2, "number", min=-40, max=40),
       f("pipes", "Pipe or area | Risk | Action", "Loft pipe | exposed | Insulate if safe\nOutside tap | vulnerable | Follow local guidance", "textarea", True),
       f("neighbours", "Neighbour or contact | Check needed", "Next-door neighbour | Check heating and supplies\nRelative | Check medicine and transport", "textarea", True),
       f("contacts", "Official and emergency contacts", "Local council: check current cold-weather advice\nEmergency: 999 if someone is in immediate danger", "textarea", True)],
      "COLD SNAP HOME READINESS — {location}\nForecast low: {temperature}°C\nPipe and property checks:\n{pipeList}\nNeighbour checks:\n{neighbourList}\nContacts and official updates:\n{contactList}\nPriority: {priority}\nFollow local utility, council, and emergency guidance; do not use unsafe heating or enter floodwater.",
      prepare=r"""    var low = num(values, 'temperature', 'Forecast low', -40, false, 40), pipeRows = records(values.pipes, 'pipe check', 3), neighbourRows = records(values.neighbours, 'neighbour check', 2);
    values.pipeList = numbered(values.pipes); values.neighbourList = neighbourRows.map(function (p, i) { return (i + 1) + '. ' + p[0] + ' — ' + (p[1] || 'check needed'); }).join('\n');
    values.contactList = numbered(values.contacts);
    if (low <= -5) values.priority = 'Check heating, vulnerable people, and official advice before the coldest period; arrange help early.';
    else if (low <= 0) values.priority = 'Review exposed pipes and heating now, and confirm who can help if power or heating fails.';
    else values.priority = 'Keep the readiness checks current and monitor the local forecast and official advice.';""",
      note="General preparedness only. Follow local emergency and utility guidance; this tool does not provide heating, plumbing, or medical advice."),

    t("pollen-allergy-day-planner", "🌼 Pollen Allergy Day Planner",
      "Plan outdoor timing, ventilation, protection, and appointment questions around a user-selected pollen level.",
      "Health & Fitness",
      [f("date", "Day to plan", "2026-12-24", "date"),
       f("pollenLevel", "Pollen level", "moderate", "select", options=[["low", "Low"], ["moderate", "Moderate"], ["high", "High"], ["unknown", "Unknown — check local forecast"]]),
       f("outdoorMinutes", "Outdoor time planned (minutes)", 30, "number", min=0, max=720),
       f("ventilation", "Ventilation plan", "window", "select", options=[["window", "Open a window briefly"], ["closed", "Keep windows closed"], ["extractor", "Use extractor ventilation"], ["unknown", "Check the local guidance"]]),
       f("protection", "Protection and comfort plan", "Sunglasses and a hat if comfortable\nClean hands and change clothes after outdoors", "textarea", True),
       f("questions", "Questions for a clinician or pharmacist", "Which medicine is suitable for me?\nWhat should I do if symptoms worsen?", "textarea", True)],
      "POLLEN ALLERGY DAY PLAN — {dateText}\nPollen: {pollenLevelLabel}; outdoor time: {outdoorMinutes} min\nVentilation: {ventilationLabel}\nTiming plan: {timing}\nProtection and comfort:\n{protectionList}\nQuestions to take:\n{questionList}\nGeneral planning only; not medical advice.",
      prepare=r"""    values.dateText = dateValue(values.date, 'Day to plan');
    var outdoor = num(values, 'outdoorMinutes', 'Outdoor time', 0, false, 720);
    if (values.pollenLevel === 'high') values.timing = 'Choose the quietest suitable time, shorten outdoor exposure if needed, and keep an easy route indoors.';
    else if (values.pollenLevel === 'unknown') values.timing = 'Check the local pollen forecast before choosing a time; keep the plan flexible.';
    else values.timing = 'Split outdoor time into shorter periods if comfortable and keep the ventilation plan under review.';
    values.protectionList = numbered(values.protection); values.questionList = numbered(values.questions);""",
      note="General planning only; not medical advice or a pollen forecast. Follow local forecast and clinician/pharmacist guidance; seek help for severe or worsening symptoms."),

    t("accessible-recreation-planner", "♿ Accessible Recreation Planner",
      "Check venue access, equipment, companion needs, and questions before a recreation visit.",
      "Accessibility & Assistive Tools",
      [f("venue", "Venue or activity", "Community leisure centre"),
       f("activity", "Activity", "swimming", "select", options=[["swimming", "Swimming"], ["class", "Class or workshop"], ["outdoors", "Outdoor activity"], ["other", "Other"]]),
       f("needs", "Access needs", "Step-free route\nAccessible changing room\nQuiet rest area", "textarea", True),
       f("equipment", "Equipment or support", "own", "select", options=[["own", "Bring my own equipment"], ["hire", "Hire or borrow equipment"], ["support", "Support person / carer"], ["unknown", "Not decided yet"]]),
       f("questions", "Questions to confirm with the venue", "Step-free access and accessible toilet\nEquipment availability and companion policy", "textarea", True)],
      "ACCESSIBLE RECREATION PLAN — {venue}\nActivity: {activityLabel}; equipment/support: {equipmentLabel}\nConfirm with the venue:\n{needList}\nQuestions:\n{questionList}\nPlan: {plan}\nVerify access and arrangements directly; this is not a claim about the venue.",
      prepare=r"""    values.needList = numbered(values.needs); values.questionList = numbered(values.questions);
    if (values.activity === 'swimming') values.plan = 'Confirm pool access, changing facilities, lane or session arrangements, and any equipment needs.';
    else if (values.activity === 'class') values.plan = 'Confirm class access, instructor support, equipment, and a quiet way to ask questions.';
    else values.plan = 'Confirm the route, facilities, equipment, and companion arrangements before booking.';"""),

    t("quiet-space-finder", "🫧 Quiet Space Finder",
      "Build a private shortlist of quiet places from your own notes and rank them against sensory needs.",
      "Accessibility & Assistive Tools",
      [f("area", "Area or town", "Luton"),
       f("needs", "Sensory needs", "Low noise\nLow glare\nStep-free access", "textarea", True),
       f("places", "Place | Area | Noise | Lighting | Access notes", "Library quiet room | Town centre | low | low | step-free\nCommunity café | High street | medium | medium | accessible entrance", "textarea", True),
       f("visitTime", "Preferred visit time", "10:00", "time")],
      "QUIET SPACE SHORTLIST — {area}\nPreferred time: {visitTime}\nSensory needs:\n{needList}\nRanked from your notes (low noise and lighting score best):\n{ranked}\nThis is a user-entered shortlist, not a live map or location search. Confirm noise, lighting, access, and opening arrangements before visiting.",
      prepare=r"""    timeValue(values.visitTime, 'Preferred visit time'); values.needList = numbered(values.needs);
    var rows = records(values.places, 'place', 5), scored = [];
    rows.forEach(function (p, i) {
      var noise = p[2].toLowerCase(), lighting = p[3].toLowerCase();
      if (['low', 'medium', 'high'].indexOf(noise) < 0 || ['low', 'medium', 'high'].indexOf(lighting) < 0) throw new Error('Row ' + (i + 1) + ': use low, medium, or high for noise and lighting.');
      scored.push({name: p[0], area: p[1], noise: noise, lighting: lighting, access: p[4], score: (noise === 'low' ? 0 : noise === 'medium' ? 1 : 2) + (lighting === 'low' ? 0 : lighting === 'medium' ? 1 : 2)});
    });
    scored.sort(function (a, b) { return a.score - b.score || a.name.localeCompare(b.name); });
    values.ranked = scored.map(function (p, i) { return (i + 1) + '. ' + p.name + ' (' + p.area + ') — noise ' + p.noise + ', lighting ' + p.lighting + '; access: ' + (p.access || 'not recorded'); }).join('\n');""",
      note="Uses only the places and details you enter. It does not locate you, fetch a map, or guarantee that a place is quiet."),

    t("false-friend-explorer", "🔁 False Friend Explorer",
      "Compare easily confused words across languages and record examples that need a fluent-speaker check.",
      "Writing & Language",
      [f("pair", "Language pair", "en-es", "select", options=[["en-es", "English ↔ Spanish"], ["en-fr", "English ↔ French"], ["en-de", "English ↔ German"], ["custom", "Custom / other pair"]]),
       f("entries", "Word or phrase | Meaning in language A | Meaning in language B | Why they differ | Example", "actual | current / real | current (Spanish) | related form, different emphasis | This is the actual result", "textarea", True),
       f("notes", "Verification notes", "Check with a fluent speaker or a current dictionary.", "textarea", True)],
      "FALSE FRIEND EXPLORER — {pairLabel}\n{comparison}\nVerification notes:\n{noteList}\nThese are user-entered comparisons, not a translation authority. Check context, register, and regional usage before using an entry.",
      prepare=r"""    var rows = records(values.entries, 'false-friend entry', 5);
    values.comparison = rows.map(function (p, i) {
      if (!p[0] || !p[1] || !p[2]) throw new Error('Row ' + (i + 1) + ': word and both meanings are required.');
      return (i + 1) + '. ' + p[0] + '\n   Language A: ' + p[1] + '\n   Language B: ' + p[2] + '\n   Difference: ' + (p[3] || 'not recorded') + (p[4] ? '\n   Example: ' + p[4] : '');
    }).join('\n'); values.noteList = numbered(values.notes);""",
      note="A planning and comparison aid, not a translation service. Verify meanings and usage with a fluent speaker or a reliable current reference."),

    t("pronoun-context-trainer", "🗨️ Pronoun Context Trainer",
      "Practise choosing respectful pronouns from context and record the reasoning behind each answer.",
      "Writing & Language",
      [f("mode", "Practice mode", "practice", "select", options=[["practice", "Practice questions"], ["review", "Review answers and reasoning"]]),
       f("entries", "Context | Chosen pronouns | Sentence with blank | Correct choice | Explanation", "Maya is writing her own introduction | she/her | ___ finished the draft. | she | Use the pronouns Maya states.", "textarea", True)],
      "PRONOUN CONTEXT TRAINER — {modeLabel}\nQuestions:\n{questions}\nAnswer key and reasoning:\n{answers}\nUse people’s stated pronouns and context; do not treat this as a test of anyone’s identity.",
      prepare=r"""    var rows = records(values.entries, 'practice item', 5), questions = [], answers = [];
    rows.forEach(function (p, i) {
      if (!p[0] || !p[1] || !p[2] || !p[3]) throw new Error('Row ' + (i + 1) + ': context, pronouns, sentence, and correct choice are required.');
      questions.push((i + 1) + '. ' + p[0] + '\n   ' + p[2]);
      answers.push((i + 1) + '. ' + p[3] + ' — ' + (p[4] || 'review the stated context and pronouns.'));
    });
    values.questions = questions.join('\n'); values.answers = answers.join('\n');""",
      note="Educational practice only. Respect each person’s stated pronouns and preferences; context and relationship matter."),

    t("homophone-context-quiz", "🔤 Homophone Context Quiz",
      "Practise choosing between similar-sounding words from context and review the explanation.",
      "Writing & Language",
      [f("entries", "Passage with blank | Correct word | Alternative | Explanation", "We ___ the meeting to Tuesday. | moved | mood | moved means changed the time.", "textarea", True)],
      "HOMOPHONE CONTEXT QUIZ\nQuestions:\n{questions}\nAnswer key:\n{answers}\nChoose the word that fits the meaning and grammar of the whole sentence.",
      prepare=r"""    var rows = records(values.entries, 'quiz item', 4), questions = [], answers = [];
    rows.forEach(function (p, i) {
      if (!p[0] || !p[1]) throw new Error('Row ' + (i + 1) + ': passage and correct word are required.');
      questions.push((i + 1) + '. ' + p[0] + (p[2] ? '  (compare: ' + p[2] + ')' : ''));
      answers.push((i + 1) + '. ' + p[1] + ' — ' + (p[3] || 'check the meaning and grammar.'));
    });
    values.questions = questions.join('\n'); values.answers = answers.join('\n');""",
      note="Educational practice only; use your own examples and check the intended meaning."),

    t("etymology-timeline", "🕰️ Etymology Timeline",
      "Arrange user-sourced word origins and meaning changes on a timeline with evidence flags.",
      "Writing & Language",
      [f("words", "Word | Year or approximate year | Origin language | Meaning change | Source", "example | 1600 | French | borrowed into English | Your source or reference", "textarea", True),
       f("referenceDate", "Reference date (optional)", "", "date")],
      required=["words"],
      template="ETYMOLOGY TIMELINE\nReference: {reference}\n{timeline}\nEvidence check: {issues}\nDates and origins are only as reliable as the sources you enter; approximate dates should be labelled as such.",
      prepare=r"""    var reference = values.referenceDate ? dateValue(values.referenceDate, 'Reference date') : todayISO(), rows = records(values.words, 'word entry', 5), timed = [], issues = [];
    rows.forEach(function (p, i) {
      var year = numberRaw(p[1], 'Year on row ' + (i + 1), -3000, true, 2100);
      if (!p[0] || !p[2] || !p[3]) issues.push('Row ' + (i + 1) + ' is missing a word, origin, or meaning change.');
      if (!p[4]) issues.push('Row ' + (i + 1) + ' has no source.');
      timed.push({word: p[0], year: year, origin: p[2], change: p[3], source: p[4]});
    });
    timed.sort(function (a, b) { return a.year - b.year || a.word.localeCompare(b.word); });
    values.reference = reference;
    values.timeline = timed.map(function (p) { return p.year + ' — ' + p.word + ' · ' + p.origin + ' · ' + p.change + (p.source ? ' · Source: ' + p.source : ''); }).join('\n');
    values.issues = issues.length ? issues.join(' ') : 'Every entry has a source and the required fields.';"""),

    t("sign-language-glossary-builder", "🤟 Sign Language Glossary Builder",
      "Build a reviewed glossary of signs, context, and regional variation with a clear notation trail.",
      "Accessibility & Assistive Tools",
      [f("entries", "Term | Sign notation or video reference | Region | Context | Reviewer", "welcome | Your notation or video reference | UK | Greeting or introduction | A qualified reviewer", "textarea", True),
       f("reviewStatus", "Review status", "needs-review", "select", options=[["needs-review", "Needs a qualified reviewer"], ["reviewed", "Reviewed by a qualified signer"], ["regional-check", "Regional variation still to check"]]),
       f("notes", "Variation and usage notes", "Record regional variation and the context in which the sign is used.", "textarea", True)],
      "SIGN LANGUAGE GLOSSARY\nStatus: {reviewStatusLabel}\n{entries}\nVariation and usage notes:\n{noteList}\nNotation or a video reference is not a substitute for a qualified signer. Confirm regional variation and context before publishing.",
      prepare=r"""    var rows = records(values.entries, 'glossary entry', 5);
    values.entries = rows.map(function (p, i) {
      if (!p[0] || !p[1]) throw new Error('Row ' + (i + 1) + ': term and sign notation or reference are required.');
      return (i + 1) + '. ' + p[0] + ' — ' + p[1] + ' · Region: ' + (p[2] || 'not recorded') + ' · Context: ' + (p[3] || 'not recorded') + ' · Reviewer: ' + (p[4] || 'not recorded');
    }).join('\n'); values.noteList = numbered(values.notes);""",
      note="Educational glossary aid only. Do not rely on text notation for communication; confirm signs with a qualified signer and the relevant Deaf community."),

    t("dialect-variation-explorer", "🗣️ Dialect Variation Explorer",
      "Compare regional vocabulary, grammar, and pronunciation in a sourced, user-entered variation table.",
      "Writing & Language",
      [f("varietyA", "Variety A", "Northern English"),
       f("varietyB", "Variety B", "Southern English"),
       f("entries", "Term or feature | Variety A form | Variety B form | Example | Source or question", "example term | Variety A form | Variety B form | Example sentence | Source or question to verify", "textarea", True)],
      "DIALECT VARIATION EXPLORER\nA: {varietyA} · B: {varietyB}\n{comparison}\nUse this as a comparison worksheet, not a claim that any variety is correct or incorrect. Verify regional variation with speakers and sources.",
      prepare=r"""    var rows = records(values.entries, 'variation entry', 5);
    values.comparison = rows.map(function (p, i) {
      if (!p[0] || !p[1] || !p[2]) throw new Error('Row ' + (i + 1) + ': feature and both forms are required.');
      return (i + 1) + '. ' + p[0] + '\n   ' + values.varietyA + ': ' + p[1] + '\n   ' + values.varietyB + ': ' + p[2] + (p[3] ? '\n   Example: ' + p[3] : '') + (p[4] ? '\n   Source/question: ' + p[4] : '');
    }).join('\n');""",
      note="Comparison aid only. Dialects and accents vary within regions; verify with speakers and reliable sources."),

    t("minimal-pairs-trainer", "🎧 Minimal Pairs Trainer",
      "Practise similar-sounding word contrasts in context with a text-based answer key.",
      "Writing & Language",
      [f("pairs", "Target word | Contrasting word | Context sentence | Correct choice | Sound note", "ship | sheep | We saw a ___ at sea. | ship | Compare the vowel and final sound.", "textarea", True)],
      "MINIMAL PAIRS TRAINER\nQuestions:\n{questions}\nAnswer key and sound notes:\n{answers}\nText practice only; listen to a qualified teacher or audio reference for pronunciation feedback.",
      prepare=r"""    var rows = records(values.pairs, 'pair', 5), questions = [], answers = [];
    rows.forEach(function (p, i) {
      if (!p[0] || !p[1] || !p[2] || !p[3]) throw new Error('Row ' + (i + 1) + ': both words, context, and correct choice are required.');
      questions.push((i + 1) + '. ' + p[2] + '  (choose: ' + p[0] + ' / ' + p[1] + ')');
      answers.push((i + 1) + '. ' + p[3] + ' — ' + (p[4] || 'compare the sounds and context.'));
    });
    values.questions = questions.join('\n'); values.answers = answers.join('\n');""",
      note="Educational text practice only; this tool does not provide speech recognition or pronunciation assessment."),

    t("code-switching-context-planner", "🌐 Code-Switching Context Planner",
      "Plan when to use each language or variety for a setting, audience, and message purpose.",
      "Writing & Language",
      [f("setting", "Setting and audience", "Neighbourhood community meeting"),
       f("entries", "Message purpose | Language or variety | Reason | Example | Review note", "Explain the event | Plain local English | Shared audience | Event details and time | Check accessibility", "textarea", True),
       f("review", "Review questions", "Who needs which language or variety?\nHow will I check understanding?", "textarea", True)],
      "CODE-SWITCHING CONTEXT PLAN — {setting}\n{plan}\nReview questions:\n{reviewList}\nChoose language and variety for the audience and purpose; do not assume one variety is more correct than another.",
      prepare=r"""    var rows = records(values.entries, 'context entry', 5);
    values.plan = rows.map(function (p, i) {
      if (!p[0] || !p[1] || !p[2]) throw new Error('Row ' + (i + 1) + ': purpose, language/variety, and reason are required.');
      return (i + 1) + '. Purpose: ' + p[0] + ' · Use: ' + p[1] + ' · Reason: ' + p[2] + (p[3] ? ' · Example: ' + p[3] : '') + (p[4] ? ' · Review: ' + p[4] : '');
    }).join('\n'); values.reviewList = numbered(values.review);""",
      note="Communication planning aid only. Respect speakers’ identities and preferences; verify the needs of your audience."),

    t("content-warning-generator", "⚠️ Content Warning Generator",
      "Suggest clear, specific content warnings and placement for sensitive creative content.",
      "Writing & Language",
      [f("contentType", "Content type", "story", "select", options=[["story", "Story or article"], ["video", "Video or audio"], ["image", "Image or artwork"], ["other", "Other"]]),
       f("warnings", "Sensitive element | Suggested wording | Placement | Intensity", "Graphic violence | Contains graphic violence | Before the main content | high", "textarea", True),
       f("audience", "Audience and context", "General adult audience\nSensitive material is fictional", "textarea", True)],
      "CONTENT WARNING DRAFT — {contentTypeLabel}\nAudience/context:\n{audienceList}\nWarning labels and placement:\n{warningList}\nReview: {review}\nWarnings help people make an informed choice; they do not make harmful content safe or appropriate for every audience.",
      prepare=r"""    var rows = records(values.warnings, 'warning', 4), labels = [];
    rows.forEach(function (p, i) {
      if (!p[0] || !p[1]) throw new Error('Row ' + (i + 1) + ': sensitive element and suggested wording are required.');
      labels.push((i + 1) + '. ' + p[1] + ' — placement: ' + (p[2] || 'before the content') + '; intensity: ' + (p[3] || 'not recorded'));
    });
    values.audienceList = numbered(values.audience); values.warningList = labels.join('\n');
    values.review = labels.length ? 'Check that each warning is specific, visible before the content, and understandable to the intended audience.' : 'Add at least one warning or explicitly mark the content as not requiring one.';""",
      note="Drafting aid only. Warnings are not a guarantee of safety; consider the audience, context, and applicable community guidelines."),

    t("audience-adaptation-lab", "🎯 Audience Adaptation Lab",
      "Compare audience-specific rewrites while keeping the original message and meaning checks visible.",
      "Writing & Language",
      [f("message", "Original message", "The meeting has moved to Tuesday at 10:00 in the main hall.", "textarea", True),
       f("audiences", "Audience | Goal | Constraints", "New volunteers | Understand the change | Include date, time, and place\nRegular members | Confirm the update | Keep it short", "textarea", True),
       f("rewrites", "Audience | Rewrite", "New volunteers | The meeting is now on Tuesday at 10:00 in the main hall.\nRegular members | Meeting update: Tuesday, 10:00, main hall.", "textarea", True)],
      "AUDIENCE ADAPTATION LAB\nOriginal message:\n{original}\nAudience adaptations:\n{adaptations}\nMeaning check: {check}\nKeep the original visible and check that every adaptation preserves the facts, tone, and intended action.",
      prepare=r"""    var audiences = records(values.audiences, 'audience', 3), rewrites = records(values.rewrites, 'rewrite', 2), byAudience = {};
    rewrites.forEach(function (p) { byAudience[p[0].toLowerCase()] = p[1]; });
    values.original = values.message;
    values.adaptations = audiences.map(function (p, i) {
      if (!p[0] || !p[1]) throw new Error('Audience row ' + (i + 1) + ': audience and goal are required.');
      var rewrite = byAudience[p[0].toLowerCase()];
      if (!rewrite) throw new Error('Add a rewrite for audience ' + p[0] + '.');
      return p[0] + ' — Goal: ' + p[1] + (p[2] ? '; constraints: ' + p[2] : '') + '\nRewrite: ' + rewrite;
    }).join('\n\n');
    values.check = 'Compare names, dates, times, places, requests, and tone in every rewrite with the original.';""",
      note="A structured rewriting workspace, not an automatic translator or meaning guarantee. Review every adaptation with the original beside it."),

    t("reader-response-question-journal", "📖 Reader Response & Question Journal",
      "Record reactions, questions, and connections while reading—not reading progress.",
      "Reading & Learning",
      [f("book", "Book, essay, or text", "The reader’s current text"),
       f("entries", "Date | Reaction | Question | Connection | Next step", "2026-12-20 | The opening changed how I read the ending | Why does the narrator withhold the reason? | Connects to my own experience of uncertainty | Revisit after the next chapter", "textarea", True)],
      "READER RESPONSE & QUESTION JOURNAL\nText: {book}\n{entries}\n{summary}\nThis journal records response and questions, not pages read or a reading score.",
      prepare=r"""    var rows = records(values.entries, 'journal entry', 5), questions = 0;
    rows.forEach(function (p, i) { dateValue(p[0], 'Date on row ' + (i + 1)); if (p[2]) questions += 1; });
    values.entries = rows.map(function (p, i) { return (i + 1) + '. ' + p[0] + ' — Reaction: ' + (p[1] || 'not recorded') + ' · Question: ' + (p[2] || 'not recorded') + ' · Connection: ' + (p[3] || 'not recorded') + ' · Next step: ' + (p[4] || 'not recorded'); }).join('\n');
    values.summary = rows.length + ' response entr' + (rows.length === 1 ? 'y' : 'ies') + '; ' + questions + ' question(s) recorded.';"""),

    t("dialogue-accent-guide", "🎭 Dialogue Accent Guide",
      "Compare accent and speech-pattern choices for fictional dialogue without relying on stereotypes.",
      "Writing & Language",
      [f("character", "Character or scene", "A fictional shopkeeper in a market"),
       f("entries", "Character or voice | Accent or speech pattern | Example line | Avoid-stereotype note | Reviewer", "Shopkeeper | Regional rhythm, not a caricature | “Come in and take your time.” | Avoid exaggerated spelling | A reader from the community", "textarea", True),
       f("review", "Review checklist", "Check that the dialogue is understandable\nCheck that the character is not reduced to an accent", "textarea", True)],
      "DIALOGUE ACCENT GUIDE — {character}\n{guide}\nReview checklist:\n{reviewList}\nAccent and speech patterns are creative choices; prioritise character, clarity, and respect over caricature.",
      prepare=r"""    var rows = records(values.entries, 'dialogue entry', 5);
    values.guide = rows.map(function (p, i) {
      if (!p[0] || !p[1] || !p[2]) throw new Error('Row ' + (i + 1) + ': voice, speech pattern, and example line are required.');
      return (i + 1) + '. ' + p[0] + ' — ' + p[1] + '\n   Line: ' + p[2] + (p[3] ? '\n   Avoid stereotype: ' + p[3] : '') + (p[4] ? '\n   Reviewer: ' + p[4] : '');
    }).join('\n'); values.reviewList = numbered(values.review);""",
      note="Creative writing aid only. Avoid mocking accents or treating a community’s speech as a stereotype; seek feedback from people familiar with the context."),

    t("print-proofing-simulator", "🖨️ Print Proofing Simulator",
      "Estimate colour, greyscale, and fine-detail reproduction risks before ordering a physical print proof.",
      "Interactive Art & Living Worlds",
      [f("elements", "Element | Colour hex | Fine detail | Print concern", "Background | #f4f1de | large flat area | banding\nFine lines | #2563eb | 1 px lines | possible loss", "textarea", True),
       f("paper", "Paper or print process", "uncoated", "select", options=[["uncoated", "Uncoated paper"], ["coated", "Coated paper"], ["newsprint", "Newsprint"], ["other", "Other process"]]),
       f("finish", "Finish or viewing condition", "matte", "select", options=[["matte", "Matte finish"], ["gloss", "Gloss finish"], ["unknown", "Not decided"]]),
       f("questions", "Questions for the printer", "Can you supply a physical proof?\nWhich colour profile should I use?", "textarea", True)],
      "PRINT PROOFING ESTIMATE — {paperLabel}; {finishLabel}\n{elements}\nQuestions for the printer:\n{questionList}\nScreen estimates only: colour management, paper, ink, and printing vary. Order a physical proof before final production.",
      prepare=r"""    var rows = records(values.elements, 'print element', 4), report = [];
    rows.forEach(function (p, i) {
      if (!/^#[0-9a-fA-F]{6}$/.test(p[1])) throw new Error('Row ' + (i + 1) + ': colour must use #RRGGBB.');
      var r = parseInt(p[1].slice(1, 3), 16) / 255, g = parseInt(p[1].slice(3, 5), 16) / 255, b = parseInt(p[1].slice(5, 7), 16) / 255;
      var grey = Math.round((r * .299 + g * .587 + b * .114) * 100), k = 1 - Math.max(r, g, b), c = 0, m = 0, y = 0;
      if (k < 1) { c = (1 - r - k) / (1 - k); m = (1 - g - k) / (1 - k); y = (1 - b - k) / (1 - k); }
      report.push((i + 1) + '. ' + p[0] + ' — ' + p[1] + ' · approximate greyscale ' + grey + '% · CMYK estimate ' + Math.round(c * 100) + '/' + Math.round(m * 100) + '/' + Math.round(y * 100) + '/' + Math.round(k * 100) + ' · detail: ' + (p[2] || 'not recorded') + (p[3] ? ' · concern: ' + p[3] : ''));
    });
    values.elements = report.join('\n'); values.questionList = numbered(values.questions);""",
      note="Screen-based estimates, not a colour-managed proof. Paper, ink, printer, and viewing conditions can change the result; request a physical proof."),
]

assert len(BATCH2_TOOLS) == 20
assert len({tool['slug'] for tool in BATCH2_TOOLS}) == 20
