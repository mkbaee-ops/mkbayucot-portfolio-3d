// Live demo engine: a public, smaller copy of Mark's client n8n prospecting workflow.
// Steps: trigger -> query check (AI or rules) -> job search -> agency/fit filter -> dedup + group
//        -> enrich (company signals only, no people) -> score -> draft (AI or template, never sent) -> CRM tabs.
// Feeds are public and keyless. Remotive asks for max ~4 fetches/day, so /api/feeds is CDN-cached for 6 h
// and every job links back to its source (Remotive + Remote OK terms).

const UA = 'Mozilla/5.0 (portfolio live demo; links back to every source)';
export const SOURCES = {
  remotive: { name: 'Remotive', home: 'https://remotive.com' },
  remoteok: { name: 'Remote OK', home: 'https://remoteok.com' },
  arbeitnow: { name: 'Arbeitnow', home: 'https://www.arbeitnow.com' },
  jobicy: { name: 'Jobicy', home: 'https://jobicy.com' },
};

const strip = (html = '') => String(html).replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

async function getJSON(url, ms = 9000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

const norm = (j) => ({ ...j, title: cut(strip(j.title), 140), company: cut(strip(j.company), 80), text: cut(strip(j.text), 600) });

const FEEDS = {
  remotive: async () => (await getJSON('https://remotive.com/api/remote-jobs?limit=300')).jobs.map((j) => norm({
    source: 'remotive', title: j.title, company: j.company_name, url: j.url, date: j.publication_date,
    location: j.candidate_required_location, text: j.description })),
  remoteok: async () => (await getJSON('https://remoteok.com/api')).filter((j) => j && j.position).map((j) => norm({
    source: 'remoteok', title: j.position, company: j.company, url: j.url, date: j.date,
    location: j.location, text: j.description })),
  arbeitnow: async () => (await getJSON('https://www.arbeitnow.com/api/job-board-api')).data.map((j) => norm({
    source: 'arbeitnow', title: j.title, company: j.company_name, url: j.url,
    date: new Date(j.created_at * 1000).toISOString(), location: j.location, text: j.description })),
  jobicy: async () => (await getJSON('https://jobicy.com/api/v2/remote-jobs?count=50')).jobs.map((j) => norm({
    source: 'jobicy', title: j.jobTitle, company: j.companyName, url: j.url, date: j.pubDate,
    location: j.jobGeo, text: j.jobExcerpt || j.jobDescription })),
};

export async function fetchFeeds() {
  const t0 = Date.now();
  const out = { fetchedAt: new Date().toISOString(), jobs: [], sources: {}, errors: [] };
  await Promise.all(Object.entries(FEEDS).map(async ([k, fn]) => {
    const s = Date.now();
    try {
      const jobs = await fn();
      out.jobs.push(...jobs);
      out.sources[k] = { ok: true, count: jobs.length, ms: Date.now() - s };
    } catch (e) {
      out.sources[k] = { ok: false, count: 0, ms: Date.now() - s };
      out.errors.push({ step: 'Job search', source: SOURCES[k].name, error: String(e.message || e) });
    }
  }));
  out.ms = Date.now() - t0;
  return out;
}

// ---------- AI (Groq, OpenAI-compatible). Off unless GROQ_API_KEY is set; small per-instance limits. ----------
const hits = new Map();
let hourStart = Date.now(), hourCount = 0;
function aiAllowed(ip) {
  if (!process.env.GROQ_API_KEY) return false;
  const now = Date.now();
  if (now - hourStart > 3600e3) { hourStart = now; hourCount = 0; hits.clear(); }
  const n = hits.get(ip) || 0;
  if (n >= 8 || hourCount >= 120) return false;
  hits.set(ip, n + 1); hourCount++;
  return true;
}
async function groq(system, user, maxTokens = 400) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.GROQ_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b', temperature: 0.2, max_tokens: maxTokens,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw new Error('AI HTTP ' + r.status);
  return JSON.parse((await r.json()).choices[0].message.content);
}

