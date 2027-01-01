/* EcoTekk business entry (business.html): one clear place to sign in or register as a repair shop / drop-off.
   A business account is the normal EcoTekk account plus a "business" role (clientele.js, demo storage) that opens
   clientele.html instead of the community profile. */
(function () {
  'use strict';
  var box = document.getElementById('bizAuth'), C = window.EcoClientele;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  var mode = new URLSearchParams(location.search).get('mode') === 'signup' ? 'signup' : 'signin';
  var user = null;

  function friendly(e) {
    var code = (e && e.code) || '', m = (e && e.message) || '';
    if (code === 'auth/invalid-credential' || /INVALID_LOGIN_CREDENTIALS|invalid-credential/.test(m)) return 'Incorrect email or password.';
    if (code === 'auth/email-already-in-use') return 'That email already has an account. Switch to “Sign in”, then use “Use this account as a business”.';
    if (code === 'auth/weak-password') return 'Choose a password with at least 6 characters.';
    if (code === 'auth/invalid-email') return 'That email address does not look right.';
    if (code === 'auth/network-request-failed') return 'Network error. Check your connection.';
    if (code === 'auth/too-many-requests') return 'Too many attempts. Try again in a few minutes.';
    if (code === 'auth/popup-closed-by-user') return 'The Google window was closed before finishing.';
    return m || 'Something went wrong. Please try again.';
  }

  function render() {
    box.replaceChildren();
    if (!window.EcotekkAuth) { box.append(el('p', 'cl-muted', 'Sign-in is not connected on this page. Check firebase-config.js.')); return; }
    if (user && !user.isGuest) { signedIn(); return; }
    form();
  }

  function signedIn() {
    var isBiz = !!C.roleFor(user.uid);
    box.append(el('h2', '', isBiz ? 'Welcome back' : 'You are signed in'));
    box.append(el('p', '', 'Signed in as ' + (user.name || user.email || 'your account') + (isBiz ? ' (business account).' : ' (community account).')));
    var row = el('div', 'cl-row');
    if (isBiz) {
      var go = el('a', 'et-btn', 'Open my business dashboard'); go.href = 'clientele.html'; row.append(go);
    } else {
      box.append(el('p', 'cl-muted', 'This account is a community account. You can use the same login for your business. It switches the account over to the business dashboard.'));
      var sw = el('button', 'et-btn', 'Use this account as a business'); sw.type = 'button';
      sw.onclick = function () { C.setRole(user.uid, { businessName: user.name || '' }); location.href = 'clientele.html'; };
      row.append(sw);
    }
    var out = el('button', 'et-btn ghost', 'Sign out'); out.type = 'button';
    out.onclick = function () { EcotekkAuth.logout().then(function () { user = null; render(); }); };
    row.append(out); box.append(row);
  }

  function form() {
    var signup = mode === 'signup';
    var tabs = el('div', 'cl-tabs'); tabs.setAttribute('role', 'tablist');
    [['signin', 'Sign in'], ['signup', 'Create a business account']].forEach(function (t) {
      var b = el('button', '', t[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', mode === t[0] ? 'true' : 'false');
      b.onclick = function () { mode = t[0]; render(); }; tabs.append(b);
    });
    var f = el('form', 'biz-form'); f.noValidate = false;
    function input(type, ph, auto, req) { var i = el('input', 'cl-input'); i.type = type; i.placeholder = ph; i.autocomplete = auto; i.required = req !== false; i.setAttribute('aria-label', ph); return i; }
    var nm = input('text', 'Business or owner name', 'organization'), em = input('email', 'Email address', 'email'), pw = input('password', 'Password', signup ? 'new-password' : 'current-password');
    pw.minLength = 6;
    var msg = el('p', 'cl-muted'); msg.setAttribute('role', 'status');
    var go = el('button', 'et-btn', signup ? 'Create business account' : 'Sign in to my business'); go.type = 'submit';
    if (signup) f.append(nm);
    f.append(em, pw, go, msg);
    var google = el('button', 'et-btn ghost', 'Continue with Google'); google.type = 'button';

    function finish() {
      var u = EcotekkAuth.currentUser();
      if (u && !u.isGuest) { C.setRole(u.uid, { businessName: nm.value.trim() }); location.href = 'clientele.html'; }
    }
    function run(action) {
      msg.textContent = 'Please wait…'; go.disabled = google.disabled = true;
      action().then(finish).catch(function (e) { msg.textContent = friendly(e); }).then(function () { go.disabled = google.disabled = false; });
    }
    f.onsubmit = function (ev) { ev.preventDefault(); run(function () { return signup ? EcotekkAuth.signup(nm.value, pw.value, em.value) : EcotekkAuth.login(em.value, pw.value); }); };
    google.onclick = function () { run(function () { return EcotekkAuth.googleLogin(); }); };
    box.append(el('h2', '', signup ? 'Register your business' : 'Business sign-in'), tabs, f, el('p', 'cl-muted', 'or'), google);
    box.append(el('p', 'cl-muted', 'Not a business? Community members sign in '), (function () { var a = el('a', '', 'here'); a.href = 'login.html'; return a; })());
  }

  if (!window.EcotekkAuth) { render(); return; }
  EcotekkAuth.ready.then(function () { user = EcotekkAuth.currentUser(); render(); });
})();
