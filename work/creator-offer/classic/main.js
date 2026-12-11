/* Vela Creator: December offer. Load-in reveal, scroll drift, offer tilt. No libraries. */
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const nav = $('.nav');

  const onScrollNav = () => nav.classList.toggle('scrolled', scrollY > 24);
  onScrollNav();
  addEventListener('scroll', onScrollNav, { passive: true });

  const all = $$('[data-reveal]');
  if (reduced) { root.classList.add('loaded'); all.forEach(el => el.classList.add('in')); return; }

  // ---- load-in sequence: fur slides in, headline rises, 10% OFF lands with a sweep
  const hero = $$('.nav[data-reveal], .hero [data-reveal]');
  hero.forEach((el, i) => el.style.setProperty('--delay', (0.35 + i * 0.09).toFixed(2) + 's'));
  let started = false;
  const start = () => {
    if (started) return; started = true;
    root.classList.add('loaded');
    requestAnimationFrame(() => hero.forEach(el => el.classList.add('in')));
  };
  const offerImg = $('.offer-img');
  Promise.race([
    Promise.all([document.fonts ? document.fonts.ready : 0, offerImg.decode ? offerImg.decode().catch(() => 0) : 0]),
    new Promise(r => setTimeout(r, 1400))
  ]).then(start);

  // ---- everything below the hero reveals when it enters
  const rest = all.filter(el => !hero.includes(el));
  const groups = new Map();
  rest.forEach(el => {
    const p = el.closest('section, footer') || document.body;
    const n = groups.get(p) || 0; groups.set(p, n + 1);
    el.style.setProperty('--delay', (n * 0.1).toFixed(2) + 's');
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  rest.forEach(el => io.observe(el));

  // ---- continuous, light motion: marble/fur parallax, fur breathing, offer tilt
  const marble = $('.marble');
  const furs = $$('.fur picture');
  const tilt = $('.offer-tilt');
  const fine = matchMedia('(pointer: fine)').matches;
  let px = 0, py = 0, tx = 0, ty = 0, sy = scrollY, vis = true;
  if (fine) addEventListener('pointermove', e => {
    px = (e.clientX / innerWidth - 0.5) * 2;
    py = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { vis = !document.hidden; if (vis) requestAnimationFrame(loop); });

  function loop(t) {
    if (!vis) return;
    sy += (scrollY - sy) * 0.12;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const p = Math.min(1, Math.max(0, sy / max));
    const vh = innerHeight;
    marble.style.transform = `translate3d(0, ${(-p * 0.06 * vh).toFixed(1)}px, 0) scale(1.02)`;
    const breathe = 1 + Math.sin(t / 2400) * 0.008;
    const drift = (-p * 0.03 * vh).toFixed(1);
    furs.forEach((f, i) => {
      const sway = Math.sin(t / 3100 + i * 1.7) * 3;
      f.style.transform = `translate3d(${(i ? -sway : sway).toFixed(1)}px, ${drift}px, 0) scale(${breathe.toFixed(4)})`;
      f.style.transformOrigin = i ? '100% 50%' : '0% 50%';
    });
    // tilt: pointer on desktop, scroll position on touch (a few degrees only)
    let rx, ry;
    if (fine) { rx = -py * 4; ry = px * 5; }
    else {
      const r = tilt.getBoundingClientRect();
      const c = ((r.top + r.height / 2) - vh / 2) / vh;
      rx = Math.max(-5, Math.min(5, c * 10)); ry = Math.sin(t / 2600) * 2;
    }
    tx += (rx - tx) * 0.08; ty += (ry - ty) * 0.08;
    tilt.style.transform = `rotateX(${tx.toFixed(2)}deg) rotateY(${ty.toFixed(2)}deg)`;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
