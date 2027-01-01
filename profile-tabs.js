/* Profile tabs (profile.html). profile.js renders one long stack of panels; this groups them into three tabs so the page
   is no longer a single endless scroll:
     Overview          start-here card, account details, recent activity
     Level & badges    level, certifications, badge collection, discount perks
     Achievements      getting-started checklist and the achievement wall
   The identity hero and its action buttons stay above the tabs. Nothing is re-rendered: the existing panels are MOVED, so
   profile.js keeps updating them exactly as before. #pf-shelf and other in-page links still work (the right tab opens). */
(function () {
  'use strict';
  var root = document.getElementById('profileRoot');
  if (!root) return;
  var TABS = [['overview', 'Overview'], ['badges', 'Level & badges'], ['ach', 'Achievements']];
  var bar = null, panels = {}, busy = false, extras = false, current = 'overview';

  function el(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }
  function classify(n) {
    if (n.classList.contains('pf-tabs') || n.classList.contains('pf-tabpanel')) return null;
    if (n.classList.contains('p-grid')) return 'overview';
    if (n.classList.contains('pf-two')) return 'badges';
    if (n.tagName === 'DIV' && !n.className) return 'badges';                       // shelfHost: the badge collection
    if (n.tagName === 'SECTION' && n.classList.contains('p-panel') && !n.classList.contains('pf-shelf')) {
      var eb = n.querySelector('.p-eyebrow'); if (eb && /ACTIVITY/i.test(eb.textContent)) return 'overview';
    }
    return null;
  }
  function show(key) {
    if (!panels[key]) key = 'overview';
    current = key;
    TABS.forEach(function (t) {
      var on = t[0] === key;
      panels[t[0]].hidden = !on;
      var b = bar.querySelector('[data-tab="' + t[0] + '"]'); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
    });
  }
  function build(firstTabbed) {
    bar = el('div', 'pf-tabs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Profile sections');
    TABS.forEach(function (t) {
      var b = el('button'); b.type = 'button'; b.textContent = t[1]; b.setAttribute('role', 'tab'); b.setAttribute('data-tab', t[0]);
      b.onclick = function () { show(t[0]); history.replaceState(null, '', '#' + t[0]); };
      b.onkeydown = function (e) {
        var i = TABS.findIndex(function (x) { return x[0] === current; });
        if (e.key === 'ArrowRight') { show(TABS[(i + 1) % TABS.length][0]); bar.querySelector('[aria-selected="true"]').focus(); }
        if (e.key === 'ArrowLeft') { show(TABS[(i + TABS.length - 1) % TABS.length][0]); bar.querySelector('[aria-selected="true"]').focus(); }
      };
      bar.append(b);
      var p = el('div', 'pf-tabpanel'); p.id = 'tab-' + t[0]; p.setAttribute('role', 'tabpanel'); panels[t[0]] = p;
    });
    root.insertBefore(bar, firstTabbed);
    TABS.forEach(function (t) { root.insertBefore(panels[t[0]], firstTabbed); });
    var h = (location.hash || '').replace('#', '');
    show(panels[h] ? h : 'overview');
  }
  function organize() {
    if (busy) return; busy = true;
    try {
      var kids = Array.prototype.slice.call(root.children);
      var first = kids.filter(function (n) { return classify(n); })[0];
      if (!first) return;
      if (!bar) build(first);
      kids.forEach(function (n) { var k = classify(n); if (k) panels[k].append(n); });
      if (!extras && window.EcotekkAuth) {
        var u = EcotekkAuth.currentUser();
        if (u && !u.isGuest) {
          extras = true;
          if (window.EcoClientele) {
            var holder = el('div', 'pf-perks-holder'); var pp = EcoClientele.perksPanel(); pp.open = true; holder.append(pp);
            var a = el('a', 'et-btn'); a.href = 'techhelp.html'; a.textContent = 'See shops that take part'; a.style.margin = '0 14px 14px'; pp.append(a);
            panels.badges.append(holder);
          }
          if (window.EcoAchievements) EcoAchievements.mountWall(panels.ach, u.uid);
        }
      }
    } finally { busy = false; }
  }
  window.addEventListener('hashchange', function () {
    if (!bar) return;
    var h = (location.hash || '').replace('#', ''); if (!h) return;
    if (panels[h]) { show(h); return; }
    var t = document.getElementById(h);
    if (t) TABS.forEach(function (x) { if (panels[x[0]].contains(t)) { show(x[0]); t.scrollIntoView(); } });
  });
  new MutationObserver(organize).observe(root, { childList: true });
  organize();
})();
