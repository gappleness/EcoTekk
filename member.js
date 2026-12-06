/* Public EcoTekk member profile. Only display name, public badges and cosmetics are shown here. */
(function () {
  'use strict';
  var root = document.getElementById('memberRoot');
  var uid = new URLSearchParams(location.search).get('uid') || '';
  function node(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function link(text, href, secondary) {
    var a = node('a', 'p-action' + (secondary ? ' secondary' : ''), text);
    a.href = href;
    return a;
  }
  function fail(message) {
    root.replaceChildren(node('div', 'p-eyebrow', 'ECOTEKK / MEMBER PROFILE'), node('h1', 'p-heading', 'Profile unavailable'), node('p', 'p-sub', message));
    var actions = node('div', 'p-actions');
    actions.append(link('Open the community', 'forum.html'), link('Go to My Space', 'profile.html', true));
    root.append(actions);
  }
  function render(profile, stats) {
    var settings = profile.settings;
    var hero = node('section', 'eco-member-card');
    hero.setAttribute('aria-label', 'Public member profile');
    var identity = node('div', 'eco-member-id');
    var avatar = node('div', 'p-avatar', profile.name.trim().slice(0, 1).toUpperCase());
    avatar.setAttribute('aria-hidden', 'true');
    var copy = node('div', 'eco-member-copy');
    var rank = EcoBadges.level(EcoBadges.xp(stats));
    copy.append(node('p', 'pf-rank', 'ECOTEKK MEMBER · LEVEL ' + rank.level));
    var name = node('h2', '', profile.name);
    EcoProfileStyle.applyNameEffect(name, settings.nameEffect); name.style.color = settings.nameColor; name.style.color = settings.nameColor;
    copy.append(name, node('p', 'eco-member-meta', rank.title + ' · Public profile'));
    identity.append(avatar, copy);

    var show = node('div', 'pf-show');
    var title = node('div', 'pf-show-title');
    title.append(node('strong', '', 'Badge showcase'));
    show.append(title);
    var medals = node('div', 'pf-medals');
    var earned = EcoBadges.showcase(stats);
    if (earned.length) {
      earned.slice(0, 5).forEach(function (badge) {
        var item = node('div', 'pf-medal');
        item.append(EcoBadges.medal(badge.glyph, badge.tone, false, false), node('span', 'n', badge.name), node('small', '', badge.trackTitle));
        medals.append(item);
      });
    } else {
      var empty = node('p', 'pf-empty', 'No badges earned yet.');
      show.append(empty);
    }
    if (medals.children.length) show.append(medals);
    hero.append(identity, show);
    EcoProfileStyle.apply(hero, settings);

    var eyebrow = node('div', 'p-eyebrow', 'ECOTEKK / COMMUNITY MEMBER');
    var heading = node('h1', 'p-heading', profile.name + '’s profile');
    var sub = node('p', 'p-sub', 'A public look at this member’s EcoTekk badges and profile style.');
    var actions = node('div', 'p-actions');
    actions.append(link('Visit the community', 'forum.html'), link('My Space', 'profile.html', true));
    root.replaceChildren(eyebrow, heading, sub, hero, actions);
    document.title = 'EcoTekk | ' + profile.name + '’s profile';
    EcoProfileStyle.decorateName(heading, uid);
  }

  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) {
    fail('This member profile link is missing a valid account ID.');
    return;
  }
  if (!window.firebase || !firebase.apps || !firebase.apps.length) {
    fail('The profile service is not connected yet.');
    return;
  }
  var authReady = window.EcotekkAuth ? EcotekkAuth.ready : Promise.resolve();
  authReady.then(function () {
    var current = window.EcotekkAuth && EcotekkAuth.currentUser();
    if (current && !current.isGuest && current.uid === uid && EcotekkAuth.ensurePublicProfile) return EcotekkAuth.ensurePublicProfile();
  }).then(function () {
    return Promise.all([
      EcoProfileStyle.load(uid, true),
      EcoBadges.stats(uid, { fresh: true })
    ]);
  }).then(function (result) {
    if (!result[0] || !result[0].exists) {
      fail('This member has not set up a public profile yet.');
      return;
    }
    render(result[0], result[1]);
  }).catch(function () {
    fail('Could not load this profile right now. Please try again later.');
  });
})();
