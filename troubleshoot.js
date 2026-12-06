/* EcoTekk troubleshooting knowledge base (phones).
   One guide per ISSUE, not per brand: a swollen battery, a cracked screen and a laggy phone need completely different
   advice, so the Device Explorer (planner.js) now looks the chosen topic up here first and only falls back to its
   generic brand steps when a topic has no guide.

   window.EcoTroubleshoot
     issues[caseId]          the guide (see "shape" below)
     brandNotes(brand, kinds) -> [{ kind, label, text }]   brand-specific menu paths / button combos / service channels
     repairRange(caseId, price) -> { lo, hi } | null       ballpark repair cost in PHP from the phone's original price
     simPreset(caseId)       -> { ...Value Lab inputs } | null  what to pre-select in simulator.html for this issue
     SEVERITY                label + tone for each severity

   Shape of an issue
     topic      (new topics only) the same fields as content.js; merged into window.EcoTekkContent on load
     severity   'stop' (safety first) | 'caution' | 'safe'
     banner     one line shown at the top, in the severity colour
     emergency  optional: what to do if it is already dangerous
     steps      ordered things to do. Each is a string, or { t: title, d: detail }
     kinds      which brand notes apply (see BRAND_KINDS)
     dont       things not to do
     verify     how to tell it is really fixed (feeds the "Did this fix it?" card)
     outcome    { fix, diy: 'yes'|'maybe'|'no', time, cost: { pct: [lo, hi], min } }   cost is a share of the original price
     sim        Value Lab preset (see simulator.js)
     related    other topic ids worth opening next

   Everything here is general first-aid guidance written for a prototype. Menu names move between software versions, so
   brand notes are phrased as "on many models" and always say to check the model's own support page. */
