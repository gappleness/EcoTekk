/* EcoTekk badges, levels and certifications. Everything here is DERIVED from documents that firestore.rules makes
   impossible to self-award, so none of it can be inflated from the browser:

     userStats/{uid}/credits/{postId_replyId}      the person who asked marked this member's forum reply helpful
     userStats/{uid}/approvals/{placeId__voterUid} another member approved this member's review of a place
     userStats/{uid}/reviewed/{placeId}            this member wrote a review of that place
     posts where authorUid == uid                  forum topics this member started
     userStats/{uid}/certs/{certId}                a certification badge, created by STAFF only (admin.html)
     certRequests/{uid}_{certId}                   the automatic "please review me" request (see ensureCertRequests)

   Public API (window.EcoBadges)
     stats(uid, {fresh})        -> Promise<stats>      { helped, approvals, approvedReviews, reviews, topics, certs:{id:true}, failed }
     tracks / TIERS / CERTS     the badge catalogue
     progress(stats)            -> [{ track, n, tiers:[{tier, earned}], current, next }]
     earnedBadges(stats)        -> [{ id, name, track, tone, glyph }]   (what the profile showcases)
     xp(stats) / level(xp)      -> number / { level, title, into, span, pct, next }
     certState(cert, stats, req, owned)
     ensureCertRequests(user, stats) -> Promise<{ [certId]: { state, note, justSent } }>
     reRequest(user, certId, stats)  -> Promise
     emblem(glyph, tone, locked) -> SVG element (the medal)
     chip(uid, opts)            -> <span> that fills itself in (stays hidden when there is nothing to show)
     helpedCount(uid) / tier(n) / label(n) / forget(uid)      (kept for older callers)  */
