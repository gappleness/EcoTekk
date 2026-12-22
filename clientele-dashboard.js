/* EcoTekk business dashboard (clientele.html). DEMO: all data comes from clientele.js (localStorage).
   Tabs: Listing · Spotlight · Messages · Badge discounts. Separate from the community profile page on purpose. */
(function () {
  'use strict';
  var C = window.EcoClientele;
  var lead = document.getElementById('clLead'), body = document.getElementById('clBody');
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function when(ts) { return new Date(ts).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }); }
  function day(ts) { return new Date(ts).toLocaleDateString('en-PH', { dateStyle: 'medium' }); }
  function field(label, input) { var l = el('label', 'cl-field'); l.append(el('span', '', label), input); return l; }
  function input(type, value, ph) { var i = el('input'); i.type = type; i.value = value || ''; if (ph) i.placeholder = ph; return i; }

  var me = null, activeId = null, tab = 'listing';

  function boot() {
    if (!window.EcotekkAuth) { lead.textContent = 'Sign-in is not connected on this page.'; return; }
    EcotekkAuth.ready.then(function () {
      me = EcotekkAuth.currentUser();
      render();
    });
    C.onChange(function () { if (me && tab === 'messages') render(); });
  }

  function gate() {
    body.replaceChildren();
    var card = el('div', 'cl-card');
    if (!me || me.isGuest) {
      lead.textContent = 'Sign in with a business account to manage a listing.';
      card.append(el('h2', '', 'Sign in as a business'), el('p', '', 'Choose “Repair shop or drop-off” on the sign-in page. Your business account is separate from a community profile.'));
      var a = el('a', 'et-btn', 'Sign in or create a business account'); a.href = 'login.html?next=clientele.html'; card.append(a);
    } else {
      lead.textContent = 'This account is a community account.';
      card.append(el('h2', '', 'Switch this account to a business account?'), el('p', '', 'You are signed in as ' + me.name + '. Business accounts manage a shop or drop-off listing instead of using the community profile.'));
      var b = el('button', 'et-btn', 'Make this a business account'); b.type = 'button';
      b.onclick = function () { C.setRole(me.uid, { businessName: me.name }); render(); };
      card.append(b);
    }
    body.append(card);
  }

  function render() {
    if (!me || me.isGuest || !C.roleFor(me.uid)) { gate(); return; }
    var owned = C.ownedBy(me.uid);
    if (!owned.length) { claimView(); return; }
    if (!activeId || !owned.some(function (r) { return r.id === activeId; })) activeId = owned[0].id;
    var rec = C.get(activeId);
    lead.textContent = 'Signed in as ' + (C.roleFor(me.uid).businessName || me.name) + '. Managing ' + rec.name + '.';
    body.replaceChildren();

    var bar = el('div', 'cl-row');
    if (owned.length > 1) {
      var sel = el('select'); owned.forEach(function (r) { var o = el('option', '', r.name); o.value = r.id; if (r.id === activeId) o.selected = true; sel.append(o); });
      sel.onchange = function () { activeId = sel.value; render(); }; bar.append(field('Listing', sel));
    }
    bar.append(el('span', 'cl-pill ' + (C.isSpotlight(rec.id) ? 'gold' : ''), C.isSpotlight(rec.id) ? 'Spotlight active' : 'Free listing'));
    if (rec.verified) bar.append(el('span', 'cl-pill green', 'Verified business'));
    var addMore = el('button', 'et-btn ghost', 'Claim another listing'); addMore.type = 'button'; addMore.onclick = function () { claimView(true); }; bar.append(addMore);
    body.append(bar);

    var unread = C.unread(rec.id);
    var tabs = el('div', 'cl-tabs'); tabs.setAttribute('role', 'tablist');
    [['listing', 'Listing'], ['spotlight', 'Spotlight'], ['messages', 'Messages' + (unread ? ' (' + unread + ')' : '')], ['discounts', 'Badge discounts']].forEach(function (t) {
      var b = el('button', '', t[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === t[0] ? 'true' : 'false');
      b.onclick = function () { tab = t[0]; render(); }; tabs.append(b);
    });
    body.append(tabs);
    body.append({ listing: listingTab, spotlight: spotlightTab, messages: messagesTab, discounts: discountsTab }[tab](rec));
  }

  /* ---------------- claim ---------------- */
  function claimView(extra) {
    body.replaceChildren();
    lead.textContent = extra ? 'Pick another listing to claim.' : 'Start by claiming your listing.';
    var card = el('div', 'cl-card');
    card.append(el('h2', '', 'Which listing is yours?'));
    card.append(el('p', 'cl-muted', 'These are the shops and drop-offs already shown on EcoTekk. In this demo a claim is instant. A live version would verify ownership (a call-back or business document) before anything is published.'));
    var search = input('search', '', 'Search by name or address'); search.setAttribute('aria-label', 'Search listings');
    var pick = el('div', 'cl-pick cl-list'); card.append(search, pick);
    function paint() {
      var q = search.value.toLowerCase(); pick.replaceChildren();
      C.allListings().filter(function (l) { return !q || (l.name + ' ' + l.addr).toLowerCase().indexOf(q) >= 0; }).forEach(function (l) {
        var cl = C.get(l.id), taken = cl && cl.ownerUid && cl.ownerUid !== me.uid, mine = cl && cl.ownerUid === me.uid;
        var b = el('button'); b.type = 'button'; b.disabled = !!(taken || mine);
        b.append(el('strong', '', l.name), el('br'), el('span', 'cl-muted', (l.kind === 'shop' ? 'Repair shop' : 'Drop-off') + ' · ' + l.addr + (taken ? ' · already claimed' : mine ? ' · yours' : '')));
        b.onclick = function () { try { C.claim(l.id, me); activeId = l.id; tab = 'listing'; render(); } catch (e) { alert(e.message); } };
        pick.append(b);
      });
      if (!pick.children.length) pick.append(el('p', 'cl-muted', 'No listing matches. Listings come from the finder pages; ask the EcoTekk team to add yours.'));
    }
    search.oninput = paint; paint();
    body.append(card);
    if (extra) { var back = el('button', 'et-btn ghost', 'Back to dashboard'); back.type = 'button'; back.onclick = render; body.append(back); }
  }

  /* ---------------- listing ---------------- */
  function listingTab(rec) {
    var base = C.baseListing(rec.id) || {};
    var card = el('div', 'cl-card');
    card.append(el('h2', '', 'Your public details'));
    card.append(el('p', 'cl-muted', base.name + ' · ' + (base.addr || '') + (base.phone ? ' · ' + base.phone : '') + '. Name, address and hours come from the finder listing.'));
    var p = rec.profile;
    var f = {
      tagline: input('text', p.tagline, 'One line customers see on your card'), website: input('url', p.website, 'yourshop.ph'),
      priceRange: input('text', p.priceRange, 'e.g. ₱500–₱6,000'), turnaround: input('text', p.turnaround, 'e.g. Same day to 3 days'), warranty: input('text', p.warranty, 'e.g. 30 days on parts')
    };
    f.tagline.maxLength = 120;
    var grid = el('div', 'cl-grid');
    grid.append(field('Tagline', f.tagline), field('Website', f.website), field('Price range', f.priceRange), field('Turnaround', f.turnaround), field('Warranty', f.warranty));
    var msg = el('p', 'cl-muted'); msg.setAttribute('role', 'status');
    var save = el('button', 'et-btn', 'Save details'); save.type = 'button';
    save.onclick = function () {
      C.saveProfile(rec.id, { tagline: f.tagline.value, website: f.website.value, priceRange: f.priceRange.value, turnaround: f.turnaround.value, warranty: f.warranty.value, discountOn: p.discountOn, discountMax: p.discountMax });
      msg.textContent = 'Saved. Price, turnaround and warranty show on your card when Spotlight is active.';
    };
    card.append(grid, save, msg);
    var row = el('div', 'cl-row');
    if (C.isSpotlight(rec.id)) { var v = el('a', 'et-btn ghost', 'View your public page'); v.href = 'shop.html?id=' + encodeURIComponent(rec.id); row.append(v); }
    else row.append(el('p', 'cl-muted', 'Your own page and the website link go live with Spotlight.'));
    var rel = el('button', 'et-btn ghost', 'Release this listing'); rel.type = 'button';
    rel.onclick = function () { if (confirm('Release ' + rec.name + '? Its plan and messages stay in this browser, but you will no longer manage it.')) { C.release(rec.id, me.uid); render(); } };
    row.append(rel); card.append(row);
    return card;
  }

  /* ---------------- spotlight ---------------- */
  function spotlightTab(rec) {
    var wrap = el('div', 'cl-card'), spot = C.isSpotlight(rec.id);
    wrap.append(el('h2', '', 'Spotlight'));
    wrap.append(el('p', 'cl-demo', 'Demo only: “Subscribe” switches the plan on in this browser. No payment is taken and nothing is sent to a server.'));
    var plans = el('div', 'cl-plans');
    var free = el('div', 'cl-plan'); free.append(el('h3', '', 'Free listing'), el('div', 'cl-price', '₱0'));
    var fl = el('ul'); ['Appears in the finder, ranked by how many members visited', 'Customers can message you', 'Shown with phone and directions'].forEach(function (t) { fl.append(el('li', '', t)); });
    free.append(fl, el('span', 'cl-pill ' + (spot ? '' : 'green'), spot ? '' : 'Your current plan'));
    var pro = el('div', 'cl-plan feature'); pro.append(el('h3', '', 'Spotlight'));
    pro.append(el('div', 'cl-price', '₱' + C.PLAN_PRICE.month.toLocaleString() + ' / month'), el('span', 'cl-muted', 'or ₱' + C.PLAN_PRICE.year.toLocaleString() + ' / year (two months free)'));
    var pl = el('ul'); ['Pinned above every other shop on both finder pages', 'Gold “Sponsored” mark and your tagline on the card', 'Your own shop page, plus a website link', 'Price range, turnaround and warranty shown next to competitors', 'Badge discount programme: members with badges get codes for your shop'].forEach(function (t) { pl.append(el('li', '', t)); });
    pro.append(pl);
    var act = el('div', 'cl-row');
    if (spot) {
      pro.append(el('span', 'cl-pill gold', 'Active' + (rec.until ? ' until ' + day(rec.until) : ' with no end date') + (rec.via === 'admin' ? ' · granted by EcoTekk staff' : '')));
      if (rec.via !== 'admin') { var more = el('button', 'et-btn', 'Extend one month'); more.type = 'button'; more.onclick = function () { C.subscribe(rec.id, 'month'); render(); }; act.append(more); }
      var c = el('button', 'et-btn ghost', rec.via === 'admin' ? 'Cannot cancel (staff grant)' : 'Cancel Spotlight'); c.type = 'button'; c.disabled = rec.via === 'admin'; c.onclick = function () { C.cancel(rec.id); render(); }; act.append(c);
      if (rec.via !== 'admin') { var ex = el('button', 'et-btn ghost', 'Demo: simulate expiry'); ex.type = 'button'; ex.onclick = function () { C.expireNow(rec.id); render(); }; act.append(ex); }
    } else {
      var m = el('button', 'et-btn', 'Subscribe monthly (demo)'); m.type = 'button'; m.onclick = function () { C.subscribe(rec.id, 'month'); render(); };
      var y = el('button', 'et-btn ghost', 'Subscribe yearly (demo)'); y.type = 'button'; y.onclick = function () { C.subscribe(rec.id, 'year'); render(); };
      act.append(m, y);
      if (rec.until && rec.until <= Date.now()) pro.append(el('span', 'cl-muted', 'Your last plan ended ' + day(rec.until) + '.'));
    }
    pro.append(act);
    plans.append(free, pro); wrap.append(plans);
    return wrap;
  }

  /* ---------------- messages ---------------- */
  function messagesTab(rec) {
    var card = el('div', 'cl-card'); card.append(el('h2', '', 'Customer messages'));
    var msgs = C.messages(rec.id).sort(function (a, b) { return b.ts - a.ts; });
    if (!msgs.length) { card.append(el('p', 'cl-muted', 'Nothing yet. Customers message you from your card on the finder pages.')); return card; }
    var ul = el('ul', 'cl-list');
    msgs.forEach(function (m) {
      var li = el('li', m.read ? '' : 'unread');
      li.append(el('strong', '', m.fromName), el('p', '', m.text), el('span', 'meta', when(m.ts)));
      if (m.reply) { li.append(el('p', '', 'You replied: ' + m.reply.text), el('span', 'meta', when(m.reply.ts))); }
      else {
        var ta = el('textarea', 'cl-input'); ta.rows = 2; ta.placeholder = 'Write a reply'; ta.maxLength = 600;
        var send = el('button', 'et-btn', 'Send reply'); send.type = 'button'; send.onclick = function () { if (ta.value.trim()) C.replyMessage(rec.id, m.id, ta.value); };
        li.append(ta, send);
      }
      ul.append(li);
    });
    card.append(ul);
    if (unread(rec)) { var mk = el('button', 'et-btn ghost', 'Mark all read'); mk.type = 'button'; mk.onclick = function () { C.markRead(rec.id); render(); }; card.append(mk); }
    return card;
  }
  function unread(rec) { return C.unread(rec.id); }

  /* ---------------- badge discounts ---------------- */
  function discountsTab(rec) {
    var card = el('div', 'cl-card'), spot = C.isSpotlight(rec.id), p = rec.profile;
    card.append(el('h2', '', 'Badge discounts'));
    card.append(el('p', '', 'Members earn XP by reviewing places, starting topics and helping others. Their level unlocks a discount at shops that take part. It brings in customers who already care about repair, and you decide the ceiling.'));
    if (!spot) card.append(el('p', 'cl-demo', 'The discount programme is part of Spotlight. Turn Spotlight on first.'));
    var on = el('input'); on.type = 'checkbox'; on.checked = !!p.discountOn; on.disabled = !spot;
    var lab = el('label', 'cl-check'); lab.append(on, document.createTextNode(' Offer a badge discount at this shop'));
    var cap = el('select'); C.CAPS.forEach(function (n) { var o = el('option', '', 'Up to ' + n + '%'); o.value = n; if (n === p.discountMax) o.selected = true; cap.append(o); }); cap.disabled = !spot;
    var save = el('button', 'et-btn', 'Save'); save.type = 'button'; save.disabled = !spot;
    save.onclick = function () { C.saveProfile(rec.id, Object.assign({}, p, { discountOn: on.checked, discountMax: Number(cap.value) })); render(); };
    card.append(lab, field('Highest discount you will give', cap), save);

    var ladder = el('ol', 'cl-ladder');
    C.LADDER.forEach(function (r) { var li = el('li'); li.append(el('strong', '', Math.min(r.pct, p.discountMax) + '% off'), el('span', '', 'Level ' + r.level + ' · ' + r.name)); ladder.append(li); });
    card.append(el('h3', '', 'What members get at your shop'), ladder);

    card.append(el('h3', '', 'Check a customer’s code'));
    var code = input('text', '', 'ECO-4-AB12'); code.setAttribute('aria-label', 'Discount code'); code.style.textTransform = 'uppercase';
    var res = el('p', 'cl-muted'); res.setAttribute('role', 'status');
    var chk = el('button', 'et-btn', 'Check and redeem'); chk.type = 'button';
    chk.onclick = function () {
      var v = C.lookupVoucher(code.value);
      if (!v || v.listingId !== rec.id) { res.textContent = 'No such code for this shop.'; return; }
      if (v.redeemed) { res.textContent = 'Already used on ' + when(v.redeemedAt) + '.'; return; }
      try { C.redeemVoucher(v.code, rec.id); res.textContent = '✓ ' + v.name + ' (level ' + v.level + ') gets ' + v.pct + '% off. Code marked as used.'; render2(); }
      catch (e) { res.textContent = e.message; }
    };
    var row = el('div', 'cl-row'); row.append(code, chk); card.append(row, res);
    function render2() { /* list refresh without losing the message */ var old = list; var n = vList(rec); old.replaceWith(n); list = n; }
    var list = vList(rec); card.append(el('h3', '', 'Recent codes'), list);
    return card;
  }
  function vList(rec) {
    var ul = el('ul', 'cl-list'), vs = C.vouchersFor(rec.id).slice(0, 8);
    if (!vs.length) ul.append(el('li', 'cl-muted', 'No codes issued yet.'));
    vs.forEach(function (v) { var li = el('li'); li.append(el('strong', '', v.code + ' · ' + v.pct + '% off'), el('span', 'meta', v.name + ' · level ' + v.level + ' · ' + (v.redeemed ? 'used ' + when(v.redeemedAt) : 'unused, issued ' + when(v.ts)))); ul.append(li); });
    return ul;
  }

  boot();
})();
