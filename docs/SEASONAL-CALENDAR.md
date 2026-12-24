# Annual seasonal homepage calendar

`seasonal-calendar.json` is the source of truth for recurring seasonal windows. Dates use `MM-DDTHH:mm` and `visitor-local` time; they recur each year without a backend, accounts, cookies, or stored visitor data. `seasonal.js` reads this file and fails closed if it cannot load.

## Current events

- Santa's playful tracker: Christmas Eve, 17:00 through midnight in the visitor's local time. The route is illustrative/simulated, not live tracking. A local midnight countdown, playful journey-stage text, and links to gift-budget, dinner-planning, family-bingo, and Christmas-hub pages make the seasonal feature useful as well as decorative.
- Christmas Day: 00:00 through midnight local time. A contained festive color treatment keeps the tool catalogue and user theme controls intact.

For a safe visual check, open the homepage with `?season=christmas`; this preview does not change the calendar or persist state. Remove the query to return to normal behavior. Before each holiday, verify the dates, links, reduced-motion behavior, mobile layout, and the production cache/version for `seasonal.js`. Seasonal markup is present but hidden by default, so the feature remains unavailable if its script or calendar fails.

## Adding annual events

Add an event object with a unique `id`, title, annual local `start` and exclusive `end`, `surface`, and description. Keep presentation-specific behavior in the seasonal controller and styles; do not turn this into a backend unless shared editorial scheduling or live data is genuinely needed. A real live tracker would need a reputable data provider, licensing, availability and privacy review; do not imply this simulation provides actual Santa telemetry.

The calendar and site are static assets on GitHub Pages. It is configuration-driven but **not a server-side backend**. Changes take effect with the next site deployment.