(function (global) {
  'use strict';

  var CAP = 200;          // most documents read per list; a "+" shows past this
  var TONES = ['bronze', 'silver', 'gold', 'emerald'];

  /* ---------------------------------- catalogue ---------------------------------- */
  var TRACKS = [
    { id: 'helper', title: 'Helper', glyph: 'lifebuoy', stat: 'helped',
      blurb: 'Answer questions in the community. Each time the person who asked marks your reply as helpful, it counts.',
      unit: ['helpful reply', 'helpful replies'], xp: 25,
      tiers: [{ at: 1, name: 'Helping hand' }, { at: 5, name: 'Fix-it friend' }, { at: 15, name: 'Tech guide' }, { at: 40, name: 'Community hero' }] },
    { id: 'voice', title: 'Trusted voice', glyph: 'thumb', stat: 'approvals',
      blurb: 'Write honest reviews of drop-offs and repair shops. Other members can approve a review that helped them.',
      unit: ['review approval', 'review approvals'], xp: 8,
      tiers: [{ at: 1, name: 'First nod' }, { at: 5, name: 'Trusted reviewer' }, { at: 15, name: 'Crowd favourite' }, { at: 40, name: 'Review legend' }] },
    { id: 'scout', title: 'Scout', glyph: 'star', stat: 'reviews',
      blurb: 'Rate the places you actually visited. Tap “I went here”, then leave a rating.',
      unit: ['review written', 'reviews written'], xp: 10,
      tiers: [{ at: 1, name: 'First review' }, { at: 5, name: 'Local scout' }, { at: 15, name: 'Field reporter' }, { at: 30, name: 'Area expert' }] }
  ];
  var TIERS = TRACKS[0].tiers;   // legacy: the helper tiers

  var CERTS = [
    { id: 'reviewer', name: 'Certified Reviewer', glyph: 'shield', tagline: 'Staff-verified: honest, useful place reviews.',
      needs: [{ key: 'approvals', n: 10, label: 'approvals on your reviews' }, { key: 'approvedReviews', n: 3, label: 'different reviews approved' }] },
    { id: 'helper', name: 'Certified Tech Guide', glyph: 'shield', tagline: 'Staff-verified: reliably helps people fix their devices.',
      needs: [{ key: 'helped', n: 15, label: 'replies marked helpful' }] }
  ];

  var XP = { helped: 25, approvals: 8, reviews: 10, topics: 5, topicsCap: 20, cert: 100 };
  var TITLES = [[1, 'Seedling'], [2, 'Sprout'], [4, 'Sapling'], [6, 'Grove keeper'], [8, 'Canopy'], [10, 'Evergreen'], [15, 'Old growth']];

  /* ---------------------------------- data ---------------------------------- */
  var cache = {};
  function db() { try { return global.firebase && firebase.apps.length ? firebase.firestore() : null; } catch (e) { return null; } }
  function empty() { return { helped: 0, approvals: 0, approvedReviews: 0, reviews: 0, topics: 0, certs: {}, failed: false }; }

  /* Admin "max out my account": admins/{uid}.maxed (public, only the admin themself can change it, see firestore.rules).
     When on, that admin's stats read as maxed out: every tier, every certification and the top level title. */
  function adminMax(uid) {
    var d = db(); if (!d || !uid) return Promise.resolve(false);
    return d.collection('admins').doc(uid).get().then(function (snap) { return !!(snap.exists && snap.data().maxed === true); }).catch(function () { return false; });
  }
  function applyMax(s) {
    var topTier = function (id) { var t = TRACKS.filter(function (x) { return x.id === id; })[0]; return t ? t.tiers[t.tiers.length - 1].at : 0; };
    s.helped = Math.max(s.helped, topTier('helper')); s.approvals = Math.max(s.approvals, topTier('voice'));
    s.reviews = Math.max(s.reviews, topTier('scout')); s.approvedReviews = Math.max(s.approvedReviews, 10);
    s.topics = Math.max(s.topics, XP.topicsCap);
    CERTS.forEach(function (c) { s.certs[c.id] = true; });
    var need = xpFor(TITLES[TITLES.length - 1][0]);           // XP needed to reach the highest level title
    var short = need - xp(s);
    if (short > 0) s.helped += Math.ceil(short / XP.helped);    // pad helpful replies until the top title is reached
    s.maxed = true; s.failed = false;
    return s;
  }
  function setMaxed(uid, on) {
    var d = db(); if (!d || !uid) return Promise.reject(new Error('Not signed in'));
    return d.collection('admins').doc(uid).update({ maxed: !!on }).then(function () { forget(uid); });
  }

  function stats(uid, opts) {
    if (!uid) return Promise.resolve(empty());
    if (cache[uid] && !(opts && opts.fresh)) return cache[uid];
    var d = db();
    if (!d) return Promise.resolve(empty());
    var s = empty();
    function safe(p) { return p.catch(function () { s.failed = true; return null; }); }
    var base = d.collection('userStats').doc(uid);
    var parts = [
      safe(base.collection('credits').limit(CAP).get().then(function (q) { s.helped = q.size; })),
      safe(base.collection('approvals').limit(CAP).get().then(function (q) {
        var places = {}; s.approvals = q.size;
        q.forEach(function (x) { var p = x.data().placeId || x.id.split('__')[0]; places[p] = 1; });
        s.approvedReviews = Object.keys(places).length;
      })),
      safe(base.collection('reviewed').limit(CAP).get().then(function (q) { s.reviews = q.size; })),
      safe(d.collection('posts').where('authorUid', '==', uid).limit(100).get().then(function (q) { s.topics = q.size; })),
      safe(base.collection('certs').limit(10).get().then(function (q) { q.forEach(function (x) { s.certs[x.id] = true; }); }))
    ];
    parts.push(adminMax(uid));
    cache[uid] = Promise.all(parts).then(function (r) { return r[r.length - 1] ? applyMax(s) : s; });
    return cache[uid];
  }
  function forget(uid) { delete cache[uid]; }

  /* ---------------------------------- tracks, tiers ---------------------------------- */
  function progress(s) {
    return TRACKS.map(function (t) {
      var n = s[t.stat] || 0, cur = null, next = null;
      var tiers = t.tiers.map(function (x, i) { var e = n >= x.at; if (e) cur = { tier: x, index: i }; else if (!next) next = { tier: x, index: i }; return { tier: x, index: i, earned: e }; });
      return { track: t, n: n, tiers: tiers, current: cur, next: next };
    });
  }
  function earnedBadges(s) {
    var out = [];
    progress(s).forEach(function (p) {
      p.tiers.forEach(function (x) { if (x.earned) out.push({ id: p.track.id + ':' + x.tier.at, name: x.tier.name, track: p.track.id, trackTitle: p.track.title, tone: TONES[x.index], glyph: p.track.glyph, tier: x.index }); });
    });
    CERTS.forEach(function (c) { if (s.certs && s.certs[c.id]) out.push({ id: 'cert:' + c.id, name: c.name, track: 'cert', trackTitle: 'Certification', tone: 'cert', glyph: 'shield', tier: 9 }); });
    return out;
  }
  /* the profile's showcase: certifications first, then each track's highest tier */
  function showcase(s) {
    var best = {}; var certs = [];
    earnedBadges(s).forEach(function (b) { if (b.track === 'cert') certs.push(b); else if (!best[b.track] || b.tier > best[b.track].tier) best[b.track] = b; });
    return certs.concat(Object.keys(best).map(function (k) { return best[k]; }).sort(function (a, b) { return b.tier - a.tier; }));
  }

  /* legacy helpers kept for older callers */
  function helpedCount(uid) { return stats(uid).then(function (s) { return s.helped; }); }
  function tier(n) {
    var cur = null, next = null;
    TIERS.forEach(function (t) { if (n >= t.at) cur = t; });
    for (var i = 0; i < TIERS.length; i++) if (n < TIERS[i].at) { next = TIERS[i]; break; }
    return cur ? { name: cur.name, next: next } : (next ? { name: '', next: next } : null);
  }
  function label(n) { return 'Helped ' + (n >= CAP ? CAP + '+' : n) + (n === 1 ? ' person' : ' people'); }

  /* ---------------------------------- XP and levels ---------------------------------- */
  function xpParts(s) {
    return [
      { key: 'helped', label: 'Helpful replies', n: s.helped || 0, each: XP.helped },
      { key: 'reviews', label: 'Reviews written', n: s.reviews || 0, each: XP.reviews },
      { key: 'approvals', label: 'Approvals on your reviews', n: s.approvals || 0, each: XP.approvals },
      { key: 'topics', label: 'Topics started', n: Math.min(s.topics || 0, XP.topicsCap), each: XP.topics },
      { key: 'certs', label: 'Certifications', n: Object.keys(s.certs || {}).length, each: XP.cert }
    ].map(function (p) { p.xp = p.n * p.each; return p; });
  }
  function xp(s) { return xpParts(s).reduce(function (a, p) { return a + p.xp; }, 0); }
  function xpFor(level) { return 25 * (level - 1) * (level - 1); }   // total XP needed to REACH a level
  function titleFor(level) { var t = TITLES[0][1]; TITLES.forEach(function (x) { if (level >= x[0]) t = x[1]; }); return t; }
  function level(total) {
    var L = Math.floor(Math.sqrt(total / 25)) + 1, lo = xpFor(L), hi = xpFor(L + 1);
    return { level: L, title: titleFor(L), total: total, into: total - lo, span: hi - lo, pct: Math.max(0, Math.min(1, (total - lo) / (hi - lo))), next: hi, nextTitle: titleFor(L + 1) };
  }

  /* ---------------------------------- certifications ---------------------------------- */
  function certProgress(cert, s) {
    return cert.needs.map(function (r) { var have = s[r.key] || 0; return { label: r.label, have: have, need: r.n, met: have >= r.n }; });
  }
  function meets(cert, s) { return certProgress(cert, s).every(function (p) { return p.met; }); }
  function snapshot(s) { return { helped: s.helped || 0, approvals: s.approvals || 0, approvedReviews: s.approvedReviews || 0, reviews: s.reviews || 0, topics: s.topics || 0 }; }

  function certState(cert, s, req, owned) {
    if (owned) return 'certified';
    if (req && req.status === 'pending') return 'pending';
    if (req && req.status === 'declined') return 'declined';
    if (req && req.status === 'revoked') return 'revoked';
    return meets(cert, s) ? 'ready' : 'locked';
  }

  /* Looks at the member's own requests and, for any milestone they have reached with no request yet, sends one to
     staff automatically. Staff decide in admin.html > Certifications. Safe to call on every profile load. */
  function ensureCertRequests(user, s) {
    var d = db(), out = {};
    if (!d || !user || user.isGuest) return Promise.resolve(out);
    var FV = firebase.firestore.FieldValue;
    return Promise.all(CERTS.map(function (c) {
      var owned = !!(s.certs && s.certs[c.id]);
      var ref = d.collection('certRequests').doc(user.uid + '_' + c.id);
      return ref.get().then(function (snap) {
        var req = snap.exists ? snap.data() : null;
        out[c.id] = { req: req, state: certState(c, s, req, owned), note: req && req.note || '', justSent: false };
        if (owned || req || !meets(c, s)) return;
        return ref.set({ uid: user.uid, name: String(user.name || 'Member').slice(0, 80), certId: c.id, status: 'pending', snapshot: snapshot(s), createdAt: FV.serverTimestamp(), updatedAt: FV.serverTimestamp() })
          .then(function () { out[c.id] = { req: { status: 'pending' }, state: 'pending', note: '', justSent: true }; })
          .catch(function () { out[c.id].state = 'ready'; });
      }).catch(function () { out[c.id] = { req: null, state: owned ? 'certified' : (meets(c, s) ? 'ready' : 'locked'), note: '', justSent: false, unavailable: true }; });
    })).then(function () { return out; });
  }
  function reRequest(user, certId, s) {
    var d = db(); if (!d || !user) return Promise.reject(new Error('Not signed in'));
    return d.collection('certRequests').doc(user.uid + '_' + certId).update({ status: 'pending', snapshot: snapshot(s), updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
  }

  /* ---------------------------------- emblems ---------------------------------- */
  var GLYPHS = {
    lifebuoy: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z', 'm5.6 5.6 3.7 3.7M14.7 14.7l3.7 3.7M18.4 5.6l-3.7 3.7M9.3 14.7l-3.7 3.7'],
    thumb: ['M7 11v9H4v-9h3Z', 'M7 11l3.6-7a2 2 0 0 1 2 .3c.5.4.8 1.1.7 1.8L12.8 9H19a2 2 0 0 1 2 2.4l-1.3 6.5A2 2 0 0 1 17.8 19H7'],
    star: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z'],
    shield: ['M12 2.5 4.5 5.4v5.7c0 4.6 3 8.3 7.5 10 4.5-1.7 7.5-5.4 7.5-10V5.4L12 2.5Z', 'm8.6 12 2.4 2.5 4.4-5'],
    leaf: ['M20.5 3.5C12 3.7 5.2 5.3 4 11.4c-.7 3.8 2 6.8 5.6 6.4C16 16.8 19.1 10.7 20.5 3.5Z', 'M3.5 21c3.2-5.8 7.2-9.2 12.1-12']
  };
  var uid = 0, NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, kids) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  /* A hexagonal medal. tone: bronze | silver | gold | emerald | cert. Colours come from CSS (badges.css). */
  function emblem(glyph, tone, locked) {
    var id = 'bdg' + (++uid);
    var root = svg('svg', { viewBox: '0 0 64 64', class: 'bd-emblem tone-' + tone + (locked ? ' is-locked' : ''), role: 'img', focusable: 'false' });
    var defs = svg('defs', {}, [
      svg('linearGradient', { id: id + 'a', x1: '0', y1: '0', x2: '1', y2: '1' }, [svg('stop', { offset: '0', class: 'bd-s1' }), svg('stop', { offset: '1', class: 'bd-s2' })]),
      svg('linearGradient', { id: id + 'b', x1: '0', y1: '1', x2: '1', y2: '0' }, [svg('stop', { offset: '0', class: 'bd-s3' }), svg('stop', { offset: '1', class: 'bd-s4' })])
    ]);
    var outer = svg('polygon', { points: '32,2.5 58,17.25 58,46.75 32,61.5 6,46.75 6,17.25', fill: 'url(#' + id + 'a)', class: 'bd-hex' });
    var inner = svg('polygon', { points: '32,8.5 52.8,20.5 52.8,43.5 32,55.5 11.2,43.5 11.2,20.5', fill: 'url(#' + id + 'b)', class: 'bd-face' });
    var g = svg('g', { transform: 'translate(18.4 18.4) scale(1.1)', class: 'bd-glyph', fill: 'none', 'stroke-width': '1.9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    (GLYPHS[glyph] || GLYPHS.leaf).forEach(function (d) { g.appendChild(svg('path', { d: d })); });
    root.append(defs, outer, inner, g);
    return root;
  }
  function medal(glyph, tone, locked, isNew) {
    var w = document.createElement('span'); w.className = 'bd-medal' + (isNew ? ' is-new' : '') + (locked ? ' is-locked' : '');
    w.appendChild(emblem(glyph, tone, locked)); return w;
  }

  /* ---------------------------------- chips (forum, reviews) ---------------------------------- */
  /* opts.only: 'certs' shows just the certification badge (cheap, used on review lists) */
  function chip(uid, opts) {
    opts = opts || {};
    var wrap = document.createElement('span'); wrap.className = 'badge-chips'; wrap.hidden = true;
    var d = db(); if (!uid || !d) return wrap;
    var job = opts.only === 'certs'
      ? Promise.all([d.collection('userStats').doc(uid).collection('certs').limit(5).get().then(function (q) { var s = empty(); q.forEach(function (x) { s.certs[x.id] = true; }); return s; }).catch(function () { return empty(); }), adminMax(uid)])
          .then(function (r) { return r[1] ? applyMax(r[0]) : r[0]; })
      : stats(uid);
    job.then(function (s) {
      CERTS.forEach(function (c) {
        if (!(s.certs && s.certs[c.id])) return;
        var b = document.createElement('span'); b.className = 'badge-chip cert'; b.textContent = '✓ ' + c.name; b.title = c.tagline; wrap.appendChild(b);
      });
      if (opts.only !== 'certs' && global.EcoAchievements) {
        var an = EcoAchievements.countFromStats(s);
        if (an) { var ac = document.createElement('span'); ac.className = 'badge-chip'; ac.textContent = '◆ ' + an + (an === 1 ? ' achievement' : ' achievements'); ac.title = 'Achievements earned from reviews, approvals, helpful replies and topics'; wrap.appendChild(ac); }
      }
      if (opts.only !== 'certs') {
        var best = null;
        progress(s).forEach(function (p) { if (p.current && (!best || p.current.index >= best.index)) best = { index: p.current.index, name: p.current.tier.name, track: p.track, n: p.n }; });
        if (best) {
          var c2 = document.createElement('span'); c2.className = 'badge-chip tone-' + TONES[best.index];
          c2.textContent = '★ ' + best.name + (best.track.id === 'helper' ? ' · ' + label(best.n) : '');
          c2.title = best.track.title + ': ' + best.n + ' ' + best.track.unit[best.n === 1 ? 0 : 1];
          wrap.appendChild(c2);
        }
      }
      wrap.hidden = !wrap.children.length;
    });
    return wrap;
  }

  global.EcoBadges = {
    CAP: CAP, TONES: TONES, TRACKS: TRACKS, TIERS: TIERS, CERTS: CERTS, XP: XP,
    stats: stats, forget: forget, isMaxed: adminMax, setMaxed: setMaxed, progress: progress, earnedBadges: earnedBadges, showcase: showcase,
    xpParts: xpParts, xp: xp, xpFor: xpFor, level: level,
    certProgress: certProgress, meets: meets, certState: certState, snapshot: snapshot, ensureCertRequests: ensureCertRequests, reRequest: reRequest,
    emblem: emblem, medal: medal, chip: chip,
    helpedCount: helpedCount, tier: tier, label: label
  };
})(window);
