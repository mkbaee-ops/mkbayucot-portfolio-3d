/* Flagstop: Hiring Signals (feed, detail panel, saved search setup, prospects board). The hero feature. */
(function () {
  'use strict';
  const App = window.FSApp, M = window.FSMotion, D = window.FS;
  const { state, ic, esc, av, coAv, tile, tier, money, team, $, $$, toast, menu } = App;

  const BADGES = {
    many: { label: 'Many roles', icon: 'layers', cls: '' },
    urgent: { label: 'Urgent', icon: 'zap', cls: 'b-urgent' },
    reposted: { label: 'Reposted', icon: 'repeat', cls: 'b-reposted' },
    first: { label: 'First-time hirer', icon: 'sparkles', cls: 'b-first' },
    repeat: { label: 'Repeat poster', icon: 'history', cls: '' }
  };
  const SRC_LABEL = { google: 'Google Jobs', adzuna: 'Adzuna', greenhouse: 'Greenhouse', lever: 'Lever', careers: 'Careers page' };
  const badge = (b) => `<span class="badge ${BADGES[b].cls}">${ic(BADGES[b].icon)}${BADGES[b].label}</span>`;
  const pay = (r) => D.payRange(r.payMin, r.payMax);
  const posted = (s) => { const d = Math.min(...s.roles.map((r) => r.days)); return s.justNow ? 'Found just now' : d <= 1 ? 'Posted today' : `Posted ${d}d ago`; };
  const counts = () => {
    const live = state.signals.filter((s) => !state.dismissed.has(s.id) && !state.added.has(s.id));
    return { all: live.length, hot: live.filter((s) => s.score >= 80).length, warm: live.filter((s) => s.score >= 60 && s.score < 80).length, cold: live.filter((s) => s.score < 60).length, live };
  };
  // lit = arrived since you last looked (the latest finds of the morning run)
  state.signals.forEach((s) => { s.lit = s.minutesAgo <= 60; });

  let cursor = -1, activeId = null, litObserver = null;

  function visible() {
    const f = state.filters;
    let list = state.signals.filter((s) => !state.dismissed.has(s.id) && !state.added.has(s.id));
    if (f.search !== 'all') list = list.filter((s) => s.search === f.search);
    if (f.tier !== 'all') list = list.filter((s) => tier(s.score) === f.tier);
    if (f.badges.size) list = list.filter((s) => [...f.badges].some((b) => s.badges.includes(b)));
    if (f.min) list = list.filter((s) => s.score >= f.min);
    const by = { score: (a, b) => b.score - a.score, newest: (a, b) => a.minutesAgo - b.minutesAgo, roles: (a, b) => b.totalRoles - a.totalRoles, near: (a, b) => a.dist - b.dist };
    return list.sort(by[f.sort]);
  }

  // ---------------- feed ----------------
  function rowHTML(s, i) {
    const shown = s.roles.slice(0, 2);
    const extra = s.roles.length - shown.length;
    const sel = state.selected.has(s.id);
    return `<article class="sig${s.lit ? ' lit' : ''}${sel ? ' is-selected' : ''}${s.id === activeId ? ' is-active' : ''}" data-flip="${s.id}" data-id="${s.id}" role="listitem" aria-label="${esc(s.company)}, score ${s.score}">
      <label class="sel-l"><input type="checkbox" class="sel" ${sel ? 'checked' : ''}><span class="sr">Select ${esc(s.company)}</span></label>
      ${tile(s.score)}
      <div class="co-line">
        <div class="co-name"><span class="t">${esc(s.company)}</span>${s.lit ? '<span class="badge b-new">NEW</span>' : ''}</div>
        <div class="meta"><span>${ic('map-pin', 'sm')}<span>${esc(s.city)}, ${s.state} · ${s.dist} mi</span></span><span>${ic('clock', 'sm')}${posted(s)}</span></div>
        ${s.badges.length ? `<div class="badges">${s.badges.map(badge).join('')}</div>` : ''}
      </div>
      <div class="roles">${shown.map((r) => `<div class="role"><span class="t">${esc(r.title)}</span><span class="x">×${r.count}</span></div>`).join('')}${extra ? `<div class="role more">+${extra} more · <span class="num">${s.totalRoles}</span> openings</div>` : `<div class="role more">${esc(s.industry)} · ${s.size} staff</div>`}</div>
      <div class="acts">
        <button class="btn sm" type="button" data-act="view" aria-label="View ${esc(s.company)}">${ic('eye')}<span class="view-lbl">View</span></button>
        <button class="btn sm primary" type="button" data-act="add"><span class="lbl-wrap"><span>${ic('user-plus')}Add as prospect</span><span data-off>${ic('check')}Added</span></span></button>
        <span class="gap" aria-hidden="true"></span>
        <button class="btn sm icon danger-out" type="button" data-act="dismiss" aria-label="Dismiss ${esc(s.company)}" aria-haspopup="menu" aria-expanded="false">${ic('x')}</button>
      </div>
    </article>`;
  }
  const skeleton = () => Array.from({ length: 6 }, (_, i) => `<div class="skel" aria-hidden="true"><i style="left:44px;top:15px;width:46px;height:46px;border-radius:7px"></i><i style="left:106px;top:20px;width:${180 - i * 9}px;height:12px"></i><i style="left:106px;top:42px;width:${120 + i * 7}px;height:10px"></i><i style="left:46%;top:22px;width:${150 + (i % 3) * 20}px;height:10px"></i><i style="right:20px;top:26px;width:180px;height:24px;border-radius:6px"></i></div>`).join('');

  function emptyHTML() {
    const c = counts();
    return `<div class="empty"><span class="em-ico">${ic('filter', 'lg')}</span><h3>No signals match these filters</h3><p>${c.all} signals from this morning are hidden by your filters.</p><button class="btn" type="button" data-act="clear-filters">${ic('rotate-ccw')}Clear filters</button></div>`;
  }

  function paintList(opts = {}) {
    const host = $('#siglist'); if (!host) return;
    const list = visible();
    const doPaint = () => { host.innerHTML = list.length ? list.map(rowHTML).join('') : emptyHTML(); };
    if (opts.flip && !M.reduced) M.flip(host, doPaint, { enterDelay: 0 }); else doPaint();
    if (opts.rise && !M.reduced) {
      // one entrance for the list; only the first handful stagger, shrinking gaps, total under 300ms
      const gaps = [0, 45, 80, 108, 130, 148];
      $$('.sig', host).slice(0, 6).forEach((el, i) => { el.classList.add('rise'); el.style.setProperty('--d', gaps[i] + 'ms'); el.addEventListener('animationend', () => el.classList.remove('rise'), { once: true }); });
    }
    const c = counts();
    const lh = $('#list-count'); if (lh) lh.textContent = `${list.length} of ${c.all} signals`;
    $$('#tier-seg button').forEach((b) => { const n = b.querySelector('.n'); if (n) n.textContent = c[b.dataset.tier]; });
    if (cursor >= list.length) cursor = list.length - 1;
    observeLit();
    paintBulk();
  }

  function observeLit() {
    if (litObserver) litObserver.disconnect();
    if (!('IntersectionObserver' in window)) return;
    const timers = new Map();
    litObserver = new IntersectionObserver((entries) => entries.forEach((en) => {
      const id = en.target.dataset.id;
      if (en.isIntersecting) timers.set(id, setTimeout(() => unlit(id), 6000)); else { clearTimeout(timers.get(id)); timers.delete(id); }
    }), { threshold: 0.6 });
    $$('.sig.lit').forEach((el) => litObserver.observe(el));
  }
  function unlit(id) {
    const s = state.signals.find((x) => x.id === id); if (!s || !s.lit) return;
    s.lit = false;
    const el = $(`.sig[data-id="${id}"]`); if (!el) return;
    el.classList.remove('lit');
    const b = $('.b-new', el); if (b) { b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: M.EASE_OUT }).onfinish = () => b.remove(); }
  }

  function paintBulk() {
    const bar = $('#bulkbar');
    const n = [...state.selected].filter((id) => !state.dismissed.has(id) && !state.added.has(id)).length;
    if (App.current !== 'signals' || App.params[0] === 'prospects' || !n) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML = `<span class="n">${n} selected</span><button class="btn sm bulk-primary" type="button" data-bulk="add">${ic('user-plus')}Add as prospects</button><button class="btn sm" type="button" data-bulk="assign" aria-haspopup="menu">${ic('users')}Assign</button><span class="vr" aria-hidden="true"></span><button class="btn sm" type="button" data-bulk="dismiss">${ic('x')}Dismiss</button><button class="btn sm" type="button" data-bulk="clear" aria-label="Clear selection">${ic('circle-x')}Clear</button>`;
    const sa = $('#sel-all'); if (sa) { const vis = visible(); sa.checked = vis.length > 0 && vis.every((s) => state.selected.has(s.id)); sa.indeterminate = !sa.checked && vis.some((s) => state.selected.has(s.id)); }
  }

  function boardHTML() {
    const c = counts();
    const added = state.prospects.filter((p) => p.fromSignal).length;
    return `<section class="board" aria-label="Morning run">
      <div class="cell"><span class="cap">LAST RUN</span><span class="flap-host" id="b-run">${state.lastRun}</span></div>
      <div class="cell"><span class="cap">NEW TODAY</span><span class="flap-host" id="b-new">${state.signals.length}</span></div>
      <div class="cell"><span class="cap">HOT</span><span class="flap-host fl-sig" id="b-hot">${c.hot}</span></div>
      <div class="cell"><span class="cap">ADDED</span><span class="flap-host" id="b-added">${added}</span></div>
      <div class="status" id="b-status"><span class="live" aria-hidden="true"></span><span class="txt">Last run 6:00 AM · ${state.signals.length} new today · ${c.hot} hot · next run tomorrow 6:00 AM</span></div>
      <button class="btn run-btn" type="button" id="run-now">${ic('refresh-cw')}Run now</button>
      <span class="prog" id="b-prog" aria-hidden="true"></span>
    </section>`;
  }

  function searchesHTML() {
    const c = (id) => state.signals.filter((s) => (id === 'all' || s.search === id) && !state.dismissed.has(s.id) && !state.added.has(s.id)).length;
    const on = state.filters.search;
    const row = (id, name, icon, edit) => `<div class="search-item" data-on="${on === id}"><button class="si-main" type="button" data-search="${id}" aria-pressed="${on === id}">${ic(icon)}<span class="nm">${esc(name)}</span><span class="ct${c(id) ? ' new' : ''}">${c(id)}</span></button>${edit ? `<button class="btn ghost sm icon edit" type="button" data-edit="${id}" aria-label="Edit ${esc(name)}">${ic('sliders-horizontal', 'sm')}</button>` : ''}</div>`;
    return `<aside class="searches" aria-label="Saved searches">
      <h2>Saved searches</h2>
      ${row('all', 'All searches', 'radar', false)}
      ${state.searches.map((s) => row(s.id, s.name, 'bookmark', true)).join('')}
      <button class="btn ghost sm add-search" type="button" data-act="new-search">${ic('plus')}New saved search</button>
      <div class="src-health" aria-label="Source health">
        <div class="row"><span class="led"></span>Google Jobs<span class="num">612</span></div>
        <div class="row"><span class="led"></span>Adzuna<span class="num">288</span></div>
        <div class="row"><span class="led"></span>Greenhouse / Lever<span class="num">141</span></div>
        <div class="row"><span class="led warn"></span>Careers pages<span class="num">slow</span></div>
      </div>
    </aside>`;
  }

  function tabsHTML(which) {
    const c = counts();
    return `<nav class="sig-tabs" aria-label="Hiring Signals views">
      <a href="#/signals" ${which === 'feed' ? 'aria-current="page"' : ''}>${ic('radar')}Feed <span class="num" id="tab-feed">${c.all}</span></a>
      <a href="#/signals/prospects" ${which === 'prospects' ? 'aria-current="page"' : ''}>${ic('square-kanban')}Prospects board <span class="num" id="tab-pros">${state.prospects.length}</span></a>
      <div class="tabs-right"><button class="btn sm" type="button" data-act="new-search">${ic('plus')}New saved search</button></div>
    </nav>`;
  }

  function toolbarHTML() {
    const f = state.filters, c = counts();
    const seg = [['all', 'All'], ['hot', 'Hot'], ['warm', 'Warm'], ['cold', 'Cold']].map(([k, l]) => `<button type="button" data-tier="${k}" aria-pressed="${f.tier === k}">${k !== 'all' ? ic(App.tierIcon[k], 'sm') : ''}${l}<span class="n">${c[k]}</span></button>`).join('');
    const chips = Object.keys(BADGES).map((b) => `<button class="chip" type="button" data-badge="${b}" aria-pressed="${f.badges.has(b)}">${ic(BADGES[b].icon, 'sm')}${BADGES[b].label}</button>`).join('');
    return `<div class="toolbar" role="toolbar" aria-label="Filter signals">
      <div class="seg" id="tier-seg" role="group" aria-label="Score tier">${seg}</div>
      <span class="divider" aria-hidden="true"></span>
      ${chips}
      <span class="sp"></span>
      <label class="score-filter">Min score <input type="range" id="min-score" min="0" max="95" step="5" value="${f.min}" style="--fill:${(f.min / 95) * 100}%" aria-label="Minimum score"><output id="min-out">${f.min}</output></label>
      <span class="sort-g"><label class="sort-l" for="sort">Sort</label><select class="select sm" id="sort"><option value="score" ${f.sort === 'score' ? 'selected' : ''}>Score</option><option value="newest" ${f.sort === 'newest' ? 'selected' : ''}>Newest</option><option value="roles" ${f.sort === 'roles' ? 'selected' : ''}>Most roles</option><option value="near" ${f.sort === 'near' ? 'selected' : ''}>Nearest</option></select></span>
    </div>`;
  }

  function renderFeed(main) {
    const search = state.filters.search === 'all' ? null : state.searches.find((s) => s.id === state.filters.search);
    App.crumbs(['Hiring Signals', search ? esc(search.name) : 'Feed']);
    main.innerHTML = `<div class="sig-layout">${searchesHTML()}<section class="feed">${tabsHTML('feed')}${boardHTML()}${toolbarHTML()}
      <div class="list-head"><label class="check sel-all-l"><input type="checkbox" class="sel" id="sel-all"><span id="list-count"></span></label><span class="sp"></span><span>${ic('keyboard', 'sm')} <kbd>J</kbd> <kbd>K</kbd> move · <kbd>A</kbd> add · <kbd>E</kbd> dismiss</span></div>
      <div class="siglist" id="siglist" role="list" style="position:relative"></div></section></div>`;
    // first visit: show the run loading, then the board lands
    const host = $('#siglist');
    if (!state.loadedOnce) {
      host.innerHTML = skeleton();
      host.setAttribute('aria-busy', 'true');
      setTimeout(() => { state.loadedOnce = true; host.removeAttribute('aria-busy'); paintList({ rise: true }); }, 650);
      ['b-run', 'b-new', 'b-hot', 'b-added'].forEach((id) => { const el = $('#' + id); M.flap(el, ' '.repeat(el.textContent.length), { instant: true }); setTimeout(() => M.flap(el, el.dataset.flap === undefined ? el.textContent : flapTarget[id]()), 320); });
    } else {
      paintList();
      ['b-run', 'b-new', 'b-hot', 'b-added'].forEach((id) => M.flap($('#' + id), flapTarget[id](), { instant: true }));
    }
    wireFeed(main);
  }
  const flapTarget = {
    'b-run': () => state.lastRun, 'b-new': () => String(state.signals.length), 'b-hot': () => String(counts().hot), 'b-added': () => String(state.prospects.filter((p) => p.fromSignal).length)
  };
  function refreshBoard() {
    Object.keys(flapTarget).forEach((id) => { const el = $('#' + id); if (el) M.flap(el, flapTarget[id]()); });
    const c = counts();
    const tf = $('#tab-feed'); if (tf) tf.textContent = c.all;
    const tp = $('#tab-pros'); if (tp) tp.textContent = state.prospects.length;
    $$('#tier-seg button').forEach((b) => { const n = b.querySelector('.n'); if (n) n.textContent = c[b.dataset.tier]; });
    $$('.searches .ct').forEach((el) => { const id = el.closest('button').dataset.search; const n = state.signals.filter((s) => (id === 'all' || s.search === id) && !state.dismissed.has(s.id) && !state.added.has(s.id)).length; el.textContent = n; el.classList.toggle('new', n > 0); });
    App.updateNav();
  }

  function wireFeed(main) {
    main.onclick = (e) => {
      const t = e.target;
      const si = t.closest('[data-search]');
      if (si) { state.filters.search = si.dataset.search; state.selected.clear(); App.render(); return; }
      const ed = t.closest('[data-edit]'); if (ed) { openSearch(ed.dataset.edit); return; }
      const act = t.closest('[data-act]');
      if (act && act.dataset.act === 'new-search') { openSearch(); return; }
      if (act && act.dataset.act === 'clear-filters') { Object.assign(state.filters, { tier: 'all', min: 0, sort: 'score' }); state.filters.badges.clear(); state.filters.search = 'all'; App.render(); return; }
      if (t.closest('#run-now')) { runNow(); return; }
      const tb = t.closest('[data-tier]'); if (tb) { state.filters.tier = tb.dataset.tier; $$('#tier-seg button').forEach((b) => b.setAttribute('aria-pressed', b === tb)); paintList({ flip: true }); return; }
      const bc = t.closest('[data-badge]'); if (bc) { const b = bc.dataset.badge; state.filters.badges.has(b) ? state.filters.badges.delete(b) : state.filters.badges.add(b); bc.setAttribute('aria-pressed', state.filters.badges.has(b)); paintList({ flip: true }); return; }
      const row = t.closest('.sig'); if (!row) return;
      const id = row.dataset.id;
      if (t.closest('.sel-l')) { if (t.classList.contains('sel')) toggleSelect(id, t.checked); return; }
      if (act) {
        if (act.dataset.act === 'view') openSignal(id);
        if (act.dataset.act === 'add') addProspect(id, act);
        if (act.dataset.act === 'dismiss') dismissMenu(id, act);
        return;
      }
      openSignal(id);
    };
    $('#sel-all').addEventListener('change', (e) => { visible().forEach((s) => (e.target.checked ? state.selected.add(s.id) : state.selected.delete(s.id))); $$('.sig').forEach((r) => { const on = state.selected.has(r.dataset.id); r.classList.toggle('is-selected', on); $('.sel', r).checked = on; }); paintBulk(); });
    const rng = $('#min-score');
    rng.addEventListener('input', () => { state.filters.min = +rng.value; $('#min-out').textContent = rng.value; rng.style.setProperty('--fill', (rng.value / 95) * 100 + '%'); paintList({ flip: true }); });
    $('#sort').addEventListener('change', (e) => { state.filters.sort = e.target.value; paintList({ flip: true }); });
  }

  function toggleSelect(id, on) {
    on ? state.selected.add(id) : state.selected.delete(id);
    const r = $(`.sig[data-id="${id}"]`); if (r) { r.classList.toggle('is-selected', on); $('.sel', r).checked = on; }
    paintBulk();
  }

  $('#bulkbar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bulk]'); if (!b) return;
    const ids = [...state.selected].filter((id) => !state.dismissed.has(id) && !state.added.has(id));
    if (b.dataset.bulk === 'clear') { state.selected.clear(); paintList(); return; }
    if (b.dataset.bulk === 'add') { ids.forEach((id) => addProspect(id, null, true)); state.selected.clear(); paintList({ flip: true }); refreshBoard(); toast(`Added ${ids.length} companies to Prospects`, { icon: 'user-plus', action: 'View board', onAction: () => (location.hash = '#/signals/prospects') }); return; }
    if (b.dataset.bulk === 'dismiss') { ids.forEach((id) => state.dismissed.set(id, 'Bulk dismiss')); state.selected.clear(); paintList({ flip: true }); refreshBoard(); toast(`Dismissed ${ids.length} signals`, { icon: 'x', action: 'Undo', onAction: () => { ids.forEach((id) => state.dismissed.delete(id)); paintList({ flip: true }); refreshBoard(); } }); return; }
    if (b.dataset.bulk === 'assign') menu(b, D.TEAM.map((m) => ({ icon: 'users', label: m.name, run: () => toast(`${ids.length} signals assigned to ${m.name}`, { icon: 'users' }) })), { title: 'Assign to' });
  });

  // ---------------- actions ----------------
  function addProspect(id, btn, silent) {
    const s = state.signals.find((x) => x.id === id);
    if (!s || state.added.has(id)) return;
    const commit = () => {
      state.added.add(id); state.selected.delete(id);
      state.prospects.unshift({ id: 'p-' + id, company: s.company, city: `${s.city}, ${s.state}`, stage: 'new', roles: s.totalRoles, owner: 'u1', touched: 'Added just now', score: s.score, fromSignal: id });
    };
    if (silent) { commit(); return; }
    // optimistic: the button morphs to "Added", then the row leaves and the board count flips
    if (btn) { const [a, b] = btn.querySelectorAll('.lbl-wrap > span'); a.setAttribute('data-off', ''); b.removeAttribute('data-off'); btn.disabled = true; }
    commit();
    const row = $(`.sig[data-id="${id}"]`);
    setTimeout(() => { if (row && row.isConnected) M.leave(row, $('#siglist'), 1); refreshBoard(); paintBulk(); setTimeout(() => { const c = $('#list-count'); if (c) c.textContent = `${visible().length} of ${counts().all} signals`; if (!visible().length) paintList(); }, 230); }, btn ? 520 : 0);
    if (activeId === id) paintDrawer(id);
    toast(`${s.company} added to Prospects`, { icon: 'user-plus', sub: 'In New on the prospects board', action: 'Undo', onAction: () => undoAdd(id) });
  }
  function undoAdd(id) {
    state.added.delete(id);
    state.prospects = state.prospects.filter((p) => p.fromSignal !== id);
    if (App.current === 'signals' && App.params[0] !== 'prospects') paintList({ flip: true }); else App.render();
    refreshBoard();
  }
  const REASONS = ['Not our niche', 'Already a client', 'Competitor', 'Too far away'];
  function dismissMenu(id, anchor) {
    menu(anchor, REASONS.map((r, i) => ({ icon: ['ban', 'building-2', 'shield-check', 'map-pin'][i], label: r, run: () => dismiss(id, r) })), { title: 'Dismiss because…', align: 'right' });
  }
  function dismiss(id, reason) {
    const s = state.signals.find((x) => x.id === id);
    state.dismissed.set(id, reason); state.selected.delete(id);
    const row = $(`.sig[data-id="${id}"]`);
    if (row) M.leave(row, $('#siglist'), -1);
    if (activeId === id) { App.closeDrawer(); }
    refreshBoard(); paintBulk();
    setTimeout(() => { const c = $('#list-count'); if (c) c.textContent = `${visible().length} of ${counts().all} signals`; if (!visible().length) paintList(); }, 230);
    toast(`Dismissed ${s.company}`, { icon: 'x', sub: `Reason: ${reason}. Similar companies will score lower.`, action: 'Undo', onAction: () => { state.dismissed.delete(id); paintList({ flip: true }); refreshBoard(); } });
  }

  // ---------------- detail panel ----------------
  const TONES = ['Friendly', 'Direct', 'Short'];
  function draft(s, v) {
    const r = s.roles[0], role = r.title.split(',')[0];
    const repost = s.badges.includes('reposted') ? `, and I noticed ${role} has been reposted` : '';
    const sign = 'Dana Reyes\nBusiness Development, Ridgebeam Trade Staffing';
    const rc = App.readyFor ? App.readyFor(s) : { list: [] };
    const rn = rc.list.length;
    const area = s.state === 'IN' ? 'the Indy metro' : 'central Ohio';
    const v3 = [
      { subj: `${s.totalRoles} openings at ${s.company}`, body: `Hi ${s.contact.first},\n\nI saw ${s.company} posted ${s.totalRoles} openings for ${s.city} job sites this week${repost}. ${rn ? `We already have ${rn} pre-screened ${rc.noun} within ${rc.within} mi of your site${rc.db ? `, ${rc.db} of them people we have placed or screened before` : ''}.` : `We place ${D.lower(role)}s across ${area} every week and usually have screened crews ready within 48 hours.`}\n\nWould a 15-minute call on Thursday make sense to see if we can take a few of these off your plate?\n\n${sign}` },
      { subj: `${role}s for ${s.city}: crews ready this week`, body: `Hi ${s.contact.first},\n\nShort version: we have ${rn ? `${rn} pre-screened ${rc.noun} within ${rc.within} mi` : `pre-screened ${D.lower(role)}s near ${s.city}`} who can start this week, and your posts suggest you need ${s.totalRoles}.\n\nIf useful, I can send three profiles today, with no commitment. Should I?\n\n${sign}` },
      { subj: `Quick question about your ${role} posts`, body: `Hi ${s.contact.first}, are you open to agency help on the ${D.lower(role)} roles in ${s.city}? ${rn ? `We have ${rn} ready within ${rc.within} mi.` : `We fill these in ${area} every week.`} Happy to send profiles.\n\nDana, Ridgebeam Trade Staffing` }
    ];
    return v3[v % 3];
  }

  function drawerHTML(s) {
    const t = tier(s.score), list = visible(), idx = list.findIndex((x) => x.id === s.id);
    const v = s.variant || 0, d = s.draftText ? { subj: s.draftSubj, body: s.draftText } : draft(s, v);
    const added = state.added.has(s.id);
    const ownerSearch = state.searches.find((x) => x.id === s.search);
    return `<div class="dr-head">
        ${tile(s.score, 'lg')}
        <div class="co-t"><h2 id="dr-title">${esc(s.company)}</h2>
          <div class="meta"><span>${ic('map-pin', 'sm')}<span>${esc(s.city)}, ${s.state} · ${s.dist} mi</span></span><span>${ic('building', 'sm')}${esc(s.industry)} · ${s.size}</span><span>${ic('bookmark', 'sm')}${esc(ownerSearch ? ownerSearch.name : '')}</span></div>
          ${s.badges.length ? `<div class="badges">${s.badges.map(badge).join('')}</div>` : ''}
        </div>
        <div style="display:flex;gap:2px">
          <button class="icon-btn" type="button" data-dr="prev" aria-label="Previous signal" ${idx <= 0 ? 'disabled' : ''}>${ic('chevron-left')}</button>
          <button class="icon-btn" type="button" data-dr="next" aria-label="Next signal" ${idx < 0 || idx >= list.length - 1 ? 'disabled' : ''}>${ic('chevron-right')}</button>
          <button class="icon-btn" type="button" data-dr="close" aria-label="Close panel">${ic('x')}</button>
        </div>
      </div>
      <div class="dr-body">
        <section class="dr-sec"><h3>${ic('sparkles')}Why this score<span class="r">${t === 'hot' ? 'Hot' : t === 'warm' ? 'Warm' : 'Cold'} · <span class="num">${s.score}</span>/100</span></h3>
          <ul class="why">${s.why.map((w, i) => `<li>${ic(['trending-up', 'repeat', 'zap', 'target', 'map-pin'][i % 5], 'sm')}<span>${esc(w)}</span></li>`).join('')}</ul></section>
        <section class="dr-sec"><h3>${ic('file-text')}Job posts<span class="r"><span class="num">${s.totalRoles}</span> openings in ${s.roles.length} post${s.roles.length > 1 ? 's' : ''}</span></h3>
          <ul class="posts">${s.roles.map((r) => `<li><div><div class="pt">${esc(r.title)}</div><div class="ps">${SRC_LABEL[r.source]} · ${r.days <= 1 ? 'today' : r.days + 'd ago'} · ${r.count} opening${r.count > 1 ? 's' : ''}</div></div><span class="pay">${pay(r)}</span><button class="btn ghost sm icon" type="button" data-toast="Opens the original post on ${SRC_LABEL[r.source]} (prototype)" aria-label="Open original post on ${SRC_LABEL[r.source]}">${ic('external-link')}</button></li>`).join('')}</ul></section>
        ${App.readyHTML ? App.readyHTML(s) : ''}
        <section class="dr-sec"><h3>${ic('id-card')}Contact</h3>
          <div class="contact">${av(s.contact.name, null, 'md')}<div><div class="nm">${esc(s.contact.name)}${s.contact.verified ? `<span class="badge b-ok">${ic('badge-check')}Verified</span>` : `<span class="badge">Likely · <span class="num">${Math.round(s.contact.confidence * 100)}%</span></span>`}</div><div class="tt">${esc(s.contact.title)} at ${esc(s.company)}</div></div></div>
          <div class="c-rows">
            <div class="cr">${ic('mail')}<span class="v">${esc(s.contact.email)}</span><button class="btn ghost sm icon" type="button" data-copy="${esc(s.contact.email)}" aria-label="Copy email">${ic('copy')}</button></div>
            <div class="cr">${ic('phone')}<span class="v num">${s.contact.phone}</span><button class="btn ghost sm icon" type="button" data-copy="${s.contact.phone}" aria-label="Copy phone">${ic('copy')}</button></div>
            <div class="cr">${ic('linkedin')}<span class="v">LinkedIn profile</span><button class="btn ghost sm icon" type="button" data-toast="Opens ${esc(s.contact.name)}'s LinkedIn profile (prototype)" aria-label="Open LinkedIn profile">${ic('external-link')}</button></div>
          </div></section>
        <section class="dr-sec"><h3>${ic('wand-sparkles')}Outreach draft<span class="r">Written from these posts</span></h3>
          <div class="draft">
            <div class="draft-bar"><select class="select sm" id="tone" aria-label="Tone">${TONES.map((x, i) => `<option value="${i}" ${i === v % 3 ? 'selected' : ''}>${x}</option>`).join('')}</select><span class="sp"></span>
              <button class="btn ghost sm" type="button" data-dr="rewrite">${ic('refresh-cw')}Rewrite</button>
              <button class="btn ghost sm" type="button" data-dr="edit" aria-pressed="false">${ic('pencil')}Edit</button>
              <button class="btn sm" type="button" data-dr="copy"><span class="lbl-wrap"><span>${ic('copy')}Copy</span><span data-off>${ic('check')}Copied</span></span></button></div>
            <div class="subj">Subject: <b id="d-subj">${esc(d.subj)}</b></div>
            <div class="draft-text" id="d-text" aria-label="Outreach email draft">${esc(d.body)}</div>
          </div></section>
      </div>
      <div class="dr-foot">
        ${added ? `<span class="badge b-ok" style="height:32px;padding:0 10px">${ic('circle-check')}In prospects</span><a class="btn ghost" href="#/signals/prospects">View board</a>` : `<button class="btn primary" type="button" data-dr="add" data-autofocus>${ic('user-plus')}Add as prospect</button><span class="muted" style="font-size:12px"><kbd>A</kbd></span>`}
        <span class="sp"></span>
        <button class="btn danger-out" type="button" data-dr="dismiss" aria-haspopup="menu" aria-expanded="false">${ic('x')}Dismiss${ic('chevron-down', 'sm')}</button>
      </div>`;
  }

  function openSignal(id) {
    const s = state.signals.find((x) => x.id === id); if (!s) return;
    activeId = id;
    if (s.lit) unlit(id);
    $$('.sig').forEach((r) => r.classList.toggle('is-active', r.dataset.id === id));
    const d = App.openDrawer(drawerHTML(s), () => { activeId = null; $$('.sig.is-active').forEach((r) => r.classList.remove('is-active')); stopStream(); });
    wireDrawer(d, s);
  }
  function paintDrawer(id) { const s = state.signals.find((x) => x.id === id); const d = $('#drawer'); d.innerHTML = drawerHTML(s); wireDrawer(d, s); }
  App.openSignal = openSignal;

  let streamTimer = null;
  function stopStream() { if (streamTimer) { clearTimeout(streamTimer); streamTimer = null; } }
  function stream(s, target) {
    stopStream();
    const el = $('#d-text'), subj = $('#d-subj');
    const d = draft(s, target);
    s.variant = target; s.draftText = null;
    subj.textContent = d.subj;
    const words = d.body.split(/(\s+)/);
    let i = 0, out = '';
    el.innerHTML = '<span class="caret"></span>';
    const bar = $$('.draft-bar button, #tone');
    bar.forEach((b) => (b.disabled = true));
    if (M.reduced) { el.textContent = d.body; bar.forEach((b) => (b.disabled = false)); return; }
    const tick = () => {
      // stream a couple of tokens at a time, like a model writing
      const n = 1 + Math.floor(Math.random() * 3);
      for (let k = 0; k < n && i < words.length; k++) out += words[i++];
      el.textContent = out; el.insertAdjacentHTML('beforeend', '<span class="caret"></span>');
      if (i < words.length) streamTimer = setTimeout(tick, 28 + Math.random() * 40);
      else { streamTimer = null; el.textContent = out; bar.forEach((b) => (b.disabled = false)); }
    };
    streamTimer = setTimeout(tick, 260);
  }

  function morphCopied(btn) {
    const [a, b] = btn.querySelectorAll('.lbl-wrap > span');
    a.setAttribute('data-off', ''); b.removeAttribute('data-off');
    setTimeout(() => { b.setAttribute('data-off', ''); a.removeAttribute('data-off'); }, 1600);
  }
  function copy(text) { try { navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {} }

  function wireDrawer(d, s) {
    d.onclick = (e) => {
      const b = e.target.closest('[data-dr], [data-copy]'); if (!b) return;
      if (b.dataset.copy) { copy(b.dataset.copy); toast('Copied to clipboard', { icon: 'copy', ms: 1800 }); return; }
      const a = b.dataset.dr, list = visible(), idx = list.findIndex((x) => x.id === s.id);
      if (a === 'close') App.closeDrawer();
      if (a === 'prev' && idx > 0) { cursor = idx - 1; openSignal(list[idx - 1].id); }
      if (a === 'next' && idx < list.length - 1) { cursor = idx + 1; openSignal(list[idx + 1].id); }
      if (a === 'add') addProspect(s.id, $(`.sig[data-id="${s.id}"] [data-act="add"]`));
      if (a === 'dismiss') dismissMenu(s.id, b);
      if (a === 'rewrite') { const next = ((s.variant || 0) + 1) % 3; $('#tone').value = next; stream(s, next); }
      if (a === 'edit') {
        const el = $('#d-text'), on = el.getAttribute('contenteditable') !== 'true';
        el.setAttribute('contenteditable', on); b.setAttribute('aria-pressed', on);
        b.innerHTML = on ? `${ic('check')}Done` : `${ic('pencil')}Edit`;
        if (on) { el.focus(); const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } else { s.draftText = el.innerText; s.draftSubj = $('#d-subj').textContent; toast('Draft saved', { icon: 'pencil', ms: 1800 }); }
      }
      if (a === 'copy') { copy(`Subject: ${$('#d-subj').textContent}\n\n${$('#d-text').innerText}`); morphCopied(b); }
    };
    const tone = $('#tone', d); tone.addEventListener('change', () => stream(s, +tone.value));
  }

  // ---------------- run now ----------------
  const LATE = [
    { company: 'Sable Point Builders', industry: 'Commercial general contractor', size: '500-1000', city: 'Etna', state: 'OH', dist: 19, score: 89, search: 's1', badges: ['many', 'urgent'], roles: [['Journeyman Electrician, data center', 6, 36, 43, 'lever', 0], ['Apprentice Electrician, data center', 8, 22, 26, 'lever', 0]], why: ['14 electrical roles posted 20 minutes ago for a data center in Etna', '"Crews on site Monday" in both posts', '19 mi from three journeymen you placed this year'], contact: ['Imogen Hartley', 'Project Manager', 0.93] },
    { company: 'Larkspur Roofing', industry: 'Storm restoration', size: '200-500', city: 'Vandalia', state: 'OH', dist: 11, score: 73, search: 's4', badges: ['first'], roles: [['Roofer, storm response', 4, 25, 30, 'google', 0]], why: ['First postings this year', 'Hail storm last week: 4 roofers needed for insurance repairs', 'Inside the Dayton search radius'], contact: ['Rhett Ambrose', 'Owner', 0.81] },
    { company: 'Coldwater Excavating', industry: 'Site work', size: '200-500', city: 'London', state: 'OH', dist: 28, score: 66, search: 's2', badges: ['reposted'], roles: [['Heavy Equipment Operator, highway', 3, 32, 37, 'greenhouse', 0]], why: ['Operator role reposted after 10 days', '28 mi out, at the edge of the radius', 'State prevailing wage project'], contact: ['Noor Haddad', 'Field Operations Manager', 0.74] }
  ];
  let running = false;
  function runNow() {
    if (running) return;
    if (App.current !== 'signals' || App.params[0] === 'prospects') { location.hash = '#/signals'; setTimeout(runNow, 100); return; }
    running = true;
    const btn = $('#run-now'), st = $('#b-status'), prog = $('#b-prog');
    btn.disabled = true; btn.innerHTML = `${ic('refresh-cw')}Running…`;
    const steps = ['Google Jobs', 'Adzuna', 'Greenhouse and Lever', 'company career pages'];
    let i = 0;
    st.innerHTML = `<span class="live run" aria-hidden="true"></span><span class="txt" role="status">Scanning ${steps[0]}…</span>`;
    if (!M.reduced) prog.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 2400, easing: 'linear', fill: 'forwards' });
    const iv = setInterval(() => { i++; if (i < steps.length) $('.txt', st).textContent = `Scanning ${steps[i]}…`; }, 600);
    setTimeout(() => {
      clearInterval(iv);
      const add = LATE.splice(0, LATE.length).map((s, k) => ({
        id: 'late' + k, company: s.company, industry: s.industry, size: s.size, city: s.city, state: s.state, dist: s.dist, minutesAgo: 0, justNow: true, score: s.score, search: s.search, badges: s.badges,
        roles: s.roles.map((r, j) => ({ id: `rl${k}-${j}`, title: r[0], count: r[1], payMin: r[2], payMax: r[3], source: r[4], days: r[5] })), totalRoles: s.roles.reduce((a, r) => a + r[1], 0), why: s.why, lit: true,
        contact: { name: s.contact[0], first: s.contact[0].split(' ')[0], title: s.contact[1], email: `${s.contact[0].split(' ')[0].toLowerCase()}@${s.company.toLowerCase().replace(/[^a-z]/g, '')}.example`, phone: '(614) 555-0177', verified: s.contact[2] >= 0.8, confidence: s.contact[2] }
      }));
      const now = new Date(); state.lastRun = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (!add.length) { st.innerHTML = `<span class="live" aria-hidden="true"></span><span class="txt" role="status">Run complete · nothing new since the last run</span>`; btn.disabled = false; btn.innerHTML = `${ic('refresh-cw')}Run now`; running = false; refreshBoard(); return; }
      state.signals.push(...add);
      paintList({ flip: true });
      refreshBoard();
      const c = counts();
      st.innerHTML = `<span class="live" aria-hidden="true"></span><span class="txt" role="status">Run complete · ${add.length} new · ${c.hot} hot · ${state.signals.length} found today</span>`;
      btn.disabled = false; btn.innerHTML = `${ic('refresh-cw')}Run now`;
      if (!M.reduced) prog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
      running = false;
      toast(`Run complete: ${add.length} new signals, 1 hot`, { icon: 'radar', sub: 'Sable Point Builders scored 89', action: 'Open', onAction: () => openSignal('late0') });
    }, 2450);
  }
  App.runNow = runNow;

  // ---------------- saved search setup ----------------
  const SIZE_OPTS = ['1-50', '50-200', '200-500', '500-1000', '1000+'];
  const SRC_OPTS = [['google', 'Google Jobs'], ['adzuna', 'Adzuna'], ['ats', 'Greenhouse / Lever'], ['careers', 'Company career pages']];
  function openSearch(id) {
    const ex = id ? state.searches.find((s) => s.id === id) : null;
    const f = ex ? JSON.parse(JSON.stringify(ex)) : { name: '', keywords: ['journeyman electrician', 'apprentice electrician'], excludes: ['residential service'], locations: ['Columbus, OH'], radius: 35, sizes: ['50-200', '200-500'], payMin: 24, payMax: 44, sources: ['google', 'adzuna', 'ats'], schedule: 'Daily 6:00 AM', notify: ['email', 'hot'], assignee: 'u1' };
    const tagbox = (key, cls, ph) => `<div class="tagbox" data-tags="${key}">${f[key].map((t) => `<span class="tag ${cls}">${esc(t)}<button type="button" data-rm="${esc(t)}" aria-label="Remove ${esc(t)}">${ic('x', 'sm')}</button></span>`).join('')}<input type="text" placeholder="${ph}" aria-label="${ph}"></div>`;
    const html = `<div class="modal-head"><div><h2 id="modal-title">${ex ? 'Edit saved search' : 'New saved search'}</h2><p>Flagstop runs this every morning and scores every company it finds.</p></div><span style="flex:1"></span><button class="icon-btn" type="button" data-close aria-label="Close">${ic('x')}</button></div>
      <div class="modal-body">
        <form class="ss-form" id="ss-form" novalidate>
          <label class="field">Search name<input class="input" name="name" value="${esc(f.name)}" placeholder="e.g. Electricians, Columbus job sites" data-autofocus><span class="muted" id="name-err" style="font-weight:500;color:var(--stop)" hidden>Give the search a name so your team can find it.</span></label>
          <fieldset><legend>Keywords in the job title</legend>${tagbox('keywords', '', 'Add a keyword and press Enter')}</fieldset>
          <fieldset><legend>Exclude posts that mention</legend>${tagbox('excludes', 'ex', 'Add a word to exclude')}</fieldset>
          <div class="ss-grid2">
            <fieldset><legend>Locations</legend>${tagbox('locations', '', 'City, state')}</fieldset>
            <fieldset><legend>Radius: <span class="num" id="rad-out">${f.radius}</span> mi</legend><input type="range" min="10" max="100" step="5" name="radius" value="${f.radius}" style="width:100%;--fill:${((f.radius - 10) / 90) * 100}%" aria-label="Radius in miles"></fieldset>
          </div>
          <fieldset><legend>Company size (employees)</legend><div class="checks">${SIZE_OPTS.map((s) => `<label class="chk"><input type="checkbox" name="size" value="${s}" ${f.sizes.includes(s) ? 'checked' : ''}>${s}</label>`).join('')}</div></fieldset>
          <div class="ss-grid2">
            <fieldset><legend>Pay range ($/hr)</legend><div class="range2"><input class="input num" type="number" name="payMin" min="15" max="80" value="${f.payMin}" aria-label="Minimum pay"><span class="muted">to</span><input class="input num" type="number" name="payMax" min="10" max="80" value="${f.payMax}" aria-label="Maximum pay"></div></fieldset>
            <fieldset><legend>Run schedule</legend><select class="select" name="schedule" aria-label="Run schedule">${['Daily 6:00 AM', 'Weekdays 6:00 AM', 'Twice daily (6 AM, 1 PM)', 'Weekly, Monday 6:00 AM'].map((x) => `<option ${x === f.schedule ? 'selected' : ''}>${x}</option>`).join('')}</select></fieldset>
          </div>
          <fieldset><legend>Sources</legend><div class="checks">${SRC_OPTS.map(([k, l]) => `<label class="chk"><input type="checkbox" name="src" value="${k}" ${f.sources.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset>
          <div class="ss-grid2">
            <fieldset><legend>Notifications</legend><div class="checks" style="flex-direction:column;align-items:flex-start">${[['email', 'Morning email digest'], ['slack', 'Slack #bd-leads'], ['hot', 'Instant alert for 80+']].map(([k, l]) => `<label class="check"><input type="checkbox" name="notify" value="${k}" ${f.notify.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset>
            <fieldset><legend>Assign new signals to</legend><select class="select" name="assignee" aria-label="Assignee">${D.TEAM.map((m) => `<option value="${m.id}" ${m.id === f.assignee ? 'selected' : ''}>${m.name}</option>`).join('')}</select></fieldset>
          </div>
        </form>
        <aside class="preview" aria-live="polite">
          <div class="est"><h3>Expected matches</h3><div class="big"><span class="flap-host" id="pv-n"></span><span class="u" id="pv-u">per day</span></div><p class="hint" id="pv-hint"></p></div>
          <div><h3 style="margin-bottom:8px">Last 14 days, if this search had run</h3><div class="pv-bars" id="pv-bars"></div><div class="pv-axis"><span>Dec 6</span><span>Today</span></div></div>
          <div><h3 style="margin-bottom:8px">Sample matches</h3><div class="pv-list" id="pv-list"></div></div>
        </aside>
      </div>
      <div class="modal-foot">${ex ? `<button class="btn ghost danger-out" type="button" id="ss-del">${ic('trash-2')}Delete search</button>` : ''}<span class="sp"></span><button class="btn" type="button" data-close>Cancel</button><button class="btn primary" type="button" id="ss-save">${ic('check')}${ex ? 'Save changes' : 'Create search'}</button></div>`;
    const m = App.modal(html);
    const form = $('#ss-form', m.el);
    const read = () => {
      const fd = new FormData(form);
      f.name = fd.get('name').trim(); f.radius = +fd.get('radius'); f.sizes = fd.getAll('size'); f.payMin = +fd.get('payMin'); f.payMax = +fd.get('payMax');
      f.schedule = fd.get('schedule'); f.sources = fd.getAll('src'); f.notify = fd.getAll('notify'); f.assignee = fd.get('assignee');
    };
    const estimate = () => {
      const kw = f.keywords.length, loc = Math.max(0, f.locations.length);
      if (!kw || !loc || !f.sizes.length || !f.sources.length) return 0;
      const sizeW = { '1-50': 0.12, '50-200': 0.3, '200-500': 0.3, '500-1000': 0.18, '1000+': 0.1 };
      const srcW = { google: 0.55, adzuna: 0.2, ats: 0.15, careers: 0.1 };
      const sizes = f.sizes.reduce((a, s) => a + sizeW[s], 0), srcs = f.sources.reduce((a, s) => a + srcW[s], 0);
      const pw = Math.max(0.15, Math.min(1.3, (Math.min(f.payMax, 50) - Math.max(f.payMin, 18)) / 14));
      let n = (8 + kw * 7) * (0.6 + loc * 0.5) * Math.pow(f.radius / 35, 0.65) * (sizes / 0.6) * (srcs / 0.9) * pw * Math.pow(0.95, f.excludes.length);
      return Math.max(0, Math.round(n * 0.6));
    };
    let lastN = null;
    const paint = () => {
      const n = estimate(), weekly = f.schedule.startsWith('Weekly');
      const shown = weekly ? n * 5 : n;
      const txt = `~${shown}`;
      const el = $('#pv-n', m.el);
      if (lastN === null) M.flap(el, txt, { instant: true }); else if (txt !== lastN) M.flap(el, txt);
      lastN = txt;
      $('#pv-u', m.el).textContent = weekly ? 'per week' : 'per day';
      $('#pv-hint', m.el).textContent = n ? `About ${Math.max(1, Math.round(shown * 0.22))} hot (80+). ${n > 45 ? 'That is a lot to review: add an exclude word or tighten the radius.' : n < 6 ? 'Quiet search: widen the radius or add a keyword.' : 'A good daily load for one person.'}` : 'Add at least one keyword, one location, one company size and one source.';
      const pattern = [0.8, 1.1, 0.9, 0.4, 0.3, 1.2, 1.0, 0.95, 1.15, 0.85, 0.35, 0.3, 1.25, 1.05];
      const max = Math.max(1, n * 1.3);
      $('#pv-bars', m.el).innerHTML = pattern.map((p) => `<i style="height:${Math.max(3, ((n * p) / max) * 100)}%"></i>`).join('');
      const kws = f.keywords.join(' ').toLowerCase();
      const sample = state.signals.filter((s) => s.roles.some((r) => kws.split(/\s+/).some((w) => w.length > 3 && r.title.toLowerCase().includes(w)))).slice(0, 3);
      $('#pv-list', m.el).innerHTML = n && sample.length ? sample.map((s) => `<div class="it">${tile(s.score)}<div><b>${esc(s.company)}</b><span class="muted">${esc(s.roles[0].title)} · ${esc(s.city)}, ${s.state}</span></div></div>`).join('') : `<p class="hint">No sample matches yet.</p>`;
    };
    form.addEventListener('input', (e) => { if (e.target.name === 'radius') { $('#rad-out', m.el).textContent = e.target.value; e.target.style.setProperty('--fill', ((e.target.value - 10) / 90) * 100 + '%'); } if (e.target.name === 'name' && e.target.value.trim()) $('#name-err', m.el).hidden = true; read(); paint(); });
    form.addEventListener('change', () => { read(); paint(); });
    $$('.tagbox', m.el).forEach((tb) => {
      const key = tb.dataset.tags, input = $('input', tb);
      const cls = key === 'excludes' ? 'ex' : '';
      tb.addEventListener('click', (e) => { const rm = e.target.closest('[data-rm]'); if (rm) { f[key] = f[key].filter((x) => x !== rm.dataset.rm); rm.parentElement.remove(); paint(); input.focus(); } else input.focus(); });
      input.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ',') && input.value.trim()) { e.preventDefault(); const v = input.value.trim().replace(/,$/, ''); if (!f[key].includes(v)) { f[key].push(v); input.insertAdjacentHTML('beforebegin', `<span class="tag ${cls}">${esc(v)}<button type="button" data-rm="${esc(v)}" aria-label="Remove ${esc(v)}">${ic('x', 'sm')}</button></span>`); } input.value = ''; paint(); }
        else if (e.key === 'Enter') e.preventDefault();
        else if (e.key === 'Backspace' && !input.value && f[key].length) { f[key].pop(); const tags = $$('.tag', tb); tags[tags.length - 1].remove(); paint(); }
      });
    });
    paint();
    $('#ss-save', m.el).addEventListener('click', () => {
      read();
      if (!f.name) { const err = $('#name-err', m.el); err.hidden = false; $('[name="name"]', m.el).focus(); return; }
      if (ex) Object.assign(ex, f); else state.searches.push({ ...f, id: 's' + (state.searches.length + 1) + Date.now() % 1000 });
      m.close();
      toast(ex ? `Saved “${f.name}”` : `Created “${f.name}”`, { icon: 'bookmark', sub: ex ? 'Changes apply from the next run.' : `First run ${f.schedule.includes('Weekly') ? 'Monday' : 'tomorrow'} 6:00 AM · about ${estimate()} matches a day` });
      if (App.current === 'signals') App.render();
    });
    const del = $('#ss-del', m.el);
    if (del) del.addEventListener('click', () => { state.searches = state.searches.filter((s) => s.id !== ex.id); if (state.filters.search === ex.id) state.filters.search = 'all'; m.close(); toast(`Deleted “${ex.name}”`, { icon: 'trash-2' }); App.render(); });
  }
  App.newSearch = () => openSearch();

  // ---------------- prospects board ----------------
  const STAGES = [['new', 'New'], ['contacted', 'Contacted'], ['meeting', 'Meeting'], ['won', 'Won']];
  function pcardHTML(p) {
    const o = team(p.owner);
    return `<div class="kcard${p.converted ? ' client' : ''}" data-id="${p.id}" data-flip="${p.id}" tabindex="0" aria-label="${esc(p.company)}, ${p.stage}">
      <div class="kt">${coAv(p.company)}<div class="kn">${esc(p.company)}<div class="ks" style="margin-top:2px">${ic('map-pin', 'sm')}${esc(p.city)}</div></div>
        <span class="kgrip" aria-hidden="true">${ic('grip-vertical', 'sm')}</span><button class="btn ghost sm icon more" type="button" data-more="${p.id}" aria-label="Actions for ${esc(p.company)}" aria-haspopup="menu" aria-expanded="false">${ic('ellipsis')}</button></div>
      <div class="kf">${tile(p.score, 'mini-tile')}<span><span class="num">${p.roles}</span> roles</span><span class="sp"></span>${p.converted ? `<span class="stamp flap-host fl-ok" data-stamp></span>` : `<span class="muted">${esc(p.touched)}</span>`}${av(o.name, o.hue, 'sm')}</div>
    </div>`;
  }
  function renderProspects(main) {
    App.crumbs(['Hiring Signals', 'Prospects board']);
    const won = state.prospects.filter((p) => p.stage === 'won').length;
    main.innerHTML = `<div class="feed" style="min-height:100%">${tabsHTML('prospects')}
      <div class="toolbar"><div class="legend"><span>${ic('grip-vertical', 'sm')}Drag a card to move it, or use its menu</span></div><span class="sp"></span><span class="muted" style="font-size:12.5px"><span class="num">${state.prospects.length}</span> prospects · <span class="num">${won}</span> won this month</span></div>
      <div class="kanban" id="pkanban">${STAGES.map(([k, l]) => colHTML(k, l)).join('')}</div></div>`;
    $$('[data-stamp]', main).forEach((el) => M.flap(el, 'CLIENT', { instant: true, cls: 'fl-ok' }));
    M.kanban($('#pkanban'), { onDrop: (id, from, to, index) => moveProspect(id, from, to, index, true) });
    main.onclick = (e) => {
      const mb = e.target.closest('[data-more]'); if (!mb) return;
      const p = state.prospects.find((x) => x.id === mb.dataset.more);
      menu(mb, [...STAGES.filter(([k]) => k !== p.stage).map(([k, l]) => ({ icon: k === 'won' ? 'circle-check' : 'arrow-right', label: `Move to ${l}`, run: () => moveByMenu(p.id, k) })), '-', ...(p.fromSignal ? [{ icon: 'eye', label: 'Open signal', run: () => { location.hash = '#/signals'; setTimeout(() => openSignal(p.fromSignal), 80); } }] : []), { icon: 'trash-2', label: 'Remove from board', danger: true, run: () => removeProspect(p.id) }], { align: 'right' });
    };
    main.onkeydown = (e) => { const c = e.target.closest('.kcard'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('[data-more]', c).click(); } };
  }
  function colHTML(k, l) {
    const items = state.prospects.filter((p) => p.stage === k);
    const roles = items.reduce((a, p) => a + p.roles, 0);
    return `<section class="col ${k}" data-col="${k}" aria-label="${l}"><div class="col-head"><span class="stop" aria-hidden="true"></span>${l}<span class="num">${items.length}</span><span class="sum"><span class="num">${roles}</span> roles</span></div><div class="col-body">${items.length ? items.map(pcardHTML).join('') : `<div class="col-empty">${k === 'won' ? 'Drop a prospect here when they sign' : 'Drag a card here'}</div>`}</div></section>`;
  }
  function moveByMenu(id, to) {
    const p = state.prospects.find((x) => x.id === id), from = p.stage;
    const root = $('#pkanban');
    const card = $(`.kcard[data-id="${id}"]`, root), body = $(`[data-col="${to}"] .col-body`, root);
    M.flip(root, () => { const em = $('.col-empty', body); if (em) em.remove(); body.prepend(card); }, { enter: false });
    moveProspect(id, from, to, 0, false);
  }
  function moveProspect(id, from, to, index, dragged) {
    const p = state.prospects.find((x) => x.id === id);
    if (!p) return;
    const arr = state.prospects.filter((x) => x.id !== id);
    p.stage = to;
    const inCol = arr.filter((x) => x.stage === to);
    const anchor = inCol[index];
    const pos = anchor ? arr.indexOf(anchor) : arr.length;
    arr.splice(pos, 0, p);
    state.prospects = arr;
    paintColHeads();
    if (from === to) return;
    const card = $(`.kcard[data-id="${id}"]`);
    if (to === 'won' && !p.converted) { convert(p, card); return; }
    p.touched = { new: 'Moved back to New', contacted: 'Contacted just now', meeting: 'Meeting to schedule', won: 'Won' }[to];
    if (card) { const t = $('.kf .muted', card); if (t) t.textContent = p.touched; }
    toast(`${p.company} moved to ${STAGES.find((s) => s[0] === to)[1]}`, { icon: 'arrow-right', action: 'Undo', onAction: () => { p.stage = from; App.render(); } });
  }
  function paintColHeads() {
    STAGES.forEach(([k]) => {
      const col = $(`[data-col="${k}"]`); if (!col) return;
      const items = state.prospects.filter((p) => p.stage === k);
      $('.col-head .num', col).textContent = items.length;
      $('.col-head .sum', col).innerHTML = `<span class="num">${items.reduce((a, p) => a + p.roles, 0)}</span> roles`;
      const body = $('.col-body', col);
      if (!items.length && !$('.col-empty', body) && !$('.kcard', body)) body.innerHTML = `<div class="col-empty">${k === 'won' ? 'Drop a prospect here when they sign' : 'Drag a card here'}</div>`;
    });
    const tp = $('#tab-pros'); if (tp) tp.textContent = state.prospects.length;
  }
  function removeProspect(id) {
    const p = state.prospects.find((x) => x.id === id);
    state.prospects = state.prospects.filter((x) => x.id !== id);
    if (p.fromSignal) state.added.delete(p.fromSignal);
    const card = $(`.kcard[data-id="${id}"]`);
    if (card) M.leave(card, card.closest('.col-body'), 1);
    setTimeout(paintColHeads, 220);
    toast(`Removed ${p.company} from the board`, { icon: 'trash-2', action: 'Undo', onAction: () => { state.prospects.push(p); if (p.fromSignal) state.added.add(p.fromSignal); App.render(); } });
  }

  // the conversion moment: card lands in Won, flips to CLIENT, two job orders travel to Jobs, counts flip on arrival
  function convert(p, card) {
    p.converted = true; p.touched = 'Won today';
    const ROLE_BY_IND = ['Carpenter', 'Construction Laborer', 'Journeyman Electrician', 'Concrete Finisher', 'Ironworker', 'Heavy Equipment Operator'];
    const sig = p.fromSignal && state.signals.find((x) => x.id === p.fromSignal);
    const r1 = sig ? sig.roles[0].title.split(',')[0] : ROLE_BY_IND[App.hueOf(p.company) % ROLE_BY_IND.length];
    const r2 = sig && sig.roles[1] ? sig.roles[1].title.split(',')[0] : ROLE_BY_IND[(App.hueOf(p.company) + 2) % ROLE_BY_IND.length];
    const clientId = 'cl' + (state.clients.length + 1) + 'x';
    state.clients.unshift({ id: clientId, name: p.company, city: p.city, industry: 'New account', since: 2026, owner: p.owner, health: 'new', fillRate: 0, spend: 'New', fresh: true });
    const n1 = Math.max(2, Math.round(p.roles * 0.6)), n2 = Math.max(1, p.roles - n1);
    const no = 2041 + state.jobs.filter((j) => j.fresh).length;
    state.jobs.unshift({ id: 'jn1' + p.id, no, title: r1, client: clientId, openings: n1, filled: 0, pay: 18, bill: 25.56, status: 'open', age: 0, owner: 'u3', fresh: true }, { id: 'jn2' + p.id, no: no + 1, title: r2, client: clientId, openings: n2, filled: 0, pay: 19.5, bill: 27.69, status: 'open', age: 0, owner: 'u5', fresh: true });
    const matched = App.matchesForProspect ? App.matchesForProspect(p, r1).filter((m) => !state.finder.added.has(m.p.id)).slice(0, 6) : [];
    const addedC = App.addMatchesToJob ? App.addMatchesToJob(matched, 'jn1' + p.id) : [];
    if (card) {
      card.classList.add('client');
      const kf = $('.kf', card), t = $('.muted', kf);
      const stamp = document.createElement('span'); stamp.className = 'stamp flap-host'; stamp.setAttribute('data-stamp', '');
      if (t) t.replaceWith(stamp); else kf.insertBefore(stamp, kf.lastElementChild);
      M.flap(stamp, 'PROSPECT', { instant: true, cls: 'fl-ok' });
      setTimeout(() => M.flap(stamp, 'CLIENT', { cls: 'fl-ok' }), 60);
    }
    const jobsNav = $('#nav a[data-route="jobs"]'), clientsNav = $('#nav a[data-route="clients"]');
    const railVisible = $('#rail').getBoundingClientRect().right > 10 && getComputedStyle($('#rail')).visibility !== 'hidden';
    const targetEl = railVisible ? jobsNav : $('#menu-btn');
    const land = () => { App.updateNav(); M.flap($('#nav-jobs'), String(state.jobs.filter((j) => j.status !== 'filled').length)); M.flap($('#nav-clients'), String(state.clients.length)); setTimeout(() => { $('#nav-jobs').classList.remove('flap'); $('#nav-clients').classList.remove('flap'); }, 700); };
    const landCand = () => { App.updateNav(); M.flap($('#nav-cand'), String(state.candidates.length)); setTimeout(() => $('#nav-cand').classList.remove('flap'), 700); };
    if (!M.reduced && card) {
      const from = card.getBoundingClientRect(), to = targetEl.getBoundingClientRect();
      ['JOB ORDER 1', 'JOB ORDER 2'].forEach((label, i) => {
        const chip = document.createElement('div'); chip.className = 'jo-chip'; chip.innerHTML = `${ic('briefcase', 'sm')}${label}`;
        document.body.appendChild(chip);
        const sx = from.left + 12, sy = from.top + from.height / 2 - 13 + i * 8;
        const ex = to.right - 70, ey = to.top + to.height / 2 - 13;
        const mx = (sx + ex) / 2, my = Math.min(sy, ey) - 120;
        chip.style.left = '0px'; chip.style.top = '0px';
        chip.animate([
          { transform: `translate(${sx}px, ${sy}px) scale(.9)`, opacity: 0 },
          { transform: `translate(${sx + (mx - sx) * 0.15}px, ${sy - 30}px) scale(1)`, opacity: 1, offset: 0.15 },
          { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${ex}px, ${ey}px) scale(.6)`, opacity: 0 }
        ], { duration: 860, delay: 140 + i * 90, easing: M.EASE_IN_OUT, fill: 'both' }).onfinish = () => { chip.remove(); if (i === 1) land(); };
      });
      // the matched people follow the job orders: they land on Candidates, overlapping the second chip
      const candNav = railVisible ? $('#nav a[data-route="candidates"]') : $('#menu-btn');
      const cto = candNav.getBoundingClientRect();
      const faces = addedC.slice(0, 3);
      const chips = faces.map((c) => `<span class="av sm" style="--h:${c.hue}">${esc(App.initials(c.name))}</span>`);
      if (addedC.length > 3) chips.push(`<span class="av sm more">+${addedC.length - 3}</span>`);
      const gaps = [0, 55, 100, 135];
      chips.forEach((h, i) => {
        const el = document.createElement('div'); el.className = 'face-chip'; el.innerHTML = h; document.body.appendChild(el);
        const sx = from.left + from.width - 60 + i * 14, sy = from.top + from.height - 30;
        const ex = cto.right - 60, ey = cto.top + cto.height / 2 - 11;
        const mx = (sx + ex) / 2, my = Math.min(sy, ey) - 70;
        el.style.left = '0px'; el.style.top = '0px';
        el.animate([
          { transform: `translate(${sx}px, ${sy}px) scale(.8)`, opacity: 0 },
          { transform: `translate(${sx}px, ${sy - 24}px) scale(1)`, opacity: 1, offset: 0.18 },
          { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.58 },
          { transform: `translate(${ex}px, ${ey}px) scale(.7)`, opacity: 0 }
        ], { duration: 820, delay: 260 + gaps[i], easing: M.EASE_IN_OUT, fill: 'both' }).onfinish = () => { el.remove(); if (i === chips.length - 1) landCand(); };
      });
      if (!chips.length) landCand();
    } else { land(); landCand(); }
    const candLine = addedC.length ? ` · ${addedC.length} candidates added` : '';
    setTimeout(() => {
      const t = toast('', { big: true, ok: true, icon: 'circle-check', ms: 8000, html: `<span class="flap-host" id="conv-flap"></span><br><b>${esc(p.company)} is now a client</b><small>2 job orders${candLine}: ${r1} ×${n1}, ${r2} ×${n2}${addedC.length ? '. Matched people are in Screened.' : ''}</small>`, action: 'View jobs', onAction: () => (location.hash = '#/jobs') });
      const f = $('#conv-flap', t.el); M.flap(f, 'WON', { instant: true, cls: 'fl-ok' }); setTimeout(() => M.flap(f, 'ARRIVED', { cls: 'fl-ok' }), 80);
    }, 200);
    if (clientsNav) clientsNav.setAttribute('data-pulse', '');
  }

  // ---------------- view + keys ----------------
  App.views.signals = function (main, params) {
    if (params[0] === 'prospects') { $('#bulkbar').hidden = true; renderProspects(main); return; }
    renderFeed(main);
  };
  App.onKey = function (e, key) {
    if (App.current !== 'signals' || App.params[0] === 'prospects') return;
    const list = visible(); if (!list.length) return;
    const moveTo = (i) => {
      cursor = Math.max(0, Math.min(list.length - 1, i));
      $$('.sig').forEach((r) => r.classList.remove('is-cursor'));
      const r = $(`.sig[data-id="${list[cursor].id}"]`); if (r) { r.classList.add('is-cursor'); r.scrollIntoView({ block: 'nearest' }); }
      if (activeId) openSignal(list[cursor].id);
    };
    if (key === 'j' || e.key === 'ArrowDown' && !activeId) { e.preventDefault(); moveTo(cursor + 1); }
    else if (key === 'k' || e.key === 'ArrowUp' && !activeId) { e.preventDefault(); moveTo(cursor - 1); }
    else if (e.key === 'Enter' || key === 'o') { if (cursor >= 0) { e.preventDefault(); openSignal(list[cursor].id); } }
    else if (key === 'a') { const id = activeId || (list[cursor] && list[cursor].id); if (id) { e.preventDefault(); addProspect(id, $(`.sig[data-id="${id}"] [data-act="add"]`)); } }
    else if (key === 'x') { const s = list[cursor]; if (s) { e.preventDefault(); toggleSelect(s.id, !state.selected.has(s.id)); } }
    else if (key === 'e') { const id = activeId || (list[cursor] && list[cursor].id); if (id) { e.preventDefault(); const a = activeId ? $('[data-dr="dismiss"]') : $(`.sig[data-id="${id}"] [data-act="dismiss"]`); if (a) dismissMenu(id, a); } }
    else if (key === 'r') { e.preventDefault(); runNow(); }
  };
})();
