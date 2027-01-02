(() => {
  const script = document.currentScript;
  const root = script?.closest('[data-civilization-tool]') || document.querySelector('[data-civilization-tool]');
  if (!root) return;
  const select = root.querySelector('select'), out = root.querySelector('[data-result]');
  const db = JSON.parse(root.dataset.entries);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const update = () => {
    const item = db[select.value];
    out.innerHTML = `<h3>${escape(item.title)}</h3><p>${escape(item.body)}</p><p class="evidence-note"><strong>Evidence note:</strong> ${escape(item.note)}</p>`;
  };
  select.addEventListener('change', update); update();
})();
