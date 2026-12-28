/* EcoTekk shop page (shop.html?id=...). A Spearhead benefit: a clientele listing gets its own page with its details,
   contact options and the badge discount ladder. DEMO data comes from clientele.js. */
(function () {
  'use strict';
  var C = window.EcoClientele, root = document.getElementById('shopRoot');
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }

  function render() {
    var id = new URLSearchParams(location.search).get('id') || '';
    var base = C.baseListing(id), rec = C.get(id);
    root.replaceChildren();
    if (!base) {
      var c0 = el('div', 'cl-card'); c0.append(el('h2', '', 'We could not find that shop'), el('p', 'cl-muted', 'The link may be old. Browse the finders instead.'));
      var a0 = el('a', 'et-btn', 'Open the repair shop finder'); a0.href = 'techhelp.html'; c0.append(a0); root.append(c0); return;
    }
    document.title = 'EcoTekk | ' + base.name;
    var finder = base.kind === 'shop' ? 'techhelp.html' : 'ewaste.html';
    if (!rec || !C.isSpotlight(id)) {
      var c = el('div', 'cl-card'); c.append(el('h2', '', base.name), el('p', 'cl-muted', 'This business has not published a page. You can still find its address, phone and visit count in the finder.'));
      var a = el('a', 'et-btn', 'Back to the finder'); a.href = finder; c.append(a); root.append(c); return;
    }
    var p = rec.profile;
    var banner = el('section', 'cl-banner');
    var flags = el('div', 'cl-row'); flags.append(C.spearTag());
    if (rec.verified) flags.append(el('span', 'cl-pill green', 'Verified business'));
    banner.append(flags, el('h1', '', base.name));
    if (p.tagline) banner.append(el('p', 'cl-tagline', p.tagline));
    banner.append(el('p', '', (base.kind === 'shop' ? 'Repair shop' : 'Drop-off') + ' · ' + base.addr));
    var actions = el('div', 'cl-row');
    if (base.phone) { var call = el('a', 'et-btn', 'Call ' + base.phone); call.href = 'tel:' + base.phone.replace(/[^\d+]/g, ''); actions.append(call); }
    if (rec.ownerUid) { var m = el('button', 'et-btn ghost', 'Message the shop'); m.type = 'button'; m.onclick = function () { C.openMessage(id, base.name); }; actions.append(m); }
    var dir = el('a', 'et-btn ghost', 'Get directions ↗'); dir.target = '_blank'; dir.rel = 'noopener';
    dir.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(base.name + ', ' + base.addr); actions.append(dir);
    if (p.website) { var w = el('a', 'et-btn ghost', 'Website ↗'); w.href = p.website; w.target = '_blank'; w.rel = 'noopener noreferrer'; actions.append(w); }
    banner.append(actions);
    root.append(banner);
    var media = el('section', 'cl-card'), vp = C.videoPlayer(C.mediaUrl(rec), 'Watch ' + base.name), bc = C.brandCard(rec);
    if (vp || bc) {
      media.append(el('h2', '', 'From the business'));
      if (vp) media.append(vp);
      if (bc) media.append(bc);
      media.append(el('p', 'cl-muted', 'Sponsored content supplied by the business. EcoTekk has not reviewed it.'));
      root.append(media);
    }

    var facts = el('section', 'cl-card'); facts.append(el('h2', '', 'At a glance'));
    var grid = el('div', 'cl-grid');
    [['Hours', base.hours], ['Price range', p.priceRange], ['Turnaround', p.turnaround], ['Warranty', p.warranty]].forEach(function (r) {
      if (!r[1]) return; var d = el('div'); d.append(el('span', 'cl-muted', r[0]), el('p', '', r[1])); d.firstChild.style.display = 'block'; grid.append(d);
    });
    facts.append(grid.children.length ? grid : el('p', 'cl-muted', 'The business has not added more details yet.'));
    facts.append(el('p', 'cl-muted', 'Confirm prices and your exact device with the shop before visiting. EcoTekk has not verified these details independently.'));
    root.append(facts);

    if (p.discountOn) {
      var d = el('section', 'cl-card'); d.append(el('h2', '', 'Badge discount'));
      d.append(el('p', '', 'Members who earn badges get up to ' + p.discountMax + '% off here. Your level sets the discount.'));
      var ladder = el('ol', 'cl-ladder');
      C.LADDER.forEach(function (r) { var li = el('li'); li.append(el('strong', '', Math.min(r.pct, p.discountMax) + '% off'), el('span', '', 'Level ' + r.level + ' · ' + r.name)); ladder.append(li); });
      var mine = el('p', 'cl-muted'); mine.textContent = 'Checking your level…';
      var go = el('a', 'et-btn', 'Get my discount code on the finder'); go.href = finder;
      d.append(ladder, mine, go); root.append(d);
      if (window.EcotekkAuth) EcotekkAuth.ready.then(C.myLevel).then(function (me) {
        mine.textContent = me ? 'You are level ' + me.level + ' (' + me.title + '): ' + (C.discountFor(me.level, p.discountMax) ? C.discountFor(me.level, p.discountMax) + '% off here.' : 'reach level ' + C.LADDER[0].level + ' to unlock your first discount.') : 'Sign in to see your level.';
      });
    }
    var back = el('a', 'et-btn ghost', 'Back to the ' + (base.kind === 'shop' ? 'repair shop' : 'drop-off') + ' finder'); back.href = finder; root.append(back);
  }
  C.onChange(render);
  render();
})();
