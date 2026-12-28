/* EcoTekk achievements: small milestones that sit on top of the badge system (badges.js).

   HOW THEY WORK
   Everything is DERIVED from the same stats badges use (reviews, approvals, helpful replies, topics, certifications, level),
   which firestore.rules already makes impossible to self-award. Nothing here writes to the database, so none of it can be
   inflated from the browser. The one exception is the two "visit" achievements: the visit memory (activity.js) lives on this
   device only, so they are small and labelled "on this device".
   Achievements are display-only: they carry points for the profile and unlock pop-ups, but real rewards (discount codes at
   Spearhead shops) still come from the LEVEL, which comes from badges.

   Design choices, on purpose
   - The bigger ones reward things other people have to agree with (approvals, helpful marks), not raw counts of clicks.
   - A short "getting started" checklist for new members: five quick steps that end at Level 2, the first discount.
   - "Next up" shows the closest unfinished goals so there is always one clear next step.

   window.EcoAchievements
     list(stats, ctx)         -> [{ id, name, desc, glyph, pts, n, goal, done, deviceOnly }]
     checklist(stats, ctx)    -> [{ label, done, href }]
     nextUp(stats, ctx, k)    -> the k closest unfinished achievements
     countFromStats(stats)    -> how many are earned without device-only ones (used on forum chips)
     mountWall(host, uid)     -> renders the checklist and the achievement wall into host
     watch() / recheck()      -> shows "Achievement unlocked" pop-ups for anything newly earned */
