/* Flagstop motion layer: springs (Apple-style damping + response), split-flap figures, FLIP moves, kanban drag.
   One constant: enters use --ease-out, moves use --ease-in-out, dragged things use one spring. */
(function () {
  'use strict';
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const M = { get reduced() { return mq.matches; } };
  const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';
  const EASE_IN_OUT = 'cubic-bezier(.77,0,.175,1)';
  M.EASE_OUT = EASE_OUT; M.EASE_IN_OUT = EASE_IN_OUT;

  // ---- spring: one axis per value (2D motion is two independent springs) ----
  // response = seconds to (roughly) reach target, damping 1 = no overshoot, 0.8 = a little bounce after a flick
  M.spring = function (opts) {
    const { from, to, velocity = 0, response = 0.35, damping = 1, onUpdate, onDone } = opts;
    const w = (2 * Math.PI) / response, k = w * w, c = 2 * damping * w;
    let x = from - to, v = velocity, last = performance.now(), raf = 0, stopped = false;
    function frame(now) {
      if (stopped) return;
      let dt = Math.min(0.064, (now - last) / 1000); last = now;
      const steps = Math.ceil(dt / (1 / 240)); const h = dt / steps;
      for (let i = 0; i < steps; i++) { const a = -k * x - c * v; v += a * h; x += v * h; }
      onUpdate(to + x, v);
      if (Math.abs(x) < 0.25 && Math.abs(v) < 6) { onUpdate(to, 0); onDone && onDone(); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { stop() { stopped = true; cancelAnimationFrame(raf); }, get value() { return to + x; }, get velocity() { return v; } };
  };
  M.spring2D = function (opts) {
    const { from, to, velocity = { x: 0, y: 0 }, response, damping, onUpdate, onDone } = opts;
    const cur = { x: from.x, y: from.y }; let done = 0;
    const fin = () => { if (++done === 2 && onDone) onDone(); };
    const sx = M.spring({ from: from.x, to: to.x, velocity: velocity.x, response, damping, onUpdate: (v) => { cur.x = v; onUpdate(cur); }, onDone: fin });
    const sy = M.spring({ from: from.y, to: to.y, velocity: velocity.y, response, damping, onUpdate: (v) => { cur.y = v; onUpdate(cur); }, onDone: fin });
    return { stop() { sx.stop(); sy.stop(); } };
  };

  // ---- split-flap: characters flip only where the value changed ----
  const DIGITS = '0123456789';
  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function chars(el, text) {
    el.innerHTML = '';
    for (const ch of text) {
      const s = document.createElement('span');
      s.className = ch === ' ' ? 'ch sp' : 'ch';
      s.textContent = ch === ' ' ? ' ' : ch;
      el.appendChild(s);
    }
    el.setAttribute('aria-label', text);
  }
  M.flap = function (el, text, opts = {}) {
    text = String(text);
    const prev = el.dataset.flap;
    el.dataset.flap = text;
    el.classList.add('flap');
    if (opts.cls) el.classList.add(opts.cls);
    if (prev === undefined || opts.instant || M.reduced || prev === text) { chars(el, text); return; }
    const p = prev.padStart(text.length, ' ').slice(-text.length);
    chars(el, p.length === text.length ? p : text);
    const spans = [...el.children];
    let delay = 0, gap = 70, n = 0;
    [...text].forEach((ch, i) => {
      const span = spans[i];
      if (!span || p[i] === ch) { if (span) span.textContent = ch === ' ' ? ' ' : ch; return; }
      const pool = DIGITS.includes(ch) ? DIGITS : ALPHA;
      const mid = ch === ' ' ? ' ' : pool[(pool.indexOf(ch) + 3 + n) % pool.length];
      const seq = [mid, ch];
      const d = delay;
      seq.forEach((c, step) => {
        setTimeout(() => {
          span.textContent = c === ' ' ? ' ' : c;
          span.animate([{ transform: 'rotateX(88deg)', filter: 'brightness(.55)' }, { transform: 'rotateX(0deg)', filter: 'brightness(1)' }], { duration: 130, easing: EASE_OUT });
        }, d + step * 120);
      });
      delay += gap; gap = Math.max(28, gap - 12); n++;
    });
  };

  // ---- FLIP: animate layout changes of [data-flip] children inside a root ----
  M.flip = function (root, mutate, opts = {}) {
    const els = [...root.querySelectorAll('[data-flip]')];
    const before = new Map(els.map((e) => [e.dataset.flip, e.getBoundingClientRect()]));
    mutate();
    if (M.reduced) return;
    root.querySelectorAll('[data-flip]').forEach((e) => {
      const b = before.get(e.dataset.flip);
      if (!b) { if (opts.enter !== false) e.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE_OUT, fill: 'backwards', delay: opts.enterDelay || 0 }); return; }
      const a = e.getBoundingClientRect();
      const dx = b.left - a.left, dy = b.top - a.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: opts.duration || 260, easing: EASE_IN_OUT });
    });
  };

  // ---- leave: element stops taking space at once, siblings close the gap while it fades ----
  M.leave = function (el, root, dir = 1) {
    if (M.reduced) { el.remove(); return; }
    const r = el.getBoundingClientRect(), pr = el.offsetParent ? el.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
    M.flip(root, () => {
      el.style.position = 'absolute'; el.style.width = r.width + 'px'; el.style.left = (r.left - pr.left) + 'px'; el.style.top = (r.top - pr.top + (el.offsetParent ? el.offsetParent.scrollTop : 0)) + 'px'; el.style.margin = '0'; el.style.zIndex = '1';
      el.removeAttribute('data-flip'); el.classList.add('leaving');
    });
    el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${24 * dir}px)` }], { duration: 200, easing: EASE_OUT, fill: 'forwards' }).onfinish = () => el.remove();
  };

  // ---- kanban drag (pointer events, 1:1 tracking, velocity handoff into a spring) ----
  M.kanban = function (root, opts) {
    let st = null;
    const THRESH = 6;
    root.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const card = e.target.closest('.kcard');
      if (!card || e.target.closest('button, a, input, select')) return;
      // on touch screens a card drags from its grip, so a swipe on the card still scrolls the board
      if (e.pointerType === 'touch' && !e.target.closest('.kgrip')) return;
      const r = card.getBoundingClientRect();
      st = { card, id: card.dataset.id, x0: e.clientX, y0: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, r, started: false, hist: [], fromCol: card.closest('[data-col]').dataset.col, pid: e.pointerId };
    });
    function begin(e) {
      st.started = true;
      const { card, r } = st;
      const g = card.cloneNode(true);
      g.classList.add('drag-ghost'); g.removeAttribute('data-flip');
      g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; g.style.left = '0px'; g.style.top = '0px';
      document.body.appendChild(g);
      st.ghost = g;
      card.classList.add('placeholder');
      try { card.setPointerCapture(st.pid); } catch (_) {}
      document.body.style.cursor = 'grabbing';
      if (!M.reduced) g.animate([{ transform: `translate(${r.left}px,${r.top}px) scale(1)` }, { transform: `translate(${r.left}px,${r.top}px) scale(1.03)` }], { duration: 120, easing: EASE_OUT });
      opts.onStart && opts.onStart(st.id);
    }
    function place(x, y) {
      st.ghost.style.transform = `translate(${x - st.ox}px, ${y - st.oy}px) scale(1.03)`;
      const under = document.elementFromPoint(x, y);
      const body = under && under.closest('.col-body');
      root.querySelectorAll('.col.drop-on').forEach((c) => c !== (body && body.closest('.col')) && c.classList.remove('drop-on'));
      if (!body) return;
      body.closest('.col').classList.add('drop-on');
      const cards = [...body.querySelectorAll('.kcard:not(.placeholder)')];
      let before = null;
      for (const c of cards) { const cr = c.getBoundingClientRect(); if (y < cr.top + cr.height / 2) { before = c; break; } }
      const ph = st.card;
      if (ph.parentElement === body && (before ? ph.nextElementSibling === before : ph === body.lastElementChild || ph.nextElementSibling?.classList.contains('col-empty'))) return;
      M.flip(root, () => {
        const empty = body.querySelector('.col-empty'); if (empty) empty.remove();
        body.insertBefore(ph, before);
      }, { enter: false, duration: 200 });
      opts.onHover && opts.onHover();
    }
    function autoscroll(x) {
      const sc = root; const rr = sc.getBoundingClientRect();
      if (x > rr.right - 60) sc.scrollLeft += 14; else if (x < rr.left + 60) sc.scrollLeft -= 14;
    }
    window.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.pid) return;
      if (!st.started) { if (Math.hypot(e.clientX - st.x0, e.clientY - st.y0) < THRESH) return; begin(e); }
      e.preventDefault();
      const now = performance.now();
      st.hist.push({ x: e.clientX, y: e.clientY, t: now }); if (st.hist.length > 6) st.hist.shift();
      place(e.clientX, e.clientY); autoscroll(e.clientX);
    }, { passive: false });
    function finish(e, cancel) {
      if (!st) return;
      const s = st; st = null;
      if (!s.started) return;
      root._lastDrag = performance.now();
      document.body.style.cursor = '';
      root.querySelectorAll('.col.drop-on').forEach((c) => c.classList.remove('drop-on'));
      if (cancel) { const home = root.querySelector(`[data-col="${s.fromCol}"] .col-body`); if (home && s.card.parentElement !== home) home.appendChild(s.card); }
      // velocity from the last pointer samples (px/s)
      let vx = 0, vy = 0;
      if (s.hist.length > 1) { const a = s.hist[0], b = s.hist[s.hist.length - 1]; const dt = Math.max(16, b.t - a.t) / 1000; vx = (b.x - a.x) / dt; vy = (b.y - a.y) / dt; }
      const speed = Math.hypot(vx, vy);
      const target = s.card.getBoundingClientRect();
      const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(s.ghost.style.transform) || [0, target.left, target.top];
      const from = { x: +m[1], y: +m[2] };
      const land = () => {
        s.ghost.remove(); s.card.classList.remove('placeholder');
        const body = s.card.closest('.col-body'); const toCol = s.card.closest('[data-col]').dataset.col;
        const index = [...body.querySelectorAll('.kcard')].indexOf(s.card);
        opts.onDrop && opts.onDrop(s.id, s.fromCol, toCol, index, s.card);
      };
      if (M.reduced) { land(); return; }
      M.spring2D({ from, to: { x: target.left, y: target.top }, velocity: { x: vx, y: vy }, response: 0.34, damping: speed > 700 ? 0.8 : 1,
        onUpdate: (p) => { s.ghost.style.transform = `translate(${p.x}px, ${p.y}px) scale(1.03)`; }, onDone: land });
    }
    window.addEventListener('pointerup', (e) => finish(e, false));
    window.addEventListener('pointercancel', (e) => finish(e, true));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st && st.started) { e.stopPropagation(); finish(e, true); } }, true);
  };

  window.FSMotion = M;
})();
