/* EcoTekk public profile cosmetics.
   Cosmetic unlocks are tied to staff-awarded certification badges. Firestore rules
   verify those badge documents again when a customization is saved. */
(function (global) {
  'use strict';

  var DEFAULTS = { banner: 'forest', frame: 'plain', border: 'plain', nameEffect: 'none' };
  var CATALOGUE = {
    banner: [
      { id: 'forest', label: 'Forest', detail: 'The classic EcoTekk look.' },
      { id: 'reviewer', label: 'Golden canopy', detail: 'A warm gold-and-forest banner.', badge: 'reviewer', badgeName: 'Certified Reviewer' },
      { id: 'tech-guide', label: 'Tech guide', detail: 'A cool teal banner with a soft glow.', badge: 'helper', badgeName: 'Certified Tech Guide' }
    ],
    frame: [
      { id: 'plain', label: 'Clean frame', detail: 'A simple profile avatar.' },
      { id: 'reviewer', label: 'Laurel frame', detail: 'A gold-trimmed avatar frame.', badge: 'reviewer', badgeName: 'Certified Reviewer' },
      { id: 'tech-guide', label: 'Shield frame', detail: 'A teal double-ring frame.', badge: 'helper', badgeName: 'Certified Tech Guide' }
    ],
    border: [
      { id: 'plain', label: 'Natural edge', detail: 'A subtle profile border.' },
      { id: 'reviewer', label: 'Gold edge', detail: 'A bright gold profile border.', badge: 'reviewer', badgeName: 'Certified Reviewer' },
      { id: 'tech-guide', label: 'Evergreen edge', detail: 'A vivid green profile border.', badge: 'helper', badgeName: 'Certified Tech Guide' }
    ],
    nameEffect: [
      { id: 'none', label: 'Static name', detail: 'No animation.' },
      { id: 'reviewer', label: 'Shimmer', detail: 'A slow gold shine across your name.', badge: 'reviewer', badgeName: 'Certified Reviewer' },
      { id: 'tech-guide', label: 'Glow pulse', detail: 'A soft green glow around your name.', badge: 'helper', badgeName: 'Certified Tech Guide' }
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
    return !option.badge || !!(stats && stats.certs && stats.certs[option.badge]);
  }
  function save(uid, name, settings, stats) {
    var db = database();
    var current = global.EcotekkAuth && EcotekkAuth.currentUser();
    if (!db || !current || current.isGuest || current.uid !== uid) return Promise.reject(new Error('Sign in to customize your own profile.'));
    var selected = clean(settings);
    for (var key in selected) {
      var option = CATALOGUE[key].filter(function (item) { return item.id === selected[key]; })[0];
      if (!unlocked(option, stats)) return Promise.reject(new Error('That style is locked. Earn the required certification badge first.'));
    }
    var data = {
      name: String(name || 'EcoTekk member').trim().slice(0, 80) || 'EcoTekk member',
      banner: selected.banner,
      frame: selected.frame,
      border: selected.border,
      nameEffect: selected.nameEffect,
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
  }
  function applyNameEffect(element, effect) {
    if (!element) return;
    element.classList.remove('eco-name-effect-none', 'eco-name-effect-reviewer', 'eco-name-effect-tech-guide');
    var safeEffect = ['none','reviewer','tech-guide'].indexOf(effect) !== -1 ? effect : 'none';
    element.classList.add('eco-name-effect-' + safeEffect);
  }
  function decorateName(element, uid) {
    if (!element || !uid) return;
    load(uid).then(function (profile) { applyNameEffect(element, profile.settings.nameEffect); })
      .catch(function () { /* Cosmetic data must never block the surrounding page. */ });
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

  global.EcoProfileStyle = {
    DEFAULTS: DEFAULTS,
    CATALOGUE: CATALOGUE,
    clean: clean,
    load: load,
    unlocked: unlocked,
    save: save,
    apply: apply,
    applyNameEffect: applyNameEffect,
    decorateName: decorateName,
    memberLink: memberLink,
    clearCache: function (uid) { if (uid) delete cache[uid]; else cache = Object.create(null); }
  };
})(window);
