/* EcoTekk public profile cosmetics.
   Cosmetic unlocks are tied to staff-awarded certification badges. Firestore rules
   verify those badge documents again when a customization is saved. */
(function (global) {
  'use strict';

  var DEFAULTS = { banner: 'forest', frame: 'plain', border: 'plain', nameEffect: 'none', nameColor: '#173e2d', accentColor: '#c5a04a' };
  var CATALOGUE = {
    banner: [
      { id: 'forest', label: 'Forest', detail: 'The classic EcoTekk look.' },
      { id: 'ocean', label: 'Ocean dusk', detail: 'Deep blue waves with a cool coastal glow.' },
      { id: 'sunset', label: 'Amber sunset', detail: 'Warm amber, rose and twilight gradients.' },
      { id: 'midnight', label: 'Midnight violet', detail: 'A dark violet night-sky finish.' },
      { id: 'reviewer', label: 'Golden canopy', detail: 'A warm gold-and-forest banner.', badge: 'reviewer', badgeName: 'Certified Reviewer' },
      { id: 'tech-guide', label: 'Tech guide', detail: 'A cool teal banner with a soft glow.', badge: 'helper', badgeName: 'Certified Tech Guide' },
      { id: 'admin-royal', label: 'Royal gold', detail: 'Midnight velvet, gold filigree and a regal glow.', admin: true },
      { id: 'admin-obsidian', label: 'Obsidian', detail: 'Black crystal with platinum highlights.', admin: true },
      { id: 'admin-celestial', label: 'Celestial', detail: 'Deep indigo with a celestial shimmer.', admin: true },
      { id: 'admin-evergreen', label: 'Gilded evergreen', detail: 'Emerald velvet framed by gold leaves.', admin: true }
    ],
    frame: [
      { id: 'plain', label: 'Clean frame', detail: 'A simple profile avatar.' },
      { id: 'mint', label: 'Mint halo', detail: 'A soft mint double-ring frame.' },
      { id: 'violet', label: 'Violet orbit', detail: 'A purple luminous avatar ring.' },
      { id: 'copper', label: 'Copper trim', detail: 'A warm copper metallic frame.' },
      { id: 'reviewer', label: 'Laurel frame', detail: 'A gold-trimmed avatar frame.', badge: 'reviewer', badgeName: 'Certified Reviewer' },
      { id: 'tech-guide', label: 'Shield frame', detail: 'A teal double-ring frame.', badge: 'helper', badgeName: 'Certified Tech Guide' },
      { id: 'admin-royal', label: 'Royal crest', detail: 'Ornate gold avatar surround.', admin: true },
      { id: 'admin-obsidian', label: 'Obsidian crown', detail: 'Dark crystal and platinum trim.', admin: true },
      { id: 'admin-celestial', label: 'Astral halo', detail: 'Animated star-like halo.', admin: true }
    ],
    border: [
      { id: 'plain', label: 'Natural edge', detail: 'A subtle profile border.' },
      { id: 'ocean', label: 'Ocean glass', detail: 'A layered blue glass-like edge.' },
      { id: 'violet', label: 'Amethyst edge', detail: 'A luminous violet double border.' },
      { id: 'copper', label: 'Copper filigree', detail: 'A warm copper luxury outline.' },
      { id: 'reviewer', label: 'Gold edge', detail: 'A bright gold profile border.', badge: 'reviewer', badgeName: 'Certified Reviewer' },
      { id: 'tech-guide', label: 'Evergreen edge', detail: 'A vivid green profile border.', badge: 'helper', badgeName: 'Certified Tech Guide' },
      { id: 'admin-royal', label: 'Gilded frame', detail: 'Layered gold luxury border.', admin: true },
      { id: 'admin-obsidian', label: 'Black diamond', detail: 'Obsidian with a platinum edge.', admin: true },
      { id: 'admin-celestial', label: 'Starlight', detail: 'Iridescent animated border.', admin: true }
    ],
    nameEffect: [
      { id: 'none', label: 'Static name', detail: 'No animation.' },
      { id: 'breathe', label: 'Soft breathe', detail: 'A gentle brightness pulse using your chosen colour.' },
      { id: 'neon', label: 'Neon edge', detail: 'A crisp neon glow using your chosen colour.' },
      { id: 'wave', label: 'Colour wave', detail: 'A flowing highlight that follows your chosen colour.' },
      { id: 'custom-spectrum', label: 'Colour pulse', detail: 'A clean glow animation using your chosen name colour.', badge: null },
      { id: 'reviewer', label: 'Shimmer', detail: 'A slow gold shine across your name.', badge: 'reviewer', badgeName: 'Certified Reviewer' },
      { id: 'tech-guide', label: 'Glow pulse', detail: 'A soft green glow around your name.', badge: 'helper', badgeName: 'Certified Tech Guide' },
      { id: 'admin-royal', label: 'Royal aura', detail: 'Gold metallic animated lettering.', admin: true },
      { id: 'admin-obsidian', label: 'Platinum sweep', detail: 'A polished silver light sweep.', admin: true },
      { id: 'admin-celestial', label: 'Aurora', detail: 'Animated multi-colour gradient.', admin: true }
    ]
  };
  var cache = Object.create(null);
  var CLASS_NAMES = [];
  Object.keys(CATALOGUE).forEach(function (kind) {
    CATALOGUE[kind].forEach(function (option) {
      var prefix = kind === 'nameEffect' ? 'eco-name-effect-' : 'eco-' + kind + '-';
      CLASS_NAMES.push(prefix + option.id);
    });
  });

  function database() {
    try { return global.firebase && firebase.apps && firebase.apps.length ? firebase.firestore() : null; }
    catch (e) { return null; }
  }
  function clean(source) {
    source = source || {};
    var result = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      if (key === 'nameColor' || key === 'accentColor') { result[key] = /^#[0-9a-fA-F]{6}$/.test(source[key] || '') ? source[key] : DEFAULTS[key]; return; }
      var options = CATALOGUE[key].map(function (item) { return item.id; });
      result[key] = options.indexOf(source[key]) !== -1 ? source[key] : DEFAULTS[key];
    });
    return result;
  }
  function load(uid, fresh) {
    if (!uid) return Promise.resolve({ name: 'EcoTekk member', settings: clean(DEFAULTS) });
    if (!fresh && cache[uid]) return cache[uid];
    var db = database();
    if (!db) return Promise.reject(new Error('Firebase is not connected.'));
    cache[uid] = db.collection('publicProfiles').doc(uid).get().then(function (snap) {
      if (!snap.exists) return { exists: false, name: 'EcoTekk member', settings: clean(DEFAULTS) };
      var data = snap.data() || {};
      return { exists: true, name: typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 80) : 'EcoTekk member', settings: clean(data) };
    }).catch(function (error) { delete cache[uid]; throw error; });
    return cache[uid];
  }
  function unlocked(option, stats) {
    return option.admin ? !!(stats && stats.isAdmin) : (!option.badge || !!(stats && stats.certs && stats.certs[option.badge]));
  }
  function save(uid, name, settings, stats) {
    var db = database();
    var current = global.EcotekkAuth && EcotekkAuth.currentUser();
    if (!db || !current || current.isGuest || current.uid !== uid) return Promise.reject(new Error('Sign in to customize your own profile.'));
    var selected = clean(settings);
    for (var key in CATALOGUE) {
      var option = CATALOGUE[key].filter(function (item) { return item.id === selected[key]; })[0];
      if (!unlocked(option, stats)) return Promise.reject(new Error('That style is locked. Earn the required certification badge first.'));
    }
    var data = {
      name: String(name || 'EcoTekk member').trim().slice(0, 80) || 'EcoTekk member',
      banner: selected.banner,
      frame: selected.frame,
      border: selected.border,
      nameEffect: selected.nameEffect,
      nameColor: selected.nameColor,
      accentColor: selected.accentColor,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    return db.collection('publicProfiles').doc(uid).set(data, { merge: true }).then(function () {
      delete cache[uid];
      cache[uid] = Promise.resolve({ exists: true, name: data.name, settings: selected });
      return selected;
    });
  }
  function apply(target, settings) {
    if (!target) return;
    var selected = clean(settings);
    CLASS_NAMES.forEach(function (c) { target.classList.remove(c); });
    target.classList.add('eco-banner-' + selected.banner);
    target.classList.add('eco-frame-' + selected.frame);
    target.classList.add('eco-border-' + selected.border);
    target.style.setProperty('--eco-name-color', selected.nameColor);
    target.style.setProperty('--eco-accent-color', selected.accentColor);
  }
  function applyNameEffect(element, effect) {
    if (!element) return;
    CATALOGUE.nameEffect.forEach(function (option) { element.classList.remove('eco-name-effect-' + option.id); });
    var safeEffect = CATALOGUE.nameEffect.some(function (option) { return option.id === effect; }) ? effect : 'none';
    element.classList.add('eco-name-effect-' + safeEffect);
  }
  function applyNameColor(element, color) {
    if (!element) return;
    var safeColor = /^#[0-9a-fA-F]{6}$/.test(color || '') ? color : DEFAULTS.nameColor;
    element.style.setProperty('--eco-name-color', safeColor);
    element.style.color = safeColor;
  }
  function decorateName(element, uid) {
    if (!element || !uid) return;
    load(uid).then(function (profile) {
      applyNameEffect(element, profile.settings.nameEffect);
      applyNameColor(element, profile.settings.nameColor);
    }).catch(function () { /* Cosmetic data must never block the surrounding page. */ });
  }
  function memberLink(label, uid) {
    var a = document.createElement('a');
    a.className = 'eco-member-link';
    a.textContent = label || 'Member';
    if (uid) {
      a.href = 'member.html?uid=' + encodeURIComponent(uid);
      decorateName(a, uid);
    } else {
      a.removeAttribute('href');
      a.classList.add('is-unlinked');
    }
    return a;
  }

  var adminCache = Object.create(null);
  function isAdmin(uid) {
    if (!uid) return Promise.resolve(false);
    if (adminCache[uid]) return adminCache[uid];
    var db = database();
    if (!db) return Promise.resolve(false);
    adminCache[uid] = db.collection('admins').doc(uid).get().then(function (snap) { return snap.exists; }).catch(function () { delete adminCache[uid]; return false; });
    return adminCache[uid];
  }
  function decorateAdminIdentity(uid, identity, card) {
    if (!uid || !identity) return Promise.resolve(false);
    return isAdmin(uid).then(function (yes) {
      if (!yes) return false;
      if (card) card.classList.add('eco-admin-comment');
      identity.classList.add('eco-admin-identity');
      if (!identity.querySelector('.eco-admin-badge')) {
        var badge = document.createElement('span'); badge.className = 'eco-admin-badge'; badge.textContent = 'ADMIN'; badge.setAttribute('aria-label', 'Administrator'); identity.appendChild(badge);
      }
      return true;
    });
  }

  global.EcoProfileStyle = {
    DEFAULTS: DEFAULTS,
    CATALOGUE: CATALOGUE,
    clean: clean,
    load: load,
    unlocked: unlocked,
    save: save,
    apply: apply,
    applyNameEffect: applyNameEffect,
    applyNameColor: applyNameColor,
    decorateName: decorateName,
    isAdmin: isAdmin,
    decorateAdminIdentity: decorateAdminIdentity,
    memberLink: memberLink,
    clearCache: function (uid) { if (uid) delete cache[uid]; else cache = Object.create(null); }
  };
})(window);