const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'for', 'in', 'at', 'to', 'jobs', 'job', 'role', 'roles', 'remote', 'hiring', 'find', 'me', 'position', 'positions', 'senior', 'junior', 'sr', 'jr']);
function ruleCheck(q) {
  const words = q.toLowerCase().replace(/[^a-z0-9+#\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  if (!words.length) return { valid: false, reason: 'I could not find a job title in that. Try something like "customer support".' };
  const phrase = words.join(' ');
  const keys = new Set([phrase]);
  for (const g of SYN) if (g.some((k) => phrase.includes(k) || words.includes(k))) g.forEach((k) => keys.add(k));
  return { valid: true, role: phrase, keywords: [...keys].slice(0, 12), reason: 'Looks like a job title.' };
}
// role families, so the no-AI path still finds "customer service" for "customer support"
const SYN = [
  ['customer support', 'customer service', 'customer success', 'support specialist', 'support agent', 'technical support', 'help desk', 'helpdesk', 'client support', 'customer experience', 'support'],
  ['sales', 'account executive', 'business development', 'sdr', 'bdr', 'account manager'],
  ['software engineer', 'software developer', 'developer', 'full stack', 'fullstack', 'frontend', 'backend', 'engineer'],
  ['marketing', 'growth', 'seo', 'social media', 'content marketing'],
  ['designer', 'ux', 'ui', 'product design'],
  ['data analyst', 'data scientist', 'data engineer', 'analyst'],
  ['virtual assistant', 'executive assistant', 'assistant', 'admin', 'administrative'],
  ['recruiter', 'talent acquisition', 'sourcer'],
  ['writer', 'copywriter', 'content writer', 'editor'],
  ['project manager', 'program manager', 'product manager', 'scrum master'],
];

const AGENCY_TEXT = /\b(staffing (?:agency|firm|company)|recruit(?:ment|ing) (?:agency|firm)|on behalf of (?:our|a) client|our client,? (?:is|a)\b|headhunt\w*)/i;
const AGENCY = /\b(staffing|recruit(?:ing|ment|ers?)|headhunt\w*|talent (?:solutions|partners|agency)|placement agency|employment agency|hiring agency)\b/i;

export async function runDemo(qRaw, feeds, ip = 'anon') {
  const T0 = Date.now();
  const steps = [];
  const add = (id, label, status, detail, extra = {}) => steps.push({ id, label, status, detail, ms: Date.now() - T0, ...extra });
  const q = String(qRaw || '').slice(0, 80).trim();
  const useAI = aiAllowed(ip);
  const result = { query: q, ai: useAI, steps, jobs: [], leads: [], filtered: [], errors: [...(feeds.errors || [])], draft: null,
    feedsFetchedAt: feeds.fetchedAt, sources: feeds.sources };

  add('trigger', 'Slack trigger', 'ok', `Query received: "${q}"`);

  // 2. query check
  let check = ruleCheck(q);
  let checkedBy = 'rules';
  if (check.valid && useAI) {
    try {
      const a = await groq('You check job-search requests for a recruiting workflow. Reply JSON: {"valid":bool,"role":string,"keywords":[up to 6 lowercase job-title phrases that mean the same role, shortest first],"reason":string}. Invalid = not a job title or spam.', q, 250);
      if (typeof a.valid === 'boolean') {
        check = { valid: a.valid, role: String(a.role || q).slice(0, 60), reason: String(a.reason || '').slice(0, 160),
          keywords: (Array.isArray(a.keywords) ? a.keywords : []).map((k) => String(k).toLowerCase().slice(0, 40)).filter(Boolean).slice(0, 6) };
        if (!check.keywords.length) check.keywords = ruleCheck(q).keywords || [];
        checkedBy = 'AI';
      }
    } catch (e) { result.errors.push({ step: 'Query check', error: 'AI unavailable, used rules instead' }); }
  }
  if (!check.valid) {
    add('check', 'Query check', 'fail', `${checkedBy === 'AI' ? 'AI' : 'Rules'}: not a usable search. Slack reply: "${check.reason}"`);
    result.reply = check.reason;
    return result;
  }
  add('check', 'Query check', 'ok', `Searching for ${check.keywords.slice(0, 4).map((k) => `"${k}"`).join(', ')}${check.keywords.length > 4 ? ` + ${check.keywords.length - 4} similar titles` : ''}`, { by: checkedBy });

  // 3. job search
  const per = Object.entries(feeds.sources || {}).map(([k, s]) => `${SOURCES[k].name} ${s.ok ? s.count : 'failed'}`).join(' · ');
  add('search', 'Job search', feeds.errors?.length ? 'warn' : 'ok', `${feeds.jobs.length} live postings from 4 boards (${per})`, { count: feeds.jobs.length });

  // 4. filter: title match, then agency filter (other agencies are competitors, not leads)
  const keys = check.keywords.map((k) => k.toLowerCase());
  const words = [...new Set(keys.flatMap((k) => k.split(/\s+/)).filter((w) => w.length > 2 && !STOP.has(w)))];
  const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const res = keys.map((k) => new RegExp('\\b' + esc(k) + '\\b', 'i'));
  const matchTitle = (t) => res.some((r) => r.test(t)) || (words.length > 1 && words.every((w) => t.toLowerCase().includes(w)));
  const matched = feeds.jobs.filter((j) => matchTitle(j.title));
  const kept = [];
  for (const j of matched) {
    if (AGENCY.test(j.company) || AGENCY_TEXT.test(j.text.slice(0, 600))) result.filtered.push({ company: j.company, title: j.title, reason: 'Staffing or recruiting agency (a competitor, not a lead)', url: j.url, source: j.source });
    else if (!j.company) result.filtered.push({ company: '(none)', title: j.title, reason: 'No company name', url: j.url, source: j.source });
    else kept.push(j);
  }
  add('filter', 'Fit filter', 'ok', `${matched.length} match the role · ${result.filtered.length} filtered out and logged with the reason`, { count: kept.length });

  // 5. dedup + group
  const seen = new Map();
  let dupes = 0;
  for (const j of kept) {
    const k = j.company.toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + j.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seen.has(k)) { dupes++; seen.get(k).alsoOn.push(j.source); } else seen.set(k, { ...j, alsoOn: [] });
  }
  const jobs = [...seen.values()].sort((a, b) => new Date(b.date) - new Date(a.date));
  const byCo = new Map();
  for (const j of jobs) {
    const k = j.company.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!byCo.has(k)) byCo.set(k, { company: j.company, roles: [], sources: new Set(), latest: j.date });
    const c = byCo.get(k); c.roles.push(j); c.sources.add(j.source); j.alsoOn.forEach((s) => c.sources.add(s));
    if (new Date(j.date) > new Date(c.latest)) c.latest = j.date;
  }
  add('dedup', 'De-duplicate', 'ok', `${dupes} duplicate posting${dupes === 1 ? '' : 's'} merged · ${jobs.length} jobs from ${byCo.size} companies`, { count: byCo.size });

  // 6 + 7. enrich (company signals only) + score
  const now = Date.now();
  const leads = [...byCo.values()].map((c) => {
    const days = Math.max(0, Math.round((now - new Date(c.latest)) / 864e5));
    const score = Math.min(4, c.roles.length) * 15 + (days <= 7 ? 30 : days <= 30 ? 15 : 0) + (c.sources.size > 1 ? 10 : 0);
    return { company: c.company, openRoles: c.roles.length, roleTitles: c.roles.slice(0, 3).map((r) => r.title), latestDays: days,
      sources: [...c.sources].map((s) => SOURCES[s].name), url: c.roles[0].url, score };
  }).sort((a, b) => b.score - a.score || a.latestDays - b.latestDays);
  add('enrich', 'Enrich', 'ok', `Open roles, freshness and sources added for ${leads.length} companies. (The client version also finds a verified contact through a paid API; this public demo does not look up people.)`);
  result.leads = leads.slice(0, 10);
  add('score', 'Score', leads.length ? 'ok' : 'warn', leads.length ? `Top lead: ${leads[0].company} (${leads[0].score}/100)` : 'No companies matched this role on the boards today.');

  // 8. draft (never sent)
  if (leads[0]) {
    const L = leads[0];
    let draft = null;
    if (useAI) {
      try {
        const a = await groq('You write a short, warm first outreach email from a staffing agency to a company that is hiring. Plain text, under 110 words, no made-up facts, no prices, sign off as "[Your name], [Agency]". Reply JSON: {"subject":string,"body":string}.',
          `Company: ${L.company}\nOpen roles we saw: ${L.roleTitles.join('; ')} (${L.openRoles} total)\nPosted: ${L.latestDays} days ago\nOur offer: we place pre-screened ${check.role} candidates fast.`, 350);
        if (a.subject && a.body) draft = { subject: String(a.subject).slice(0, 120), body: String(a.body).slice(0, 1200), by: 'AI' };
      } catch (e) { result.errors.push({ step: 'Draft', error: 'AI unavailable, used the template instead' }); }
    }
    if (!draft) {
      draft = { by: 'template', subject: `${check.role.replace(/\b\w/g, (m) => m.toUpperCase())} candidates for ${L.company}`,
        body: `Hi ${L.company} team,\n\nI saw you are hiring for ${L.roleTitles[0]}${L.openRoles > 1 ? ` and ${L.openRoles - 1} more role${L.openRoles > 2 ? 's' : ''}` : ''}. We place pre-screened ${check.role} candidates and can share a shortlist this week.\n\nWould a quick call help?\n\n[Your name], [Agency]` };
    }
    result.draft = { ...draft, to: `Hiring team at ${L.company}` };
    add('draft', 'Draft email', 'ok', `${draft.by === 'AI' ? 'AI' : 'Template'} draft saved for ${L.company}. Nothing is sent: a person reviews and sends.`, { by: draft.by });
  } else add('draft', 'Draft email', 'skip', 'No lead, so no draft.');

  result.jobs = jobs.slice(0, 25).map(({ text, alsoOn, ...j }) => ({ ...j, source: SOURCES[j.source].name, alsoOn: alsoOn.map((s) => SOURCES[s].name) }));
  result.filtered = result.filtered.slice(0, 25).map((f) => ({ ...f, source: SOURCES[f.source]?.name || f.source }));
  add('crm', 'CRM', 'ok', `Logged: ${result.jobs.length} jobs, ${result.leads.length} leads, ${result.filtered.length} filtered, ${result.errors.length} errors`);
  result.ms = Date.now() - T0;
  return result;
}
