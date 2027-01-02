"""Distinct optional what-if paths for the twenty fear and wilderness guide cards.

Each case is a learning prompt, not a risk score or an automatic safety verdict.
Sources are linked by the parent guide; local professional instructions take priority.
"""
SCENARIOS = {
 'spider-fear-distance-ladder': [
  ('I only want to read a word', 'That is enough for today. Read a neutral sentence if you choose, then return to your ordinary activity; no image or animal encounter is required.'),
  ('A spider is inside my home', 'Keep distance. If identification or venom risk is uncertain, follow local wildlife advice; ask someone equipped and willing for help rather than handling it yourself.'),
  ('I keep avoiding whole rooms', 'Write the impact on daily life, not a bravery target. A qualified clinician can help plan gradual, tailored work if you want support.')],
 'flight-fear-journey-script': [
  ('I have not booked yet', 'List one practical airline or accessibility question and one alternative journey option. A decision is easier when practical unknowns are separated from feared predictions.'),
  ('I am waiting at the gate', 'Check the real boarding information once. Choose a short activity and a specific support request; follow staff instructions if the schedule changes.'),
  ('I cannot take a necessary flight', 'Ask a clinician about tailored CBT-based support; do not use an unplanned flight as a test of whether you can tolerate fear.')],
 'heights-safe-ground-plan': [
  ('I am beside a real drop', 'Step back to stable ground, obey barriers and ask for help if dizzy. Do not try a fear exercise near a fall hazard.'),
  ('I am safely indoors', 'If you wish, describe a height in words while seated; stop or choose another activity at any time.'),
  ('My work requires heights', 'Request a formal risk assessment, approved fall protection and a safe alternative. This card cannot certify a site or replace occupational training.')],
 'needle-visit-communication-plan': [
  ('I have fainted before', 'Tell the clinician before the procedure, request to lie down if appropriate and ask when you can safely stand. Do not hide fainting history.'),
  ('I need to fast', 'Follow the procedure-specific fasting rules. Ask the clinical team before eating, drinking or changing prescribed medicines.'),
  ('I cannot get necessary care', 'Tell your care team the fear is blocking treatment; ask what accommodations and professional support can be arranged.')],
 'public-speaking-small-rehearsal': [
  ('I have one day to prepare', 'Write a one-sentence opening, two key points and a closing request. Practise the first sentence once rather than trying to memorise every word.'),
  ('I lose my place mid-talk', 'Pause, look at your cue card, restate the main point and move on. A pause is not proof the audience judged you.'),
  ('A talk is optional', 'Decide whether it serves your own goal; choosing not to volunteer is different from being unable to speak when it matters.')],
 'enclosed-space-choice-card': [
  ('A normal lift is available', 'Locate its exit and accessible alternative. You may ask staff for support or choose another route; do not lock yourself in to practise.'),
  ('An alarm sounds or access is blocked', 'Follow posted emergency instructions and staff direction. Do not use this tool as a reason to remain in danger.'),
  ('No accessible alternative exists', 'Ask site staff for an accessible route or assistance. Fear support cannot substitute for the venue providing safe access.')],
 'crowd-anxiety-access-plan': [
  ('I expect a busy event', 'Find the event accessibility information, a break point and a buddy role. Plan one purpose for attending rather than monitoring all reactions.'),
  ('The crowd is physically unsafe', 'Follow steward or emergency directions and move away from a crush or blocked exit. Real crowd hazards are not exposure exercises.'),
  ('I leave earlier than planned', 'Note whether you met any useful purpose and what change would help next time; avoid treating a shorter visit as failure.')],
 'storm-fear-facts-and-shelter': [
  ('Thunder is audible outdoors', 'Go immediately to a substantial building or enclosed hard-topped vehicle with windows up. Do not stop for an anxiety exercise.'),
  ('I am sheltered but checking repeatedly', 'Choose one official alert channel and a practical recheck time; redirect attention while waiting at least 30 minutes after the last thunder.'),
  ('An evacuation is ordered', 'Follow local officials immediately. This guide cannot judge whether your shelter remains safe during other hazards.')],
 'darkness-evening-comfort-routine': [
  ('The route to the bathroom is dark', 'Use a night light or torch and clear obstacles. Never walk in darkness to prove you can tolerate it.'),
  ('I keep repeating security checks', 'Make one ordinary safety check, then consider talking to a clinician about the repeating loop if it disrupts sleep.'),
  ('I feel unsafe for a concrete reason', 'Address the real security issue through appropriate people or emergency services, not a relaxation exercise.')],
 'germ-worry-hygiene-boundary': [
  ('I just used the toilet', 'Wash hands following public-health advice, then stop at the end of that normal wash; no card can certify complete sterility.'),
  ('I have a clinical infection-control rule', 'Follow your clinician’s or workplace’s specific protocol. A generic suggestion must not override it.'),
  ('I wash until my skin is damaged', 'Seek healthcare support; tell them about the distress, skin injury and repeated routine. Do not invent a self-directed exposure target.')],
 'wilderness-trip-ten-essentials': [
  ('The forecast worsens before departure', 'Re-check local alerts and trail status; shorten, postpone or choose another route. Your packed kit does not make severe weather safe.'),
  ('A group member is slower than expected', 'Keep the group together and apply the pre-agreed turnaround time; leave someone outside the group informed of changed plans when possible.'),
  ('A critical kit system is missing', 'Replace it or postpone. A phone alone does not replace navigation, insulation, water or emergency shelter.')],
 'wilderness-lost-stop-assess': [
  ('I recognise a known safe trail behind me', 'If there are no injuries or hazards and you can positively identify the trail, cautious retracing may be possible; otherwise stop and seek rescue advice.'),
  ('I do not know where I am', 'Stop, protect from exposure, gather last verified position and call local emergency services. Do not chase guesses about where a road might be.'),
  ('There is immediate danger here', 'Move only far enough to reach safer ground, note the change in position, then tell rescuers where you moved and why.')],
 'wilderness-shelter-site-selector': [
  ('The only flat ground is a dry riverbed', 'Reject the riverbed: distant rain can cause flooding. Look for higher, stable ground away from dead limbs and other falling hazards.'),
  ('Clothing is wet and wind is rising', 'Seek safe shelter, change to dry layers if possible and insulate from the ground. Watch for confusion or loss of coordination and call for help.'),
  ('I have matches but there is a fire ban', 'Do not light a fire. Use carried insulation and shelter; tell rescuers what you need. Fire restrictions exist for life safety.')],
 'wilderness-water-treatment-choice': [
  ('Water is clear but untreated', 'It may still carry germs. If chemically safe, boil at a rolling boil for 1 minute, or 3 minutes above 6,500 ft; cool before use.'),
  ('There may be farm or industrial runoff', 'Do not rely on boiling, filtering or disinfection to remove unknown chemicals. Find a different safe source or seek help.'),
  ('I have only a portable filter', 'Read its label: many filters do not remove viruses. Filter and then disinfect using the product instructions when boiling is unavailable.')],
 'wilderness-cold-wet-response': [
  ('My companion is confused and shivering', 'Call emergency services for suspected hypothermia. Move gently to dry shelter, replace wet layers, insulate underneath and monitor breathing.'),
  ('A person is drowsy and cannot swallow safely', 'Do not give drinks or food. Call emergency services, keep them sheltered and follow dispatcher instructions.'),
  ('We are cold but alert', 'Stop before worsening: add dry layers and ground insulation, seek shelter, shorten the trip and watch for poor coordination or confusion.')],
 'wilderness-heat-illness-triage': [
  ('A hiker is confused after exertion in heat', 'Treat as a heat-stroke emergency: call emergency services and cool rapidly with available cool water and airflow while waiting.'),
  ('Someone is dizzy but fully alert', 'Stop activity, move into cooler shade, cool skin and offer sips of water if they can swallow. Get medical assessment; escalate if symptoms worsen.'),
  ('The group has run low on water', 'Stop exertion, seek shade and a safe return or rescue plan. Do not gamble on an unverified source or a fixed water-ration formula.')],
 'wilderness-lightning-shelter-decision': [
  ('I hear thunder near a ridge', 'Head immediately for a substantial building or enclosed hard-topped vehicle. Get off high ground while moving to shelter; no outside location is safe.'),
  ('I have only a tent', 'A tent is not lightning shelter. Avoid ridges, isolated trees, water and conductive features as last-resort risk reductions while seeking real shelter.'),
  ('The storm has just passed', 'Stay in safe shelter at least 30 minutes after the last thunder. Update your route and forecast before resuming.')],
 'wilderness-rescue-contact-signal': [
  ('I can make an emergency call', 'Give precise location and last known point, injuries, party details and callback number. Follow dispatcher instructions and stay put unless unsafe.'),
  ('My phone has no signal', 'Use a carried satellite beacon if available; otherwise remain findable, use whistle/bright gear and conserve power while following your trip plan.'),
  ('I can see rescuers nearby', 'Signal visibly or audibly from a safe place. Do not run across hazardous terrain or into helicopter landing operations.')],
 'wilderness-river-flood-stop': [
  ('The stream looks shallow but fast', 'Do not enter swift or uncertain water. Turn back or use an established safe alternative; avoid improvised rope techniques.'),
  ('Water rises in a dry wash', 'Move immediately to higher ground away from the channel. Flash flooding may come from rain far upstream.'),
  ('A trail is submerged', 'Do not step into opaque floodwater to test depth. Report your location, re-route on known safe ground or call rescue if trapped.')],
 'wilderness-wildlife-distance-plan': [
  ('I see a bear ahead', 'Do not approach or run. Speak steadily and back away slowly, giving the animal space; use current park- and species-specific guidance.'),
  ('Food is stored in my tent', 'Check and follow local food and scented-item storage rules before camping; move attractants as directed without approaching an animal.'),
  ('The animal behaves aggressively', 'Get to safety and call local authorities or emergency services; this generic guide cannot prescribe a species-specific response.')],
}
