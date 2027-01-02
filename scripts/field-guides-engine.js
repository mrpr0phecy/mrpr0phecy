(() => {
  const root = document.currentScript?.closest('[data-field-guide]') || document.querySelector('[data-field-guide]');
  if (!root) return;
  const steps = JSON.parse(root.dataset.steps);
  const cases = JSON.parse(root.dataset.cases);
  const nav = root.querySelector('[data-nav]');
  const caseButtons = root.querySelector('[data-case-buttons]');
  const caseResult = root.querySelector('[data-case-result]');
  const stage = root.querySelector('[data-step]');
  const notes = root.querySelector('[data-notes]');
  const previous = root.querySelector('[data-prev]');
  const next = root.querySelector('[data-next]');
  let current = 0;
  const buttons = steps.map((step, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${index + 1}. ${step.title}`;
    button.addEventListener('click', () => show(index));
    nav.append(button);
    const label = document.createElement('label');
    const field = document.createElement('textarea');
    field.id = `${root.querySelector('h2').id}-note-${index}`;
    field.maxLength = 1000;
    field.placeholder = 'Optional: write a brief action or question';
    label.htmlFor = field.id;
    label.textContent = `${index + 1}. ${step.question}`;
    notes.append(label, field);
    return button;
  });
  function show(index) {
    current = index;
    stage.replaceChildren();
    const heading = document.createElement('h3');
    heading.textContent = `Step ${index + 1} of ${steps.length}: ${steps[index].title}`;
    const guidance = document.createElement('p');
    guidance.textContent = steps[index].guide;
    const prompt = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = 'Your choice: ';
    prompt.append(strong, document.createTextNode(steps[index].question));
    stage.append(heading, guidance, prompt);
    buttons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    previous.disabled = index === 0;
    next.disabled = index === steps.length - 1;
  }
  cases.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.choice;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      caseButtons.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false'));
      button.setAttribute('aria-pressed', 'true');
      caseResult.replaceChildren();
      const title = document.createElement('strong');
      title.textContent = item.choice;
      const text = document.createElement('p');
      text.textContent = item.response;
      caseResult.append(title, text);
    });
    caseButtons.append(button);
  });
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  root.querySelector('[data-reset]').addEventListener('click', () => {
    notes.querySelectorAll('textarea').forEach(field => { field.value = ''; });
    show(0);
  });
  root.querySelector('[data-print]').addEventListener('click', () => window.print());
  root.dataset.enhanced = 'true';
  show(0);
})();
