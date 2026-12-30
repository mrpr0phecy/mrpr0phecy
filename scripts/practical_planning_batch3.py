"""Definitions for the third twenty practical, local-first planning cards."""
from __future__ import annotations

import os
import runpy

_helpers = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "practical_planning_batch2.py"))
f = _helpers["f"]
t = _helpers["t"]


WEBHOOK_BUILD = r"""    var payload = values.payload;
    try { JSON.parse(payload); }
    catch (e) { throw new Error('Payload must be valid JSON.'); }
    if (!values.secret) throw new Error('A local signing secret is required.');
    if (!window.crypto || !window.crypto.subtle) throw new Error('Web Crypto is unavailable in this browser; no signature was created.');
    var encoder = new TextEncoder();
    return window.crypto.subtle.importKey('raw', encoder.encode(values.secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign'])
      .then(function (key) { return window.crypto.subtle.sign('HMAC', key, encoder.encode(payload)); })
      .then(function (signature) {
        var bytes = new Uint8Array(signature), hex = '';
        for (var i = 0; i < bytes.length; i += 1) hex += bytes[i].toString(16).padStart(2, '0');
        values.signature = hex;
        values.payloadSummary = 'Valid JSON; ' + payload.length + ' characters; not sent anywhere.';
        if (values.scenario === 'retry') values.retryPlan = 'Simulate a retry after 1 second, then 2 seconds; cap attempts and preserve the same signature for the identical payload.';
        else if (values.scenario === 'failure') values.retryPlan = 'Simulate a non-retryable failure: inspect the payload, signature, and endpoint response before changing anything.';
        else values.retryPlan = 'Simulate a successful response; no retry is needed.';
        return format(TEMPLATE, values);
      });"""


