/* Portfolio cinematic. One persistent hero object (Jarvis orb + 16 agent lights) and 2,339 particles that become the
   incoming work of the agent system. Scroll is the timeline and it reverses.
   Sections: hero (orb forms from "MK") -> dive (camera flies into the orb) -> journey (pinned, 4 beats: asked, routed,
   worked, gated) -> system diagram (pinned on desktop) -> AI pipelines -> n8n strip -> proof ... contact.
   2026-12-14 (Mark): lead with AI engineering; Zapier/Make moved to a "Foundations" strip, labelled practice. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';

// ---- Booking: paste Mark's real link here. Google Calendar Appointment Schedule (calendar.app.google/... or
// calendar.google.com/calendar/appointments/...) or a Calendly link. Empty = email fallback + placeholder card.
const BOOKING_URL = 'https://calendly.com/mkbaee/30min';   // Mark's Calendly (2026-12-05)

const root = document.documentElement;
// "Read more" on the case studies (accessible disclosure)
document.querySelectorAll('.more-btn').forEach((b) => b.addEventListener('click', () => {
  const box = document.getElementById(b.getAttribute('aria-controls')), open = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(open)); box.hidden = !open; b.textContent = open ? 'Show less' : 'Read more';
  if (window.ScrollTrigger) window.ScrollTrigger.refresh();
}));
// tap / click a workflow screenshot to see it large
(() => {
  const dlg = document.getElementById('zoom'); if (!dlg || !dlg.showModal) return;
  dlg.setAttribute('data-lenis-prevent', '');
  document.querySelectorAll('.card img, .mini img, .ev-shot img').forEach((img) => {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'zoomable';
    btn.setAttribute('aria-label', 'Enlarge screenshot: ' + img.closest('.card, .mini, .evalcase, .build').querySelector('h3').textContent);
    img.replaceWith(btn); btn.append(img);
    btn.addEventListener('click', () => {
      const z = dlg.querySelector('img'); z.src = img.dataset.full || img.currentSrc || img.src; z.alt = img.alt;
      dlg.querySelector('.zoom-cap').textContent = img.alt; dlg.showModal();
    });
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
})();
// workflow strip: "03 / 05" counter + bar (desktop: pinned scroll progress; phone: swipe position)
const stripProgress = (() => {
  const n = document.querySelector('.strip-n'), bar = document.querySelector('.strip-bar'), cards = document.querySelectorAll('.card').length;
  const strip = document.querySelector('.strip');
  const set = (p) => { if (!n) return; p = Math.min(1, Math.max(0, p)); const k = Math.min(cards, 1 + Math.round(p * (cards - 1)));
    n.textContent = String(k).padStart(2, '0') + ' / ' + String(cards).padStart(2, '0'); bar.style.setProperty('--p', Math.max(1 / cards, p).toFixed(3)); };
  if (strip) strip.addEventListener('scroll', () => { const m = strip.scrollWidth - strip.clientWidth; if (m > 0) set(strip.scrollLeft / m); }, { passive: true });
  set(0); return set;
})();
(function booking() {
  const url = BOOKING_URL.trim(), box = document.getElementById('book');
  if (!box || !/^https:\/\/(calendar\.app\.google|calendar\.google\.com\/calendar\/appointments|(www\.)?calendly\.com)\//.test(url)) return; // stays on the mailto fallback
  const isCal = url.includes('calendly.com');
  const src = isCal ? url + (url.includes('?') ? '&' : '?') + 'embed_type=Inline&hide_gdpr_banner=1&embed_domain=' + encodeURIComponent(location.hostname || 'localhost')
    : url.includes('/appointments/') && !url.includes('gv=true') ? url + (url.includes('?') ? '&' : '?') + 'gv=true' : url;
  box.classList.add('has-cal');
  box.querySelector('.book-ph').hidden = true;
  const fr = box.querySelector('.book-frame'), ifr = fr.querySelector('iframe');
  fr.hidden = false; fr.querySelector('.open-book').href = url;
  // every "Book a call" now scrolls to the calendar
  document.querySelectorAll('a[href^="mailto:"][href*="Book%20a%20call"]').forEach((a) => { if (!box.contains(a)) a.setAttribute('href', '#book'); });
  // load the calendar only when it is near
  const load = () => { if (!ifr.src) ifr.src = src; };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { load(); io.disconnect(); } }, { rootMargin: '800px 0px' });
    io.observe(box);
  } else load();
})();
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (still) root.classList.add('still');
// pipeline clips: muted loops that play only while on screen; with reduced motion they wait on their poster with controls
(() => {
  const vids = [...document.querySelectorAll('.auto-vid')];
  if (still || !('IntersectionObserver' in window)) { vids.forEach((v) => { v.controls = true; v.preload = 'none'; }); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { v.preload = 'auto'; const p = v.play(); if (p && p.catch) p.catch(() => { v.controls = true; }); } else v.pause();
  }), { rootMargin: '120px 0px', threshold: 0.2 });
  vids.forEach((v) => io.observe(v));
})();

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const seg = (p, a, b) => sm((p - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const win = (p, a, b, f = 0.05) => seg(p, a, a + f) * (1 - seg(p, b - f, b));

// ---------- renderer ----------
const canvas = document.getElementById('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: (devicePixelRatio || 1) < 2, alpha: false, powerPreference: 'high-performance' });
} catch {
  root.classList.add('no3d', 'ready'); if (window.__hideLoader) window.__hideLoader();
}

const N = 2339; // particle count kept from the Lead Engine scene (no number is shown on screen)
const LEAD = 7;
const AGENTS = [ // the 16 lights; only k 0, 2 and 7 show a label (in the journey), the rest are the agents' roles
  ['Jarvis', 'front door'], ['Client Finder', 'agent'], ['Router', 'Claude Haiku picks the agent'], ['Python tools', 'agent CLI'],
  ['Retry wrapper', '3 tries'], ['Proposal Writer', 'agent'], ['Website Builder', 'agent'], ['Draft', 'waits for my OK'],
  ['YouTube Producer', 'agent'], ['Kids Shorts', 'agent'], ['GitHub Research', 'agent'], ['Cost Watcher', 'agent'],
  ['Follow-up Tracker', 'agent'], ['Weekly Planner', 'agent'], ['Skill Coach', 'agent'], ['Content Repurposer', 'agent'],
];

// deterministic random so every load (and every screenshot) looks the same
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

if (renderer) start();

function start() {
  const scene = new THREE.Scene();
  
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 80);
  const C = (h) => new THREE.Color(h);
  // one lit palette per scene: hero, dive, found, researched, enriched, drafted, end
  const PAL = [
    { base: '#0d1640', n1: '#3d2c9a', n2: '#c2408f', lc: '#ffb070', hor: 0.75 },
    { base: '#0b2048', n1: '#1f7aa6', n2: '#6a3bc4', lc: '#9fe8ff', hor: 0.25 },
    { base: '#0a2040', n1: '#13788a', n2: '#2d5bd8', lc: '#8fe3ff', hor: 0.0 },
    { base: '#1c1636', n1: '#9a5620', n2: '#5b2f8f', lc: '#ffb24a', hor: 0.0 },
    { base: '#181040', n1: '#7d32a3', n2: '#c8407e', lc: '#ff8fd0', hor: 0.0 },
    { base: '#111a44', n1: '#2c54b0', n2: '#e07a5a', lc: '#ffd29a', hor: 0.45 },
    { base: '#0a1638', n1: '#1c4f9a', n2: '#5a2fa0', lc: '#9fd8ff', hor: 0.0 }, // 6 system diagram
    { base: '#15123a', n1: '#7a3aa0', n2: '#1f7a9a', lc: '#ffb070', hor: 0.35 }, // 7 AI pipelines
    { base: '#0b1a3e', n1: '#2346a8', n2: '#1f8aa0', lc: '#a8e8ff', hor: 0.3 }, // 8 n8n workflows
    { base: '#101a40', n1: '#2a5ab8', n2: '#7a3aa0', lc: '#b8e0ff', hor: 0.0 }, // 9 evals (n8n AI builds)
    { base: '#0f1a46', n1: '#3656c0', n2: '#ff9a5c', lc: '#ffc27a', hor: 1.0 }, // 10 results
    { base: '#0a2242', n1: '#147a8c', n2: '#3a4fd0', lc: '#8fe3ff', hor: 0.0 }, // 10 services
    { base: '#171238', n1: '#5a2f9c', n2: '#c25a6a', lc: '#ffb88a', hor: 0.0 }, // 11 cases
    { base: '#101638', n1: '#2c3a8a', n2: '#5b3a9a', lc: '#c8b8ff', hor: 0.0 }, // 12 process (calmer from here)
    { base: '#0c1c3a', n1: '#1d5f7a', n2: '#2d4a9a', lc: '#9fe8ff', hor: 0.0 }, // 13 foundations + stack
    { base: '#0f1636', n1: '#2a3a7a', n2: '#4a3a8a', lc: '#b8c8ff', hor: 0.0 }, // 14 faq
    { base: '#121a46', n1: '#3a56c0', n2: '#ff8a5c', lc: '#ffc27a', hor: 0.7 }, // 15 contact
  ].map((k) => ({ base: C(k.base), n1: C(k.n1), n2: C(k.n2), lc: C(k.lc), hor: k.hor }));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uBase: { value: C('#0d1640') }, uN1: { value: C('#000') }, uN2: { value: C('#000') }, uLC: { value: C('#fff') },
      uLight: { value: new THREE.Vector2(0.7, 0.5) }, uHor: { value: 0 }, uT: { value: 0 }, uScroll: { value: 0 }, uAsp: { value: 1 }, uFlare: { value: 1 }, uNeb: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
    fragmentShader: `uniform vec3 uBase, uN1, uN2, uLC; uniform vec2 uLight; uniform float uHor, uT, uScroll, uAsp, uFlare, uNeb; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.0), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a*n(p); p = p*2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
      void main(){
        vec2 p = vec2((vUv.x - 0.5) * uAsp, vUv.y - 0.5);
        vec2 q = p * 1.7 + vec2(0.0, uScroll * 0.5) + uT * 0.006;
        float f1 = fbm(q + fbm(q * 1.4 + uT * 0.015)), f2 = fbm(q * 2.2 - vec2(3.1, 1.4));
        vec3 c = uBase * (1.15 - 0.35 * vUv.y);
        c += uN1 * smoothstep(0.32, 0.85, f1) * 0.95 * uNeb;
        c += uN2 * smoothstep(0.45, 0.92, f2) * 0.6 * uNeb;
        vec2 lp = vec2((uLight.x - 0.5) * uAsp, uLight.y - 0.5); float d = length(p - lp);
        c += uLC * (0.2 * exp(-d * d * 6.0) + 0.16 * exp(-d * 2.2)) * uFlare;
        vec2 pc = vec2(0.15 * uAsp, -1.62); float r = length(p - pc), R = 1.25;
        float disc = smoothstep(R + 0.004, R - 0.004, r);
        vec3 planet = uBase * 0.5 + uN1 * 0.12 * smoothstep(R, R - 0.25, r) + uLC * 0.10 * smoothstep(R - 0.18, R, r);
        c = mix(c, planet, disc * uHor);
        c += (uLC * 0.8 + vec3(0.15, 0.25, 0.45)) * exp(-abs(r - R) * 11.0) * uHor * 0.9;
        gl_FragColor = sRGBTransferOETF(vec4(c, 1.0));
      }`,
    depthTest: false, depthWrite: false,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const palAt = (s) => {
    const i = Math.min(PAL.length - 2, Math.floor(clamp(s, 0, PAL.length - 1))), t = sm(s - i), A = PAL[i], B = PAL[i + 1], u = sky.material.uniforms;
    u.uBase.value.copy(A.base).lerp(B.base, t); u.uN1.value.copy(A.n1).lerp(B.n1, t); u.uN2.value.copy(A.n2).lerp(B.n2, t);
    u.uLC.value.copy(A.lc).lerp(B.lc, t); u.uHor.value = mix(A.hor, B.hor, t);
    return u.uLC.value;
  };

  // soft dot texture for sprites
  const dot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)');
    gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const ring = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3;
    g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.stroke();
    return new THREE.CanvasTexture(c);
  })();

  // ---------- point material (world-size round glowing dots) ----------
  const uScale = { value: 400 };
  const pointMat = () => new THREE.ShaderMaterial({
    uniforms: { uScale },
    vertexShader: `uniform float uScale; attribute float aSize; attribute float aAlpha; attribute vec3 aColor; varying vec3 vC; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uScale / -mv.z, 1.0, 64.0); vC = aColor; vA = aAlpha; }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.0, d); float core = smoothstep(0.2, 0.0, d);
        gl_FragColor = vec4(vC * (a * 0.7 + core), (a * 0.6 + core * 0.4) * vA); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  function makePoints(n) {
    const g = new THREE.BufferGeometry();
    const P = new Float32Array(n * 3), C = new Float32Array(n * 3), A = new Float32Array(n), S = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(A, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(S, 1).setUsage(THREE.DynamicDrawUsage));
    const pts = new THREE.Points(g, pointMat()); pts.frustumCulled = false;
    return { pts, g, P, C, A, S };
  }

  // ---------- the orb (guide character) ----------
  const orb = new THREE.Group(); scene.add(orb);
  const coreMat = new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: 0 }, uT: { value: 0 }, uTint: { value: new THREE.Color('#9fe8ff') } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uGlow; uniform float uT; uniform vec3 uTint; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.6);
        vec3 q = vP * 7.0;
        float e = sin(q.x + uT * 1.3 + sin(q.y * 1.7 - uT)) * sin(q.y * 1.2 - uT * 1.1 + sin(q.z * 1.3)) * sin(q.z * 1.1 + uT * 0.9 + sin(q.x * 1.9));
        float e2 = sin(q.x * 2.3 - uT * 2.0) * sin(q.y * 2.1 + uT * 1.7) * sin(q.z * 2.6);
        e = clamp(0.5 + 0.5 * e + 0.25 * e2, 0.0, 1.0);
        vec3 deep = vec3(0.04, 0.08, 0.34); vec3 rim = mix(vec3(0.62, 0.92, 1.0), uTint, 0.4);
        vec3 energy = mix(vec3(0.25, 0.45, 1.0), vec3(0.95, 0.98, 1.0), e);
        float facing = 1.0 - f;
        vec3 c = energy * pow(e, 5.0) * 0.45 * facing + rim * f * 1.0 + uTint * pow(f, 6.0) * 0.5;
        gl_FragColor = vec4(c * uGlow, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 6), coreMat); orb.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0x6fb8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(2.9); orb.add(halo);   // 4.4 -> 2.9: Mark asked for a smaller hero glow (2026-12-05)
  const hot = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xeaf8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  hot.scale.setScalar(0.75); orb.add(hot);
  const raysTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.translate(128, 128);
    for (let i = 0; i < 28; i++) {
      g.rotate((Math.PI * 2) / 28 + (i % 3) * 0.05);
      const len = 70 + ((i * 37) % 58), gr = g.createLinearGradient(0, 0, len, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.32, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, -1.6 - (i % 2)); g.lineTo(len, 0); g.lineTo(0, 1.6 + (i % 2)); g.fill();
    }
    return new THREE.CanvasTexture(c);
  })();
  const rays = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysTex, color: 0xbfeaff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); orb.add(s); return s; });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.006, 6, 160), ringMat); r1.rotation.x = 1.25; orb.add(r1);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.004, 6, 200), ringMat); r2.rotation.set(1.05, 0.5, 0); orb.add(r2);
  // shell of points (fibonacci sphere), breathes
  const SH = 640, shell = makePoints(SH), shellBase = new Float32Array(SH * 3);
  for (let i = 0; i < SH; i++) {
    const y = 1 - (i / (SH - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
    shellBase.set([Math.cos(th) * r, y, Math.sin(th) * r], i * 3);
    shell.C.set([0.62, 0.88, 1], i * 3); shell.S[i] = 0.035;
  }
  orb.add(shell.pts);

  // ---------- agents: 16 lights orbiting the orb ----------
  const AG = makePoints(16); scene.add(AG.pts);
  const orbit = AGENTS.map((_, k) => ({
    r: 1.6 + (k % 4) * 0.2, incl: ((k * 0.73) % 1.6) - 0.8, node: k * 2.4, sp: 0.22 + (k % 5) * 0.05, ph: k * 1.7,
  }));

  // ---------- the 2,339 postings ----------
  const F = makePoints(N); scene.add(F.pts);
  const T = { scatter: new Float32Array(N * 3), mk: new Float32Array(N * 3), core: new Float32Array(N * 3), field: new Float32Array(N * 3),
    bands: new Float32Array(N * 3), recede: new Float32Array(N * 3), env: new Float32Array(N * 3), ring: new Float32Array(N * 3) };
  const score = new Float32Array(N), jit = new Float32Array(N * 3), phase = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    score[i] = Math.pow(rnd(), 1.35) * 100; // shape only, no number is shown
    jit.set([gauss(), gauss(), gauss()], i * 3); phase[i] = rnd() * 6.28;
    const u = rnd() * 2 - 1, th = rnd() * 6.28, rr = 0.25 * Math.cbrt(rnd());
    T.core.set([Math.sqrt(1 - u * u) * Math.cos(th) * rr, u * rr, Math.sqrt(1 - u * u) * Math.sin(th) * rr], i * 3);
    T.scatter.set([gauss() * 9, gauss() * 6, -2 - rnd() * 8], i * 3);
    const ra = rnd() * 6.283, rr2 = 2.3 + Math.pow(rnd(), 2) * 1.1, tilt = 0.32;
    T.ring.set([Math.cos(ra) * rr2, Math.sin(ra) * rr2 * tilt + gauss() * 0.05, Math.sin(ra) * rr2 * 0.6], i * 3);
  }
  score[LEAD] = 91;
  const src = new Uint8Array(N); for (let i = 0; i < N; i++) src[i] = Math.floor(rnd() * 13); // 13 job-data sources
  const srcCenter = Array.from({ length: 13 }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]);
  // "MK" sampled from text
  const mkPix = (() => {
    const c = document.createElement('canvas'); c.width = 360; c.height = 180;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '900 170px Arial Black, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MK', 180, 96);
    const d = g.getImageData(0, 0, 360, 180).data, out = [];
    for (let y = 0; y < 180; y += 2) for (let x = 0; x < 360; x += 2) if (d[(y * 360 + x) * 4 + 3] > 128) out.push([x / 360 - 0.5, 0.5 - y / 180]);
    return out;
  })();

  // dust for depth
  const ND = 520, D = makePoints(ND); scene.add(D.pts);
  for (let i = 0; i < ND; i++) {
    const far = rnd(); D.P.set([gauss() * 26, gauss() * 18, -6 - far * 18], i * 3);
    const warm = rnd() < 0.15; D.C.set(warm ? [1, 0.85, 0.7] : [0.75, 0.85, 1], i * 3);
    D.A[i] = 0.35 + rnd() * 0.55; D.S[i] = 0.05 + Math.pow(rnd(), 4) * 0.16;
  }

  // lead glow + ring, threshold line
  const leadGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffb24a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const leadRing = new THREE.Sprite(new THREE.SpriteMaterial({ map: ring, color: 0xffb24a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(leadGlow, leadRing);
  const thrGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const thr = new THREE.Line(thrGeo, new THREE.LineBasicMaterial({ color: 0xffb24a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
  scene.add(thr);

  // ---------- DOM ----------
  const $ = (s) => document.querySelector(s);
  const beats = [...document.querySelectorAll('.beat')];
  const counts = beats.map((b) => b.querySelector('[data-count]'));
  const ticks = [...document.querySelectorAll('.rail i')];
  const tagsEl = $('#tags');
  const tags = {};
  const tag = (id, html, cls = '') => { const e = document.createElement('div'); e.className = 'tag ' + cls; e.innerHTML = html; tagsEl.append(e); tags[id] = { e, w: 0 }; };
  const ICON = {
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  };
  AGENTS.forEach(([n, r, at], k) => tag('a' + k, `<b>${n}</b> (${r})${at ? ' · ' + at : ''}`));
  tag('imail', `<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m8 9-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12"/></svg></span><span><b>Python tools</b><br>browser, Google APIs</span>`, 'badge');
  tag('iphone', `<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/></svg></span><span><b>Retry wrapper</b><br>3 tries, time cap</span>`, 'badge');
  tag('jarvis', '<b>Jarvis</b> · 16 agents');
  tag('lead', '<b>1 request</b>', 'amber');
  tag('thr', '<b>Router</b> · Claude Haiku', 'amber');
  tag('draft', '<b>Draft</b> · waits for my OK', 'amber');
  const V = new THREE.Vector3();
  function place(id, x, y, z, op, dx = 12, dy = -12) {
    const t = tags[id];
    if (op < 0.02) { if (t.on) { t.e.style.opacity = 0; t.on = false; } return; }
    V.set(x, y, z).project(camera);
    if (V.z > 1) { t.e.style.opacity = 0; return; }
    if (!t.on || !t.w) t.w = t.e.offsetWidth;
    const px = clamp((V.x + 1) / 2 * W + dx, 8, W - t.w - 8), py = (1 - V.y) / 2 * H + dy;
    t.e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; t.e.style.opacity = op.toFixed(3); t.on = true;
  }

  // ---------- layout (desktop vs phone get their own composition) ----------
  // real bloom: render -> UnrealBloom (half-res mips) -> copy. Quality 2 = 1.25x + bloom, 1 = 1x + bloom, 0 = 1x, no bloom.
  let composer = null, bloom = null, Q = still ? 0 : 2;
  if (!still) {
    const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, colorSpace: THREE.SRGBColorSpace });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.36, 0.8);
    composer.addPass(bloom);
    composer.addPass(new ShaderPass(CopyShader));
  }
  let W = 0, H = 0, L, PR = 1.25; // adaptive: drops to 1 when frames run slow (low-memory laptop, phones)
  let ema = 16, slow = 0, last = 0;
  function layout() {
    W = innerWidth; H = innerHeight;
    const asp = W / H, portrait = asp < 1, fov = portrait ? 50 : 35, z = 10;
    const hh = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * z, hw = hh * asp;
    L = portrait ? {
      fov, z, hw, hh,
      hero: [0, hh * 0.36, 0], heroS: Math.min(0.9, hw / 2.5),
      jOrb: [hw - 0.85, -hh + 0.95, 0], jS: 0.3,
      end: [0, hh * 0.34, 0], endS: 0.6,
      fc: [0, -1.35, 0], fh: [hw * 0.82, 1.3],
    } : {
      fov, z, hw, hh,
      hero: [hw * 0.4, 0.05, 0], heroS: Math.min(1.1, hw / 4.2),
      jOrb: [-hw + 1.75, hh - 1.25, 0], jS: 0.36,
      end: [0, hh - 1.35, 0], endS: 0.45,
      fc: [hw * 0.24, -0.05, 0], fh: [hw * 0.56, hh * 0.6],
    };
    const pr = Math.min(devicePixelRatio || 1, PR);
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    if (composer) { composer.setPixelRatio(pr); composer.setSize(W, H); }
    camera.aspect = asp;
    // targets that depend on layout
    const [cx, cy] = L.fc, [hx, hy] = L.fh;
    for (let i = 0; i < N; i++) {
      const j = i * 3, s = srcCenter[src[i]];
      const m = mkPix[(i * 7919) % mkPix.length], mw = portrait ? 3.6 : 5;
      T.mk.set([L.hero[0] + m[0] * mw + jit[j] * 0.02, L.hero[1] + m[1] * mw * 0.5 + jit[j + 1] * 0.02, jit[j + 2] * 0.12], j);
      T.field.set([cx + (s[0] * 0.7 + jit[j] * 0.3) * hx, cy + (s[1] * 0.7 + jit[j + 1] * 0.3) * hy, s[2] * 1.2 + jit[j + 2] * 0.6], j);
      const bx = cx - hx + (score[i] / 100) * 2 * hx;
      T.bands.set([bx, cy + jit[j + 1] * hy * 0.55, jit[j + 2] * 0.5], j);
      T.recede.set([cx + (T.field[j] - cx) * 1.6, cy + (T.field[j + 1] - cy) * 1.6, T.field[j + 2] - 5], j);
    }
    T.recede.set([cx, cy, 0.6], LEAD * 3);
    // envelope outline + 3 draft lines
    const ew = Math.min(hx * 1.25, 3.2), eh = ew * 0.62, x0 = cx - ew / 2, y0 = cy + eh / 2;
    const segs = [[x0, y0, x0 + ew, y0], [x0 + ew, y0, x0 + ew, y0 - eh], [x0 + ew, y0 - eh, x0, y0 - eh], [x0, y0 - eh, x0, y0],
      [x0, y0, cx, y0 - eh * 0.48], [cx, y0 - eh * 0.48, x0 + ew, y0],
      [x0 + ew * 0.14, y0 - eh * 0.66, x0 + ew * 0.7, y0 - eh * 0.66], [x0 + ew * 0.14, y0 - eh * 0.78, x0 + ew * 0.86, y0 - eh * 0.78], [x0 + ew * 0.14, y0 - eh * 0.9, x0 + ew * 0.5, y0 - eh * 0.9]];
    const lens = segs.map(([a, b, c, d]) => Math.hypot(c - a, d - b)), tot = lens.reduce((a, b) => a + b);
    for (let i = 0; i < N; i++) {
      let u = (i / N) * tot, k = 0; while (u > lens[k] && k < segs.length - 1) u -= lens[k++];
      const [a, b, c, d] = segs[k], t = u / lens[k], j = i * 3;
      T.env.set([mix(a, c, t) + jit[j] * 0.015, mix(b, d, t) + jit[j + 1] * 0.015, jit[j + 2] * 0.05], j);
    }
    T.env.set([cx, y0 - eh * 0.48, 0.05], LEAD * 3);
    L.env = { x0, y0, ew, eh };
    L.thrX = cx - hx + 0.7 * 2 * hx;
    thrGeo.setFromPoints([new THREE.Vector3(L.thrX, cy - hy * 1.05, 0), new THREE.Vector3(L.thrX, cy + hy * 1.05, 0)]);
    const corner = [hw - 0.85, hh - 1.55, 0];
    // one pose per later section (same order as LATER below); the orb is faint there and returns at contact
    L.poses = portrait ? [
      [[0, hh * 0.58, 0], 0.42], [corner, 0.3], [corner, 0.3], [corner, 0.24], [corner, 0.24], [corner, 0.24],
      [corner, 0.24], [[hw - 0.85, -hh + 1.7, 0], 0.28], [corner, 0.24], [corner, 0.24], [[0, hh * 0.6, 0], 0.46],
    ] : [
      [[hw * 0.7, hh * 0.62, 0], 0.32], [[hw * 0.62, hh * 0.2, 0], 0.5], [[0, hh * 0.5, 0], 0.5], [[hw * 0.7, hh * 0.6, 0], 0.3], [[hw * 0.62, hh * 0.2, 0], 0.55],
      [[hw * 0.74, hh * 0.55, 0], 0.3], [[hw * 0.72, hh * 0.6, 0], 0.28], [[hw * 0.72, hh * 0.5, 0], 0.32], [[hw * 0.62, -hh * 0.25, 0], 0.45],
      [[-hw * 0.72, hh * 0.2, 0], 0.38], [[hw * 0.56, hh * 0.3, 0], 0.72],
    ];
    root.classList.toggle('portrait', portrait);
  }
  layout();
  addEventListener('resize', layout);

  // ---------- scroll ----------
  const secs = { hero: $('#top'), dive: $('#dive'), journey: $('#journey') };
  const LATER = ['#system', '#projects', '#work', '#evals', '#results', '#services', '#cases', '#process', '#foundations', '#faq', '#contact'];
  const later = LATER.map((q) => $(q));
  const LAST = 6 + LATER.length - 1;           // scene index of contact
  const CALM = 6 + LATER.indexOf('#process');  // nebula calms down from here
  const navLinks = [...document.querySelectorAll('.links a')];
  // which nav link is lit for each later section (the story before them belongs to the system)
  const NAV_OF = { '#system': '#system', '#projects': '#projects', '#work': '#work', '#evals': '#evals', '#cases': '#cases', '#contact': '#contact' };
  const want = { hp: 0, dp: 0, jp: 0, S: 0 }, cur = { hp: 0, dp: 0, jp: 0, S: 0 };
  const SHOT = location.search.includes('shot');
  let OFF = null, navNow = null;
  function measure() {
    const y = scrollY, g = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + y, h: r.height }; };
    OFF = { dive: g(secs.dive), journey: g(secs.journey), later: later.map(g) };
  }
  function readScroll() {
    if (still || !OFF) return;
    const h = innerHeight, y = scrollY;
    want.hp = clamp(y / h);
    want.dp = clamp((y - OFF.dive.top) / (OFF.dive.h - h));
    want.jp = clamp((y - OFF.journey.top) / (OFF.journey.h - h));
    // scene index: journey covers 1.5..5.5; each later scene holds its integer and glides to the next over ~0.9 screens
    const jEnd = OFF.journey.top + OFF.journey.h - h;
    const anchor = (i) => OFF.later[i].top - h * 0.35;
    if (y <= jEnd) want.S = want.jp > 0 ? 1.5 + want.jp * 4 : want.dp * 1.5;
    else if (y < anchor(0)) want.S = 5.5 + 0.5 * clamp((y - jEnd) / (anchor(0) - jEnd));
    else {
      let i = 0; while (i < later.length - 1 && y >= anchor(i + 1)) i++;
      const t = i < later.length - 1 ? clamp((y - (anchor(i + 1) - h * 0.9)) / (h * 0.9)) : 0;
      want.S = 6 + i + t;
    }
  }
  addEventListener('resize', () => requestAnimationFrame(measure));
  addEventListener('load', measure);
  measure();

  const G = window.gsap, ST = window.ScrollTrigger;
  let lenis = null;
  const menuBtn = $('.menu-btn'), menu = $('#menu');
  const closeMenu = () => { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.addEventListener('click', () => { const o = menu.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(o)); });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
  if (!still && G && ST && window.Lenis) {
    G.registerPlugin(ST);
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000)); G.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      e.preventDefault(); lenis.scrollTo(id === '#top' ? 0 : id, { offset: id === '#contact' ? 0 : -20, duration: 1.6 });
    }));
    // card groups get their own moment below, not the generic rise
    document.querySelectorAll('.stats li, .offer, .steps li, .big-chips, .qa details').forEach((e) => e.classList.remove('rv'));
    const moment = (trigger, fn) => ST.create({ trigger, start: 'top 80%', once: true, onEnter: fn });
    // Proof: cards pop in, numbers count (below)
    G.set('.stats li', { autoAlpha: 0, y: 60, scale: 0.88 });
    moment('.stats', () => G.to('.stats li', { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: 'back.out(1.5)', stagger: 0.09 }));
    // Services: offers swing in from alternate sides
    G.set('.offer', { autoAlpha: 0, x: (i) => (i % 2 ? 1 : -1) * Math.min(90, innerWidth * 0.1), rotateY: (i) => (i % 2 ? -20 : 20), transformPerspective: 900 });
    moment('.offers', () => G.to('.offer', { autoAlpha: 1, x: 0, rotateY: 0, duration: 1.05, ease: 'power3.out', stagger: 0.12 }));
    // Case studies: the three big numbers land one by one; the portal shot drifts
    G.set('.case-res > div', { autoAlpha: 0, y: 30, scale: 0.7 });
    G.utils.toArray('.case-res').forEach((r) => moment(r, () => G.to(r.children, { autoAlpha: 1, y: 0, scale: 1, duration: 0.75, ease: 'back.out(2)', stagger: 0.14 })));
    // (the talent-app shot stays still: it carries a privacy blur and a caption)
    // Process: steps arrive in order, numbers snap in
    G.set('.steps li', { autoAlpha: 0, y: 50 });
    moment('.steps', () => G.timeline()
      .to('.steps li', { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.16 })
      .from('.steps span', { scale: 0, rotate: -30, duration: 0.5, ease: 'back.out(3)', stagger: 0.16 }, 0.15));
    // Tools: the stack scatters into place
    G.set('.big-chips li', { autoAlpha: 0, scale: 0.3, y: () => G.utils.random(-40, 40) });
    moment('.big-chips', () => G.to('.big-chips li', { autoAlpha: 1, scale: 1, y: 0, duration: 0.55, ease: 'back.out(2.4)', stagger: { each: 0.025, from: 'random' } }));
    // FAQ: questions slide in
    G.set('.qa details', { autoAlpha: 0, x: -40 });
    moment('.qa', () => G.to('.qa details', { autoAlpha: 1, x: 0, duration: 0.6, ease: 'power3.out', stagger: 0.07 }));
    // scene reveals: rise in, staggered, once
    G.set('.rv', { y: 46, autoAlpha: 0 });
    ST.batch('.rv', { start: 'top 90%', once: true, onEnter: (els) => {
      // a jump (nav link, fast fling) can enter dozens at once: show the ones above the fold instantly, animate the rest quickly
      const vis = els.filter((e) => e.getBoundingClientRect().bottom > 0), gone = els.filter((e) => !vis.includes(e));
      if (gone.length) G.set(gone, { y: 0, autoAlpha: 1 });
      G.to(vis, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'power3.out', stagger: Math.min(0.08, 0.5 / vis.length), overwrite: true });
    } });
    // proof numbers count up
    G.utils.toArray('[data-n]').forEach((b) => {
      const n = +b.dataset.n, suf = b.dataset.suf || '', o = { v: 0 };
      ST.create({ trigger: b, start: 'top 90%', once: true, onEnter: () => G.to(o, { v: n, duration: 1.6, ease: 'power2.out', onUpdate: () => { b.textContent = Math.round(o.v) + suf; } }) });
    });
    // system diagram: desktop = pinned, the six stages light up in order and the caption follows;
    // phone = no pin, each stage lights as it scrolls in. Without this code every stage is simply lit (CSS default).
    const sysEl = $('#system'), sysParts = [...sysEl.querySelectorAll('[data-step]')], say = $('.sys-say');
    const sysStep = (k) => {
      sysParts.forEach((c) => { const s = +c.dataset.step; c.classList.toggle('lit', s <= k); c.classList.toggle('now', s === k); });
      const cap = sysParts.find((c) => +c.dataset.step === k)?.querySelector('.cap');
      if (say && cap && say.textContent !== cap.textContent) { say.textContent = cap.textContent; G.fromTo(say, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', overwrite: true }); }
    };
    G.matchMedia().add('(min-width: 901px) and (min-height: 640px)', () => {
      root.classList.add('sys-anim'); sysStep(0);
      ST.create({ trigger: '.sys-pin', start: 'top top', end: () => '+=' + Math.round(innerHeight * 2.4), pin: true, anticipatePin: 1,
        onUpdate: (st) => { sysEl.style.setProperty('--sp', st.progress.toFixed(3)); sysStep(Math.min(5, Math.floor(st.progress * 6.2))); } });
      return () => { root.classList.remove('sys-anim'); sysParts.forEach((c) => c.classList.remove('lit', 'now')); sysEl.style.removeProperty('--sp'); };
    });
    G.matchMedia().add('(max-width: 900px), (max-height: 639px)', () => {
      root.classList.add('sys-anim');
      sysParts.forEach((c) => ST.create({ trigger: c, start: 'top 78%', onEnter: () => c.classList.add('lit'), onLeaveBack: () => c.classList.remove('lit') }));
      ST.create({ trigger: '.sys-map', start: 'top 78%', end: 'bottom 60%', onUpdate: (st) => sysEl.style.setProperty('--sp', st.progress.toFixed(3)) });
      return () => { root.classList.remove('sys-anim'); sysParts.forEach((c) => c.classList.remove('lit', 'now')); sysEl.style.removeProperty('--sp'); };
    });
    // AI pipelines: the recording stands up out of the page; the three kids frames fan out of one stack
    G.fromTo('.vid-frame', { rotateX: 18, y: 50, scale: 0.94 }, { rotateX: 0, y: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.vid-frame', start: 'top bottom', end: 'top 40%', scrub: 0.6 } });
    G.timeline({ scrollTrigger: { trigger: '.fan', start: 'top 90%', end: 'center 55%', scrub: 0.6 } })
      .fromTo('.fan-l', { xPercent: 62, rotate: 0, scale: 0.9 }, { xPercent: 0, rotate: -7, scale: 1, ease: 'none' }, 0)
      .fromTo('.fan-r', { xPercent: -62, rotate: 0, scale: 0.9 }, { xPercent: 0, rotate: 7, scale: 1, ease: 'none' }, 0)
      .fromTo('.fan-c', { y: 40, scale: 0.92 }, { y: 0, scale: 1, ease: 'none' }, 0);
    G.utils.toArray('.pipe').forEach((pipe) => {
      const parts = pipe.querySelectorAll('.pipe-copy > *:not(.flow), .flow li');
      G.set(parts, { autoAlpha: 0, y: 26 });
      moment(pipe, () => G.to(parts, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06 }));
    });
    // evals: the support-desk case rises in parts, its screenshots stand up, the three demo builds deal in
    G.utils.toArray('.ev-shot').forEach((f) => G.fromTo(f, { rotateX: 14, y: 40 }, { rotateX: 0, y: 0, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'top 50%', scrub: 0.6 } }));
    { const parts = document.querySelectorAll('.ev-copy > *, .ev-row'); G.set(parts, { autoAlpha: 0, y: 24 });
      moment('.evalcase', () => G.to(parts, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 })); }
    // builds 02-04: the story rises in parts, pipeline steps tick on in order
    G.utils.toArray('.build').forEach((b) => {
      const parts = b.querySelectorAll('.b-copy > *:not(.flow), .b-copy .flow li, .b-nums > div, .b-side .code-link');
      G.set(parts, { autoAlpha: 0, y: 24 });
      moment(b, () => G.to(parts, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 }));
    });
    // foundations: the practice builds deal in like small cards
    G.set('.mini', { autoAlpha: 0, y: 40, rotate: (i) => (i % 2 ? 2 : -2) });
    moment('.minis', () => G.to('.mini', { autoAlpha: 1, y: 0, rotate: 0, duration: 0.7, ease: 'back.out(1.6)', stagger: 0.08 }));
    // workflows: pinned horizontal strip on wide screens, native swipe on phones
    G.matchMedia().add('(min-width: 901px)', () => {
      root.classList.add('js-motion');
      const track = $('.track'), dist = () => Math.max(0, track.scrollWidth - innerWidth + 48);
      const tw = G.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.work-pin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.7, invalidateOnRefresh: true,
        onUpdate: (st) => stripProgress(st.progress) } });
      // each screenshot zooms out and settles as it slides past
      const zs = G.utils.toArray('.card').map((c, i) => G.fromTo(c.querySelector('img'), { scale: 1.35, yPercent: i % 2 ? 6 : -6 }, { scale: 1, yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left right', end: 'center center', scrub: true } }));
      return () => root.classList.remove('js-motion'); // gsap.matchMedia reverts the tweens and triggers itself
    });
    // web design case: the two pages stand up out of the screen as they arrive
    G.utils.toArray('.web-frame').forEach((f, i) => G.fromTo(f, { rotateX: 16, y: 40, rotateZ: i ? 1.5 : -1.5, autoAlpha: 0.35 }, { rotateX: 0, y: 0, rotateZ: 0, autoAlpha: 1, ease: 'none',
      scrollTrigger: { trigger: f, start: 'top bottom', end: 'top 45%', scrub: 0.6 } }));
    G.matchMedia().add('(max-width: 900px)', () => {
      G.set('.card', { autoAlpha: 0, x: 80 });
      moment('.strip', () => G.to('.card', { autoAlpha: 1, x: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 }));
    });
    ST.addEventListener('refresh', measure);
    ST.refresh();
  }

  // ---------- frame ----------
  const t0 = performance.now();
  let introAt = null, askedHide = false;
  let ready = false, skipIntro = still || location.hash.length > 1 || scrollY > 10;
  const oPos = new THREE.Vector3(), camPos = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();
  const v3 = (a) => tmp.fromArray(a);

  function frame(now) {
    const time = (now - t0) / 1000;
    if (last) { ema = ema * 0.95 + Math.min(100, now - last) * 0.05; if (ema > 24 && Q > 0 && ++slow > 90) { Q--; slow = 0; ema = 16; PR = 1; layout(); } }
    last = now;
    readScroll();
    for (const k in cur) cur[k] = still || SHOT ? want[k] : cur[k] + (want[k] - cur[k]) * (lenis ? 0.3 : 0.12);
    const { hp, dp, jp, S } = cur;
    const post = seg(S, 5.5, 6); // 0 during the story, 1 once the portfolio scenes start
    if (hp > 0.02) skipIntro = true;
    if (introAt === null && root.classList.contains('loaded')) introAt = time;
    const it = skipIntro ? 10 : introAt === null ? -1 : time - introAt;
    if (!ready && it > 1.7) { ready = true; root.classList.add('ready'); }

    // orb pose: hero -> (inside the flash) journey corner -> end
    const swap = dp > 0.55;
    const eS = post;
    if (!swap) { oPos.fromArray(L.hero); orb.scale.setScalar(L.heroS); }
    else if (S < 6) { oPos.fromArray(L.jOrb).lerp(v3(L.poses[0][0]), post); orb.scale.setScalar(mix(L.jS, L.poses[0][1], post)); }
    else {
      const nP = L.poses.length - 1, i = Math.min(nP, Math.floor(S - 6)), j = Math.min(nP, i + 1), k = sm(S - 6 - i);
      oPos.fromArray(L.poses[i][0]).lerp(v3(L.poses[j][0]), k);
      oPos.y += Math.sin(k * Math.PI) * 0.6; // arc between poses
      orb.scale.setScalar(mix(L.poses[i][1], L.poses[j][1], k));
    }
    orb.position.copy(oPos);
    const lc = palAt(S);
    sky.material.uniforms.uNeb.value = S < CALM - 0.5 ? 1 : S < LAST - 0.5 ? mix(1, 0.6, seg(S, CALM - 0.5, CALM + 0.2)) : mix(0.6, 0.9, seg(S, LAST - 0.5, LAST));
    const navWant = S < 1.2 ? '' : S < 5.6 ? '#system' : NAV_OF[LATER[Math.min(LATER.length - 1, Math.floor(S - 6 + 0.4))]] || '';
    if (navWant !== navNow) { navNow = navWant; navLinks.forEach((a) => { const on = !!navWant && a.getAttribute('href') === navWant; a.toggleAttribute('aria-current', on); if (on) a.setAttribute('aria-current', 'true'); }); }
    const su = sky.material.uniforms; su.uT.value = time; su.uScroll.value = S * 0.35; su.uAsp.value = W / H;
    coreMat.uniforms.uTint.value.copy(lc); halo.material.color.copy(lc).lerp(C('#6fb8ff'), 0.5);
    D.pts.position.y = S * 0.9; D.pts.position.x = -S * 0.3;
    orb.rotation.y = time * 0.12 + hp * 1.2; orb.rotation.z = Math.sin(time * 0.3) * 0.05;
    const ignite = seg(it, 1.4, 2.2);
    const busy = win(jp, 0.0, 1.01, 0.08) * (1 - eS); // the orb dims a little while the lead is the subject
    const pres = 1 - 0.94 * seg(S, 5.7, 6.15) * (1 - seg(S, LAST - 0.7, LAST - 0.05));
    const vis = ignite * pres;
    coreMat.uniforms.uGlow.value = vis * (1 - busy * 0.35) * (1 + 0.06 * Math.sin(time * 2));
    coreMat.uniforms.uT.value = time;
    halo.material.opacity = vis * (Q ? 0.2 : 0.3) * (1 - busy * 0.3);
    ringMat.opacity = vis * 0.28;
    hot.material.opacity = vis * (0.45 + 0.1 * Math.sin(time * 2.3)) * (1 - busy * 0.3);
    rays.forEach((r, i) => { r.material.opacity = vis * (Q ? 0.12 : 0.17) * (1 - busy * 0.4); r.material.rotation = time * (i ? -0.05 : 0.07); r.scale.setScalar(i ? 3.5 : 4.5); r.material.color.copy(lc).lerp(C('#ffffff'), 0.4); });
    const breathe = 1.12 + Math.sin(time * 1.3) * 0.02;
    for (let i = 0; i < SH; i++) {
      const j = i * 3, w = 1 + 0.04 * Math.sin(time * 1.7 + i);
      shell.P[j] = shellBase[j] * breathe * w; shell.P[j + 1] = shellBase[j + 1] * breathe * w; shell.P[j + 2] = shellBase[j + 2] * breathe * w;
      shell.A[i] = vis * 0.7;
    }
    shell.g.attributes.position.needsUpdate = shell.g.attributes.aAlpha.needsUpdate = true;
    if (!shell.init) { shell.g.attributes.aColor.needsUpdate = shell.g.attributes.aSize.needsUpdate = shell.init = true; }

    // camera: hero rest -> dive into the orb -> emerge from it in its new place -> beat moves
    let fov = L.fov;
    camPos.set(0, 0, L.z - hp * 1.2); look.set(0, 0, 0);
    if (dp > 0 && !swap) {
      const k = Math.pow(dp / 0.55, 2.4);
      camPos.lerp(tmp.copy(oPos).add(new THREE.Vector3(0, 0, 0.1)), k);
      look.lerp(oPos, Math.min(1, k * 3));
      fov = mix(L.fov, 100, k * k);
    } else if (swap) {
      const k = 1 - Math.pow(1 - clamp((dp - 0.55) / 0.45), 3);
      const from = new THREE.Vector3().copy(oPos).add(new THREE.Vector3(0, 0, 0.1));
      camPos.set(0, 0, L.z).lerp(from, 1 - k);
      look.set(0, 0, 0).lerp(tmp.copy(oPos).add(new THREE.Vector3(0, 0, -1)), 1 - k);
      fov = mix(100, L.fov, k);
    }
    // the lead (needed for camera beats)
    const lp = new THREE.Vector3(F.P[LEAD * 3], F.P[LEAD * 3 + 1], F.P[LEAD * 3 + 2]);
    const w2 = win(jp, 0.27, 0.5, 0.08), w3 = win(jp, 0.52, 0.77, 0.08), w4 = win(jp, 0.77, 1.01, 0.08) * (1 - eS);
    camPos.x += w2 * -Math.min(1.1, L.hw * 0.15); camPos.y += w2 * 0.5;
    camPos.lerp(tmp.set(lp.x * 0.55, lp.y * 0.55, L.z * 0.8), w3 * 0.6);
    look.lerp(tmp.set(lp.x * 0.75, lp.y * 0.75, 0), w3 * 0.5);
    camPos.x += w4 * 0.6; camPos.y += w4 * -0.35;
    const fr = S >= 6 ? S - Math.floor(S) : 0, whoosh = Math.sin(fr * Math.PI);
    camPos.z += whoosh * 2.4; fov += whoosh * 10;
    camera.up.set(Math.sin(fr * Math.PI * 2) * 0.06, 1, 0);
    camPos.x += Math.sin(time * 0.21) * 0.08; camPos.y += Math.cos(time * 0.17) * 0.06;
    camera.position.copy(camPos); camera.lookAt(look);
    camera.fov = fov; camera.updateProjectionMatrix();
    uScale.value = (H * Math.min(devicePixelRatio || 1, PR)) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));

    // particles: pick the active transition
    let A = 'core', B = 'core', t = 0;
    const tF = seg(jp, 0.0, 0.12), tB = seg(jp, 0.27, 0.4), tR = seg(jp, 0.52, 0.62), tE = seg(jp, 0.77, 0.9), tC = seg(S, 5.55, 6), tK = seg(S, 6.3, 7);
    if (tK > 0) [A, B, t] = ['ring', 'core', tK];
    else if (tC > 0) [A, B, t] = ['env', 'ring', tC];
    else if (tE > 0) [A, B, t] = ['recede', 'env', tE];
    else if (tR > 0) [A, B, t] = ['bands', 'recede', tR];
    else if (tB > 0) [A, B, t] = ['field', 'bands', tB];
    else if (jp > 0.001) [A, B, t] = ['core', 'field', tF];
    else if (it < 1.4) [A, B, t] = ['scatter', 'mk', seg(it, 0.0, 1.0)];
    else [A, B, t] = ['mk', 'core', seg(it, 1.4, 2.0)];
    const TA = T[A], TB = T[B], swirl = Math.sin(t * Math.PI) * 0.7;
    const isCore = (s) => (s === 'core' ? 1 : 0);
    const coreness = mix(isCore(A), isCore(B), t);
    const look_ = (s, i) => { // [r,g,b,alpha,size] per state
      const isA = score[i] >= 70, lead = i === LEAD;
      if (s === 'bands') return isA ? [1, 0.7, 0.29, 1, 0.055] : [0.5, 0.75, 1, 0.38, 0.04];
      if (s === 'recede') return lead ? [1, 0.7, 0.29, 1, 0.08] : [0.45, 0.6, 1, 0.16, 0.05];
      if (s === 'env') return lead ? [1, 0.7, 0.29, 1, 0.09] : [0.8, 0.94, 1, 0.9, 0.034];
      if (s === 'scatter') return [0.6, 0.8, 1, 0.5, 0.045];
      if (s === 'ring') return [0.8, 0.92, 1, 0.6, 0.032];
      return [0.56, 0.88, 1, 0.85, 0.045];
    };
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      const ka = A === 'core' ? 1 : A === 'ring' ? orb.scale.x : 0, kb = B === 'core' ? 1 : B === 'ring' ? orb.scale.x : 0;
      const ax = ka ? TA[j] * ka + oPos.x : TA[j], ay = ka ? TA[j + 1] * ka + oPos.y : TA[j + 1], az = ka ? TA[j + 2] * ka + oPos.z : TA[j + 2];
      const bx = kb ? TB[j] * kb + oPos.x : TB[j], by = kb ? TB[j + 1] * kb + oPos.y : TB[j + 1], bz = kb ? TB[j + 2] * kb + oPos.z : TB[j + 2];
      const dr = 0.025 * (1 - coreness);
      F.P[j] = mix(ax, bx, t) + jit[j + 1] * swirl + Math.sin(time * 0.8 + phase[i]) * dr;
      F.P[j + 1] = mix(ay, by, t) - jit[j] * swirl + Math.cos(time * 0.7 + phase[i]) * dr;
      F.P[j + 2] = mix(az, bz, t) + jit[j + 2] * swirl * 0.5;
      const a = look_(A, i), b = look_(B, i);
      F.C[j] = mix(a[0], b[0], t); F.C[j + 1] = mix(a[1], b[1], t); F.C[j + 2] = mix(a[2], b[2], t);
      F.A[i] = mix(a[3], b[3], t) * mix(1, 0.1 * pres, coreness) * (A === 'scatter' ? seg(it, 0, 0.6) : 1);
      F.S[i] = mix(a[4], b[4], t);
    }
    for (const k of ['position', 'aColor', 'aAlpha', 'aSize']) F.g.attributes[k].needsUpdate = true;

    // lead highlight
    lp.set(F.P[LEAD * 3], F.P[LEAD * 3 + 1], F.P[LEAD * 3 + 2]);
    const leadOn = seg(jp, 0.07, 0.14) * (1 - seg(S, 5.5, 5.8));
    leadGlow.position.copy(lp); leadGlow.scale.setScalar(0.9 + 0.1 * Math.sin(time * 3)); leadGlow.material.opacity = leadOn;
    const rp = (time * 0.7) % 1;
    leadRing.position.copy(lp); leadRing.scale.setScalar(0.25 + rp * 0.9); leadRing.material.opacity = leadOn * (1 - rp) * 0.8;
    thr.material.opacity = win(jp, 0.3, 0.5, 0.06) * 0.7;

    // agents: orbit, and step out to work in their beat
    const [cx, cy] = L.fc, [hx, hy] = L.fh, E = L.env;
    const work = {
      0: [win(jp, 0.08, 0.5, 0.06), mix(lp.x - 0.55, L.thrX, seg(jp, 0.27, 0.36)), mix(lp.y + 0.5, cy + hy * 0.95, seg(jp, 0.27, 0.36)), 0.4],
      2: [win(jp, 0.29, 0.5, 0.06), L.thrX, cy - hy * 0.95, 0.4],
      3: [win(jp, 0.53, 0.77, 0.06), lp.x + Math.cos(time * 1.3) * 0.55, lp.y + Math.sin(time * 1.3) * 0.55, lp.z + 0.1],
      4: [win(jp, 0.55, 0.77, 0.06), lp.x + Math.cos(time * 1.3 + Math.PI) * 0.55, lp.y + Math.sin(time * 1.3 + Math.PI) * 0.55, lp.z + 0.1],
      7: [seg(jp, 0.8, 0.88) * (1 - seg(S, 5.5, 5.75)), E.x0 + E.ew * (0.14 + 0.6 * ((time * 0.35) % 1)), E.y0 - E.eh * (0.66 + 0.12 * (Math.floor(time * 0.35) % 3)) + 0.08, 0.2],
    };
    const glowOn = ignite;
    for (let k = 0; k < 16; k++) {
      const o = orbit[k], a = time * o.sp + o.ph + hp * 2;
      tmp.set(Math.cos(a) * o.r, 0, Math.sin(a) * o.r);
      tmp.applyAxisAngle(new THREE.Vector3(1, 0, 0), o.incl).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.node);
      tmp.multiplyScalar(orb.scale.x).add(oPos);
      const wk = work[k] ? work[k][0] : 0;
      const x = mix(tmp.x, work[k]?.[1] ?? 0, wk), y = mix(tmp.y, work[k]?.[2] ?? 0, wk), z = mix(tmp.z, work[k]?.[3] ?? 0, wk);
      AG.P.set([x, y, z], k * 3);
      AG.C.set(wk > 0.01 ? [mix(0.7, 1, wk), mix(0.9, 0.72, wk), mix(1, 0.35, wk)] : [0.7, 0.9, 1], k * 3);
      AG.A[k] = glowOn * pres * mix(busy ? 0.55 : 0.95, 1, wk);
      AG.S[k] = mix(0.12 * orb.scale.x + 0.04, 0.16, wk);
      place('a' + k, x, y, z, still || k === 3 || k === 4 ? 0 : wk, k === 0 ? -150 : 12, -12); // Jarvis label sits left of its light, clear of the request tag
    }
    for (const k of ['position', 'aColor', 'aAlpha', 'aSize']) AG.g.attributes[k].needsUpdate = true;
    place('jarvis', oPos.x, oPos.y + (W < H ? 1.5 : -1.75) * orb.scale.x, 0, ready && !still ? (1 - seg(hp, 0, 0.5)) * seg(it, 2.2, 2.8) : 0, -90, W < H ? -34 : 8);
    place('lead', lp.x, lp.y, lp.z, win(jp, 0.09, 0.27, 0.04), 14, -30);
    place('thr', L.thrX, cy + hy * 1.05, 0, win(jp, 0.31, 0.5, 0.05), 10, -28);
    const w3t = still ? 0 : win(jp, 0.56, 0.75, 0.05);
    place('imail', AG.P[9], AG.P[10], AG.P[11], w3t, 10, -20);
    place('iphone', AG.P[12], AG.P[13], AG.P[14], w3t, 10, -20);
    place('draft', cx, E.y0 - E.eh, 0, seg(jp, 0.86, 0.92) * (1 - seg(S, 5.5, 5.7)), -80, 14);

    // DOM beats
    document.querySelector('.flash').style.opacity = still ? 0 : clamp(1 - Math.abs(dp - 0.55) / 0.08).toFixed(3);
    const da = $('.dive-a'), db = $('.dive-b');
    if (!still) {
      da.style.opacity = (seg(dp, 0.03, 0.12) * (1 - seg(dp, 0.3, 0.42))).toFixed(3);
      da.style.transform = `scale(${(1 + dp * 0.8).toFixed(3)})`;
      db.style.opacity = (seg(dp, 0.68, 0.8) * (1 - seg(jp, 0.0, 0.05))).toFixed(3);
      db.style.transform = `scale(${(1.15 - seg(dp, 0.6, 1) * 0.15).toFixed(3)})`;
      beats.forEach((b, i) => {
        const s = i * 0.25, e = s + 0.25;
        const o = seg(jp, s + (i ? 0.03 : 0.05), s + (i ? 0.09 : 0.12)) * (i < 3 ? 1 - seg(jp, e - 0.04, e) : 1);
        b.style.opacity = o.toFixed(3);
        const portrait = W < H;
        b.style.transform = `translateY(calc(${portrait ? '0px' : '-50%'} + ${((1 - o) * 24).toFixed(1)}px))`;
        const c = counts[i];
        if (c) { const n = +c.dataset.count; c.textContent = Math.round(n * seg(jp, s + 0.03, s + 0.11)).toLocaleString('en-US'); }
      });
      $('.rail').classList.toggle('on', jp > 0.01 && jp < 0.999);
      ticks.forEach((k, i) => k.style.setProperty('--f', clamp((jp - i * 0.25) / 0.25).toFixed(3)));
    }

    V.copy(oPos).project(camera); su.uLight.value.set((V.x + 1) / 2, (V.y + 1) / 2); su.uFlare.value = (V.z < 1 ? 1 : 0) * mix(0.3, 1, pres);
    if (composer && Q > 0) composer.render(); else renderer.render(scene, camera);
    if (!askedHide) { askedHide = true; const go = () => window.__hideLoader && window.__hideLoader(); document.fonts && document.fonts.ready ? document.fonts.ready.then(go) : go(); }
    if (!still) requestAnimationFrame(frame);
  }
  if (still) { const once = () => frame(performance.now() + 10000); once(); addEventListener('resize', once); }
  else requestAnimationFrame(frame);
}
