/* EcoTekk Value Lab engine: a transparent, rule-based estimate of what a used phone could sell for, and whether fixing
   something first would pay off. No network, no DOM, no prices of real listings: it only turns the answers on the form
   into pesos. Everything it assumes is written down below so it can be argued with and tuned.

   window.EcoValue.evaluate(state) -> result      (see "result" at the bottom)
   window.EcoValue.defaults()      -> a fresh state
   window.EcoValue.OPTIONS         -> the labelled choices the form shows

   HOW THE NUMBER IS BUILT
   1. Start from the original price and let it depreciate with age. The monthly rate is about 2.8% (a phone keeps ~71% of
      its price after a year, ~51% after two). iPhones lose value more slowly (x0.75); cheap phones and Android flagships
      lose it faster (x1.1).  The formula is retained = exp(-rate * months), never below 7%.
   2. Take off what each problem costs a buyer. For things a shop can fix, the buyer deducts the repair cost (the middle
      of troubleshoot.js's range for that fix) plus ~20% for their trouble. For cosmetic wear it is a share of the value.
   3. Liquid damage and carrier locks scale the value down; an account lock leaves only parts value.
   4. Never go below the parts value (roughly 12% of the depreciated value, at least P250).
   The range is wider the more problems there are, because damaged phones are harder to price.

   These are planning figures, not an appraisal. Real offers depend on the buyer, the week and the local market. */
