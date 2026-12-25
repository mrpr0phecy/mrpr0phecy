/* Annual seasonal front-door: event dates live in seasonal-calendar.json. */
(async () => {
  'use strict';
  const root = document.documentElement;
  const feature = document.querySelector('[data-seasonal-tracker]');
  const preview = new URLSearchParams(location.search).get('season') === 'christmas';
  try {
    const response = await fetch('seasonal-calendar.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('calendar unavailable');
    const calendar = await response.json();
    const now = new Date();
    const parse = value => {
      const [date, time = '00:00'] = value.split('T');
      const [month, day] = date.split('-').map(Number);
      const [hour, minute] = time.split(':').map(Number);
      return new Date(now.getFullYear(), month - 1, day, hour, minute);
    };
    const active = id => {
      const event = calendar.events.find(item => item.id === id);
      return event && now >= parse(event.start) && now < parse(event.end);
    };
    const santaActive = active('santa-evening') || preview;
    const christmasActive = active('christmas-day') || preview;
    if (santaActive || christmasActive) {
      await new Promise((resolve, reject) => {
        const style = document.createElement('link');
        style.rel = 'stylesheet';
        style.href = 'seasonal.css?v=2';
        style.onload = resolve;
        style.onerror = reject;
        document.head.append(style);
      });
    }
    if (santaActive) {
      if (feature) feature.hidden = false;
      root.dataset.season = 'christmas-eve';
      const progress = document.querySelector('[data-santa-progress]');
      const status = document.querySelector('[data-santa-status]');
      const clock = document.querySelector('[data-santa-clock]');
      const route = document.querySelector('[data-santa-route]');
      const tick = () => {
        const start = parse(calendar.events.find(item => item.id === 'santa-evening').start).getTime();
        const end = parse(calendar.events.find(item => item.id === 'santa-evening').end).getTime();
        const pct = preview ? 42 : Math.max(0, Math.min(100, (Date.now() - start) / (end - start) * 100));
        if (progress) progress.style.setProperty('--journey', `${pct}%`);
        if (route) route.style.setProperty('--journey', `${pct}%`);
        const stage = pct < 15 ? 'Sleigh prep at the North Pole' : pct < 42 ? 'Taking off into the winter sky' : pct < 78 ? 'Spreading cheer along the way' : 'Final festive deliveries';
        if (status) status.textContent = preview ? `Preview · ${stage} · playful simulation` : `${stage} · festive progress ${Math.round(pct)}%`;
        if (clock) {
          const remaining = Math.max(0, end - Date.now());
          const hours = Math.floor(remaining / 3600000);
          const minutes = Math.floor((remaining % 3600000) / 60000);
          clock.textContent = preview ? 'Preview mode · seasonal countdown hidden' : `Midnight countdown: ${hours}h ${minutes}m`;
        }
      };
      tick();
      window.setInterval(tick, 60000);
    }
    if (active('christmas-day') || preview) root.dataset.season = 'christmas-day';
  } catch (error) {
    // Fail closed: a missing calendar must never leave a seasonal panel exposed.
    if (feature) feature.hidden = true;
  }
})();
