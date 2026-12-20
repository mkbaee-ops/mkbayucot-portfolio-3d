/* Flagstop Candidate Finder data + matching. Every person here is fictional demo data (no real people). */
(function () {
  'use strict';
  let seed = 7713;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  // approximate city centres (lat, lon) for distances in miles
  const GEO = {
    'Columbus, OH': [39.96, -83.0], 'Groveport, OH': [39.85, -82.88], 'Obetz, OH': [39.88, -82.95], 'Grove City, OH': [39.88, -83.09], 'Etna, OH': [39.96, -82.68],
    'Lockbourne, OH': [39.81, -82.97], 'Hilliard, OH': [40.03, -83.16], 'Lancaster, OH': [39.71, -82.6], 'Springfield, OH': [39.92, -83.81], 'London, OH': [39.89, -83.45],
    'Marysville, OH': [40.24, -83.37], 'Reynoldsburg, OH': [39.95, -82.81], 'Westerville, OH': [40.13, -82.93], 'Canal Winchester, OH': [39.84, -82.8],
    'Indianapolis, IN': [39.77, -86.16], 'Plainfield, IN': [39.7, -86.4], 'Greenwood, IN': [39.61, -86.11], 'Whitestown, IN': [39.99, -86.35], 'Anderson, IN': [40.11, -85.68],
    'Franklin, IN': [39.48, -86.05], 'Lebanon, IN': [40.05, -86.47], 'Avon, IN': [39.76, -86.4], 'Fishers, IN': [39.96, -86.01], 'Brownsburg, IN': [39.84, -86.4], 'Fort Wayne, IN': [41.08, -85.14],
    'Dayton, OH': [39.76, -84.19], 'West Chester, OH': [39.33, -84.41], 'Fairfield, OH': [39.35, -84.56], 'Vandalia, OH': [39.89, -84.2], 'Moraine, OH': [39.71, -84.22],
    'Kettering, OH': [39.69, -84.17], 'Huber Heights, OH': [39.84, -84.12], 'Hamilton, OH': [39.4, -84.56], 'Middletown, OH': [39.51, -84.4], 'Lima, OH': [40.74, -84.11], 'Wapakoneta, OH': [40.57, -84.19]
  };
  const miles = (a, b) => { const p = GEO[a], q = GEO[b]; if (!p || !q) return 99; const dy = (p[0] - q[0]) * 69, dx = (p[1] - q[1]) * 69 * Math.cos((p[0] * Math.PI) / 180); return Math.max(1, Math.round(Math.hypot(dx, dy))); };

  const FAMILIES = {
    warehouse: { roles: ['Forklift Operator', 'Reach Truck Operator', 'Order Selector', 'Warehouse Associate', 'Picker / Packer', 'Material Handler', 'Shipping & Receiving Clerk'], certs: ['Forklift certified (OSHA)', 'Reach truck certified', 'OSHA 10', 'Voice-pick trained', 'Freezer experience'], pay: [16.5, 22] },
    manufacturing: { roles: ['Machine Operator', 'CNC Operator', 'Assembler', 'Quality Inspector', 'MIG Welder', 'Maintenance Technician'], certs: ['OSHA 10', 'Lockout/tagout trained', 'Blueprint reading', 'AWS D1.1 welding cert', 'Six Sigma Yellow Belt'], pay: [17.5, 30] },
    food: { roles: ['Production Associate', 'Sanitation Technician', 'Line Lead', 'Packaging Operator'], certs: ['GMP trained', 'ServSafe', 'HACCP basics', 'OSHA 10'], pay: [15.5, 22] }
  };
  const familyOf = (title) => { const t = title.toLowerCase(); if (/forklift|reach|selector|warehouse|picker|material|shipping|receiving|yard|dock|inventory/.test(t)) return 'warehouse'; if (/production|sanitation|line lead|packaging|cooler/.test(t)) return 'food'; return 'manufacturing'; };

  const FIRST = ['Jaylen', 'Brandi', 'Tyrell', 'Kayla', 'Dustin', 'Marisa', 'Terrence', 'Shauna', 'Cody', 'Latoya', 'Ramon', 'Krystal', 'Darnell', 'Amber', 'Jose', 'Tiffany', 'Kendrick', 'Heather', 'Luis', 'Destiny', 'Travis', 'Monique', 'Hector', 'Brittany', 'DeShawn', 'Crystal', 'Kyle', 'Yolanda', 'Mateo', 'Ashley', 'Corey', 'Tamika', 'Wade', 'Ebony', 'Juan', 'Courtney', 'Rashad', 'Danielle', 'Brent', 'Leticia', 'Andre', 'Misty', 'Omar', 'Jasmine', 'Garrett', 'Rosa', 'Marquis', 'Kelsey', 'Victor', 'Alicia', 'Shane', 'Keisha', 'Diego', 'Megan', 'Lamar', 'Trina', 'Cesar', 'Holly', 'Devonte', 'Carla', 'Bobby', 'Nadia', 'Tre', 'Paige', 'Esteban', 'Renee', 'Malcolm', 'Gina', 'Rodney', 'Darius', 'Isaiah', 'Lacey'];
  const LAST = ['Whitfield', 'Ortega', 'Simmons', 'Kowalski', 'Bradshaw', 'Reyna', 'Coleman', 'Pruett', 'Hensley', 'Vasquez', 'Tolliver', 'Gaines', 'McCready', 'Lindqvist', 'Barrios', 'Holcomb', 'Dyson', 'Feeney', 'Castaneda', 'Burkhart', 'Okoro', 'Spradlin', 'Mayfield', 'Truong', 'Haskins', 'Delacruz', 'Rutledge', 'Pemberton', 'Kessler', 'Abernathy', 'Fulton', 'Goins', 'Navarro', 'Stamper', 'Wilder', 'Crum', 'Ibekwe', 'Varner', 'Gallo', 'Hurst', 'Odom', 'Sizemore', 'Mendez', 'Tackett', 'Lowery', 'Branham', 'Quarles', 'Rios', 'Easley', 'Fortner', 'Jaramillo', 'Kinsey', 'Maddox', 'Neeley', 'Pike', 'Roush', 'Slone', 'Tibbs', 'Ulrich', 'Vance', 'Whaley', 'Yoder', 'Zeller', 'Amos', 'Bledsoe', 'Childers', 'Dunbar', 'Estes', 'Fannin', 'Greer', 'Hatcher', 'Ivey'];
  const AREAS = [
    [['Columbus, OH', 'Groveport, OH', 'Obetz, OH', 'Grove City, OH', 'Reynoldsburg, OH', 'Canal Winchester, OH', 'Hilliard, OH', 'Westerville, OH', 'Lancaster, OH', 'Etna, OH', 'London, OH', 'Springfield, OH', 'Marysville, OH'], 46],
    [['Indianapolis, IN', 'Plainfield, IN', 'Greenwood, IN', 'Avon, IN', 'Brownsburg, IN', 'Whitestown, IN', 'Fishers, IN', 'Franklin, IN', 'Anderson, IN', 'Lebanon, IN'], 34],
    [['Dayton, OH', 'Kettering, OH', 'Huber Heights, OH', 'Vandalia, OH', 'Moraine, OH', 'West Chester, OH', 'Fairfield, OH', 'Hamilton, OH', 'Middletown, OH'], 26],
    [['Lima, OH', 'Wapakoneta, OH', 'Fort Wayne, IN'], 8]
  ];
  const EMPLOYERS = ['Ridgeline Cold Storage', 'Harmon Freight Lines', 'Quarry Hill Plastics', 'Bellmont Foods', 'Ashgrove Fulfillment', 'Riverbend Auto Parts', 'Westmark Distribution', 'Granger Metalworks'];
  const AVAIL = ['Now', 'Now', 'Now', 'In 1 week', 'In 2 weeks', 'Nights only', 'Weekends only'];

  const PEOPLE = [];
  let n = 0;
  AREAS.forEach(([cities, count]) => {
    for (let i = 0; i < count; i++) {
      const famKey = ['warehouse', 'manufacturing', 'food', 'warehouse', 'food', 'manufacturing', 'warehouse', 'food'][n % 8];
      const fam = FAMILIES[famKey];
      const role = fam.roles[(n * 3 + i) % fam.roles.length];
      const licensed = role === 'MIG Welder' || role === 'Maintenance Technician';
      const r = rnd();
      const source = licensed && r < 0.45 ? 'registry' : r < 0.52 ? 'database' : r < 0.68 ? 'applied' : 'apollo';
      const certs = [];
      if (/Forklift|Reach|Selector|Material/.test(role)) certs.push('Forklift certified (OSHA)');
      if (/Reach|Selector/.test(role) && rnd() < 0.7) certs.push('Reach truck certified');
      if (/Selector/.test(role) || rnd() < 0.15 && famKey === 'warehouse') certs.push('Freezer experience');
      if (role === 'MIG Welder') certs.push('AWS D1.1 welding cert');
      if (role === 'Maintenance Technician') certs.push(cities[0].endsWith('IN') ? 'Indiana electrical licence' : 'Ohio electrical licence');
      if (famKey === 'food') certs.push(pick(['GMP trained', 'ServSafe', 'HACCP basics']));
      if (rnd() < 0.5) certs.push('OSHA 10');
      const years = between(1, 16);
      const pay = +(fam.pay[0] + rnd() * (fam.pay[1] - fam.pay[0]) + (licensed ? 5 : 0)).toFixed(0);
      const name = FIRST[n % FIRST.length] + ' ' + LAST[(n * 7 + Math.floor(n / FIRST.length) * 11) % LAST.length];
      const history = source === 'database' ? (rnd() < 0.6 ? `Placed with you at ${pick(EMPLOYERS)} in ${pick(['2024', '2025', '2025', '2026'])}, rated ${between(4, 5)}/5` : `Applied with you in ${pick(['March', 'June', 'August', 'October'])} 2026, passed phone screen`) : source === 'applied' ? `Applied on your careers page ${between(1, 9)} days ago` : source === 'registry' ? `Active ${certs[0]} on the public registry` : `Profile found through Apollo, ${role.toLowerCase()} at ${pick(['a 3PL', 'a food plant', 'a parts supplier', 'a distribution centre'])}`;
      PEOPLE.push({
        id: 'pp' + (n + 1), name, role, family: famKey, city: cities[i % cities.length], source, years, pay, avail: pick(AVAIL), certs: [...new Set(certs)], history,
        shift: pick(['Days', 'Days', 'Nights', 'Any shift', 'Any shift']), hue: (n * 53 + 20) % 360, rating: source === 'database' ? between(4, 5) : 0
      });
      n++;
    }
  });

  const SOURCES = { database: { label: 'Database', icon: 'database' }, applied: { label: 'Applied', icon: 'user-check' }, apollo: { label: 'Apollo', icon: 'scan-search' }, registry: { label: 'Licence registry', icon: 'id-card' } };

  // target: { title, city, payMin, payMax, radius }
  function match(target) {
    const fam = familyOf(target.title);
    const t = target.title.toLowerCase();
    const kw = ['forklift', 'reach', 'selector', 'warehouse', 'picker', 'material', 'shipping', 'machine', 'cnc', 'assembler', 'quality', 'weld', 'maintenance', 'production', 'sanitation', 'line lead', 'packaging'].filter((k) => t.includes(k));
    const radius = target.radius || 25;
    const out = [];
    PEOPLE.forEach((p) => {
      if (p.family !== fam) return;
      const d = miles(p.city, target.city);
      if (d > radius) return;
      const reasons = [];
      let s = 38;
      const roleHit = kw.some((k) => p.role.toLowerCase().includes(k === 'weld' ? 'welder' : k));
      if (roleHit) { s += 24; reasons.push(`${p.years} ${p.years === 1 ? 'yr' : 'yrs'} as ${/^[AEIOU]/.test(p.role) ? 'an' : 'a'} ${p.role.toLowerCase()}`); } else { s += 9; reasons.push(`${p.years} ${p.years === 1 ? 'yr' : 'yrs'} in ${fam === 'food' ? 'food production' : fam}, ${p.role.toLowerCase()}`); }
      const cert = p.certs.find((c) => (t.includes('forklift') && c.startsWith('Forklift')) || (t.includes('reach') && c.startsWith('Reach')) || ((t.includes('freezer') || t.includes('cooler') || t.includes('selector')) && c.startsWith('Freezer')) || (t.includes('weld') && c.startsWith('AWS')) || (t.includes('maintenance') && c.includes('licence')) || (fam === 'food' && /GMP|ServSafe|HACCP/.test(c)));
      if (cert) { s += 10; reasons.push(cert); } else if (p.certs.includes('OSHA 10')) { s += 3; }
      if (d <= 8) { s += 12; } else if (d <= 15) { s += 9; } else if (d <= 25) { s += 4; }
      reasons.push(`${d} mi from ${target.city.split(',')[0]}`);
      if (p.avail === 'Now') { s += 8; reasons.push('Available now'); } else if (p.avail === 'In 1 week') s += 5; else if (p.avail === 'In 2 weeks') s += 3; else s += /night|weekend/.test(t) ? 6 : 0;
      if (target.payMax) { if (p.pay <= target.payMax) { s += 5; reasons.push(`Wants $${p.pay}/hr, inside the $${target.payMin}–$${target.payMax} range`); } else if (p.pay > target.payMax + 1.5) { s -= 7; reasons.push(`Wants $${p.pay}/hr, above the posted range`); } }
      if (p.source === 'database') { s += 3; reasons.push(p.history); }
      const fit = Math.max(40, Math.min(98, Math.round(s + (p.years > 4 ? 2 : 0))));
      if (fit >= 60) out.push({ p, fit, dist: d, reasons });
    });
    return out.sort((a, b) => b.fit - a.fit || a.dist - b.dist).slice(0, 14);
  }

  const POOLS = [
    { id: 'tp1', name: 'Forklift certified, Columbus', title: 'Forklift Operator', city: 'Columbus, OH', radius: 25, newWeek: 4, refreshed: 'Today 6:00 AM', schedule: 'Daily' },
    { id: 'tp2', name: 'Freezer selectors, Central Ohio', title: 'Order Selector, freezer', city: 'Obetz, OH', radius: 40, newWeek: 2, refreshed: 'Today 6:00 AM', schedule: 'Daily' },
    { id: 'tp3', name: 'Machine operators, Indy metro', title: 'Machine Operator', city: 'Indianapolis, IN', radius: 30, newWeek: 3, refreshed: 'Today 6:00 AM', schedule: 'Daily' },
    { id: 'tp4', name: 'Food production, Dayton', title: 'Production Associate', city: 'Dayton, OH', radius: 30, newWeek: 1, refreshed: 'Yesterday 6:00 AM', schedule: 'Weekdays' },
    { id: 'tp5', name: 'Welders and maintenance, OH + IN', roleLabel: 'MIG welders, maintenance techs', title: 'MIG Welder Maintenance', city: 'Columbus, OH', radius: 60, newWeek: 0, refreshed: 'Mon 6:00 AM', schedule: 'Weekly' }
  ];

  window.FSF = { PEOPLE, SOURCES, GEO, miles, match, familyOf, POOLS };
})();