(function (global) {
  'use strict';

  var OPTIONS = {
    screen: [['ok', 'Flawless', 'No marks you can see'], ['scratches', 'Light scratches', 'Visible only in light'], ['hairline', 'Hairline crack', 'Thin crack, display still works'], ['shattered', 'Shattered glass', 'Spider-web cracks or missing pieces']],
    display: [['lines', 'Lines or dead pixels'], ['burnin', 'Burn-in or color patches'], ['touch', 'Dead zones or ghost touch']],
    battery: [['great', 'Like new', '90–100% health, lasts a full day'], ['good', 'Good', '80–89%, small drop in battery life'], ['worn', 'Worn', 'Below 80%, drains fast'], ['poor', 'Poor', 'Shuts off at 20–40% or won’t hold a charge'], ['swollen', 'Swollen', 'Back or screen is bulging']],
    body: [['ok', 'Flawless', 'Looks new'], ['scuffs', 'Light scuffs', 'Minor wear on frame or back'], ['dents', 'Dents or chips', 'Frame corners dented or chipped'], ['cracked', 'Bent or cracked back', 'Back glass cracked or frame bent']],
    liquid: [['none', 'Never wet', ''], ['exposed', 'Got wet, still works', 'Splash or dunk, no faults yet'], ['damaged', 'Water damaged', 'Corrosion or faults after liquid']],
    faults: [['camera', 'Camera'], ['audio', 'Speaker or microphone'], ['port', 'Charging port'], ['buttons', 'Buttons'], ['bio', 'Fingerprint or face unlock'], ['network', 'SIM or signal']],
    lock: [['none', 'Unlocked and signed out', ''], ['carrier', 'Locked to one carrier', 'Only works with one network'], ['account', 'Still linked to an account', 'Asks for a Google or Apple ID after reset']]
  };

  function defaults() {
    return { brand: '', model: '', customModel: '', price: 0, months: 18, bought: 'new', ageAtBuy: 12,
             screen: 'ok', display: [], battery: 'good', body: 'scuffs', liquid: 'none', faults: [], lock: 'none', box: false, warranty: false };
  }

  /* what each fault id costs to fix, as troubleshoot.js case ids */
  var FAULT_CASE = { camera: 'phone-camera', audio: 'phone-audio', port: 'phone-port-loose', buttons: 'phone-buttons-bio', bio: 'phone-buttons-bio', network: 'phone-network' };
  var FAULT_LABEL = { camera: 'Camera fault', audio: 'Speaker or microphone fault', port: 'Charging port fault', buttons: 'Stuck or dead button', bio: 'Fingerprint or face unlock fault', network: 'SIM or signal fault' };
  var BUYER = 1.2;           // buyers deduct the repair plus ~20%

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function round50(n) { return Math.max(0, Math.round(n / 50) * 50); }
  function money(n) { return '₱' + Math.round(n).toLocaleString('en-PH'); }
  function has(a, v) { return (a || []).indexOf(v) !== -1; }

  function repairMid(caseId, price) {
    var T = global.EcoTroubleshoot, r = T && T.repairRange(caseId, price);
    return r ? r : { lo: 0, hi: 0, mid: 0 };
  }

  function depreciation(s, months) {
    var rate = 0.028;
    if (s.brand === 'Apple') rate *= 0.75;
    else if (s.price >= 45000 || s.price < 10000) rate *= 1.1;
    else if (s.brand === 'Samsung') rate *= 1.0;
    else rate *= 1.05;
    return clamp(Math.exp(-rate * months), 0.07, 1);
  }

  /* One pass: returns { value, base, items, safety, ... } for a state. */
  function run(s, monthsOverride) {
    var price = Math.max(0, Number(s.price) || 0);
    var months = monthsOverride !== undefined ? monthsOverride : (Number(s.months) || 0);
    var age = months + (s.bought === 'used' ? (Number(s.ageAtBuy) || 0) : 0);
    var retained = depreciation({ brand: s.brand, price: price }, age);
    var base = price * retained;
    var salvage = Math.max(250, base * 0.12);
    var items = [], safety = [], repairable = [];
    var displayGroup = [];

    function cosmetic(id, label, pct) { var a = base * pct; if (a > 0) items.push({ id: id, label: label, amount: a, type: 'cosmetic' }); }
    function repair(id, label, caseId, mult, minPct, group) {
      var r = repairMid(caseId, price), a = Math.max(r.mid * mult, base * minPct);
      var it = { id: id, label: label, amount: a, type: 'repair', caseId: caseId, cost: r, group: group || id };
      items.push(it); repairable.push(it); return it;
    }

    // screen glass
    if (s.screen === 'scratches') cosmetic('screen', 'Light screen scratches', 0.03);
    else if (s.screen === 'hairline') { var a1 = repair('screen', 'Hairline crack in the glass', 'phone-screen-cracked', 0.6 * BUYER, 0.06, 'display'); displayGroup.push(a1); }
    else if (s.screen === 'shattered') { var a2 = repair('screen', 'Shattered screen glass', 'phone-screen-cracked', BUYER, 0.15, 'display'); displayGroup.push(a2); }
    // display faults
    if (has(s.display, 'lines')) displayGroup.push(repair('d-lines', 'Display lines or dead pixels', 'phone-display-lines', BUYER, 0.25, 'display'));
    if (has(s.display, 'burnin')) displayGroup.push(repair('d-burn', 'Burn-in or color patches', 'phone-display-lines', 0.7 * BUYER, 0.1, 'display'));
    if (has(s.display, 'touch')) displayGroup.push(repair('d-touch', 'Dead zones or ghost touch', 'phone-ghost-touch', BUYER, 0.25, 'display'));
    // one display replacement fixes every display problem, so only the dearest one is charged in full
    if (displayGroup.length > 1) {
      displayGroup.sort(function (a, b) { return b.amount - a.amount; });
      displayGroup.slice(1).forEach(function (it) { it.amount = it.amount * 0.15; it.shared = true; });
    }
    // battery
    if (s.battery === 'good') cosmetic('battery', 'Battery a little worn', 0.03);
    else if (s.battery === 'worn') repair('battery', 'Worn battery (below 80%)', 'phone-battery-health', BUYER, 0.06);
    else if (s.battery === 'poor') repair('battery', 'Failing battery', 'phone-battery-health', 1.3, 0.1);
    else if (s.battery === 'swollen') {
      repair('battery', 'Swollen battery', 'phone-battery-swollen', 1.5, 0.15);
      safety.push({ level: 'stop', text: 'A swollen battery is a fire risk. Do not charge it, carry it loose, ship it or sell it as working. Have it replaced by a professional first, or take it to a collector that accepts damaged batteries.', caseId: 'phone-battery-swollen' });
    }
    // body
    if (s.body === 'scuffs') cosmetic('body', 'Light scuffs on the body', 0.03);
    else if (s.body === 'dents') cosmetic('body', 'Dents or chips', 0.08);
    else if (s.body === 'cracked') repair('body', 'Bent frame or cracked back', 'phone-body-damage', 1.0, 0.12);
    // functional faults (buttons and biometric are the same repair kind: only the dearer one counts in full)
    var seenCase = {};
    (s.faults || []).forEach(function (f) {
      var it = repair('f-' + f, FAULT_LABEL[f], FAULT_CASE[f], BUYER, 0.05);
      if (seenCase[FAULT_CASE[f]]) { it.amount = it.amount * 0.3; it.shared = true; }
      seenCase[FAULT_CASE[f]] = true;
    });

    var sum = items.reduce(function (a, it) { return a + it.amount; }, 0);
    // never deduct more than there is to lose
    var room = Math.max(0, base - salvage);
    if (sum > room && sum > 0) { var k = room / sum; items.forEach(function (it) { it.amount *= k; }); sum = room; }
    var value = base - sum;

    var mult = 1, notes = [];
    if (s.liquid === 'exposed') { mult *= 0.85; notes.push({ label: 'Has been wet (buyers worry about corrosion)', factor: 0.85 }); safety.push({ level: 'caution', text: 'A phone that has been wet can develop faults weeks later. Say so in any listing.', caseId: 'phone-liquid' }); }
    if (s.liquid === 'damaged') { mult *= 0.35; notes.push({ label: 'Water damaged', factor: 0.35 }); safety.push({ level: 'caution', text: 'Water-damaged phones are priced for parts. Keep it off chargers until a technician checks for corrosion.', caseId: 'phone-liquid' }); }
    if (s.lock === 'carrier') { mult *= 0.7; notes.push({ label: 'Locked to one carrier', factor: 0.7 }); }
    var extras = 0;
    if (s.box) extras += base * 0.025;
    if (s.warranty) extras += base * 0.04;

    var locked = s.lock === 'account';
    if (locked) {
      value = salvage;
      safety.push({ level: 'stop', text: 'A phone that is still linked to an account cannot be used by a new owner. Recover the account officially (with proof of purchase) before you sell. Selling it as working is unfair to the buyer and often against marketplace rules.', caseId: 'phone-locked' });
    } else {
      value = (value + extras) * mult;
      value = Math.max(salvage, Math.min(value, base * 1.0));
    }
    return { price: price, months: months, age: age, retained: retained, base: base, salvage: salvage, value: value, items: items, repairable: repairable, notes: notes, extras: extras, safety: safety, locked: locked, mult: mult, issueCount: items.length + notes.length + (locked ? 1 : 0) };
  }

  /* the state with one repairable item set right (used for "what if I fix just this") */
  function fixed(s, it) {
    var c = JSON.parse(JSON.stringify(s));
    var id = it.id;
    if (id === 'screen') c.screen = 'ok';
    else if (id === 'd-lines') c.display = c.display.filter(function (x) { return x !== 'lines'; });
    else if (id === 'd-burn') c.display = c.display.filter(function (x) { return x !== 'burnin'; });
    else if (id === 'd-touch') c.display = c.display.filter(function (x) { return x !== 'touch'; });
    else if (id === 'battery') c.battery = 'great';
    else if (id === 'body') c.body = 'scuffs';
    else if (id.indexOf('f-') === 0) c.faults = c.faults.filter(function (x) { return x !== id.slice(2); });
    // a new display fixes every display problem at once
    if (it.group === 'display') { c.screen = 'ok'; c.display = []; }
    return c;
  }

  function gradeFor(ratio, locked) {
    if (locked) return { letter: 'E', name: 'Parts only' };
    if (ratio >= 0.92) return { letter: 'A', name: 'Like new' };
    if (ratio >= 0.78) return { letter: 'B', name: 'Good' };
    if (ratio >= 0.55) return { letter: 'C', name: 'Fair' };
    if (ratio >= 0.3) return { letter: 'D', name: 'Poor' };
    return { letter: 'E', name: 'Parts or repair' };
  }

  /*  result = {
        ok, value, low, high, base, salvage, retained, grade, items[], notes[], extras, safety[],
        repairs[{ id, label, caseId, cost{lo,hi,mid}, gain, net, verdict, verdictText }],
        valueIfFixed, channels[{ id, name, low, high, note }], projection[{ m, now, perfect }], monthlyLoss }          */
  function evaluate(s) {
    var r = run(s);
    if (!(r.price > 0)) return { ok: false };
    var spread = clamp(0.12 + 0.025 * r.issueCount, 0.12, 0.4);
    var low = round50(r.value * (1 - spread)), high = round50(r.value * (1 + spread * 0.7)), likely = round50(r.value);
    if (r.locked) { low = round50(r.salvage * 0.6); high = round50(r.salvage * 1.4); }
    var grade = gradeFor(r.value / Math.max(1, r.base), r.locked);
    if (s.battery === 'swollen') grade = { letter: '!', name: 'Unsafe: replace the battery first' };

    // per-repair "fix first?" analysis, using the real model so shared fixes are not double counted
    var seen = {}, repairs = [];
    r.repairable.forEach(function (it) {
      if (it.shared) return;
      var after = run(fixed(s, it)).value, gain = after - r.value, cost = it.cost.mid;
      var net = gain - cost, verdict, text;
      if (it.id === 'battery' && s.battery === 'swollen') { verdict = 'must'; text = 'Replace it before any sale. This one is about safety, not profit.'; }
      else if (cost <= 0) { verdict = 'free'; text = 'Usually free to fix.'; }
      else if (net > cost * 0.15) { verdict = 'fix'; text = 'Worth fixing first: it adds more to the price than it costs.'; }
      else if (net > -cost * 0.15) { verdict = 'even'; text = 'About break-even. Fix it if you want to keep the phone; otherwise sell as-is and say so.'; }
      else { verdict = 'skip'; text = 'Not worth it for a sale. Sell as-is, or sell for parts.'; }
      repairs.push({ id: it.id, label: it.label, caseId: it.caseId, cost: it.cost, gain: gain, net: net, verdict: verdict, verdictText: text });
    });
    // fix everything repairable
    var all = JSON.parse(JSON.stringify(s));
    all.screen = (all.screen === 'scratches' ? 'scratches' : 'ok'); all.display = []; all.faults = [];
    if (all.battery === 'worn' || all.battery === 'poor' || all.battery === 'swollen') all.battery = 'great';
    if (all.body === 'cracked') all.body = 'scuffs';
    var vAll = run(all).value;
    var costAll = 0, groupCost = {};
    r.repairable.forEach(function (it) {
      if (it.group === 'display') { groupCost.display = Math.max(groupCost.display || 0, it.cost.mid); return; }
      var k = it.caseId; if (groupCost[k] !== undefined) return;   // buttons + biometric are one visit
      groupCost[k] = it.cost.mid;
    });
    Object.keys(groupCost).forEach(function (k) { costAll += groupCost[k]; });
    var fixAll = { value: round50(vAll), cost: round50(costAll), net: Math.round((vAll - r.value - costAll) / 50) * 50 };

    var channels = [
      { id: 'direct', name: 'Sell directly to a buyer', low: low, high: high, note: 'Highest price. Takes time, and you meet strangers: be careful and meet in a public place.' },
      { id: 'tradein', name: 'Trade-in or buyback shop', low: round50(low * 0.55), high: round50(high * 0.75), note: 'Fast and simple, but the shop needs a margin. Get two quotes.' },
      { id: 'parts', name: 'Sell for parts or recycle', low: round50(r.salvage * 0.6), high: round50(r.salvage * 1.4), note: 'For phones that are not worth repairing. Wipe them first.' }
    ];

    // value over time, same condition, from now to 24 months ahead
    var projection = [];
    for (var m = 0; m <= 24; m += 2) projection.push({ m: m, now: run(s, r.months + m).value, perfect: run(fixedAll(s), r.months + m).value });
    var monthlyLoss = (r.value - run(s, r.months + 6).value) / 6;

    return { ok: true, value: likely, low: low, high: high, base: round50(r.base), salvage: round50(r.salvage), retained: r.retained, age: r.age, grade: grade,
             items: r.items.filter(function (it) { return it.amount >= 1; }).sort(function (a, b) { return b.amount - a.amount; }), notes: r.notes, extras: r.extras, safety: r.safety, locked: r.locked,
             repairs: repairs, fixAll: fixAll, channels: channels, projection: projection, monthlyLoss: monthlyLoss };
  }
  function fixedAll(s) {
    var all = JSON.parse(JSON.stringify(s));
    all.screen = 'ok'; all.display = []; all.faults = []; all.battery = 'great'; all.body = 'ok'; all.liquid = 'none'; all.lock = 'none';
    return all;
  }

  global.EcoValue = { OPTIONS: OPTIONS, FAULT_LABEL: FAULT_LABEL, defaults: defaults, evaluate: evaluate, money: money, round50: round50 };
})(window);
