/* EcoTekk profile view (profile.html).  EcoProfile.mount(rootElement, { embedded: true|false })
   Fills the element with the signed-in person's level, badge showcase, certifications, account details and activity.
   Needs: auth.js, activity.js, badges.js, the p-* styles from experience.css and badges.css.

   Where the numbers come from: badges.js derives everything from documents that firestore.rules protects, so a level
   or a badge cannot be faked from the browser. Certifications are the one thing staff hand out: when a member passes a
   milestone, this page files the request for them (EcoBadges.ensureCertRequests) and staff decide in admin.html. */
(function () {
  'use strict';
  function node(tag, cls, text) { var el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; }
  function row(parent, label, value) { var el = node('div', 'p-row'); el.append(node('span', '', label), node('strong', '', value)); parent.append(el); return el.lastChild; }
  function link(text, href, secondary) { var a = node('a', 'p-action' + (secondary ? ' secondary' : ''), text); a.href = href; return a; }
  function num(n) { return (n >= EcoBadges.CAP ? EcoBadges.CAP + '+' : String(n)); }
  function plural(n, one, many) { return n === 1 ? one : many; }
  var NS = 'http://www.w3.org/2000/svg';

  var KIND = { issue: 'Problem', dropoff: 'Drop-off', shop: 'Repair shop' };
  function safeHref(h) { return /^[a-z-]+\.html(\?[^\s"'<>]*)?$/i.test(h || '') ? h : null; }
  function seenKey(uid, what) { return 'ecotekk-' + what + '-seen-' + uid; }
  function readSeen(uid, what) { try { var v = localStorage.getItem(seenKey(uid, what)); return v === null ? null : JSON.parse(v); } catch (e) { return null; } }
  function writeSeen(uid, what, v) { try { localStorage.setItem(seenKey(uid, what), JSON.stringify(v)); } catch (e) { /* storage blocked */ } }

  /* ------------------------------ "My activity" (device-local, re-checked live) ------------------------------ */
  function activityPanel(uid) {
    var panel = node('section', 'p-panel p-wide'); panel.setAttribute('aria-label', 'My activity');
    panel.append(node('div', 'p-eyebrow', 'MY ACTIVITY'), node('h3', '', 'Where you added your voice'), node('p', 'p-muted', 'Problems you reported and places you visited. This list is kept on this device, and the counts are live.'));
    var stats = node('div', 'p-stats'), sIssues = node('div', 'p-stat'), nIssues = node('strong', '', '–'); sIssues.append(nIssues, node('span', '', 'problems I share'));
    var sPlaces = node('div', 'p-stat'), nPlaces = node('strong', '', '–'); sPlaces.append(nPlaces, node('span', '', 'places I have been')); stats.append(sIssues, sPlaces);
    var list = node('div'); list.append(node('p', 'p-msg', 'Loading…')); panel.append(stats, list);
    var db = null; try { db = window.firebase && firebase.apps.length ? firebase.firestore() : null; } catch (e) { db = null; }
    function paint(rows) {
      nIssues.textContent = rows.filter(function (r) { return r.e.kind === 'issue'; }).length; nPlaces.textContent = rows.filter(function (r) { return r.e.kind !== 'issue'; }).length;
      list.replaceChildren();
      if (!rows.length) {
        list.append(node('p', 'p-muted', 'Nothing here yet. Tap “I have this issue too” on a topic in the device explorer, or “I went here” on a drop-off or repair shop, and it will show up here.'));
        var acts = node('div', 'p-actions'); acts.append(link('Explore a device →', 'explore.html'), link('Find a drop-off', 'home.html', true), link('Tech help', 'techhelp.html', true)); list.append(acts); return;
      }
      rows.forEach(function (r) {
        var item = node('div', 'p-act'), left = node('div'), href = safeHref(r.e.href);
        var title = href ? link(r.e.label, href, true) : node('span', '', r.e.label); title.className = ''; if (href) title.style.cssText = 'font-weight:700;color:inherit';
        var top = node('div'); top.append(node('span', 'p-tag', KIND[r.e.kind] || 'Activity'), title);
        left.append(top, node('small', '', 'Added ' + new Date(r.e.ts).toLocaleDateString('en-PH', { dateStyle: 'medium' })));
        var count = node('span', '', r.count === null ? '' : r.count.toLocaleString() + (r.count === 1 ? ' person' : ' people') + (r.e.kind === 'issue' ? (r.count === 1 ? ' shares this' : ' share this') : ' went here'));
        item.append(left, count); list.append(item);
      });
    }
    var entries = EcoActivity.list(uid);
    if (!db || !entries.length) { paint(entries.map(function (e) { return { e: e, count: null }; })); return panel; }
    Promise.all(entries.map(function (e) {
      var ref = db.collection('issueReports').doc(e.id);
      return ref.collection('reporters').doc(uid).get().then(function (mine) {
        if (!mine.exists) { EcoActivity.remove(uid, e.id); return null; }
        return ref.get().then(function (s) { return { e: e, count: s.exists ? (Number(s.data().count) || 0) : 0 }; }).catch(function () { return { e: e, count: null }; });
      }).catch(function () { return { e: e, count: null }; });
    })).then(function (rows) { paint(rows.filter(Boolean)); });
    return panel;
  }

  /* ------------------------------ level ring around the avatar ------------------------------ */
  function ring(avatar, lvlBadge) {
    var wrap = node('div', 'pf-ring'), R = 52, C = 2 * Math.PI * R;
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('aria-hidden', 'true');
    var t = document.createElementNS(NS, 'circle'), b = document.createElementNS(NS, 'circle');
    [t, b].forEach(function (c) { c.setAttribute('cx', '60'); c.setAttribute('cy', '60'); c.setAttribute('r', String(R)); });
    t.setAttribute('class', 'track'); b.setAttribute('class', 'bar'); b.setAttribute('stroke-dasharray', C.toFixed(1)); b.setAttribute('stroke-dashoffset', C.toFixed(1));
    svg.append(t, b); wrap.append(svg, avatar, lvlBadge);
    return { el: wrap, set: function (pct) { setTimeout(function () { b.setAttribute('stroke-dashoffset', (C * (1 - pct)).toFixed(1)); }, 60); } };
  }

  /* ------------------------------ panels that depend on the member's stats ------------------------------ */
  function showcase(s, host) {
    host.replaceChildren();
    var items = EcoBadges.showcase(s), seen = host._seen || {};
    var head = node('div', 'pf-show-title'); head.append(node('strong', '', 'Badge showcase'));
    var all = node('a', '', 'See all badges ↓'); all.href = '#pf-shelf'; head.append(all); host.append(head);
    var medals = node('div', 'pf-medals');
    if (!items.length) {
      var ghost = node('div', 'pf-medal ghost'); ghost.append(node('div', 'ph', '?'), node('span', 'n', 'Your first badge'), node('small', '', 'is one step away'));
      medals.append(ghost);
      host.append(medals, node('p', 'pf-empty', 'Reply to a question in the community, or review a place you visited. Your first badge shows up here the moment it counts.'));
      return;
    }
    items.slice(0, 5).forEach(function (b) {
      var m = node('div', 'pf-medal'); m.append(EcoBadges.medal(b.glyph, b.tone, false, !!seen[b.id]), node('span', 'n', b.name), node('small', '', b.trackTitle));
      medals.append(m);
    });
    host.append(medals);
  }

  function levelPanel(s) {
    var panel = node('section', 'p-panel'); panel.setAttribute('aria-label', 'Level');
    var total = EcoBadges.xp(s), L = EcoBadges.level(total);
    panel.append(node('div', 'p-eyebrow', 'YOUR LEVEL'));
    var big = node('div', 'pf-big'); big.append(node('strong', '', 'Level ' + L.level), node('span', '', L.title)); panel.append(big);
    var meter = node('div', 'pf-meter gold'); meter.setAttribute('role', 'progressbar'); meter.setAttribute('aria-valuemin', '0'); meter.setAttribute('aria-valuemax', String(L.span)); meter.setAttribute('aria-valuenow', String(L.into));
    var fill = node('i'); meter.append(fill); panel.append(meter);
    var cap = node('div', 'pf-meter-cap'); cap.append(node('span', '', total.toLocaleString() + ' XP total'), node('span', '', (L.next - total).toLocaleString() + ' XP to Level ' + (L.level + 1) + ' · ' + L.nextTitle)); panel.append(cap);
    setTimeout(function () { fill.style.width = Math.max(3, L.pct * 100) + '%'; }, 80);
    var list = node('ul', 'pf-xp');
    EcoBadges.xpParts(s).forEach(function (p) {
      var li = node('li'); li.append(node('span', '', p.label), node('em', '', p.n + ' × ' + p.each + ' XP'), node('b', '', '+' + p.xp));
      list.append(li);
    });
    var tot = node('li', 'total'); tot.append(node('span', '', 'Total'), node('em', ''), node('b', '', total.toLocaleString() + ' XP')); list.append(tot);
    panel.append(list, node('p', 'p-note', 'XP is counted from things other members and staff confirmed (helpful replies, review approvals, certifications) plus the reviews and topics you wrote. It can’t be bought or edited.'));
    return { el: panel, level: L };
  }

  function certPanel(s, states, user, repaint) {
    var panel = node('section', 'p-panel'); panel.setAttribute('aria-label', 'Certifications');
    panel.append(node('div', 'p-eyebrow', 'CERTIFICATIONS'), node('h3', '', 'Staff-verified badges'), node('p', 'p-muted', 'Reach a milestone and your request goes to the EcoTekk staff automatically. They check your activity and, if it meets the criteria, award the badge.'));
    EcoBadges.CERTS.forEach(function (c) {
      var st = (states && states[c.id]) || {}, state = st.state || (s.certs[c.id] ? 'certified' : (EcoBadges.meets(c, s) ? 'ready' : 'locked'));
      var item = node('div', 'pf-cert');
      item.append(EcoBadges.medal('shield', 'cert', state !== 'certified', st.justSent));
      var body = node('div'); body.append(node('h4', '', c.name), node('p', '', c.tagline));
      var LABEL = { certified: '✓ Certified', pending: 'Under staff review', ready: 'Ready: request not sent yet', declined: 'Not approved yet', revoked: 'Removed by staff', locked: 'Locked' };
      body.append(node('span', 'pf-status ' + state, LABEL[state]));
      if (state === 'pending') body.append(node('p', '', st.justSent ? 'You reached the milestone, so your request was sent to staff just now. Nothing else to do.' : 'Staff have your request. This page updates when they decide.'));
      if (state === 'ready') body.append(node('p', '', st.unavailable ? 'The request could not be sent right now (the updated Firestore rules may not be published). Reload to try again.' : 'Reload this page to send your request to staff.'));
      if (state === 'declined') {
        body.append(node('p', '', st.note ? 'Staff note: ' + st.note : 'Staff did not approve this one yet. Keep contributing and ask again.'));
        var again = node('button', 'p-action secondary', 'Ask staff to look again'); again.type = 'button'; again.style.marginTop = '8px';
        again.onclick = function () { again.disabled = true; again.textContent = 'Sending…'; EcoBadges.reRequest(user, c.id, s).then(repaint).catch(function () { again.disabled = false; again.textContent = 'Could not send. Try later.'; }); };
        body.append(again);
      }
      if (state !== 'certified') {
        var needs = node('div', 'pf-need');
        EcoBadges.certProgress(c, s).forEach(function (p) {
          var line = node('div', p.met ? 'ok' : ''); line.append(node('span', '', (p.met ? '✓ ' : '') + p.label), node('b', '', Math.min(p.have, p.need) + ' / ' + p.need)); needs.append(line);
          var m = node('div', 'pf-meter slim'), f = node('i'); m.append(f); needs.append(m); setTimeout(function () { f.style.width = Math.min(100, p.have / p.need * 100) + '%'; }, 100);
        });
        body.append(needs);
      }
      item.append(body); panel.append(item);
    });
    return panel;
  }

  function shelf(s, seen) {
    var panel = node('section', 'p-panel p-wide pf-shelf'); panel.id = 'pf-shelf'; panel.setAttribute('aria-label', 'All badges');
    panel.append(node('div', 'p-eyebrow', 'BADGE COLLECTION'), node('h3', '', 'Every badge, and how to earn the next one'));
    EcoBadges.progress(s).forEach(function (p) {
      var t = node('div', 'pf-track'), head = node('div', 'pf-track-head');
      head.append(node('h4', '', p.track.title), node('span', '', num(p.n) + ' ' + p.track.unit[p.n === 1 ? 0 : 1] + ' · ' + p.tiers.filter(function (x) { return x.earned; }).length + ' / ' + p.tiers.length + ' badges'));
      t.append(head, node('p', '', p.track.blurb));
      var grid = node('div', 'pf-tiers');
      p.tiers.forEach(function (x) {
        var card = node('div', 'pf-tier ' + (x.earned ? 'earned' : 'locked')), id = p.track.id + ':' + x.tier.at;
        card.append(EcoBadges.medal(p.track.glyph, EcoBadges.TONES[x.index], !x.earned, x.earned && !!seen[id]), node('strong', '', x.tier.name), node('small', '', x.earned ? '✓ Earned' : x.tier.at + ' ' + p.track.unit[x.tier.at === 1 ? 0 : 1]));
        if (!x.earned && p.next && p.next.index === x.index) {
          var m = node('div', 'pf-meter slim'), f = node('i'); m.append(f); card.append(m); setTimeout(function () { f.style.width = Math.max(4, Math.min(100, p.n / x.tier.at * 100)) + '%'; }, 120);
        }
        grid.append(card);
      });
      t.append(grid);
      t.append(node('p', 'pf-next', p.next ? (p.next.tier.at - p.n) + ' more ' + p.track.unit[(p.next.tier.at - p.n) === 1 ? 0 : 1] + ' to earn “' + p.next.tier.name + '”.' : 'Every ' + p.track.title.toLowerCase() + ' badge earned. Thank you.'));
      panel.append(t);
    });
    var acts = node('div', 'p-actions'); acts.append(link('Open the community', 'forum.html', true), link('Review a place', 'home.html', true)); panel.append(acts);
    return panel;
  }


  /* ------------------------------ badge-unlocked profile cosmetics ------------------------------ */
  function customizationPanel(user, stats) {
    var panel = node('section', 'p-panel p-wide pf-customizer');
    panel.setAttribute('aria-label', 'Profile customization');
    var head = node('div', 'pf-customizer-head');
    var intro = node('div');
    intro.append(node('div', 'p-eyebrow', 'MAKE IT YOURS'), node('h3', '', 'Profile customization'), node('p', 'p-muted', 'Choose your banner, avatar frame, border and name animation. Special styles are unlocked by staff-verified badges and appear on your public member profile and community posts.'));
    head.append(intro); panel.append(head);

    var draft = Object.assign({}, EcoProfileStyle.DEFAULTS);
    var preview = node('div', 'eco-profile-preview');
    var previewAvatar = node('div', 'p-avatar', (user.name || 'E').trim().slice(0, 1).toUpperCase());
    previewAvatar.setAttribute('aria-hidden', 'true');
    var previewCopy = node('div', 'eco-preview-copy');
    var previewName = node('strong', 'eco-preview-name', user.name || 'EcoTekk member');
    previewCopy.append(previewName, node('span', '', 'This is how your profile header will look.'));
    preview.append(previewAvatar, previewCopy); panel.append(preview);

    var controls = node('div', 'eco-style-controls');
    var groupLabels = { banner: 'Profile banner', frame: 'Avatar frame', border: 'Profile border', nameEffect: 'Name animation' };
    var buttons = {};
    function updatePreview() {
      EcoProfileStyle.apply(preview, draft);
      EcoProfileStyle.applyNameEffect(previewName, draft.nameEffect);
      EcoProfileStyle.applyNameColor(previewName, draft.nameColor);
      preview.style.setProperty('--eco-accent-color', draft.accentColor);
      if (typeof syncColorControls === 'function') syncColorControls();
      Object.keys(buttons).forEach(function (key) {
        buttons[key].forEach(function (entry) {
          entry.button.setAttribute('aria-pressed', entry.option.id === draft[key] ? 'true' : 'false');
        });
      });
    }
    Object.keys(EcoProfileStyle.CATALOGUE).forEach(function (key) {
      var group = node('section', 'eco-style-group');
      group.append(node('h4', '', groupLabels[key]));
      var choices = node('div', 'eco-style-options'); buttons[key] = [];
      EcoProfileStyle.CATALOGUE[key].forEach(function (option) {
        var available = EcoProfileStyle.unlocked(option, stats);
        var b = node('button', 'eco-style-option', ''); b.type = 'button'; b.disabled = !available;
        var title = node('strong', '', option.label), detail = node('small', '', option.detail);
        if (key === 'banner') {
          b.classList.add('eco-style-option-banner');
          var bannerThumb = node('span', 'eco-banner-option-preview eco-banner-option-preview-' + option.id);
          bannerThumb.setAttribute('aria-hidden', 'true');
          b.append(bannerThumb);
        }
        b.append(title, detail);
        if (option.badge) b.append(node('span', 'eco-unlock', (available ? '✓ Unlocked · ' : '🔒 Earn · ') + option.badgeName));
        b.addEventListener('click', function () {
          if (!available) return;
          draft[key] = option.id;
          updatePreview();
        });
        buttons[key].push({ button: b, option: option });
        choices.append(b);
      });
      group.append(choices); controls.append(group);
    });
    panel.append(controls);

    var colorGroup = node('section', 'eco-style-group');
    colorGroup.append(node('h4', '', 'Name colour wheel'));
    colorGroup.append(node('p', 'p-muted', 'Pick any colour for your name. The selected colour is used by every animation, instead of being replaced by a preset rainbow.'));
    var wheelLayout = node('div', 'eco-wheel-layout');
    var wheelColumn = node('div', 'eco-wheel-column');
    var wheel = node('canvas', 'eco-color-wheel');
    wheel.width = 220; wheel.height = 220;
    wheel.setAttribute('role', 'img');
    wheel.setAttribute('aria-label', 'Interactive name colour wheel. Click or drag to choose a hue and saturation.');
    wheelColumn.append(wheel);
    var lightnessLabel = node('label', 'eco-lightness-control');
    lightnessLabel.append(node('span', '', 'Brightness'));
    var lightness = node('input'); lightness.type = 'range'; lightness.min = '25'; lightness.max = '75'; lightness.step = '1'; lightness.value = '52';
    lightness.setAttribute('aria-label', 'Name colour brightness');
    lightnessLabel.append(lightness); wheelColumn.append(lightnessLabel);
    var colorDetails = node('div', 'eco-wheel-details');
    var colorSwatch = node('span', 'eco-color-swatch'); colorSwatch.setAttribute('aria-hidden', 'true');
    var colorValue = node('strong', 'eco-color-value', draft.nameColor.toUpperCase());
    colorDetails.append(colorSwatch, colorValue); wheelColumn.append(colorDetails);
    var nameColorPicker = node('input'); nameColorPicker.type = 'color'; nameColorPicker.value = draft.nameColor; nameColorPicker.setAttribute('aria-label', 'Choose exact name colour');
    var exactColorLabel = node('label', 'eco-color-control'); exactColorLabel.append(node('span', '', 'Or use the browser colour picker'), nameColorPicker);
    wheelColumn.append(exactColorLabel);
    var trimColumn = node('div', 'eco-wheel-trim');
    trimColumn.append(node('h4', '', 'Banner and border trim'));
    var accentWrap = node('label', 'eco-color-control'); accentWrap.append(node('span', '', 'Accent / trim colour'));
    var accentPicker = node('input'); accentPicker.type = 'color'; accentPicker.value = draft.accentColor; accentPicker.setAttribute('aria-label', 'Accent / trim colour');
    accentWrap.append(accentPicker); trimColumn.append(accentWrap);
    wheelLayout.append(wheelColumn, trimColumn);
    colorGroup.append(wheelLayout);
    panel.append(colorGroup);

    var wheelState = hexToHsl(draft.nameColor);
    function hslToRgb(h, s, l) {
      h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
      var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
      var r = 0, g = 0, b = 0;
      if (h < 60) { r = c; g = x; }
      else if (h < 120) { r = x; g = c; }
      else if (h < 180) { g = c; b = x; }
      else if (h < 240) { g = x; b = c; }
      else if (h < 300) { r = x; b = c; }
      else { r = c; b = x; }
      return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
    }
    function rgbToHex(rgb) { return '#' + rgb.map(function (v) { return v.toString(16).padStart(2, '0'); }).join(''); }
    function hslToHex(h, s, l) { return rgbToHex(hslToRgb(h, s, l)); }
    function hexToHsl(hex) {
      var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
      var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, sat = 0, l = (max + min) / 2, d = max - min;
      if (d) {
        sat = d / (1 - Math.abs(2 * l - 1));
        if (max === r) h = 60 * (((g - b) / d) % 6);
        else if (max === g) h = 60 * ((b - r) / d + 2);
        else h = 60 * ((r - g) / d + 4);
      }
      return { h: (h + 360) % 360, s: sat * 100, l: l * 100 };
    }
    function drawWheel() {
      var ctx = wheel.getContext('2d');
      if (!ctx) return;
      var size = wheel.width, center = size / 2, radius = center - 3;
      var image = ctx.createImageData(size, size), data = image.data;
      for (var y = 0; y < size; y++) {
        for (var x = 0; x < size; x++) {
          var dx = x - center, dy = y - center, dist = Math.sqrt(dx * dx + dy * dy), index = (y * size + x) * 4;
          if (dist <= radius) {
            var hue = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
            var saturation = Math.min(100, dist / radius * 100);
            var rgb = hslToRgb(hue, saturation, Number(lightness.value));
            data[index] = rgb[0]; data[index + 1] = rgb[1]; data[index + 2] = rgb[2]; data[index + 3] = 255;
          } else { data[index + 3] = 0; }
        }
      }
      ctx.putImageData(image, 0, 0);
      var markerRadius = Math.min(100, Math.max(0, wheelState.s)) / 100 * radius;
      var angle = wheelState.h * Math.PI / 180;
      var mx = center + Math.cos(angle) * markerRadius, my = center + Math.sin(angle) * markerRadius;
      ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#111827'; ctx.stroke();
    }
    function syncColorControls() {
      nameColorPicker.value = draft.nameColor;
      accentPicker.value = draft.accentColor;
      colorValue.textContent = draft.nameColor.toUpperCase();
      colorSwatch.style.backgroundColor = draft.nameColor;
      wheelState = hexToHsl(draft.nameColor);
      lightness.value = String(Math.max(25, Math.min(75, Math.round(wheelState.l))));
      drawWheel();
    }
    function setWheelColor(event) {
      var rect = wheel.getBoundingClientRect();
      var scaleX = wheel.width / rect.width, scaleY = wheel.height / rect.height;
      var x = (event.clientX - rect.left) * scaleX - wheel.width / 2;
      var y = (event.clientY - rect.top) * scaleY - wheel.height / 2;
      var radius = wheel.width / 2 - 3, distance = Math.sqrt(x * x + y * y);
      var clamped = Math.min(distance, radius);
      wheelState.h = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
      wheelState.s = clamped / radius * 100;
      wheelState.l = Number(lightness.value);
      draft.nameColor = hslToHex(wheelState.h, wheelState.s, wheelState.l);
      updatePreview();
    }
    wheel.addEventListener('pointerdown', function (event) {
      if (wheel.setPointerCapture) wheel.setPointerCapture(event.pointerId);
      setWheelColor(event);
    });
    wheel.addEventListener('pointermove', function (event) { if (event.buttons || event.pressure > 0) setWheelColor(event); });
    lightness.addEventListener('input', function () {
      wheelState.l = Number(lightness.value);
      draft.nameColor = hslToHex(wheelState.h, wheelState.s, wheelState.l);
      updatePreview();
    });
    nameColorPicker.addEventListener('input', function () { draft.nameColor = nameColorPicker.value; updatePreview(); });
    accentPicker.addEventListener('input', function () { draft.accentColor = accentPicker.value; updatePreview(); });
    panel._colorPickers = { nameColor: nameColorPicker, accentColor: accentPicker };
    drawWheel();
    var actions = node('div', 'eco-custom-actions');
    var save = node('button', 'p-action', 'Save profile style'); save.type = 'button';
    var reset = node('button', 'p-action secondary', 'Reset preview'); reset.type = 'button';
    var share = node('button', 'p-action secondary', 'Copy public profile link'); share.type = 'button';
    var status = node('p', 'eco-custom-status'); status.setAttribute('role', 'status');
    reset.addEventListener('click', function () { draft = Object.assign({}, EcoProfileStyle.DEFAULTS); if (panel._colorPickers) Object.keys(panel._colorPickers).forEach(function(k){ panel._colorPickers[k].value = draft[k]; }); updatePreview(); status.textContent = 'Preview reset. Save to apply the default style.'; status.classList.remove('is-error'); });
    save.addEventListener('click', function () {
      save.disabled = true; status.textContent = 'Saving your profile style…'; status.classList.remove('is-error');
      var currentName = nameForStyle && nameForStyle.textContent ? nameForStyle.textContent : user.name;
      EcoProfileStyle.save(user.uid, currentName, draft, stats).then(function () {
        EcoProfileStyle.apply(heroForStyle, draft);
        EcoProfileStyle.applyNameEffect(nameForStyle, draft.nameEffect); EcoProfileStyle.applyNameColor(nameForStyle, draft.nameColor);
        status.textContent = 'Saved! Your public profile and community name now use this style.';
      }).catch(function (error) {
        status.textContent = error && error.message ? error.message : 'Could not save your profile style. Please try again.';
        status.classList.add('is-error');
      }).finally(function () { save.disabled = false; });
    });
    share.addEventListener('click', function () {
      var url = new URL('member.html?uid=' + encodeURIComponent(user.uid), location.href).href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { status.textContent = 'Public profile link copied.'; status.classList.remove('is-error'); }).catch(function () { status.textContent = url; });
      } else { status.textContent = url; }
    });
    actions.append(save, reset, share, status); panel.append(actions);

    // The preview can be customized before saving; the live header only changes after Firestore confirms the save.
    updatePreview();
    var heroForStyle = null, nameForStyle = null;
    // The live elements are assigned by mount() after it creates this panel.
    panel._setLiveTargets = function (hero, displayName) { heroForStyle = hero; nameForStyle = displayName; if (displayName) previewName.textContent = displayName.textContent || user.name; };
    panel._setDisplayName = function (displayName) { previewName.textContent = displayName || user.name; previewAvatar.textContent = (displayName || user.name || 'E').trim().slice(0, 1).toUpperCase(); };
    EcoProfileStyle.load(user.uid, true).then(function (profile) {
      draft = Object.assign({}, profile.settings);
      if (panel._colorPickers) Object.keys(panel._colorPickers).forEach(function(k){ panel._colorPickers[k].value = draft[k]; });
      updatePreview();
      if (heroForStyle) { EcoProfileStyle.apply(heroForStyle, draft); EcoProfileStyle.applyNameEffect(nameForStyle, draft.nameEffect); EcoProfileStyle.applyNameColor(nameForStyle, draft.nameColor); }
      status.textContent = 'Pick from the styles you have unlocked, then save your changes.';
    }).catch(function () { status.textContent = 'Could not load saved styles. You can still preview the defaults and try again.'; status.classList.add('is-error'); });
    return panel;
  }

  /* ------------------------------ mount ------------------------------ */
  function mount(root, opts) {
    opts = opts || {};
    EcotekkAuth.ready.then(function () {
      var u = EcotekkAuth.currentUser();
      if (!u) {
        root.replaceChildren(node('div', 'p-eyebrow', 'YOUR ECOTEKK ACCOUNT'), node('h1', 'p-heading', 'Your space for greener choices'), node('p', 'p-sub', 'Sign in to view your level, badges and activity, and to keep exploring drop-off locations.'));
        var a = link('Log in / Sign up', 'login.html'); a.style.marginTop = '24px'; root.append(a); return;
      }

      if (u.isGuest) {
        var navLink = document.querySelector('nav a[aria-current]'); if (navLink) navLink.textContent = 'Guest';
        var gHero = node('section', 'p-hero'); gHero.setAttribute('aria-label', 'Guest session');
        var gId = node('div', 'p-identity'), gAvatar = node('div', 'p-avatar', 'G'); gAvatar.setAttribute('aria-hidden', 'true');
        var gWho = node('div'); gWho.append(node('h2', '', 'Guest'), node('p', '', 'Browsing without an account')); gId.append(gAvatar, gWho);
        gHero.append(gId, node('span', 'p-pill', 'Guest mode'));
        var gGrid = node('div', 'p-grid');
        var gLeft = node('section', 'p-panel'); gLeft.append(node('div', 'p-eyebrow', 'START HERE'), node('h3', '', 'Look around freely.'), node('p', 'p-muted', 'Guests can read the device explorer, the value lab, the drop-off finder, tech help, ratings and the community forum. A free account lets you count visits, rate places, approve reviews, post in the forum, earn levels and badges, and use the AI helper.'));
        var gActions = node('div', 'p-actions'); gActions.append(link('Explore a device →', 'explore.html'), link('Find a drop-off', 'home.html', true), link('Tech help', 'techhelp.html', true)); gLeft.append(gActions);
        var gNote = node('p', 'p-note', 'Guest sessions are tied to this browser. Clearing site data or exiting guest mode ends the session.'); gNote.style.marginTop = '24px'; gLeft.append(gNote);
        var gRight = node('section', 'p-panel'); gRight.append(node('div', 'p-eyebrow', 'SESSION'), node('h3', '', 'View-only access'));
        row(gRight, 'Account type', 'Guest (view only)'); row(gRight, 'Saved profile', 'Not available'); row(gRight, 'Rate, post, level up, AI helper', 'Members only');
        var gActs = node('div', 'p-actions'), gJoin = link('Log in / Sign up', 'login.html'), gExit = node('button', 'p-action secondary', 'Exit guest mode'); gExit.type = 'button';
        gExit.addEventListener('click', async function () { gExit.disabled = true; gExit.textContent = 'Exiting…'; try { await EcotekkAuth.logout(); location.href = 'index.html'; } catch (e) { gExit.disabled = false; gExit.textContent = 'Exit guest mode'; } });
        gActs.append(gJoin, gExit); gRight.append(gActs); gGrid.append(gLeft, gRight);
        root.replaceChildren(node('div', 'p-eyebrow', 'MY ECOTEKK / GUEST'), node('h1', 'p-heading', 'You are browsing as a guest.'), node('p', 'p-sub', 'A read-only view. Sign in any time to count visits, rate places, post, level up and use the AI helper.'), gHero, gGrid, activityPanel(u.uid));
        return;
      }

      /* ---- signed-in member ---- */
      var title = node('div', 'p-eyebrow', 'MY ECOTEKK / DASHBOARD'), heading = node('h1', 'p-heading', 'Welcome back.');
      var intro = node('p', 'p-sub', 'Your level, badges and practical technology options in one place.');
      var toast = node('div', 'pf-toast'); toast.setAttribute('role', 'status');

      var hero = node('section', 'pf-hero'); hero.setAttribute('aria-label', 'Account overview');
      var avatar = node('div', 'p-avatar', (u.name || 'E').trim().slice(0, 1).toUpperCase()); avatar.setAttribute('aria-hidden', 'true');
      var lvlBadge = node('span', 'pf-lvl', '–'); lvlBadge.setAttribute('aria-hidden', 'true');
      var rg = ring(avatar, lvlBadge);
      var name = node('h2', '', u.name || 'EcoTekk member'), rank = node('p', 'pf-rank', 'Level …'), email = node('p', '', u.email || '');
      var pills = node('div', 'pf-pills'); pills.append(node('span', 'p-pill', u.emailVerified ? '✓ Email verified' : 'Email verification pending'));
      var who = node('div'); who.append(rank, name, email, pills);
      var idBox = node('div', 'pf-id'); idBox.append(rg.el, who);
      var show = node('div', 'pf-show'); show.append(node('p', 'pf-empty', 'Loading your badges…'));
      hero.append(idBox, show);
      var profileActions = node('div', 'p-actions pf-profile-actions');
      profileActions.append(link('Edit Profile →', 'edit-profile.html'));

      var twoHost = node('div', 'pf-two'), shelfHost = node('div');
      twoHost.append(node('section', 'p-panel', 'Loading…'));

      var grid = node('div', 'p-grid');
      var left = node('section', 'p-panel'); left.append(node('div', 'p-eyebrow', 'START HERE'), node('h3', '', 'Find your next step.'), node('p', 'p-muted', 'Find options for a device, see what it is worth, get relevant support, or open the drop-off finder.'));
      var actions = node('div', 'p-actions'); actions.append(link('Explore a device →', 'explore.html'), link('What is it worth?', 'simulator.html', true), link('Find a drop-off', 'home.html', true), link('Tech help', 'techhelp.html', true)); left.append(actions);
      var note = node('p', 'p-note', 'Device recommendations and value estimates are educational. Confirm availability, prices and acceptance directly with a provider or buyer.'); note.style.marginTop = '24px'; left.append(note);
      var right = node('section', 'p-panel'); right.append(node('div', 'p-eyebrow', 'ACCOUNT DETAILS'), node('h3', '', 'Your information'));
      var nameValue = row(right, 'Display name', u.name || '—'); row(right, 'Email', u.email || '—'); row(right, 'Verification', u.emailVerified ? 'Verified' : 'Not verified'); var since = row(right, 'Member since', '—'); var cloud = row(right, 'Cloud profile', 'Loading…');
      var verifyMsg = node('p', 'p-msg'); verifyMsg.setAttribute('role', 'status');
      if (!u.emailVerified) {
        var vActs = node('div', 'p-actions'), resend = node('button', 'p-action', 'Resend verification email'), refresh = node('button', 'p-action secondary', 'I verified it. Refresh'); resend.type = refresh.type = 'button';
        resend.addEventListener('click', async function () { resend.disabled = true; verifyMsg.textContent = 'Sending…'; try { await EcotekkAuth.resendVerification(); verifyMsg.textContent = 'Sent to ' + (u.email || 'your email') + '. Check your inbox and spam folder, open the link, then tap Refresh.'; } catch (e) { verifyMsg.textContent = e && e.code === 'auth/too-many-requests' ? 'Too many requests. Please wait a few minutes and try again.' : 'Could not send the email right now. Please try again later.'; } setTimeout(function () { resend.disabled = false; }, 30000); });
        refresh.addEventListener('click', async function () { refresh.disabled = true; try { await EcotekkAuth.refreshUser(); location.reload(); } catch (e) { refresh.disabled = false; verifyMsg.textContent = 'Could not refresh. Please reload the page.'; } });
        vActs.append(resend, refresh); right.append(vActs, verifyMsg);
      }
      var signout = node('button', 'p-action secondary', 'Log out'); signout.type = 'button'; signout.style.marginTop = '20px';
      signout.addEventListener('click', async function () { signout.disabled = true; signout.textContent = 'Logging out…'; try { await EcotekkAuth.logout(); location.href = 'index.html'; } catch (e) { signout.disabled = false; signout.textContent = 'Log out'; cloud.textContent = 'Logout failed: ' + (e.message || 'Please retry'); } });
      right.append(signout); grid.append(left, right);

      var shell = [hero, profileActions, toast, twoHost, shelfHost, grid, activityPanel(u.uid)];
      if (opts.embedded) root.replaceChildren.apply(root, shell); else root.replaceChildren.apply(root, [title, heading, intro].concat(shell));

      EcotekkAuth.isAdmin().then(function (yes) {
        if (!yes) return;
        if (!opts.embedded) actions.append(link('Admin dashboard →', 'admin.html', true));
        pills.append(node('span', 'p-pill', 'Admin'));
        // One-click "max out my account": every badge, every tier, the top level title (admins only, see firestore.rules).
        EcoBadges.isMaxed(u.uid).then(function (on) {
          var mx = node('button', 'p-action' + (on ? ' secondary' : ''), on ? 'Undo maxed-out account' : 'Max out my account'); mx.type = 'button';
          mx.title = on ? 'Go back to your real stats and badges.' : 'Show every badge, tier and level title on your account.';
          mx.addEventListener('click', function () {
            mx.disabled = true; mx.textContent = 'Working…';
            EcoBadges.setMaxed(u.uid, !on).then(function () { location.reload(); })
              .catch(function () { mx.disabled = false; mx.textContent = 'Could not change it. Publish the updated firestore.rules.'; });
          });
          profileActions.append(mx);
        });
      });
      try { EcotekkAuth.watchProfile(function (p) { cloud.textContent = p ? 'Connected' : 'Profile not available yet'; if (p && typeof p.name === 'string' && p.name.trim()) { name.textContent = p.name; nameValue.textContent = p.name; avatar.textContent = p.name.trim().slice(0, 1).toUpperCase(); EcoProfileStyle.decorateName(name, u.uid); } if (p && p.createdAt && typeof p.createdAt.toDate === 'function') since.textContent = p.createdAt.toDate().toLocaleDateString('en-PH', { dateStyle: 'long' }); }); } catch (e) { cloud.textContent = 'Unable to load profile'; }
      if (EcotekkAuth.ensurePublicProfile) {
        EcotekkAuth.ensurePublicProfile().then(function () {
          return EcoProfileStyle.load(u.uid, true);
        }).then(function (savedProfile) {
          // My Space displays the saved look, but editing remains on edit-profile.html.
          EcoProfileStyle.apply(hero, savedProfile.settings);
          EcoProfileStyle.applyNameEffect(name, savedProfile.settings.nameEffect);
          EcoProfileStyle.applyNameColor(name, savedProfile.settings.nameColor);
        }).catch(function () { /* The profile can still be viewed with its default styling. */ });
      }

      /* ---- stats-driven parts ---- */
      function celebrate(items, kind) {
        if (!items.length) return;
        var top = items[items.length - 1];
        toast.replaceChildren(EcoBadges.medal(top.glyph || 'leaf', top.tone || 'emerald', false, true));
        var txt = node('div'); txt.append(node('strong', '', kind === 'level' ? top.name : (items.length > 1 ? items.length + ' new badges unlocked' : 'Badge unlocked: ' + top.name)), node('span', 'm', kind === 'level' ? top.msg : (items.length > 1 ? 'Latest: ' + top.name + '. See them in your collection below.' : top.trackTitle + ' · well done.')));
        var close = node('button', '', 'Nice'); close.type = 'button'; close.onclick = function () { toast.classList.remove('on'); };
        toast.append(txt, close); toast.classList.add('on');
      }

      function paint(s, states) {
        var seenBadges = readSeen(u.uid, 'badges'), earned = EcoBadges.earnedBadges(s), ids = earned.map(function (b) { return b.id; });
        var fresh = seenBadges === null ? [] : earned.filter(function (b) { return seenBadges.indexOf(b.id) === -1; });
        var seenMap = {}; fresh.forEach(function (b) { seenMap[b.id] = true; });
        if (!s.failed) writeSeen(u.uid, 'badges', ids);

        var lv = levelPanel(s);
        var L = lv.level; lvlBadge.textContent = String(L.level); rank.textContent = 'Level ' + L.level + ' · ' + L.title; rg.set(L.pct);
        var lastLevel = readSeen(u.uid, 'level');
        if (!s.failed) writeSeen(u.uid, 'level', L.level);

        show._seen = seenMap; showcase(s, show);
        twoHost.replaceChildren(lv.el, certPanel(s, states, u, function () { EcoBadges.ensureCertRequests(u, s).then(function (st) { paint(s, st); }); }));
        shelfHost.replaceChildren(shelf(s, seenMap));

        if (fresh.length) celebrate(fresh, 'badge');
        else if (lastLevel !== null && L.level > lastLevel) celebrate([{ name: 'Level ' + L.level + ': ' + L.title, msg: 'You moved up. Keep helping and reviewing to reach Level ' + (L.level + 1) + '.', glyph: 'leaf', tone: 'emerald' }], 'level');
        if (s.failed) twoHost.append(node('p', 'p-note', 'Some of your stats could not be loaded. If you are the site owner, publish the latest firestore.rules (see SETUP.md).'));
      }

      EcoBadges.stats(u.uid, { fresh: true }).then(function (s) {
        paint(s, null);
        return EcoBadges.ensureCertRequests(u, s).then(function (states) {
          paint(s, states);
          Object.keys(states).forEach(function (k) { if (states[k].justSent) { toast.replaceChildren(EcoBadges.medal('shield', 'cert', false, true)); var t = node('div'); t.append(node('strong', '', 'Certification request sent'), node('span', 'm', 'You reached the milestone for “' + EcoBadges.CERTS.filter(function (c) { return c.id === k; })[0].name + '”. Staff will review it.')); var c = node('button', '', 'Nice'); c.type = 'button'; c.onclick = function () { toast.classList.remove('on'); }; toast.append(t, c); toast.classList.add('on'); } });
        });
      }).catch(function () { twoHost.replaceChildren(node('p', 'p-note', 'Could not load your level and badges right now.')); });
    }).catch(function (e) { root.replaceChildren(node('p', 'p-muted', 'Unable to load account: ' + (e.message || 'Please refresh.'))); });
  }

  /* ------------------------------ dedicated profile editor ------------------------------ */
  function mountEditor(root) {
    EcotekkAuth.ready.then(function () {
      var u = EcotekkAuth.currentUser();
      if (!u) {
        root.replaceChildren(
          node('div', 'p-eyebrow', 'YOUR ECOTEKK ACCOUNT'),
          node('h1', 'p-heading', 'Sign in to edit your profile'),
          node('p', 'p-sub', 'Your profile information stays on My Space. Sign in to customize your public profile appearance.'),
          link('Log in / Sign up', 'login.html?next=edit-profile.html'),
          link('Back to My Space', 'profile.html', true)
        );
        return;
      }
      if (u.isGuest) {
        root.replaceChildren(
          node('div', 'p-eyebrow', 'PROFILE EDITOR'),
          node('h1', 'p-heading', 'Guest profiles cannot be edited'),
          node('p', 'p-sub', 'Sign in with a member account to save banners, frames, borders and name effects.'),
          link('Log in / Sign up', 'login.html?next=edit-profile.html'),
          link('Back to My Space', 'profile.html', true)
        );
        return;
      }

      var eyebrow = node('div', 'p-eyebrow', 'MY ECOTEKK / PROFILE EDITOR');
      var heading = node('h1', 'p-heading', 'Edit your profile');
      var intro = node('p', 'p-sub', 'Customize how other members see you. Your account information, badges and activity remain on your Profile page.');
      var nav = node('div', 'p-actions pf-editor-actions');
      nav.append(link('← Back to Profile', 'profile.html'));
      var host = node('div');
      host.append(node('section', 'p-panel', 'Loading your unlocked styles…'));
      root.replaceChildren(eyebrow, heading, intro, nav, host);

      Promise.all([
        EcoBadges.stats(u.uid, { fresh: true }),
        EcotekkAuth.isAdmin()
      ]).then(function (result) {
        var stats = result[0] || {};
        stats.isAdmin = !!result[1];
        var editorUser = Object.assign({}, u);
        var panel = customizationPanel(editorUser, stats);
        panel._setLiveTargets(null, null);
        host.replaceChildren(panel);
        if (EcotekkAuth.watchProfile) {
          try {
            EcotekkAuth.watchProfile(function (profile) {
              if (profile && typeof profile.name === 'string' && profile.name.trim()) {
                editorUser.name = profile.name.trim();
                if (panel._setDisplayName) panel._setDisplayName(editorUser.name);
              }
            });
          } catch (e) { /* The style editor can still work without the profile listener. */ }
        }
      }).catch(function (error) {
        host.replaceChildren(
          node('p', 'p-note', 'Could not load your badges and unlocked styles. Refresh the page and try again.'),
          node('p', 'p-msg', error && error.message ? error.message : '')
        );
      });
    }).catch(function (error) {
      root.replaceChildren(node('p', 'p-muted', 'Unable to open the profile editor: ' + (error.message || 'Please refresh.')));
    });
  }

  window.EcoProfile = { mount: mount, mountEditor: mountEditor };

})();
