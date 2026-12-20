/* Flagstop: Dashboard, Candidates (pipeline + profile), Jobs, Clients, Settings. */
(function () {
  'use strict';
  const App = window.FSApp, M = window.FSMotion, D = window.FS;
  const { state, ic, esc, av, coAv, tile, money, team, $, $$, toast, menu } = App;
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const STAGE_LABEL = { applied: 'Applied', screened: 'Screened', submitted: 'Submitted', interview: 'Interview', offer: 'Offer', placed: 'Placed' };

  // ================= Dashboard =================
  function spark(values, { good = 'up' } = {}) {
    const w = 200, h = 34, min = Math.min(...values), max = Math.max(...values), pad = 3;
    const x = (i) => (i / (values.length - 1)) * w, y = (v) => h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
    const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const lx = x(values.length - 1), ly = y(values[values.length - 1]);
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="var(--text-3)" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="${lx}" cy="${ly}" r="3.5" fill="var(--series-1)" stroke="var(--surface)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  }

  function placementsChart(host) {
    const W = Math.max(320, host.clientWidth - 32), H = 230, L = 30, B = 26, T = 18, R = 8;
    const A = D.PLACEMENTS.industrial, Bv = D.PLACEMENTS.trades, n = A.length;
    const tot = A.map((a, i) => a + Bv[i]), max = 14;
    const bw = (W - L - R) / n, barW = Math.min(30, bw * 0.56);
    const y = (v) => T + (H - T - B) * (1 - v / max);
    let g = '';
    [0, 4, 8, 12].forEach((v) => { g += `<line class="gridline" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis-t" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`; });
    let bars = '';
    for (let i = 0; i < n; i++) {
      const cx = L + bw * i + bw / 2, x0 = cx - barW / 2;
      const ya = y(A[i]), yb = y(A[i] + Bv[i]);
      // industrial sits on the baseline (square base); trades on top with a 2px surface gap and 4px rounded data end
      bars += `<g class="bar" data-i="${i}"><rect x="${x0}" y="${ya}" width="${barW}" height="${y(0) - ya}" fill="var(--series-1)"/>`;
      const hb = ya - yb - 2;
      if (hb > 0) bars += `<path d="M${x0},${ya - 2} V${yb + 4} Q${x0},${yb} ${x0 + 4},${yb} H${x0 + barW - 4} Q${x0 + barW},${yb} ${x0 + barW},${yb + 4} V${ya - 2} Z" fill="var(--series-2)"/>`;
      bars += `<rect class="hit" x="${L + bw * i}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"/></g>`;
      if (i % 2 === 1 || i === n - 1) g += `<text class="axis-t" x="${cx}" y="${H - 8}" text-anchor="middle">${D.WEEKS[i]}</text>`;
    }
    const li = n - 1, lcx = L + bw * li + bw / 2;
    const label = `<text class="val-t" x="${lcx}" y="${y(tot[li]) - 7}" text-anchor="middle">${tot[li]}</text>`;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Placements per week for 12 weeks, field labor and licensed trades. Latest week ${tot[li]} placements.">${g}<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line-2)"/><rect class="band" x="0" y="${T}" width="${bw}" height="${H - T - B}" fill="var(--text)" opacity="0"/>${bars}${label}</svg><div class="tip" role="presentation"></div>`;
    const svg = $('svg', host), tip = $('.tip', host), band = $('.band', host);
    svg.addEventListener('pointermove', (e) => {
      const g = e.target.closest('.bar'); if (!g) return;
      const i = +g.dataset.i;
      band.setAttribute('x', L + bw * i); band.setAttribute('opacity', '0.05');
      tip.innerHTML = `<b>Week of ${D.WEEKS[i]}</b><div class="r"><span><i style="background:var(--series-1)"></i>Field labor</span><span class="num">${A[i]}</span></div><div class="r"><span><i style="background:var(--series-2)"></i>Licensed trades</span><span class="num">${Bv[i]}</span></div><div class="r" style="margin-top:4px;border-top:1px solid var(--line);padding-top:4px"><span>Total</span><b class="num" style="margin:0">${tot[i]}</b></div>`;
      const cx = L + bw * i + bw / 2;
      tip.style.left = Math.min(W - 150, Math.max(0, cx - 60)) + 16 + 'px'; tip.style.top = Math.max(0, y(tot[i]) - 96) + 'px';
      tip.classList.add('on');
    });
    svg.addEventListener('pointerleave', () => { tip.classList.remove('on'); band.setAttribute('opacity', '0'); });
  }

  function pipelineHTML() {
    const order = ['applied', 'screened', 'submitted', 'interview', 'offer', 'placed'];
    const counts = order.map((k) => state.candidates.filter((c) => c.stage === k).length);
    const max = Math.max(...counts);
    return `<div class="funnel" role="list">${order.map((k, i) => `<div class="frow" role="listitem" title="${STAGE_LABEL[k]}: ${counts[i]} candidates${i < order.length - 1 && counts[i] ? `, ${Math.round((counts[i + 1] / counts[i]) * 100)}% reach ${STAGE_LABEL[order[i + 1]]}` : ''}"><span class="fl">${STAGE_LABEL[k]}</span><span class="fbar" style="--c:var(--seq-${Math.min(6, i + 1)});width:${(counts[i] / max) * 100}%"></span><span class="fv">${counts[i]}</span></div>`).join('')}</div>`;
  }

  App.views.dashboard = function (main) {
    App.crumbs(['Dashboard']);
    const s = state.signals.filter((x) => !state.dismissed.has(x.id) && !state.added.has(x.id));
    const hot = s.filter((x) => x.score >= 80).sort((a, b) => b.score - a.score);
    const openJobs = state.jobs.filter((j) => j.status !== 'filled');
    const openings = openJobs.reduce((a, j) => a + (j.openings - j.filled), 0);
    const dec = [9, 10, 11].reduce((a, i) => a + D.PLACEMENTS.industrial[i] + D.PLACEMENTS.trades[i], 0);
    const interviews = state.candidates.filter((c) => c.stage === 'interview').slice(0, 4);
    const times = ['9:30', '11:00', '1:15', '3:45'];
    const hr = new Date().getHours();
    main.innerHTML = `<div class="page">
      <div class="page-head"><div><h2>Good ${hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : 'evening'}, Dana</h2><p>${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · Ridgebeam Trade Staffing</p></div><div class="actions"><button class="btn" type="button" data-go="#/jobs">${ic('briefcase')}Open jobs</button><button class="btn primary" type="button" data-go="#/signals">${ic('radar')}Review signals</button></div></div>
      <div class="dash">
        <section class="kpis" aria-label="Key numbers">
          <div class="kpi lead"><span class="lb">${ic('radar', 'sm')}This morning's run</span><div class="vl"><span><span class="flap-host" id="k-new"></span><small>new signals</small></span><span><span class="flap-host" id="k-hot"></span><small>hot</small></span></div><div class="hotline">${ic('flame', 'sm')}Top: ${esc(hot[0] ? hot[0].company : '-')} · <span class="num">${hot[0] ? hot[0].score : ''}</span></div><button class="btn sm" type="button" data-go="#/signals">Open Hiring Signals ${ic('arrow-right', 'sm')}</button></div>
          <div class="kpi"><span class="lb">Open seats</span><span class="vl">${openings}<small>in ${openJobs.length} job orders</small></span><span class="dl"><span class="up">${ic('trending-up', 'sm')}+1</span>vs last week</span>${spark(D.OPEN_JOBS)}</div>
          <div class="kpi"><span class="lb">Placements this month</span><span class="vl">${dec}</span><span class="dl"><span class="up">${ic('trending-up', 'sm')}+6</span>vs Nov 1–20</span>${spark([22, 25, 24, 28, 26, 27, 30, 29, 31, 30, 34, 34])}</div>
          <div class="kpi"><span class="lb">Avg time to fill</span><span class="vl">${D.TTF[D.TTF.length - 1]}<small>days</small></span><span class="dl"><span class="down-good">${ic('trending-down', 'sm')}−1.2 days</span>vs November</span>${spark(D.TTF, { good: 'down' })}</div>
        </section>
        ${(() => { const live = state.signals.filter((x) => !state.dismissed.has(x.id)); let tot = 0, db = 0; live.forEach((x) => { const r = App.readyFor(x); tot += r.list.length; db += r.db; }); const top = hot[0] ? App.readyFor(hot[0]) : null; return `<section class="panel-box finder-strip" aria-label="Candidate Finder today"><div class="fs-lead">${ic('user-search')}<div><b>Candidate Finder today</b><span>${top && top.list.length ? `${top.list.length} ready for ${esc(hot[0].company)}, your top signal` : 'Matched against this morning\'s signals'}</span></div></div><div class="fs-stat"><span class="k">Matches found</span><b class="mono">${tot}</b></div><div class="fs-stat"><span class="k">From your database</span><b class="mono">${db}</b></div><div class="fs-stat"><span class="k">New people</span><b class="mono">${tot - db}</b></div><div class="fs-stat"><span class="k">Added to pipeline</span><b class="mono">${state.finder.addedToday}</b></div><a class="btn" href="#/finder">Open Candidate Finder ${ic('arrow-right', 'sm')}</a></section>`; })()}
        <section class="panel-box c-span-8"><div class="panel-head"><h2>Placements per week</h2><span class="spacer"></span><div class="legend"><span><i style="background:var(--series-1)"></i>Field labor</span><span><i style="background:var(--series-2)"></i>Licensed trades</span></div><button class="btn ghost sm" type="button" id="tbl-toggle" aria-pressed="false">${ic('list', 'sm')}Table</button></div><div class="chart" id="ch-place"></div></section>
        <section class="panel-box c-span-4"><div class="panel-head"><h2>Candidate pipeline</h2><span class="spacer"></span><a class="btn ghost sm" href="#/candidates">View ${ic('arrow-right', 'sm')}</a></div>${pipelineHTML()}<p class="muted" style="padding:0 16px 14px;font-size:12.5px">${state.candidates.length} active candidates · ${state.candidates.filter((c) => c.days > 6).length} waiting over 6 days</p></section>
        <section class="panel-box c-span-7"><div class="panel-head"><h2>Hot signals today</h2><span class="spacer"></span><a class="btn ghost sm" href="#/signals">All ${s.length} ${ic('arrow-right', 'sm')}</a></div><ul class="mini-list">${hot.slice(0, 5).map((x) => `<li>${tile(x.score)}<div class="mt"><b>${esc(x.company)}</b><span>${esc(x.roles[0].title)} ×${x.roles[0].count} · ${esc(x.city)}, ${x.state}</span></div><button class="btn sm" type="button" data-open="${x.id}">${ic('eye')}View</button></li>`).join('')}</ul></section>
        <section class="panel-box c-span-5"><div class="panel-head"><h2>Interviews today</h2><span class="spacer"></span><span class="muted" style="font-size:12.5px">${interviews.length} scheduled</span></div><ul class="agenda">${interviews.map((c, i) => { const j = state.jobs.find((x) => x.id === c.job); const cl = j && state.clients.find((x) => x.id === j.client); return `<li><span class="tm">${times[i]}</span><a href="#/candidates/${c.id}" style="text-decoration:none;display:flex;gap:10px;align-items:center">${av(c.name, c.hue, 'sm')}<span><b>${esc(c.name)}</b><span>${esc(j ? j.title : c.role)}${cl ? ' · ' + esc(cl.name) : ''}</span></span></a></li>`; }).join('')}</ul></section>
      </div></div>`;
    const kn = $('#k-new'), kh = $('#k-hot');
    M.flap(kn, String(state.signals.length), { instant: true }); M.flap(kh, String(hot.length), { instant: true, cls: 'fl-sig' });
    const host = $('#ch-place');
    placementsChart(host);
    let tableOn = false;
    $('#tbl-toggle').addEventListener('click', (e) => {
      tableOn = !tableOn; e.currentTarget.setAttribute('aria-pressed', tableOn);
      if (tableOn) host.innerHTML = `<table class="tbl-view"><thead><tr><th>Week of</th><th>Field labor</th><th>Licensed trades</th><th>Total</th></tr></thead><tbody>${D.WEEKS.map((w, i) => `<tr><td>${w}</td><td class="num">${D.PLACEMENTS.industrial[i]}</td><td class="num">${D.PLACEMENTS.trades[i]}</td><td class="num">${D.PLACEMENTS.industrial[i] + D.PLACEMENTS.trades[i]}</td></tr>`).join('')}</tbody></table>`;
      else placementsChart(host);
    });
    main.onclick = (e) => { const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; const o = e.target.closest('[data-open]'); if (o) { location.hash = '#/signals'; setTimeout(() => App.openSignal(o.dataset.open), 80); } };
    if (!M.reduced) $$('.fbar', main).forEach((b, i) => b.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 420, delay: 60 + i * 40, easing: M.EASE_OUT, fill: 'backwards' }));
  };
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const h = $('#ch-place'); if (h && $('svg', h)) placementsChart(h); }, 150); });

  // ================= Candidates =================
  const STAGES = ['applied', 'screened', 'submitted', 'interview', 'offer', 'placed'];
  const stars = (n) => `<span class="stars" aria-label="${n} of 5">${Array.from({ length: n }, () => ic('star')).join('')}</span>`;
  function ccardHTML(c) {
    return `<div class="kcard" data-id="${c.id}" data-flip="${c.id}" tabindex="0" aria-label="${esc(c.name)}, ${esc(c.role)}, ${STAGE_LABEL[c.stage]}">
      <div class="kt">${av(c.name, c.hue)}<div class="kn">${esc(c.name)}<div class="ks" style="margin-top:2px">${esc(c.role)}</div></div><span class="kgrip" aria-hidden="true">${ic('grip-vertical', 'sm')}</span><button class="btn ghost sm icon more" type="button" data-cmore="${c.id}" aria-label="Actions for ${esc(c.name)}" aria-haspopup="menu" aria-expanded="false">${ic('ellipsis')}</button></div>
      <div class="ks">${ic('map-pin', 'sm')}<span>${esc(c.city)} · $${c.pay}/hr</span></div>
      <div class="kf">${stars(c.rating)}<span class="sp"></span><span class="days ${c.days > 6 ? 'stale' : ''}">${ic('clock', 'sm')}<span class="num">${c.days}d</span></span></div>
    </div>`;
  }
  function renderPipeline(main) {
    App.crumbs(['Candidates', 'Pipeline']);
    main.innerHTML = `<div class="feed" style="min-height:100%">
      <div class="toolbar" style="background:var(--surface);border-bottom:1px solid var(--line);padding:12px 20px"><h2 style="font-size:17px">Candidate pipeline</h2><span class="muted" style="font-size:12.5px;margin-left:6px"><span class="num">${state.candidates.length}</span> active</span><span class="sp"></span><button class="btn" type="button" data-toast="Upload a resume and Flagstop parses it in seconds (prototype)">${ic('file-text')}Parse a resume</button><button class="btn primary" type="button" data-toast="New candidate form (prototype)">${ic('plus')}Add candidate</button></div>
      <div class="kanban cand-kanban" id="ckanban">${STAGES.map((k) => { const items = state.candidates.filter((c) => c.stage === k); return `<section class="col ${k === 'placed' ? 'won' : ''}" data-col="${k}" aria-label="${STAGE_LABEL[k]}"><div class="col-head"><span class="stop" aria-hidden="true"></span>${STAGE_LABEL[k]}<span class="num">${items.length}</span></div><div class="col-body">${items.map(ccardHTML).join('') || '<div class="col-empty">Drag a candidate here</div>'}</div></section>`; }).join('')}</div></div>`;
    const root = $('#ckanban');
    M.kanban(root, { onDrop: (id, from, to) => moveCand(id, from, to) });
    main.onclick = (e) => {
      const mb = e.target.closest('[data-cmore]');
      if (mb) { const c = state.candidates.find((x) => x.id === mb.dataset.cmore); menu(mb, [{ icon: 'eye', label: 'Open profile', run: () => (location.hash = '#/candidates/' + c.id) }, '-', ...STAGES.filter((k) => k !== c.stage).map((k) => ({ icon: 'arrow-right', label: `Move to ${STAGE_LABEL[k]}`, run: () => { const card = $(`.kcard[data-id="${c.id}"]`), body = $(`[data-col="${k}"] .col-body`); M.flip(root, () => { const em = $('.col-empty', body); if (em) em.remove(); body.prepend(card); }, { enter: false }); moveCand(c.id, c.stage, k); } }))], { align: 'right' }); return; }
      const card = e.target.closest('.kcard');
      if (card && !(root._lastDrag && performance.now() - root._lastDrag < 350)) location.hash = '#/candidates/' + card.dataset.id;
    };
    main.onkeydown = (e) => { const c = e.target.closest('.kcard'); if (c && e.key === 'Enter') location.hash = '#/candidates/' + c.dataset.id; if (c && e.key === ' ') { e.preventDefault(); $('[data-cmore]', c).click(); } };
  }
  function moveCand(id, from, to) {
    const c = state.candidates.find((x) => x.id === id);
    if (!c || from === to) return;
    c.stage = to; c.days = 0;
    STAGES.forEach((k) => { const col = $(`[data-col="${k}"]`); if (!col) return; const n = state.candidates.filter((x) => x.stage === k).length; $('.col-head .num', col).textContent = n; const body = $('.col-body', col); if (!n && !$('.kcard', body) && !$('.col-empty', body)) body.innerHTML = '<div class="col-empty">Drag a candidate here</div>'; });
    const card = $(`.kcard[data-id="${id}"]`); if (card) { const d = $('.days', card); if (d) { d.classList.remove('stale'); $('.num', d).textContent = '0d'; } }
    if (to === 'placed') toast('', { ok: true, icon: 'circle-check', big: true, html: `<span class="flap-host" id="pl-flap"></span><br><b>${esc(c.name)} placed</b><small>${esc(c.role)} · starts Monday · job site orientation booked</small>`, action: 'Undo', onAction: () => { c.stage = from; App.render(); } });
    else toast(`${c.name} moved to ${STAGE_LABEL[to]}`, { icon: 'arrow-right', action: 'Undo', onAction: () => { c.stage = from; App.render(); } });
    const pf = $('#pl-flap'); if (pf) { M.flap(pf, 'OFFER ', { instant: true, cls: 'fl-ok' }); setTimeout(() => M.flap(pf, 'PLACED', { cls: 'fl-ok' }), 80); }
  }

  function renderProfile(main, id) {
    const c = state.candidates.find((x) => x.id === id);
    if (!c) { location.hash = '#/candidates'; return; }
    App.crumbs(['Candidates', esc(c.name)]);
    const si = STAGES.indexOf(c.stage);
    const job = state.jobs.find((j) => j.id === c.job);
    const first = c.name.split(' ')[0], last = c.name.split(' ').slice(-1)[0];
    const file = `${first}_${last}_resume.pdf`;
    const matches = state.jobs.filter((j) => j.status !== 'filled').map((j) => ({ j, pct: 64 + ((App.hueOf(j.title + c.name) % 33)) })).sort((a, b) => b.pct - a.pct).slice(0, 3);
    const ex = c.exp[0];
    main.innerHTML = `<div class="page"><div class="profile">
      <section class="panel-box prof-head" style="display:grid">
        ${av(c.name, c.hue, 'lg')}
        <div><h2>${esc(c.name)}</h2><div class="sub"><span>${ic('briefcase', 'sm')}${esc(c.role)} · ${c.years} yrs</span><span>${ic('map-pin', 'sm')}${esc(c.city)}</span><span>${ic('dollar-sign', 'sm')}<span class="num">$${c.pay}</span>/hr wanted</span><span>${ic('calendar', 'sm')}Available: ${esc(c.avail)}</span></div></div>
        <div class="acts"><button class="btn" type="button" data-p="email">${ic('mail')}Email</button><button class="btn" type="button" data-p="stage" aria-haspopup="menu" aria-expanded="false">${ic('arrow-right')}Move stage</button><button class="btn primary" type="button" data-p="submit" aria-haspopup="menu" aria-expanded="false">${ic('send')}Submit to job</button></div>
        <div class="line-track" aria-label="Pipeline progress: ${STAGE_LABEL[c.stage]}"><div class="stops"><span class="done-line" style="width:calc(${(si / 5) * 100}% * 5 / 6)"></span>${STAGES.map((k, i) => `<div class="stp ${i < si ? 'done' : i === si ? 'cur' : ''}"><i></i>${STAGE_LABEL[k]}<small>${i < si ? 'Dec ' + (8 + i * 2) : i === si ? c.days + 'd here' : ''}</small></div>`).join('')}</div></div>
      </section>
      <div style="display:grid;gap:16px;align-content:start;min-width:0">
        <section class="panel-box"><div class="panel-head"><h2>${ic('sparkles')} Resume, parsed</h2><span class="spacer"></span><span class="badge b-ok">${ic('circle-check')}14 fields</span></div>
          <div class="parse-note"><span class="file">${ic('file-text', 'sm')}${esc(file)}</span><span>· parsed in <span class="num">1.8</span> s · fields highlighted below were read from the file</span></div>
          <div class="fields">
            <div><div class="k">Full name</div><div class="v">${esc(c.name)}</div></div>
            <div><div class="k">Email</div><div class="v" style="overflow:hidden;text-overflow:ellipsis">${esc(first.toLowerCase())}.${esc(last.toLowerCase())}@mail.example</div></div>
            <div><div class="k">Phone</div><div class="v num">(614) 555-01${String(20 + (App.hueOf(c.name) % 70)).padStart(2, '0')}</div></div>
            <div><div class="k">Current role</div><div class="v">${esc(ex.title)}</div></div>
            <div><div class="k">Experience</div><div class="v"><span class="num">${c.years}</span> years</div></div>
            <div><div class="k">Travel</div><div class="v">${c.avail === 'Travel OK' ? 'Will travel to job sites' : 'Local job sites'}</div></div>
          </div>
          <p class="ai-sum">${esc(first)} has <mark class="hl">${c.years} years</mark> as a <mark class="hl">${esc(c.role.toLowerCase())}</mark>, most recently at <mark class="hl">${esc(ex.company)}</mark>. Holds <mark class="hl">${esc(c.certs[0])}</mark>${c.certs[1] ? ` and <mark class="hl">${esc(c.certs[1])}</mark>` : ''}. Strongest on ${esc(c.skills[0].name.toLowerCase())} and ${esc(c.skills[1].name.toLowerCase())}. Wants <mark class="hl">$${c.pay}/hr</mark>, available <mark class="hl">${esc(c.avail.toLowerCase())}</mark>.</p>
        </section>
        <section class="panel-box"><div class="panel-head"><h2>Skills found</h2><span class="spacer"></span><span class="muted" style="font-size:12px">confidence</span></div><div class="panel-body skills">${c.skills.map((s) => `<div class="skill"><span>${esc(s.name)}</span><span class="trk"><span class="fil" style="width:${Math.round(s.conf * 100)}%"></span></span><span class="pc">${Math.round(s.conf * 100)}%</span></div>`).join('')}</div></section>
        <section class="panel-box"><div class="panel-head"><h2>Experience</h2></div><div class="panel-body"><ul class="timeline">${c.exp.map((e) => `<li><i></i><div><b>${esc(e.title)}</b><span>${esc(e.company)}</span></div><span class="yr">${e.from}–${e.to}</span></li>`).join('')}</ul><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">${c.certs.map((x) => `<span class="badge">${ic('award')}${esc(x)}</span>`).join('')}</div></div></section>
      </div>
      <div style="display:grid;gap:16px;align-content:start;min-width:0">
        <section class="panel-box"><div class="panel-head"><h2>Details</h2></div><div class="panel-body"><dl class="kv"><dt>Stage</dt><dd>${STAGE_LABEL[c.stage]}</dd><dt>Job</dt><dd>${job ? esc(job.title) : 'Not submitted'}</dd><dt>Source</dt><dd>${esc(c.source)}</dd><dt>Rating</dt><dd>${c.rating} / 5</dd><dt>Recruiter</dt><dd>${esc(team(job ? job.owner : 'u2').name)}</dd><dt>Work authorization</dt><dd>Verified</dd></dl></div></section>
        <section class="panel-box"><div class="panel-head"><h2>Best-matching jobs</h2></div><ul class="match">${matches.map(({ j, pct }) => `<li>${coAv(state.clients.find((x) => x.id === j.client)?.name || 'Job')}<div class="mt"><b>${esc(j.title)}</b><span>${esc(state.clients.find((x) => x.id === j.client)?.name || '')} · $${j.pay}/hr</span></div><span class="pct">${pct}%</span></li>`).join('')}</ul></section>
        <section class="panel-box"><div class="panel-head"><h2>Activity</h2></div><ul class="agenda"><li><span class="tm">Today</span><div><b>Resume parsed</b><span>14 fields filled automatically</span></div></li><li><span class="tm">Dec 16</span><div><b>Phone screen passed</b><span>Marcus Hale: "Strong references from the foreman, wants a long project."</span></div></li><li><span class="tm">Dec 12</span><div><b>Applied</b><span>${esc(c.source)}</span></div></li></ul></section>
      </div>
    </div></div>`;
    if (!M.reduced) { const dl = $('.done-line', main); if (dl) dl.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 520, easing: M.EASE_OUT }); }
    main.onclick = (e) => {
      const b = e.target.closest('[data-p]'); if (!b) return;
      if (b.dataset.p === 'email') toast(`Email draft to ${c.name} opened (prototype)`, { icon: 'mail' });
      if (b.dataset.p === 'stage') menu(b, STAGES.filter((k) => k !== c.stage).map((k) => ({ icon: 'arrow-right', label: `Move to ${STAGE_LABEL[k]}`, run: () => { const from = c.stage; c.stage = k; c.days = 0; App.render(); toast(`${c.name} moved to ${STAGE_LABEL[k]}`, { icon: 'arrow-right', action: 'Undo', onAction: () => { c.stage = from; App.render(); } }); } })), { align: 'right' });
      if (b.dataset.p === 'submit') menu(b, matches.map(({ j, pct }) => ({ icon: 'send', label: `${j.title} · ${pct}%`, run: () => { c.job = j.id; if (STAGES.indexOf(c.stage) < 2) c.stage = 'submitted'; App.render(); toast(`${c.name} submitted to ${j.title}`, { icon: 'send', ok: true }); } })), { align: 'right', title: 'Submit to' });
    };
  }
  App.views.candidates = function (main, params) { if (params[0]) renderProfile(main, params[0]); else renderPipeline(main); };

  // ================= Jobs =================
  const jobSort = { key: 'age', dir: 1 };
  let jobFilter = 'all', jobQ = '';
  App.views.jobs = function (main) {
    App.crumbs(['Jobs']);
    const cl = (id) => state.clients.find((c) => c.id === id);
    const cols = [['title', 'Job order'], ['client', 'Client'], ['fill', 'Filled'], ['pay', 'Pay / bill'], ['age', 'Age'], ['owner', 'Recruiter'], ['status', 'Status']];
    const by = { title: (j) => j.title, client: (j) => cl(j.client)?.name || '', fill: (j) => j.filled / j.openings, pay: (j) => j.pay, age: (j) => j.age, owner: (j) => team(j.owner).name, status: (j) => j.status };
    const draw = () => {
      let rows = state.jobs.filter((j) => (jobFilter === 'all' || j.status === jobFilter) && (!jobQ || (j.title + ' ' + (cl(j.client)?.name || '')).toLowerCase().includes(jobQ)));
      rows.sort((a, b) => { const x = by[jobSort.key](a), y = by[jobSort.key](b); return (x > y ? 1 : x < y ? -1 : 0) * jobSort.dir; });
      const c = (s) => state.jobs.filter((j) => s === 'all' || j.status === s).length;
      $('#jobs-seg').innerHTML = [['all', 'All'], ['open', 'Open'], ['hold', 'On hold'], ['filled', 'Filled']].map(([k, l]) => `<button type="button" data-jf="${k}" aria-pressed="${jobFilter === k}">${l}<span class="n">${c(k)}</span></button>`).join('');
      $('#jobs-body').innerHTML = rows.length ? rows.map((j) => { const p = j.filled / j.openings; const o = team(j.owner); return `<tr class="${j.fresh ? 'fresh' : ''}" data-job="${j.id}" tabindex="0"><td><div class="t-main">${esc(j.title)}</div><div class="t-sub">JO-${j.no}</div></td><td>${esc(cl(j.client)?.name || '')}${j.fresh ? ' <span class="pill new">New client</span>' : ''}</td><td><div class="meter"><span class="trk"><span class="fil ${p >= 1 ? 'ok' : p < 0.4 ? 'warn' : ''}" style="width:${p * 100}%"></span></span><span class="num">${j.filled}/${j.openings}</span></div></td><td class="num">${money(j.pay)} / ${money(j.bill)}</td><td class="num">${j.age}d</td><td><span style="display:inline-flex;gap:8px;align-items:center">${av(o.name, o.hue, 'sm')}${esc(o.name.split(' ')[0])}</span></td><td><span class="pill ${j.status}">${{ open: 'Open', hold: 'On hold', filled: 'Filled' }[j.status]}</span></td></tr>`; }).join('') : `<tr><td colspan="7"><div class="empty" style="margin:12px"><h3>No job orders match</h3><p>Try another status or clear the search.</p></div></td></tr>`;
      $$('#jobs-head th').forEach((th) => { if (th.dataset.k === jobSort.key) th.setAttribute('aria-sort', jobSort.dir > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); });
    };
    main.innerHTML = `<div class="page"><div class="page-head"><div><h2>Job orders</h2><p>${state.jobs.filter((j) => j.status === 'open').length} open across ${state.clients.length} clients</p></div><div class="actions"><button class="btn primary" type="button" data-toast="New job order form (prototype)">${ic('plus')}New job order</button></div></div>
      <section class="panel-box"><div class="panel-head" style="flex-wrap:wrap"><div class="seg" id="jobs-seg" role="group" aria-label="Status"></div><span class="spacer"></span><input class="input" style="width:240px;height:32px" type="search" id="jobs-q" placeholder="Search jobs or clients" aria-label="Search jobs" value="${esc(jobQ)}"></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr id="jobs-head">${cols.map(([k, l]) => `<th data-k="${k}" scope="col"><button type="button">${l}${ic('arrow-up-down', 'sort-i')}</button></th>`).join('')}</tr></thead><tbody id="jobs-body"></tbody></table></div></section></div>`;
    draw();
    main.onclick = (e) => {
      const f = e.target.closest('[data-jf]'); if (f) { jobFilter = f.dataset.jf; draw(); return; }
      const th = e.target.closest('th[data-k]'); if (th) { jobSort.dir = jobSort.key === th.dataset.k ? -jobSort.dir : 1; jobSort.key = th.dataset.k; draw(); return; }
      const tr = e.target.closest('tr[data-job]'); if (tr) openJob(tr.dataset.job);
    };
    main.onkeydown = (e) => { const tr = e.target.closest('tr[data-job]'); if (tr && e.key === 'Enter') openJob(tr.dataset.job); };
    $('#jobs-q').addEventListener('input', (e) => { jobQ = e.target.value.trim().toLowerCase(); draw(); });
  };
  function openJob(id) {
    const j = state.jobs.find((x) => x.id === id), cl = state.clients.find((c) => c.id === j.client), o = team(j.owner);
    const cands = state.candidates.filter((c) => c.job === id);
    const margin = ((j.bill - j.pay) / j.bill) * 100;
    const d = App.openDrawer(`<div class="dr-head">${coAv(cl ? cl.name : 'Job', 'lg')}<div class="co-t"><h2 id="dr-title">${esc(j.title)}</h2><div class="meta"><span>${ic('building-2', 'sm')}${esc(cl ? cl.name : '')}</span><span>${ic('map-pin', 'sm')}${esc(cl ? cl.city : '')}</span><span>${ic('clock', 'sm')}Open ${j.age}d</span></div></div><button class="icon-btn" type="button" data-x aria-label="Close panel">${ic('x')}</button></div>
      <div class="dr-body"><section class="dr-sec"><h3>${ic('briefcase')}Order</h3><dl class="kv"><dt>Openings</dt><dd>${j.filled} of ${j.openings} filled</dd><dt>Pay rate</dt><dd class="num">${money(j.pay)}/hr</dd><dt>Bill rate</dt><dd class="num">${money(j.bill)}/hr</dd><dt>Gross margin</dt><dd class="num">${margin.toFixed(1)}%</dd><dt>Recruiter</dt><dd>${esc(o.name)}</dd></dl></section>
      <section class="dr-sec"><h3>${ic('users')}Candidates on this order<span class="r">${cands.length}</span></h3>${cands.length ? `<ul class="mini-list" style="margin:0 -16px">${cands.map((c) => `<li>${av(c.name, c.hue)}<div class="mt"><b>${esc(c.name)}</b><span>${STAGE_LABEL[c.stage]} · ${esc(c.city)}</span></div><a class="btn sm" href="#/candidates/${c.id}">Profile</a></li>`).join('')}</ul>` : `<div class="empty" style="padding:24px"><h3>No candidates yet</h3><p>Matching candidates appear here once submitted.</p></div>`}</section></div>
      <div class="dr-foot"><button class="btn primary" type="button" data-toast="Flagstop is searching your bench for matches (prototype)">${ic('target')}Find matches</button><span class="sp"></span><button class="btn" type="button" data-toast="Job order put on hold (prototype)">On hold</button></div>`);
    $('[data-x]', d).addEventListener('click', () => App.closeDrawer());
  }

  // ================= Clients =================
  App.views.clients = function (main) {
    App.crumbs(['Clients']);
    const rows = state.clients.map((c) => { const jobs = state.jobs.filter((j) => j.client === c.id && j.status !== 'filled'); return { c, jobs, open: jobs.reduce((a, j) => a + j.openings - j.filled, 0) }; });
    main.innerHTML = `<div class="page"><div class="page-head"><div><h2>Clients</h2><p>${state.clients.length} accounts · ${state.clients.filter((c) => c.health === 'watch').length} to watch</p></div><div class="actions"><a class="btn" href="#/signals/prospects">${ic('square-kanban')}Prospects board</a><button class="btn primary" type="button" data-toast="New client form (prototype)">${ic('plus')}Add client</button></div></div>
      <section class="panel-box"><div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col"><button type="button">Client</button></th><th scope="col"><button type="button">Industry</button></th><th scope="col"><button type="button">Open orders</button></th><th scope="col"><button type="button">Fill rate (90 days)</button></th><th scope="col"><button type="button">Health</button></th><th scope="col"><button type="button">Account owner</button></th><th scope="col"><button type="button">Client since</button></th></tr></thead><tbody>
      ${rows.map(({ c, jobs, open }) => { const o = team(c.owner); return `<tr class="${c.fresh ? 'fresh' : ''}"><td><span style="display:inline-flex;gap:10px;align-items:center">${coAv(c.name)}<span><span class="t-main">${esc(c.name)}</span><br><span class="t-sub">${esc(c.city)}</span></span></span></td><td>${esc(c.industry)}</td><td><span class="num">${jobs.length}</span> <span class="t-sub">· ${open} seats</span></td><td>${c.fresh ? '<span class="t-sub">No history yet</span>' : `<div class="meter"><span class="trk"><span class="fil ${c.fillRate >= 0.85 ? 'ok' : c.fillRate < 0.65 ? 'warn' : ''}" style="width:${c.fillRate * 100}%"></span></span><span class="num">${Math.round(c.fillRate * 100)}%</span></div>`}</td><td><span class="pill ${c.health}">${{ strong: 'Strong', steady: 'Steady', watch: 'Watch', new: 'New' }[c.health]}</span></td><td><span style="display:inline-flex;gap:8px;align-items:center">${av(o.name, o.hue, 'sm')}${esc(o.name)}</span></td><td class="num">${c.since}</td></tr>`; }).join('')}
      </tbody></table></div></section></div>`;
  };

  // ================= Settings =================
  App.views.settings = function (main) {
    App.crumbs(['Settings']);
    const theme = document.documentElement.getAttribute('data-theme') || 'system';
    const srcs = [['Google Jobs', '#2F6FDB', 'G', true, '612 posts scanned this morning'], ['Adzuna', '#1F8A5B', 'A', true, '288 posts scanned this morning'], ['Greenhouse / Lever', '#3A4A66', 'GL', true, '141 boards watched'], ['Company career pages', '#A8650A', 'C', true, 'Slower today: 3 pages timed out']];
    main.innerHTML = `<div class="page"><div class="page-head"><div><h2>Settings</h2><p>Workspace: Ridgebeam Trade Staffing</p></div></div>
      <div class="settings"><nav class="set-nav" aria-label="Settings sections">${['Workspace', 'Team', 'Sources', 'Privacy', 'Notifications', 'Appearance', 'Shortcuts'].map((s, i) => `<a href="#set-${s.toLowerCase()}" data-set="${s.toLowerCase()}" ${i === 0 ? 'aria-current="true"' : ''}>${s}</a>`).join('')}</nav>
      <div style="display:grid;gap:16px;min-width:0">
        <section class="panel-box set-sec" id="set-workspace"><div class="panel-head"><h2>Workspace</h2></div><div class="panel-body" style="display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))"><label class="field">Agency name<input class="input" value="Ridgebeam Trade Staffing"></label><label class="field">Niche<input class="input" value="Commercial construction: electrical, mechanical, structure, heavy civil"></label><label class="field">Territory<input class="input" value="Central Ohio and Indianapolis"></label><label class="field">Morning run time<select class="select"><option>5:00 AM</option><option selected>6:00 AM</option><option>7:00 AM</option></select></label></div></section>
        <section class="panel-box set-sec" id="set-team"><div class="panel-head"><h2>Team</h2><span class="spacer"></span><button class="btn sm" type="button" data-toast="Invite sent (prototype)">${ic('user-plus')}Invite</button></div>${D.TEAM.map((t) => `<div class="set-row"><span style="display:flex;gap:12px;align-items:center">${av(t.name, t.hue, 'md')}<span><b>${t.name}</b><span class="d">${t.role}</span></span></span><select class="select sm" aria-label="Role for ${t.name}"><option ${t.id === 'u1' ? 'selected' : ''}>Admin</option><option ${t.id !== 'u1' ? 'selected' : ''}>Member</option></select></div>`).join('')}</section>
        <section class="panel-box set-sec" id="set-sources"><div class="panel-head"><h2>Signal sources</h2></div>${srcs.map(([n, col, l, on, d]) => `<div class="set-row"><span style="display:flex;gap:12px;align-items:center"><span class="src-logo" style="background:${col}">${l}</span><span><b>${n}</b><span class="d">${d}</span></span></span><label class="switch"><input type="checkbox" ${on ? 'checked' : ''} aria-label="${n}" data-src="${n}"><span></span></label></div>`).join('')}</section>
        <section class="panel-box set-sec" id="set-privacy"><div class="panel-head"><h2>Data sources and privacy</h2><span class="spacer"></span><span class="badge b-ok">${ic('shield-check')}4 licensed sources</span></div>
          ${[['Your database (Flagstop ATS)', '#22355A', 'DB', 'Connected', 'Past applicants and placements: 2,418 tradespeople'], ['Careers page applicants', '#0F7A51', 'AP', 'Connected', 'New applications sync every 15 minutes'], ['Apollo', '#3A4A66', 'A', 'Connected', 'Licensed API · business contact and work history data'], ['Ohio + Indiana licence registries', '#92560A', 'LR', 'Connected', 'Public records: electrician, plumber and HVAC licence lookups']].map(([n, col, l, st, d]) => `<div class="set-row"><span style="display:flex;gap:12px;align-items:center"><span class="src-logo" style="background:${col}">${l}</span><span><b>${n}</b><span class="d">${d}</span></span></span><span class="badge b-ok">${ic('link', 'sm')}${st}</span></div>`).join('')}
          <div class="set-row"><span style="display:flex;gap:12px;align-items:center"><span class="src-logo" style="background:#8894AA">${ic('unplug', 'sm')}</span><span><b>LinkedIn and Indeed</b><span class="d">Not used. Flagstop never scrapes job boards or social profiles for people.</span></span></span><span class="badge">${ic('lock', 'sm')}Blocked</span></div>
          ${[['Licensed sources only', 'Candidates come only from your database, your applicants, licensed data partners and public licence registries. No LinkedIn or Indeed scraping.', true, true], ['Human approval for every message', 'A recruiter approves each message before it can be copied or sent. Nothing sends automatically.', true, true], ['Honor candidate opt-outs', 'Every message carries an opt-out line. People who reply STOP or UNSUBSCRIBE are never matched again.', true, true], ['Delete on request (CCPA / GDPR)', 'Delete a person and their match history within 30 days of a request. 2 requests completed this month, both within 2 days.', true, false], ['Forget unmatched external profiles after 90 days', 'People found through Apollo who never enter your pipeline are removed automatically.', true, false]].map(([n, d, on, locked]) => `<div class="set-row"><span><b>${n}${locked ? ` <span class="lock-note">${ic('lock', 'sm')}Always on</span>` : ''}</b><span class="d">${d}</span></span><label class="switch"><input type="checkbox" ${on ? 'checked' : ''} ${locked ? 'disabled' : ''} aria-label="${n}" data-priv="${n}"><span></span></label></div>`).join('')}
          <div class="set-row"><span><b>Handle a deletion request</b><span class="d">Removes the person from Flagstop, pools and matches, and logs the request for your records.</span></span><button class="btn sm" type="button" data-toast="Deletion request form (prototype)">${ic('trash-2')}New request</button></div></section>
        <section class="panel-box set-sec" id="set-notifications"><div class="panel-head"><h2>Notifications</h2></div>${[['Morning digest email', 'At 6:15 AM with the day\'s hot signals', true], ['Instant alert for 80+ signals', 'Push and email the moment a hot signal lands', true], ['Slack #bd-leads', 'Post every hot signal to the channel', false], ['Weekly results', 'Monday summary: prospects added, meetings, wins', true]].map(([n, d, on]) => `<div class="set-row"><span><b>${n}</b><span class="d">${d}</span></span><label class="switch"><input type="checkbox" ${on ? 'checked' : ''} aria-label="${n}" data-notif="${n}"><span></span></label></div>`).join('')}</section>
        <section class="panel-box set-sec" id="set-appearance"><div class="panel-head"><h2>Appearance</h2></div><div class="set-row"><span><b>Theme</b><span class="d">Follow the system, or pick one</span></span><div class="seg" role="group" aria-label="Theme">${[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button type="button" data-theme-pick="${k}" aria-pressed="${theme === k}">${l}</button>`).join('')}</div></div></section>
        <section class="panel-box set-sec" id="set-shortcuts"><div class="panel-head"><h2>Keyboard shortcuts</h2><span class="spacer"></span><button class="btn sm" type="button" id="all-keys">${ic('keyboard')}Show all</button></div><div class="keys">${[[App.isMac ? '⌘ K' : 'Ctrl K', 'Search and commands'], ['G S', 'Hiring Signals'], ['J K', 'Move through signals'], ['A', 'Add as prospect'], ['E', 'Dismiss'], ['N', 'New saved search']].map(([k, l]) => `<div><span>${l}</span><span class="k">${k.split(' ').map((x) => `<kbd>${x}</kbd>`).join('')}</span></div>`).join('')}</div></section>
      </div></div></div>`;
    main.onclick = (e) => {
      const t = e.target.closest('[data-theme-pick]'); if (t) { App.setTheme(t.dataset.themePick); return; }
      if (e.target.closest('#all-keys')) App.shortcuts();
      const a = e.target.closest('[data-set]'); if (a) { e.preventDefault(); $$('.set-nav a').forEach((x) => x.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true'); $('#set-' + a.dataset.set).scrollIntoView({ behavior: M.reduced ? 'auto' : 'smooth', block: 'start' }); }
    };
    main.onchange = (e) => { const s = e.target.closest('[data-src],[data-notif],[data-priv]'); if (s) toast(`${s.dataset.src || s.dataset.notif || s.dataset.priv} ${s.checked ? 'on' : 'off'}`, { icon: s.checked ? 'circle-check' : 'circle-x', ms: 1800 }); };
  };
})();
