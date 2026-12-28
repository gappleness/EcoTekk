/* EcoTekk Philippine regions. Used by tracker.js to work out "your area" and to group listings.
   hub = the region's main city (approximate), used as the starting point when someone picks a region instead of sharing
   their location. Region codes follow the PSA classification. */
(function (g) {
  'use strict';
  var R = [
    ['NCR', 'National Capital Region', 14.5995, 120.9842],
    ['CAR', 'Cordillera (CAR)', 16.4023, 120.5960],
    ['I', 'Ilocos Region (I)', 16.6159, 120.3209],
    ['II', 'Cagayan Valley (II)', 17.6132, 121.7270],
    ['III', 'Central Luzon (III)', 15.0394, 120.6890],
    ['IV-A', 'Calabarzon (IV-A)', 14.2110, 121.1650],
    ['IV-B', 'Mimaropa (IV-B)', 9.7392, 118.7353],
    ['V', 'Bicol Region (V)', 13.1391, 123.7438],
    ['VI', 'Western Visayas (VI)', 10.6969, 122.5644],
    ['VII', 'Central Visayas (VII)', 10.3157, 123.8854],
    ['VIII', 'Eastern Visayas (VIII)', 11.2440, 125.0030],
    ['IX', 'Zamboanga Peninsula (IX)', 6.9214, 122.0790],
    ['X', 'Northern Mindanao (X)', 8.4542, 124.6319],
    ['XI', 'Davao Region (XI)', 7.0731, 125.6128],
    ['XII', 'Soccsksargen (XII)', 6.1164, 125.1716],
    ['XIII', 'Caraga (XIII)', 8.9475, 125.5406],
    ['BARMM', 'Bangsamoro (BARMM)', 7.2231, 124.2452]
  ].map(function (r) { return { code: r[0], name: r[1], lat: r[2], lng: r[3] }; });
  function byCode(c) { return R.filter(function (r) { return r.code === c; })[0] || null; }
  function km(aLat, aLng, bLat, bLng) {
    var d2r = Math.PI / 180, dLat = (bLat - aLat) * d2r, dLng = (bLng - aLng) * d2r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(aLat * d2r) * Math.cos(bLat * d2r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function nearestRegion(lat, lng) {
    var best = null, bd = 1e9;
    R.forEach(function (r) { var d = km(lat, lng, r.lat, r.lng); if (d < bd) { bd = d; best = r; } });
    return best;
  }
  g.EcoRegions = { list: R, byCode: byCode, nearestRegion: nearestRegion, km: km };
})(window);
