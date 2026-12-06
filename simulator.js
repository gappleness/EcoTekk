/* EcoTekk Value Lab (simulator.html).
   Builds the form, draws the damage onto the phone preview and turns the answers into a price range with valuation.js.
   The "fix it" links go to the Device Explorer's issue guides (troubleshoot.js), so the two pages share one set of topics.

   Where state comes from, lowest to highest priority: defaults, the last session (localStorage), a shared link (?s=...),
   then explicit query params: ?brand=&model=&price=&months= and ?case=<explorer topic id>, which pre-selects the damage
   that topic is about (e.g. case=phone-battery-swollen).  Nothing here is sent anywhere. */
(function () {
  'use strict';
  var V = window.EcoValue, T = window.EcoTroubleshoot, C = window.EcoTekkContent || {}, D = window.EcoTekkDevices;
  var form = document.getElementById('simForm');
  if (!form || !V) return;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function money(n) { return V.money(n); }
  var STORE = 'ecotekk-sim-v1';

  /* ------------------------------- catalogue of phones ------------------------------- */
  var phones = {};   // brand -> [model names]
  if (D && D.brands) Object.keys(D.brands).forEach(function (b) {
    var list = (D.brands[b].models || []).filter(function (m) { return m.device === 'Phone'; }).map(function (m) { return m.value; });
    if (list.length) phones[b] = list;
  });
  var brandNames = Object.keys(phones).sort();

  /* ------------------------------- state ------------------------------- */
  var state = V.defaults();
  function merge(src) {
    if (!src || typeof src !== 'object') return;
    var d = V.defaults();
    Object.keys(d).forEach(function (k) {
      if (src[k] === undefined) return;
      if (Array.isArray(d[k])) state[k] = Array.isArray(src[k]) ? src[k].filter(function (x) { return typeof x === 'string'; }).slice(0, 8) : d[k];
      else if (typeof d[k] === 'number') { var n = Number(src[k]); if (isFinite(n)) state[k] = n; }
      else if (typeof d[k] === 'boolean') state[k] = !!src[k];
      else state[k] = String(src[k]).slice(0, 60);
    });
  }
  var q = new URLSearchParams(location.search);
  try { merge(JSON.parse(localStorage.getItem(STORE) || 'null')); } catch (e) { /* storage blocked or bad data */ }
  if (q.get('s')) { try { merge(JSON.parse(q.get('s'))); } catch (e) { /* ignore a broken link */ } }
  if (q.get('brand') && phones[q.get('brand')]) { state.brand = q.get('brand'); state.model = ''; }
  if (q.get('model') && state.brand && phones[state.brand] && phones[state.brand].indexOf(q.get('model')) !== -1) state.model = q.get('model');
  if (q.get('price')) merge({ price: q.get('price') });
  if (q.get('months')) merge({ months: q.get('months') });
  var presetCase = q.get('case') && T ? q.get('case') : '';
  var preset = presetCase && T ? T.simPreset(presetCase) : null;
  if (preset) {
    // an explorer topic pre-selects the damage it is about, on top of an otherwise healthy phone
    if (preset.screen) state.screen = preset.screen;
    if (preset.display) state.display = preset.display.slice();
    if (preset.battery) state.battery = preset.battery;
    if (preset.body) state.body = preset.body;
    if (preset.liquid) state.liquid = preset.liquid;
    if (preset.lock) state.lock = preset.lock;
    if (preset.faults) state.faults = preset.faults.slice();
  }
  if (state.price < 0) state.price = 0;
  state.months = Math.max(0, Math.min(120, Math.round(state.months)));

  /* ------------------------------- form building ------------------------------- */
  var inputs = {};
  var VIEW_OF = { screen: 'Front', display: 'Front', lock: 'Front', liquid: 'Front', body: 'Back', battery: 'Inside', faults: 'Front' };
  var lastChanged = '';

  function section(n, title, hint) {
    var f = el('fieldset', 'sim-sec'), l = el('legend'); l.append(el('span', '', String(n)), document.createTextNode(title)); f.append(l);
    if (hint) f.append(el('p', 'sim-hint', hint));
    form.append(f); return f;
  }
  function field(label, control, id, help) {
    var w = el('div'); var l = el('label', 'et-field', label); l.setAttribute('for', id); control.id = id; w.append(l, control);
    if (help) w.append(el('p', 'et-small', help)); return w;
  }
  function radios(parent, key, opts, cls) {
    var wrap = el('div', 'sim-choices' + (cls ? ' ' + cls : '')); wrap.setAttribute('role', 'radiogroup');
    inputs[key] = [];
    opts.forEach(function (o) {
      var lab = el('label', 'sim-choice' + (o[0] === 'swollen' || o[0] === 'account' || o[0] === 'damaged' ? ' danger' : ''));
      var r = el('input'); r.type = 'radio'; r.name = 'sim-' + key; r.value = o[0]; r.checked = state[key] === o[0];
      r.addEventListener('change', function () { if (!r.checked) return; state[key] = o[0]; lastChanged = key; update(); });
      var box = el('span'); box.append(el('strong', '', o[1])); if (o[2]) box.append(el('small', '', o[2]));
      lab.append(r, box); wrap.append(lab); inputs[key].push(r);
    });
    parent.append(wrap);
  }
  function checks(parent, key, opts) {
    var wrap = el('div', 'sim-chips'); inputs[key] = [];
    opts.forEach(function (o) {
      var lab = el('label', 'sim-chip'), c = el('input'); c.type = 'checkbox'; c.value = o[0]; c.checked = state[key].indexOf(o[0]) !== -1;
      c.addEventListener('change', function () {
        var s = state[key].filter(function (x) { return x !== o[0]; }); if (c.checked) s.push(o[0]); state[key] = s; lastChanged = key; update();
      });
      lab.append(c, el('span', '', o[1])); wrap.append(lab); inputs[key].push(c);
    });
    parent.append(wrap);
  }

  function build() {
    form.replaceChildren();
    var O = V.OPTIONS;

    var s1 = section(1, 'Your phone', 'Pick the model, or type it if it is not listed. The price is what it cost when it was new.');
    var brand = el('select', 'et-input'); brand.append(new Option('Choose a brand', ''));
    brandNames.forEach(function (b) { brand.append(new Option(b, b)); }); brand.append(new Option('Another brand', '__other'));
    brand.value = state.brand && phones[state.brand] ? state.brand : (state.brand ? '__other' : '');
    var model = el('select', 'et-input'), custom = el('input', 'et-input'); custom.type = 'text'; custom.maxLength = 40; custom.placeholder = 'Model name'; custom.value = state.customModel;
    function fillModels() {
      model.replaceChildren(new Option(brand.value && brand.value !== '__other' ? 'Choose a model' : 'Choose a brand first', ''));
      if (phones[brand.value]) phones[brand.value].forEach(function (m) { model.append(new Option(m, m)); });
      model.append(new Option('My model is not listed', '__other'));
      model.disabled = !brand.value || brand.value === '__other';
      model.value = state.model && phones[brand.value] && phones[brand.value].indexOf(state.model) !== -1 ? state.model : (state.customModel ? '__other' : '');
      customWrap.hidden = !(brand.value === '__other' || model.value === '__other');
    }
    var customWrap = el('div'); customWrap.append(field('Model name', custom, 'sim-custom'));
    brand.addEventListener('change', function () { state.brand = brand.value === '__other' ? '' : brand.value; state.model = ''; fillModels(); update(); });
    model.addEventListener('change', function () { state.model = model.value === '__other' ? '' : model.value; customWrap.hidden = model.value !== '__other'; update(); });
    custom.addEventListener('input', function () { state.customModel = custom.value.slice(0, 40); update(true); });
    var row = el('div', 'sim-row'); row.append(field('Brand', brand, 'sim-brand'), field('Model', model, 'sim-model')); s1.append(row, customWrap);
    var price = el('input', 'et-input'); price.type = 'number'; price.min = '0'; price.max = '500000'; price.step = '100'; price.inputMode = 'numeric'; price.placeholder = 'e.g. 18000'; price.value = state.price || '';
    var pw = el('div', 'sim-money'); pw.append(el('b', '', '₱'), price);
    price.addEventListener('input', function () { state.price = Math.max(0, Math.min(500000, Number(price.value) || 0)); lastChanged = 'price'; update(); });
    var pf = el('div'); var pl = el('label', 'et-field', 'Original price (₱)'); pl.setAttribute('for', 'sim-price'); price.id = 'sim-price'; pf.append(pl, pw, el('p', 'et-small', 'If you bought it second-hand, enter what a new one cost. We handle the age below.'));
    s1.append(pf); fillModels();

    var s2 = section(2, 'How long you have used it', 'Age is the biggest thing that moves the price.');
    radios(s2, 'bought', [['new', 'I bought it new', ''], ['used', 'I bought it second-hand', 'It was already a little old']], '');
    var months = el('input'); months.type = 'range'; months.min = '0'; months.max = '96'; months.step = '1'; months.value = state.months;
    var out = el('output'); out.setAttribute('for', 'sim-months');
    function monthsText(m) { var y = Math.floor(m / 12), r = m % 12; return !m ? 'Brand new' : [y ? y + (y === 1 ? ' year' : ' years') : '', r ? r + (r === 1 ? ' month' : ' months') : ''].filter(Boolean).join(' ') + ' of use'; }
    out.textContent = monthsText(state.months);
    months.addEventListener('input', function () { state.months = Number(months.value); out.textContent = monthsText(state.months); lastChanged = 'months'; update(); });
    var rg = el('div', 'sim-range'); var ml = el('label', 'et-field', 'Time you have had it'); ml.setAttribute('for', 'sim-months'); months.id = 'sim-months'; rg.append(ml, out, months); s2.append(rg);
    var age = el('select', 'et-input'); [['3', 'Under 6 months old'], ['9', '6–12 months old'], ['18', '1–2 years old'], ['30', '2–3 years old'], ['42', 'Over 3 years old']].forEach(function (a) { age.append(new Option(a[1], a[0])); });
    age.value = String(state.ageAtBuy);
    if (!age.value) age.value = '12';
    var ageWrap = field('How old was it when you got it?', age, 'sim-age'); ageWrap.hidden = state.bought !== 'used';
    age.addEventListener('change', function () { state.ageAtBuy = Number(age.value); update(); });
    s2.append(ageWrap);
    inputs.bought.forEach(function (r) { r.addEventListener('change', function () { ageWrap.hidden = state.bought !== 'used'; }); });

    var s3 = section(3, 'The screen', 'Be honest: buyers will check under a light.');
    radios(s3, 'screen', O.screen);
    s3.append(el('p', 'sim-hint', 'Any display problems? (pick all that apply)'));
    checks(s3, 'display', O.display);

    var s4 = section(4, 'The battery', 'Settings often show battery health. If not, go by how long it lasts.');
    radios(s4, 'battery', O.battery);

    var s5 = section(5, 'Body and water');
    radios(s5, 'body', O.body);
    s5.append(el('p', 'sim-hint', 'Has it ever been wet?'));
    radios(s5, 'liquid', O.liquid, 'three');

    var s6 = section(6, 'Does everything work?', 'Tick anything that is faulty.');
    checks(s6, 'faults', O.faults);

    var s7 = section(7, 'Locks and extras');
    radios(s7, 'lock', O.lock, 'three');
    var ex = el('div', 'sim-chips');
    [['box', 'I still have the box and charger'], ['warranty', 'It is still under warranty']].forEach(function (e) {
      var lab = el('label', 'sim-chip'), c = el('input'); c.type = 'checkbox'; c.checked = !!state[e[0]];
      c.addEventListener('change', function () { state[e[0]] = c.checked; lastChanged = e[0]; update(); });
      lab.append(c, el('span', '', e[1])); ex.append(lab); inputs[e[0]] = [c];
    });
    s7.append(ex);

    var act = el('div', 'sim-actions');
    var reset = el('button', 'et-btn ghost', 'Start over'); reset.type = 'button';
    reset.onclick = function () { state = V.defaults(); try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ } history.replaceState(null, '', 'simulator.html'); build(); update(); window.scrollTo({ top: 0 }); };
    var share = el('button', 'et-btn ghost', 'Copy a link to this simulation'); share.type = 'button';
    var msg = el('p', 'et-small'); msg.setAttribute('role', 'status');
    share.onclick = function () {
      var url = location.origin + location.pathname.replace(/[^/]*$/, '') + 'simulator.html?s=' + encodeURIComponent(JSON.stringify(state));
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { msg.textContent = 'Link copied. It holds only the answers on this form.'; }, function () { msg.textContent = url; });
      else msg.textContent = url;
    };
    act.append(reset, share, msg); form.append(act);
  }

  /* ------------------------------- phone preview ------------------------------- */
  var svg = { Front: document.getElementById('svgFront'), Back: document.getElementById('svgBack'), Inside: document.getElementById('svgInside') };
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.sim-tab'));
  var view = 'Front';
  function setView(name) {
    view = name;
    Object.keys(svg).forEach(function (k) { if (svg[k]) svg[k].hidden = k !== name; });
    tabs.forEach(function (t) { var on = t.getAttribute('data-view') === name; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { setView(t.getAttribute('data-view')); }); });

  var NS = 'http://www.w3.org/2000/svg';
  function crack(g, cx, cy, seed, reach) {
    var s = seed; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var rays = [], n = 12, d = '', ring = '';
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2 + (rnd() - .5) * .35, len = reach * (.55 + rnd() * .6), pts = [[cx, cy]], steps = 5;
      for (var k = 1; k <= steps; k++) { var r = len * k / steps, j = (rnd() - .5) * .12; pts.push([cx + Math.cos(a + j) * r, cy + Math.sin(a + j) * r]); }
      rays.push(pts); d += 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
    }
    [2, 3, 4].forEach(function (k) {
      var p = 'M';
      rays.forEach(function (pts, i) { var pt = pts[k]; p += (i ? 'L' : '') + pt[0].toFixed(1) + ' ' + pt[1].toFixed(1); });
      ring += p + 'Z';
    });
    g.replaceChildren();
    [['#000', .35, 3, 1], ['#fff', .9, 1.2, 0]].forEach(function (st) {
      var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d + ring); p.setAttribute('fill', 'none'); p.setAttribute('stroke', st[0]); p.setAttribute('stroke-opacity', st[1]);
      p.setAttribute('stroke-width', st[2]); p.setAttribute('stroke-linejoin', 'round'); if (st[3]) p.setAttribute('transform', 'translate(1.5 1.5)'); g.appendChild(p);
    });
  }
  function fx(id, on) { var n = document.getElementById(id); if (n) n.hidden = !on; }
  var builtCracks = false;
  function drawPhone() {
    if (!builtCracks) { crack(document.getElementById('fxShatter'), 170, 250, 17, 260); crack(document.getElementById('fxBackCrack'), 190, 410, 41, 210); builtCracks = true; }
    fx('fxScratch', state.screen === 'scratches'); fx('fxHair', state.screen === 'hairline'); fx('fxShatter', state.screen === 'shattered');
    fx('fxLines', state.display.indexOf('lines') !== -1); fx('fxBurn', state.display.indexOf('burnin') !== -1); fx('fxTouch', state.display.indexOf('touch') !== -1);
    fx('fxLiquid', state.liquid !== 'none'); fx('fxLock', state.lock === 'account');
    fx('fxScuff', state.body === 'scuffs' || state.body === 'dents'); fx('fxDent', state.body === 'dents'); fx('fxBackCrack', state.body === 'cracked'); fx('fxBulge', state.battery === 'swollen');
    var swollen = state.battery === 'swollen', cap = { great: 1, good: .88, worn: .72, poor: .5, swollen: 1 }[state.battery] || 1;
    fx('cellNormal', !swollen); fx('cellSwollen', swollen);
    var fill = document.getElementById('cellFill'); if (fill) { fill.setAttribute('y', (166 + 278 * (1 - cap)).toFixed(1)); fill.setAttribute('height', (278 * cap).toFixed(1)); fill.setAttribute('fill', cap > .8 ? '#3fb97b' : cap > .6 ? '#e2b13c' : '#e0654f'); }
    var lab = document.getElementById('cellLabel'); if (lab) lab.textContent = swollen ? 'SWOLLEN: stop charging' : 'Battery capacity: about ' + Math.round(cap * 100) + '% of new';
    var pl = document.getElementById('portLabel'); if (pl) pl.textContent = state.faults.indexOf('port') !== -1 ? 'Charging port (faulty)' : 'Charging port';
    // show the view that matches what was just changed
    if (lastChanged && VIEW_OF[lastChanged] && VIEW_OF[lastChanged] !== view) setView(VIEW_OF[lastChanged]);
    if (lastChanged === 'faults' && state.faults.indexOf('port') !== -1) setView('Inside');
    if (lastChanged === 'battery' && state.battery === 'swollen' && view === 'Front') setView('Inside');
  }
  var presetNote = '';
  function caption(r) {
    if (presetNote && !lastChanged) { document.getElementById('simCaption').textContent = presetNote; return; }
    presetNote = '';
    var bits = [];
    var scr = { scratches: 'light scratches', hairline: 'a hairline crack', shattered: 'shattered glass' }[state.screen]; if (scr) bits.push('screen: ' + scr);
    var dl = { lines: 'lines or dead pixels', burnin: 'burn-in', touch: 'touch faults' }; state.display.forEach(function (d) { bits.push('display: ' + dl[d]); });
    if (state.battery === 'swollen') bits.push('a swollen battery'); else if (state.battery === 'worn' || state.battery === 'poor') bits.push('a ' + state.battery + ' battery');
    if (state.body === 'dents' || state.body === 'cracked') bits.push(state.body === 'dents' ? 'a dented frame' : 'a bent frame or cracked back');
    if (state.liquid !== 'none') bits.push('liquid exposure');
    if (state.lock === 'account') bits.push('an account lock');
    state.faults.forEach(function (f) { bits.push(V.FAULT_LABEL[f].toLowerCase()); });
    document.getElementById('simCaption').textContent = bits.length ? 'Showing: ' + bits.join(', ') + '.' : 'No damage selected. This is a phone in good shape.';
  }

  /* ------------------------------- results ------------------------------- */
  function explorerUrl(caseId) {
    var t = C[caseId], qs = new URLSearchParams({ category: t ? t.category : '', device: 'Phone', case: caseId });
    if (state.brand) qs.set('brand', state.brand); if (state.model) qs.set('model', state.model);
    return 'explore.html?' + qs.toString();
  }
  function linkTo(text, href, cls) { var a = el('a', cls || '', text); a.href = href; return a; }
  function card(title, eyebrow, intro, wide) {
    var c = el('section', 'et-card sim-card' + (wide ? ' wide' : '')); c.append(el('span', 'et-eyebrow', eyebrow), el('h2', '', title)); if (intro) c.append(el('p', '', intro)); return c;
  }
  function rangeBar(low, high, likely, max) {
    var b = el('div', 'sim-rangebar'), i = el('i'), m = el('em');
    i.style.left = (low / max * 100) + '%'; i.style.width = Math.max(1.5, (high - low) / max * 100) + '%'; m.style.left = (likely / max * 100) + '%';
    b.append(i); if (likely !== null) b.append(m); return b;
  }
  function name() { return (state.brand ? state.brand + ' ' : '') + (state.model || state.customModel || 'phone'); }

  function renderResult(r) {
    var box = document.getElementById('simResult'), det = document.getElementById('simDetails'), mini = document.getElementById('simMini');
    box.replaceChildren(); det.replaceChildren();
    if (!r.ok) { box.append(el('span', 'et-eyebrow', 'Estimated value'), el('p', 'et-small', 'Enter what the phone cost new (step 1) and the estimate appears here, updating as you change anything.')); mini.hidden = true; return; }

    box.append(el('span', 'et-eyebrow', 'Estimated second-hand value · ' + name()));
    var v = el('div', 'sim-value'); v.append(el('strong', '', money(r.value)), el('span', '', 'likely · ' + money(r.low) + ' to ' + money(r.high))); box.append(v);
    box.append(rangeBar(r.low, r.high, r.value, Math.max(r.high * 1.15, 1)));
    var rl = el('div', 'sim-rangelabels'); rl.append(el('span', '', 'Low ' + money(r.low)), el('span', '', 'High ' + money(r.high))); box.append(rl);
    var g = el('div', 'sim-grade' + (r.grade.letter === '!' || r.grade.letter === 'E' ? ' bad' : '')); g.append(el('b', '', r.grade.letter), document.createTextNode('Condition: ' + r.grade.name)); box.append(g);
    box.append(el('p', 'et-small', 'As new, a ' + monthsAge(r.age) + ' old model would be about ' + money(r.base) + '. Damage and wear take it down to the figure above.'));
    r.safety.forEach(function (s) {
      var a = el('div', 'sim-alert ' + s.level); a.setAttribute('role', 'note'); a.append(document.createTextNode(s.text + ' ')); a.append(linkTo('Open the guide →', explorerUrl(s.caseId))); box.append(a);
    });
    mini.hidden = false; document.getElementById('simMiniValue').textContent = money(r.value);

    /* 1 where the number comes from */
    var wf = card('Where the number comes from', 'The breakdown', 'Start from what the phone would be worth with nothing wrong, then take off what each problem costs a buyer.');
    var rows = el('div', 'sim-wf'), max = Math.max(r.base, 1);
    function wrow(cls, label, amt, text) { var rw = el('div', 'sim-wf-row ' + cls), bar = el('div', 'bar'), i = el('i'); i.style.width = Math.max(1.5, Math.min(100, amt / max * 100)) + '%'; bar.append(i); rw.append(el('span', '', label), bar, el('b', '', text)); rows.append(rw); }
    wrow('start', 'Worth with nothing wrong', r.base, money(r.base));
    r.items.forEach(function (it) { wrow('', it.label + (it.shared ? ' (same repair)' : ''), it.amount, '− ' + money(it.amount)); });
    if (r.extras > 0) wrow('plus', (state.box ? 'Box and charger' : '') + (state.box && state.warranty ? ' + ' : '') + (state.warranty ? 'Warranty' : ''), r.extras, '+ ' + money(r.extras));
    r.notes.forEach(function (n) { var rw = el('div', 'sim-wf-row'); rw.append(el('span', '', n.label), el('span'), el('b', '', '× ' + n.factor)); rows.append(rw); });
    if (r.locked) { var lk = el('div', 'sim-wf-row'); lk.append(el('span', '', 'Locked to an account: parts value only'), el('span'), el('b', '', '→ ' + money(r.salvage))); rows.append(lk); }
    wrow('end', 'Likely value', r.value, money(r.value));
    wf.append(rows); det.append(wf);

    /* 2 where to sell */
    var ch = card('Where you could sell it', 'Channels', 'The same phone fetches different money depending on who buys it.');
    var list = el('div', 'sim-ch'), cmax = Math.max.apply(null, r.channels.map(function (c) { return c.high; })) * 1.1 || 1;
    r.channels.forEach(function (c) {
      var rw = el('div', 'sim-ch-row'), s = el('strong'); s.append(el('span', '', c.name), el('span', '', money(c.low) + ' – ' + money(c.high)));
      rw.append(s, rangeBar(c.low, c.high, null, cmax), el('p', '', c.note)); list.append(rw);
    });
    ch.append(list); det.append(ch);

    /* 3 fix first? */
    var fx = card('Fix it first, or sell it as it is?', 'Repair or sell', r.repairs.length ? 'For each problem: what a repair roughly costs, what it adds to the price, and whether it pays off. Costs are ballpark figures from typical shop prices; always get a written quote.' : 'Nothing here needs a repair to sell. If you are keeping the phone, the guides below still help.', true);
    var fl = el('div', 'sim-fix');
    r.repairs.forEach(function (rp) {
      var rw = el('div', 'sim-fix-row'), h = el('h3', '', rp.label);
      var p = el('p', '', rp.verdictText);
      var nums = el('div', 'nums'); nums.append(el('b', '', money(rp.cost.lo) + ' – ' + money(rp.cost.hi)), document.createTextNode('adds about ' + money(Math.max(0, rp.gain))));
      var left = el('div'); left.append(h, el('span', 'sim-verdict ' + rp.verdict, { fix: 'Worth fixing', even: 'Break-even', skip: 'Sell as-is', must: 'Safety: fix first', free: 'Free fix' }[rp.verdict]), p);
      var links = el('div', 'sim-links'); links.append(linkTo('How to fix it →', explorerUrl(rp.caseId)), linkTo('Find a repair shop →', 'techhelp.html?device=phones')); left.append(links);
      rw.append(left, nums); fl.append(rw);
    });
    fx.append(fl);
    if (r.repairs.length > 1) {
      var tot = el('p', 'sim-total'); tot.append(el('strong', '', 'Fix everything: '), document.createTextNode('costs about ' + money(r.fixAll.cost) + ' and lifts the price to about ' + money(r.fixAll.value) + ', ' + (r.fixAll.net > 0 ? 'a gain of about ' + money(r.fixAll.net) + ' after paying for the repairs.' : r.fixAll.net < -50 ? 'about ' + money(-r.fixAll.net) + ' less than you would spend. Only worth it if you want to keep the phone.' : 'roughly break-even.')));
      fx.append(tot);
    }
    det.append(fx);

    /* 4 waiting */
    var tm = card('What waiting costs you', 'Simulate time', 'The same phone, same condition, month by month. The dashed line is how much a flawless one would hold.');
    tm.append(chart(r.projection), (function () { var l = el('div', 'sim-legend'); var a = el('span'), i1 = el('i'); a.append(i1, document.createTextNode('Your phone as it is')); var b = el('span'), i2 = el('i', 'd'); b.append(i2, document.createTextNode('If nothing were wrong')); l.append(a, b); return l; })());
    tm.append(el('p', 'et-small', 'Over the next 6 months this phone loses roughly ' + money(r.monthlyLoss * 6) + ' (about ' + money(r.monthlyLoss) + ' a month). If you are not going to use it, sooner is better.'));
    det.append(tm);

    /* 5 next steps */
    var nx = card('What to do next', 'Next steps', 'Pick the path that fits.');
    var n = el('div', 'sim-next');
    var sellUrl = 'explore.html?' + new URLSearchParams(Object.assign({ category: 'reuse', device: 'Phone', case: 'phone-sell' }, state.brand ? { brand: state.brand } : {}, state.model ? { model: state.model } : {})).toString();
    n.append(linkTo('Prepare it for sale →', sellUrl, 'et-btn'), linkTo('Find a repair shop →', 'techhelp.html?device=phones', 'et-btn ghost'), linkTo('Recycle it →', 'ewaste.html?type=phones', 'et-btn ghost'),
      linkTo('Ask the community →', 'forum.html?new=1&device=Phone&topic=' + encodeURIComponent('What is a fair price for my ' + name().slice(0, 40) + '?'), 'et-btn ghost'));
    nx.append(n); det.append(nx);
  }
  function monthsAge(m) { var y = Math.floor(m / 12), r = m % 12; return (y ? y + 'y ' : '') + (r || !y ? r + 'm' : '').trim(); }

  function chart(pts) {
    var W = 560, H = 210, L = 46, R = 12, Tp = 12, B = 30, max = Math.max.apply(null, pts.map(function (p) { return p.perfect; }).concat([1])) * 1.05;
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('class', 'sim-chart'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Estimated value over the next 24 months');
    function X(m) { return L + (W - L - R) * m / 24; } function Y(v) { return Tp + (H - Tp - B) * (1 - v / max); }
    function add(tag, attrs, text) { var n = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); if (text) n.textContent = text; s.appendChild(n); return n; }
    [0, .5, 1].forEach(function (f) { var v = max * f; add('line', { class: 'grid', x1: L, x2: W - R, y1: Y(v), y2: Y(v) }); add('text', { x: L - 6, y: Y(v) + 3, 'text-anchor': 'end' }, '₱' + (v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v))); });
    [0, 6, 12, 18, 24].forEach(function (m) { add('text', { x: X(m), y: H - 8, 'text-anchor': 'middle' }, m ? '+' + m + ' mo' : 'Now'); });
    add('polyline', { class: 'perfect', points: pts.map(function (p) { return X(p.m).toFixed(1) + ',' + Y(p.perfect).toFixed(1); }).join(' ') });
    add('polyline', { class: 'now', points: pts.map(function (p) { return X(p.m).toFixed(1) + ',' + Y(p.now).toFixed(1); }).join(' ') });
    add('circle', { cx: X(0), cy: Y(pts[0].now), r: 5, fill: '#e2b13c', stroke: '#fff', 'stroke-width': 2 });
    return s;
  }

  /* ------------------------------- loop ------------------------------- */
  var pending = false;
  function update(skipForm) {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
    if (pending) return; pending = true;
    requestAnimationFrame(function () {
      pending = false;
      var r = V.evaluate(state);
      drawPhone(); caption(r); renderResult(r);
      lastChanged = '';
    });
  }

  build(); setView('Front');
  if (preset) {
    // jump to the part of the phone the explorer topic was about, and say so
    if (preset.battery) setView('Inside'); else if (preset.body) setView('Back');
    if (C[presetCase]) presetNote = 'Pre-filled from the guide “' + C[presetCase].problem + '”. Change anything to match your phone.';
  }
  update();
})();
