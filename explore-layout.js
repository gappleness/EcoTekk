/* Groups the Device Explorer results into tabs so the page stays short. */
(function () {
  var output = document.getElementById('et-output');
  var form = document.getElementById('et-form');
  var layout = document.querySelector('.et-layout');
  if (!output || !form || !layout) return;

  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'et-btn ghost fx-toggle';
  toggle.textContent = 'Change my answers';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', function () {
    toggle.setAttribute('aria-expanded', String(form.classList.toggle('is-open')));
  });
  form.prepend(toggle);

  var active = 0;

  function build() {
    if (output.querySelector(':scope > .fx-tabs')) return;
    // Only real results end with a direct .et-note; the placeholder does not.
    if (!output.querySelector(':scope > .et-note')) { layout.classList.remove('has-result'); return; }

    var groups = { 'What to try': [], 'Your model': [], 'Repair or recycle': [], 'Related guides': [] };
    var keep = [];
    Array.from(output.children).forEach(function (el) {
      if (el.matches('.et-eyebrow, h2, .et-lead')) return;
      if (el.matches('.et-note')) { keep.push(el); return; }
      if (el.matches('.ts-guide')) {
        Array.from(el.children).forEach(function (c) {
          if (c.matches('.ts-banner, .ts-emergency')) return; // safety info stays visible
          if (c.matches('.ts-brand')) groups['Your model'].push(c);
          else if (c.matches('.ts-outcome')) groups['Repair or recycle'].push(c);
          else if (c.matches('.ts-related')) groups['Related guides'].push(c);
          else groups['What to try'].push(c);
        });
        return;
      }
      var h = el.querySelector('h3');
      var text = h ? h.textContent : '';
      if (/^1 \//.test(text)) groups['What to try'].push(el);
      else if (/^[234] \//.test(text) || el.matches('.et-actions')) groups['Repair or recycle'].push(el);
      else groups['Your model'].push(el);
    });

    var names = Object.keys(groups).filter(function (n) { return groups[n].length; });
    if (active >= names.length) active = 0;
    var bar = document.createElement('div');
    bar.className = 'fx-tabs';
    bar.setAttribute('role', 'tablist');
    var tabs = [], panels = [];

    function show(i) {
      active = i;
      tabs.forEach(function (t, n) { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; });
      panels.forEach(function (p, n) { p.hidden = n !== i; });
    }

    names.forEach(function (name, i) {
      var tab = document.createElement('button');
      tab.type = 'button'; tab.id = 'fx-tab-' + i; tab.textContent = name;
      tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', 'fx-panel-' + i);
      tab.addEventListener('click', function () { show(i); });
      tab.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        var next = (i + d + names.length) % names.length;
        show(next); tabs[next].focus();
      });
      tabs.push(tab); bar.append(tab);

      // "ts-guide" keeps the existing step styling on moved content.
      var panel = document.createElement('div');
      panel.className = 'fx-panel ts-guide'; panel.id = 'fx-panel-' + i;
      panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id);
      panel.append.apply(panel, groups[name]);
      panels.push(panel);
    });

    var guide = output.querySelector(':scope > .ts-guide');
    if (guide && !guide.children.length) guide.remove();
    output.append.apply(output, [bar].concat(panels, keep));
    show(active);
    layout.classList.add('has-result');
    form.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  }

  new MutationObserver(build).observe(output, { childList: true });
})();
