/* EcoTekk shared tracker engine, used by ewaste.js (drop-offs) and techhelp.js (repair shops).
   Both pages get the same: embedded map, automatic location, filters, popularity-ranked cards with Spearhead
   (clientele) listings on top, contact actions, a comparison strip and an "I went here" community tally.

   "I went here" tally storage
   ---------------------------
   Counts are stored in the Firestore collection that explore.html's "Community pulse" already uses
   (issueReports), under prefixed ids such as  shop-<id>  and  dropoff-<id>.
   Those security rules are already published (explore.html works), so no extra rules deployment is needed.
   (The earlier version wrote to a separate shopVisits collection; if its rules were never published in the
   Firebase console every read failed, which showed as "The tally is unavailable right now.")
   RANKING (changed): Spearhead listings first (see clientele.js), then by popularity = the "I went here" count,
   then rating, then distance. Distance is still shown on every card, measured from the visitor's current location. */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function haversineKm(aLat, aLng, bLat, bLng) {
    var R = 6371, dLat = (bLat - aLat) * Math.PI / 180, dLng = (bLng - aLng) * Math.PI / 180;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function barCount(km) { return km < 4 ? 4 : km < 8 ? 3 : km < 15 ? 2 : 1; }

  function init(cfg) {
    var SITES = cfg.sites;
    var DEFAULT_ORIGIN = cfg.defaultOrigin || { lat: 14.2110, lng: 121.1650 };
    var located = false, origin = { lat: DEFAULT_ORIGIN.lat, lng: DEFAULT_ORIGIN.lng }, accuracy = NaN;

    /* ---------- location from URL (home.html sends ?lat=&lng=) ---------- */
    (function readParams() {
      var p = new URLSearchParams(location.search);
      if (p.get('fallback') === '1') return;
      var lat = parseFloat(p.get('lat')), lng = parseFloat(p.get('lng')), acc = parseFloat(p.get('accuracy'));
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        located = true; origin = { lat: lat, lng: lng }; accuracy = acc;
      }
    })();

    var ranked = [];            // every listing with .dist, nearest first
    var pins = {};              // tally id -> true for the Spearhead listings pinned for THIS visitor
    var area = { region: null, prov: null, regionName: '', scope: 'auto', used: 'near', note: '' };
    var limit = 12;             // cards shown before "Show more"
    var gps = null;             // the visitor's real position once known, so picking a region and going back to Automatic restores it
    var SP = (global.EcoClientele && EcoClientele.SPEAR) || { cap: 5, min: 3, nearKm: 25 };

    function isSpear(s) { return !!(global.EcoClientele && EcoClientele.isSpotlight(tallyId(s))); }   // has an active paid plan
    function popularity(s) { var c = counts[tallyId(s)]; return c > 0 ? c : 0; }
    function ratingOf(s) { var r = global.EcoReviews && EcoReviews.average ? EcoReviews.average(tallyId(s)) : null; return r ? r.mean : 0; }
    function rank() {
      ranked = SITES.map(function (s) {
        return Object.assign({}, s, { dist: haversineKm(origin.lat, origin.lng, s.lat, s.lng) });
      }).sort(function (a, b) { return a.dist - b.dist; });
    }
    function nearestOf(list) { return list.slice().sort(function (a, b) { return a.dist - b.dist; })[0]; }
    function byPopularity(a, b) { return (popularity(b) - popularity(a)) || (ratingOf(b) - ratingOf(a)) || (a.dist - b.dist); }

    /* ---------- "your area" ----------
       Region and province come from the closest listing (when one is within 80 km), else from the nearest regional hub.
       Choosing a region in the Area menu overrides that and starts distances from that region's hub. */
    function detectArea() {
      var R = global.EcoRegions, chosen = areaSel ? areaSel.value : 'auto';
      var code = /^[A-Z][A-Za-z-]*$/.test(chosen) && chosen !== 'auto' && R && R.byCode(chosen) ? chosen : null;
      area.scope = code ? 'region' : chosen;
      if (code) {
        area.region = code; area.prov = null; area.regionName = R.byCode(code).name;
        origin = { lat: R.byCode(code).lat, lng: R.byCode(code).lng };   // an explicit region choice wins over GPS: distances start at that region's main city
        return;
      }
      if (gps) origin = gps;
      var near = ranked.filter(function (x) { return x.region; })[0];
      if (near && near.dist <= 80) { area.region = near.region; area.prov = near.prov || null; }
      else if (R) { var r = R.nearestRegion(origin.lat, origin.lng); area.region = r.code; area.prov = null; }
      area.regionName = R && R.byCode(area.region) ? R.byCode(area.region).name : '';
    }
    /* 0 = within nearKm of the visitor, 1 = same province, 2 = same region, 3 = elsewhere in the Philippines */
    function tierOf(s) {
      if (s.dist <= SP.nearKm) return 0;
      if (area.prov && s.prov === area.prov) return 1;
      if (area.region && s.region === area.region) return 2;
      return 3;
    }
    function dayKey() { var d = new Date(); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
    function seeded(id) { var h = 0, k = id + dayKey(); for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h; }

    /* Spearhead pins. At most SP.cap businesses are pinned for a visitor: the closest tier first, widening province ->
       region -> country only while fewer than SP.min have been found. If more businesses than slots subscribe in one
       tier they rotate daily, so exposure is shared instead of going to whoever signed up first. */
    function pickPins(matches) {
      var picked = [], spear = matches.filter(isSpear);
      for (var t = 0; t <= 3 && picked.length < SP.cap; t++) {
        var tier = spear.filter(function (s) { return tierOf(s) === t; }).sort(function (a, b) { return seeded(tallyId(a)) - seeded(tallyId(b)); });
        for (var i = 0; i < tier.length && picked.length < SP.cap; i++) picked.push(tier[i]);
        if (picked.length >= SP.min) break;
      }
      return picked.sort(function (a, b) { return (tierOf(a) - tierOf(b)) || byPopularity(a, b); });
    }

    var mapFrame = $('mapFrame'), statusEl = $('mapStatus'), list = $('sitesList'), meta = $('resultsMeta');
    var locLabel = $('locLabel'), actions = $('locationActions'), notice = $('filterNotice');
    var selects = Array.prototype.slice.call(document.querySelectorAll('select[data-filter]'));

    function placeQuery(s) { return s.name + ', ' + s.addr; }
    function tallyId(s) { return (cfg.tallyPrefix + s.id).toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 60); }
    function values() {
      var v = {};
      selects.forEach(function (s) { v[s.getAttribute('data-filter')] = s.value; });
      return v;
    }
    function showSite(s) {
      mapFrame.src = 'https://www.google.com/maps?q=' + encodeURIComponent(placeQuery(s)) + '&z=16&output=embed';
      statusEl.textContent = 'Showing: ' + s.name;
    }
    function directionsUrl(s) {
      return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(placeQuery(s)) +
        '&travelmode=driving' + (located ? '&origin=' + encodeURIComponent(origin.lat + ',' + origin.lng) : '');
    }
    function paintLocation() {
      var useBtn = $('useLocation');
      if (located) {
        locLabel.textContent = 'Distances are measured from your current location. ' + cfg.locatedHint;
        actions.hidden = false;
        actions.replaceChildren();
        var dot = el('span', 'location-dot'); dot.setAttribute('aria-hidden', 'true');
        var acc = Number.isFinite(accuracy) && accuracy >= 0 ? ' · estimated accuracy ±' + Math.round(accuracy) + ' m' : ' · approximate browser location';
        actions.append(dot, el('strong', '', 'You are here'), el('span', '', acc));
        if (useBtn) useBtn.hidden = true;
      } else {
        locLabel.textContent = cfg.defaultHint;
        actions.hidden = true;
        if (useBtn) useBtn.hidden = false;
      }
    }

    /* ------------------------------------------------------------------
       "I went here" tally
       ------------------------------------------------------------------ */
    var db = null, auth = null, user = null;
    try {
      if (global.firebase && firebase.apps && firebase.apps.length) { db = firebase.firestore(); auth = firebase.auth(); }
    } catch (e) { db = null; auth = null; }

    var COLL = 'issueReports';
    var counts = {}, reported = {}, busy = {}, failed = {}, notes = {};
    // Guests (anonymous sessions) are view-only: only members with a real account can count a visit.
    function isMember() { return !!(user && !user.isAnonymous); }

    function updateRow(id) {
      if (global.EcoReviews) global.EcoReviews.visitChanged(id);
      var rows = list.querySelectorAll('[data-tally-row="' + id + '"]');
      rows.forEach(function (row) {
        var num = row.querySelector('.went-num'), lbl = row.querySelector('.went-label');
        var btn = row.querySelector('.went-btn'), msg = row.querySelector('.went-msg');
        var c = counts[id];
        num.textContent = (c === undefined || c === null) ? '–' : c.toLocaleString();
        lbl.textContent = (c === 1) ? 'person went here' : 'people went here';
        btn.classList.remove('is-done');
        if (!db || failed[id]) {
          btn.disabled = true; btn.textContent = 'I went here';
          msg.textContent = db ? 'The tally is unavailable right now.' : 'The tally is not connected on this page yet.';
          return;
        }
        if (reported[id]) {
          // Counted: the same button now undoes it.
          btn.disabled = !!busy[id]; btn.classList.add('is-done'); btn.setAttribute('aria-pressed', 'true');
          btn.textContent = busy[id] ? 'Removing…' : '✓ Counted · Undo';
          msg.textContent = notes[id] || 'Thanks. Tap again to undo.'; return;
        }
        btn.setAttribute('aria-pressed', 'false');
        if (!isMember()) {
          btn.disabled = false; btn.textContent = 'Sign in to count yours';
          msg.textContent = user && user.isAnonymous ? 'Guests can look but not count. Sign in or sign up to add yours.' : (notes[id] || '');
          return;
        }
        btn.disabled = !!busy[id]; btn.textContent = 'I went here'; msg.textContent = notes[id] || '';
      });
    }
    function updateAll() { SITES.forEach(function (s) { updateRow(tallyId(s)); }); }

    function remember(s) {
      if (user && global.EcoActivity) EcoActivity.add(user.uid, { id: tallyId(s), kind: cfg.activityKind, label: s.name, href: cfg.page });
    }

    var live = {};   // ids whose card exists and whose tally/ratings are subscribed. Only listings actually shown are subscribed.
    function checkReported() {
      if (!db || !user) return;
      var uid = user.uid;
      SITES.forEach(function (s) {
        var id = tallyId(s); if (!live[id]) return;
        db.collection(COLL).doc(id).collection('reporters').doc(uid).get().then(function (snap) {
          if (!user || user.uid !== uid) return;
          if (snap.exists) { reported[id] = true; remember(s); updateRow(id); }
        }).catch(function () { /* offline: ignore */ });
      });
    }
    function goLive(s) {
      var id = tallyId(s); if (live[id]) return; live[id] = true;
      if (db) {
        db.collection(COLL).doc(id).onSnapshot(function (snap) {
          failed[id] = false;
          counts[id] = snap.exists ? (Number(snap.data().count) || 0) : 0;
          updateRow(id); scheduleOrder();
        }, function (err) {
          console.warn('EcoTekk tally read failed for', id, err && err.code);
          failed[id] = true; counts[id] = null; updateRow(id);
        });
        if (user) db.collection(COLL).doc(id).collection('reporters').doc(user.uid).get().then(function (snap) {
          if (snap.exists) { reported[id] = true; remember(s); updateRow(id); }
        }).catch(function () { /* offline: ignore */ });
      }
    }

    function siteById(id) { return SITES.filter(function (s) { return tallyId(s) === id; })[0]; }

    function toggleVisit(id) {
      if (!db) return;
      if (!isMember()) { location.href = 'login.html?next=' + encodeURIComponent(cfg.page + location.search); return; }
      if (busy[id]) return;
      if (reported[id]) removeVisit(id); else addVisit(id);
    }

    function addVisit(id) {
      busy[id] = true; notes[id] = 'Adding yours…'; updateRow(id);
      var ref = db.collection(COLL).doc(id), uid = user.uid;
      var batch = db.batch();
      batch.set(ref.collection('reporters').doc(uid), { createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      batch.set(ref, { count: firebase.firestore.FieldValue.increment(1) }, { merge: true });
      batch.commit().then(function () {
        busy[id] = false; reported[id] = true; notes[id] = 'Thanks. Your visit was added. Tap again to undo.';
        var s = siteById(id); if (s) remember(s);
        updateRow(id);
        if (global.EcoAchievements) EcoAchievements.recheck();
      }).catch(function (err) {
        console.warn('EcoTekk tally write failed for', id, err && err.code);
        busy[id] = false;
        // A rejected batch usually means this account/guest session already counted this place.
        ref.collection('reporters').doc(uid).get().then(function (s) {
          if (s.exists) { reported[id] = true; notes[id] = 'You already counted this one. Tap again to undo.'; }
          else notes[id] = 'Could not add yours right now. Please try again later.';
          updateRow(id);
        }).catch(function () { notes[id] = 'Could not add yours right now. Please try again later.'; updateRow(id); });
      });
    }

    function removeVisit(id) {
      busy[id] = true; notes[id] = 'Removing yours…'; updateRow(id);
      var ref = db.collection(COLL).doc(id), uid = user.uid;
      var batch = db.batch();
      batch.delete(ref.collection('reporters').doc(uid));
      batch.update(ref, { count: firebase.firestore.FieldValue.increment(-1) });
      batch.commit().then(function () {
        busy[id] = false; reported[id] = false; notes[id] = 'Removed. Your visit is no longer counted.';
        if (global.EcoActivity) EcoActivity.remove(uid, id);
        updateRow(id);
      }).catch(function (err) {
        console.warn('EcoTekk tally undo failed for', id, err && err.code);
        busy[id] = false;
        notes[id] = err && err.code === 'permission-denied'
          ? 'Undo is not enabled yet. The updated Firestore rules need to be published.'
          : 'Could not undo right now. Please try again later.';
        updateRow(id);
      });
    }

    /* ---------- filtering + rendering ---------- */
    function filtered() {
      var v = values();
      return ranked.filter(function (s) { return cfg.matches(s, v); });
    }

    var ICON_MSG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z"/></svg>';
    var cards = {};   // site id -> card parts. Cards are built once and re-ordered, so open rating forms are never lost.

    function buildCard(s) {
      var id = tallyId(s);
      var card = el('div', 'site-card');
      var signal = el('div', 'site-signal');
      var body = el('div', 'site-body');
      var flags = el('div', 'site-flags');
      var tags = el('div', 'shop-tags');
      cfg.tags(s).forEach(function (t) { tags.appendChild(el('span', 'shop-tag', t)); });
      var tagline = el('p', 'site-tagline'); tagline.hidden = true;
      var metaRow = el('div', 'meta');
      metaRow.append(el('span', s.open ? 'open' : '', s.hours), el('span', '', s.phone || 'Phone not verified'));
      var compare = el('ul', 'compare-row'); compare.setAttribute('aria-label', 'How this compares with the other listings');
      var perk = el('div', 'perk-row'); perk.hidden = true;
      var extra = el('div', 'spear-extra'); extra.hidden = true;
      var links = el('div', 'site-links');

      var went = el('div', 'went-row'); went.setAttribute('data-tally-row', id);
      var cnt = el('div', 'went-count'); cnt.setAttribute('aria-live', 'polite');
      cnt.append(el('span', 'went-num', '–'), el('span', 'went-label', 'people went here'));
      var btn = el('button', 'went-btn', 'I went here'); btn.type = 'button'; btn.setAttribute('data-went', id);
      went.append(cnt, btn, el('p', 'went-msg'));
      var rateHost = el('div', 'rate-host'); rateHost.setAttribute('data-rate-host', id);

      var head = el('div', 'site-head'), quick = el('span', 'site-quick');
      head.append(el('h2', '', s.name), quick);
      var more = el('details', 'card-more');
      more.append(el('summary', '', 'Compare, reviews and details'), compare);
      var detail = cfg.detail ? cfg.detail(s) : '';
      if (detail) more.appendChild(el('p', 'shop-detail', detail));
      more.append(rateHost, el('p', 'shop-src', 'Listed via ' + s.src));
      // Contact actions and the visit button stay in view; everything that makes the card long is folded into "more".
      body.append(flags, head, tagline, tags, el('p', 'addr', s.addr), metaRow, links, extra, perk, went, more);
      card.append(signal, body);
      cards[id] = { card: card, signal: signal, quick: quick, flags: flags, tagline: tagline, compare: compare, extra: extra, perk: perk, links: links, rateHost: rateHost };
      if (global.EcoReviews) global.EcoReviews.mount(rateHost, id, s.name, function () { return !!reported[id]; });
      return cards[id];
    }

    function chip(label, value, tone) {
      var li = el('li', tone ? 'is-' + tone : '');
      li.append(el('span', 'k', label), el('strong', '', value));
      return li;
    }

    function decorate(s, ctx) {
      var id = tallyId(s), c = cards[id] || buildCard(s);
      var rec = global.EcoClientele ? EcoClientele.get(id) : null;
      var spot = !!pins[id], plan = isSpear(s);
      c.card.classList.toggle('is-spotlight', spot); c.card.classList.toggle('is-spearhead', spot);

      c.signal.replaceChildren();
      var bars = el('div', 'bars');
      for (var i = 0; i < 4; i++) bars.appendChild(el('span', i < barCount(s.dist) ? 'on' : ''));
      c.signal.append(bars, document.createTextNode('~' + s.dist.toFixed(1) + ' km'));

      c.flags.replaceChildren();
      if (spot) c.flags.append(EcoClientele.spearTag());
      if (rec && rec.verified && plan) c.flags.append(el('span', 'flag flag-ok', 'Verified business'));
      if (!spot && ctx.topId === id) c.flags.append(el('span', 'flag flag-pop', 'Most visited'));
      c.flags.hidden = !c.flags.children.length;

      var tl = rec && rec.profile && rec.profile.tagline;
      c.tagline.textContent = spot && tl ? tl : ''; c.tagline.hidden = !(spot && tl);
      if (spot && ctx.tier[id] > 0) c.flags.append(el('span', 'flag flag-area', ctx.tier[id] === 1 ? 'Nearest Spearhead in ' + (area.prov || 'your province') : ctx.tier[id] === 2 ? 'Nearest Spearhead in ' + area.regionName : 'Spearhead · ' + (s.prov || 'elsewhere in the Philippines')));
      c.flags.hidden = !c.flags.children.length;

      /* how this listing compares with the others */
      c.compare.replaceChildren();
      var pr = ctx.popRank[id], n = SITES.length;
      c.compare.append(chip('Visits', counts[id] > 0 ? '#' + pr + ' of ' + n + ' · ' + counts[id].toLocaleString() : (counts[id] === 0 ? 'None counted yet' : '–'), counts[id] > 0 && pr === 1 ? 'good' : ''));
      var r = global.EcoReviews && EcoReviews.average ? EcoReviews.average(id) : null;
      if (r) {
        var diff = ctx.avgRating !== null && ctx.ratedCount > 1 ? r.mean - ctx.avgRating : null;
        c.compare.append(chip('Rating', r.mean.toFixed(1) + ' ★ (' + r.count + ')' + (diff !== null ? ' · ' + (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' vs avg' : ''), diff !== null && diff > 0.05 ? 'good' : ''));
      } else c.compare.append(chip('Rating', 'Not rated yet'));
      var farther = s.dist - ctx.nearestDist;
      c.compare.append(chip('Distance', s.dist.toFixed(1) + ' km · ' + (farther < 0.05 ? 'nearest listed' : '+' + farther.toFixed(1) + ' km vs nearest'), farther < 0.05 ? 'good' : ''));
      if (plan && rec.profile) {
        if (rec.profile.priceRange) c.compare.append(chip('Price', rec.profile.priceRange));
        if (rec.profile.turnaround) c.compare.append(chip('Turnaround', rec.profile.turnaround));
        if (rec.profile.warranty) c.compare.append(chip('Warranty', rec.profile.warranty));
      }

      var qr = global.EcoReviews && EcoReviews.average ? EcoReviews.average(id) : null, qn = counts[id] > 0 ? counts[id] : 0;
      c.quick.textContent = (qr ? '★ ' + qr.mean.toFixed(1) + ' (' + qr.count + ')' : 'Not rated') + (qn ? ' · ' + qn.toLocaleString() + ' went' : '');

      /* contact actions. Each one does a different job: no duplicates. */
      c.links.replaceChildren();
      var show = el('button', 'visit map-site-btn', 'Show on map'); show.type = 'button'; show.setAttribute('data-site', s.id);
      var dir = el('a', 'visit directions-link', 'Get directions ↗'); dir.href = directionsUrl(s); dir.target = '_blank'; dir.rel = 'noopener';
      c.links.append(show, dir);
      if (s.phone) { var call = el('a', 'visit', 'Call'); call.href = 'tel:' + s.phone.replace(/[^\d+]/g, ''); c.links.appendChild(call); }
      if (rec && rec.ownerUid) {
        var msg = el('button', 'visit msg-btn'); msg.type = 'button'; msg.setAttribute('data-site', id); msg.setAttribute('data-name', s.name);
        msg.innerHTML = ICON_MSG + ' Message'; c.links.appendChild(msg);
      }
      if (plan) {
        var pg = el('a', 'visit visit-page', 'Shop page'); pg.href = 'shop.html?id=' + encodeURIComponent(id); c.links.appendChild(pg);
        if (rec.profile && rec.profile.website) { var web = el('a', 'visit', 'Website ↗'); web.href = rec.profile.website; web.target = '_blank'; web.rel = 'noopener noreferrer'; c.links.appendChild(web); }
      }

      /* the business's own video and brand link (Spearhead only). Rebuilt only when they change, so an open video is not reset by re-ordering. */
      var sig = spot ? JSON.stringify([EcoClientele.mediaUrl(rec), rec.mod && rec.mod.hideBrand, rec.profile.website, rec.profile.brandName]) : '';
      if (c.extraSig !== sig) {
        c.extraSig = sig; c.extra.replaceChildren();
        if (spot) {
          var pl = EcoClientele.videoPlayer(EcoClientele.mediaUrl(rec), 'Watch ' + s.name), bc = EcoClientele.brandCard(rec);
          if (pl) c.extra.append(pl); if (bc) c.extra.append(bc);
        }
        c.extra.hidden = !c.extra.children.length;
      }

      /* badge discount */
      c.perk.replaceChildren();
      var offers = plan && rec.profile && rec.profile.discountOn;
      c.perk.hidden = !offers;
      if (offers) {
        var cap = rec.profile.discountMax;
        c.perk.append(el('strong', '', 'Badge discount: up to ' + cap + '% off'), el('span', '', ' for members with level ' + EcoClientele.LADDER[0].level + '+ badges.'));
        var mine = user && !user.isAnonymous ? EcoClientele.vouchersFor(id).filter(function (v) { return v.uid === user.uid && !v.redeemed; })[0] : null;
        if (mine) {
          var code = el('p', 'perk-code'); code.append(document.createTextNode('Your code: '), el('code', '', mine.code), document.createTextNode(' · ' + mine.pct + '% off. Show it at the counter.'));
          c.perk.append(code);
        } else {
          var claimBtn = el('button', 'visit perk-claim', 'Get my discount code'); claimBtn.type = 'button'; claimBtn.setAttribute('data-site', id);
          c.perk.append(claimBtn, el('span', 'perk-note', ''));
        }
      }
      return c;
    }

    function orderContext(list) {
      var popSorted = list.slice().sort(byPopularity);
      var popRank = {}; popSorted.forEach(function (x, i) { popRank[tallyId(x)] = i + 1; });
      var rated = list.map(ratingOf).filter(function (m) { return m > 0; });
      var top = popSorted[0] && popularity(popSorted[0]) > 0 ? tallyId(popSorted[0]) : null;
      var tier = {}; list.forEach(function (x) { tier[tallyId(x)] = tierOf(x); });
      return {
        popRank: popRank, topId: top, ratedCount: rated.length, tier: tier, n: list.length,
        avgRating: rated.length ? rated.reduce(function (a, b) { return a + b; }, 0) / rated.length : null,
        nearestDist: list.length ? Math.min.apply(null, list.map(function (x) { return x.dist; })) : 0
      };
    }

    var SCOPE_NAME = ['within ' + SP.nearKm + ' km of you', 'in your province', 'in your region', 'anywhere in the Philippines'];
    /* Work out what to show: Spearhead pins first, then everything inside the chosen area ranked by popularity. */
    function computeVisible() {
      detectArea();
      var matches = filtered(), tier = 0;
      var pick = area.scope;
      if (pick === 'near') tier = 0; else if (pick === 'prov') tier = 1; else if (pick === 'region') tier = 2; else if (pick === 'nation') tier = 3;
      else { tier = 0; while (tier < 3 && matches.filter(function (s) { return tierOf(s) <= tier; }).length < 3) tier++; }   // automatic: widen until there are at least 3
      if (pick === 'prov' && !area.prov) tier = 2;
      area.used = tier;
      var picked = pickPins(matches);
      pins = {}; picked.forEach(function (s) { pins[tallyId(s)] = true; });
      var regular = matches.filter(function (s) { return !pins[tallyId(s)] && tierOf(s) <= tier; }).sort(byPopularity);
      var where = SCOPE_NAME[tier];
      area.note = (pick === 'auto' && tier > 0 ? 'Nothing matched ' + SCOPE_NAME[0] + (tier === 1 ? ', so this widens to your province.' : tier === 2 ? ', so this widens to ' + area.regionName + '.' : ', so this shows the whole Philippines.') : '') ;
      return { list: picked.concat(regular), pinned: picked.length, where: where, total: matches.length };
    }

    function renderSites() {
      var v = values(), vis = computeVisible(), chosen = vis.list;
      var active = cfg.describeFilters(v);
      meta.textContent = chosen.length
        ? chosen.length + ' ' + (chosen.length === 1 ? cfg.noun : cfg.nounPlural) + ' ' + vis.where + (area.regionName && area.scope !== 'nation' ? ' (' + area.regionName + ')' : '') + (active ? ' · ' + active : '') + ' · Spearhead listings first, then most visited · ' + cfg.metaTail
        : 'No matching ' + cfg.nounPlural;
      if (notice) notice.textContent = cfg.filterNote(v, vis.total) + (area.note ? ' ' + area.note : '');
      if (!chosen.length) { list.replaceChildren(el('p', 'empty-note', cfg.emptyMessage(v))); return; }
      var shown = chosen.slice(0, Math.max(limit, vis.pinned));
      shown.forEach(goLive);
      var ctx = orderContext(shown);
      var nodes = shown.map(function (s) { return decorate(s, ctx).card; });
      if (chosen.length > shown.length) {
        var more = el('button', 'et-btn ghost show-more', 'Show ' + Math.min(12, chosen.length - shown.length) + ' more (' + (chosen.length - shown.length) + ' left)'); more.type = 'button';
        more.onclick = function () { limit += 12; renderSites(); };
        nodes.push(more);
      }
      list.replaceChildren.apply(list, nodes);
      updateAll();
    }

    var orderTimer = 0;
    function scheduleOrder() {
      clearTimeout(orderTimer);
      orderTimer = setTimeout(function () { rank(); renderSites(); }, 250);
    }

    /* After a filter change, point the map at the nearest match to the visitor. */
    function focusFirstMatch() {
      var c = filtered().filter(function (s) { return tierOf(s) <= area.used; });
      if (c.length) showSite(nearestOf(c));
    }

    /* ---------- events ---------- */
    list.addEventListener('click', function (e) {
      var showBtn = e.target.closest('.map-site-btn');
      if (showBtn) {
        var s = SITES.filter(function (x) { return x.id === showBtn.getAttribute('data-site'); })[0];
        if (s) { showSite(s); mapFrame.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
      }
      var msgBtn = e.target.closest('.msg-btn');
      if (msgBtn) { EcoClientele.openMessage(msgBtn.getAttribute('data-site'), msgBtn.getAttribute('data-name')); return; }
      var claimBtn = e.target.closest('.perk-claim');
      if (claimBtn) { claimDiscount(claimBtn); return; }
      var went = e.target.closest('.went-btn');
      if (went) toggleVisit(went.getAttribute('data-went'));
    });

    function claimDiscount(btn) {
      var id = btn.getAttribute('data-site'), note = btn.parentNode.querySelector('.perk-note');
      if (!isMember()) { location.href = 'login.html?next=' + encodeURIComponent(cfg.page + location.search); return; }
      note.textContent = ' Checking your badges…';
      EcoClientele.myLevel().then(function (me) {
        try { EcoClientele.claimVoucher(id, { uid: user.uid, name: me && me.name }, me ? me.level : 1); }
        catch (err) { note.textContent = ' ' + err.message; }
      });
    }

    $('showAll').onclick = function () {
      mapFrame.src = 'https://www.google.com/maps?q=' + encodeURIComponent(cfg.exploreQuery(values()) + ' near ' + (located ? origin.lat + ',' + origin.lng : 'Calamba Laguna')) + '&output=embed';
      statusEl.textContent = cfg.exploreStatus;
    };
    selects.forEach(function (s) {
      s.addEventListener('change', function () { limit = 12; renderSites(); focusFirstMatch(); });
    });

    /* ---------- location: asked for automatically, button only appears if it did not work ---------- */
    function applyPosition(pos) {
      located = true; origin = { lat: pos.coords.latitude, lng: pos.coords.longitude }; gps = origin; accuracy = pos.coords.accuracy;
      paintLocation(); rank(); renderSites(); focusFirstMatch();
      statusEl.textContent = 'Distances updated from your current location. The map shows the nearest match.';
    }
    function locationFailed(err) {
      var b = $('useLocation'); if (b) b.disabled = false;
      statusEl.textContent = err && err.code === 1
        ? 'Location is blocked, so distances use the Calamba default area. Allow location for this site in your browser, then tap Use my location.'
        : 'Could not get your location, so distances use the Calamba default area.';
    }
    function locate() {
      var b = $('useLocation');
      if (!navigator.geolocation) { statusEl.textContent = 'This browser cannot share its location. Distances use the Calamba default area.'; return; }
      if (b) b.disabled = true;
      statusEl.textContent = 'Finding your location…';
      navigator.geolocation.getCurrentPosition(function (pos) { if (b) b.disabled = false; applyPosition(pos); }, locationFailed, { enableHighAccuracy: false, timeout: 30000, maximumAge: 300000 });
    }
    $('useLocation').onclick = locate;

    /* ---------- Area picker: automatic by default; or fix the scope, or pick any region of the Philippines ---------- */
    var areaSel = null;
    function buildAreaControl() {
      var bar = $('mapControls'); if (!bar) return;
      var wrap = el('label', 'area-pick'); wrap.append(el('span', '', 'Area'));
      areaSel = el('select'); areaSel.id = 'areaSelect'; areaSel.setAttribute('aria-label', 'Area to search');
      [['auto', 'Automatic (near you)'], ['near', 'Within ' + SP.nearKm + ' km'], ['prov', 'My province'], ['region', 'My region'], ['nation', 'Whole Philippines']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; areaSel.append(op); });
      if (global.EcoRegions) {
        var grp = document.createElement('optgroup'); grp.label = 'Pick a region';
        EcoRegions.list.forEach(function (r) { var op = el('option', '', r.name); op.value = r.code; grp.append(op); });
        areaSel.append(grp);
      }
      areaSel.onchange = function () { limit = 12; if (areaSel.value !== 'auto' && !located && /^[A-Z]/.test(areaSel.value) && EcoRegions.byCode(areaSel.value)) { /* origin moves to the region hub */ } rank(); detectArea(); rank(); renderSites(); focusFirstMatch(); };
      wrap.append(areaSel); bar.insertBefore(wrap, bar.firstChild);
    }

    /* ---------- preset filters from the URL (the explorer sends these) ---------- */
    (function presetFilters() {
      var p = new URLSearchParams(location.search);
      selects.forEach(function (s) {
        var v = p.get(s.getAttribute('data-filter'));
        if (v && Array.prototype.some.call(s.options, function (o) { return o.value === v; })) s.value = v;
      });
    })();

    /* ---------- boot ---------- */
    if (global.EcoClientele) {
      var perksHost = meta.parentNode;
      perksHost.insertBefore(EcoClientele.perksPanel(), meta);
      EcoClientele.onChange(scheduleOrder);
    }
    document.addEventListener('ecotekk:rating', scheduleOrder);
    buildAreaControl();
    paintLocation();
    rank();
    renderSites();
    focusFirstMatch();
    if (auth) {
      auth.onAuthStateChanged(function (u) {
        user = u || null; reported = {}; notes = {};
        updateAll(); checkReported(); renderSites();
        if (global.EcoReviews) global.EcoReviews.refreshAuth();
      });
    }
    if (!located) {
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'geolocation' }).then(function (r) {
          if (r.state === 'denied') locationFailed({ code: 1 }); else locate();
        }).catch(locate);
      } else locate();
    }
  }

  global.EcoTracker = { init: init };
})(window);
