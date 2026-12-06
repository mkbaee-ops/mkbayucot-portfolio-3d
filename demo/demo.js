// Live demo UI: calls /api/demo, then replays the run trace step by step.
const $ = (s, r = document) => r.querySelector(s);
const form = $('.composer'), input = $('#q'), runBtn = $('.run'), log = $('.log'), reply = $('.reply');
const out = $('.out'), panel = $('.panel'), tabs = [...document.querySelectorAll('.tabs button')];
const nodes = Object.fromEntries([...document.querySelectorAll('.nodes li')].map((li) => [li.dataset.id, li]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? esc(u) : '#');
let data = null, busy = false;

function line(html, cls = '') { log.querySelector('.idle')?.remove(); const p = document.createElement('p'); p.className = cls; p.innerHTML = html; log.append(p); log.scrollTop = log.scrollHeight; }
let stepNo = 0;
const stamp = () => `<span class="t">[${String(++stepNo).padStart(2, '0')}]</span> `;
function reset() {
  Object.values(nodes).forEach((n) => (n.className = ''));
  log.innerHTML = ''; reply.hidden = true; out.hidden = true;
}

async function run(q) {
  if (busy) return;
  busy = true; runBtn.disabled = true; reset(); stepNo = 0;
  line(`<span class="k">you</span> → #job-search: "${esc(q)}"`);
  nodes.trigger.className = 'busy'; nodes.check.className = 'busy';
  let res;
  try {
    const r = await fetch('/api/demo?q=' + encodeURIComponent(q));
    res = await r.json();
    if (!r.ok) throw new Error(res.error || 'The demo is not available right now.');
  } catch (e) {
    Object.values(nodes).forEach((n) => (n.className = ''));
    nodes.trigger.className = 'fail';
    line(`<span class="f">${esc(e.message || 'The demo is not available right now. Please try again in a minute.')}</span>`);
    busy = false; runBtn.disabled = false; return;
  }
  data = res;
  Object.values(nodes).forEach((n) => (n.className = ''));
  for (const s of res.steps) {
    const n = nodes[s.id];
    if (n) { n.className = 'busy now'; await wait(420); n.className = s.status; }
    const cls = s.status === 'warn' ? 'w' : s.status === 'fail' ? 'f' : '';
    line(`${stamp()}<span class="k">${esc(s.label)}</span> ${s.by ? `<span class="badge">${esc(s.by)}</span> ` : ''}<span class="${cls}">${esc(s.detail)}</span>`);
  }
  if (res.reply) { reply.textContent = 'BOT: ' + res.reply; reply.hidden = false; }
  else { line(`<span class="k">done</span> · server time ${res.ms < 1000 ? res.ms + ' ms' : (res.ms / 1000).toFixed(1) + ' s'} · job boards last fetched ${esc(ago(res.feedsFetchedAt))}`); show('leads'); out.hidden = false; }
  busy = false; runBtn.disabled = false;
}

function ago(iso) { const m = Math.round((Date.now() - new Date(iso)) / 60000); return isNaN(m) ? '' : m < 2 ? 'just now' : m < 120 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; }
const table = (head, rows) => (rows.length ? `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>` : '');
const days = (d) => (d === 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago`);

function show(tab) {
  tabs.forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    const n = { leads: data.leads.length, jobs: data.jobs.length, filtered: data.filtered.length, errors: data.errors.length }[b.dataset.tab];
    b.innerHTML = esc(b.textContent.replace(/\d+$/, '').trim()) + (n !== undefined ? `<span class="n">${n}</span>` : '');
  });
  let html = '';
  if (tab === 'leads') html = table(['Score', 'Company', 'Open roles', 'Latest post', 'Seen on'], data.leads.map((l) =>
    `<tr><td class="score">${l.score}</td><td><a href="${safeUrl(l.url)}" target="_blank">${esc(l.company)}</a></td><td>${l.openRoles} · ${esc(l.roleTitles.join(', '))}</td><td>${days(l.latestDays)}</td><td>${esc(l.sources.join(', '))}</td></tr>`))
    || '<p class="empty">No companies matched this role on the boards today. Try a broader title.</p>';
  if (tab === 'jobs') html = table(['Job', 'Company', 'Where', 'Source'], data.jobs.map((j) =>
    `<tr><td><a href="${safeUrl(j.url)}" target="_blank">${esc(j.title)}</a></td><td>${esc(j.company)}</td><td>${esc(j.location || '')}</td><td>${esc([j.source, ...j.alsoOn].join(', '))}</td></tr>`))
    || '<p class="empty">No matching jobs this run.</p>';
  if (tab === 'filtered') html = table(['Company', 'Job', 'Why it was dropped', 'Source'], data.filtered.map((f) =>
    `<tr><td>${esc(f.company)}</td><td><a href="${safeUrl(f.url)}" target="_blank">${esc(f.title)}</a></td><td>${esc(f.reason)}</td><td>${esc(f.source)}</td></tr>`))
    || '<p class="empty">Nothing filtered out this run. Staffing and recruiting agencies are dropped here, because for an agency they are competitors, not leads.</p>';
  if (tab === 'errors') html = table(['Step', 'What happened'], data.errors.map((e) => `<tr><td>${esc(e.step)}${e.source ? ' · ' + esc(e.source) : ''}</td><td>${esc(e.error)}</td></tr>`))
    || '<p class="empty">No errors this run. In the client system, any failure is logged here and the job is retried on the next run.</p>';
  if (tab === 'draft') html = data.draft
    ? `<div class="mail"><p class="meta">To: ${esc(data.draft.to)} · Written by: ${esc(data.draft.by)} · Status: draft, never sent</p><p><b>${esc(data.draft.subject)}</b></p><pre>${esc(data.draft.body)}</pre></div>`
    : '<p class="empty">No lead, so no draft this run.</p>';
  panel.innerHTML = html;
}

tabs.forEach((b) => b.addEventListener('click', () => data && show(b.dataset.tab)));
form.addEventListener('submit', (e) => { e.preventDefault(); const q = input.value.trim(); if (q) run(q); });
document.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => { input.value = b.textContent; run(b.textContent); }));
