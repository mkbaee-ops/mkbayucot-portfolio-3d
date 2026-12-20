/* Flagstop app core: state, router, toasts, menus, drawer, modal, command palette, shortcuts, theme. */
(function () {
  'use strict';
  const D = window.FS, M = window.FSMotion;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const initials = (n) => n.split(/\s+/).filter((w) => /[A-Za-z]/.test(w[0])).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const hueOf = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const av = (name, hue, cls = '') => `<span class="av ${cls}" style="--h:${hue ?? hueOf(name)}" aria-hidden="true">${esc(initials(name))}</span>`;
  const coAv = (name, cls = '') => `<span class="co ${cls}" style="--h:${hueOf(name)}" aria-hidden="true">${esc(initials(name.replace(/&/g, '')))}</span>`;
  const tier = (s) => (s >= 80 ? 'hot' : s >= 60 ? 'warm' : 'cold');
  const tierIcon = { hot: 'flame', warm: 'thermometer', cold: 'snowflake' };
  const tile = (score, cls = '') => { const t = tier(score); return `<span class="tile ${t} ${cls}" role="img" aria-label="Score ${score}, ${t}"><span class="flap-host" data-score>${score}</span><svg class="i tier" aria-hidden="true"><use href="#i-${tierIcon[t]}"/></svg></span>`; };
  const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
  const team = (id) => D.TEAM.find((t) => t.id === id);
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  const state = {
    signals: D.SIGNALS.map((s) => ({ ...s })),
    prospects: D.PROSPECTS.map((p) => ({ ...p })),
    candidates: D.CANDIDATES.map((c) => ({ ...c })),
    jobs: D.JOBS.map((j) => ({ ...j })),
    clients: D.CLIENTS.map((c) => ({ ...c })),
    searches: D.SEARCHES.map((s) => ({ ...s })),
    dismissed: new Map(), added: new Set(), selected: new Set(),
    filters: { tier: 'all', badges: new Set(), sort: 'score', min: 0, search: 'all', q: '' },
    lastRun: '06:00', loadedOnce: false
  };

  // ---------- toasts (transitions, not keyframes: they retarget when several arrive) ----------
  function toast(msg, o = {}) {
    const host = $('#toasts');
    const t = document.createElement('div');
    t.className = 'toast enter' + (o.big ? ' big' : '');
    t.setAttribute('role', 'status');
    t.innerHTML = `${ic(o.icon || 'check', 'ti ' + (o.ok ? 'ok' : ''))}<div class="tx">${o.html || esc(msg)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div>${o.action ? `<button type="button">${esc(o.action)}</button>` : ''}`;
    host.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.remove('enter')));
    let timer;
    const close = () => { clearTimeout(timer); t.classList.add('leave'); setTimeout(() => t.remove(), 260); };
    const arm = () => { timer = setTimeout(close, o.ms || 4200); };
    t.addEventListener('mouseenter', () => clearTimeout(timer));
    t.addEventListener('mouseleave', arm);
    if (o.action) t.querySelector('button').addEventListener('click', () => { o.onAction && o.onAction(); close(); });
    arm();
    while (host.children.length > 3) host.firstElementChild.remove();
    return { el: t, close };
  }

  // ---------- popover menu (origin-aware) ----------
  let openMenu = null;
  function menu(anchor, items, o = {}) {
    closeMenu();
    const m = document.createElement('div');
    m.className = 'menu'; m.setAttribute('role', 'menu');
    m.innerHTML = (o.title ? `<div class="mh">${esc(o.title)}</div>` : '') + items.map((it, i) => it === '-' ? '<hr>' : `<button type="button" role="menuitem" data-i="${i}" class="${it.danger ? 'danger' : ''}">${it.icon ? ic(it.icon) : ''}<span>${esc(it.label)}</span></button>`).join('');
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
    let left = o.align === 'right' ? r.right - mw : r.left, top = r.bottom + 6, oy = 'top';
    if (top + mh > innerHeight - 8) { top = r.top - mh - 6; oy = 'bottom'; }
    left = Math.max(8, Math.min(left, innerWidth - mw - 8));
    m.style.left = left + 'px'; m.style.top = top + 'px';
    m.style.setProperty('--origin', `${o.align === 'right' ? 'right' : 'left'} ${oy}`);
    m.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (!b) return; const it = items[+b.dataset.i]; closeMenu(); anchor.focus({ preventScroll: true }); it.run && it.run(); });
    m.addEventListener('keydown', (e) => {
      const bs = $$('button', m); const i = bs.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
      if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); anchor.focus(); }
      if (e.key === 'Tab') closeMenu();
    });
    openMenu = { m, anchor };
    anchor.setAttribute('aria-expanded', 'true');
    $('button', m).focus({ preventScroll: true });
    return m;
  }
  function closeMenu() { if (!openMenu) return; openMenu.anchor.setAttribute('aria-expanded', 'false'); openMenu.m.remove(); openMenu = null; }
  document.addEventListener('pointerdown', (e) => { if (openMenu && !openMenu.m.contains(e.target) && !openMenu.anchor.contains(e.target)) closeMenu(); });

  // ---------- drawer (side panel; leaves the way it came) ----------
  let drawerClose = null, drawerReturn = null;
  function openDrawer(html, onClose) {
    const d = $('#drawer'), s = $('#scrim');
    const wasOpen = d.classList.contains('open');
    d.innerHTML = html;
    d.classList.remove('closing');
    if (!wasOpen) drawerReturn = document.activeElement;
    d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
    s.classList.add('on'); s.classList.toggle('soft', innerWidth > 1180);
    drawerClose = onClose || null;
    if (!wasOpen) setTimeout(() => { const f = $('[data-autofocus]', d) || $('button', d); f && f.focus({ preventScroll: true }); }, 60);
    return d;
  }
  function closeDrawer() {
    const d = $('#drawer');
    if (!d.classList.contains('open')) return false;
    d.classList.add('closing'); d.classList.remove('open'); d.setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('on');
    const cb = drawerClose; drawerClose = null; cb && cb();
    if (drawerReturn && document.contains(drawerReturn)) drawerReturn.focus({ preventScroll: true });
    return true;
  }
  $('#scrim').addEventListener('click', () => { closeDrawer(); closeRail(); });

  // ---------- modal (saved search setup needs protected focus) ----------
  function modal(html, o = {}) {
    const layer = $('#layer');
    const w = document.createElement('div');
    w.className = 'modal-wrap';
    w.innerHTML = `<div class="scrim on"></div><div class="modal enter" role="dialog" aria-modal="true" aria-labelledby="modal-title">${html}</div>`;
    layer.appendChild(w);
    const ret = document.activeElement;
    const mdl = $('.modal', w);
    requestAnimationFrame(() => requestAnimationFrame(() => mdl.classList.remove('enter')));
    const close = () => { mdl.classList.add('leave'); $('.scrim', w).classList.remove('on'); setTimeout(() => w.remove(), 180); ret && ret.focus && ret.focus({ preventScroll: true }); document.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); }
      if (e.key === 'Tab') { const f = $$('button, input, select, textarea, [tabindex="0"]', mdl).filter((x) => !x.disabled && x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    document.addEventListener('keydown', onKey, true);
    $('.scrim', w).addEventListener('click', close);
    $$('[data-close]', w).forEach((b) => b.addEventListener('click', close));
    setTimeout(() => { const f = $('[data-autofocus]', mdl); f && f.focus(); }, 40);
    return { el: mdl, close };
  }

  // ---------- rail on phones ----------
  function openRail() { $('#rail').classList.add('open'); $('#scrim').classList.add('on'); $('#scrim').classList.remove('soft'); $('#menu-btn').setAttribute('aria-expanded', 'true'); }
  function closeRail() { if (!$('#rail').classList.contains('open')) return false; $('#rail').classList.remove('open'); if (!$('#drawer').classList.contains('open')) $('#scrim').classList.remove('on'); $('#menu-btn').setAttribute('aria-expanded', 'false'); return true; }
  $('#menu-btn').addEventListener('click', openRail);
  $('#nav').addEventListener('click', () => closeRail());

  // ---------- theme ----------
  function effectiveTheme() { const t = document.documentElement.getAttribute('data-theme'); if (t) return t; return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  function paintThemeBtn() { const dark = effectiveTheme() === 'dark'; const b = $('#theme-btn'); b.innerHTML = ic(dark ? 'sun' : 'moon', 'lg'); b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); }
  function setTheme(t) {
    if (t === 'system') { document.documentElement.removeAttribute('data-theme'); try { localStorage.removeItem('fs-theme'); } catch (e) {} }
    else { document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('fs-theme', t); } catch (e) {} }
    paintThemeBtn();
    if (App.current === 'dashboard' || App.current === 'settings') App.render();
  }
  $('#theme-btn').addEventListener('click', () => setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark'));
  $('#notif-btn').addEventListener('click', (e) => menu(e.currentTarget, [
    { icon: 'flame', label: 'Granite Ridge Builders scored 94', run: () => { location.hash = '#/signals'; setTimeout(() => App.openSignal && App.openSignal('sig1'), 80); } },
    { icon: 'calendar', label: 'Highmeadow Construction Group job site walk Wed 2:00', run: () => { location.hash = '#/signals/prospects'; } },
    { icon: 'circle-check', label: 'Shanice Jefferson accepted the offer', run: () => { location.hash = '#/candidates'; } }
  ], { title: 'Notifications', align: 'right' }));
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-toast]'); if (t) toast(t.dataset.toast, { icon: 'info' }); });

  // ---------- router ----------
  const App = {
    state, toast, menu, closeMenu, openDrawer, closeDrawer, modal, ic, esc, av, coAv, tile, tier, tierIcon, money, team, hueOf, initials, $, $$,
    views: {}, current: null, params: [],
    render() {
      const main = $('#main');
      const [name, ...params] = (location.hash.replace(/^#\/?/, '') || 'signals').split('/');
      const view = App.views[name] ? name : 'signals';
      const changed = view !== App.current || params.join('/') !== App.params.join('/');
      App.current = view; App.params = params;
      $$('#nav a').forEach((a) => { if (a.dataset.route === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      closeMenu();
      if (changed) { closeDrawer(); closeRail(); }
      App.views[view](main, params);
      if (changed) main.scrollTop = 0;
    },
    crumbs(parts) { $('#crumbs').innerHTML = parts.map((p, i) => i ? `<span class="sep">/</span><span class="${i < parts.length - 1 ? 'muted' : ''}">${p}</span>` : `<span class="${parts.length > 1 ? 'muted' : ''}">${p}</span>`).join(''); document.title = `${parts.map((p) => p.replace(/<[^>]+>/g, '')).slice(-1)[0]} · Flagstop`; },
    setNavCount(id, n) { const el = $('#' + id); if (!el) return; M.flap(el, String(n)); el.classList.remove('flap'); },
    start() {
      document.body.insertAdjacentHTML('afterbegin', window.ICON_SPRITE);
      $('#kbd-mod').textContent = isMac ? '⌘K' : 'Ctrl K';
      paintThemeBtn();
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { paintThemeBtn(); if (App.current === 'dashboard') App.render(); });
      addEventListener('hashchange', App.render);
      App.render();
      App.updateNav();
    },
    updateNav() {
      const hot = state.signals.filter((s) => s.score >= 80 && !state.dismissed.has(s.id) && !state.added.has(s.id)).length;
      const host = $('#nav-hot .flap-host');
      M.flap(host, String(hot)); host.classList.remove('flap');
      $('#nav-jobs').textContent = state.jobs.filter((j) => j.status !== 'filled').length;
      $('#nav-clients').textContent = state.clients.length;
      $('#nav-cand').textContent = state.candidates.length;
      const nf = $('#nav-finder'); if (nf && state.pools) nf.textContent = state.pools.reduce((a, p) => a + p.newWeek, 0) ? '+' + state.pools.reduce((a, p) => a + p.newWeek, 0) : '';
    },
    setTheme, effectiveTheme, isMac
  };

  // ---------- command palette (no open/close animation: opened many times a day) ----------
  function cmdk() {
    if ($('.cmdk-wrap')) return;
    const w = document.createElement('div');
    w.className = 'cmdk-wrap';
    w.innerHTML = `<div class="scrim"></div><div class="cmdk" role="dialog" aria-modal="true" aria-label="Command palette"><div class="cmdk-in">${ic('search', 'lg')}<input type="text" placeholder="Search companies, candidates, jobs, or type a command" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="cmdk-list" autocomplete="off"><kbd>Esc</kbd></div><div class="cmdk-list" id="cmdk-list" role="listbox"></div><div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>`;
    document.body.appendChild(w);
    const ret = document.activeElement;
    const input = $('input', w), list = $('.cmdk-list', w);
    const go = (h) => () => { location.hash = h; };
    const base = [
      { g: 'Go to', icon: 'radar', label: 'Hiring Signals', r: 'G S', run: go('#/signals') },
      { g: 'Go to', icon: 'square-kanban', label: 'Prospects board', r: 'G P', run: go('#/signals/prospects') },
      { g: 'Go to', icon: 'layout-dashboard', label: 'Dashboard', r: 'G D', run: go('#/dashboard') },
      { g: 'Go to', icon: 'user-search', label: 'Candidate Finder', r: 'G F', run: go('#/finder') },
      { g: 'Go to', icon: 'users-round', label: 'Talent pools', r: '', run: go('#/finder/pools') },
      { g: 'Go to', icon: 'users', label: 'Candidates', r: 'G C', run: go('#/candidates') },
      { g: 'Go to', icon: 'briefcase', label: 'Jobs', r: 'G J', run: go('#/jobs') },
      { g: 'Go to', icon: 'building-2', label: 'Clients', r: 'G L', run: go('#/clients') },
      { g: 'Go to', icon: 'settings', label: 'Settings', r: '', run: go('#/settings') },
      { g: 'Actions', icon: 'plus', label: 'New saved search', r: 'N', run: () => App.newSearch && App.newSearch() },
      { g: 'Actions', icon: 'refresh-cw', label: 'Run signals now', r: 'R', run: () => { location.hash = '#/signals'; setTimeout(() => App.runNow && App.runNow(), 120); } },
      { g: 'Actions', icon: effectiveTheme() === 'dark' ? 'sun' : 'moon', label: `Switch to ${effectiveTheme() === 'dark' ? 'light' : 'dark'} theme`, r: 'T', run: () => setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark') },
      { g: 'Actions', icon: 'keyboard', label: 'Keyboard shortcuts', r: '?', run: () => shortcuts() }
    ];
    const entities = [
      ...state.signals.filter((s) => !state.dismissed.has(s.id)).map((s) => ({ g: 'Signals', icon: tierIcon[tier(s.score)], label: s.company, r: `<span class="num">${s.score}</span>`, sub: `${s.city}, ${s.state}`, run: () => { location.hash = '#/signals'; setTimeout(() => App.openSignal(s.id), 80); } })),
      ...state.candidates.map((c) => ({ g: 'Candidates', icon: 'users', label: c.name, r: esc(c.role), run: go('#/candidates/' + c.id) })),
      ...state.jobs.map((j) => ({ g: 'Jobs', icon: 'briefcase', label: j.title, r: esc(state.clients.find((c) => c.id === j.client)?.name || ''), run: go('#/jobs') })),
      ...state.clients.map((c) => ({ g: 'Clients', icon: 'building-2', label: c.name, r: esc(c.city), run: go('#/clients') }))
    ];
    let items = [], sel = 0;
    function paint() {
      const q = input.value.trim().toLowerCase();
      items = q ? [...base, ...entities].filter((it) => it.label.toLowerCase().includes(q) || (it.sub || '').toLowerCase().includes(q)).slice(0, 40) : base.concat(entities.filter((e) => e.g === 'Signals').slice(0, 4));
      sel = Math.min(sel, Math.max(0, items.length - 1));
      let g = '';
      list.innerHTML = items.length ? items.map((it, i) => { const head = it.g !== g ? `<div class="cmdk-g">${esc((g = it.g))}</div>` : ''; return `${head}<div class="cmdk-it" role="option" id="ck-${i}" data-i="${i}" aria-selected="${i === sel}">${ic(it.icon)}<span>${esc(it.label)}</span><span class="r">${it.r.startsWith('<') ? it.r : it.r.split(' ').filter(Boolean).map((k) => `<kbd>${esc(k)}</kbd>`).join('') || it.r}</span></div>`; }).join('') : `<div class="empty" style="margin:8px;padding:28px"><h3>No matches for “${esc(input.value)}”</h3><p>Try a company, a person or a job title.</p></div>`;
      input.setAttribute('aria-activedescendant', items.length ? 'ck-' + sel : '');
      const cur = $(`[data-i="${sel}"]`, list); cur && cur.scrollIntoView({ block: 'nearest' });
    }
    const close = () => { w.remove(); ret && ret.focus && ret.focus({ preventScroll: true }); };
    input.addEventListener('input', () => { sel = 0; paint(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); paint(); }
      else if (e.key === 'Enter') { e.preventDefault(); const it = items[sel]; if (it) { close(); it.run(); } }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    });
    list.addEventListener('click', (e) => { const r = e.target.closest('[data-i]'); if (!r) return; const it = items[+r.dataset.i]; close(); it.run(); });
    list.addEventListener('mousemove', (e) => { const r = e.target.closest('[data-i]'); if (r && +r.dataset.i !== sel) { sel = +r.dataset.i; $$('.cmdk-it', list).forEach((x) => x.setAttribute('aria-selected', x === r)); } });
    $('.scrim', w).addEventListener('click', close);
    paint(); input.focus();
  }
  $('#search-btn').addEventListener('click', cmdk);

  function shortcuts() {
    const k = (a) => a.split(' ').map((x) => `<kbd>${x}</kbd>`).join('');
    const rows = [[isMac ? '⌘ K' : 'Ctrl K', 'Search and commands'], ['G S', 'Hiring Signals'], ['G P', 'Prospects board'], ['G F', 'Candidate Finder'], ['G D', 'Dashboard'], ['G C', 'Candidates'], ['G J', 'Jobs'], ['G L', 'Clients'], ['J', 'Next signal'], ['K', 'Previous signal'], ['Enter', 'Open signal'], ['A', 'Add as prospect'], ['X', 'Select signal'], ['E', 'Dismiss signal'], ['N', 'New saved search'], ['R', 'Run signals now'], ['T', 'Switch theme'], ['Esc', 'Close panel']];
    const m = modal(`<div class="modal-head"><div><h2 id="modal-title">Keyboard shortcuts</h2><p>Everything in Flagstop works without a mouse.</p></div><span style="flex:1"></span><button class="icon-btn" data-close aria-label="Close">${ic('x')}</button></div><div style="overflow:auto"><div class="keys">${rows.map((r) => `<div><span>${r[1]}</span><span class="k">${k(r[0])}</span></div>`).join('')}</div></div><div class="modal-foot"><span class="sp"></span><button class="btn" data-close data-autofocus>Done</button></div>`);
    m.el.style.width = 'min(640px, 100%)';
  }
  App.shortcuts = shortcuts;
  App.cmdk = cmdk;

  // ---------- global keys ----------
  let gPending = 0;
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = t.closest && t.closest('input, textarea, select, [contenteditable="true"]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdk(); return; }
    if (e.key === 'Escape') { if (openMenu) { closeMenu(); return; } if ($('.cmdk-wrap') || $('.modal-wrap')) return; if (closeRail()) return; if (closeDrawer()) return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey || $('.cmdk-wrap') || $('.modal-wrap')) return;
    const key = e.key.toLowerCase();
    if (gPending && Date.now() - gPending < 900) {
      gPending = 0;
      const map = { s: '#/signals', p: '#/signals/prospects', f: '#/finder', d: '#/dashboard', c: '#/candidates', j: '#/jobs', l: '#/clients' };
      if (map[key]) { e.preventDefault(); location.hash = map[key]; }
      return;
    }
    if (key === 'g') { gPending = Date.now(); return; }
    if (e.key === '?') { e.preventDefault(); shortcuts(); return; }
    if (key === 't') { setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark'); return; }
    if (key === 'n' && App.newSearch) { e.preventDefault(); App.newSearch(); return; }
    if (App.onKey) App.onKey(e, key);
  });

  window.FSApp = App;
})();
