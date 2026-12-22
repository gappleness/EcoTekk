/* EcoTekk clientele system (DEMO build).

   "Clientele" are the businesses on the Repair shops (techhelp.html) and Drop-off finder (ewaste.html) pages. A clientele
   account is separate from a community-member profile: it claims a listing, edits that listing's public page, receives
   messages from customers, offers a discount to people who earned badges, and can subscribe to "Spotlight", which puts the
   listing above every other shop on both finder pages.

   DEMO STORAGE
   ------------
   Everything here lives in this browser's localStorage under one key, so the whole flow can be played with on one machine
   without touching Firestore rules: sign up as a business, subscribe, then open admin.html in the same browser to grant or
   revoke Spotlight. Nothing is charged: "Subscribe" is a switch, not a payment.
   When this goes live, replace load() / save() below with Firestore reads and writes (listings, inbox, vouchers, roles)
   and put the subscription behind a payment provider and server-side checks. The rest of the API can stay as is.

   window.EcoClientele
     registerListings(kind, sites, prefix)   called by techhelp.js and ewaste.js so any page can look listings up
     allListings() / baseListing(id)         static facts (name, address, phone, hours)
     get(id)                                 the claim record for a listing, or null
     isSpotlight(id)                         true while a Spotlight plan is active
     roleFor(uid) / setRole(uid, info)       is this account a business account
     claim / saveProfile / subscribe / cancel / adminGrant / adminRevoke / setVerified
     messages(id) / sendMessage / replyMessage / threadFor(id, uid)
     LADDER / discountFor(level, cap)        badge level -> discount
     myLevel()                               Promise of the signed-in member's level
     claimVoucher / lookupVoucher / redeemVoucher
     openMessage(id, name)                   message dialog used on the finder pages and shop.html
     perksPanel()                            "Your badge perks" strip for the finder pages
     onChange(fn)                            re-run when the store changes (also across tabs) */
