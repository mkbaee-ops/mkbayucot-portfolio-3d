/* Flagstop Candidate Finder data + matching: tradespeople. Every person here is fictional demo data (no real people). */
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

  const lc = (s) => s.toLowerCase().replace(/hvac/g, 'HVAC').replace(/cdl class a/g, 'CDL Class A');
  const FAMILIES = {
    electrical: { roles: ['Journeyman Electrician', 'Apprentice Electrician', 'Master Electrician', 'Low Voltage Technician'], pay: [21, 46] },
    mechanical: { roles: ['Plumber', 'HVAC Technician', 'Pipefitter', 'Sprinkler Fitter'], pay: [24, 42] },
    structure: { roles: ['Carpenter', 'Ironworker', 'Welder', 'Drywall Finisher', 'Concrete Finisher', 'Roofer', 'Construction Laborer'], pay: [19, 36] },
    civil: { roles: ['Heavy Equipment Operator', 'Crane Operator', 'CDL Class A Driver', 'Site Superintendent', 'Safety Officer', 'Project Engineer'], pay: [26, 48] }
  };
  const familyOf = (title) => { const t = title.toLowerCase(); if (/electric|low voltage|fire alarm/.test(t)) return 'electrical'; if (/plumb|hvac|pipefit|sprinkler|mechanical|sheet metal/.test(t)) return 'mechanical'; if (/equipment|crane|cdl|driver|superintendent|safety|engineer/.test(t)) return 'civil'; return 'structure'; };

  const FIRST = ['Jaylen', 'Brandi', 'Tyrell', 'Kayla', 'Dustin', 'Marisa', 'Terrence', 'Shauna', 'Cody', 'Latoya', 'Ramon', 'Krystal', 'Darnell', 'Amber', 'Jose', 'Tiffany', 'Kendrick', 'Heather', 'Luis', 'Destiny', 'Travis', 'Monique', 'Hector', 'Brittany', 'DeShawn', 'Crystal', 'Kyle', 'Yolanda', 'Mateo', 'Ashley', 'Corey', 'Tamika', 'Wade', 'Ebony', 'Juan', 'Courtney', 'Rashad', 'Danielle', 'Brent', 'Leticia', 'Andre', 'Misty', 'Omar', 'Jasmine', 'Garrett', 'Rosa', 'Marquis', 'Kelsey', 'Victor', 'Alicia', 'Shane', 'Keisha', 'Diego', 'Megan', 'Lamar', 'Trina', 'Cesar', 'Holly', 'Devonte', 'Carla', 'Bobby', 'Nadia', 'Tre', 'Paige', 'Esteban', 'Renee', 'Malcolm', 'Gina', 'Rodney', 'Darius', 'Isaiah', 'Lacey'];
  const LAST = ['Whitfield', 'Ortega', 'Simmons', 'Kowalski', 'Bradshaw', 'Reyna', 'Coleman', 'Pruett', 'Hensley', 'Vasquez', 'Tolliver', 'Gaines', 'McCready', 'Lindqvist', 'Barrios', 'Holcomb', 'Dyson', 'Feeney', 'Castaneda', 'Burkhart', 'Okoro', 'Spradlin', 'Mayfield', 'Truong', 'Haskins', 'Delacruz', 'Rutledge', 'Pemberton', 'Kessler', 'Abernathy', 'Fulton', 'Goins', 'Navarro', 'Stamper', 'Wilder', 'Crum', 'Ibekwe', 'Varner', 'Gallo', 'Hurst', 'Odom', 'Sizemore', 'Mendez', 'Tackett', 'Lowery', 'Branham', 'Quarles', 'Rios', 'Easley', 'Fortner', 'Jaramillo', 'Kinsey', 'Maddox', 'Neeley', 'Pike', 'Roush', 'Slone', 'Tibbs', 'Ulrich', 'Vance', 'Whaley', 'Yoder', 'Zeller', 'Amos', 'Bledsoe', 'Childers', 'Dunbar', 'Estes', 'Fannin', 'Greer', 'Hatcher', 'Ivey'];
  const AREAS = [
    [['Columbus, OH', 'Groveport, OH', 'Obetz, OH', 'Grove City, OH', 'Reynoldsburg, OH', 'Canal Winchester, OH', 'Hilliard, OH', 'Westerville, OH', 'Lancaster, OH', 'Etna, OH', 'London, OH', 'Springfield, OH', 'Marysville, OH'], 46],
    [['Indianapolis, IN', 'Plainfield, IN', 'Greenwood, IN', 'Avon, IN', 'Brownsburg, IN', 'Whitestown, IN', 'Fishers, IN', 'Franklin, IN', 'Anderson, IN', 'Lebanon, IN'], 34],
    [['Dayton, OH', 'Kettering, OH', 'Huber Heights, OH', 'Vandalia, OH', 'Moraine, OH', 'West Chester, OH', 'Fairfield, OH', 'Hamilton, OH', 'Middletown, OH'], 26],
    [['Lima, OH', 'Wapakoneta, OH', 'Fort Wayne, IN'], 8]
  ];
  const EMPLOYERS = ['Ridgeline Concrete', 'Harmon Mechanical', 'Quarry Hill Builders', 'Bellmont Electric', 'Ashgrove Construction', 'Riverbend Steel Erectors', 'Westmark Roofing', 'Granger Civil'];
  const PROJECTS = ['a hospital expansion', 'a data center fit-out', 'a school addition', 'a highway interchange', 'an industrial park building', 'a medical office build-out', 'a mixed-use apartment block'];
  const AVAIL = ['Now', 'Now', 'Now', 'In 1 week', 'In 2 weeks', 'After current job', 'Travel OK'];
  const BASE_CERTS = ['OSHA 10', 'OSHA 30', 'NCCER Core', 'First aid / CPR', 'Scaffold competent person', 'Confined space entry', 'Telehandler certified'];

  const PEOPLE = [];
  let n = 0;
  AREAS.forEach(([cities, count]) => {
    for (let i = 0; i < count; i++) {
      const famKey = ['electrical', 'structure', 'mechanical', 'civil', 'structure', 'electrical', 'civil', 'mechanical'][n % 8];
      const fam = FAMILIES[famKey];
      const role = fam.roles[(n * 3 + i) % fam.roles.length];
      const city = cities[i % cities.length];
      const st = city.endsWith('IN') ? 'Indiana' : 'Ohio';
      const licensed = /Journeyman Electrician|Master Electrician|Plumber/.test(role);
      const r = rnd();
      const source = licensed && r < 0.22 ? 'registry' : r < 0.58 ? 'database' : r < 0.68 ? 'applied' : 'apollo';
      const certs = [];
      if (role === 'Journeyman Electrician') certs.push(`${st} journeyman electrician licence`);
      if (role === 'Master Electrician') certs.push(`${st} master electrician licence`);
      if (role === 'Apprentice Electrician') certs.push('Registered apprentice, NCCER Electrical 2');
      if (role === 'Plumber') certs.push(`${st} journeyman plumber licence`);
      if (role === 'HVAC Technician') certs.push('EPA 608 Universal');
      if (role === 'Pipefitter' || role === 'Sprinkler Fitter') certs.push('NCCER Pipefitting');
      if (role === 'Welder' || role === 'Ironworker') certs.push('AWS D1.1 welding cert');
      if (role === 'Crane Operator') certs.push('NCCCO crane operator');
      if (role === 'CDL Class A Driver' || (role === 'Heavy Equipment Operator' && rnd() < 0.6)) certs.push('CDL Class A');
      if (role === 'Site Superintendent' || role === 'Safety Officer') certs.push('OSHA 30');
      if (role === 'Roofer') certs.push('Fall protection competent person');
      certs.push(pick(BASE_CERTS));
      const years = between(1, 22);
      const salaried = role === 'Site Superintendent';
      const pay = salaried ? between(92, 125) : +(fam.pay[0] + rnd() * (fam.pay[1] - fam.pay[0]) + (licensed ? 6 : 0)).toFixed(0);
      const name = FIRST[n % FIRST.length] + ' ' + LAST[(n * 7 + Math.floor(n / FIRST.length) * 11) % LAST.length];
      const history = source === 'database' ? (rnd() < 0.6 ? `Placed with you at ${pick(EMPLOYERS)} in ${pick(['2024', '2025', '2025', '2026'])}, rated ${between(4, 5)}/5` : `Applied with you in ${pick(['March', 'June', 'August', 'October'])} 2026, passed the trade screen`) : source === 'applied' ? `Applied on your careers page ${between(1, 9)} days ago` : source === 'registry' ? `Active ${certs[0]}, checked on the ${st} licence registry` : `Profile found through Apollo: ${lc(role)} on ${pick(PROJECTS)}`;
      PEOPLE.push({
        id: 'pp' + (n + 1), name, role, family: famKey, city, source, years, pay, salaried, avail: pick(AVAIL), certs: [...new Set(certs)], history,
        hue: (n * 53 + 20) % 360, rating: source === 'database' ? between(4, 5) : 0
      });
      n++;
    }
  });
  const payText = (p) => (p.salaried ? `$${p.pay}k/yr` : `$${p.pay}/hr`);

  const SOURCES = { database: { label: 'Database', icon: 'database' }, applied: { label: 'Applied', icon: 'user-check' }, apollo: { label: 'Apollo', icon: 'scan-search' }, registry: { label: 'Licence registry', icon: 'id-card' } };

  // target: { title, city, payMin, payMax, radius }
  function match(target) {
    const fam = familyOf(target.title);
    const t = target.title.toLowerCase();
    const kw = ['journeyman', 'apprentice', 'master', 'low voltage', 'plumb', 'hvac', 'pipefit', 'sprinkler', 'carpenter', 'ironworker', 'weld', 'drywall', 'concrete', 'roof', 'laborer', 'equipment', 'crane', 'cdl', 'superintendent', 'safety', 'engineer'].filter((k) => t.includes(k));
    const radius = target.radius || 25;
    const out = [];
    PEOPLE.forEach((p) => {
      if (p.family !== fam) return;
      const d = miles(p.city, target.city);
      if (d > radius) return;
      const reasons = [];
      let s = 38;
      const yrs = `${p.years} ${p.years === 1 ? 'yr' : 'yrs'}`;
      const roleHit = kw.some((k) => p.role.toLowerCase().includes(k === 'apprentice' ? 'electrician' : k));
      if (roleHit) { s += 24; reasons.push(`${yrs} as ${/^[AEIOU]/.test(p.role) ? 'an' : 'a'} ${lc(p.role)}`); } else { s += 9; reasons.push(`${yrs} in the trades, ${lc(p.role)}`); }
      const cert = p.certs.find((c) => (/journeyman|master/.test(t) && /electrician licence/.test(c)) || (t.includes('apprentice') && c.startsWith('Registered apprentice')) || (t.includes('plumb') && c.includes('plumber licence')) || (t.includes('hvac') && c.startsWith('EPA 608')) || ((t.includes('pipefit') || t.includes('sprinkler')) && c.includes('Pipefitting')) || ((t.includes('weld') || t.includes('ironworker')) && c.startsWith('AWS')) || (t.includes('crane') && c.startsWith('NCCCO')) || ((t.includes('cdl') || t.includes('equipment')) && c === 'CDL Class A') || ((t.includes('superintendent') || t.includes('safety')) && c === 'OSHA 30') || (t.includes('roof') && c.startsWith('Fall protection')));
      if (cert) { s += 10; reasons.push(cert); } else if (/OSHA/.test(p.certs.join())) { s += 3; }
      if (d <= 8) { s += 12; } else if (d <= 15) { s += 9; } else if (d <= 25) { s += 4; }
      reasons.push(`${d} mi from ${target.city.split(',')[0]}`);
      if (p.avail === 'Now') { s += 8; reasons.push('Available now'); } else if (p.avail === 'In 1 week') s += 5; else if (p.avail === 'In 2 weeks') s += 3; else if (p.avail === 'Travel OK') { s += 2; reasons.push('Will travel to job sites'); }
      if (target.payMax && !p.salaried && target.payMax < 1000) { if (p.pay <= target.payMax) { s += 5; reasons.push(`Wants $${p.pay}/hr, inside the $${target.payMin}–$${target.payMax} range`); } else if (p.pay > target.payMax + 1.5) { s -= 7; reasons.push(`Wants $${p.pay}/hr, above the posted range`); } }
      if (p.source === 'database') { s += 3; reasons.push(p.history); }
      const fit = Math.max(40, Math.min(98, Math.round(s + (p.years > 4 ? 2 : 0))));
      if (fit >= 60) out.push({ p, fit, dist: d, reasons });
    });
    return out.sort((a, b) => b.fit - a.fit || a.dist - b.dist).slice(0, 14);
  }

  const POOLS = [
    { id: 'tp1', name: 'Journeyman electricians, Columbus', title: 'Journeyman Electrician', city: 'Columbus, OH', radius: 30, newWeek: 4, refreshed: 'Today 6:00 AM', schedule: 'Daily' },
    { id: 'tp2', name: 'Heavy equipment operators, Indy', title: 'Heavy Equipment Operator', city: 'Indianapolis, IN', radius: 40, newWeek: 2, refreshed: 'Today 6:00 AM', schedule: 'Daily' },
    { id: 'tp3', name: 'OSHA 30 superintendents', roleLabel: 'Superintendents and safety officers, OSHA 30', title: 'Site Superintendent Safety', city: 'Columbus, OH', radius: 80, newWeek: 1, refreshed: 'Today 6:00 AM', schedule: 'Daily' },
    { id: 'tp4', name: 'Storm-response roofers', roleLabel: 'Roofers and roofing crews, storm response', title: 'Roofer', city: 'Dayton, OH', radius: 45, newWeek: 3, refreshed: 'Today 6:00 AM', schedule: 'Daily' },
    { id: 'tp5', name: 'Licensed plumbers + HVAC, OH + IN', roleLabel: 'Plumbers and HVAC technicians', title: 'Plumber HVAC', city: 'Columbus, OH', radius: 60, newWeek: 0, refreshed: 'Mon 6:00 AM', schedule: 'Weekly' }
  ];

  window.FSF = { PEOPLE, SOURCES, GEO, miles, match, familyOf, POOLS, payText };
})();
