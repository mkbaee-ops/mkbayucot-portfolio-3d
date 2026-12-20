/* Flagstop: Candidate Finder (matches for a job, signal or saved search), talent pools, candidate message drafts. */
(function () {
  'use strict';
  const App = window.FSApp, M = window.FSMotion, D = window.FS, F = window.FSF;
  const { state, ic, esc, av, money, team, $, $$, toast, menu } = App;

  state.finder = { type: 'signal', id: 'sig1', sources: new Set(['database', 'applied', 'apollo', 'registry']), dist: 25, avail: 'any', min: 60, added: new Set(), notFit: new Map(), ran: new Set(), approved: new Set(), addedToday: 0 };
  state.pools = F.POOLS.map((p) => ({ ...p }));

  // ---------- targets ----------
  const cityKey = (s) => `${s.city}, ${s.state}`;
  function targetOf(type, id) {
    if (type === 'signal') {
      const s = state.signals.find((x) => x.id === id) || state.signals[0];
      const r = s.roles[0];
      return { type, id: s.id, title: r.title, city: cityKey(s), payMin: r.payMin, payMax: r.payMax, label: s.company, sub: `${r.title} · ${s.city}, ${s.state} · ${D.payRange(r.payMin, r.payMax)} · ${r.count} opening${r.count > 1 ? 's' : ''}`, openings: r.count };
    }
    if (type === 'job') {
      const j = state.jobs.find((x) => x.id === id) || state.jobs[0];
      const cl = state.clients.find((c) => c.id === j.client);
      return { type, id: j.id, title: j.title, city: cl ? cl.city : 'Columbus, OH', payMin: j.pay, payMax: +(j.pay + 1.5).toFixed(2), label: `${j.title}, ${cl ? cl.name : ''}`, sub: `JO-${j.no} · ${cl ? cl.city : ''} · ${money(j.pay)}/hr · ${j.openings - j.filled} seat${j.openings - j.filled === 1 ? '' : 's'} open`, openings: j.openings - j.filled };
    }
    const s = state.searches.find((x) => x.id === id) || state.searches[0];
    return { type: 'search', id: s.id, title: s.keywords.join(' '), city: s.locations[0], payMin: s.payMin, payMax: s.payMax, radius: s.radius, label: s.name, sub: `${s.keywords.slice(0, 3).join(', ')} · ${s.locations.join(', ')} · ${s.radius} mi`, openings: 0 };
  }
  const cache = new Map();
  function matchesFor(t, radius) {
    const key = `${t.type}:${t.id}:${radius || 40}`;
    if (!cache.has(key)) cache.set(key, F.match({ ...t, radius: radius || 40 }));
    return cache.get(key);
  }
  const roleNoun = (title) => D.lower(title.split(',')[0].replace(/ \/ /g, '/'));
  const plural = (w, n) => (n === 1 ? w : w.endsWith('y') ? w.slice(0, -1) + 'ies' : w.endsWith('s') ? w : w + 's');

  // used by the signal panel and the company outreach draft
  App.readyFor = function (signal) {
    const t = targetOf('signal', signal.id);
    const list = matchesFor(t, 25).filter((m) => !state.finder.notFit.has(m.p.id));
    const db = list.filter((m) => m.p.source === 'database').length;
    const far = list.length ? Math.ceil(Math.max(...list.map((m) => m.dist)) / 5) * 5 : 0;
    return { list, db, ext: list.length - db, within: far, noun: plural(roleNoun(t.title), list.length) };
  };

  // ---------- small parts ----------
  const SRC = F.SOURCES;
  const srcTag = (s) => `<span class="src src-${s}">${ic(SRC[s].icon, 'sm')}${SRC[s].label}</span>`;
  const fitHTML = (fit, cls = '') => `<span class="fit ${cls}" role="img" aria-label="Fit ${fit} out of 100"><b class="mono">${fit}</b><span class="fit-trk"><span class="fit-fil" style="width:${fit}%"></span></span></span>`;
  App.srcTag = srcTag; App.fitHTML = fitHTML;

  App.readyHTML = function (s) {
    const r = App.readyFor(s);
    const id = s.id;
    if (!r.list.length) return `<section class="dr-sec"><h3>${ic('users')}Ready candidates</h3><div class="empty" style="padding:20px"><h3>No ready candidates within 25 mi</h3><p>Widen the radius in Candidate Finder or start a talent pool for this role.</p><a class="btn sm" href="#/finder/signal/${id}">${ic('user-search')}Open Candidate Finder</a></div></section>`;
    return `<section class="dr-sec"><h3>${ic('users')}Ready candidates<span class="r"><span class="num">${r.list.length}</span> matches · <span class="num">${r.db}</span> in your database · <span class="num">${r.ext}</span> new</span></h3>
      <ul class="ready">${r.list.slice(0, 4).map((m) => `<li>${av(m.p.name, m.p.hue)}<div class="rd-main"><div class="rd-name">${esc(m.p.name)}</div><div class="rd-sub">${srcTag(m.p.source)}<span>${m.dist} mi</span><span>${esc(m.p.avail)}</span><span>${F.payText(m.p)}</span></div></div>${fitHTML(m.fit)}</li>`).join('')}</ul>
      <a class="btn ghost sm see-all" href="#/finder/signal/${id}">See all ${r.list.length} in Candidate Finder ${ic('arrow-right', 'sm')}</a></section>`;
  };

  // ---------- pipeline hand-off ----------
  function toPipelineCandidate(p, stage, jobId) {
    const fam = F.familyOf(p.role);
    const skillsBy = { electrical: ['Conduit bending', 'Commercial wiring', 'Panel terminations', 'NEC code', 'Blueprint reading'], mechanical: ['Commercial rough-in', 'Brazing and soldering', 'Rooftop units', 'Backflow testing', 'Blueprint reading'], structure: ['Layout', 'Formwork', 'Rigging', 'Fall protection', 'Blueprint reading'], civil: ['Excavator', 'Grade checking', 'GPS machine control', 'Site logistics', 'Daily inspections'] };
    const emp = ['Ridgeline Concrete', 'Bellmont Electric', 'Westmark Roofing', 'Quarry Hill Builders'][p.name.length % 4];
    return {
      id: 'cf-' + p.id + '-' + Date.now() % 100000, name: p.name, role: p.role, city: p.city, stage, days: 0, years: p.years, pay: p.pay, avail: p.avail,
      source: 'Candidate Finder · ' + SRC[p.source].label, rating: p.rating || 4,
      skills: skillsBy[fam].map((s, i) => ({ name: s, conf: +(0.95 - i * 0.05).toFixed(2) })), certs: p.certs.length ? p.certs : ['OSHA 10'],
      exp: [{ title: p.role, company: emp, from: 2026 - Math.min(p.years, 4), to: 'now' }, { title: p.role, company: 'Harmon Mechanical', from: 2026 - p.years, to: 2026 - Math.min(p.years, 4) }], hue: p.hue, job: jobId || null, finderId: p.id
    };
  }
  App.addMatchesToJob = function (list, jobId) {
    const added = [];
    list.forEach((m) => { if (state.finder.added.has(m.p.id)) return; state.finder.added.add(m.p.id); const c = toPipelineCandidate(m.p, 'screened', jobId); state.candidates.unshift(c); added.push(c); });
    state.finder.addedToday += added.length;
    return added;
  };
  App.matchesForProspect = function (p, fallbackTitle) {
    if (p.fromSignal) { const s = state.signals.find((x) => x.id === p.fromSignal); if (s) return matchesFor(targetOf('signal', s.id), 25); }
    const city = F.GEO[p.city] ? p.city : 'Columbus, OH';
    return F.match({ title: fallbackTitle, city, radius: 30 });
  };

  // ---------- Finder page ----------
  let streaming = [];
  function stopStream() { streaming.forEach(clearTimeout); streaming = []; }

  function filtered(list) {
    const f = state.finder;
    return list.filter((m) => f.sources.has(m.p.source) && m.dist <= f.dist && m.fit >= f.min && !f.notFit.has(m.p.id) && (f.avail === 'any' || (f.avail === 'now' ? m.p.avail === 'Now' : ['Now', 'In 1 week', 'In 2 weeks'].includes(m.p.avail))));
  }

  function rowHTML(m, t, opts = {}) {
    const p = m.p, added = state.finder.added.has(p.id);
    return `<article class="crow${opts.lit ? ' lit' : ''}${added ? ' is-added' : ''}" data-flip="${p.id}" data-pid="${p.id}" role="listitem" aria-label="${esc(p.name)}, fit ${m.fit}">
      ${fitHTML(m.fit, 'lg')}
      <div class="c-person">${av(p.name, p.hue, 'md')}<div><div class="c-name">${esc(p.name)}${opts.lit ? '<span class="badge b-new">NEW</span>' : ''}</div><div class="c-role">${esc(p.role)} · <span class="num">${p.years}</span> ${p.years === 1 ? 'yr' : 'yrs'}</div><div class="c-certs">${p.certs.slice(0, 2).map((c) => `<span class="badge">${ic('award')}${esc(c)}</span>`).join('')}</div></div></div>
      <ul class="c-why" aria-label="Why this match">${m.reasons.slice(0, 3).map((r) => `<li>${ic('check', 'sm')}<span>${esc(r)}</span></li>`).join('')}</ul>
      <dl class="c-meta"><div><dt class="sr">Source</dt><dd>${srcTag(p.source)}</dd></div><div><dt>${ic('map-pin', 'sm')}<span class="sr">Distance</span></dt><dd><span class="num">${m.dist}</span> mi</dd></div><div><dt>${ic('calendar', 'sm')}<span class="sr">Availability</span></dt><dd>${esc(p.avail)}</dd></div><div><dt>${ic('dollar-sign', 'sm')}<span class="sr">Pay expectation</span></dt><dd><span class="num">${F.payText(p)}</span></dd></div></dl>
      <div class="c-acts">${added ? `<span class="badge b-ok in-pipe">${ic('circle-check')}In pipeline</span><button class="btn ghost sm" type="button" data-cact="undo-add">${ic('undo-2')}Undo</button>` : `<button class="btn sm primary" type="button" data-cact="add"><span class="lbl-wrap"><span>${ic('user-plus')}Add to pipeline</span><span data-off>${ic('check')}Added</span></span></button>`}
        <button class="btn sm" type="button" data-cact="draft">${ic('message-square-text')}Draft message</button>
        <span class="gap" aria-hidden="true"></span>
        <button class="btn sm icon danger-out" type="button" data-cact="notfit" aria-label="Not a fit: ${esc(p.name)}" aria-haspopup="menu" aria-expanded="false">${ic('user-x')}</button></div>
    </article>`;
  }

  function boardHTML() {
    return `<section class="board finder-board" aria-label="Search results">
      <div class="cell"><span class="cap">MATCHES</span><span class="flap-host" id="fb-n">0</span></div>
      <div class="cell"><span class="cap">IN DATABASE</span><span class="flap-host" id="fb-db">0</span></div>
      <div class="cell"><span class="cap">NEW</span><span class="flap-host fl-sig" id="fb-new">0</span></div>
      <div class="cell"><span class="cap">AVG FIT</span><span class="flap-host" id="fb-avg">0</span></div>
      <div class="status" id="fb-status"><span class="live" aria-hidden="true"></span><span class="txt" role="status">Ready</span></div>
      <button class="btn run-btn" type="button" id="run-search">${ic('user-search')}Run search</button>
      <span class="prog" id="fb-prog" aria-hidden="true"></span>
    </section>`;
  }

  function targetOptions(type) {
    if (type === 'signal') return state.signals.filter((s) => !state.dismissed.has(s.id)).sort((a, b) => b.score - a.score).slice(0, 25).map((s) => [s.id, `${s.company} · ${s.roles[0].title}`]);
    if (type === 'job') return state.jobs.filter((j) => j.status !== 'filled').map((j) => [j.id, `JO-${j.no} · ${j.title} · ${state.clients.find((c) => c.id === j.client)?.name || ''}`]);
    return state.searches.map((s) => [s.id, s.name]);
  }

  function tabsHTML(which) {
    return `<nav class="sig-tabs finder-tabs" aria-label="Candidate Finder views"><a href="#/finder" ${which === 'matches' ? 'aria-current="page"' : ''}>${ic('user-search')}Matches</a><a href="#/finder/pools" ${which === 'pools' ? 'aria-current="page"' : ''}>${ic('users-round')}Talent pools <span class="num">${state.pools.length}</span></a><div class="tabs-right"><span class="trust">${ic('shield-check', 'sm')}Licensed sources only · you approve every message</span></div></nav>`;
  }

  function renderFinder(main, params) {
    const f = state.finder;
    if (params[0] && ['signal', 'job', 'search'].includes(params[0]) && params[1]) { f.type = params[0]; f.id = params[1]; }
    const t = targetOf(f.type, f.id); f.id = t.id;
    App.crumbs(['Candidate Finder', 'Matches']);
    const opts = targetOptions(f.type);
    main.innerHTML = `<div class="feed finder" style="min-height:100%">${tabsHTML('matches')}
      <section class="target-bar" aria-label="Search target">
        <div class="seg" role="group" aria-label="Find candidates for">${[['signal', 'Hiring signal', 'radar'], ['job', 'Job order', 'briefcase'], ['search', 'Saved search', 'bookmark']].map(([k, l, i]) => `<button type="button" data-ttype="${k}" aria-pressed="${f.type === k}">${ic(i, 'sm')}${l}</button>`).join('')}</div>
        <label class="sr" for="tsel">Target</label><select class="select" id="tsel">${opts.map(([v, l]) => `<option value="${v}" ${v === t.id ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
        <p class="t-sub">${ic('target', 'sm')}${esc(t.sub)}</p>
      </section>
      ${boardHTML()}
      <div class="toolbar" role="toolbar" aria-label="Filter candidates">
        ${Object.keys(SRC).map((k) => `<button class="chip" type="button" data-src="${k}" aria-pressed="${f.sources.has(k)}">${ic(SRC[k].icon, 'sm')}${SRC[k].label}<span class="n" data-srcn="${k}">0</span></button>`).join('')}
        <span class="divider" aria-hidden="true"></span>
        <span class="sort-g"><label class="sort-l" for="fdist">Within</label><select class="select sm" id="fdist">${[10, 15, 25, 40].map((d) => `<option value="${d}" ${f.dist === d ? 'selected' : ''}>${d} mi</option>`).join('')}</select></span>
        <div class="seg" role="group" aria-label="Availability">${[['any', 'Any time'], ['now', 'Now'], ['2w', 'Within 2 weeks']].map(([k, l]) => `<button type="button" data-avail="${k}" aria-pressed="${f.avail === k}">${l}</button>`).join('')}</div>
        <span class="sp"></span>
        <label class="score-filter">Min fit <input type="range" id="fmin" min="60" max="95" step="5" value="${f.min}" style="--fill:${((f.min - 60) / 35) * 100}%"><output id="fmin-out">${f.min}</output></label>
      </div>
      <div class="list-head"><span id="f-count"></span><span class="sp"></span><span>${ic('info', 'sm')} Ranked by fit: skills, certifications, distance, availability, pay</span></div>
      <div class="clist" id="clist" role="list" style="position:relative"></div></div>`;
    wire(main, t);
    const first = !f.ran.has(`${f.type}:${f.id}`);
    if (first) runSearch(t); else paint(t, { instant: true });
  }

  function paint(t, o = {}) {
    const host = $('#clist'); if (!host) return;
    const all = matchesFor(t);
    const list = filtered(all);
    const doPaint = () => { host.innerHTML = list.length ? list.map((m) => rowHTML(m, t)).join('') : `<div class="empty"><span class="em-ico">${ic('user-search', 'lg')}</span><h3>No candidates match these filters</h3><p>${all.length} people fit this role before filtering. Widen the distance or lower the minimum fit.</p><button class="btn" type="button" data-cact="reset">${ic('rotate-ccw')}Reset filters</button></div>`; };
    if (o.flip && !M.reduced) M.flip(host, doPaint); else doPaint();
    counts(t, list, all, !o.instant);
  }
  function counts(t, list, all, animate) {
    const db = list.filter((m) => m.p.source === 'database').length;
    const avg = list.length ? Math.round(list.reduce((a, m) => a + m.fit, 0) / list.length) : 0;
    const set = (id, v) => { const el = $('#' + id); if (el) M.flap(el, String(v), { instant: !animate }); };
    set('fb-n', list.length); set('fb-db', db); set('fb-new', list.length - db); set('fb-avg', avg);
    Object.keys(SRC).forEach((k) => { const el = $(`[data-srcn="${k}"]`); if (el) el.textContent = all.filter((m) => m.p.source === k && !state.finder.notFit.has(m.p.id)).length; });
    const c = $('#f-count'); if (c) c.textContent = `${list.length} of ${all.length} candidates`;
  }

  // the run: database matches land first, then new external matches stream in one by one
  function runSearch(t) {
    stopStream();
    const f = state.finder;
    f.ran.add(`${f.type}:${f.id}`);
    const host = $('#clist'), st = $('#fb-status'), prog = $('#fb-prog'), btn = $('#run-search');
    if (!host) return;
    const all = filtered(matchesFor(t));
    const db = all.filter((m) => m.p.source === 'database'), ext = all.filter((m) => m.p.source !== 'database');
    const status = (txt, live) => { st.innerHTML = `<span class="live${live ? ' run' : ''}" aria-hidden="true"></span><span class="txt" role="status">${txt}</span>`; };
    if (M.reduced) { paint(t, { instant: true }); status(`Search complete · ${all.length} matches`, false); return; }
    btn.disabled = true;
    host.innerHTML = Array.from({ length: 4 }, () => '<div class="skel" aria-hidden="true" style="height:96px"><i style="left:16px;top:22px;width:52px;height:30px"></i><i style="left:92px;top:22px;width:200px;height:12px"></i><i style="left:92px;top:44px;width:140px;height:10px"></i><i style="left:40%;top:24px;width:220px;height:10px"></i></div>').join('');
    ['fb-n', 'fb-db', 'fb-new', 'fb-avg'].forEach((id) => M.flap($('#' + id), '0', { instant: true }));
    status('Searching your database…', true);
    prog.getAnimations().forEach((a) => a.cancel());
    prog.animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1 }], { duration: 700 + ext.length * 240 + 400, easing: 'linear', fill: 'forwards' });
    const shown = [];
    streaming.push(setTimeout(() => {
      // lead group: one entrance, short shrinking stagger on the first handful
      shown.push(...db);
      host.innerHTML = db.map((m) => rowHTML(m, t)).join('');
      const gaps = [0, 40, 72, 98, 118, 134];
      $$('.crow', host).slice(0, 6).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: gaps[i], easing: M.EASE_OUT, fill: 'backwards' }));
      counts(t, shown, matchesFor(t), true);
      status(`${db.length} from your database · checking applicants, Apollo and the licence registry…`, true);
      ext.forEach((m, i) => {
        streaming.push(setTimeout(() => {
          shown.push(m); shown.sort((a, b) => b.fit - a.fit);
          M.flip(host, () => {
            const el = document.createElement('div'); el.innerHTML = rowHTML(m, t, { lit: true }); const row = el.firstElementChild;
            const idx = shown.indexOf(m), next = shown[idx + 1];
            const before = next ? $(`.crow[data-pid="${next.p.id}"]`, host) : null;
            host.insertBefore(row, before);
          }, { duration: 240 });
          const r = $(`.crow[data-pid="${m.p.id}"]`, host);
          if (r) r.animate([{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: M.EASE_OUT });
          counts(t, shown, matchesFor(t), true);
          if (i === ext.length - 1) done();
        }, 500 + i * 240));
      });
      if (!ext.length) done();
    }, 650));
    function done() {
      const now = new Date();
      status(`Search complete · ${all.length} matches · ${db.length} re-engaged from your database · ${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() < 12 ? 'AM' : 'PM'}`, false);
      btn.disabled = false;
      prog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
      setTimeout(() => $$('.crow.lit', host).forEach((r) => { r.classList.remove('lit'); const b = $('.b-new', r); if (b) b.remove(); }), 6000);
    }
  }

  function wire(main, t) {
    const f = state.finder;
    main.onclick = (e) => {
      const tt = e.target.closest('[data-ttype]');
      if (tt) { f.type = tt.dataset.ttype; f.id = targetOptions(f.type)[0][0]; location.hash = `#/finder/${f.type}/${f.id}`; return; }
      if (e.target.closest('#run-search')) { runSearch(t); return; }
      const sc = e.target.closest('[data-src]'); if (sc) { const k = sc.dataset.src; f.sources.has(k) ? f.sources.delete(k) : f.sources.add(k); sc.setAttribute('aria-pressed', f.sources.has(k)); paint(t, { flip: true }); return; }
      const avb = e.target.closest('[data-avail]'); if (avb) { f.avail = avb.dataset.avail; $$('[data-avail]').forEach((b) => b.setAttribute('aria-pressed', b === avb)); paint(t, { flip: true }); return; }
      const a = e.target.closest('[data-cact]'); if (!a) return;
      if (a.dataset.cact === 'reset') { f.sources = new Set(Object.keys(SRC)); f.dist = 25; f.avail = 'any'; f.min = 60; App.render(); return; }
      const row = a.closest('.crow'); if (!row) return;
      const m = matchesFor(t).find((x) => x.p.id === row.dataset.pid);
      if (a.dataset.cact === 'add') addToPipeline(m, t, a, row);
      if (a.dataset.cact === 'undo-add') undoAdd(m, t);
      if (a.dataset.cact === 'draft') openDraft(m, t);
      if (a.dataset.cact === 'notfit') notFitMenu(m, t, a, row);
    };
    $('#tsel').addEventListener('change', (e) => { location.hash = `#/finder/${f.type}/${e.target.value}`; });
    $('#fdist').addEventListener('change', (e) => { f.dist = +e.target.value; paint(t, { flip: true }); });
    const rng = $('#fmin'); rng.addEventListener('input', () => { f.min = +rng.value; $('#fmin-out').textContent = rng.value; rng.style.setProperty('--fill', ((rng.value - 60) / 35) * 100 + '%'); paint(t, { flip: true }); });
  }

  function jobForTarget(t) { return t.type === 'job' ? t.id : null; }
  function addToPipeline(m, t, btn, row) {
    if (state.finder.added.has(m.p.id)) return;
    if (btn) { const [a, b] = btn.querySelectorAll('.lbl-wrap > span'); a.setAttribute('data-off', ''); b.removeAttribute('data-off'); btn.disabled = true; }
    const [c] = App.addMatchesToJob([m], jobForTarget(t));
    App.updateNav();
    setTimeout(() => { if (row && row.isConnected) { const tmp = document.createElement('div'); tmp.innerHTML = rowHTML(m, t); row.replaceWith(tmp.firstElementChild); } }, 450);
    toast(`${m.p.name} added to the pipeline`, { icon: 'user-plus', sub: t.type === 'job' ? `Screened for ${t.label}` : 'In Screened on the candidate board', action: 'Undo', onAction: () => undoAdd(m, t) });
    return c;
  }
  function undoAdd(m, t) {
    state.finder.added.delete(m.p.id);
    state.candidates = state.candidates.filter((c) => c.finderId !== m.p.id);
    state.finder.addedToday = Math.max(0, state.finder.addedToday - 1);
    App.updateNav();
    const row = $(`.crow[data-pid="${m.p.id}"]`); if (row) { const tmp = document.createElement('div'); tmp.innerHTML = rowHTML(m, t); row.replaceWith(tmp.firstElementChild); }
  }
  const NOFIT = [['Wrong skills', 'circle-alert'], ['Too far away', 'map-pin'], ['Pay does not match', 'dollar-sign'], ['Not available', 'calendar'], ['Already placed elsewhere', 'building-2']];
  function notFitMenu(m, t, anchor, row) {
    menu(anchor, NOFIT.map(([l, i]) => ({ icon: i, label: l, run: () => {
      state.finder.notFit.set(m.p.id, l);
      M.leave(row, $('#clist'), -1);
      setTimeout(() => counts(t, filtered(matchesFor(t)), matchesFor(t), true), 220);
      toast(`${m.p.name} marked not a fit`, { icon: 'user-x', sub: `Reason: ${l}. Similar profiles will rank lower.`, action: 'Undo', onAction: () => { state.finder.notFit.delete(m.p.id); paint(t, { flip: true }); } });
    } })), { title: 'Not a fit because…', align: 'right' });
  }

  // ---------- message draft drawer (human approval required) ----------
  function candMsg(m, t, v, channel) {
    const p = m.p, first = p.name.split(' ')[0], role = roleNoun(t.title);
    const where = t.city.split(',')[0];
    const pay = t.payMin ? D.payRange(t.payMin, t.payMax) : `about ${F.payText(p)}`;
    const known = p.source === 'database' && /Placed/.test(p.history) ? `You did great work with us at ${p.history.replace(/^Placed with you at /, '').replace(/ in \d{4}.*$/, '')}, so I thought of you first. ` : '';
    const optOut = channel === 'sms' ? 'Reply STOP to opt out of job texts.' : 'Not looking? Reply UNSUBSCRIBE and we will remove you within 24 hours.';
    const sign = channel === 'sms' ? '- Dana, Ridgebeam Trade Staffing' : 'Dana Reyes\nRidgebeam Trade Staffing';
    const greet = channel === 'sms' ? `Hi ${first}, it's Dana from Ridgebeam Trade Staffing.` : `Hi ${first},\n\nThis is Dana from Ridgebeam Trade Staffing.`;
    const bodies = [
      `${greet} ${known}We have ${role} work on a job site in ${where}, ${pay}, ${m.dist} mi from you. Want me to hold a spot on the crew? Reply YES and I'll call you today.`,
      `${greet} Quick one: a ${role} spot on a ${where} project pays ${pay} and starts soon. You look like a strong fit (${p.certs[0] || p.years + ' yrs experience'}). Interested?`,
      `${greet} ${role[0].toUpperCase() + role.slice(1)} job, ${where}, ${pay}. Free for a 5-minute call this week?`
    ];
    return `${bodies[v % 3]}\n\n${sign}\n${optOut}`;
  }
  function openDraft(m, t) {
    const p = m.p;
    let v = 0, channel = 'sms';
    const approved = () => state.finder.approved.has(p.id + t.id);
    const html = () => `<div class="dr-head">${av(p.name, p.hue, 'lg')}<div class="co-t"><h2 id="dr-title">Message ${esc(p.name)}</h2><div class="meta"><span>${esc(p.role)}</span><span>${ic('map-pin', 'sm')}${m.dist} mi</span><span>${srcTag(p.source)}</span><span>${fitHTML(m.fit)}</span></div></div><button class="icon-btn" type="button" data-x aria-label="Close panel">${ic('x')}</button></div>
      <div class="dr-body">
        <div class="approval ${approved() ? 'ok' : ''}" role="note">${ic(approved() ? 'circle-check' : 'shield-check', 'lg')}<div>${approved() ? `<b>Approved by Dana Reyes</b><span>Copied to your clipboard. Send it from your own phone or inbox; Flagstop never sends it for you.</span>` : `<b>Approval required</b><span>A recruiter approves every message. Nothing sends automatically.</span>`}</div></div>
        <section class="dr-sec"><h3>${ic('target')}About<span class="r">${esc(t.label)}</span></h3><ul class="why">${m.reasons.slice(0, 4).map((r) => `<li>${ic('check', 'sm')}<span>${esc(r)}</span></li>`).join('')}</ul></section>
        <section class="dr-sec"><h3>${ic('wand-sparkles')}Message draft<span class="r">Written from this match</span></h3>
          <div class="draft"><div class="draft-bar"><div class="seg" role="group" aria-label="Channel"><button type="button" data-ch="sms" aria-pressed="${channel === 'sms'}">${ic('smartphone', 'sm')}Text</button><button type="button" data-ch="email" aria-pressed="${channel === 'email'}">${ic('mail', 'sm')}Email</button></div><span class="sp"></span>
            <button class="btn ghost sm" type="button" data-dm="rewrite">${ic('refresh-cw')}Rewrite</button><button class="btn ghost sm" type="button" data-dm="edit" aria-pressed="false">${ic('pencil')}Edit</button></div>
            <div class="draft-text" id="cm-text" aria-label="Message draft">${esc(candMsg(m, t, v, channel))}</div>
            <p class="optout">${ic('shield', 'sm')}The opt-out line stays on every message. ${esc(p.name.split(' ')[0])} can ask us to delete their data at any time.</p></div></section>
      </div>
      <div class="dr-foot">${approved() ? `<span class="badge b-ok" style="height:32px;padding:0 10px">${ic('circle-check')}Approved</span><button class="btn" type="button" data-dm="copy">${ic('copy')}Copy again</button>` : `<button class="btn primary" type="button" data-dm="approve" data-autofocus>${ic('check')}Approve and copy</button>`}<span class="sp"></span><button class="btn ghost" type="button" data-dm="discard">Discard</button></div>`;
    const d = App.openDrawer(html(), stopStreamMsg);
    let timer = null;
    function stopStreamMsg() { if (timer) { clearTimeout(timer); timer = null; } }
    const repaint = () => { d.innerHTML = html(); };
    function streamMsg() {
      stopStreamMsg();
      const el = $('#cm-text', d), text = candMsg(m, t, v, channel), words = text.split(/(\s+)/);
      const bar = $$('.draft-bar button', d); bar.forEach((b) => (b.disabled = true));
      if (M.reduced) { el.textContent = text; bar.forEach((b) => (b.disabled = false)); return; }
      let i = 0, out = '';
      el.innerHTML = '<span class="caret"></span>';
      const tick = () => { const n = 1 + Math.floor(Math.random() * 3); for (let k = 0; k < n && i < words.length; k++) out += words[i++]; el.textContent = out; el.insertAdjacentHTML('beforeend', '<span class="caret"></span>'); if (i < words.length) timer = setTimeout(tick, 26 + Math.random() * 36); else { timer = null; el.textContent = out; bar.forEach((b) => (b.disabled = false)); } };
      timer = setTimeout(tick, 220);
    }
    d.onclick = (e) => {
      if (e.target.closest('[data-x]')) { App.closeDrawer(); return; }
      const ch = e.target.closest('[data-ch]'); if (ch) { channel = ch.dataset.ch; $$('[data-ch]', d).forEach((b) => b.setAttribute('aria-pressed', b === ch)); streamMsg(); return; }
      const b = e.target.closest('[data-dm]'); if (!b) return;
      const a = b.dataset.dm;
      if (a === 'rewrite') { v++; streamMsg(); }
      if (a === 'edit') { const el = $('#cm-text', d), on = el.getAttribute('contenteditable') !== 'true'; el.setAttribute('contenteditable', on); b.setAttribute('aria-pressed', on); b.innerHTML = on ? `${ic('check')}Done` : `${ic('pencil')}Edit`; if (on) el.focus(); }
      if (a === 'approve' || a === 'copy') {
        const txt = $('#cm-text', d).innerText; try { navigator.clipboard && navigator.clipboard.writeText(txt).catch(() => {}); } catch (err) {}
        if (a === 'approve') { state.finder.approved.add(p.id + t.id); const keep = txt; repaint(); $('#cm-text', d).textContent = keep; toast(`Message to ${p.name} approved and copied`, { icon: 'shield-check', ok: true, sub: 'Send it yourself; nothing was sent by Flagstop.' }); }
        else toast('Copied to clipboard', { icon: 'copy', ms: 1800 });
      }
      if (a === 'discard') { App.closeDrawer(); toast('Draft discarded', { icon: 'trash-2', ms: 2000 }); }
    };
  }

  // ---------- talent pools ----------
  function poolStats(pl) {
    const list = F.match(pl);
    return { list, size: list.length, avg: list.length ? Math.round(list.reduce((a, m) => a + m.fit, 0) / list.length) : 0, db: list.filter((m) => m.p.source === 'database').length };
  }
  function renderPools(main) {
    App.crumbs(['Candidate Finder', 'Talent pools']);
    main.innerHTML = `<div class="feed" style="min-height:100%">${tabsHTML('pools')}
      <div class="page"><div class="page-head"><div><h2>Talent pools</h2><p>Saved groups of people that refresh on their own, so a new job order starts with a bench.</p></div><div class="actions"><button class="btn primary" type="button" data-pool-new>${ic('plus')}New talent pool</button></div></div>
      <div class="pools">${state.pools.map((pl) => { const s = poolStats(pl); return `<a class="pool" href="#/finder/pools/${pl.id}" data-flip="${pl.id}">
        <div class="pool-top"><h3>${esc(pl.name)}</h3><span class="pill ${pl.newWeek ? 'new' : ''}">${pl.newWeek ? `+${pl.newWeek} this week` : 'No change'}</span></div>
        <p class="pool-crit">${esc(pl.roleLabel || pl.title)} · ${esc(pl.city)} · ${pl.radius} mi</p>
        <div class="pool-stats"><div><span class="k">People</span><b class="mono">${s.size}</b></div><div><span class="k">Avg fit</span><b class="mono">${s.avg}</b></div><div><span class="k">In database</span><b class="mono">${s.db}</b></div></div>
        <div class="pool-foot"><span class="stack">${s.list.slice(0, 5).map((m) => av(m.p.name, m.p.hue, 'sm')).join('')}</span><span class="muted">${ic('refresh-cw', 'sm')}${esc(pl.refreshed)} · ${esc(pl.schedule)}</span></div></a>`; }).join('')}
        <button class="pool pool-add" type="button" data-pool-new>${ic('plus', 'lg')}<b>New talent pool</b><span>Role, certifications, area and sources</span></button></div></div></div>`;
    main.onclick = (e) => { if (e.target.closest('[data-pool-new]')) { e.preventDefault(); openPoolModal(); } };
  }
  function renderPool(main, id) {
    const pl = state.pools.find((x) => x.id === id);
    if (!pl) { location.hash = '#/finder/pools'; return; }
    App.crumbs(['Candidate Finder', 'Talent pools', esc(pl.name)]);
    const s = poolStats(pl);
    const t = { type: 'pool', id: pl.id, title: pl.title, city: pl.city, label: pl.name };
    main.innerHTML = `<div class="feed" style="min-height:100%">${tabsHTML('pools')}
      <div class="page"><div class="page-head"><div><a class="btn ghost sm back" href="#/finder/pools">${ic('chevron-left', 'sm')}All pools</a><h2>${esc(pl.name)}</h2><p>${esc(pl.roleLabel || pl.title)} · within ${pl.radius} mi of ${esc(pl.city)} · refreshes ${esc(pl.schedule.toLowerCase())}</p></div><div class="actions"><button class="btn" type="button" id="pool-refresh">${ic('refresh-cw')}Refresh now</button><a class="btn primary" href="#/finder">${ic('user-search')}Match to a job</a></div></div>
      <section class="board finder-board" aria-label="Pool">
        <div class="cell"><span class="cap">PEOPLE</span><span class="flap-host" id="pb-size">${s.size}</span></div>
        <div class="cell"><span class="cap">NEW THIS WEEK</span><span class="flap-host fl-sig" id="pb-new">${pl.newWeek}</span></div>
        <div class="cell"><span class="cap">AVG FIT</span><span class="flap-host" id="pb-avg">${s.avg}</span></div>
        <div class="cell"><span class="cap">IN DATABASE</span><span class="flap-host" id="pb-db">${s.db}</span></div>
        <div class="status" id="pb-status"><span class="live" aria-hidden="true"></span><span class="txt" role="status">Last refresh ${esc(pl.refreshed)} · Database, Applied, Apollo, Licence registry</span></div>
      </section>
      <div class="clist" id="clist" role="list" style="position:relative;padding:0">${s.list.map((m) => rowHTML(m, t)).join('')}</div></div></div>`;
    ['pb-size', 'pb-new', 'pb-avg', 'pb-db'].forEach((i) => M.flap($('#' + i), $('#' + i).textContent, { instant: true }));
    $('#pool-refresh').addEventListener('click', (e) => {
      const b = e.currentTarget; b.disabled = true;
      $('#pb-status').innerHTML = `<span class="live run" aria-hidden="true"></span><span class="txt" role="status">Refreshing from 4 sources…</span>`;
      setTimeout(() => { pl.refreshed = 'Just now'; $('#pb-status').innerHTML = `<span class="live" aria-hidden="true"></span><span class="txt" role="status">Refreshed just now · no one left the pool · 0 new since 6:00 AM</span>`; M.flap($('#pb-size'), String(s.size)); b.disabled = false; toast(`${pl.name} refreshed`, { icon: 'refresh-cw', sub: 'Up to date. New people appear here as soon as they qualify.' }); }, 1400);
    });
    main.onclick = (e) => {
      const a = e.target.closest('[data-cact]'); if (!a) return;
      const row = a.closest('.crow'); const m = s.list.find((x) => x.p.id === row.dataset.pid);
      if (a.dataset.cact === 'add') addToPipeline(m, t, a, row);
      if (a.dataset.cact === 'undo-add') undoAdd(m, t);
      if (a.dataset.cact === 'draft') openDraft(m, t);
      if (a.dataset.cact === 'notfit') notFitMenu(m, t, a, row);
    };
  }

  const ROLE_OPTS = ['Journeyman Electrician', 'Apprentice Electrician', 'Plumber', 'HVAC Technician', 'Pipefitter', 'Carpenter', 'Ironworker', 'Welder', 'Concrete Finisher', 'Roofer', 'Drywall Finisher', 'Construction Laborer', 'Heavy Equipment Operator', 'Crane Operator', 'Site Superintendent', 'Safety Officer'];
  const AREA_OPTS = ['Columbus, OH', 'Groveport, OH', 'Obetz, OH', 'Springfield, OH', 'Indianapolis, IN', 'Plainfield, IN', 'Greenwood, IN', 'Dayton, OH', 'West Chester, OH', 'Lima, OH'];
  function openPoolModal() {
    const f = { name: '', title: 'Journeyman Electrician', city: 'Columbus, OH', radius: 25, schedule: 'Daily' };
    const m = App.modal(`<div class="modal-head"><div><h2 id="modal-title">New talent pool</h2><p>Flagstop keeps this group up to date from your licensed sources.</p></div><span style="flex:1"></span><button class="icon-btn" type="button" data-close aria-label="Close">${ic('x')}</button></div>
      <div class="modal-body"><form class="ss-form" id="pool-form" novalidate>
        <label class="field">Pool name<input class="input" name="name" placeholder="e.g. Journeyman electricians, Columbus" data-autofocus><span id="pool-err" style="font-weight:500;color:var(--stop)" hidden>Give the pool a name so your team can find it.</span></label>
        <div class="ss-grid2"><label class="field">Role<select class="select" name="title">${ROLE_OPTS.map((r) => `<option>${r}</option>`).join('')}</select></label><label class="field">Centre of the area<select class="select" name="city">${AREA_OPTS.map((c) => `<option>${c}</option>`).join('')}</select></label></div>
        <fieldset><legend>Radius: <span class="num" id="pr-out">25</span> mi</legend><input type="range" name="radius" min="10" max="60" step="5" value="25" style="width:100%;--fill:30%" aria-label="Radius in miles"></fieldset>
        <fieldset><legend>Must have</legend><div class="checks">${['OSHA 30', 'NCCER Core', 'electrician licence', 'plumber licence', 'EPA 608 Universal', 'CDL Class A', 'NCCCO crane operator', 'AWS D1.1 welding cert'].map((c) => `<label class="chk"><input type="checkbox" name="cert" value="${c}">${c[0].toUpperCase() + c.slice(1)}</label>`).join('')}</div></fieldset>
        <div class="ss-grid2"><fieldset><legend>Sources</legend><div class="checks" style="flex-direction:column;align-items:flex-start">${Object.keys(SRC).map((k) => `<label class="check"><input type="checkbox" name="src" value="${k}" checked>${SRC[k].label}</label>`).join('')}</div></fieldset>
        <label class="field">Refresh<select class="select" name="schedule"><option>Daily</option><option>Weekdays</option><option>Weekly</option></select></label></div>
      </form>
      <aside class="preview" aria-live="polite"><div class="est"><h3>People in this pool today</h3><div class="big"><span class="flap-host" id="pp-n"></span><span class="u">people</span></div><p class="hint" id="pp-hint"></p></div><div><h3 style="margin-bottom:8px">Strongest fits</h3><div class="pv-list" id="pp-list"></div></div></aside></div>
      <div class="modal-foot"><span class="sp"></span><button class="btn" type="button" data-close>Cancel</button><button class="btn primary" type="button" id="pool-save">${ic('check')}Create pool</button></div>`);
    const form = $('#pool-form', m.el);
    let last = null;
    const calc = () => {
      const fd = new FormData(form);
      f.name = fd.get('name').trim(); f.title = fd.get('title'); f.city = fd.get('city'); f.radius = +fd.get('radius'); f.schedule = fd.get('schedule');
      const certs = fd.getAll('cert'), srcs = new Set(fd.getAll('src'));
      const list = F.match(f).filter((x) => srcs.has(x.p.source) && certs.every((c) => x.p.certs.some((pc) => pc.includes(c))));
      const n = String(list.length);
      const el = $('#pp-n', m.el); if (last === null) M.flap(el, n, { instant: true }); else if (n !== last) M.flap(el, n); last = n;
      const avg = list.length ? Math.round(list.reduce((a, x) => a + x.fit, 0) / list.length) : 0;
      $('#pp-hint', m.el).textContent = list.length ? `Average fit ${avg}. ${list.filter((x) => x.p.source === 'database').length} are already in your database.` : 'Nobody qualifies yet. Widen the radius or drop a must-have.';
      $('#pp-list', m.el).innerHTML = list.slice(0, 3).map((x) => `<div class="it">${av(x.p.name, x.p.hue, 'sm')}<div><b>${esc(x.p.name)}</b><span class="muted">${esc(x.p.role)} · ${x.dist} mi</span></div><span style="margin-left:auto">${fitHTML(x.fit)}</span></div>`).join('');
      $('#pr-out', m.el).textContent = f.radius;
      const rr = $('[name="radius"]', m.el); rr.style.setProperty('--fill', ((f.radius - 10) / 50) * 100 + '%');
    };
    form.addEventListener('input', () => { calc(); if (f.name) $('#pool-err', m.el).hidden = true; });
    form.addEventListener('change', calc);
    calc();
    $('#pool-save', m.el).addEventListener('click', () => {
      calc();
      if (!f.name) { $('#pool-err', m.el).hidden = false; $('[name="name"]', m.el).focus(); return; }
      state.pools.unshift({ id: 'tp' + Date.now() % 100000, name: f.name, title: f.title, city: f.city, radius: f.radius, newWeek: 0, refreshed: 'Just now', schedule: f.schedule });
      m.close();
      toast(`Created “${f.name}”`, { icon: 'users-round', sub: `${last} people today · refreshes ${f.schedule.toLowerCase()}` });
      if (App.current === 'finder') App.render();
    });
  }

  App.views.finder = function (main, params) {
    stopStream();
    if (params[0] === 'pools') { if (params[1]) renderPool(main, params[1]); else renderPools(main); return; }
    renderFinder(main, params);
  };
})();
