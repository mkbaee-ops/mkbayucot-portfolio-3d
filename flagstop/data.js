/* Flagstop demo data. Every company, person, number and email here is fictional (prototype data). */
(function () {
  'use strict';
  // deterministic random so screenshots and demos repeat
  let seed = 20261220;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');

  const AGENCY = { name: 'Calder & Finch Staffing', niche: 'Light industrial, warehouse and food production', region: 'Central Ohio and Indianapolis' };
  const TEAM = [
    { id: 'u1', name: 'Dana Reyes', role: 'Business development lead', hue: 214 },
    { id: 'u2', name: 'Marcus Hale', role: 'Senior recruiter', hue: 152 },
    { id: 'u3', name: 'Priya Natarajan', role: 'Recruiter', hue: 28 },
    { id: 'u4', name: 'Tom Becker', role: 'Account manager', hue: 268 },
    { id: 'u5', name: 'Lena Ortiz', role: 'Recruiter', hue: 340 }
  ];

  const SEARCHES = [
    { id: 's1', name: 'Warehouse & DC, Columbus', keywords: ['warehouse associate', 'forklift', 'picker packer', 'material handler'], excludes: ['CDL', 'driver'], locations: ['Columbus, OH', 'Groveport, OH'], radius: 35, sizes: ['50-200', '200-500', '500-1000'], payMin: 16, payMax: 24, sources: ['google', 'adzuna', 'ats'], schedule: 'Daily 6:00 AM', notify: ['email', 'digest'], assignee: 'u1' },
    { id: 's2', name: 'Cold storage, Central Ohio', keywords: ['order selector', 'freezer', 'cold storage', 'reach truck'], excludes: ['manager'], locations: ['Columbus, OH', 'Springfield, OH'], radius: 60, sizes: ['200-500', '500-1000', '1000+'], payMin: 18, payMax: 26, sources: ['google', 'ats'], schedule: 'Daily 6:00 AM', notify: ['email'], assignee: 'u4' },
    { id: 's3', name: 'Manufacturing ops, Indy metro', keywords: ['machine operator', 'assembler', 'CNC', 'quality inspector'], excludes: ['engineer', 'remote'], locations: ['Indianapolis, IN', 'Plainfield, IN'], radius: 40, sizes: ['50-200', '200-500'], payMin: 17, payMax: 28, sources: ['google', 'adzuna', 'ats'], schedule: 'Daily 6:00 AM', notify: ['email', 'slack'], assignee: 'u1' },
    { id: 's4', name: 'Food production, Dayton', keywords: ['production associate', 'sanitation', 'line lead', 'packaging'], excludes: ['chef', 'restaurant'], locations: ['Dayton, OH', 'West Chester, OH'], radius: 45, sizes: ['50-200', '200-500', '500-1000'], payMin: 15, payMax: 22, sources: ['google', 'adzuna'], schedule: 'Weekdays 6:00 AM', notify: ['digest'], assignee: 'u2' }
  ];

  const SOURCES = { google: 'Google Jobs', adzuna: 'Adzuna', greenhouse: 'Greenhouse', lever: 'Lever', careers: 'Careers page' };

  // ---------- hand-authored lead signals (the ones a demo opens first) ----------
  const hand = [
    {
      company: 'Harrow Valley Foods', industry: 'Food manufacturing', size: '200-500', city: 'Groveport', state: 'OH', dist: 11, mins: 22, score: 94, search: 's1',
      badges: ['many', 'urgent', 'reposted'],
      roles: [['Forklift Operator, 2nd shift', 4, 19, 21, 'greenhouse', 2], ['Picker / Packer', 5, 17, 18.5, 'google', 1], ['Shipping & Receiving Clerk', 1, 19.5, 22, 'greenhouse', 6], ['Sanitation Technician, nights', 2, 18, 20, 'adzuna', 3]],
      why: ['12 open roles across 4 posts in 6 days, hiring at volume', 'Forklift Operator reposted twice in 3 weeks: they are struggling to fill it', '"Immediate start" and a $1,000 sign-on bonus in two posts', '11 mi from your Groveport placements at Ridgeline Cold Storage'],
      contact: ['Marisol Brandt', 'HR Manager', 0.97], first: false
    },
    {
      company: 'Copperleaf Logistics', industry: '3PL warehousing', size: '500-1000', city: 'Columbus', state: 'OH', dist: 6, mins: 34, score: 91, search: 's1',
      badges: ['many', 'repeat'],
      roles: [['Warehouse Associate, peak season', 15, 17.5, 19, 'lever', 1], ['Reach Truck Operator', 3, 20, 22.5, 'lever', 2], ['Inventory Control Lead', 1, 22, 25, 'careers', 4]],
      why: ['19 openings, the largest batch in your territory this week', 'Posts every 4 to 6 weeks: a repeat poster with steady demand', 'Peak-season language: temporary volume is exactly your model', 'No agency named in any post'],
      contact: ['Derek Mullins', 'Site Operations Manager', 0.94], first: false
    },
    {
      company: 'Tallgrass Packaging Co.', industry: 'Corrugated packaging', size: '200-500', city: 'Plainfield', state: 'IN', dist: 14, mins: 41, score: 88, search: 's3',
      badges: ['first', 'urgent'],
      roles: [['Machine Operator, flexo', 6, 19, 23, 'google', 1], ['Quality Inspector', 2, 20, 23.5, 'adzuna', 2], ['Maintenance Technician', 1, 28, 34, 'google', 2]],
      why: ['First postings in 14 months: a new line or a new building', 'Nine roles in two days, all on-site, all first shift', 'Pay sits at the Indy median, so speed of fill will matter more than rate', 'Company size 200 to 500 matches your best five accounts'],
      contact: ['Renée Castellano', 'Plant HR Generalist', 0.92], first: true
    },
    {
      company: 'Ambergate Cold Chain', industry: 'Cold storage', size: '1000+', city: 'Obetz', state: 'OH', dist: 9, mins: 52, score: 86, search: 's2',
      badges: ['many', 'reposted'],
      roles: [['Order Selector, freezer', 8, 21, 24, 'greenhouse', 3], ['Forklift Operator, cooler', 3, 20, 22, 'greenhouse', 9]],
      why: ['Freezer selector reposted three times since October', '11 roles open, every one on nights or weekends', 'Pay is 7% above market and still unfilled: a volume problem, not a rate problem', 'Ridgeline Cold Storage (your client) is 4 mi away'],
      contact: ['Garrett Lindqvist', 'Talent Acquisition Partner', 0.9], first: false
    },
    {
      company: 'Meridian Fastener Works', industry: 'Metal fabrication', size: '50-200', city: 'Greenwood', state: 'IN', dist: 18, mins: 63, score: 84, search: 's3',
      badges: ['urgent'],
      roles: [['CNC Operator', 3, 21, 26, 'google', 1], ['Assembler', 4, 17.5, 19, 'adzuna', 1]],
      why: ['"Start this week" in both posts', 'Seven roles at a 120-person shop is a 6% headcount jump', 'Their last staffing partner was named in a 2025 post; it is not named now'],
      contact: ['Owen Takahashi', 'Operations Director', 0.88], first: false
    },
    {
      company: 'Pinecrest Co-Packers', industry: 'Food co-packing', size: '200-500', city: 'West Chester', state: 'OH', dist: 21, mins: 75, score: 83, search: 's4',
      badges: ['many', 'first'],
      roles: [['Production Associate', 10, 16.5, 18, 'google', 2], ['Line Lead', 2, 20, 22, 'adzuna', 2], ['Sanitation Technician', 2, 17, 19, 'google', 4]],
      why: ['First time hiring since a new contract was announced in November', '14 roles across three posts, all hourly', 'Pay is $0.75 under market on production roles: help with sourcing will land'],
      contact: ['Tasha Whitford', 'HR Business Partner', 0.86], first: true
    },
    {
      company: 'Bluestem Plastics', industry: 'Injection molding', size: '200-500', city: 'Lima', state: 'OH', dist: 38, mins: 88, score: 82, search: 's3',
      badges: ['reposted', 'repeat'],
      roles: [['Machine Operator, 3rd shift', 5, 18, 20.5, 'adzuna', 5], ['Material Handler', 2, 17, 18.5, 'google', 5]],
      why: ['3rd shift operator reposted every month since August', 'Repeat poster: 6 batches this year', 'Night shift differentials suggest a hard-to-staff schedule'],
      contact: ['Hal Prentiss', 'Plant Manager', 0.83], first: false
    },
    {
      company: 'Kessler & Vane Distribution', industry: 'Wholesale distribution', size: '500-1000', city: 'Lebanon', state: 'IN', dist: 27, mins: 96, score: 81, search: 's3',
      badges: ['many'],
      roles: [['Warehouse Associate', 8, 18, 19.5, 'lever', 2], ['Forklift Operator', 2, 19.5, 21, 'lever', 2], ['Yard Jockey', 1, 21, 23, 'lever', 3]],
      why: ['11 roles in a building that opened in 2024', 'Hiring pace up 40% on last quarter', 'Within 30 mi of 4 candidates you placed and who are free now'],
      contact: ['Simone Achterberg', 'Recruiting Manager', 0.82], first: false
    },
    {
      company: 'Easton Hill Dairy', industry: 'Dairy processing', size: '200-500', city: 'Springfield', state: 'OH', dist: 44, mins: 104, score: 80, search: 's2',
      badges: ['urgent'],
      roles: [['Production Associate, cooler', 4, 18, 20, 'google', 1], ['Sanitation Lead', 1, 21, 24, 'google', 1]],
      why: ['Both posts say "immediate need"', 'Cooler work matches your cold-storage bench', 'Company has never posted with an agency name'],
      contact: ['Bridget Coyle', 'HR Coordinator', 0.8], first: false
    },
    {
      company: 'Northfold Corrugated', industry: 'Packaging', size: '200-500', city: 'Fort Wayne', state: 'IN', dist: 52, mins: 118, score: 80, search: 's3',
      badges: ['many', 'reposted'],
      roles: [['Machine Operator', 6, 18.5, 21, 'adzuna', 4], ['Forklift Operator', 3, 18, 20, 'adzuna', 8]],
      why: ['Forklift role reposted after 8 days', 'Nine roles in a plant of 240', 'Outside your core radius but inside the Indy search'],
      contact: ['Calvin Osei', 'HR Manager', 0.79], first: false
    }
  ];

  // ---------- generated signals ----------
  const NAMES_A = ['Ironwood', 'Lantern Bay', 'Sixmile', 'Greycliff', 'Wrenfield', 'Juniper Row', 'Halverson', 'Brookstone', 'Silver Creek', 'Foxhollow', 'Thistle & Oak', 'Cobalt Ridge', 'Marlow', 'Orchard Lane', 'Stonebridge', 'Caldwell', 'Quarry Hill', 'Ashgrove', 'Bellmont', 'Riverbend', 'Hollis', 'Fairlane', 'Westmark', 'Old Mill', 'Granger', 'Pemberton', 'Sable Point', 'Ottersburg', 'Kittredge', 'Dunmore', 'Larkspur', 'Coldwater', 'Briar Gate', 'Ravenna', 'Tamarack', 'Elmhurst', 'Hatfield'];
  const NAMES_B = [['Pallet Co.', 'Pallets'], ['Beverages', 'Beverage bottling'], ['Auto Components', 'Auto parts'], ['Appliance Parts', 'Appliance parts'], ['Metal Finishing', 'Metal finishing'], ['Textiles', 'Textiles'], ['Cabinetry', 'Cabinet making'], ['Pharma Packaging', 'Pharma packaging'], ['Mattress Co.', 'Mattress manufacturing'], ['Printing', 'Commercial printing'], ['Furniture', 'Furniture'], ['Electronics Assembly', 'Electronics'], ['Tire Recycling', 'Recycling'], ['Cannery', 'Food canning'], ['Battery Recycling', 'Recycling'], ['Signworks', 'Sign manufacturing'], ['Fulfillment', 'E-commerce fulfillment'], ['Bakery Supply', 'Bakery supply'], ['Foods', 'Food manufacturing'], ['Distribution', 'Distribution'], ['Cold Storage', 'Cold storage'], ['Plastics', 'Plastics'], ['Logistics', '3PL warehousing']];
  const PLACES = { s1: [['Columbus', 'OH', 4], ['Groveport', 'OH', 12], ['Obetz', 'OH', 9], ['Grove City', 'OH', 10], ['Etna', 'OH', 19], ['Lockbourne', 'OH', 14]], s2: [['Columbus', 'OH', 5], ['Springfield', 'OH', 46], ['London', 'OH', 28], ['Marysville', 'OH', 31]], s3: [['Indianapolis', 'IN', 3], ['Plainfield', 'IN', 15], ['Greenwood', 'IN', 17], ['Whitestown', 'IN', 22], ['Anderson', 'IN', 39], ['Franklin', 'IN', 25]], s4: [['Dayton', 'OH', 4], ['West Chester', 'OH', 24], ['Fairfield', 'OH', 30], ['Vandalia', 'OH', 11], ['Moraine', 'OH', 8]] };
  const ROLES = { s1: [['Warehouse Associate', 16.5, 19], ['Forklift Operator', 18.5, 21.5], ['Picker / Packer', 16, 18], ['Material Handler', 16.5, 18.5], ['Shipping Clerk', 18, 21]], s2: [['Order Selector', 20, 24], ['Reach Truck Operator', 20, 23], ['Freezer Associate', 19, 22]], s3: [['Machine Operator', 18, 22], ['Assembler', 16.5, 19], ['CNC Operator', 20, 26], ['Quality Inspector', 19, 23], ['Welder', 22, 28]], s4: [['Production Associate', 15.5, 18], ['Sanitation Technician', 16.5, 19], ['Line Lead', 19, 22], ['Packaging Operator', 16, 18.5]] };
  const SHIFTS = ['', ', 1st shift', ', 2nd shift', ', nights', ', weekends'];
  const FIRSTS = ['Alana', 'Brent', 'Carmen', 'Deshawn', 'Elise', 'Farid', 'Gwen', 'Hector', 'Ingrid', 'Jamal', 'Keira', 'Luis', 'Maeve', 'Nate', 'Odile', 'Paulo', 'Quinn', 'Rosa', 'Stefan', 'Tara', 'Uriel', 'Vivian', 'Wes', 'Yara', 'Zane'];
  const LASTS = ['Abernathy', 'Bjornstad', 'Carrow', 'Dasgupta', 'Ellery', 'Fontaine', 'Gutierrez', 'Hollander', 'Iwasaki', 'Jankowski', 'Kowalczyk', 'Lindgren', 'Mbeki', 'Nakamura', 'Okonkwo', 'Pellegrino', 'Quist', 'Rasmussen', 'Szabo', 'Thibodeaux', 'Underhill', 'Varga', 'Whitcombe', 'Yilmaz', 'Zielinski'];
  const TITLES = ['HR Manager', 'HR Generalist', 'Plant Manager', 'Operations Manager', 'Talent Acquisition Specialist', 'HR Business Partner', 'Warehouse Manager', 'People Operations Lead'];
  const SIZES = ['50-200', '200-500', '500-1000', '1000+'];
  const searchCounts = { s1: 18, s2: 7, s3: 14, s4: 8 };
  const handCounts = { s1: 2, s2: 2, s3: 5, s4: 1 };

  function genSignal(i, searchId, score) {
    const nameA = NAMES_A[i % NAMES_A.length];
    let nb = pick(NAMES_B);
    if (searchId === 's2' && rnd() < 0.6) nb = ['Cold Storage', 'Cold storage'];
    const place = pick(PLACES[searchId]);
    const nRoles = score >= 70 ? between(2, 3) : between(1, 2);
    const used = new Set();
    const roles = [];
    for (let r = 0; r < nRoles; r++) {
      let ro = pick(ROLES[searchId]);
      while (used.has(ro[0])) ro = pick(ROLES[searchId]);
      used.add(ro[0]);
      const adj = (rnd() - 0.5) * 1.5;
      roles.push([ro[0] + pick(SHIFTS), between(1, score >= 70 ? 6 : 3), +(ro[1] + adj).toFixed(1), +(ro[2] + adj).toFixed(1), pick(['google', 'adzuna', 'greenhouse', 'lever', 'careers']), between(1, 12)]);
    }
    const total = roles.reduce((s, r) => s + r[1], 0);
    const badges = [];
    if (total >= 8) badges.push('many');
    if (rnd() < (score >= 70 ? 0.4 : 0.15)) badges.push(rnd() < 0.5 ? 'urgent' : 'reposted');
    const first = rnd() < 0.18;
    if (first) badges.push('first'); else if (rnd() < 0.3) badges.push('repeat');
    const why = [];
    why.push(total >= 8 ? `${total} open roles across ${roles.length} posts this week` : `${total} open role${total > 1 ? 's' : ''} posted in the last ${roles[0][5]} days`);
    if (badges.includes('reposted')) why.push(`${roles[0][0].split(',')[0]} reposted after ${between(7, 21)} days unfilled`);
    if (badges.includes('urgent')) why.push('Post asks for an immediate start');
    if (first) why.push(`First postings from this company in ${between(9, 20)} months`);
    if (badges.includes('repeat')) why.push(`Repeat poster: ${between(3, 7)} batches this year`);
    if (score < 60) why.push(place[2] > 30 ? `${place[2]} mi out, at the edge of the search radius` : 'Pay is above market, so they may fill without help');
    else why.push(`${place[2]} mi from your nearest active placement`);
    const cf = pick(FIRSTS), cl = pick(LASTS);
    return {
      company: `${nameA} ${nb[0]}`, industry: nb[1], size: pick(SIZES), city: place[0], state: place[1], dist: place[2],
      mins: 0, score, search: searchId, badges, roles, why, contact: [`${cf} ${cl}`, pick(TITLES), +(0.62 + rnd() * 0.3).toFixed(2)], first
    };
  }

  // score plan: 12 hot (>=80), 20 warm, 15 cold = 47
  const genScores = [79, 78, 77, 76, 75, 74, 73, 72, 71, 70, 69, 68, 67, 66, 65, 64, 63, 62, 61, 60, 81, 80, 58, 56, 55, 53, 51, 49, 47, 46, 44, 42, 40, 38, 35, 31, 27];
  const genSearch = [];
  for (const s of ['s1', 's2', 's3', 's4']) for (let k = 0; k < searchCounts[s] - handCounts[s]; k++) genSearch.push(s);
  // spread searches across scores
  const shuffled = genSearch.map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const gen = genScores.map((sc, i) => genSignal(i, shuffled[i], sc));

  const all = hand.concat(gen);
  // run happened 6:00 AM; signals timestamped between 5:00 and 6:00 (minutes before run) and posts age in days
  const SIGNALS = all.map((s, i) => {
    const [cn, ct, conf] = s.contact;
    const first = cn.split(' ')[0];
    const domain = slug(s.company.replace(/ (Co\.|Inc\.)$/, '')) + '.example';
    const roles = s.roles.map((r, j) => ({ id: `r${i}-${j}`, title: r[0], count: r[1], payMin: r[2], payMax: r[3], source: r[4], days: r[5] }));
    const totalRoles = roles.reduce((a, r) => a + r.count, 0);
    return {
      id: 'sig' + (i + 1), company: s.company, industry: s.industry, size: s.size, city: s.city, state: s.state, dist: s.dist,
      minutesAgo: s.mins || between(120, 900), score: s.score, search: s.search, badges: s.badges, roles, totalRoles,
      why: s.why, isNew: i < 47, seen: false, first: s.first,
      contact: { name: cn, first, title: ct, email: `${first.toLowerCase()}.${cn.split(' ').slice(-1)[0].toLowerCase().replace(/[^a-z]/g, '')}@${domain}`, phone: `(${s.state === 'IN' ? 317 : 614}) 555-01${String(10 + (i * 7) % 89).padStart(2, '0')}`, verified: conf >= 0.8, confidence: conf }
    };
  });

  // ---------- prospects board ----------
  const PROSPECTS = [
    { id: 'p1', company: 'Ridgeway Bottling', city: 'Hilliard, OH', stage: 'new', roles: 6, owner: 'u1', touched: 'Added today', score: 78 },
    { id: 'p2', company: 'Lindell Brake Systems', city: 'Anderson, IN', stage: 'new', roles: 4, owner: 'u4', touched: 'Added yesterday', score: 74 },
    { id: 'p3', company: 'Saltmarsh Snacks', city: 'Dayton, OH', stage: 'new', roles: 9, owner: 'u2', touched: 'Added Mon', score: 82 },
    { id: 'p4', company: 'Fennimore Freight Services', city: 'Etna, OH', stage: 'contacted', roles: 12, owner: 'u1', touched: 'Emailed 2d ago', score: 88 },
    { id: 'p5', company: 'Glenhaven Candle Works', city: 'Lancaster, OH', stage: 'contacted', roles: 5, owner: 'u4', touched: 'Called Fri', score: 71 },
    { id: 'p6', company: 'Whitlock Industrial Coatings', city: 'Whitestown, IN', stage: 'contacted', roles: 3, owner: 'u1', touched: 'LinkedIn note 3d ago', score: 69 },
    { id: 'p7', company: 'Corbin & Pratt Millwork', city: 'Franklin, IN', stage: 'meeting', roles: 7, owner: 'u1', touched: 'Meeting Thu 10:30', score: 85 },
    { id: 'p8', company: 'Highmeadow Pet Foods', city: 'London, OH', stage: 'meeting', roles: 10, owner: 'u4', touched: 'Site walk Wed 2:00', score: 90 },
    { id: 'p9', company: 'Brassfield Hydraulics', city: 'Greenwood, IN', stage: 'won', roles: 4, owner: 'u1', touched: 'Won Dec 12', score: 87, converted: true }
  ];

  // ---------- candidates ----------
  const CAND_FIRST = ['Andre', 'Bianca', 'Cole', 'Dalia', 'Emeka', 'Fiona', 'Gabriel', 'Hana', 'Isaiah', 'Jolene', 'Kofi', 'Leticia', 'Malik', 'Nadia', 'Oscar', 'Paige', 'Rafael', 'Shanice', 'Trevor', 'Ursula', 'Victor', 'Whitney', 'Xavier', 'Yesenia', 'Zachary', 'Amara', 'Bryce', 'Celeste', 'Dmitri', 'Esperanza', 'Felix', 'Grace', 'Hugo', 'Imani', 'Jonah', 'Kalani', 'Lorenzo', 'Mirela', 'Nolan', 'Ophelia', 'Pedro', 'Rania'];
  const CAND_LAST = ['Washington', 'Moreno', 'Fitzgerald', 'Haddad', 'Eze', 'McAllister', 'Santos', 'Kimura', 'Grant', 'Pruitt', 'Mensah', 'Delgado', 'Robinson', 'Petrova', 'Ibarra', 'Sutton', 'Quintero', 'Jefferson', 'Doyle', 'Brandt', 'Nguyen', 'Caldwell', 'Ruiz', 'Archuleta', 'Hoffman', 'Obi', 'Lambert', 'Duval', 'Volkov', 'Rios', 'Becker', 'Liang', 'Marchetti', 'Okafor', 'Stein', 'Kahale', 'Bianchi', 'Popescu', 'Garrity', 'Shaw', 'Alvarez', 'Saleh'];
  const C_ROLES = [['Forklift Operator', ['Sit-down forklift', 'Reach truck', 'RF scanning', 'Inventory counts', 'OSHA 10']], ['Machine Operator', ['Press operation', 'Lockout/tagout', 'SPC charts', 'Blueprint reading', 'Changeovers']], ['Warehouse Associate', ['Pick and pack', 'RF scanning', 'Shipping docs', 'Pallet jack', 'Cycle counts']], ['CNC Operator', ['Haas mills', 'G-code edits', 'Calipers & micrometers', 'First-article inspection', 'Setups']], ['Quality Inspector', ['Visual inspection', 'CMM basics', 'ISO 9001', 'Non-conformance reports', 'Gauging']], ['Production Associate', ['GMP', 'Line packing', 'Food safety', 'Labeling', 'Sanitation']], ['Order Selector', ['Voice picking', 'Freezer work', 'Electric pallet jack', 'Load building', 'Rate 110%+']], ['Maintenance Technician', ['PLC troubleshooting', 'Hydraulics', 'Preventive maintenance', 'Welding', '480V electrical']]];
  const C_STAGES = ['applied', 'screened', 'submitted', 'interview', 'offer', 'placed'];
  const C_PLAN = [12, 9, 7, 6, 4, 4];
  const C_CITIES = ['Columbus, OH', 'Groveport, OH', 'Grove City, OH', 'Indianapolis, IN', 'Plainfield, IN', 'Greenwood, IN', 'Dayton, OH', 'Springfield, OH'];
  const C_SOURCES = ['Indeed', 'Referral', 'Walk-in', 'Facebook job post', 'Career site', 'Re-engaged (past placement)'];
  const EMPLOYERS = ['Ridgeline Cold Storage', 'Harmon Freight Lines', 'Quarry Hill Plastics', 'Bellmont Foods', 'Ashgrove Fulfillment', 'Riverbend Auto Parts', 'Westmark Distribution', 'Granger Metalworks'];
  const CANDIDATES = [];
  let ci = 0;
  C_PLAN.forEach((n, si) => {
    for (let k = 0; k < n; k++) {
      const [role, skills] = C_ROLES[(ci * 5 + si) % C_ROLES.length];
      const name = CAND_FIRST[ci] + ' ' + CAND_LAST[ci];
      const years = between(1, 14);
      const exp = [];
      let y = 2026;
      for (let e = 0; e < Math.min(3, 1 + Math.floor(years / 4)); e++) {
        const span = between(1, 4);
        exp.push({ title: e === 0 ? role : pick(C_ROLES)[0], company: pick(EMPLOYERS), from: y - span, to: e === 0 ? 'now' : y });
        y -= span;
      }
      CANDIDATES.push({
        id: 'c' + (ci + 1), name, role, city: pick(C_CITIES), stage: C_STAGES[si], days: between(0, 9), years,
        pay: between(17, 26), avail: pick(['Now', 'Now', '1 week', '2 weeks', 'Nights only', 'Weekends']), source: pick(C_SOURCES),
        rating: between(3, 5), skills: skills.slice().sort(() => rnd() - 0.5).map((s) => ({ name: s, conf: +(0.72 + rnd() * 0.27).toFixed(2) })),
        certs: [pick(['OSHA 10', 'Forklift certified (2025)', 'ServSafe', 'First aid / CPR', 'OSHA 30']), ...(rnd() < 0.5 ? [pick(['Reach truck certified', 'Lean Six Sigma Yellow Belt', 'HAZMAT awareness'])] : [])],
        exp, hue: (ci * 47) % 360, job: null
      });
      ci++;
    }
  });

  // ---------- jobs and clients ----------
  const CLIENTS = [
    { id: 'cl1', name: 'Ridgeline Cold Storage', city: 'Groveport, OH', industry: 'Cold storage', since: 2021, owner: 'u4', health: 'strong', fillRate: 0.91, spend: 'Tier A' },
    { id: 'cl2', name: 'Harmon Freight Lines', city: 'Columbus, OH', industry: 'Freight & cross-dock', since: 2022, owner: 'u4', health: 'strong', fillRate: 0.88, spend: 'Tier A' },
    { id: 'cl3', name: 'Quarry Hill Plastics', city: 'Plainfield, IN', industry: 'Injection molding', since: 2023, owner: 'u1', health: 'steady', fillRate: 0.79, spend: 'Tier B' },
    { id: 'cl4', name: 'Bellmont Foods', city: 'Dayton, OH', industry: 'Food manufacturing', since: 2020, owner: 'u2', health: 'strong', fillRate: 0.86, spend: 'Tier A' },
    { id: 'cl5', name: 'Ashgrove Fulfillment', city: 'Etna, OH', industry: 'E-commerce fulfillment', since: 2024, owner: 'u1', health: 'watch', fillRate: 0.64, spend: 'Tier B' },
    { id: 'cl6', name: 'Riverbend Auto Parts', city: 'Greenwood, IN', industry: 'Auto parts', since: 2022, owner: 'u4', health: 'steady', fillRate: 0.81, spend: 'Tier B' },
    { id: 'cl7', name: 'Westmark Distribution', city: 'Whitestown, IN', industry: 'Distribution', since: 2025, owner: 'u1', health: 'steady', fillRate: 0.77, spend: 'Tier C' },
    { id: 'cl8', name: 'Granger Metalworks', city: 'Springfield, OH', industry: 'Metal fabrication', since: 2023, owner: 'u2', health: 'watch', fillRate: 0.58, spend: 'Tier C' },
    { id: 'cl9', name: 'Brassfield Hydraulics', city: 'Greenwood, IN', industry: 'Hydraulics', since: 2026, owner: 'u1', health: 'new', fillRate: 0.5, spend: 'Tier C' }
  ];
  const JOBS = [
    ['Forklift Operator, 2nd shift', 'cl1', 6, 4, 19.5, 'open', 4, 'u2'], ['Order Selector, freezer', 'cl1', 10, 7, 21.5, 'open', 9, 'u3'],
    ['Dock Worker', 'cl2', 8, 8, 18.5, 'filled', 15, 'u2'], ['Yard Jockey', 'cl2', 2, 1, 21, 'open', 3, 'u5'],
    ['Machine Operator, 3rd shift', 'cl3', 5, 2, 19, 'open', 12, 'u3'], ['Quality Inspector', 'cl3', 2, 0, 21.5, 'open', 2, 'u3'],
    ['Production Associate', 'cl4', 14, 11, 17.25, 'open', 6, 'u5'], ['Sanitation Technician, nights', 'cl4', 4, 4, 18, 'filled', 20, 'u5'],
    ['Warehouse Associate, peak', 'cl5', 20, 9, 17.5, 'open', 8, 'u2'], ['Inventory Clerk', 'cl5', 2, 0, 18.5, 'hold', 19, 'u2'],
    ['Assembler', 'cl6', 6, 5, 18, 'open', 5, 'u3'], ['CNC Operator', 'cl6', 2, 1, 24, 'open', 11, 'u3'],
    ['Picker / Packer', 'cl7', 12, 6, 17, 'open', 7, 'u5'], ['Shipping Clerk', 'cl7', 1, 1, 19.5, 'filled', 9, 'u5'],
    ['Welder, MIG', 'cl8', 3, 1, 25, 'open', 14, 'u2'], ['Maintenance Technician', 'cl8', 1, 0, 31, 'hold', 22, 'u2'],
    ['Hydraulic Assembler', 'cl9', 3, 1, 20.5, 'open', 6, 'u3'], ['Test Bench Technician', 'cl9', 1, 0, 23, 'open', 6, 'u3']
  ].map((j, i) => ({ id: 'j' + (i + 1), no: 2001 + i, title: j[0], client: j[1], openings: j[2], filled: j[3], pay: j[4], bill: +(j[4] * 1.42).toFixed(2), status: j[5], age: j[6], owner: j[7] }));

  // link some candidates to jobs
  CANDIDATES.forEach((c, i) => { if (c.stage !== 'applied') c.job = JOBS[(i * 3) % JOBS.length].id; });

  // ---------- dashboard series (12 weeks, ending this week) ----------
  const WEEKS = ['Sep 29', 'Oct 6', 'Oct 13', 'Oct 20', 'Oct 27', 'Nov 3', 'Nov 10', 'Nov 17', 'Nov 24', 'Dec 1', 'Dec 8', 'Dec 15'];
  const PLACEMENTS = { industrial: [5, 6, 4, 7, 7, 6, 8, 7, 9, 8, 10, 8], trades: [1, 1, 2, 1, 2, 2, 2, 3, 2, 3, 2, 3] };
  const TTF = [12.8, 12.1, 12.4, 11.6, 11.2, 11.5, 10.7, 10.3, 10.1, 9.8, 9.6, 9.4];
  const OPEN_JOBS = [30, 33, 31, 35, 36, 38, 37, 40, 39, 42, 40, 41];

  window.FS = { AGENCY, TEAM, SEARCHES, SOURCES, SIGNALS, PROSPECTS, CANDIDATES, C_STAGES, CLIENTS, JOBS, WEEKS, PLACEMENTS, TTF, OPEN_JOBS };
})();
