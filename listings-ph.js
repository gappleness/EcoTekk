/* EcoTekk nationwide listings (Philippines). Merged into the repair-shop list (techhelp.js) and the drop-off list
   (ewaste.js) so both finders can work out the visitor's area and fall back region by region.

   WHERE THESE CAME FROM (re-check before you rely on any of them)
   repair shops  Samsung Philippines, HUAWEI Philippines and OPPO service-center lists (OPPO via PinoyTechnoGuide, a
                 third-party summary that may be out of date). Hours and phone numbers are as published; blank means
                 the source did not give one.
   drop-offs     SM Supermalls' Electronic Waste Collection Program, run with PLDT and Smart, which places e-waste bins in
                 SM malls nationwide (usually in the Cyberzone area). Which malls and the exact spot inside each mall
                 are NOT confirmed one by one: confirm with the mall before you go.
   COORDINATES   lat/lng are approximate (about 1-3 km) and only estimate distance. Map links use the name and address.
   Regions follow the PSA codes in regions.js. Add more entries here; ids must stay lowercase a-z, 0-9, - or _ and
   must never change once published, or the visit count for that place starts again from zero.
   Coverage is thin in Caraga (XIII) and BARMM, and there are almost no independent shops outside Calabarzon yet. */
window.EcoPH = {
 "shops": [
  {
   "id": "samsung-321-dagupan",
   "name": "321 Electronics Service Center (Samsung)",
   "addr": "Unit 101 & 102 New Town Center, De Venecia Highway, Brgy. Lucao, Dagupan City, Pangasinan",
   "lat": 16.039,
   "lng": 120.344,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "I",
   "prov": "Pangasinan"
  },
  {
   "id": "samsung-banana-davao",
   "name": "Banana Telecommunication (Samsung)",
   "addr": "3F Gaisano Mall of Davao, J.P. Laurel Ave., Bajada, Davao City",
   "lat": 7.093,
   "lng": 125.612,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "XI",
   "prov": "Davao del Sur"
  },
  {
   "id": "samsung-jazzy-iloilo",
   "name": "Jazzy Technical Services - Iloilo (Samsung)",
   "addr": "One Rodulfo Bldg., Muelle Loney St., Brgy. President Roxas, Iloilo City",
   "lat": 10.6955,
   "lng": 122.565,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "VI",
   "prov": "Iloilo"
  },
  {
   "id": "samsung-jazzy-sta-rosa",
   "name": "Jazzy Technical Services - Laguna (Samsung)",
   "addr": "GF Progressive Bldg., #1839 Purok 1, Old National Highway, Brgy. Dita, Santa Rosa City, Laguna",
   "lat": 14.29,
   "lng": 121.095,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "IV-A",
   "prov": "Laguna"
  },
  {
   "id": "samsung-junrex-ayala-cebu",
   "name": "Junrex Cellphones - Ayala Center Cebu (Samsung)",
   "addr": "3F Ayala Center Cebu (new building), Cebu Business Park, Cebu City",
   "lat": 10.3187,
   "lng": 123.905,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "VII",
   "prov": "Cebu"
  },
  {
   "id": "samsung-junrex-sm-cebu",
   "name": "Junrex Cellphones - SM City Cebu (Samsung)",
   "addr": "3F North Wing, SM City Cebu, North Reclamation Area, Mabolo, Cebu City",
   "lat": 10.3115,
   "lng": 123.918,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "VII",
   "prov": "Cebu"
  },
  {
   "id": "samsung-lagman-cdo",
   "name": "Lagman Electronics Services (Samsung)",
   "addr": "Dupoint Bldg., A. Velez St., Cagayan de Oro City, Misamis Oriental",
   "lat": 8.483,
   "lng": 124.646,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "X",
   "prov": "Misamis Oriental"
  },
  {
   "id": "samsung-oro-gadgets-cdo",
   "name": "Oro Gadgets Inc. (Samsung)",
   "addr": "Graphic Bldg., Capt. Vicente Roa Extension, Brgy. 24, Cagayan de Oro City",
   "lat": 8.482,
   "lng": 124.651,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "X",
   "prov": "Misamis Oriental"
  },
  {
   "id": "samsung-pines-baguio",
   "name": "Pines Seamless Mobile - Baguio (Samsung)",
   "addr": "Stall 338, Cyberzone 3F, SM City Baguio, Luneta Hill, Upper Session Road, Baguio City",
   "lat": 16.41,
   "lng": 120.594,
   "phone": "",
   "hours": "Mall hours · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "CAR",
   "prov": "Benguet"
  },
  {
   "id": "samsung-powerhouse-bacolod",
   "name": "Powerhouse Distributor Inc. (Samsung)",
   "addr": "2F Ponce Bldg., Araneta St., Bacolod City, Negros Occidental",
   "lat": 10.67,
   "lng": 122.952,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "VI",
   "prov": "Negros Occidental"
  },
  {
   "id": "samsung-pines-cabanatuan",
   "name": "Pines Seamless Mobile - Cabanatuan (Samsung)",
   "addr": "3F SM Mega Center, San Roque, Cabanatuan City, Nueva Ecija",
   "lat": 15.48,
   "lng": 120.971,
   "phone": "",
   "hours": "Mall hours · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages (2022 list; confirm it is still open)",
   "region": "III",
   "prov": "Nueva Ecija"
  },
  {
   "id": "samsung-primasiana-festival",
   "name": "Primasiana Philippines - Festival Mall (Samsung)",
   "addr": "Level 2, Festival Supermall, Filinvest City, Alabang, Muntinlupa City",
   "lat": 14.415,
   "lng": 121.04,
   "phone": "",
   "hours": "Mall hours · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "samsung-henrys-valenzuela",
   "name": "Henry's Electronics - Valenzuela (Samsung)",
   "addr": "Unit A 632 McArthur Highway, Brgy. Malanday, Valenzuela City",
   "lat": 14.715,
   "lng": 120.962,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "samsung-mind-alliance-north-edsa",
   "name": "Mind Alliance - SM North EDSA (Samsung)",
   "addr": "4F The Annex, SM City North EDSA, Brgy. Sto. Cristo, Quezon City",
   "lat": 14.6565,
   "lng": 121.029,
   "phone": "",
   "hours": "Mall hours · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "samsung-chronicles-las-pinas",
   "name": "Chronicles Electronics Corp. (Samsung)",
   "addr": "GF DMR Bldg., Gonzales Compound, Alabang-Zapote Road, Almanza Uno, Las Piñas City",
   "lat": 14.428,
   "lng": 121.001,
   "phone": "",
   "hours": "Hours not verified · call ahead",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Samsung"
   ],
   "tips": "Samsung authorized service center. Best for Samsung phones and tablets under warranty or needing genuine parts. Call ahead to confirm your model, parts and hours.",
   "src": "Samsung Philippines service center pages",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "huawei-one-ayala-makati",
   "name": "HUAWEI Authorized Service Center - One Ayala",
   "addr": "4/F One Ayala Mall, 1 Ayala Ave., Makati City",
   "lat": 14.549,
   "lng": 121.027,
   "phone": "0917 123 9263",
   "hours": "Mon–Thu 10 AM–9 PM · Fri–Sun 10 AM–10 PM",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Huawei"
   ],
   "tips": "Huawei authorized service center. Best for Huawei warranty work and genuine parts. Ask whether your model is still supported before traveling.",
   "src": "HUAWEI Philippines service center list",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "huawei-laoag",
   "name": "HUAWEI Authorized Service Center - Laoag",
   "addr": "13 J.P. Rizal St., Brgy. 14, Laoag City, Ilocos Norte",
   "lat": 18.198,
   "lng": 120.593,
   "phone": "0945 099 4442",
   "hours": "Mon–Sat 8:30 AM–5:30 PM",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Huawei"
   ],
   "tips": "Huawei authorized service center. Best for Huawei warranty work and genuine parts. Ask whether your model is still supported before traveling.",
   "src": "HUAWEI Philippines service center list",
   "region": "I",
   "prov": "Ilocos Norte"
  },
  {
   "id": "huawei-iloilo",
   "name": "HUAWEI Authorized Service Center - Iloilo",
   "addr": "Room 123, Marymart Mall Centre III, Valeria St., Iloilo City",
   "lat": 10.697,
   "lng": 122.564,
   "phone": "0951 436 8891",
   "hours": "Daily 10 AM–7 PM",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Huawei"
   ],
   "tips": "Huawei authorized service center. Best for Huawei warranty work and genuine parts. Ask whether your model is still supported before traveling.",
   "src": "HUAWEI Philippines service center list",
   "region": "VI",
   "prov": "Iloilo"
  },
  {
   "id": "huawei-cdo-limketkai",
   "name": "HUAWEI Authorized Service Center - Cagayan de Oro",
   "addr": "G/F South Promenade, Limketkai Mall, Cagayan de Oro City",
   "lat": 8.479,
   "lng": 124.648,
   "phone": "0997 718 9222",
   "hours": "Daily 9 AM–7 PM",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "Huawei"
   ],
   "tips": "Huawei authorized service center. Best for Huawei warranty work and genuine parts. Ask whether your model is still supported before traveling.",
   "src": "HUAWEI Philippines service center list",
   "region": "X",
   "prov": "Misamis Oriental"
  },
  {
   "id": "oppo-santiago",
   "name": "OPPO Service Center - Santiago",
   "addr": "307 Robinsons Bldg., Mabini, Santiago City, Isabela",
   "lat": 16.688,
   "lng": 121.547,
   "phone": "0905 350 6776",
   "hours": "10:10 AM–6:40 PM · closed Tuesdays",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "OPPO"
   ],
   "tips": "OPPO service center, closed on Tuesdays per the list this was compiled from. Best for OPPO warranty work and genuine parts; call first to confirm parts for your model.",
   "src": "OPPO service center list via PinoyTechnoGuide (may be out of date)",
   "region": "II",
   "prov": "Isabela"
  },
  {
   "id": "oppo-cabanatuan",
   "name": "OPPO Service Center - Cabanatuan",
   "addr": "BRR Business Hub, M. de Leon Ave., Brgy. H. Concepcion, Cabanatuan City, Nueva Ecija",
   "lat": 15.493,
   "lng": 120.969,
   "phone": "0917 983 6776",
   "hours": "9:30 AM–6 PM · closed Tuesdays",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "OPPO"
   ],
   "tips": "OPPO service center, closed on Tuesdays per the list this was compiled from. Best for OPPO warranty work and genuine parts; call first to confirm parts for your model.",
   "src": "OPPO service center list via PinoyTechnoGuide (may be out of date)",
   "region": "III",
   "prov": "Nueva Ecija"
  },
  {
   "id": "oppo-legazpi",
   "name": "OPPO Service Center - Legazpi",
   "addr": "Door 2, Tower Bldg. 3, Landco Business Park, Legazpi City, Albay",
   "lat": 13.158,
   "lng": 123.733,
   "phone": "0905 370 6776",
   "hours": "9:30 AM–6 PM · closed Tuesdays",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "OPPO"
   ],
   "tips": "OPPO service center, closed on Tuesdays per the list this was compiled from. Best for OPPO warranty work and genuine parts; call first to confirm parts for your model.",
   "src": "OPPO service center list via PinoyTechnoGuide (may be out of date)",
   "region": "V",
   "prov": "Albay"
  },
  {
   "id": "oppo-mandaue",
   "name": "OPPO Service Center - Mandaue",
   "addr": "2F Pacific Mall Mandaue, cor. M.C. Briones St. and U.N. Ave., Ibabao, Mandaue City, Cebu",
   "lat": 10.326,
   "lng": 123.942,
   "phone": "0915 859 6776",
   "hours": "10:10 AM–7 PM daily",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "OPPO"
   ],
   "tips": "OPPO service center, closed on Tuesdays per the list this was compiled from. Best for OPPO warranty work and genuine parts; call first to confirm parts for your model.",
   "src": "OPPO service center list via PinoyTechnoGuide (may be out of date)",
   "region": "VII",
   "prov": "Cebu"
  },
  {
   "id": "oppo-tacloban",
   "name": "OPPO Service Center - Tacloban",
   "addr": "3F ETD Bldg., Brgy. 77 Marasbaras, Tacloban City, Leyte",
   "lat": 11.233,
   "lng": 125.01,
   "phone": "0977 209 6776",
   "hours": "9:30 AM–6 PM · closed Tuesdays",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "OPPO"
   ],
   "tips": "OPPO service center, closed on Tuesdays per the list this was compiled from. Best for OPPO warranty work and genuine parts; call first to confirm parts for your model.",
   "src": "OPPO service center list via PinoyTechnoGuide (may be out of date)",
   "region": "VIII",
   "prov": "Leyte"
  },
  {
   "id": "oppo-zamboanga",
   "name": "OPPO Service Center - Zamboanga",
   "addr": "A1-A3 Store Space, G/F, La Purisima, Zamboanga City",
   "lat": 6.91,
   "lng": 122.074,
   "phone": "",
   "hours": "9:30 AM–6:30 PM · closed Tuesdays",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "OPPO"
   ],
   "tips": "OPPO service center, closed on Tuesdays per the list this was compiled from. Best for OPPO warranty work and genuine parts; call first to confirm parts for your model.",
   "src": "OPPO service center list via PinoyTechnoGuide (may be out of date). The sources disagree on the building name and phone, so check before you go.",
   "region": "IX",
   "prov": "Zamboanga del Sur"
  },
  {
   "id": "oppo-general-santos",
   "name": "OPPO Service Center - General Santos",
   "addr": "4F Philam Life Bldg., Pioneer Ave., General Santos City",
   "lat": 6.113,
   "lng": 125.172,
   "phone": "0916 249 7415",
   "hours": "9:30 AM–6 PM · closed Tuesdays",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "OPPO"
   ],
   "tips": "OPPO service center, closed on Tuesdays per the list this was compiled from. Best for OPPO warranty work and genuine parts; call first to confirm parts for your model.",
   "src": "OPPO service center list via PinoyTechnoGuide (may be out of date)",
   "region": "XII",
   "prov": "South Cotabato"
  },
  {
   "id": "oppo-puerto-princesa",
   "name": "OPPO Service Center - Puerto Princesa",
   "addr": "2F Getan Square, Rizal Ave., Puerto Princesa City, Palawan",
   "lat": 9.745,
   "lng": 118.736,
   "phone": "0906 558 6776",
   "hours": "9:30 AM–6 PM · closed Tuesdays",
   "devices": [
    "phones"
   ],
   "kind": "authorized",
   "brands": [
    "OPPO"
   ],
   "tips": "OPPO service center, closed on Tuesdays per the list this was compiled from. Best for OPPO warranty work and genuine parts; call first to confirm parts for your model.",
   "src": "OPPO service center list via PinoyTechnoGuide (may be out of date)",
   "region": "IV-B",
   "prov": "Palawan"
  }
 ],
 "dropoffs": [
  {
   "id": "sm-moa",
   "template": "sm",
   "name": "SM Mall of Asia e-waste bin",
   "addr": "J.W. Diokno Blvd., Pasay City",
   "lat": 14.5352,
   "lng": 120.9822,
   "phone": "",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "sm-megamall",
   "template": "sm",
   "name": "SM Megamall e-waste bin",
   "addr": "EDSA cor. J. Vargas Ave., Ortigas Center, Mandaluyong City",
   "lat": 14.5847,
   "lng": 121.0567,
   "phone": "",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "sm-north-edsa",
   "template": "sm",
   "name": "SM City North EDSA e-waste bin",
   "addr": "North Ave. cor. EDSA, Quezon City",
   "lat": 14.6565,
   "lng": 121.029,
   "phone": "",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "sm-san-lazaro",
   "template": "sm",
   "name": "SM City San Lazaro e-waste bin",
   "addr": "F. Huertas cor. A.H. Lacson Ave., Sta. Cruz, Manila",
   "lat": 14.6165,
   "lng": 120.9845,
   "phone": "",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "sm-bicutan",
   "template": "sm",
   "name": "SM City Bicutan e-waste bin",
   "addr": "Doña Soledad Ave., Don Bosco, Parañaque City",
   "lat": 14.48,
   "lng": 121.043,
   "phone": "",
   "region": "NCR",
   "prov": "Metro Manila"
  },
  {
   "id": "sm-laoag",
   "template": "sm",
   "name": "SM City Laoag e-waste bin",
   "addr": "Airport Road, Brgy. Nangalisan West, Laoag City, Ilocos Norte",
   "lat": 18.186,
   "lng": 120.565,
   "phone": "",
   "region": "I",
   "prov": "Ilocos Norte"
  },
  {
   "id": "sm-la-union",
   "template": "sm",
   "name": "SM City La Union e-waste bin",
   "addr": "Diversion Road, San Fernando City, La Union",
   "lat": 16.622,
   "lng": 120.313,
   "phone": "",
   "region": "I",
   "prov": "La Union"
  },
  {
   "id": "sm-urdaneta",
   "template": "sm",
   "name": "SM City Urdaneta Central e-waste bin",
   "addr": "Urdaneta City, Pangasinan",
   "lat": 15.976,
   "lng": 120.574,
   "phone": "",
   "region": "I",
   "prov": "Pangasinan"
  },
  {
   "id": "sm-baguio",
   "template": "sm",
   "name": "SM City Baguio e-waste bin",
   "addr": "Luneta Hill, Upper Session Road, Baguio City",
   "lat": 16.41,
   "lng": 120.594,
   "phone": "",
   "region": "CAR",
   "prov": "Benguet"
  },
  {
   "id": "sm-tuguegarao",
   "template": "sm",
   "name": "SM Center Tuguegarao Downtown e-waste bin",
   "addr": "Tuguegarao City, Cagayan",
   "lat": 17.613,
   "lng": 121.727,
   "phone": "",
   "region": "II",
   "prov": "Cagayan"
  },
  {
   "id": "sm-cauayan",
   "template": "sm",
   "name": "SM City Cauayan e-waste bin",
   "addr": "Cauayan City, Isabela",
   "lat": 16.937,
   "lng": 121.771,
   "phone": "",
   "region": "II",
   "prov": "Isabela"
  },
  {
   "id": "sm-pampanga",
   "template": "sm",
   "name": "SM City Pampanga e-waste bin",
   "addr": "San Fernando City, Pampanga",
   "lat": 15.0405,
   "lng": 120.684,
   "phone": "",
   "region": "III",
   "prov": "Pampanga"
  },
  {
   "id": "sm-marilao",
   "template": "sm",
   "name": "SM City Marilao e-waste bin",
   "addr": "Ibayo, Marilao, Bulacan",
   "lat": 14.759,
   "lng": 120.951,
   "phone": "",
   "region": "III",
   "prov": "Bulacan"
  },
  {
   "id": "sm-megacenter-cabanatuan",
   "template": "sm",
   "name": "SM Mega Center Cabanatuan e-waste bin",
   "addr": "San Roque, Cabanatuan City, Nueva Ecija",
   "lat": 15.48,
   "lng": 120.971,
   "phone": "",
   "region": "III",
   "prov": "Nueva Ecija"
  },
  {
   "id": "sm-san-pablo",
   "template": "sm",
   "name": "SM City San Pablo e-waste bin",
   "addr": "San Pablo City, Laguna",
   "lat": 14.069,
   "lng": 121.325,
   "phone": "",
   "region": "IV-A",
   "prov": "Laguna"
  },
  {
   "id": "sm-lucena",
   "template": "sm",
   "name": "SM City Lucena e-waste bin",
   "addr": "Lucena City, Quezon",
   "lat": 13.934,
   "lng": 121.618,
   "phone": "",
   "region": "IV-A",
   "prov": "Quezon"
  },
  {
   "id": "sm-puerto-princesa",
   "template": "sm",
   "name": "SM City Puerto Princesa e-waste bin",
   "addr": "Puerto Princesa City, Palawan",
   "lat": 9.762,
   "lng": 118.747,
   "phone": "",
   "region": "IV-B",
   "prov": "Palawan"
  },
  {
   "id": "sm-legazpi",
   "template": "sm",
   "name": "SM City Legazpi e-waste bin",
   "addr": "Imelda Roces Ave., Zone 9, Legazpi City, Albay",
   "lat": 13.145,
   "lng": 123.727,
   "phone": "",
   "region": "V",
   "prov": "Albay"
  },
  {
   "id": "sm-sorsogon",
   "template": "sm",
   "name": "SM City Sorsogon e-waste bin",
   "addr": "Maharlika Highway, Balogo, Sorsogon City",
   "lat": 12.993,
   "lng": 124.01,
   "phone": "",
   "region": "V",
   "prov": "Sorsogon"
  },
  {
   "id": "sm-iloilo",
   "template": "sm",
   "name": "SM City Iloilo e-waste bin",
   "addr": "B. Aquino Ave., Bolilao, Mandurriao, Iloilo City",
   "lat": 10.714,
   "lng": 122.546,
   "phone": "",
   "region": "VI",
   "prov": "Iloilo"
  },
  {
   "id": "sm-bacolod",
   "template": "sm",
   "name": "SM City Bacolod e-waste bin",
   "addr": "Reclamation Area, Bacolod City, Negros Occidental",
   "lat": 10.668,
   "lng": 122.949,
   "phone": "",
   "region": "VI",
   "prov": "Negros Occidental"
  },
  {
   "id": "sm-cebu",
   "template": "sm",
   "name": "SM City Cebu e-waste bin",
   "addr": "North Reclamation Area, Mabolo, Cebu City",
   "lat": 10.3115,
   "lng": 123.918,
   "phone": "",
   "region": "VII",
   "prov": "Cebu"
  },
  {
   "id": "sm-seaside-cebu",
   "template": "sm",
   "name": "SM Seaside City Cebu e-waste bin",
   "addr": "Cebu South Coastal Road, Mambaling, Cebu City",
   "lat": 10.282,
   "lng": 123.879,
   "phone": "",
   "region": "VII",
   "prov": "Cebu"
  },
  {
   "id": "sm-cdo-downtown",
   "template": "sm",
   "name": "SM CDO Downtown Premier e-waste bin",
   "addr": "Cagayan de Oro City, Misamis Oriental",
   "lat": 8.478,
   "lng": 124.647,
   "phone": "",
   "region": "X",
   "prov": "Misamis Oriental"
  },
  {
   "id": "sm-cdo-uptown",
   "template": "sm",
   "name": "SM City Cagayan de Oro (Uptown) e-waste bin",
   "addr": "Masterson Ave., Upper Carmen, Cagayan de Oro City",
   "lat": 8.4905,
   "lng": 124.6585,
   "phone": "",
   "region": "X",
   "prov": "Misamis Oriental"
  },
  {
   "id": "sm-davao-ecoland",
   "template": "sm",
   "name": "SM City Davao e-waste bin",
   "addr": "Quimpo Blvd., Ecoland, Davao City",
   "lat": 7.058,
   "lng": 125.603,
   "phone": "",
   "region": "XI",
   "prov": "Davao del Sur"
  },
  {
   "id": "sm-lanang",
   "template": "sm",
   "name": "SM Lanang Premier e-waste bin",
   "addr": "J.P. Laurel Ave., Lanang, Davao City",
   "lat": 7.099,
   "lng": 125.63,
   "phone": "",
   "region": "XI",
   "prov": "Davao del Sur"
  },
  {
   "id": "sm-general-santos",
   "template": "sm",
   "name": "SM City General Santos e-waste bin",
   "addr": "General Santos City, South Cotabato",
   "lat": 6.114,
   "lng": 125.179,
   "phone": "",
   "region": "XII",
   "prov": "South Cotabato"
  }
 ]
};
