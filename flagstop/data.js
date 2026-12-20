/* Flagstop demo data: a construction staffing agency. Every company, person, number and email here is fictional. */
(function () {
  'use strict';
  // deterministic random so screenshots and demos repeat
  let seed = 20261220;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');

  const AGENCY = { name: 'Ridgebeam Trade Staffing', niche: 'Commercial construction trades', region: 'Central Ohio and Indianapolis' };
  const TEAM = [
    { id: 'u1', name: 'Dana Reyes', role: 'Business development lead', hue: 214 },
    { id: 'u2', name: 'Marcus Hale', role: 'Senior trades recruiter', hue: 152 },
    { id: 'u3', name: 'Priya Natarajan', role: 'Trades recruiter', hue: 28 },
    { id: 'u4', name: 'Tom Becker', role: 'Account manager', hue: 268 },
    { id: 'u5', name: 'Lena Ortiz', role: 'Trades recruiter', hue: 340 }
  ];

  const SEARCHES = [
    { id: 's1', name: 'Electrical + mechanical, Columbus', keywords: ['journeyman electrician', 'apprentice electrician', 'plumber', 'HVAC technician'], excludes: ['residential service', 'sales'], locations: ['Columbus, OH', 'Groveport, OH'], radius: 35, sizes: ['50-200', '200-500', '500-1000'], payMin: 24, payMax: 44, sources: ['google', 'adzuna', 'ats'], schedule: 'Daily 6:00 AM', notify: ['email', 'digest'], assignee: 'u1' },
    { id: 's2', name: 'Heavy civil + concrete, Central Ohio', keywords: ['heavy equipment operator', 'concrete finisher', 'construction laborer', 'CDL Class A'], excludes: ['dispatcher'], locations: ['Columbus, OH', 'Springfield, OH'], radius: 60, sizes: ['200-500', '500-1000', '1000+'], payMin: 20, payMax: 40, sources: ['google', 'ats'], schedule: 'Daily 6:00 AM', notify: ['email'], assignee: 'u4' },
    { id: 's3', name: 'Commercial GCs + steel, Indy metro', keywords: ['carpenter', 'ironworker', 'drywall finisher', 'site superintendent'], excludes: ['remote', 'estimator'], locations: ['Indianapolis, IN', 'Plainfield, IN'], radius: 40, sizes: ['50-200', '200-500'], payMin: 24, payMax: 48, sources: ['google', 'adzuna', 'ats'], schedule: 'Daily 6:00 AM', notify: ['email', 'slack'], assignee: 'u1' },
    { id: 's4', name: 'Roofing + concrete, Dayton', keywords: ['roofer', 'concrete finisher', 'sheet metal worker', 'construction laborer'], excludes: ['sales', 'inspector'], locations: ['Dayton, OH', 'West Chester, OH'], radius: 45, sizes: ['50-200', '200-500', '500-1000'], payMin: 20, payMax: 36, sources: ['google', 'adzuna'], schedule: 'Weekdays 6:00 AM', notify: ['digest'], assignee: 'u2' }
  ];

  const SOURCES = { google: 'Google Jobs', adzuna: 'Adzuna', greenhouse: 'Greenhouse', lever: 'Lever', careers: 'Careers page' };

  // ---------- hand-authored lead signals (the ones a demo opens first) ----------
  const hand = [
    {
      company: 'Granite Ridge Builders', industry: 'Commercial general contractor', size: '200-500', city: 'Groveport', state: 'OH', dist: 11, mins: 22, score: 94, search: 's1',
      badges: ['many', 'urgent', 'reposted'],
      roles: [['Journeyman Electrician, hospital', 4, 36, 42, 'greenhouse', 2], ['Apprentice Electrician, hospital', 5, 22, 26, 'google', 1], ['Plumber, commercial', 1, 34, 40, 'greenhouse', 6], ['Safety Officer, OSHA 30', 2, 30, 34, 'adzuna', 3]],
      why: ['Awarded a $14M hospital expansion in Groveport: 3 crews posted in 5 days', 'Journeyman electrician reposted twice in 3 weeks: they are short on licensed hands', 'Prevailing wage project, so your rates clear easily', '11 mi from your crews on the Obetz data center job'],
      contact: ['Marisol Brandt', 'HR Manager', 0.97], first: false
    },
    {
      company: 'Copperline Electric', industry: 'Electrical contractor', size: '500-1000', city: 'Columbus', state: 'OH', dist: 6, mins: 34, score: 91, search: 's1',
      badges: ['many', 'repeat'],
      roles: [['Apprentice Electrician, data center', 15, 22, 27, 'lever', 1], ['Journeyman Electrician, data center', 3, 38, 44, 'lever', 2], ['Electrical Foreman', 1, 44, 48, 'careers', 4]],
      why: ['19 openings for a hyperscale data center fit-out, the largest batch in your territory', 'Posts every 4 to 6 weeks: a repeat poster with steady project work', 'Non-union shop that has used agency labor before', 'No agency named in any post'],
      contact: ['Derek Mullins', 'Field Operations Manager', 0.94], first: false
    },
    {
      company: 'Tallgrass Structural', industry: 'Structural steel erector', size: '200-500', city: 'Plainfield', state: 'IN', dist: 14, mins: 41, score: 88, search: 's3',
      badges: ['first', 'urgent'],
      roles: [['Ironworker, structural', 6, 30, 36, 'google', 1], ['Welder, AWS D1.1', 2, 28, 34, 'adzuna', 2], ['Crane Operator, NCCCO', 1, 38, 45, 'google', 2]],
      why: ['First postings in 14 months: won the steel package on a 600,000 sq ft industrial building', 'Nine roles in two days, all on one job site', 'Union scale posted and crews needed by mid-January', 'Company size 200 to 500 matches your best five accounts'],
      contact: ['Renée Castellano', 'Project Manager', 0.92], first: true
    },
    {
      company: 'Ambergate Civil', industry: 'Heavy civil contractor', size: '1000+', city: 'Obetz', state: 'OH', dist: 9, mins: 52, score: 86, search: 's2',
      badges: ['many', 'reposted'],
      roles: [['Heavy Equipment Operator, highway', 8, 32, 38, 'greenhouse', 3], ['CDL Class A Driver, dump truck', 3, 28, 32, 'greenhouse', 9]],
      why: ['Excavator operator reposted three times since October', 'I-270 interchange highway project, state prevailing wage', 'Pay is 7% above market and still unfilled: a people problem, not a rate problem', 'Ridgeline Concrete (your client) is 4 mi away'],
      contact: ['Garrett Lindqvist', 'Talent Acquisition Partner', 0.9], first: false
    },
    {
      company: 'Meridian Mechanical', industry: 'Mechanical contractor', size: '50-200', city: 'Greenwood', state: 'IN', dist: 18, mins: 63, score: 84, search: 's3',
      badges: ['urgent'],
      roles: [['HVAC Technician, school project', 3, 30, 36, 'google', 1], ['Pipefitter, school project', 4, 32, 38, 'adzuna', 1]],
      why: ['"Start this week" in both posts', 'A school renovation that must finish before August', 'Seven roles at a 120-person shop is a 6% headcount jump'],
      contact: ['Owen Takahashi', 'Operations Director', 0.88], first: false
    },
    {
      company: 'Pinecrest Concrete', industry: 'Concrete contractor', size: '200-500', city: 'West Chester', state: 'OH', dist: 21, mins: 75, score: 83, search: 's4',
      badges: ['many', 'first'],
      roles: [['Concrete Finisher, commercial', 10, 24, 30, 'google', 2], ['Form Carpenter', 2, 26, 32, 'adzuna', 2], ['Construction Laborer', 2, 20, 24, 'google', 4]],
      why: ['First time hiring since winning a tilt-up industrial building slab package in November', '14 roles across three posts, all hourly', 'Finisher pay is $1.50 under market: sourcing help will land'],
      contact: ['Tasha Whitford', 'Office Manager', 0.86], first: true
    },
    {
      company: 'Bluestem Roofing', industry: 'Commercial roofing', size: '200-500', city: 'Lima', state: 'OH', dist: 38, mins: 88, score: 82, search: 's4',
      badges: ['reposted', 'repeat'],
      roles: [['Commercial Roofer, TPO', 5, 24, 30, 'adzuna', 5], ['Roofing Laborer', 2, 19, 22, 'google', 5]],
      why: ['Storm season roofing demand: hail claims across Allen County', 'Roofer reposted every month since August', 'Repeat poster: 6 batches this year'],
      contact: ['Hal Prentiss', 'Owner', 0.83], first: false
    },
    {
      company: 'Kessler & Vane Builders', industry: 'Commercial general contractor', size: '500-1000', city: 'Lebanon', state: 'IN', dist: 27, mins: 96, score: 81, search: 's3',
      badges: ['many'],
      roles: [['Carpenter, school addition', 8, 27, 33, 'lever', 2], ['Drywall Finisher', 2, 25, 30, 'lever', 2], ['Site Superintendent', 1, 95000, 115000, 'lever', 3]],
      why: ['11 roles for a three-storey school addition opening fall 2027', 'Hiring pace up 40% on last quarter', 'Within 30 mi of 4 carpenters you placed who are free now'],
      contact: ['Simone Achterberg', 'Recruiting Manager', 0.82], first: false
    },
    {
      company: 'Easton Hill Electric', industry: 'Electrical contractor', size: '200-500', city: 'Springfield', state: 'OH', dist: 44, mins: 104, score: 80, search: 's1',
      badges: ['urgent'],
      roles: [['Apprentice Electrician, school project', 4, 21, 25, 'google', 1], ['Journeyman Electrician', 1, 36, 41, 'google', 1]],
      why: ['Both posts say "immediate need" for a school project', 'Ohio journeyman licence required: your registry-checked bench fits', 'Company has never posted with an agency name'],
      contact: ['Bridget Coyle', 'HR Coordinator', 0.8], first: false
    },
    {
      company: 'Northfold Drywall & Interiors', industry: 'Interiors contractor', size: '200-500', city: 'Fort Wayne', state: 'IN', dist: 52, mins: 118, score: 80, search: 's3',
      badges: ['many', 'reposted'],
      roles: [['Drywall Finisher, medical office', 6, 25, 30, 'adzuna', 4], ['Metal Stud Framer', 3, 25, 31, 'adzuna', 8]],
      why: ['Framer role reposted after 8 days', 'Nine roles for a medical office build-out', 'Outside your core radius but inside the Indy search'],
      contact: ['Calvin Osei', 'HR Manager', 0.79], first: false
    }
  ];

  // ---------- generated signals ----------
  const NAMES_A = ['Ironwood', 'Lantern Bay', 'Sixmile', 'Greycliff', 'Wrenfield', 'Juniper Row', 'Halverson', 'Brookstone', 'Silver Creek', 'Foxhollow', 'Thistle & Oak', 'Cobalt Ridge', 'Marlow', 'Orchard Lane', 'Stonebridge', 'Caldwell', 'Quarry Hill', 'Ashgrove', 'Bellmont', 'Riverbend', 'Hollis', 'Fairlane', 'Westmark', 'Old Mill', 'Granger', 'Pemberton', 'Sable Point', 'Ottersburg', 'Kittredge', 'Dunmore', 'Larkspur', 'Coldwater', 'Briar Gate', 'Ravenna', 'Tamarack', 'Elmhurst', 'Hatfield'];
  const NAMES_B = {
    s1: [['Electric', 'Electrical contractor'], ['Mechanical', 'Mechanical contractor'], ['Plumbing & Heating', 'Plumbing contractor'], ['HVAC Services', 'HVAC contractor'], ['Fire Protection', 'Fire protection']],
    s2: [['Excavating', 'Site work'], ['Civil', 'Heavy civil contractor'], ['Paving', 'Paving contractor'], ['Concrete', 'Concrete contractor'], ['Demolition', 'Demolition contractor']],
    s3: [['Builders', 'Commercial general contractor'], ['Construction Group', 'Commercial general contractor'], ['Steel Erectors', 'Structural steel erector'], ['Drywall & Interiors', 'Interiors contractor'], ['Masonry', 'Masonry contractor'], ['Glass & Glazing', 'Glazing contractor']],
    s4: [['Roofing', 'Commercial roofing'], ['Exteriors', 'Roofing and siding'], ['Concrete', 'Concrete contractor'], ['Restoration', 'Storm restoration'], ['Sheet Metal', 'Sheet metal contractor']]
  };
  const PLACES = { s1: [['Columbus', 'OH', 4], ['Groveport', 'OH', 12], ['Obetz', 'OH', 9], ['Grove City', 'OH', 10], ['Etna', 'OH', 19], ['Lockbourne', 'OH', 14]], s2: [['Columbus', 'OH', 5], ['Springfield', 'OH', 46], ['London', 'OH', 28], ['Marysville', 'OH', 31]], s3: [['Indianapolis', 'IN', 3], ['Plainfield', 'IN', 15], ['Greenwood', 'IN', 17], ['Whitestown', 'IN', 22], ['Anderson', 'IN', 39], ['Franklin', 'IN', 25]], s4: [['Dayton', 'OH', 4], ['West Chester', 'OH', 24], ['Fairfield', 'OH', 30], ['Vandalia', 'OH', 11], ['Moraine', 'OH', 8]] };
  const ROLES = {
    s1: [['Journeyman Electrician', 34, 42], ['Apprentice Electrician', 21, 26], ['Plumber', 32, 40], ['HVAC Technician', 28, 36], ['Pipefitter', 31, 38], ['Sprinkler Fitter', 30, 37]],
    s2: [['Heavy Equipment Operator', 30, 38], ['Concrete Finisher', 24, 30], ['Construction Laborer', 19, 24], ['CDL Class A Driver', 27, 32], ['Crane Operator', 36, 45]],
    s3: [['Carpenter', 26, 33], ['Ironworker', 29, 36], ['Drywall Finisher', 24, 30], ['Welder', 27, 34], ['Project Engineer', 38, 46], ['Safety Officer', 30, 36]],
    s4: [['Roofer', 23, 30], ['Roofing Laborer', 19, 22], ['Concrete Finisher', 24, 30], ['Sheet Metal Worker', 26, 32]]
  };
  const PROJECTS = ['', ', commercial', ', data center', ', school project', ', highway', ', residential', ', hospital'];
  const PROJECT_WORD = { '': 'commercial', ', commercial': 'commercial', ', data center': 'data center', ', school project': 'school', ', highway': 'highway', ', residential': 'residential', ', hospital': 'hospital' };
  const FIRSTS = ['Alana', 'Brent', 'Carmen', 'Deshawn', 'Elise', 'Farid', 'Gwen', 'Hector', 'Ingrid', 'Jamal', 'Keira', 'Luis', 'Maeve', 'Nate', 'Odile', 'Paulo', 'Quinn', 'Rosa', 'Stefan', 'Tara', 'Uriel', 'Vivian', 'Wes', 'Yara', 'Zane'];
  const LASTS = ['Abernathy', 'Bjornstad', 'Carrow', 'Dasgupta', 'Ellery', 'Fontaine', 'Gutierrez', 'Hollander', 'Iwasaki', 'Jankowski', 'Kowalczyk', 'Lindgren', 'Mbeki', 'Nakamura', 'Okonkwo', 'Pellegrino', 'Quist', 'Rasmussen', 'Szabo', 'Thibodeaux', 'Underhill', 'Varga', 'Whitcombe', 'Yilmaz', 'Zielinski'];
  const TITLES = ['HR Manager', 'Project Manager', 'General Superintendent', 'Operations Manager', 'Field Operations Manager', 'Owner', 'Office Manager', 'Safety Director'];
  const SIZES = ['50-200', '200-500', '500-1000', '1000+'];
  const searchCounts = { s1: 18, s2: 7, s3: 14, s4: 8 };
  const handCounts = { s1: 3, s2: 1, s3: 4, s4: 2 };

  function genSignal(i, searchId, score) {
    const nameA = NAMES_A[i % NAMES_A.length];
    const nb = pick(NAMES_B[searchId]);
    const place = pick(PLACES[searchId]);
    const nRoles = score >= 70 ? between(2, 3) : between(1, 2);
    const used = new Set();
    const roles = [];
    const proj = pick(PROJECTS);
    for (let r = 0; r < nRoles; r++) {
      let ro = pick(ROLES[searchId]);
      while (used.has(ro[0])) ro = pick(ROLES[searchId]);
      used.add(ro[0]);
      const adj = (rnd() - 0.5) * 2;
      roles.push([ro[0] + (r === 0 ? proj : ''), between(1, score >= 70 ? 6 : 3), +(ro[1] + adj).toFixed(1), +(ro[2] + adj).toFixed(1), pick(['google', 'adzuna', 'greenhouse', 'lever', 'careers']), between(1, 12)]);
    }
    const total = roles.reduce((s, r) => s + r[1], 0);
    const badges = [];
    if (total >= 8) badges.push('many');
    if (rnd() < (score >= 70 ? 0.4 : 0.15)) badges.push(rnd() < 0.5 ? 'urgent' : 'reposted');
    const first = rnd() < 0.18;
    if (first) badges.push('first'); else if (rnd() < 0.3) badges.push('repeat');
    const project = PROJECT_WORD[proj];
    const why = [];
    why.push(total >= 8 ? `${total} open roles across ${roles.length} posts for a ${project} project` : `${total} open role${total > 1 ? 's' : ''} for a ${project} job, posted in the last ${roles[0][5]} days`);
    if (badges.includes('reposted')) why.push(`${roles[0][0].split(',')[0]} reposted after ${between(7, 21)} days unfilled`);
    if (badges.includes('urgent')) why.push('Post asks for crews on site Monday');
    if (first) why.push(`First postings from this company in ${between(9, 20)} months`);
    if (badges.includes('repeat')) why.push(`Repeat poster: ${between(3, 7)} batches this year`);
    if (rnd() < 0.5) why.push(pick(['Prevailing wage project', 'Union shop, open to referrals', 'Non-union, open to agency labor', 'Storm season demand in the area']));
    if (score < 60) why.push(place[2] > 30 ? `${place[2]} mi out, at the edge of the search radius` : 'Pay is above market, so they may fill without help');
    else why.push(`${place[2]} mi from your nearest active crew`);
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
  const shuffled = genSearch.map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const gen = genScores.map((sc, i) => genSignal(i, shuffled[i], sc));

  const all = hand.concat(gen);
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
      contact: { name: cn, first, title: ct, email: `${first.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}.${cn.split(' ').slice(-1)[0].toLowerCase().replace(/[^a-z]/g, '')}@${domain}`, phone: `(${s.state === 'IN' ? 317 : 614}) 555-01${String(10 + (i * 7) % 89).padStart(2, '0')}`, verified: conf >= 0.8, confidence: conf }
    };
  });

  // ---------- prospects board ----------
  const PROSPECTS = [
    { id: 'p1', company: 'Ridgeway Electric', city: 'Hilliard, OH', stage: 'new', roles: 6, owner: 'u1', touched: 'Added today', score: 78 },
    { id: 'p2', company: 'Lindell Steel Erectors', city: 'Anderson, IN', stage: 'new', roles: 4, owner: 'u4', touched: 'Added yesterday', score: 74 },
    { id: 'p3', company: 'Saltmarsh Concrete', city: 'Dayton, OH', stage: 'new', roles: 9, owner: 'u2', touched: 'Added Mon', score: 82 },
    { id: 'p4', company: 'Fennimore Excavating', city: 'Etna, OH', stage: 'contacted', roles: 12, owner: 'u1', touched: 'Emailed 2d ago', score: 88 },
    { id: 'p5', company: 'Glenhaven Roofing', city: 'Lancaster, OH', stage: 'contacted', roles: 5, owner: 'u4', touched: 'Called Fri', score: 71 },
    { id: 'p6', company: 'Whitlock Mechanical', city: 'Whitestown, IN', stage: 'contacted', roles: 3, owner: 'u1', touched: 'LinkedIn note 3d ago', score: 69 },
    { id: 'p7', company: 'Corbin & Pratt Builders', city: 'Franklin, IN', stage: 'meeting', roles: 7, owner: 'u1', touched: 'Meeting Thu 10:30', score: 85 },
    { id: 'p8', company: 'Highmeadow Construction Group', city: 'London, OH', stage: 'meeting', roles: 10, owner: 'u4', touched: 'Job site walk Wed 2:00', score: 90 },
    { id: 'p9', company: 'Brassfield Fire Protection', city: 'Greenwood, IN', stage: 'won', roles: 4, owner: 'u1', touched: 'Won Dec 12', score: 87, converted: true }
  ];

  // ---------- candidates (pipeline) ----------
  const CAND_FIRST = ['Andre', 'Bianca', 'Cole', 'Dalia', 'Emeka', 'Fiona', 'Gabriel', 'Hana', 'Isaiah', 'Jolene', 'Kofi', 'Leticia', 'Malik', 'Nadia', 'Oscar', 'Paige', 'Rafael', 'Shanice', 'Trevor', 'Ursula', 'Victor', 'Whitney', 'Xavier', 'Yesenia', 'Zachary', 'Amara', 'Bryce', 'Celeste', 'Dmitri', 'Esperanza', 'Felix', 'Grace', 'Hugo', 'Imani', 'Jonah', 'Kalani', 'Lorenzo', 'Mirela', 'Nolan', 'Ophelia', 'Pedro', 'Rania'];
  const CAND_LAST = ['Washington', 'Moreno', 'Fitzgerald', 'Haddad', 'Eze', 'McAllister', 'Santos', 'Kimura', 'Grant', 'Pruitt', 'Mensah', 'Delgado', 'Robinson', 'Petrova', 'Ibarra', 'Sutton', 'Quintero', 'Jefferson', 'Doyle', 'Brandt', 'Nguyen', 'Caldwell', 'Ruiz', 'Archuleta', 'Hoffman', 'Obi', 'Lambert', 'Duval', 'Volkov', 'Rios', 'Becker', 'Liang', 'Marchetti', 'Okafor', 'Stein', 'Kahale', 'Bianchi', 'Popescu', 'Garrity', 'Shaw', 'Alvarez', 'Saleh'];
  const C_ROLES = [
    ['Journeyman Electrician', ['Conduit bending', 'Commercial wiring', 'Blueprint reading', 'Panel terminations', 'NEC code']],
    ['Carpenter', ['Concrete formwork', 'Framing', 'Finish carpentry', 'Blueprint reading', 'Layout']],
    ['Heavy Equipment Operator', ['Excavator', 'Dozer', 'Grade checking', 'GPS machine control', 'Daily inspections']],
    ['Plumber', ['Commercial rough-in', 'PEX and copper', 'Backflow testing', 'Fixture setting', 'Blueprint reading']],
    ['HVAC Technician', ['Rooftop units', 'Ductwork', 'Refrigerant recovery', 'Controls', 'Startup and commissioning']],
    ['Ironworker', ['Structural steel erection', 'Rigging', 'Bolt-up', 'Decking', 'Fall protection']],
    ['Concrete Finisher', ['Flatwork', 'Power trowel', 'Curb and gutter', 'Stamping', 'Slab on grade']],
    ['Roofer', ['TPO and EPDM', 'Tear-off', 'Flashing', 'Metal roofing', 'Fall protection']]
  ];
  const C_STAGES = ['applied', 'screened', 'submitted', 'interview', 'offer', 'placed'];
  const C_PLAN = [12, 9, 7, 6, 4, 4];
  const C_CITIES = ['Columbus, OH', 'Groveport, OH', 'Grove City, OH', 'Indianapolis, IN', 'Plainfield, IN', 'Greenwood, IN', 'Dayton, OH', 'Springfield, OH'];
  const C_SOURCES = ['Indeed', 'Referral', 'Union hall referral', 'Facebook job post', 'Career site', 'Re-engaged (past placement)'];
  const EMPLOYERS = ['Ridgeline Concrete', 'Harmon Mechanical', 'Quarry Hill Builders', 'Bellmont Electric', 'Ashgrove Construction', 'Riverbend Steel Erectors', 'Westmark Roofing', 'Granger Civil'];
  const CERT_A = ['OSHA 10', 'OSHA 30', 'NCCER Core', 'First aid / CPR', 'Scaffold competent person'];
  const CERT_B = { 'Journeyman Electrician': 'Ohio journeyman electrician licence', Plumber: 'Ohio journeyman plumber licence', 'HVAC Technician': 'EPA 608 Universal', 'Heavy Equipment Operator': 'CDL Class A', Ironworker: 'AWS D1.1 welding cert', Carpenter: 'Telehandler certified', 'Concrete Finisher': 'Telehandler certified', Roofer: 'Fall protection competent person' };
  const CANDIDATES = [];
  let ci = 0;
  C_PLAN.forEach((n, si) => {
    for (let k = 0; k < n; k++) {
      const [role, skills] = C_ROLES[(ci * 5 + si) % C_ROLES.length];
      const name = CAND_FIRST[ci] + ' ' + CAND_LAST[ci];
      const years = between(1, 18);
      const exp = [];
      let y = 2026;
      for (let e = 0; e < Math.min(3, 1 + Math.floor(years / 4)); e++) {
        const span = between(1, 4);
        exp.push({ title: e === 0 ? role : pick(C_ROLES)[0], company: pick(EMPLOYERS), from: y - span, to: e === 0 ? 'now' : y });
        y -= span;
      }
      const city = pick(C_CITIES);
      let certB = CERT_B[role];
      if (certB && city.endsWith('IN')) certB = certB.replace('Ohio', 'Indiana');
      CANDIDATES.push({
        id: 'c' + (ci + 1), name, role, city, stage: C_STAGES[si], days: between(0, 9), years,
        pay: between(24, 42), avail: pick(['Now', 'Now', '1 week', '2 weeks', 'After current job', 'Travel OK']), source: pick(C_SOURCES),
        rating: between(3, 5), skills: skills.slice().sort(() => rnd() - 0.5).map((s) => ({ name: s, conf: +(0.72 + rnd() * 0.27).toFixed(2) })),
        certs: [pick(CERT_A), ...(certB && rnd() < 0.8 ? [certB] : [])],
        exp, hue: (ci * 47) % 360, job: null
      });
      ci++;
    }
  });

  // ---------- jobs and clients ----------
  const CLIENTS = [
    { id: 'cl1', name: 'Ridgeline Concrete', city: 'Groveport, OH', industry: 'Concrete contractor', since: 2021, owner: 'u4', health: 'strong', fillRate: 0.91, spend: 'Tier A' },
    { id: 'cl2', name: 'Harmon Mechanical', city: 'Columbus, OH', industry: 'Mechanical contractor', since: 2022, owner: 'u4', health: 'strong', fillRate: 0.88, spend: 'Tier A' },
    { id: 'cl3', name: 'Quarry Hill Builders', city: 'Plainfield, IN', industry: 'Commercial general contractor', since: 2023, owner: 'u1', health: 'steady', fillRate: 0.79, spend: 'Tier B' },
    { id: 'cl4', name: 'Bellmont Electric', city: 'Dayton, OH', industry: 'Electrical contractor', since: 2020, owner: 'u2', health: 'strong', fillRate: 0.86, spend: 'Tier A' },
    { id: 'cl5', name: 'Ashgrove Construction', city: 'Etna, OH', industry: 'Commercial general contractor', since: 2024, owner: 'u1', health: 'watch', fillRate: 0.64, spend: 'Tier B' },
    { id: 'cl6', name: 'Riverbend Steel Erectors', city: 'Greenwood, IN', industry: 'Structural steel erector', since: 2022, owner: 'u4', health: 'steady', fillRate: 0.81, spend: 'Tier B' },
    { id: 'cl7', name: 'Westmark Roofing', city: 'Whitestown, IN', industry: 'Commercial roofing', since: 2025, owner: 'u1', health: 'steady', fillRate: 0.77, spend: 'Tier C' },
    { id: 'cl8', name: 'Granger Civil', city: 'Springfield, OH', industry: 'Heavy civil contractor', since: 2023, owner: 'u2', health: 'watch', fillRate: 0.58, spend: 'Tier C' },
    { id: 'cl9', name: 'Brassfield Fire Protection', city: 'Greenwood, IN', industry: 'Fire protection', since: 2026, owner: 'u1', health: 'new', fillRate: 0.5, spend: 'Tier C' }
  ];
  const JOBS = [
    ['Concrete Finisher, data center slab', 'cl1', 6, 4, 27, 'open', 4, 'u2'], ['Form Carpenter', 'cl1', 10, 7, 29, 'open', 9, 'u3'],
    ['Pipefitter, hospital', 'cl2', 8, 8, 36, 'filled', 15, 'u2'], ['HVAC Technician, EPA 608', 'cl2', 2, 1, 33, 'open', 3, 'u5'],
    ['Carpenter, school addition', 'cl3', 5, 2, 30, 'open', 12, 'u3'], ['Project Engineer', 'cl3', 2, 0, 44, 'open', 2, 'u3'],
    ['Apprentice Electrician', 'cl4', 14, 11, 24, 'open', 6, 'u5'], ['Journeyman Electrician', 'cl4', 4, 4, 40, 'filled', 20, 'u5'],
    ['Construction Laborer, site work', 'cl5', 20, 9, 22, 'open', 8, 'u2'], ['Safety Officer, OSHA 30', 'cl5', 2, 0, 34, 'hold', 19, 'u2'],
    ['Ironworker, structural', 'cl6', 6, 5, 34, 'open', 5, 'u3'], ['Welder, AWS D1.1', 'cl6', 2, 1, 33, 'open', 11, 'u3'],
    ['Commercial Roofer', 'cl7', 12, 6, 27, 'open', 7, 'u5'], ['Roofing Foreman', 'cl7', 1, 1, 35, 'filled', 9, 'u5'],
    ['Heavy Equipment Operator', 'cl8', 3, 1, 36, 'open', 14, 'u2'], ['CDL Class A Driver', 'cl8', 1, 0, 30, 'hold', 22, 'u2'],
    ['Sprinkler Fitter', 'cl9', 3, 1, 35, 'open', 6, 'u3'], ['Fire Alarm Technician', 'cl9', 1, 0, 32, 'open', 6, 'u3']
  ].map((j, i) => ({ id: 'j' + (i + 1), no: 2001 + i, title: j[0], client: j[1], openings: j[2], filled: j[3], pay: j[4], bill: +(j[4] * 1.42).toFixed(2), status: j[5], age: j[6], owner: j[7] }));

  CANDIDATES.forEach((c, i) => { if (c.stage !== 'applied') c.job = JOBS[(i * 3) % JOBS.length].id; });

  // ---------- dashboard series (12 weeks, ending this week) ----------
  const WEEKS = ['Sep 29', 'Oct 6', 'Oct 13', 'Oct 20', 'Oct 27', 'Nov 3', 'Nov 10', 'Nov 17', 'Nov 24', 'Dec 1', 'Dec 8', 'Dec 15'];
  const PLACEMENTS = { industrial: [5, 6, 4, 7, 7, 6, 8, 7, 9, 8, 10, 8], trades: [1, 1, 2, 1, 2, 2, 2, 3, 2, 3, 2, 3] };
  const TTF = [12.8, 12.1, 12.4, 11.6, 11.2, 11.5, 10.7, 10.3, 10.1, 9.8, 9.6, 9.4];
  const OPEN_JOBS = [30, 33, 31, 35, 36, 38, 37, 40, 39, 42, 40, 41];

  // pay text: hourly, or salaried when the figure is annual
  const payRange = (a, b) => (a > 1000 ? `$${Math.round(a / 1000)}k–$${Math.round(b / 1000)}k/yr` : `$${Number.isInteger(a) ? a : a.toFixed(2)}–$${Number.isInteger(b) ? b : b.toFixed(2)}/hr`);

  // lower-case a role for a sentence, keeping trade acronyms
  const lower = (s) => s.toLowerCase().replace(/hvac/g, 'HVAC').replace(/cdl class a/g, 'CDL Class A').replace(/osha/g, 'OSHA').replace(/nccco/g, 'NCCCO').replace(/aws/g, 'AWS').replace(/tpo/g, 'TPO');

  window.FS = { lower, AGENCY, TEAM, SEARCHES, SOURCES, SIGNALS, PROSPECTS, CANDIDATES, C_STAGES, CLIENTS, JOBS, WEEKS, PLACEMENTS, TTF, OPEN_JOBS, payRange };
})();