(function (global) {
  'use strict';

  var SEVERITY = {
    stop: { label: 'Stop and read this first', tone: 'stop' },
    caution: { label: 'Handle with care', tone: 'caution' },
    safe: { label: 'Safe to try yourself', tone: 'safe' }
  };

  /* ------------------------------- brand toolbox ------------------------------- */
  var BRAND_KINDS = {
    diag: 'Built-in diagnostics',
    battery: 'Battery health',
    safe: 'Safe mode',
    restart: 'Force restart',
    backup: 'Back up first',
    wipe: 'Sign out and erase',
    liquid: 'Liquid exposure',
    service: 'Where to get it checked'
  };
  var BRAND = {
    _: {
      diag: 'Look for a built-in hardware test (often Settings → Support, Device care or Phone diagnostics). If your model has none, note exactly when the fault shows up and test it in Safe mode.',
      battery: 'Settings → Battery shows what is using power. Not every phone shows battery health, so a service center may need to measure real capacity.',
      safe: 'Hold Power, then touch and hold “Power off” and tap OK to restart in Safe mode (steps vary by brand). Restart normally to leave it.',
      restart: 'Hold Power for 10–15 seconds (some phones use Power + Volume Down) until it restarts.',
      backup: 'Back up photos and files with Google backup, the brand’s cloud, or by copying them to a computer.',
      wipe: 'Remove your Google and brand accounts first, turn off Find My Device, then use Settings → System → Reset options → Erase all data.',
      liquid: 'Power off, do not charge, and have it checked the same day: corrosion starts within hours.',
      service: 'The brand’s authorized service center. Ask for a written quote before any work begins.'
    },
    Samsung: {
      diag: 'Open Samsung Members → Support → Phone diagnostics and run the test for this problem. On many Galaxy phones, dialing *#0*# in the Phone app also opens a hardware test screen.',
      battery: 'Look under Settings → Battery and device care → Diagnostics (names vary by One UI version) or Samsung Members → Phone diagnostics → Battery status.',
      safe: 'Hold the Side button, touch and hold “Power off”, then tap the green check to start Safe mode. Restart normally to leave it.',
      restart: 'Hold Side + Volume Down for about 10 seconds until the phone restarts.',
      backup: 'Back up with Smart Switch (to a PC or another phone), Samsung Cloud or Google backup.',
      wipe: 'Sign out of your Samsung and Google accounts (Settings → Accounts), then Settings → General management → Reset → Factory data reset.',
      liquid: 'Many Galaxy phones are water-resistant, but the seals age and do not survive repairs. Do not charge until the port is completely dry; the phone may show a moisture warning.',
      service: 'A Samsung Service Center (the Samsung Philippines support page lists them).'
    },
    Apple: {
      diag: 'iPhone has no hardware test menu you can open yourself. Use Settings → Battery for battery status and ask an Apple Authorized Service Provider to run diagnostics for anything else.',
      battery: 'Settings → Battery → Battery Health & Charging shows Maximum Capacity on iPhone 8 and later. Around 80% or below, or a “Service” message, means a replacement is worth considering.',
      safe: 'iPhone has no Safe mode. To test whether an app is the cause, update or delete recently installed apps, then restart.',
      restart: 'Press and release Volume Up, then Volume Down, then hold the Side button until the Apple logo appears (iPhone 8 and later).',
      backup: 'Back up with iCloud (Settings → your name → iCloud → iCloud Backup) or to a Mac or PC.',
      wipe: 'Sign out first: Settings → your name → Sign Out (this turns off Find My). Then Settings → General → Transfer or Reset iPhone → Erase All Content and Settings.',
      liquid: 'A liquid contact indicator sits inside the SIM tray slot; red means liquid got in. Do not charge until completely dry, and skip rice, hair dryers and cotton swabs.',
      service: 'An Apple Authorized Service Provider or Apple Support for your region.'
    },
    Xiaomi: {
      diag: 'On many Xiaomi, Redmi and POCO phones, dialing *#*#6484#*#* in the Phone app opens a hardware test menu. If nothing opens, your software version has it switched off.',
      battery: 'Xiaomi phones do not always show battery health. Settings → Battery shows usage, and a service center can measure real capacity.',
      safe: 'Long-press “Power off” in the power menu and choose the Safe mode option if it is offered; otherwise hold Volume Down while the logo appears at startup.',
      restart: 'Hold Power for about 10–15 seconds until the phone restarts.',
      backup: 'Back up with Xiaomi Cloud or Google backup, or copy files to a computer.',
      wipe: 'Sign out of your Xiaomi Account and Google account (Settings → Accounts), turn off Find device, then Settings → About phone → Factory reset.',
      liquid: 'Many Xiaomi phones are not rated for water. Power off, do not charge, and take it to a service center the same day.',
      service: 'A Xiaomi authorized service center.'
    },
    Google: {
      diag: 'Many recent Pixel phones include built-in diagnostics (Settings → About phone, or the Pixel Support/Care app). Check which tests your model offers.',
      battery: 'On Pixel models that support it, Settings → Battery → Battery health shows the state of the battery. Otherwise a service provider can test capacity.',
      safe: 'Hold Power, touch and hold “Power off”, then tap OK to reboot into Safe mode.',
      restart: 'Hold Power for about 30 seconds (some models need up to 60) until it restarts.',
      backup: 'Back up with Google One (Settings → System → Backup).',
      wipe: 'Remove your Google account (Settings → Passwords & accounts), then Settings → System → Reset options → Erase all data.',
      liquid: 'Pixels have an IP rating, but liquid damage is not covered by warranty. Do not charge a wet port.',
      service: 'One of Google’s authorized repair partners.'
    },
    OPPO: {
      diag: 'On many OPPO phones, dialing *#899# opens an engineering test menu. If your model does not support it, use Settings → Phone Manager or Phone check.',
      battery: 'Settings → Battery shows usage and, on some models, battery health. A service center can measure real capacity.',
      safe: 'Hold Power, touch and hold “Power off”, then tap OK to reboot into Safe mode.',
      restart: 'Hold Power + Volume Up (or Volume Down on some models) for about 10 seconds.',
      backup: 'Back up with the brand cloud or Google backup, or copy files to a computer.',
      wipe: 'Sign out of your brand account and Google account, turn off Find My Phone, then Settings → Additional settings → Back up and reset → Erase all data (the path varies by version).',
      liquid: 'Power off, do not charge, and have it checked the same day.',
      service: 'An OPPO authorized service center.'
    },
    vivo: {
      diag: 'Look for i Manager or Settings → System management → phone diagnosis on your model, and run the test for this problem.',
      battery: 'Settings → Battery shows usage and, on some models, battery health. A service center can measure real capacity.',
      safe: 'Hold Power, touch and hold “Power off”, then tap OK to reboot into Safe mode.',
      restart: 'Hold Power + Volume Up (or Volume Down) for about 10 seconds.',
      backup: 'Back up with the brand cloud or Google backup, or copy files to a computer.',
      wipe: 'Sign out of your vivo and Google accounts, turn off Find phone, then Settings → System management → Back up and reset → Erase all data (the path varies by version).',
      liquid: 'Power off, do not charge, and have it checked the same day.',
      service: 'A vivo authorized service center.'
    },
    realme: {
      diag: 'On many realme phones, dialing *#899# opens an engineering test menu. If your model does not support it, use Settings → Phone Manager.',
      battery: 'Settings → Battery shows usage and, on some models, battery health. A service center can measure real capacity.',
      safe: 'Hold Power, touch and hold “Power off”, then tap OK to reboot into Safe mode.',
      restart: 'Hold Power + Volume Up (or Volume Down) for about 10 seconds.',
      backup: 'Back up with the brand cloud or Google backup, or copy files to a computer.',
      wipe: 'Sign out of your realme and Google accounts, turn off Find My Phone, then Settings → Additional settings → Back up and reset → Erase all data.',
      liquid: 'Power off, do not charge, and have it checked the same day.',
      service: 'A realme authorized service center.'
    },
    Motorola: {
      diag: 'Motorola phones usually include a Moto or Device help app with a built-in hardware check. Open it and run the test for this problem.',
      battery: 'Settings → Battery shows usage. A Motorola service center can measure real battery capacity.',
      restart: 'Hold Power for about 10–15 seconds until the phone restarts.',
      backup: 'Back up with Google backup, or use Motorola’s Rescue and Smart Assistant on a computer.',
      service: 'A Motorola authorized service center.'
    },
    Huawei: {
      diag: 'Open the HiCare app (if installed) and run the checks under Service, or use Settings → Battery for the battery view.',
      battery: 'Settings → Battery shows usage. A Huawei service center can test real capacity.',
      safe: 'Power off, then hold Power; when the logo appears, release it and hold Volume Down until the phone starts. “Safe mode” shows at the bottom of the screen.',
      restart: 'Hold Power for about 10–16 seconds until the phone restarts.',
      backup: 'Back up with HUAWEI Cloud or Phone Clone, or copy files to a computer.',
      wipe: 'Sign out of your HUAWEI ID (this turns off Find Device), then Settings → System & updates → Reset → Reset phone.',
      service: 'A HUAWEI Service Center.'
    },
    ASUS: {
      diag: 'Open the MyASUS app and run the diagnostics available for your model.',
      service: 'An ASUS service center.'
    },
    Sony: {
      diag: 'On many Xperia phones, dialing *#*#7378423#*#* opens a service menu with hardware tests. Use it only to run tests.',
      restart: 'Hold Power + Volume Up for about 10 seconds until the phone vibrates.',
      service: 'A Sony service center.'
    }
  };
  function brandNotes(brand, kinds) {
    var b = BRAND[brand] || null, out = [];
    (kinds || []).forEach(function (k) {
      var text = (b && b[k]) || BRAND._[k];
      if (text) out.push({ kind: k, label: BRAND_KINDS[k] || k, text: text, specific: !!(b && b[k]) });
    });
    return out;
  }

  /* ------------------------------- the guides ------------------------------- */
  var I = {};

  /* ===== physical and liquid damage ===== */
  I['phone-battery-swollen'] = {
    topic: {
      category: 'damage', device: 'Phone', problem: 'The battery is swollen or the back is bulging',
      headline: 'Treat a swollen battery as a safety problem first and a repair second.',
      summary: 'A swollen lithium battery can leak, vent smoke or catch fire. It is not worth saving, and it must be replaced by a professional.',
      checks: ['Stop charging and using the phone. If it is on and not hot, power it off.', 'Look for a back panel that has lifted, a screen pushing up at the edges, or a phone that rocks on a flat table.', 'Do not press, bend, puncture or try to open it. Keep it on a hard, non-flammable surface away from anything that burns.'],
      who: 'Manufacturer-authorized service center or a qualified technician. This is not a DIY repair.', query: 'authorized phone battery replacement',
      reuse: 'After a professional battery replacement the phone can be used or sold. It must never be sold, gifted or shipped with the swollen battery.',
      recover: 'A swollen battery is hazardous waste. Take it only to a collector that confirms it accepts damaged lithium batteries.',
      when: 'Right away. A swollen battery does not get better and can fail suddenly.',
      ask: ['Do you replace swollen batteries, and with which part?', 'How should I carry the phone to you safely?', 'Will you dispose of the old battery properly?']
    },
    severity: 'stop',
    banner: 'Stop using and charging this phone. A swollen battery can vent smoke or catch fire without warning.',
    emergency: 'If it is hot to the touch, smoking, hissing, leaking or smells sweet or chemical: move away, do not touch it with bare hands, and call emergency services (911 in the Philippines). If you can do it without touching the phone, get people and pets out of the room.',
    steps: [
      { t: 'Unplug it and stop charging', d: 'No fast chargers, no power banks, no “one last charge”. Charging is what usually pushes a swollen battery over the edge.' },
      { t: 'Save only what you can save quickly', d: 'If the phone is on and not warm, let it finish a cloud sync or copy your most important files, then power it off. If it is hot, skip this and power it off or leave it alone.' },
      { t: 'Do not press, flatten, bend or open it', d: 'Even if the screen has lifted, do not push it back down. Puncturing or squeezing a swollen cell is how fires start.' },
      { t: 'Put it on a hard, non-flammable surface', d: 'A tile floor, concrete step or metal tray, away from curtains, beds, paper and other chargers. Never leave it in a bag, pocket, car or under a pillow.' },
      { t: 'Call ahead before you travel', d: 'Tell the service center the battery is swollen and ask how they want it brought in. Carry it in a rigid box with padding, not loose in a pocket.' },
      { t: 'Ask for the old battery to be recycled properly', d: 'Ask the technician to hand the battery to a lithium battery recycler, or take it to a collector that accepts damaged batteries (call first).' }
    ],
    kinds: ['battery', 'service', 'backup'],
    dont: ['Do not charge it “one last time”.', 'Do not squeeze, pierce or try to “release the pressure”.', 'Do not throw it in household trash, water or fire.', 'Do not mail or courier it. Carriers refuse damaged lithium batteries.', 'Do not sell or give it away before the battery is replaced.'],
    verify: ['After a professional replacement the back sits flat, the screen is not lifting at the edges, and the phone no longer rocks on a table.'],
    outcome: { fix: 'Battery replacement by a technician', diy: 'no', time: '1–3 days', cost: { pct: [0.08, 0.18], min: 800 } },
    sim: { battery: 'swollen' },
    related: ['phone-battery-health', 'battery', 'phone-sell']
  };

  I['phone-screen-cracked'] = {
    topic: {
      category: 'damage', device: 'Phone', problem: 'The screen glass is cracked or shattered',
      headline: 'Protect the screen and save your data before the crack spreads.',
      summary: 'A cracked screen can cut you, lets dust and moisture in, and can stop responding to touch without warning.',
      checks: ['Cover the crack with clear packing tape or a screen protector so shards stay put.', 'Back up your phone now. Touch can fail as a crack spreads.', 'Check whether display and touch still work. Lines, black patches or dead zones mean the panel is damaged, not just the glass.'],
      who: 'Manufacturer-authorized service center or a qualified mobile-device technician', query: 'phone screen replacement',
      reuse: 'A repaired phone can be used, passed on or sold at a much better price than a cracked one.',
      recover: 'If repair costs more than the phone is worth, a collector that accepts phones can take it. Wipe it first.',
      when: 'Soon. Cracks spread, and moisture getting in can damage the phone beyond the screen.',
      ask: ['Is it a glass-only or a full display replacement?', 'Is the part genuine or compatible, and what features might change?', 'What warranty covers the repair?']
    },
    severity: 'caution',
    banner: 'Cracked glass can cut you and lets dust and moisture in. Protect it and back up now.',
    emergency: 'If the screen is bulging, the glass is lifting at the edges or the phone is warm while idle, the battery may be swollen. Stop using it and open the swollen battery guide.',
    steps: [
      { t: 'Hold the glass together', d: 'Cover the cracked area with clear packing tape or a screen protector. This keeps shards from cutting fingers and slows dust getting in.' },
      { t: 'Back up now', d: 'Touch can fail without warning as a crack spreads. Sync to the cloud or copy your photos and files to a computer.' },
      { t: 'Test what still works', d: 'Tap each corner, swipe, rotate the screen and change brightness. Note any colored lines, black patches or dead zones. Those mean the display panel is damaged too, which makes the repair cost more.' },
      { t: 'Stop pressure, water and heat', d: 'Do not press on the crack, use it in the rain, or warm it with a hair dryer. Moisture through a crack can reach the board.' },
      { t: 'Get quotes the right way', d: 'Ask for a glass-only price and a full display replacement price, whether the part is genuine or compatible, which features might change, and the warranty.' },
      { t: 'Compare with selling it as it is', d: 'If the quote is more than about half of what the phone is worth, selling or trading it in as-is may be smarter. The Value Lab shows both.' }
    ],
    kinds: ['backup', 'service', 'diag'],
    dont: ['Do not keep using a shattered screen with wet hands.', 'Do not use a heat gun or DIY adhesive kits unless trained: heat damages the display and battery.', 'Do not peel back lifted glass.'],
    verify: ['After repair, test touch in every corner, brightness, the camera, and fingerprint or face unlock.'],
    outcome: { fix: 'Screen or display replacement', diy: 'maybe', time: 'Same day to 3 days', cost: { pct: [0.15, 0.35], min: 1500 } },
    sim: { screen: 'shattered' },
    related: ['phone-display-lines', 'phone-ghost-touch', 'phone-sell']
  };

  I['phone-body-damage'] = {
    topic: {
      category: 'damage', device: 'Phone', problem: 'The frame is dented or bent, or the back glass is cracked',
      headline: 'A damaged body is often cosmetic, until it starts pressing on the battery or screen.',
      summary: 'Dents and scuffs mostly affect looks and resale value. A bent frame or a cracked back can break water resistance and stress the screen and battery.',
      checks: ['Press the phone gently on a flat table. If it rocks or flexes, stop using it.', 'Check the screen edges and the back for lifting or gaps.', 'Check that the buttons, SIM tray and camera lens glass are intact.'],
      who: 'Manufacturer-authorized service center or a qualified technician', query: 'phone back glass frame repair',
      reuse: 'Light damage is fine to keep using with a case. Clean, honest listings still sell phones with cosmetic wear.',
      recover: 'If the phone no longer works, ask a collector that accepts phones. Wipe it first.',
      when: 'Soon if the frame is bent or the back is lifting. Cosmetic dents can wait.',
      ask: ['Is it the back glass only, or the whole housing?', 'Will the phone still be water resistant afterwards?', 'What warranty covers the repair?']
    },
    severity: 'caution',
    banner: 'A bent frame or a lifting back can press on the battery and screen. Check it before you keep carrying it.',
    emergency: 'If the phone is flexing, the back or screen is lifting, or it feels warm while idle, stop using it and open the swollen battery guide.',
    steps: [
      { t: 'Do the table test', d: 'Lay the phone face-up on a flat table and press one corner. If it rocks, flexes or clicks, the frame is bent. Stop carrying it in a back pocket.' },
      { t: 'Look at the gaps', d: 'Check the seam between the screen and the frame, and the edges of the back. A growing gap points to pressure from inside, which can be the battery.' },
      { t: 'Cover a cracked back', d: 'Put clear tape or a case over the crack so shards do not cut or snag. A cracked back no longer keeps water out.' },
      { t: 'Check the small parts', d: 'Test the volume and power buttons, the SIM tray, the camera lens glass and the charging port. Bent frames often jam these.' },
      { t: 'Ask about the right repair', d: 'Back-glass replacement is cheaper than a new housing. Ask which one your phone needs, whether the part is genuine, and whether water resistance will be restored.' }
    ],
    kinds: ['service', 'liquid'],
    dont: ['Do not try to bend a frame back by hand.', 'Do not use a cracked, water-resistant phone near water.', 'Do not remove glued panels with heat unless trained.'],
    verify: ['The phone lies flat, the seams are even, and every button and port works.'],
    outcome: { fix: 'Back glass or housing replacement', diy: 'maybe', time: '1–3 days', cost: { pct: [0.08, 0.22], min: 1200 } },
    sim: { body: 'cracked' },
    related: ['phone-liquid', 'phone-battery-swollen', 'phone-sell']
  };

  I['phone-liquid'] = {
    topic: {
      category: 'damage', device: 'Phone', problem: 'It got wet or was exposed to liquid',
      headline: 'The first hour decides how much of the phone you can save.',
      summary: 'Water, drinks and sweat start corroding the board within hours. Power it off, keep it uncharged and get it checked quickly.',
      checks: ['Power it off now and unplug anything connected to it.', 'Take off the case and remove the SIM tray. Wipe the outside with a soft cloth.', 'Let it dry in open air for at least a day. Do not charge it until it is completely dry.'],
      who: 'Manufacturer-authorized service center or a qualified technician with ultrasonic cleaning', query: 'phone water damage repair',
      reuse: 'A phone that dries out and works can be used again, but corrosion can cause faults weeks later.',
      recover: 'If it cannot be repaired, a collector that accepts phones can take it. Wipe it first if it still starts.',
      when: 'The same day, especially after salt water, sweet drinks or anything dirty.',
      ask: ['Do you clean and test boards for corrosion?', 'What do you charge if the phone cannot be saved?', 'Can you recover my data first?']
    },
    severity: 'stop',
    banner: 'Power it off and do not charge it. Charging a wet phone is what turns a recoverable phone into a dead one.',
    emergency: 'If the phone is hot, smoking or the battery is bulging after contact with liquid, stay away from it and call emergency services (911 in the Philippines).',
    steps: [
      { t: 'Power off immediately', d: 'Do not test it “just to see”. Unplug cables and accessories. Do not press buttons repeatedly.' },
      { t: 'Remove the case, SIM tray and any card', d: 'Wipe the outside with a soft, dry cloth. Do not push anything into the openings.' },
      { t: 'Let it drain, not shake', d: 'Hold it with the port facing down and let liquid run out. Do not shake it hard, blow into it or use compressed air.' },
      { t: 'Dry it in open air', d: 'Leave it upright in a dry, airy place for at least 24 hours. Skip rice, hair dryers, ovens and heaters: heat damages the battery and rice dust gets in the ports.' },
      { t: 'If it was salt water, a sweet drink or dirty water', d: 'Do not wait. Take it to a technician the same day. Salt and sugar corrode much faster.' },
      { t: 'Power on only when fully dry', d: 'If it starts, back up immediately, then test the screen, speakers, microphone, camera and charging before you trust it.' },
      { t: 'Watch it for the next few weeks', d: 'Corrosion can cause battery drain, ghost touches, crackly audio or charging faults later. Keep your backup current.' }
    ],
    kinds: ['liquid', 'service', 'backup'],
    dont: ['Do not charge it, even if it looks dry.', 'Do not use rice, a hair dryer, an oven or a freezer.', 'Do not use cotton swabs or paper towels inside the ports.', 'Do not keep pressing the power button.'],
    verify: ['It stays on, charges normally, and the speaker, microphone, camera and touch all work for several weeks.'],
    outcome: { fix: 'Cleaning and testing, sometimes board repair', diy: 'no', time: '1–5 days', cost: { pct: [0.05, 0.3], min: 800 } },
    sim: { liquid: 'exposed' },
    related: ['phone-dead', 'phone-port-loose', 'phone-sell']
  };

  /* ===== battery and charging ===== */
  I['phone-battery-health'] = {
    topic: {
      category: 'charging', device: 'Phone', problem: 'The battery drains fast or shuts off at a charge level',
      headline: 'Find out whether it is the battery or something using the battery.',
      summary: 'Fast drain can be an app, a setting or an old battery. Check the cheap causes first, then decide whether a replacement is worth it.',
      checks: ['Open the battery usage screen and see what is using the most power.', 'Check the battery health reading if your phone shows one.', 'If the phone shuts off at 20–40% or is warm while idle, get the battery checked.'],
      who: 'Manufacturer-authorized service center or a qualified mobile-device technician', query: 'phone battery replacement',
      reuse: 'A phone with a new battery can easily last several more years.',
      recover: 'The old battery must go to a lithium battery collector. Never in household trash.',
      when: 'When health is low, the phone shuts off unexpectedly, or the battery looks swollen (then stop and see the swollen battery guide).',
      ask: ['Do you use a genuine or compatible battery?', 'What does the battery warranty cover?', 'How long will the replacement take?']
    },
    severity: 'safe',
    banner: 'Most fast-drain problems are an app or a setting. Rule those out before paying for a battery.',
    emergency: 'If the back is lifting, the screen is pushing up, or the phone is hot while idle, stop and open the swollen battery guide.',
    steps: [
      { t: 'See who is eating the battery', d: 'Open Settings → Battery and look at usage by app. One app using far more than the rest is the likely culprit. Update it, restrict its background use, or remove it.' },
      { t: 'Restart and update', d: 'Restart the phone and install the pending system and app updates. Many drain problems come from one stuck app or a bad update.' },
      { t: 'Turn down the big drains', d: 'Lower brightness, turn off always-on display, use adaptive refresh rate, and switch off location for apps that do not need it.' },
      { t: 'Check in Safe mode', d: 'If the drain disappears in Safe mode, an app you installed is responsible. Remove recent apps one by one.' },
      { t: 'Read the battery health', d: 'Use your phone’s battery health or diagnostics screen. A reading around 80% or lower, or sudden shut-offs at a charge level, point to a worn battery.' },
      { t: 'Get a replacement quote', d: 'If the battery is worn, ask for a genuine battery, the price, the warranty and how long it takes. A replacement often costs far less than a new phone.' }
    ],
    kinds: ['battery', 'safe', 'diag', 'service'],
    dont: ['Do not “calibrate” by draining to zero. Modern phones do not need it.', 'Do not use a battery-boosting app.', 'Do not buy a cheap battery from an unknown seller.'],
    verify: ['A full day of normal use ends with charge left, and the phone no longer shuts off at a set percentage.'],
    outcome: { fix: 'Battery replacement', diy: 'no', time: 'Same day to 2 days', cost: { pct: [0.08, 0.16], min: 700 } },
    sim: { battery: 'worn' },
    related: ['phone-battery-swollen', 'phone-overheat', 'phone-sell']
  };

  I['phone-port-loose'] = {
    topic: {
      category: 'charging', device: 'Phone', problem: 'The charging port is loose, dirty or only works at an angle',
      headline: 'Most “broken ports” are lint. Clean it carefully before you replace anything.',
      summary: 'Pocket lint packs into the port and stops the plug from seating. A worn or corroded port is the other common cause.',
      checks: ['Power off and look into the port with a flashlight.', 'Try two different cables and a different adapter.', 'Check for green or white residue, which means corrosion.'],
      who: 'Manufacturer-authorized service center or a qualified technician', query: 'phone charging port repair',
      reuse: 'A cleaned or repaired port makes the phone fully usable again.',
      recover: 'If the phone cannot be repaired, a collector that accepts phones can take it. Wipe it first.',
      when: 'After cleaning, if charging is still unreliable or the port wiggles.',
      ask: ['Is it the port or the board?', 'Do you clean ports first?', 'What does the repair warranty cover?']
    },
    severity: 'safe',
    banner: 'Power it off before you clean the port, and never use metal tools.',
    emergency: 'If the port is hot, discolored, or the phone shows a liquid warning, stop charging and see the liquid exposure guide.',
    steps: [
      { t: 'Power off and look inside', d: 'Shine a flashlight into the port. A packed gray plug of lint is common and easy to remove.' },
      { t: 'Remove lint gently', d: 'Use a wooden or plastic toothpick, or a soft dry brush, and lift lint out with light strokes. Never use a pin, needle or metal tool: it can short the pins.' },
      { t: 'Swap the cable and adapter', d: 'Try two different cables and a different adapter. Cables wear out far more often than ports.' },
      { t: 'Test wireless charging', d: 'If your phone supports it and wireless works while wired does not, the port is the problem.' },
      { t: 'Check for corrosion', d: 'Green, white or black residue means liquid has been in there. Stop charging and see the liquid exposure guide.' },
      { t: 'Test in Safe mode', d: 'If charging works in Safe mode, an app is interfering. If not, the hardware is the problem.' },
      { t: 'Ask for a port replacement quote', d: 'If the port still wiggles or charges only at an angle, it is worn. Ask whether the port is a separate part on your phone, the price and the warranty.' }
    ],
    kinds: ['safe', 'diag', 'service'],
    dont: ['Do not use pins, needles or metal tools in the port.', 'Do not use compressed air hard enough to push lint deeper.', 'Do not keep wiggling the cable to make it charge.'],
    verify: ['A cable seats firmly, charges at the normal speed from any angle, and the phone does not show a moisture warning.'],
    outcome: { fix: 'Port cleaning, or port replacement', diy: 'yes', time: 'Same day', cost: { pct: [0.06, 0.15], min: 700 } },
    sim: { faults: ['port'] },
    related: ['phone-charge', 'phone-liquid', 'phone-battery-health']
  };

  /* ===== display and touch ===== */
  I['phone-display-lines'] = {
    topic: {
      category: 'screen', device: 'Phone', problem: 'The display has lines, dead pixels, burn-in or odd colors',
      headline: 'Tell a software glitch from a failing panel with a screenshot.',
      summary: 'Lines and color patches can come from software, but most are a damaged display panel. A quick screenshot test tells them apart.',
      checks: ['Take a screenshot. If the lines are not in the screenshot, the panel is at fault.', 'Open full-screen white, black, red, green and blue images to find dead pixels or burn-in.', 'Restart the phone and check whether the problem changes.'],
      who: 'Manufacturer-authorized service center or a qualified mobile-device technician', query: 'phone display replacement',
      reuse: 'After a display replacement the phone is fully usable and much easier to sell.',
      recover: 'If the repair costs more than the phone is worth, a collector that accepts phones can take it. Wipe it first.',
      when: 'Soon if the lines are spreading, otherwise when it affects your use.',
      ask: ['Is the part genuine or compatible?', 'Is this the display or the board?', 'What warranty do I get?']
    },
    severity: 'safe',
    banner: 'A quick screenshot test tells you whether it is software or the panel.',
    emergency: 'If the screen is hot, bulging or smells burnt, power it off and see the swollen battery guide.',
    steps: [
      { t: 'Take a screenshot', d: 'Open the screen that shows the lines and take a screenshot, then open it. If the lines are not in the picture, they are a hardware fault in the panel. If they are, a software or app problem is likely.' },
      { t: 'Restart and update', d: 'Restart the phone, then install pending system updates. Display bugs are fixed in updates fairly often.' },
      { t: 'Reset display settings', d: 'Switch back to the default color mode and refresh rate, and turn off any display tweaks or third-party themes.' },
      { t: 'Test in Safe mode', d: 'If the lines are gone in Safe mode, an app is drawing over the screen. Remove recent apps one by one.' },
      { t: 'Run solid-color tests', d: 'Open full-screen white, black, red, green and blue images and look for dead pixels, dark patches or ghost images that never go away (burn-in).' },
      { t: 'Think about what happened', d: 'A drop, pressure on the screen or heat usually starts display panel faults. Burn-in builds up over time on OLED screens and cannot be fixed with software.' },
      { t: 'Get a display replacement quote', d: 'Ask for the price of a genuine and a compatible display, and the warranty. If the quote is more than about half of what the phone is worth, compare it with selling as-is.' }
    ],
    kinds: ['diag', 'safe', 'service'],
    dont: ['Do not press on the screen to “fix” the lines.', 'Do not keep using a screen that is getting worse.', 'Do not use a heat gun on the panel.'],
    verify: ['The solid-color tests are clean and no lines or patches return after a restart.'],
    outcome: { fix: 'Display replacement', diy: 'no', time: 'Same day to 3 days', cost: { pct: [0.2, 0.4], min: 1800 } },
    sim: { display: ['lines'] },
    related: ['phone-screen-cracked', 'phone-ghost-touch', 'phone-sell']
  };

  I['phone-ghost-touch'] = {
    topic: {
      category: 'screen', device: 'Phone', problem: 'Touch is jumpy, has dead zones or taps by itself',
      headline: 'Start with the screen protector and the charger, which cause most ghost touches.',
      summary: 'Ghost touches and dead zones come from dirt, a bad protector or charger, software or a failing touch layer.',
      checks: ['Remove the case and screen protector, then clean the screen and your hands.', 'Unplug the charger and test again. Cheap chargers cause ghost touches.', 'Restart and test again in Safe mode.'],
      who: 'Manufacturer-authorized service center or a qualified mobile-device technician', query: 'phone touch screen repair',
      reuse: 'Fixed touch makes the phone fully usable again.',
      recover: 'If it cannot be repaired, a collector that accepts phones can take it. Wipe it first.',
      when: 'After the checks, if touch is still unreliable.',
      ask: ['Is it the touch layer or the whole display?', 'Is the part genuine or compatible?', 'What does the warranty cover?']
    },
    severity: 'safe',
    banner: 'Remove the protector and unplug the charger first. They cause most ghost touches.',
    emergency: 'If the phone is hot, bulging or has been in liquid, see the matching guide before using the screen.',
    steps: [
      { t: 'Strip the phone', d: 'Take off the case and screen protector, and wipe the screen with a slightly damp, soft cloth. Dry your hands too.' },
      { t: 'Unplug the charger', d: 'Test touch while the phone is on battery. If the problem only happens while charging, the charger or cable is the cause.' },
      { t: 'Restart and update', d: 'Restart, then install pending system updates. Touch drivers are fixed in updates sometimes.' },
      { t: 'Test touch directly', d: 'Use the built-in touch or display test if there is one, or draw across the screen in a drawing app to find dead zones.' },
      { t: 'Test in Safe mode', d: 'If touch works in Safe mode, an app is interfering. Remove recent apps one by one.' },
      { t: 'Back up, then reset only if software is suspected', d: 'If Safe mode behaves the same, the cause is more likely hardware. Reset only after a full backup, and only if you suspect software.' },
      { t: 'Ask for a quote', d: 'A failing touch layer needs a display replacement. Ask for the price, the part type and the warranty.' }
    ],
    kinds: ['diag', 'safe', 'backup', 'service'],
    dont: ['Do not factory reset before you have backed up.', 'Do not leave a cracked screen protector on, it can cause ghost touches.', 'Do not use third-party “touch fixing” apps.'],
    verify: ['Touch is accurate across the whole screen, with and without the charger.'],
    outcome: { fix: 'Cleaning, a new protector or charger, or a display replacement', diy: 'yes', time: 'Minutes to 3 days', cost: { pct: [0.15, 0.35], min: 1500 } },
    sim: { display: ['touch'] },
    related: ['phone-display-lines', 'phone-screen-cracked', 'phone-software']
  };

  /* ===== performance ===== */
  I['phone-overheat'] = {
    topic: {
      category: 'performance', device: 'Phone', problem: 'It gets very hot or slows down when it warms up',
      headline: 'Work out whether the heat comes from use, charging or the battery.',
      summary: 'Games, charging and sunlight make phones warm. A phone that is hot while idle, or hot with a bulging back, needs help.',
      checks: ['Unplug the charger, remove the case and move to the shade.', 'See which apps are using the most power in the battery screen.', 'If it is hot while idle, or the back is lifting, stop using it.'],
      who: 'Manufacturer-authorized service center or a qualified mobile-device technician', query: 'phone overheating battery repair',
      reuse: 'A phone that stays cool after a fix can serve for years.',
      recover: 'If the battery is swollen or damaged, it must go to a lithium battery collector.',
      when: 'Right away if it is hot while idle, or if the body is bulging.',
      ask: ['Is it the battery, the charging circuit or software?', 'Do you test the charger too?', 'What warranty applies?']
    },
    severity: 'caution',
    banner: 'A warm phone while gaming or charging is normal. A phone that is hot while idle is not.',
    emergency: 'If it is too hot to hold, smoking, bulging or smells chemical, put it on a hard non-flammable surface without touching the battery side, leave the room and call emergency services (911 in the Philippines).',
    steps: [
      { t: 'Stop what is heating it', d: 'Unplug the charger, close games and video calls, remove the case and move to the shade. Do not use a fridge or freezer: sudden cold causes condensation inside.' },
      { t: 'Find the cause in the battery screen', d: 'Open battery usage. An app that is using power while you are not using it is the likely cause. Update, restrict or remove it.' },
      { t: 'Test with a different charger', d: 'If the heat only appears while charging, try a certified charger and cable. Poor chargers are a common cause.' },
      { t: 'Restart and update', d: 'Restart, then install pending system and app updates. Heat bugs are fixed in updates often.' },
      { t: 'Test in Safe mode', d: 'If it stays cool in Safe mode, an app you installed is the cause.' },
      { t: 'Check for a swollen battery', d: 'Look at the back and screen edges. If anything is lifting, stop using the phone and open the swollen battery guide.' }
    ],
    kinds: ['battery', 'safe', 'service'],
    dont: ['Do not put it in a fridge, freezer or in front of a fan on its port.', 'Do not keep charging a phone that is too hot to hold.', 'Do not charge under a pillow or on a bed.'],
    verify: ['It stays near room temperature while idle, and only gets warm under heavy use.'],
    outcome: { fix: 'Remove the culprit app or charger, or replace the battery', diy: 'yes', time: 'Minutes to 2 days', cost: { pct: [0.08, 0.16], min: 700 } },
    sim: { battery: 'worn' },
    related: ['phone-battery-swollen', 'phone-battery-health', 'phone-slow']
  };

  I['phone-slow'] = {
    topic: {
      category: 'performance', device: 'Phone', problem: 'The phone is slow, laggy or full',
      headline: 'Free space and one bad app fix more slow phones than any reset.',
      summary: 'Full storage, pending updates and one misbehaving app cause most slowdowns. A reset is the last step, not the first.',
      checks: ['Check how much storage is free. Aim for at least 10–15% free.', 'Restart and install pending system and app updates.', 'Open the battery screen and look for an app using far more than the rest.'],
      who: 'The manufacturer’s support or a qualified mobile-device technician', query: 'phone software support',
      reuse: 'A phone that runs well again can be kept, passed on or sold at a better price.',
      recover: 'If it is too old to use safely, a collector that accepts phones can take it. Wipe it first.',
      when: 'After the checks, if it is still slow, or if the phone is no longer getting security updates.',
      ask: ['Is this model still getting security updates?', 'Can you inspect it without wiping data?', 'Is a repair worth it for this model?']
    },
    severity: 'safe',
    banner: 'Free space and one bad app fix more slow phones than a factory reset.',
    steps: [
      { t: 'Check free storage', d: 'Open Settings → Storage. Aim for at least 10–15% free. Move photos and videos to the cloud or a computer, and remove apps you do not use.' },
      { t: 'Restart and update', d: 'Restart the phone and install pending system and app updates.' },
      { t: 'Find the heavy app', d: 'Open the battery or app usage screen and look for an app using far more than the rest. Update it, clear its cache, or remove it.' },
      { t: 'Test in Safe mode', d: 'If the phone is fast in Safe mode, a downloaded app is the cause.' },
      { t: 'Turn off what you do not need', d: 'Reduce animations, turn off live wallpapers and widgets that refresh constantly, and check that battery saver is not throttling the phone.' },
      { t: 'Back up, then reset as a last step', d: 'If nothing helps, back up fully and reset. This erases local data. Check whether the phone still receives security updates.' }
    ],
    kinds: ['safe', 'backup', 'wipe'],
    dont: ['Do not install “cleaner” or “booster” apps.', 'Do not factory reset before backing up.', 'Do not keep using a phone that no longer gets security updates for banking.'],
    verify: ['Apps open quickly, scrolling is smooth, and at least 10% of the storage is free.'],
    outcome: { fix: 'Free space, remove the heavy app, then reset', diy: 'yes', time: 'An hour', cost: { pct: [0, 0], min: 0 } },
    sim: null,
    related: ['phone-software', 'phone-battery-health', 'phone-sell']
  };

  /* ===== camera, sound, buttons, network ===== */
  I['phone-camera'] = {
    topic: {
      category: 'hardware', device: 'Phone', problem: 'The camera is blurry, black or will not open',
      headline: 'Clean the lens and rule out software before you blame the camera.',
      summary: 'A smudged lens, a case, magnets or a software glitch cause most camera problems. Hardware faults usually follow a drop or liquid.',
      checks: ['Wipe the lens with a soft cloth and remove any case or magnetic accessory.', 'Restart the phone and try another camera app.', 'Check for a cracked lens glass or a rattling sound.'],
      who: 'Manufacturer-authorized service center or a qualified mobile-device technician', query: 'phone camera repair',
      reuse: 'A fixed camera restores the main reason many people use their phone.',
      recover: 'If it cannot be repaired, a collector that accepts phones can take it. Wipe it first.',
      when: 'After the checks, if the camera is still black, blurry or shaky.',
      ask: ['Is it the lens glass or the camera module?', 'Is the part genuine?', 'What does the warranty cover?']
    },
    severity: 'safe',
    banner: 'Clean the lens and remove magnets first. Strong magnets can damage stabilised cameras.',
    steps: [
      { t: 'Clean and uncover the lens', d: 'Wipe each lens with a soft, dry microfiber cloth. Remove the case and any magnetic mount or ring.' },
      { t: 'Restart and update', d: 'Restart the phone. Install pending system and camera app updates.' },
      { t: 'Try another camera app', d: 'If a different app works, the stock camera app has a problem. Clear its cache or reset the app.' },
      { t: 'Check permissions and storage', d: 'Make sure the app has camera permission and that the phone has free storage.' },
      { t: 'Test in Safe mode', d: 'If the camera works in Safe mode, a downloaded app is blocking it.' },
      { t: 'Look and listen for hardware damage', d: 'A cracked lens glass, a rattle or buzzing when you open the camera, or a black image only on one camera, points to a damaged module.' },
      { t: 'Ask for a module quote', d: 'Ask whether the lens glass or the whole module needs replacing, the price, and the warranty.' }
    ],
    kinds: ['diag', 'safe', 'service'],
    dont: ['Do not put the phone on strong magnetic mounts if it has optical stabilization.', 'Do not clean the lens with rough cloth or tissue.', 'Do not open the phone to “re-seat” the camera.'],
    verify: ['Every camera opens, focuses, and takes sharp photos and video.'],
    outcome: { fix: 'Lens glass or camera module replacement', diy: 'no', time: '1–3 days', cost: { pct: [0.06, 0.2], min: 900 } },
    sim: { faults: ['camera'] },
    related: ['phone-body-damage', 'phone-software', 'phone-sell']
  };

  I['phone-audio'] = {
    topic: {
      category: 'hardware', device: 'Phone', problem: 'The speaker or microphone is quiet, crackly or silent',
      headline: 'Silent mode and clogged grilles are more common than broken speakers.',
      summary: 'Check volume, silent mode and Bluetooth first. Dust and moisture in the grille are next. Real hardware faults often follow a drop or liquid.',
      checks: ['Check volume, silent mode, do-not-disturb and whether it is connected to a Bluetooth device.', 'Record a voice memo and play it back to test the microphone and speaker.', 'Clean the speaker grille gently with a soft, dry brush.'],
      who: 'Manufacturer-authorized service center or a qualified mobile-device technician', query: 'phone speaker microphone repair',
      reuse: 'A fixed speaker or microphone makes the phone fully usable for calls again.',
      recover: 'If it cannot be repaired, a collector that accepts phones can take it. Wipe it first.',
      when: 'After the checks, if the sound is still quiet, crackly or silent.',
      ask: ['Is it the speaker, the microphone or the board?', 'Is there liquid damage?', 'What does the warranty cover?']
    },
    severity: 'safe',
    banner: 'Check silent mode and Bluetooth first. They fool a lot of people.',
    steps: [
      { t: 'Rule out settings', d: 'Check the volume sliders (media, ringtone, call), silent mode and do-not-disturb, and turn Bluetooth off in case the sound is going to a headset.' },
      { t: 'Test speaker and microphone separately', d: 'Record a voice memo and play it back. If you hear nothing, the speaker is the problem. If you hear your voice faintly or not at all, the microphone is the problem. Try speakerphone on a call.' },
      { t: 'Clean the grilles', d: 'Remove the case and brush the speaker and microphone openings gently with a soft, dry brush. Never push a pin or needle into them.' },
      { t: 'Restart and update', d: 'Restart the phone and install pending system updates.' },
      { t: 'Test in Safe mode', d: 'If sound works in Safe mode, a downloaded app is interfering.' },
      { t: 'Check for liquid or a drop', d: 'Crackly sound that appeared after water or a fall points to hardware damage. See the liquid exposure guide.' },
      { t: 'Ask for a quote', d: 'Speakers and microphones are usually inexpensive repairs. Ask for the price and the warranty.' }
    ],
    kinds: ['diag', 'safe', 'service'],
    dont: ['Do not push pins or needles into the speaker grille.', 'Do not blast compressed air into the openings.', 'Do not keep using a crackling speaker at full volume.'],
    verify: ['Calls are clear on handset and speakerphone, and voice memos play back with clean sound.'],
    outcome: { fix: 'Cleaning, or speaker or microphone replacement', diy: 'yes', time: 'Same day to 2 days', cost: { pct: [0.05, 0.12], min: 600 } },
    sim: { faults: ['audio'] },
    related: ['phone-liquid', 'phone-software', 'phone-sell']
  };

  I['phone-buttons-bio'] = {
    topic: {
      category: 'hardware', device: 'Phone', problem: 'A button is stuck, or fingerprint or face unlock stopped working',
      headline: 'Clean it, re-enroll it and remove the protector before you pay for a repair.',
      summary: 'Debris jams buttons, and a protector or smudge breaks fingerprint and face unlock. Re-enrolling fixes most of it.',
      checks: ['Remove the case and the screen protector.', 'Clean the sensor or camera area and your fingers.', 'Delete and re-enroll your fingerprint or face.'],
      who: 'Manufacturer-authorized service center or a qualified mobile-device technician', query: 'phone button fingerprint sensor repair',
      reuse: 'A phone with working buttons and unlock is easier to use and to sell.',
      recover: 'If it cannot be repaired, a collector that accepts phones can take it. Wipe it first.',
      when: 'After re-enrolling, if the problem remains. Do not wait if a button is physically stuck.',
      ask: ['Is the sensor tied to the display or the board?', 'Will biometric unlock still work after repair?', 'What does the warranty cover?']
    },
    severity: 'safe',
    banner: 'Re-enroll the fingerprint or face first. It is the fix more often than hardware.',
    steps: [
      { t: 'Strip and clean', d: 'Remove the case and screen protector. Clean the sensor or front camera and the buttons with a soft, dry cloth.' },
      { t: 'Test buttons', d: 'Press each button while you watch the screen or listen for a click. A mushy, sticky or silent press means debris or a worn part.' },
      { t: 'Re-enroll biometrics', d: 'Delete the saved fingerprint or face and add it again, with clean and dry fingers or a clear face. Add the same finger twice.' },
      { t: 'Check the settings', d: 'Make sure unlock is turned on and that nothing, like a screen protector not made for in-display sensors, is in the way.' },
      { t: 'Restart and update', d: 'Restart the phone and install pending system updates.' },
      { t: 'Use accessibility while you wait', d: 'Turn on on-screen navigation or assistive touch so a stuck button does not stop you using the phone.' },
      { t: 'Ask for a quote', d: 'Ask whether a sensor is part of the display, whether the part is genuine, and whether unlock will keep working afterwards.' }
    ],
    kinds: ['diag', 'safe', 'service'],
    dont: ['Do not spray cleaner into button gaps.', 'Do not use a screen protector that is not made for in-display fingerprint sensors.', 'Do not force a stuck button.'],
    verify: ['Every button clicks properly and unlock works reliably in daylight and indoors.'],
    outcome: { fix: 'Re-enrolling, cleaning, or a sensor or button repair', diy: 'yes', time: 'Minutes to 3 days', cost: { pct: [0.05, 0.2], min: 700 } },
    sim: { faults: ['buttons'] },
    related: ['phone-screen-cracked', 'phone-software', 'phone-sell']
  };

  I['phone-network'] = {
    topic: {
      category: 'connectivity', device: 'Phone', problem: 'No signal, SIM not detected or Wi-Fi keeps dropping',
      headline: 'Test the SIM and the network before blaming the phone.',
      summary: 'A dirty SIM, a carrier outage or a bad router cause most problems. A phone-side antenna fault usually follows a drop or liquid.',
      checks: ['Toggle airplane mode on and off, and restart the phone.', 'Try the SIM in another phone, or another SIM in this phone.', 'Check whether the problem happens on every Wi-Fi network or just one.'],
      who: 'Your network provider first, then a manufacturer-authorized service center', query: 'phone antenna sim repair',
      reuse: 'Fixed connectivity makes the phone a full phone again.',
      recover: 'If it cannot be repaired, a collector that accepts phones can take it. Wipe it first.',
      when: 'After the SIM and network tests, if the phone is the common factor.',
      ask: ['Is it the SIM reader, the antenna or the board?', 'Does the IMEI still show?', 'What does the warranty cover?']
    },
    severity: 'safe',
    banner: 'Swap the SIM into another phone first. It tells you whether the phone or the network is at fault.',
    steps: [
      { t: 'Reset the connection', d: 'Turn airplane mode on for 10 seconds and off again, then restart the phone.' },
      { t: 'Reseat the SIM', d: 'Power off, take out the SIM tray, wipe the SIM with a dry cloth and put it back firmly.' },
      { t: 'Swap to find the culprit', d: 'Put your SIM into another phone and another SIM into yours. If your SIM fails everywhere, call your provider. If other SIMs fail in your phone, the phone is at fault.' },
      { t: 'Check the provider', d: 'Ask your provider about outages in your area and whether your plan or SIM has a problem.' },
      { t: 'Isolate Wi-Fi', d: 'If only Wi-Fi drops, forget the network and re-add it, then restart the router. If other devices drop too, the router is the problem.' },
      { t: 'Reset network settings', d: 'Reset only network settings. This erases saved Wi-Fi passwords and Bluetooth pairings but not your files.' },
      { t: 'Check the IMEI', d: 'Dial *#06#. If no IMEI shows, or it does not match the box or the tray, the phone has a serious fault. Have it checked.' }
    ],
    kinds: ['diag', 'safe', 'service'],
    dont: ['Do not buy “network unlock” or IMEI repair services online.', 'Do not force the SIM tray.', 'Do not reset the whole phone before a network-only reset.'],
    verify: ['The phone keeps signal and Wi-Fi for a full day in places where other phones do.'],
    outcome: { fix: 'SIM reseat, network reset, or antenna or SIM-reader repair', diy: 'yes', time: 'Minutes to 3 days', cost: { pct: [0.05, 0.15], min: 700 } },
    sim: { faults: ['network'] },
    related: ['phone-software', 'phone-liquid', 'phone-sell']
  };

  I['phone-locked'] = {
    topic: {
      category: 'software', device: 'Phone', problem: 'It is locked to a previous account (Google, Apple) or a carrier',
      headline: 'An account-locked phone is nearly impossible to resell. Recover the account the official way.',
      summary: 'Phones tied to an old Google or Apple account, or to one carrier, cannot be used by a new owner. Official recovery with proof of purchase is the only safe fix.',
      checks: ['Find out which lock it is: an account (Google or Apple) or a carrier lock.', 'Gather the receipt, the box and the IMEI.', 'Use the official account recovery page or contact the brand’s support.'],
      who: 'The manufacturer’s support for account locks, your carrier for network locks', query: 'phone account unlock official support',
      reuse: 'Once the account is released, the phone is a normal phone again.',
      recover: 'If the lock cannot be removed, the phone is mostly worth its parts. A collector that accepts phones can take it.',
      when: 'Before you buy or sell it. Never buy a phone that still shows a previous owner’s account.',
      ask: ['What proof of purchase do you need?', 'Can the previous owner remove the account remotely?', 'Is the phone blacklisted?']
    },
    severity: 'caution',
    banner: 'Never buy or sell a phone that is still tied to someone’s account. It cannot be used.',
    steps: [
      { t: 'Identify the lock', d: 'A screen asking for a previous Google account or Apple ID after a reset is an account lock. A phone that refuses other carriers’ SIMs is a network lock.' },
      { t: 'If you bought it second-hand', d: 'Contact the seller, ask them to remove the device from their account (Find My, or Google account → Devices), and keep the chat as proof.' },
      { t: 'Use the official recovery', d: 'Use the brand’s official account recovery. Many ask for the receipt, the box and the IMEI as proof.' },
      { t: 'Contact the manufacturer', d: 'If you cannot recover the account, the brand’s support can tell you what proof they accept.' },
      { t: 'For a carrier lock', d: 'Ask the carrier about unlock eligibility. Many unlock after a plan is paid off.' },
      { t: 'Avoid “unlock” services', d: 'Online sellers who promise to remove locks for a fee are scams, or use stolen or bypassed accounts that can be switched back on.' },
      { t: 'If nothing works', d: 'Treat the phone as parts or recycle it responsibly. Do not sell it as a working phone.' }
    ],
    kinds: ['wipe', 'service'],
    dont: ['Do not pay anyone online to “bypass” the lock.', 'Do not sell it as working while it is still locked.', 'Do not buy a phone that asks for a previous owner’s account.'],
    verify: ['After a reset, the phone goes through setup with your own account and no previous-owner prompt.'],
    outcome: { fix: 'Official account or carrier unlock', diy: 'maybe', time: 'Days to weeks', cost: { pct: [0, 0], min: 0 } },
    sim: { lock: 'account' },
    related: ['phone-sell', 'phone-software', 'phone-old']
  };

  I['phone-sell'] = {
    topic: {
      category: 'reuse', device: 'Phone', problem: 'I want to sell, trade in or hand over my phone',
      headline: 'Back up, sign out, reset and sell it honestly.',
      summary: 'Selling a phone safely means getting your data off it, your accounts out of it and the condition described truthfully.',
      checks: ['Estimate what it is worth in the Value Lab, including any damage.', 'Back up, sign out of your accounts, remove the SIM and cards, then erase it.', 'Describe the condition honestly, and meet in a safe public place.'],
      who: 'A trade-in or buyback shop, an online marketplace buyer, or a donation or refurbishment program', query: 'phone buyback refurbishment',
      reuse: 'A phone that works can have another life with a new owner.',
      recover: 'If it is not sellable, a collector that accepts phones can take it.',
      when: 'Sooner is better. Phones lose a noticeable share of their value every few months.',
      ask: ['Do you pay cash or store credit?', 'Do you check the IMEI and account lock?', 'Do you erase the phone for me?']
    },
    severity: 'safe',
    banner: 'Do the sign-out and reset yourself. Never hand over a phone that is still logged in.',
    steps: [
      { t: 'Work out a fair price', d: 'Run the Value Lab with the model, age and honest condition. Compare it with listings for the same model near you.' },
      { t: 'Back up your data', d: 'Back up photos, chats, contacts and authenticator apps. Move two-factor codes to a new device before you wipe.' },
      { t: 'Sign out of every account', d: 'Sign out of the brand account and your Google or Apple account and turn off Find My. This is what prevents a lock from hitting the new owner.' },
      { t: 'Remove the SIM and memory card', d: 'Take out the SIM tray, and remove the case and any screen protector you want to keep.' },
      { t: 'Erase and check', d: 'Use the factory reset. When the phone shows the first setup screen, it is clean. Do not set it up again.' },
      { t: 'Write an honest listing', d: 'Mention every crack, battery state and fault, and show them in clear photos. Honest listings sell faster and avoid disputes.' },
      { t: 'Meet safely', d: 'Meet in a public place in daytime, let the buyer test the phone, and prefer verified payment. For a trade-in shop, ask for a written quote.' },
      { t: 'Do not sell what is unsafe', d: 'A swollen battery must be replaced before a sale. A phone with an account lock is not sellable as working.' }
    ],
    kinds: ['backup', 'wipe', 'service'],
    dont: ['Do not hand over a phone you have not erased.', 'Do not sell a phone with a swollen battery.', 'Do not accept payment screenshots as proof of payment.', 'Do not post the IMEI or your account details publicly.'],
    verify: ['The phone shows the first setup screen and asks for no account.'],
    outcome: { fix: 'Prepare and sell', diy: 'yes', time: 'An hour of prep', cost: { pct: [0, 0], min: 0 } },
    sim: null,
    related: ['phone-old', 'phone-locked', 'phone-battery-swollen']
  };

  /* ===== deeper guides for the original phone topics (content.js already defines their topics) ===== */
  I['phone-charge'] = {
    severity: 'safe',
    banner: 'Most “won’t charge” phones need a new cable or a cleaned port, not a new phone.',
    emergency: 'If the phone, the cable or the adapter is hot, smells burnt, or the phone’s back is bulging, stop. See the swollen battery guide.',
    steps: [
      { t: 'Swap the cable and adapter', d: 'Try a different, undamaged cable and adapter from a trusted brand. Cables fail far more often than phones.' },
      { t: 'Try another outlet or port', d: 'Test a different wall outlet. Avoid a laptop USB port for this test, it is too weak.' },
      { t: 'Look into the port', d: 'Power off and use a flashlight. Lint lifted out with a toothpick often fixes it. See the loose port guide.' },
      { t: 'Leave it plugged in for 30 minutes', d: 'A deeply drained battery can take a while to show any sign of charging.' },
      { t: 'Try a force restart while plugged in', d: 'This clears a stuck charging state on many phones.' },
      { t: 'Test wireless charging', d: 'If your phone supports it and it works, the wired path or port is the problem.' },
      { t: 'Check the temperature', d: 'A phone that stops at a set percentage when warm is protecting its battery. Let it cool down.' },
      { t: 'Ask for a quote', d: 'If nothing works, a technician can test the port, the board and the battery.' }
    ],
    kinds: ['restart', 'safe', 'diag', 'service'],
    dont: ['Do not use damaged cables or adapters.', 'Do not use metal tools in the port.', 'Do not keep charging a hot phone.'],
    verify: ['It charges from several outlets with the normal cable, at the normal speed.'],
    outcome: { fix: 'New cable, a cleaned port, or a port or battery replacement', diy: 'yes', time: 'Minutes to 2 days', cost: { pct: [0.06, 0.15], min: 700 } },
    sim: { faults: ['port'] },
    related: ['phone-port-loose', 'phone-battery-health', 'phone-dead']
  };

  I['phone-dead'] = {
    severity: 'caution',
    banner: 'A dead phone is not always a dead phone. Try the safe recovery steps before you give up.',
    emergency: 'If it was in liquid, is hot or has a bulging back, do not charge it. See the liquid exposure or swollen battery guide.',
    steps: [
      { t: 'Charge with known-good gear', d: 'Plug it into a good charger with a good cable for at least 30 minutes. A fully drained phone may show nothing at first.' },
      { t: 'Watch for signs of life', d: 'Look for a charging icon, a vibration, or a warm back. Any sign means the phone is receiving power.' },
      { t: 'Try a force restart', d: 'Use the button combination for your phone. This fixes many “dead” phones that are actually frozen.' },
      { t: 'Test a different cable and outlet', d: 'Many “dead” phones are bad cables.' },
      { t: 'Check for damage', d: 'Look for liquid exposure, a bent frame, cracks or a bulging back. If you find any, do not keep charging.' },
      { t: 'Protect your data', d: 'If the phone has important data, tell the technician first and ask whether they can recover it before repair.' },
      { t: 'Ask for a diagnosis', d: 'A technician can test the battery, charging circuit and board. Ask for a written quote and what they will do if the phone cannot be saved.' }
    ],
    kinds: ['restart', 'service', 'backup'],
    dont: ['Do not charge a phone that has been in liquid.', 'Do not keep charging a phone with a bulging back.', 'Do not open the phone yourself.'],
    verify: ['It starts, holds a charge and reaches the home screen.'],
    outcome: { fix: 'Battery, charging circuit or board repair', diy: 'maybe', time: '1–7 days', cost: { pct: [0.08, 0.35], min: 900 } },
    sim: null,
    related: ['phone-liquid', 'phone-battery-swollen', 'phone-charge']
  };

  I['phone-screen'] = {
    severity: 'safe',
    banner: 'First find out whether the phone is off or just the screen is. Sound and vibration tell you.',
    emergency: 'If the screen is bulging, lifting or warm while the phone is idle, stop and open the swollen battery guide.',
    steps: [
      { t: 'Is the phone actually on?', d: 'Call it from another phone, or press the volume buttons and listen for a sound or vibration. If it rings, the display is the problem.' },
      { t: 'Force restart', d: 'This fixes a frozen display on many phones.' },
      { t: 'Charge it', d: 'A black screen is often just a flat battery. Charge for at least 30 minutes.' },
      { t: 'Test brightness and display settings', d: 'If the screen is only dim, raise brightness and turn off adaptive and dark settings.' },
      { t: 'Take a screenshot', d: 'If the screenshot shows a normal screen while the display looks wrong, the panel is faulty.' },
      { t: 'Test in Safe mode', d: 'If the flicker disappears in Safe mode, an app is at fault.' },
      { t: 'Look for damage', d: 'Check for cracks, pressure marks, liquid or heat damage. If found, see the matching guide.' }
    ],
    kinds: ['restart', 'safe', 'diag', 'service'],
    dont: ['Do not press hard on the screen.', 'Do not use heat to “fix” a flicker.', 'Do not factory reset for a hardware symptom.'],
    verify: ['The display stays on, at the right brightness, with no flicker after a restart.'],
    outcome: { fix: 'Restart or software fix, or a display replacement', diy: 'maybe', time: 'Minutes to 3 days', cost: { pct: [0.15, 0.35], min: 1500 } },
    sim: { display: ['lines'] },
    related: ['phone-display-lines', 'phone-ghost-touch', 'phone-screen-cracked']
  };

  I['phone-software'] = {
    severity: 'safe',
    banner: 'A reset is the last step. Updates, free space and Safe mode solve most crashes.',
    steps: [
      { t: 'Restart and update', d: 'Restart, then install pending system and app updates from the official update screens.' },
      { t: 'Free space', d: 'Check that at least 10–15% of the storage is free. Remove apps and files you recognize and no longer need.' },
      { t: 'Check in Safe mode', d: 'If the phone is stable in Safe mode, a downloaded app is the cause.' },
      { t: 'Remove recent apps', d: 'Remove apps installed just before the problem started, one at a time.' },
      { t: 'Clear or reset the app', d: 'For one crashing app, clear its cache, then reinstall it.' },
      { t: 'Back up', d: 'If nothing helps, make a full backup. A reset erases local data.' },
      { t: 'Reset as a last step', d: 'After the backup, reset the phone. If crashes continue on a clean install, the cause is probably hardware.' }
    ],
    kinds: ['safe', 'backup', 'wipe', 'diag'],
    dont: ['Do not install “cleaner” or “booster” apps.', 'Do not factory reset before backing up.', 'Do not flash unofficial firmware.'],
    verify: ['The phone runs for several days with no crashes or unexpected restarts.'],
    outcome: { fix: 'Update, remove the app, or reset', diy: 'yes', time: 'An hour', cost: { pct: [0, 0], min: 0 } },
    sim: null,
    related: ['phone-slow', 'phone-battery-health', 'phone-sell']
  };

  /* ------------------------------- helpers ------------------------------- */
  function repairRange(id, price) {
    var g = I[id], c = g && g.outcome && g.outcome.cost;
    if (!c || !price || !(c.pct[1] > 0)) return null;
    var lo = Math.max(c.min || 0, price * c.pct[0]), hi = Math.max(lo * 1.15, price * c.pct[1]);
    function r(n) { return Math.round(n / 50) * 50; }
    return { lo: r(lo), hi: r(hi), mid: r((lo + hi) / 2) };
  }
  function simPreset(id) { var g = I[id]; return g && g.sim ? JSON.parse(JSON.stringify(g.sim)) : null; }

  /* register the new topics so the explorer, the checklist and the forum can list them */
  function mergeTopics() {
    var c = global.EcoTekkContent = global.EcoTekkContent || {};
    Object.keys(I).forEach(function (id) { if (I[id].topic && !c[id]) c[id] = I[id].topic; });
  }
  mergeTopics();

  global.EcoTroubleshoot = { issues: I, SEVERITY: SEVERITY, BRAND_KINDS: BRAND_KINDS, brandNotes: brandNotes, repairRange: repairRange, simPreset: simPreset, mergeTopics: mergeTopics };
})(window);