(function (global) {
  'use strict';

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }

  var DEFS = [
    { id: 'first-review', name: 'First impressions', desc: 'Write your first review of a place you visited.', glyph: '✎', pts: 10, n: function (s) { return s.reviews; }, goal: 1 },
    { id: 'reviews-3', name: 'Getting around', desc: 'Review three different places.', glyph: '⚑', pts: 15, n: function (s) { return s.reviews; }, goal: 3 },
    { id: 'approval-1', name: 'Someone found it useful', desc: 'Get one of your reviews approved by another member.', glyph: '♥', pts: 15, n: function (s) { return s.approvals; }, goal: 1 },
    { id: 'approved-3', name: 'Reviews people trust', desc: 'Get three different reviews approved.', glyph: '✔', pts: 30, n: function (s) { return s.approvedReviews; }, goal: 3 },
    { id: 'quality', name: 'Quality over quantity', desc: 'Have at least as many approvals as reviews, with three or more reviews.', glyph: '◆', pts: 40,
      n: function (s) { return s.reviews >= 3 ? Math.min(s.approvals, s.reviews) : Math.min(s.reviews, 2); }, goal: function (s) { return Math.max(3, s.reviews); },
      done: function (s) { return s.reviews >= 3 && s.approvals >= s.reviews; } },
    { id: 'helped-1', name: 'First assist', desc: 'Have one of your replies marked helpful.', glyph: '✚', pts: 20, n: function (s) { return s.helped; }, goal: 1 },
    { id: 'helped-5', name: 'Problem solver', desc: 'Have five of your replies marked helpful.', glyph: '★', pts: 40, n: function (s) { return s.helped; }, goal: 5 },
    { id: 'topic-1', name: 'Conversation starter', desc: 'Start a topic in the community.', glyph: '✉', pts: 10, n: function (s) { return s.topics; }, goal: 1 },
    { id: 'topic-5', name: 'Regular', desc: 'Start five topics.', glyph: '☰', pts: 20, n: function (s) { return s.topics; }, goal: 5 },
    { id: 'rounded', name: 'Well rounded', desc: 'Review a place, help someone and start a topic.', glyph: '❖', pts: 30,
      n: function (s) { return (s.reviews > 0) + (s.helped > 0) + (s.topics > 0); }, goal: 3 },
    { id: 'lv2', name: 'Discount unlocked', desc: 'Reach level 2 and unlock your first discount at Spearhead shops.', glyph: '%', pts: 20, n: function (s, c) { return c.level; }, goal: 2 },
    { id: 'lv6', name: 'Serious saver', desc: 'Reach level 6, worth 8% off at taking-part shops.', glyph: '◈', pts: 40, n: function (s, c) { return c.level; }, goal: 6 },
    { id: 'cert', name: 'Certified', desc: 'Earn a staff-verified certification.', glyph: '✦', pts: 60, n: function (s) { return Object.keys(s.certs || {}).length; }, goal: 1 },
    { id: 'visits-3', name: 'On the map', desc: 'Count visits to three places (on this device).', glyph: '⌖', pts: 5, deviceOnly: true, n: function (s, c) { return c.visits.length; }, goal: 3 },
    { id: 'both-sides', name: 'Repair and recycle', desc: 'Count a repair shop and a drop-off (on this device).', glyph: '⟳', pts: 10, deviceOnly: true,
      n: function (s, c) { var k = {}; c.visits.forEach(function (v) { k[v.kind] = 1; }); return (k.shop ? 1 : 0) + (k.dropoff ? 1 : 0); }, goal: 2 }
  ];

  function ctxFor(stats, uid) {
    var B = global.EcoBadges, lv = B ? B.level(B.xp(stats)).level : 1;
    var visits = global.EcoActivity && uid ? EcoActivity.list(uid).filter(function (v) { return v.kind === 'shop' || v.kind === 'dropoff'; }) : [];
    return { level: lv, visits: visits };
  }
  function list(stats, ctx) {
    return DEFS.map(function (d) {
      var n = d.n(stats, ctx), goal = typeof d.goal === 'function' ? d.goal(stats, ctx) : d.goal;
      var done = d.done ? d.done(stats, ctx) : n >= goal;
      return { id: d.id, name: d.name, desc: d.desc, glyph: d.glyph, pts: d.pts, n: Math.min(n, goal), goal: goal, done: done, deviceOnly: !!d.deviceOnly };
    });
  }
  function checklist(stats, ctx, signedIn) {
    return [
      { label: 'Create your account', done: !!signedIn, href: 'login.html' },
      { label: 'Count your first visit with “I went here”', done: ctx.visits.length >= 1, href: 'techhelp.html' },
      { label: 'Review a place you visited', done: stats.reviews >= 1, href: 'techhelp.html' },
      { label: 'Start a topic in the community', done: stats.topics >= 1, href: 'forum.html?new=1' },
      { label: 'Reach level 2 and unlock your first discount', done: ctx.level >= 2, href: 'techhelp.html' }
    ];
  }
  function nextUp(stats, ctx, k) {
    return list(stats, ctx).filter(function (a) { return !a.done && !a.deviceOnly; })
      .sort(function (a, b) { return (b.n / b.goal) - (a.n / a.goal); }).slice(0, k || 2);
  }
  function countFromStats(stats) { return list(stats, { level: global.EcoBadges ? EcoBadges.level(EcoBadges.xp(stats)).level : 1, visits: [] }).filter(function (a) { return a.done && !a.deviceOnly; }).length; }

  /* ---------------- wall ---------------- */
  function mountWall(host, uid) {
    if (!global.EcoBadges || !uid) return;
    EcoBadges.stats(uid).then(function (stats) {
      var ctx = ctxFor(stats, uid), items = list(stats, ctx), done = items.filter(function (a) { return a.done; });
      var wrap = el('section', 'ach-wrap'); wrap.setAttribute('aria-label', 'Achievements');

      var steps = checklist(stats, ctx, true);
      if (steps.some(function (s) { return !s.done; })) {
        var st = el('div', 'ach-card ach-start'); st.append(el('h2', '', 'Getting started: ' + steps.filter(function (s) { return s.done; }).length + ' of ' + steps.length));
        var bar = el('div', 'ach-bar'); var fill = el('span'); fill.style.width = Math.round(steps.filter(function (s) { return s.done; }).length / steps.length * 100) + '%'; bar.append(fill); st.append(bar);
        var ol = el('ol');
        steps.forEach(function (s) {
          var li = el('li', s.done ? 'done' : ''); li.append(el('span', 'dot', s.done ? '✓' : ''), el('span', '', s.label));
          if (!s.done) { var a = el('a', '', 'Go'); a.href = s.href; li.append(a); }
          ol.append(li);
        });
        st.append(ol); wrap.append(st);
      }

      var card = el('div', 'ach-card');
      var pts = done.reduce(function (t, a) { return t + a.pts; }, 0);
      card.append(el('h2', '', 'Achievements: ' + done.length + ' of ' + items.length + ' · ' + pts + ' points'));
      card.append(el('p', 'cl-muted', 'Earned from your reviews, approvals, helpful replies and topics, so they cannot be faked. Your level, which comes from badges, is what unlocks discounts.'));
      var grid = el('div', 'ach-grid');
      items.sort(function (a, b) { return (b.done - a.done) || ((b.n / b.goal) - (a.n / a.goal)); }).forEach(function (a) {
        var it = el('div', 'ach-item' + (a.done ? ' on' : ''));
        it.append(el('span', 'ico', a.glyph), el('h3', '', a.name), el('p', '', a.desc));
        if (!a.done) { var b = el('div', 'ach-bar'); var f = el('span'); f.style.width = Math.round(a.n / a.goal * 100) + '%'; b.append(f); it.append(b, el('span', 'pts', a.n + ' / ' + a.goal)); }
        else it.append(el('span', 'pts', '+' + a.pts + ' points' + (a.deviceOnly ? ' · this device' : '')));
        grid.append(it);
      });
      card.append(grid); wrap.append(card);
      host.append(wrap);
    });
  }

  /* ---------------- unlock pop-ups ---------------- */
  var toastHost = null;
  function toast(a) {
    if (!toastHost) { toastHost = el('div', 'ach-toast'); toastHost.setAttribute('role', 'status'); toastHost.setAttribute('aria-live', 'polite'); document.body.append(toastHost); }
    var d = el('div'); var tx = el('div');
    tx.append(el('strong', '', a.title || 'Achievement unlocked'), el('small', '', a.text));
    d.append(el('span', 'ico', a.glyph || '★'), tx); toastHost.append(d);
    setTimeout(function () { d.remove(); }, 6500);
  }
  function seenKey(uid) { return 'ecotekk-ach-seen:' + uid; }
  function check(uid, fresh) {
    if (!global.EcoBadges || !uid) return Promise.resolve();
    if (fresh) EcoBadges.forget(uid);
    return EcoBadges.stats(uid, fresh ? { fresh: true } : undefined).then(function (stats) {
      var items = list(stats, ctxFor(stats, uid)).filter(function (a) { return a.done; }), seen = null;
      try { seen = JSON.parse(localStorage.getItem(seenKey(uid)) || 'null'); } catch (e) { seen = null; }
      var ids = items.map(function (a) { return a.id; });
      if (!seen) {   // first time on this device: one summary, not a flood
        if (ids.length) toast({ title: 'Your achievements', text: 'You already have ' + ids.length + '. See them on your profile.', glyph: '★' });
      } else {
        var fresh2 = items.filter(function (a) { return seen.indexOf(a.id) < 0; });
        fresh2.slice(0, 3).forEach(function (a) { toast({ text: a.name + ' · +' + a.pts + ' points', glyph: a.glyph }); });
        if (fresh2.length > 3) toast({ title: 'More unlocked', text: '+' + (fresh2.length - 3) + ' more on your profile', glyph: '★' });
      }
      try { localStorage.setItem(seenKey(uid), JSON.stringify(ids)); } catch (e) { /* storage blocked */ }
    }).catch(function () { /* offline: try again next page */ });
  }
  function currentUid() { var u = global.EcotekkAuth && EcotekkAuth.currentUser(); return u && !u.isGuest ? u.uid : null; }
  function watch() {
    if (!global.EcotekkAuth) return;
    EcotekkAuth.ready.then(function () { var uid = currentUid(); if (uid && !(global.EcoClientele && EcoClientele.roleFor(uid))) check(uid, false); });
  }
  /* Called after something that could earn an achievement (a visit, a review). Firestore needs a moment to settle. */
  function recheck() { var uid = currentUid(); if (!uid) return; setTimeout(function () { check(uid, true); }, 1500); }

  global.EcoAchievements = { list: list, checklist: checklist, nextUp: nextUp, countFromStats: countFromStats, mountWall: mountWall, watch: watch, recheck: recheck, ctxFor: ctxFor };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})(window);
