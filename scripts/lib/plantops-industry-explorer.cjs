const escape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

module.exports = function industryExplorer(pages) {
  const featured = [
    ['pharmaceutical', 'Pharma'], ['automotive', 'Automotive'], ['food-processing', 'Food processing'],
    ['renewable-energy', 'Renewables'], ['chemical', 'Chemicals'], ['mining', 'Mining'],
  ];
  const initial = pages.find(page => page.slug === 'pharmaceutical') || pages[0];
  const index = pages.indexOf(initial);
  const link = page => '/plantops360/industries/' + page.slug;
  const chips = page => page.assets.map(asset => `<span>${escape(asset)}</span>`).join('');
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
  const markup = `<aside class="po-ex" id="industry-explorer" aria-label="Explore maintenance software by industry">
    <div class="po-ex-top"><span><i aria-hidden="true"></i> INDUSTRY EXPLORER</span><b>20 sectors. One platform.</b></div>
    <div class="po-ex-intro"><h2>Your plant.<br><span>Your way of working.</span></h2><p>Find the maintenance workflow that fits.</p></div>
    <div class="po-ex-toolbar">
      <label for="po-ex-select" class="po-ex-sr">Choose an industry</label>
      <div class="po-ex-select-wrap"><select id="po-ex-select">${pages.map(page => `<option value="${escape(page.slug)}"${page === initial ? ' selected' : ''}>${escape(page.name)}</option>`).join('')}</select></div>
      <button type="button" id="po-ex-prev" aria-label="Previous industry">${arrow}</button>
      <button type="button" id="po-ex-next" aria-label="Next industry">${arrow}</button>
    </div>
    <div class="po-ex-stage" aria-hidden="true"><div class="po-ex-stage-label"><span>EQUIPMENT SPOTLIGHT</span><span id="po-ex-number">${String(index + 1).padStart(2, '0')} / 20</span></div><div id="po-ex-art">${initial.svg}</div><div class="po-ex-ground"></div></div>
    <div class="po-ex-info" aria-live="polite" aria-atomic="true"><span id="po-ex-group">${escape(initial.group)}</span><h3 id="po-ex-title">${escape(initial.name)}</h3><p id="po-ex-summary">${escape(initial.summary)}</p><div class="po-ex-chips" id="po-ex-chips">${chips(initial)}</div></div>
    <a class="po-ex-link" id="po-ex-link" href="${link(initial)}" target="_top"><span>Explore ${escape(initial.name)}</span>${arrow}</a>
    <div class="po-ex-quick"><span>QUICK PICKS</span><div>${featured.map(([slug, label]) => `<button type="button" data-po-industry="${slug}" aria-pressed="${slug === initial.slug}">${escape(label)}</button>`).join('')}</div></div>
    <div class="po-ex-progress" aria-hidden="true">${pages.map((page, i) => `<i${i === index ? ' class="on"' : ''}></i>`).join('')}</div>
  </aside>`;
  const json = JSON.stringify(pages).replace(/</g, '\\u003c');
  const runtime = `
(() => {
  const pages = ${json};
  const root = document.getElementById('industry-explorer');
  const select = document.getElementById('po-ex-select');
  const art = document.getElementById('po-ex-art');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let selected = pages.findIndex(page => page.slug === select.value);
  let entrance;
  function render(index) {
    selected = (index + pages.length) % pages.length;
    const page = pages[selected];
    select.value = page.slug;
    art.innerHTML = page.svg;
    document.getElementById('po-ex-group').textContent = page.group;
    document.getElementById('po-ex-title').textContent = page.name;
    document.getElementById('po-ex-summary').textContent = page.summary;
    document.getElementById('po-ex-number').textContent = String(selected + 1).padStart(2, '0') + ' / ' + pages.length;
    const chips = document.getElementById('po-ex-chips');
    chips.replaceChildren(...page.assets.map(asset => { const chip = document.createElement('span'); chip.textContent = asset; return chip; }));
    const link = document.getElementById('po-ex-link');
    link.href = '/plantops360/industries/' + page.slug;
    link.querySelector('span').textContent = 'Explore ' + page.name;
    root.querySelectorAll('[data-po-industry]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.poIndustry === page.slug)));
    root.querySelectorAll('.po-ex-progress i').forEach((dot, i) => dot.classList.toggle('on', i === selected));
    entrance?.cancel();
    if (!reduce.matches) entrance = art.animate([{ opacity: .2, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 300, easing: 'ease-out' });
  }
  select.addEventListener('change', () => render(pages.findIndex(page => page.slug === select.value)));
  document.getElementById('po-ex-prev').addEventListener('click', () => render(selected - 1));
  document.getElementById('po-ex-next').addEventListener('click', () => render(selected + 1));
  root.querySelectorAll('[data-po-industry]').forEach(button => button.addEventListener('click', () => render(pages.findIndex(page => page.slug === button.dataset.poIndustry))));
  window.addEventListener('pagehide', () => entrance?.cancel(), { once: true });
})();`;
  return { markup, runtime };
};
