/* Vela Creator: December offer, CINEMATIC version. GSAP + ScrollTrigger + Lenis (vendor/).
   html.cine   = full sequence: fur curtains open, headline rises, pinned 10% OFF sequence, pinned perks, closing.
   html.static = reduced motion, late or failed scripts: everything visible, no hiding. */
(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const nav = $('.nav');
  const onScrollNav = () => nav.classList.toggle('scrolled', scrollY > 24);
  onScrollNav();
  addEventListener('scroll', onScrollNav, { passive: true });

  const goStatic = () => {
    root.classList.remove('cine');
    root.classList.add('loaded', 'static');
    const c = $('.curtain'); if (c) c.classList.add('done');
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const late = performance.now() > 2600; // the CSS failsafe is about to reveal: never hide content again
  if (reduced || late || !window.gsap || !window.ScrollTrigger) return goStatic();

  try { cine(); } catch (err) {
    try {
      ScrollTrigger.getAll().forEach(t => t.kill(true));
      gsap.globalTimeline.getChildren().forEach(t => t.kill());
      gsap.set('.nav, [data-reveal], .hero-head, .offer, .offer-obj, .fur, .fur-in, .fur picture, .plane, .marble, .cam, .perks-glass, .cue, .swash path', { clearProps: 'all' });
    } catch (_) { /* nothing else to undo */ }
    goStatic();
  }

  function cine() {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const vh = () => innerHeight;
    const portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
    const fine = matchMedia('(pointer: fine)').matches;

    const hero = $('.hero'), head = $('.hero-head');
    const headItems = $$('.hero-head [data-reveal]');
    const [eyebrow, creator, mgmt, rule, tagline, badge] = headItems;
    const offerWrap = $('.offer'), offer = $('.offer-obj');
    const band = $('.offer-sweep .band'), bloom = $('.offer-bloom');
    const months = $('.hero .months'), lead = $('.hero .lead'), cta = $('.hero .btn'), cue = $('.cue');
    const furL = $('.fur-l'), furR = $('.fur-r'), furIn = $$('.fur-in'), furPics = $$('.fur picture');
    const back = $('.plane-back'), marble = $('.marble'), mid = $('.plane-mid'), cam = $('.cam');
    const curtain = $('.curtain'), curtL = $('.curtain-l'), curtR = $('.curtain-r');

    // ---- smooth scroll (Lenis) on GSAP's ticker; in-page links glide through the sequences
    if (window.Lenis) {
      const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        const t = id.length > 1 && document.getElementById(id.slice(1));
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(id === '#top' || id === '#offer' ? 0 : t, { duration: 1.8 });
      }));
    }

    // ---- take over from the CSS pre-state in the same frame (no flash)
    root.classList.add('cine', 'loaded');
    const canPin = hero.offsetHeight <= vh() + 2;
    gsap.set(nav, { autoAlpha: 0, y: -14 });
    gsap.set([eyebrow, creator, rule, tagline, badge], { autoAlpha: 0, y: 34 });
    gsap.set(mgmt, { autoAlpha: 1, rotation: -3, clipPath: 'inset(-40% 100% -40% -12%)' });
    gsap.set(cue, { autoAlpha: 0 });
    gsap.set(band, { xPercent: -120, skewX: -12 });
    gsap.set(back, { scale: 1.14 });
    if (portrait) {
      gsap.set(furIn[0], { xPercent: -110 }); gsap.set(furIn[1], { xPercent: 110 });
    } else {
      gsap.set(furIn[0], { xPercent: 18, scale: 1.6 }); gsap.set(furIn[1], { xPercent: -18, scale: 1.6 });
    }

    // ---- opening: the real fur parts like curtains, the camera settles back, the headline rises
    const intro = gsap.timeline({ delay: 0.15, defaults: { ease: 'power3.out' } });
    intro.to(back, { scale: 1, duration: 2.8, ease: 'power2.out' }, 0);
    if (portrait && curtain) {
      intro.to(curtL, { xPercent: -112, duration: 1.9, ease: 'power3.inOut' }, 0.1)
        .to(curtR, { xPercent: 112, duration: 1.9, ease: 'power3.inOut' }, 0.1)
        .to(furIn, { xPercent: 0, duration: 1.3, ease: 'power3.out' }, 1.15)
        .add(() => curtain.classList.add('done'), 2.05);
    } else {
      intro.to(furIn, { xPercent: 0, scale: 1, duration: 2.4, ease: 'power3.inOut' }, 0.1);
    }
    intro.to(nav, { autoAlpha: 1, y: 0, duration: 1 }, 1.3)
      .to(eyebrow, { autoAlpha: 1, y: 0, duration: 1.1 }, 0.8)
      .to(creator, { autoAlpha: 1, y: 0, duration: 1.4 }, 0.92)
      .to(mgmt, { clipPath: 'inset(-40% -12% -40% -12%)', duration: 1.5, ease: 'power2.inOut' }, 1.2)
      .to(rule, { autoAlpha: 1, y: 0, duration: 1 }, 1.55)
      .to(tagline, { autoAlpha: 1, y: 0, duration: 1 }, 1.65)
      .to(badge, { autoAlpha: 1, y: 0, duration: 1 }, 1.8)
      .to(cue, { autoAlpha: 1, duration: 0.8 }, 2.4);

    // continuous life: the fur breathes, the camera follows the pointer on desktop
    furPics.forEach((p, i) => gsap.to(p, {
      scale: 1.012, x: i ? -4 : 4, duration: 3.2 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: i ? '100% 50%' : '0% 50%'
    }));
    if (fine) {
      gsap.set(cam, { transformPerspective: 1400 });
      const rx = gsap.quickTo(cam, 'rotationX', { duration: 1.4, ease: 'power3' });
      const ry = gsap.quickTo(cam, 'rotationY', { duration: 1.4, ease: 'power3' });
      addEventListener('pointermove', e => {
        ry((e.clientX / innerWidth - 0.5) * 2.4);
        rx(-(e.clientY / innerHeight - 0.5) * 1.6);
      }, { passive: true });
    }

    // ---- whole-page camera: back marble dollies in, sparkles travel faster (parallax), fur drifts
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { start: 0, end: 'max', scrub: 0.8 } })
      .to(marble, { yPercent: -4, scale: 1.1, duration: 1 }, 0)
      .to(mid, { yPercent: -16, duration: 1 }, 0)
      .to([furL, furR], { yPercent: -3, duration: 1 }, 0);

    // ---- pinned hero sequence: 10% OFF flies out of depth toward the camera, glints, settles; then the rest lands
    const headDy = () => vh() / 2 - (head.offsetTop + head.offsetHeight / 2);
    const offerDy = () => vh() / 2 - (offerWrap.offsetTop + offerWrap.offsetHeight / 2);
    if (canPin) {
      gsap.set([months, lead, cta], { autoAlpha: 0 });
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: hero, start: 'top top', end: () => '+=' + Math.round(vh() * (portrait ? 1.5 : 1.7)), pin: true, scrub: 0.6, invalidateOnRefresh: true }
      })
        .to(cue, { autoAlpha: 0, duration: 0.05 }, 0.01)
        // A: headline rises into place and steps back (rack focus); the object comes forward in real depth
        .fromTo(head, { y: headDy, scale: 1, opacity: 1 }, { y: () => -Math.min(60, vh() * 0.06), scale: 0.9, opacity: 0, duration: 0.26, ease: 'power2.in' }, 0)
        .fromTo(offerWrap, { y: offerDy, autoAlpha: 0 }, { autoAlpha: 1, duration: 0.16 }, 0.08)
        .fromTo(offer, { z: -1500, rotationX: 26, rotationY: -18 }, { z: portrait ? 150 : 380, rotationX: -5, rotationY: 7, duration: 0.42, ease: 'power2.out' }, 0.02)
        .to([furL], { xPercent: -10, duration: 0.42, ease: 'power1.inOut' }, 0)
        .to([furR], { xPercent: 10, duration: 0.42, ease: 'power1.inOut' }, 0)
        // B: a glint sweeps the rose-gold rims, the rims bloom
        .to(band, { xPercent: 330, duration: 0.2, ease: 'power1.inOut' }, 0.3)
        .to(bloom, { opacity: 1, duration: 0.1, ease: 'power1.out' }, 0.32)
        .to(bloom, { opacity: 0.32, duration: 0.14 }, 0.44)
        // the object settles into its place on the marble, the headline comes back into focus
        .to(offerWrap, { y: 0, duration: 0.24, ease: 'power2.inOut' }, 0.48)
        .to(offer, { z: 0, rotationX: 0, rotationY: 0, duration: 0.24, ease: 'power2.inOut' }, 0.48)
        .to(head, { y: 0, scale: 1, opacity: 1, duration: 0.22, ease: 'power2.out' }, 0.5)
        .to([furL, furR], { xPercent: 0, duration: 0.3, ease: 'power1.inOut' }, 0.5)
        // C: FOR 12 MONTHS stamps in from in front of the lens, then the line and the button land
        .fromTo(months, { autoAlpha: 0, scale: 1.7 }, { autoAlpha: 1, scale: 1, duration: 0.12, ease: 'power3.out' }, 0.66)
        .fromTo(lead, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.1, ease: 'power2.out' }, 0.75)
        .fromTo(cta, { autoAlpha: 0, scale: 0.72, y: 30 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.12, ease: 'back.out(1.8)' }, 0.81)
        .fromTo(band, { xPercent: -120 }, { xPercent: 330, duration: 0.16, ease: 'power1.inOut', immediateRender: false }, 0.84)
        .to({}, { duration: 0.06 }, 0.94);
    } else {
      // viewport too short to pin: the same pieces arrive on a timer instead
      gsap.set(offerWrap, { autoAlpha: 0 });
      gsap.set(offer, { z: -900, rotationX: 20 });
      gsap.set([months, lead, cta], { autoAlpha: 0, y: 30 });
      intro.to(offerWrap, { autoAlpha: 1, duration: 0.8 }, 1.9)
        .to(offer, { z: 0, rotationX: 0, duration: 1.6, ease: 'power3.out' }, 1.9)
        .to(band, { xPercent: 330, duration: 1.2, ease: 'power1.inOut' }, 3.1)
        .to([months, lead, cta], { autoAlpha: 1, y: 0, duration: 1, stagger: 0.12 }, 2.5)
        .set(cue, { autoAlpha: 0 }, 0);
    }

    // ---- perks: the glass band opens as it arrives, then the four perks come out of depth one by one (pinned)
    const glass = $('.perks-glass'), items = $$('.perks li');
    gsap.fromTo(glass, { scaleX: 0.3, autoAlpha: 0 }, {
      scaleX: 1, autoAlpha: 1, ease: 'power2.out',
      scrollTrigger: { trigger: '.perks', start: 'top 85%', end: 'top 25%', scrub: 0.6 }
    });
    const pt = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.perks', start: 'top top', end: () => '+=' + Math.round(vh() * 1.1), pin: true, scrub: 0.6, invalidateOnRefresh: true }
    });
    items.forEach((li, i) => pt.fromTo(li,
      { autoAlpha: 0, z: -800, y: 50, rotationY: i % 2 ? -30 : 30 },
      { autoAlpha: 1, z: 0, y: 0, rotationY: 0, duration: 0.24, ease: 'power3.out' }, 0.04 + i * 0.18));
    pt.to({}, { duration: 0.12 }, 0.86);

    // ---- closing: the fur frames close in around the line, "Your Vision." is written, the rest lands
    gsap.to(furL, { xPercent: 5, ease: 'none', scrollTrigger: { trigger: '.close', start: 'top bottom', end: 'bottom bottom', scrub: 0.8 } });
    gsap.to(furR, { xPercent: -5, ease: 'none', scrollTrigger: { trigger: '.close', start: 'top bottom', end: 'bottom bottom', scrub: 0.8 } });
    const cl = $$('.close [data-reveal]');
    const [cScript, cMetal, cLead, cScript2, cSwash, cBtn, cFine] = cl;
    const swashPath = $('.swash path');
    const writeFrom = 'inset(-40% 100% -40% -12%)', writeTo = 'inset(-40% -12% -40% -12%)';
    gsap.set([cMetal, cLead, cBtn, cFine], { autoAlpha: 0, y: 34 });
    gsap.set([cScript, cScript2], { clipPath: writeFrom });
    gsap.set(swashPath, { strokeDasharray: 300, strokeDashoffset: 300 });
    const ct = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      .to(cScript, { clipPath: writeTo, duration: 1.5, ease: 'power2.inOut' }, 0)
      .fromTo(cMetal, { autoAlpha: 0, y: 40, scale: 1.12 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.3 }, 0.7)
      .to(cLead, { autoAlpha: 1, y: 0, duration: 1 }, 1.1)
      .to(cScript2, { clipPath: writeTo, duration: 1.4, ease: 'power2.inOut' }, 1.3)
      .to(swashPath, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut' }, 1.9)
      .fromTo(cBtn, { autoAlpha: 0, y: 30, scale: 0.8 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1, ease: 'back.out(1.7)' }, 2.1)
      .to(cFine, { autoAlpha: 1, y: 0, duration: 0.9 }, 2.4);
    ScrollTrigger.create({ trigger: '.close', start: 'top 72%', once: true, onEnter: () => ct.play() });

    // fonts change line heights: re-measure the sequence once they are in
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