BATCH3_TOOLS = [
    t("design-token-exporter", "🎨 Design Token Exporter",
      "Export consistent colour, spacing, typography, and other design tokens as CSS, SCSS, or JSON.",
      "Interactive Art & Living Worlds",
      [f("tokens", "Name | Value | Type | Description", "color.primary | #ffd700 | color | Primary action\nspace.md | 8px | spacing | Base spacing\nfont.body | Inter | font | Body typeface", "textarea", True),
       f("format", "Export format", "css", "select", options=[["css", "CSS custom properties"], ["scss", "SCSS variables"], ["json", "JSON tokens"]])],
      "DESIGN TOKENS — {formatLabel}\n{tokenOutput}\nIssues: {issueList}\nReview names and values before using the export in a design system.",
      prepare=r"""    var rows = records(values.tokens, 'token', 4), seen = {}, issues = [], json = {}, output = [];
    rows.forEach(function (p, i) {
      if (!/^[a-z][a-z0-9-]*$/.test(p[0])) issues.push('Row ' + (i + 1) + ': token names use lowercase letters, numbers, and hyphens.');
      if (seen[p[0]]) issues.push('Row ' + (i + 1) + ': duplicate token ' + p[0] + '.');
      seen[p[0]] = true;
      if (!p[1]) issues.push('Row ' + (i + 1) + ': value is required.');
      json[p[0]] = {value: p[1], type: p[2], description: p[3]};
      if (values.format === 'css') output.push('--' + p[0] + ': ' + p[1] + ';');
      else if (values.format === 'scss') output.push('$' + p[0] + ': ' + p[1] + ';');
    });
    values.tokenOutput = values.format === 'json' ? JSON.stringify(json, null, 2) : output.join('\n');
    values.issueList = issues.length ? issues.join(' ') : 'No duplicate names or missing values found.';"""),

    t("font-pairing-readability-preview", "🔤 Font Pairing & Readability Preview",
      "Compare font choices with contrast, size, line-height, and estimated line-length checks.",
      "Interactive Art & Living Worlds",
      [f("headingFont", "Heading typeface", "Inter"),
       f("bodyFont", "Body typeface", "Inter"),
       f("bodySize", "Body size (px)", 16, "number", min=8, max=72),
       f("lineHeight", "Line height", 1.5, "number", min=1, max=3),
       f("containerWidth", "Content width (px)", 800, "number", min=200, max=2400),
       f("foreground", "Text colour (#RRGGBB)", "#e6faff"),
       f("background", "Background colour (#RRGGBB)", "#0a0f14")],
      "FONT PAIRING & READABILITY PREVIEW\nHeading: {headingFont} · body: {bodyFont}\nBody: {bodySize} px / {lineHeight} line height · container {containerWidth} px\nContrast estimate: {contrast}:1\nEstimated characters per line: {characters}\nAdvice: {advice}\nScreen estimates only; test the actual typefaces and content in the browser.",
      prepare=r"""    var size = num(values, 'bodySize', 'Body size', 8, false, 72), leading = num(values, 'lineHeight', 'Line height', 1, false, 3), width = num(values, 'containerWidth', 'Content width', 200, false, 2400);
    function rgb(hex) { if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error('Colours must use #RRGGBB.'); return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16) / 255; }); }
    function lum(hex) { return rgb(hex).map(function (v) { return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function (sum, v, i) { return sum + v * [.2126, .7152, .0722][i]; }, 0); }
    var a = lum(values.foreground), b = lum(values.background), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), characters = Math.max(1, Math.floor(width / (size * .52)));
    values.contrast = ratio.toFixed(2); values.characters = characters;
    if (ratio < 4.5) values.advice = 'Increase text/background contrast before treating this pairing as readable.';
    else if (characters > 90) values.advice = 'Consider a narrower measure or larger body text for comfortable reading.';
    else values.advice = 'Contrast and estimated measure pass the basic planning checks; review the real fonts.';""",
      note="Readability estimates are heuristic, not a substitute for testing with people or a full accessibility audit."),

    t("iconography-consistency-checker", "🔲 Iconography Consistency Checker",
      "Check icon stroke, size, grid, and style consistency before handing off a set.",
      "Interactive Art & Living Worlds",
      [f("icons", "Name | Stroke | Size | Grid | Style | Purpose", "home | 2 | 24 | 24 | outline | Navigation\nsearch | 2 | 24 | 24 | outline | Search\nclose | 3 | 20 | 20 | filled | Action", "textarea", True)],
      "ICONOGRAPHY CONSISTENCY CHECK\n{report}\nIssues: {issues}\nChoose one grid/stroke system and document deliberate exceptions before export.",
      prepare=r"""    var rows = records(values.icons, 'icon', 6), strokeCounts = {}, sizeCounts = {}, gridCounts = {}, styleCounts = {};
    rows.forEach(function (p) {
      var stroke = numberRaw(p[1], 'Stroke for ' + p[0], .5, false, 8), size = numberRaw(p[2], 'Size for ' + p[0], 8, true, 128), grid = numberRaw(p[3], 'Grid for ' + p[0], 8, true, 128);
      strokeCounts[stroke] = (strokeCounts[stroke] || 0) + 1; sizeCounts[size] = (sizeCounts[size] || 0) + 1; gridCounts[grid] = (gridCounts[grid] || 0) + 1; styleCounts[p[4]] = (styleCounts[p[4]] || 0) + 1;
    });
    function common(obj) { var keys = Object.keys(obj); keys.sort(function (a, b) { return obj[b] - obj[a]; }); return keys[0]; }
    var stroke = common(strokeCounts), size = common(sizeCounts), grid = common(gridCounts), style = common(styleCounts), issues = [];
    values.report = rows.map(function (p, i) {
      var flags = [];
      if (Number(p[1]) !== Number(stroke)) flags.push('stroke differs from ' + stroke);
      if (Number(p[2]) !== Number(size)) flags.push('size differs from ' + size);
      if (Number(p[3]) !== Number(grid)) flags.push('grid differs from ' + grid);
      if (p[4] !== style) flags.push('style differs from ' + style);
      if (flags.length) issues.push('Row ' + (i + 1) + ': ' + flags.join(', ') + '.');
      return (i + 1) + '. ' + p[0] + ' — ' + p[1] + ' px stroke, ' + p[2] + ' px in a ' + p[3] + ' grid, ' + p[4] + '; ' + p[5];
    }).join('\n');
    values.issues = issues.length ? issues.join(' ') : 'The set uses one consistent planning profile.';"""),

    t("layout-density-tester", "📐 Layout Density Tester",
      "Estimate column widths, line lengths, and vertical density for a responsive layout.",
      "Interactive Art & Living Worlds",
      [f("viewport", "Viewport width (px)", 1440, "number", min=200, max=5000),
       f("columns", "Columns", 4, "number", min=1, max=12),
       f("gap", "Gap (px)", 24, "number", min=0, max=200),
       f("padding", "Page padding (px)", 32, "number", min=0, max=300),
       f("bodySize", "Body size (px)", 16, "number", min=8, max=72),
       f("lineHeight", "Line height", 1.5, "number", min=1, max=3),
       f("contentRows", "Section | Approximate characters", "Hero | 120\nFeatures | 80\nFooter | 40", "textarea", True)],
      "LAYOUT DENSITY ESTIMATE\nViewport: {viewport} px · columns: {columns} · gap: {gap} px · padding: {padding} px\nContent width: {contentWidth} px · column width: {columnWidth} px\nEstimated characters/line: {characters} · estimated height: {height} px\n{rows}\nEstimates only; actual wrapping depends on the font, content, and browser.",
      prepare=r"""    var viewport = num(values, 'viewport', 'Viewport', 200, false, 5000), columns = num(values, 'columns', 'Columns', 1, true, 12), gap = num(values, 'gap', 'Gap', 0, false, 200), padding = num(values, 'padding', 'Padding', 0, false, 300), size = num(values, 'bodySize', 'Body size', 8, false, 72), leading = num(values, 'lineHeight', 'Line height', 1, false, 3);
    var contentWidth = viewport - padding * 2, columnWidth = (contentWidth - gap * (columns - 1)) / columns;
    if (contentWidth <= 0 || columnWidth <= 0) throw new Error('Padding, gap, and columns leave no usable column width.');
    var characters = Math.max(1, Math.floor(columnWidth / (size * .52))), height = 0, rows = records(values.contentRows, 'content section', 2).map(function (p, i) {
      var length = numberRaw(p[1], 'Character count on row ' + (i + 1), 0, true, 100000), lines = Math.max(1, Math.ceil(length / characters)), sectionHeight = lines * size * leading;
      height += sectionHeight + gap; return p[0] + ': ' + length + ' characters → about ' + lines + ' line(s), ' + Math.round(sectionHeight) + ' px';
    });
    values.contentWidth = Math.round(contentWidth); values.columnWidth = columnWidth.toFixed(1); values.characters = characters; values.height = Math.round(height); values.rows = rows.join('\n');"""),

    t("print-css-preview", "🖨️ Print CSS Preview",
      "Inspect print-specific CSS and estimate the printable area before testing a physical proof.",
      "Interactive Art & Living Worlds",
      [f("css", "Stylesheet or print rules", "@media print {\n  body { margin: 0; }\n  .no-print { display: none; }\n}", "textarea", True),
       f("pageWidth", "Page width (mm)", 210, "number", min=50, max=1000),
       f("pageHeight", "Page height (mm)", 297, "number", min=50, max=1000),
       f("margin", "Margin (mm)", 15, "number", min=0, max=100)],
      "PRINT CSS PREVIEW\nPage: {pageWidth}×{pageHeight} mm · margin: {margin} mm\nPrintable area estimate: {area} mm²\nDetected print rules: {ruleCount}\n{cssOutput}\nChecklist: {checklist}\nBrowser print rendering varies; use the browser preview and a physical proof.",
      prepare=r"""    var width = num(values, 'pageWidth', 'Page width', 50, false, 1000), height = num(values, 'pageHeight', 'Page height', 50, false, 1000), margin = num(values, 'margin', 'Margin', 0, false, 100);
    if (width - margin * 2 <= 0 || height - margin * 2 <= 0) throw new Error('Margins leave no printable area.');
    var match = values.css.match(/@media\s+print\s*\{([\s\S]*?)\}/), issues = [], rules = 0;
    if (!match) issues.push('No @media print block was detected.');
    else {
      rules = (match[1].match(/\{/g) || []).length;
      if (!/@page/.test(values.css)) issues.push('Consider an @page rule for margins or page size.');
      if (/position\s*:\s*fixed/.test(match[1])) issues.push('Fixed positioning can repeat or clip in print.');
      if (/overflow\s*:\s*hidden/.test(match[1])) issues.push('Hidden overflow may clip printed content.');
      if (/!important/.test(match[1])) issues.push('Review !important rules in print.');
    }
    values.area = Math.round((width - margin * 2) * (height - margin * 2)); values.ruleCount = rules; values.cssOutput = match ? match[0] : values.css;
    values.checklist = issues.length ? issues.join(' ') : 'No common print-clipping patterns detected; still inspect every page.';""",
      note="A stylesheet inspection and estimate, not a browser print renderer or colour proof."),

    t("email-accessibility-audit", "✉️ Email Accessibility Audit",
      "Check email alt text, headings, links, plain-text alternatives, and dark-mode fallbacks locally.",
      "Accessibility & Assistive Tools",
      [f("html", "Email HTML", "<h1>Newsletter</h1>\n<img src=\"hero.png\">\n<a href=\"/newsletter\">Read more</a>", "textarea", True),
       f("textVersion", "Plain-text version", "Newsletter\nRead more: /newsletter", "textarea", True),
       f("darkMode", "Dark-mode fallback supplied", "no", "select", options=[["yes", "Yes"], ["no", "No / not checked"]])],
      "EMAIL ACCESSIBILITY AUDIT\nImages: {imageCount} · missing alt text: {missingAlt}\nHeadings: {headingCount} · links: {linkCount} · empty links: {emptyLinks}\nPlain-text characters: {textLength} · dark-mode fallback: {darkModeLabel}\nFindings: {findings}\nThis is a heuristic audit; test with email clients and assistive technology.",
      prepare=r"""    var html = values.html, images = html.match(/\x3Cimg\b[^>]*>/gi) || [], missingAlt = images.filter(function (tag) { return !/\balt\s*=/i.test(tag); }).length, headings = html.match(/<h[1-6]\b/gi) || [], links = html.match(/<a\b[^>]*>/gi) || [], emptyLinks = (html.match(/<a\b[^>]*>\s*<\/a>/gi) || []).length, findings = [];
    if (missingAlt) findings.push('Add meaningful alt text or mark decorative images alt=\"\".');
    if (!headings.length) findings.push('Add a logical heading structure.');
    if (emptyLinks) findings.push('Remove or label empty links.');
    if (!values.textVersion.trim()) findings.push('Provide a plain-text alternative.');
    if (values.darkMode !== 'yes') findings.push('Check dark-mode colours and images with a real client.');
    values.imageCount = images.length; values.missingAlt = missingAlt; values.headingCount = headings.length; values.linkCount = links.length; values.emptyLinks = emptyLinks; values.textLength = values.textVersion.length; values.findings = findings.length ? findings.join(' ') : 'No basic issues detected; complete client testing.';""",
      note="Heuristic HTML checks only; they cannot verify every email client, screen reader, or dark-mode rendering."),

    t("design-critique-facilitator", "💬 Design Critique Facilitator",
      "Structure design feedback around goals, constraints, alternatives, and evidence.",
      "SaaS & Business Killers",
      [f("goal", "Design goal", "Make the next step clear"),
       f("constraints", "Constraints", "Must work on mobile\nNo new account required", "textarea", True),
       f("feedback", "Observation | Goal or constraint | Alternative | Evidence", "The primary action is below the fold | Next step should be visible | Move the action above the fold | Five of five test participants missed it", "textarea", True)],
      "DESIGN CRITIQUE — {goal}\nConstraints:\n{constraintList}\nObservations and alternatives:\n{critique}\nFacilitator close: {close}\nSeparate observations from preferences and record what evidence would change the decision.",
      prepare=r"""    var rows = records(values.feedback, 'critique', 4);
    values.constraintList = numbered(values.constraints);
    values.critique = rows.map(function (p, i) {
      if (!p[0] || !p[2]) throw new Error('Row ' + (i + 1) + ': observation and alternative are required.');
      return (i + 1) + '. Observation: ' + p[0] + '\n   Goal/constraint: ' + (p[1] || 'not recorded') + '\n   Alternative: ' + p[2] + (p[3] ? '\n   Evidence: ' + p[3] : '');
    }).join('\n');
    values.close = rows.length ? 'Choose one alternative to test, define the evidence you will collect, and set a review date.' : 'Add at least one observation.';"""),

    t("user-testing-script-generator", "🧪 User Testing Script Generator",
      "Turn a prototype into a moderated testing script with tasks, success checks, and debrief questions.",
      "SaaS & Business Killers",
      [f("prototype", "Prototype or feature", "Mobile checkout prototype"),
       f("participants", "Participants", 5, "number", min=1, max=100),
       f("tasks", "Task | Success criterion | Follow-up", "Find a delivery option | Participant chooses without help | What made the choice difficult?\nComplete checkout | Participant reaches confirmation | Where did you hesitate?", "textarea", True)],
      "USER TESTING SCRIPT — {prototype}\nPlanned participants: {participants}\nIntroduction: explain the purpose, confidentiality, and right to stop; obtain consent before recording.\nTasks:\n{taskList}\nDebrief: what was easy, what was confusing, and what would you change?\nDo not record participants without explicit consent.",
      prepare=r"""    var count = num(values, 'participants', 'Participants', 1, true, 100), rows = records(values.tasks, 'task', 3);
    values.taskList = rows.map(function (p, i) {
      if (!p[0] || !p[1]) throw new Error('Task row ' + (i + 1) + ': task and success criterion are required.');
      return (i + 1) + '. ' + p[0] + '\n   Success: ' + p[1] + (p[2] ? '\n   Follow-up: ' + p[2] : '');
    }).join('\n'); values.participants = count;""",
      note="Moderation guide only. Obtain consent before recording and avoid leading participants toward a preferred outcome."),

    t("information-architecture-mapper", "🗺️ Information Architecture Mapper",
      "Map content groups, navigation, and user journeys while flagging missing parents and cycles.",
      "SaaS & Business Killers",
      [f("groups", "Group | Parent | Label | Destination | User journey", "Products | Home | Products | /products | Browse products\nProduct detail | Products | Detail | /product | Choose a product\nAbout | Home | About | /about | Learn about us", "textarea", True)],
      "INFORMATION ARCHITECTURE MAP\n{groups}\nIssues: {issues}\nReview whether each journey has a clear entry point, destination, and way back.",
      prepare=r"""    var rows = records(values.groups, 'map entry', 5), names = {}, parents = {}, issues = [];
    rows.forEach(function (p) { if (p[0]) names[p[0]] = true; });
    rows.forEach(function (p, i) {
      if (!p[0] || !p[2]) issues.push('Row ' + (i + 1) + ': group and label are required.');
      if (p[1] && p[1] !== 'Home' && !names[p[1]]) issues.push('Row ' + (i + 1) + ': parent ' + p[1] + ' is not mapped.');
      parents[p[0]] = p[1];
    });
    Object.keys(parents).forEach(function (name) {
      var seen = {}, current = name;
      while (current && current !== 'Home') {
        if (seen[current]) { issues.push('Possible parent cycle involving ' + name + '.'); break; }
        seen[current] = true; current = parents[current];
      }
    });
    values.groups = rows.map(function (p, i) { return (i + 1) + '. ' + p[0] + ' (parent: ' + (p[1] || 'none') + ') — ' + p[2] + ' → ' + (p[3] || 'destination missing') + ' · Journey: ' + (p[4] || 'not recorded'); }).join('\n');
    values.issues = issues.length ? issues.join(' ') : 'No missing parents or cycles detected in this draft.';"""),

    t("content-inventory-planner", "🗂️ Content Inventory Planner",
      "Catalogue content owners, review dates, status, and retirement candidates.",
      "SaaS & Business Killers",
      [f("entries", "Content | Owner | Review date | Status | Retirement candidate", "Homepage | Marketing | 2026-12-01 | active | no\nOld landing page | Growth | 2027-01-15 | draft | yes", "textarea", True),
       f("referenceDate", "Reference date", "2026-12-23", "date")],
      "CONTENT INVENTORY — {reference}\n{entries}\nSummary: {summary}\nPrioritise overdue reviews and confirm retirement decisions with the owner.",
      prepare=r"""    var reference = dateValue(values.referenceDate, 'Reference date'), rows = records(values.entries, 'content item', 5), overdue = 0, upcoming = 0, issues = [];
    values.reference = reference;
    values.entries = rows.map(function (p, i) {
      var review = dateValue(p[2], 'Review date on row ' + (i + 1));
      if (!p[0] || !p[1]) issues.push('Row ' + (i + 1) + ': content and owner are required.');
      if (review < reference) overdue += 1; else upcoming += 1;
      return (i + 1) + '. ' + p[0] + ' — Owner: ' + (p[1] || 'missing') + ' · Review: ' + review + ' · Status: ' + (p[3] || 'not recorded') + ' · Retirement candidate: ' + (p[4] || 'not recorded');
    }).join('\n');
    values.summary = overdue + ' overdue and ' + upcoming + ' upcoming review(s)' + (issues.length ? '; ' + issues.join(' ') : '');"""),

    t("swot-canvas", "🧭 SWOT Canvas",
      "Structure strengths, weaknesses, opportunities, and threats into a practical strategy canvas.",
      "SaaS & Business Killers",
      [f("strengths", "Strengths", "Clear expertise\nResponsive support", "textarea", True),
       f("weaknesses", "Weaknesses", "Limited brand awareness\nSmall content library", "textarea", True),
       f("opportunities", "Opportunities", "Partner with local organisations\nPublish practical guides", "textarea", True),
       f("threats", "Threats", "Established competitors\nChanging search behaviour", "textarea", True)],
      "SWOT CANVAS\nSTRENGTHS\n{strengths}\nWEAKNESSES\n{weaknesses}\nOPPORTUNITIES\n{opportunities}\nTHREATS\n{threats}\nStrategy prompts: {prompts}\nUse evidence and owner review; this canvas does not make a strategic decision for you.",
      prepare=r"""    values.strengths = numbered(values.strengths); values.weaknesses = numbered(values.weaknesses); values.opportunities = numbered(values.opportunities); values.threats = numbered(values.threats);
    values.prompts = 'Use strengths to pursue opportunities; reduce weaknesses that block them; prepare responses to threats and reconsider options that depend on fragile assumptions.';"""),

    t("customer-interview-guide", "🗣️ Customer Interview Guide",
      "Prepare open-ended customer interviews with a consistent note and follow-up template.",
      "SaaS & Business Killers",
      [f("audience", "Audience", "Small-business owners"),
       f("objective", "Research objective", "Understand how they choose a supplier"),
       f("questions", "Question | Why ask | Follow-up", "Walk me through your last supplier decision. | Understand the actual process | What alternatives did you consider?", "textarea", True)],
      "CUSTOMER INTERVIEW GUIDE\nAudience: {audience}\nObjective: {objective}\nIntroduction: explain the purpose, confidentiality, and right to skip or stop.\nQuestions:\n{questionList}\nNotes: record exact words, context, and follow-ups; do not lead the participant.",
      prepare=r"""    var rows = records(values.questions, 'interview question', 3);
    values.questionList = rows.map(function (p, i) {
      if (!p[0]) throw new Error('Question row ' + (i + 1) + ' is empty.');
      return (i + 1) + '. ' + p[0] + (p[1] ? '\n   Why: ' + p[1] : '') + (p[2] ? '\n   Follow-up: ' + p[2] : '');
    }).join('\n');""",
      note="Research guide only. Obtain consent for recording and avoid collecting unnecessary personal or sensitive information."),

    t("market-research-notebook", "📓 Market Research Notebook",
      "Capture sources, hypotheses, evidence, confidence, and next steps for market research.",
      "SaaS & Business Killers",
      [f("entries", "Source | Date | Hypothesis | Evidence | Confidence | Next step", "Customer interview | 2026-12-01 | Buyers value fast setup | Two of three interviewees mentioned setup | medium | Test with five more", "textarea", True),
       f("referenceDate", "Reference date", "2026-12-23", "date")],
      "MARKET RESEARCH NOTEBOOK — {reference}\n{entries}\nSummary: {summary}\nKeep hypotheses separate from evidence and schedule the next check.",
      prepare=r"""    var reference = dateValue(values.referenceDate, 'Reference date'), rows = records(values.entries, 'research entry', 6), stale = 0;
    values.reference = reference;
    values.entries = rows.map(function (p, i) {
      var date = dateValue(p[1], 'Source date on row ' + (i + 1));
      if ((new Date(reference + 'T00:00:00Z') - new Date(date + 'T00:00:00Z')) / 86400000 > 365) stale += 1;
      if (!p[0] || !p[2]) throw new Error('Row ' + (i + 1) + ': source and hypothesis are required.');
      return (i + 1) + '. ' + p[0] + ' — ' + date + ' · Hypothesis: ' + p[2] + ' · Evidence: ' + (p[3] || 'not recorded') + ' · Confidence: ' + (p[4] || 'not recorded') + ' · Next: ' + (p[5] || 'not recorded');
    }).join('\n'); values.summary = rows.length + ' entr' + (rows.length === 1 ? 'y' : 'ies') + '; ' + stale + ' source(s) older than one year.';"""),

    t("competitor-tracker", "👀 Competitor Tracker",
      "Record competitor features, pricing, positioning, changes, and sources over time.",
      "SaaS & Business Killers",
      [f("entries", "Competitor | Feature | Pricing | Positioning | Change date | Source", "Example Co | Free trial | $0 for 14 days | Self-serve | 2026-12-01 | Your saved source", "textarea", True),
       f("referenceDate", "Reference date", "2026-12-23", "date")],
      "COMPETITOR TRACKER — {reference}\n{entries}\nSummary: {summary}\nVerify pricing and positioning with a current source before making decisions.",
      prepare=r"""    var reference = dateValue(values.referenceDate, 'Reference date'), rows = records(values.entries, 'competitor entry', 6), recent = 0, missing = 0;
    values.reference = reference;
    values.entries = rows.map(function (p, i) {
      var date = dateValue(p[4], 'Change date on row ' + (i + 1));
      if ((new Date(reference + 'T00:00:00Z') - new Date(date + 'T00:00:00Z')) / 86400000 <= 90) recent += 1;
      if (!p[5]) { missing += 1; }
      if (!p[0] || !p[1]) throw new Error('Row ' + (i + 1) + ': competitor and feature are required.');
      return (i + 1) + '. ' + p[0] + ' — ' + p[1] + ' · Pricing: ' + (p[2] || 'not recorded') + ' · Positioning: ' + (p[3] || 'not recorded') + ' · Changed: ' + date + ' · Source: ' + (p[5] || 'missing');
    }).join('\n'); values.summary = rows.length + ' entr' + (rows.length === 1 ? 'y' : 'ies') + '; ' + recent + ' change(s) in the last 90 days; ' + missing + ' missing source(s).';"""),

    t("customer-feedback-themes", "🧵 Customer Feedback Themes",
      "Cluster customer feedback into recurring themes with evidence counts and sentiment.",
      "SaaS & Business Killers",
      [f("entries", "Feedback | Theme | Sentiment | Evidence count | Quote", "Checkout was confusing | checkout | negative | 4 | I could not find delivery options", "textarea", True)],
      "CUSTOMER FEEDBACK THEMES\n{themes}\nSummary: {summary}\nTreat themes as a review aid, not a representative survey; retain the original evidence.",
      prepare=r"""    var rows = records(values.entries, 'feedback entry', 5), groups = {};
    rows.forEach(function (p, i) {
      var count = numberRaw(p[3], 'Evidence count on row ' + (i + 1), 0, true, 1000000);
      if (!p[0] || !p[1]) throw new Error('Row ' + (i + 1) + ': feedback and theme are required.');
      if (!groups[p[1]]) groups[p[1]] = {count: 0, sentiment: {}, quotes: []};
      groups[p[1]].count += count; groups[p[1]].sentiment[p[2] || 'unspecified'] = (groups[p[1]].sentiment[p[2] || 'unspecified'] || 0) + 1; if (p[4]) groups[p[1]].quotes.push(p[4]);
    });
    var names = Object.keys(groups).sort(function (a, b) { return groups[b].count - groups[a].count || a.localeCompare(b); });
    values.themes = names.map(function (name, i) { var g = groups[name]; return (i + 1) + '. ' + name + ' — evidence ' + g.count + ' · sentiment ' + JSON.stringify(g.sentiment) + (g.quotes.length ? '\n   Quote: ' + g.quotes[0] : ''); }).join('\n');
    values.summary = rows.length + ' feedback entr' + (rows.length === 1 ? 'y' : 'ies') + ' across ' + names.length + ' theme(s).';"""),

    t("nps-survey-analyzer", "📊 NPS Survey Analyzer",
      "Summarise 0–10 survey responses, calculate NPS, and retain comments for follow-up.",
      "SaaS & Business Killers",
      [f("responses", "Respondent | Score (0–10) | Comment", "A | 9 | Easy to use\nB | 4 | Need more help\nC | 10 | Would recommend", "textarea", True)],
      "NPS SURVEY ANALYSIS\nResponses: {count} · promoters: {promoters} · passives: {passives} · detractors: {detractors}\nNPS: {nps} · average score: {average}\n{comments}\nNPS is a summary, not proof of satisfaction or representativeness; review every comment.",
      prepare=r"""    var rows = records(values.responses, 'survey response', 3), promoters = 0, passives = 0, detractors = 0, total = 0, comments = [];
    rows.forEach(function (p, i) {
      var score = numberRaw(p[1], 'Score on row ' + (i + 1), 0, true, 10); total += score;
      if (score >= 9) promoters += 1; else if (score >= 7) passives += 1; else detractors += 1;
      if (p[2]) comments.push('• ' + p[0] + ' (' + score + '/10): ' + p[2]);
    });
    var nps = Math.round((promoters - detractors) / rows.length * 100);
    values.count = rows.length; values.promoters = promoters; values.passives = passives; values.detractors = detractors; values.nps = nps; values.average = (total / rows.length).toFixed(2); values.comments = comments.length ? comments.join('\n') : 'No comments supplied.';"""),

    t("user-research-repository", "🗄️ User Research Repository",
      "Store interview notes, artifacts, links, owners, and findings in a searchable local index.",
      "SaaS & Business Killers",
      [f("artifacts", "Artifact | Type | Owner | Date | Location | Findings", "Interview 01 | Interview notes | Sam | 2026-12-01 | Local folder/research-01 | Setup confusion", "textarea", True)],
      "USER RESEARCH REPOSITORY\n{artifacts}\nSummary: {summary}\nKeep sensitive notes secured and share only the artifacts you are authorised to share.",
      prepare=r"""    var rows = records(values.artifacts, 'research artifact', 6), missing = 0;
    values.artifacts = rows.map(function (p, i) {
      var date = dateValue(p[3], 'Artifact date on row ' + (i + 1));
      if (!p[0] || !p[1] || !p[2] || !p[4]) { missing += 1; }
      return (i + 1) + '. ' + p[0] + ' — ' + p[1] + ' · Owner: ' + (p[2] || 'missing') + ' · Date: ' + date + ' · Location: ' + (p[4] || 'missing') + ' · Findings: ' + (p[5] || 'not recorded');
    }).join('\n'); values.summary = rows.length + ' artifact(s); ' + missing + ' with missing metadata.';""",
      note="Local index only; it does not store files or upload research artifacts. Secure sensitive notes separately."),

    t("http-request-replayer", "🔁 HTTP Request Replayer",
      "Replay a saved request sequence against user-supplied mock responses and inspect status, timing, and failures offline.",
      "Algorithms & Computer Science",
      [f("requests", "Method | Path | Expected status | Mock status | Delay ms", "GET | /products | 200 | 200 | 20\nPOST | /products | 201 | 500 | 40", "textarea", True),
       f("scenario", "Failure scenario", "mixed", "select", options=[["mixed", "Use the mock statuses"], ["success", "Simulate all successes"], ["failure", "Simulate a failure"]])],
      "HTTP REQUEST REPLAY — OFFLINE MOCK\n{sequence}\nSimulated elapsed time: {elapsed} ms · failures: {failures}\nNext action: {nextAction}\nNo live request was sent and no real network timing was measured. Replace mock statuses with a controlled test harness for integration testing.",
      prepare=r"""    var rows = records(values.requests, 'request', 5), elapsed = 0, failures = 0, sequence = [];
    rows.forEach(function (p, i) {
      var method = p[0].toUpperCase();
      if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].indexOf(method) < 0) throw new Error('Row ' + (i + 1) + ': unsupported method.');
      if (p[1].charAt(0) !== '/') throw new Error('Row ' + (i + 1) + ': path must start with /.');
      var expected = numberRaw(p[2], 'Expected status on row ' + (i + 1), 100, true, 599), mock = numberRaw(p[3], 'Mock status on row ' + (i + 1), 100, true, 599), delay = numberRaw(p[4], 'Delay on row ' + (i + 1), 0, true, 60000);
      if (values.scenario === 'success') mock = 200; else if (values.scenario === 'failure' && i === rows.length - 1) mock = 500;
      elapsed += delay; if (mock >= 400) failures += 1;
      sequence.push((i + 1) + '. ' + method + ' ' + p[1] + ' — expected ' + expected + ', mock ' + mock + ', delay ' + delay + ' ms' + (mock >= 400 ? ' — FAILURE' : ''));
    });
    values.sequence = sequence.join('\n'); values.elapsed = elapsed; values.failures = failures; values.nextAction = failures ? 'Inspect the failed mock response and retry only with a controlled harness.' : 'Sequence completed in the offline simulation.';""",
      note="Offline simulator only. It does not send HTTP requests, contact an endpoint, or measure real network performance."),

    t("webhook-tester", "🪝 Webhook Tester",
      "Validate webhook JSON, generate a local HMAC signature, and inspect retry and failure scenarios without sending a request.",
      "Algorithms & Computer Science",
      [f("endpoint", "Endpoint label (not contacted)", "/webhook"),
       f("payload", "JSON payload", "{\"event\":\"order.created\",\"id\":123}", "textarea", True),
       f("secret", "Local signing secret", "local-test-secret"),
       f("scenario", "Response scenario", "success", "select", options=[["success", "Simulate success"], ["retry", "Simulate retryable failure"], ["failure", "Simulate non-retryable failure"]])],
      "WEBHOOK TEST — NOT SENT\nEndpoint label: {endpoint}\nPayload: {payloadSummary}\nHMAC-SHA256: {signature}\nScenario: {scenarioLabel}\nRetry plan: {retryPlan}\nVerify the endpoint and secret independently; never log real secrets in shared reports.",
      build=WEBHOOK_BUILD,
      note="No webhook is sent. The HMAC is generated locally from the exact payload string; use test secrets and keep real credentials out of exports."),

    t("graphql-explorer", "🔍 GraphQL Explorer",
      "Build and inspect a query against a locally entered schema with basic field validation.",
      "Algorithms & Computer Science",
      [f("schema", "GraphQL schema (SDL)", "type Query {\n  product(id: ID!): Product\n}\ntype Product {\n  id: ID!\n  name: String!\n  price: Float\n}", "textarea", True),
       f("query", "Query", "query { product(id: \"123\") { id name price } }", "textarea", True)],
      "GRAPHQL EXPLORER — LOCAL VALIDATION\nOperation: {operation}\nRoot field: {rootField}\nReturn type: {returnType}\nSelected fields: {selectedFields}\nSchema types: {typeCount}\nValidation: {validation}\nNo endpoint was called; this checks structure, not resolver behaviour or authorization.",
      prepare=r"""    var schema = values.schema, query = values.query, types = {}, typePattern = /type\s+(\w+)\s*\{([^}]*)\}/g, match;
    while ((match = typePattern.exec(schema))) {
      var fields = {}, fieldPattern = /^\s*(\w+)\s*(?:\([^)]*\))?\s*:\s*([^\s]+)/gm, field;
      while ((field = fieldPattern.exec(match[2]))) fields[field[1]] = field[2];
      types[match[1]] = fields;
    }
    var typeCount = Object.keys(types).length;
    if (!typeCount) throw new Error('No type definitions were found in the schema.');
    var bodyMatch = query.match(/(?:query\s*(?:\w+\s*)?)?\{([\s\S]*)\}/), body = bodyMatch ? bodyMatch[1] : query, rootMatch = body.match(/(\w+)\s*(?:\([^)]*\))?\s*\{([^}]*)\}/);
    if (!rootMatch) throw new Error('Could not find a root field with a selection set.');
    var rootField = rootMatch[1], returnType = types.Query && types.Query[rootField], selected = rootMatch[2].match(/\w+/g) || [], validation = [];
    if (!returnType) validation.push('Root field ' + rootField + ' is not present on Query.');
    else {
      var cleanType = returnType.replace(/[[!]/g, ''), selectedType = types[cleanType] || {};
      selected.forEach(function (field) { if (!selectedType[field]) validation.push('Field ' + field + ' is not present on ' + cleanType + '.'); });
    }
    values.operation = /query\s+(\w+)/.test(query) ? RegExp.$1 : 'anonymous'; values.rootField = rootField; values.returnType = returnType || 'unknown'; values.selectedFields = selected.join(', '); values.typeCount = typeCount; values.validation = validation.length ? validation.join(' ') : 'Basic root and nested field checks passed.';""",
      note="Basic local SDL/query inspection only. It does not execute queries, validate every GraphQL rule, or contact an endpoint."),
]

assert len(BATCH3_TOOLS) == 20
assert len({tool['slug'] for tool in BATCH3_TOOLS}) == 20