(function (global) {
  'use strict';
  var KEY = 'ecotekk-clientele-v1';
  var PLAN_PRICE = { month: 499, year: 4990 };   // demo prices in PHP, never charged
  var LADDER = [
    { level: 2, pct: 3, name: 'Sprout' },
    { level: 4, pct: 5, name: 'Sapling' },
    { level: 6, pct: 8, name: 'Grove keeper' },
    { level: 8, pct: 10, name: 'Canopy' },
    { level: 10, pct: 15, name: 'Evergreen' }
  ];
  var CAPS = [5, 10, 15];       // what a business may choose as its maximum badge discount

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function now() { return Date.now(); }
  function uidGen(p) { return p + Math.random().toString(36).slice(2, 8) + now().toString(36).slice(-3); }

  /* ------------------------------ store ------------------------------ */
  var listeners = [];
  function blank() { return { listings: {}, inbox: {}, vouchers: {}, roles: {} }; }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s) return blank();
      ['listings', 'inbox', 'vouchers', 'roles'].forEach(function (k) { if (!s[k]) s[k] = {}; });
      return s;
    } catch (e) { return blank(); }
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage blocked: demo state stays in memory only */ }
    fire();
  }
  function fire() { listeners.slice().forEach(function (fn) { try { fn(); } catch (e) { console.warn(e); } }); }
  function onChange(fn) { listeners.push(fn); }
  global.addEventListener('storage', function (e) { if (e.key === KEY) fire(); });

  /* ------------------------------ static listings ------------------------------ */
  var registry = {};
  function listingId(prefix, s) { return (prefix + s.id).toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 60); }
  function registerListings(kind, sites, prefix) {
    sites.forEach(function (s) {
      registry[listingId(prefix, s)] = { id: listingId(prefix, s), kind: kind, name: s.name, addr: s.addr, phone: s.phone || '', hours: s.hours || '', raw: s };
    });
  }
  function allListings() { return Object.keys(registry).map(function (k) { return registry[k]; }); }
  function baseListing(id) { return registry[id] || null; }

  /* ------------------------------ roles ------------------------------ */
  function roleFor(uid) { return uid ? (load().roles[uid] || null) : null; }
  function setRole(uid, info) {
    if (!uid) return;
    var s = load(); var cur = s.roles[uid] || {};
    s.roles[uid] = { role: 'clientele', businessName: (info && info.businessName) || cur.businessName || '', since: cur.since || now() };
    save(s);
  }

  /* ------------------------------ listings, plans ------------------------------ */
  function get(id) { return load().listings[id] || null; }
  function ownedBy(uid) {
    var L = load().listings;
    return Object.keys(L).map(function (k) { return L[k]; }).filter(function (r) { return r.ownerUid === uid; });
  }
  function isSpotlight(id) {
    var r = get(id);
    return !!(r && r.plan === 'spotlight' && (!r.until || r.until > now()));
  }
  function claim(id, user) {
    var s = load(), b = registry[id];
    if (!b) throw new Error('Unknown listing.');
    var cur = s.listings[id];
    if (cur && cur.ownerUid && cur.ownerUid !== user.uid) throw new Error('This listing is already claimed by another business account.');
    if (cur && !cur.ownerUid) { cur.ownerUid = user.uid; cur.ownerName = user.name || ''; cur.claimedAt = now(); }   // staff granted a plan before anyone claimed it
    if (!cur) {
      s.listings[id] = {
        id: id, kind: b.kind, name: b.name, ownerUid: user.uid, ownerName: user.name || '', plan: 'free', until: null, via: null, verified: false,
        claimedAt: now(), profile: { tagline: '', website: '', priceRange: '', turnaround: '', warranty: '', discountOn: false, discountMax: 5 }
      };
    }
    save(s);
    return s.listings[id];
  }
  function release(id, uid) {
    var s = load(); var r = s.listings[id];
    if (r && r.ownerUid === uid) { delete s.listings[id]; save(s); }
  }
  function saveProfile(id, p) {
    var s = load(); var r = s.listings[id]; if (!r) return;
    var cap = Number(p.discountMax); if (CAPS.indexOf(cap) < 0) cap = 5;
    r.profile = {
      tagline: String(p.tagline || '').slice(0, 120), website: cleanUrl(p.website), priceRange: String(p.priceRange || '').slice(0, 40),
      turnaround: String(p.turnaround || '').slice(0, 40), warranty: String(p.warranty || '').slice(0, 60), discountOn: !!p.discountOn, discountMax: cap
    };
    save(s);
  }
  function cleanUrl(u) {
    u = String(u || '').trim(); if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try { var x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; }
  }
  /* A Spotlight plan keeps a listing above every other one. "via" records how it was granted: the owner subscribed, or an admin did. */
  function subscribe(id, period) {
    var s = load(); var r = s.listings[id]; if (!r) return;
    var ms = period === 'year' ? 365 * 864e5 : 30 * 864e5;
    var from = (r.plan === 'spotlight' && r.until && r.until > now()) ? r.until : now();
    r.plan = 'spotlight'; r.until = from + ms; r.via = 'subscription'; r.period = period === 'year' ? 'year' : 'month';
    save(s);
  }
  function cancel(id) { var s = load(); var r = s.listings[id]; if (!r) return; r.plan = 'free'; r.until = null; r.via = null; save(s); }
  function expireNow(id) { var s = load(); var r = s.listings[id]; if (!r) return; r.until = now() - 1000; save(s); }
  function adminGrant(id, days) {
    var s = load(), b = registry[id]; if (!b) return;
    var r = s.listings[id];
    if (!r) { r = s.listings[id] = { id: id, kind: b.kind, name: b.name, ownerUid: null, ownerName: '', plan: 'free', until: null, via: null, verified: false, claimedAt: now(), profile: { tagline: '', website: '', priceRange: '', turnaround: '', warranty: '', discountOn: false, discountMax: 5 } }; }
    r.plan = 'spotlight'; r.until = days ? now() + days * 864e5 : null; r.via = 'admin';
    save(s);
  }
  function adminRevoke(id) { cancel(id); }
  function setVerified(id, on) { var s = load(); var r = s.listings[id]; if (r) { r.verified = !!on; save(s); } }
  function resetAll() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } fire(); }

  /* ------------------------------ messages ------------------------------ */
  function messages(id) { return (load().inbox[id] || []).slice(); }
  function unread(id) { return messages(id).filter(function (m) { return !m.read; }).length; }
  function sendMessage(id, user, text) {
    text = String(text || '').trim();
    if (text.length < 2) throw new Error('Write a short message first.');
    var s = load(); if (!s.inbox[id]) s.inbox[id] = [];
    s.inbox[id].push({ id: uidGen('m'), fromUid: user.uid, fromName: user.name || 'EcoTekk member', text: text.slice(0, 600), ts: now(), read: false, reply: null });
    save(s);
  }
  function replyMessage(id, msgId, text) {
    text = String(text || '').trim(); if (!text) return;
    var s = load(); (s.inbox[id] || []).forEach(function (m) { if (m.id === msgId) { m.reply = { text: text.slice(0, 600), ts: now() }; m.read = true; } });
    save(s);
  }
  function markRead(id) { var s = load(); (s.inbox[id] || []).forEach(function (m) { m.read = true; }); save(s); }
  function threadFor(id, uid) { return messages(id).filter(function (m) { return m.fromUid === uid; }); }

  /* ------------------------------ badge perks ------------------------------ */
  function discountFor(level, cap) {
    var pct = 0; LADDER.forEach(function (r) { if (level >= r.level) pct = r.pct; });
    return Math.min(pct, cap || 0);
  }
  function nextRung(level) { for (var i = 0; i < LADDER.length; i++) if (level < LADDER[i].level) return LADDER[i]; return null; }
  function myLevel() {
    var u = global.EcotekkAuth && EcotekkAuth.currentUser();
    if (!u || u.isGuest || !global.EcoBadges) return Promise.resolve(null);
    return EcoBadges.stats(u.uid).then(function (st) {
      var total = EcoBadges.xp(st), lv = EcoBadges.level(total);
      return { uid: u.uid, name: u.name, level: lv.level, title: lv.title, xp: total, next: lv.next, into: lv.into, span: lv.span, pct: lv.pct };
    }).catch(function () { return null; });
  }
  function claimVoucher(id, user, level) {
    var r = get(id); if (!r || !isSpotlight(id) || !r.profile.discountOn) throw new Error('This shop is not offering a badge discount right now.');
    var pct = discountFor(level, r.profile.discountMax); if (!pct) throw new Error('Reach level ' + LADDER[0].level + ' to unlock your first discount.');
    var s = load();
    var existing = Object.keys(s.vouchers).map(function (k) { return s.vouchers[k]; }).filter(function (v) { return v.uid === user.uid && v.listingId === id && !v.redeemed; })[0];
    if (existing) { existing.pct = pct; existing.level = level; save(s); return existing; }
    var code; do { code = 'ECO-' + level + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); } while (s.vouchers[code]);
    s.vouchers[code] = { code: code, listingId: id, uid: user.uid, name: user.name || 'Member', level: level, pct: pct, ts: now(), redeemed: false };
    save(s); return s.vouchers[code];
  }
  function lookupVoucher(code) { return load().vouchers[String(code || '').trim().toUpperCase()] || null; }
  function vouchersFor(id) { var V = load().vouchers; return Object.keys(V).map(function (k) { return V[k]; }).filter(function (v) { return v.listingId === id; }).sort(function (a, b) { return b.ts - a.ts; }); }
  function redeemVoucher(code, id) {
    var s = load(), v = s.vouchers[String(code || '').trim().toUpperCase()];
    if (!v || v.listingId !== id) throw new Error('That code is not valid for this shop.');
    if (v.redeemed) throw new Error('That code was already used.');
    v.redeemed = true; v.redeemedAt = now(); save(s); return v;
  }

  /* ------------------------------ UI: message dialog ------------------------------ */
  var dialog = null;
  function closeDialog() { if (dialog) { dialog.remove(); dialog = null; document.removeEventListener('keydown', onKey); } }
  function onKey(e) { if (e.key === 'Escape') closeDialog(); }
  function openMessage(id, name) {
    closeDialog();
    var u = global.EcotekkAuth && EcotekkAuth.currentUser();
    if (!u || u.isGuest) { location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search); return; }
    if (roleFor(u.uid)) { alert('Business accounts cannot message other shops. Use a community account to send a message.'); return; }
    var back = el('div', 'cl-overlay'); back.addEventListener('click', function (e) { if (e.target === back) closeDialog(); });
    var box = el('div', 'cl-dialog'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Message ' + name);
    var head = el('div', 'cl-dialog-head'); head.append(el('h2', '', 'Message ' + name));
    var x = el('button', 'cl-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = closeDialog; head.append(x);
    var thread = el('div', 'cl-thread');
    function paintThread() {
      thread.replaceChildren();
      var t = threadFor(id, u.uid);
      if (!t.length) { thread.append(el('p', 'cl-muted', 'Ask about price, parts or turnaround. Mention your device model so they can answer properly.')); return; }
      t.forEach(function (m) {
        var me = el('div', 'cl-bubble me'); me.append(el('p', '', m.text), el('span', 'cl-time', new Date(m.ts).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })));
        thread.append(me);
        if (m.reply) { var them = el('div', 'cl-bubble them'); them.append(el('p', '', m.reply.text), el('span', 'cl-time', name + ' · ' + new Date(m.reply.ts).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }))); thread.append(them); }
      });
      thread.scrollTop = thread.scrollHeight;
    }
    paintThread();
    var ta = el('textarea', 'cl-input'); ta.rows = 3; ta.maxLength = 600; ta.placeholder = 'Hi, do you replace a Samsung A54 screen? How long and how much?';
    var msg = el('p', 'cl-muted'); msg.setAttribute('role', 'status');
    var send = el('button', 'et-btn', 'Send message'); send.type = 'button';
    send.onclick = function () {
      try { sendMessage(id, u, ta.value); ta.value = ''; msg.textContent = 'Sent. Replies from the shop appear here.'; paintThread(); }
      catch (e) { msg.textContent = e.message; }
    };
    box.append(head, thread, ta, msg, send);
    back.append(box); document.body.append(back); dialog = back; document.addEventListener('keydown', onKey); ta.focus();
    onChange(function () { if (dialog === back) paintThread(); });
  }

  /* ------------------------------ UI: perks panel on the finder pages ------------------------------ */
  function perksPanel() {
    var wrap = el('section', 'cl-perks'); wrap.setAttribute('aria-label', 'Badge perks');
    var title = el('h2', '', 'Your badges save you money'); var body = el('div', 'cl-perks-body');
    wrap.append(title, body);
    function ladderEl(level) {
      var row = el('ol', 'cl-ladder');
      LADDER.forEach(function (r) { var li = el('li', level >= r.level ? 'on' : ''); li.append(el('strong', '', r.pct + '% off'), el('span', '', 'Level ' + r.level + ' · ' + r.name)); row.append(li); });
      return row;
    }
    function paint(me) {
      body.replaceChildren();
      if (!me) {
        body.append(el('p', '', 'Shops with a Spotlight listing give a discount to members who have earned badges. The more you help and review, the bigger it gets.'));
        body.append(ladderEl(0));
        var a = el('a', 'et-btn', 'Sign in to start earning'); a.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop()); body.append(a);
        return;
      }
      var cur = discountFor(me.level, 100), nx = nextRung(me.level);
      var top = el('p', 'cl-perks-line');
      top.append(el('strong', '', 'Level ' + me.level + ' ' + me.title), document.createTextNode(cur ? ' · you save up to ' + cur + '% at shops that take part' : ' · no discount unlocked yet'));
      var bar = el('div', 'cl-bar'); var fill = el('span'); fill.style.width = Math.round(me.pct * 100) + '%'; bar.append(fill);
      bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', me.into + ' of ' + me.span + ' XP to the next level');
      body.append(top, bar);
      var need = Math.max(0, me.next - me.xp);
      body.append(el('p', 'cl-muted', need + ' XP to level ' + (me.level + 1) + (nx ? ' · ' + nx.pct + '% off unlocks at level ' + nx.level : ' · you are at the top discount')));
      body.append(ladderEl(me.level));
      var how = el('ul', 'cl-how');
      [['Tap “I went here”, then rate the place', '+10 XP per review'], ['Start a topic in the community', '+5 XP'], ['Get your replies marked helpful', '+25 XP'], ['Get approvals on your reviews', '+8 XP each']].forEach(function (r) { var li = el('li'); li.append(el('span', '', r[0]), el('strong', '', r[1])); how.append(li); });
      body.append(how);
    }
    paint(null);
    function go() { if (global.EcotekkAuth) EcotekkAuth.ready.then(function () { return myLevel(); }).then(paint); }
    go();
    if (global.EcotekkAuth && global.firebase && firebase.apps && firebase.apps.length) { try { firebase.auth().onAuthStateChanged(function () { go(); }); } catch (e) { /* ignore */ } }
    return wrap;
  }

  global.EcoClientele = {
    PLAN_PRICE: PLAN_PRICE, LADDER: LADDER, CAPS: CAPS,
    registerListings: registerListings, allListings: allListings, baseListing: baseListing, listingId: listingId,
    get: get, ownedBy: ownedBy, isSpotlight: isSpotlight, roleFor: roleFor, setRole: setRole,
    claim: claim, release: release, saveProfile: saveProfile, subscribe: subscribe, cancel: cancel, expireNow: expireNow,
    adminGrant: adminGrant, adminRevoke: adminRevoke, setVerified: setVerified, resetAll: resetAll,
    messages: messages, unread: unread, sendMessage: sendMessage, replyMessage: replyMessage, markRead: markRead, threadFor: threadFor,
    discountFor: discountFor, nextRung: nextRung, myLevel: myLevel,
    claimVoucher: claimVoucher, lookupVoucher: lookupVoucher, vouchersFor: vouchersFor, redeemVoucher: redeemVoucher,
    openMessage: openMessage, perksPanel: perksPanel, onChange: onChange, all: load
  };
})(window);
