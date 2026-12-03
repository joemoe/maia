/* Kleiner Dino in großer Welt – Hilfsfunktionen, Ton und 3D-Modelle */
'use strict';

const $ = s => document.querySelector(s);
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
const hexStr = n => '#' + n.toString(16).padStart(6, '0');
const shade = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex(); };
// Größe (Spielwert) -> Maßstab im 3D-Raum
const sizeScale = s => 0.45 + 0.4 * s;

const Save = {
  get() { try { return JSON.parse(localStorage.getItem('kleiner-dino') || '{}'); } catch (e) { return {}; } },
  set(o) { try { localStorage.setItem('kleiner-dino', JSON.stringify(Object.assign(this.get(), o))); } catch (e) {} }
};

/* ------------------------------------------------------------------ */
/* Ton: Musik und Geräusche, alles mit WebAudio erzeugt                */
/* ------------------------------------------------------------------ */
const Snd = {
  ctx: null, master: null, music: null, sfx: null, on: true, noiseBuf: null,
  theme: null, step: 0, next: 0, melody: [], amb: null, ambTimer: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.9 : 0; this.master.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0.42; this.music.connect(this.master);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.8; this.sfx.connect(this.master);
    const len = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => this.schedule(), 40);
  },
  setOn(on) {
    this.on = on; Save.set({ sound: on });
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.05);
  },
  get t() { return this.ctx ? this.ctx.currentTime : 0; },
  tone(f, t0, dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    if (o.detune) osc.detune.value = o.detune;
    const vol = o.vol || 0.2, att = o.att || 0.006;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (o.lp) { const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; f2.Q.value = o.q || 0.7; node.connect(f2); node = f2; }
    if (o.bp) { const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = o.bp; f2.Q.value = o.q || 4; node.connect(f2); node = f2; }
    node.connect(g); g.connect(o.dest || this.sfx);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  },
  noise(t0, dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf; src.loop = true;
    f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t0); f.Q.value = o.q || 1;
    if (o.slide) f.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    const vol = o.vol || 0.2;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(o.dest || this.sfx);
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
  },
  // --- Geräusche ---
  play(name, v = 1) {
    if (!this.ctx || !this.on) return;
    const t = this.t;
    switch (name) {
      case 'click': this.tone(660, t, 0.08, { type: 'triangle', vol: 0.15 }); break;
      case 'chomp':
        this.noise(t, 0.09, { f: 900, q: 2, vol: 0.5 }); this.noise(t + 0.13, 0.09, { f: 700, q: 2, vol: 0.45 });
        this.tone(180, t, 0.12, { type: 'square', vol: 0.12, slide: 90, lp: 900 }); this.tone(160, t + 0.13, 0.12, { type: 'square', vol: 0.1, slide: 80, lp: 900 }); break;
      case 'grow': [0, 4, 7, 12].forEach((n, i) => this.tone(523 * Math.pow(2, n / 12), t + i * 0.08, 0.3, { type: 'triangle', vol: 0.18 })); break;
      case 'shrink': [12, 7, 4, 0].forEach((n, i) => this.tone(392 * Math.pow(2, n / 12), t + i * 0.09, 0.25, { type: 'triangle', vol: 0.16 })); break;
      case 'ouch': this.tone(620, t, 0.35, { type: 'square', vol: 0.1, slide: 220, lp: 2200 }); this.noise(t, 0.12, { f: 2000, vol: 0.2 }); break;
      case 'crack': this.noise(t, 0.08, { type: 'highpass', f: 2500, vol: 0.5 }); this.noise(t + 0.04, 0.05, { f: 4000, q: 3, vol: 0.3 }); break;
      case 'bigcrack': for (let i = 0; i < 5; i++) this.noise(t + i * 0.035, 0.07, { type: 'highpass', f: 2000 + i * 500, vol: 0.5 }); this.tone(300, t, 0.4, { vol: 0.15, slide: 900, type: 'triangle' }); break;
      case 'plop': this.tone(300, t, 0.15, { vol: 0.25, slide: 120 }); break;
      case 'fanfare': [[0, 0], [4, 0.13], [7, 0.26], [12, 0.39], [7, 0.6], [12, 0.75]].forEach(([n, d]) => { this.tone(523 * Math.pow(2, n / 12), t + d, 0.45, { type: 'triangle', vol: 0.2 }); this.tone(523 * Math.pow(2, n / 12) * 2, t + d, 0.2, { vol: 0.05 }); }); break;
      case 'win': [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => this.tone(392 * Math.pow(2, n / 12), t + i * 0.12, 0.6, { type: 'triangle', vol: 0.18 })); break;
      case 'whoosh': this.noise(t, 0.35, { f: 400, slide: 3000, q: 1.5, vol: 0.35, att: 0.08 }); break;
      case 'bonk': this.tone(140, t, 0.25, { vol: 0.5, slide: 60 }); this.noise(t, 0.05, { f: 1200, vol: 0.4 }); this.tone(900, t + 0.02, 0.2, { type: 'triangle', vol: 0.08, slide: 1400 }); break;
      case 'hiss': this.noise(t, 0.8, { type: 'highpass', f: 3500, vol: 0.22 * v, att: 0.1 }); break;
      case 'uga': [[150, 0], [120, 0.22]].forEach(([f, d]) => this.tone(f, t + d, 0.18, { type: 'sawtooth', vol: 0.3 * v, slide: f * 0.8, bp: 700, q: 3 })); break;
      case 'roar': this.tone(95 * rand(0.9, 1.1), t, 0.9, { type: 'sawtooth', vol: 0.32 * v, slide: 55, lp: 700, att: 0.05 }); this.noise(t, 0.8, { type: 'lowpass', f: 700, vol: 0.25 * v, att: 0.05 }); break;
      case 'ping': this.tone(1320, t, 0.25, { vol: 0.12 }); this.tone(1760, t + 0.08, 0.3, { vol: 0.08 }); break;
      case 'hot': this.noise(t, 0.4, { type: 'highpass', f: 1500, vol: 0.3 }); this.tone(500, t, 0.3, { type: 'square', vol: 0.06, slide: 900, lp: 2000 }); break;
      case 'turbo': this.noise(t, 0.5, { f: 300, slide: 2500, q: 1.2, vol: 0.3, att: 0.05 }); [0, 4, 7, 12].forEach((n, i) => this.tone(440 * Math.pow(2, n / 12), t + i * 0.05, 0.2, { type: 'square', vol: 0.06, lp: 2500 })); break;
      case 'rattle': for (let i = 0; i < 8; i++) this.noise(t + i * 0.05, 0.05, { f: 2500 + (i % 2) * 900, q: 4, vol: 0.3 }); this.noise(t, 0.6, { f: 300, slide: 1800, q: 1, vol: 0.25, att: 0.05 }); break;
      case 'screech': this.tone(1800, t, 0.5, { type: 'sawtooth', vol: 0.12 * v, slide: 900, bp: 1800, q: 3 }); break;
      case 'clack': for (let i = 0; i < 4; i++) this.noise(t + i * 0.07, 0.04, { f: 3000, q: 6, vol: 0.3 * v }); break;
      case 'growl': this.tone(80, t, 0.8, { type: 'sawtooth', vol: 0.3 * v, slide: 60, lp: 400, att: 0.1 }); this.noise(t, 0.7, { type: 'lowpass', f: 400, vol: 0.2 * v, att: 0.1 }); break;
      case 'sizzle': this.noise(t, 0.6, { type: 'highpass', f: 5000, vol: 0.18 * v, att: 0.05 }); this.tone(200, t, 0.3, { type: 'square', vol: 0.05 * v, slide: 120, lp: 800 }); break;
      case 'snap': this.noise(t, 0.05, { f: 1200, q: 3, vol: 0.5 * v }); this.tone(120, t, 0.15, { vol: 0.3 * v, slide: 60 }); break;
      case 'squeak': for (let i = 0; i < 3; i++) this.tone(2600 + i * 300, t + i * 0.08, 0.06, { vol: 0.08 * v, slide: 3400 }); break;
      case 'frog': this.tone(140, t, 0.12, { type: 'square', vol: 0.06, lp: 600 }); this.tone(120, t + 0.16, 0.14, { type: 'square', vol: 0.06, lp: 600 }); break;
      case 'drip': this.tone(1400, t, 0.12, { vol: 0.08, slide: 2600 }); break;
      case 'look': [0, 7, 12].forEach((n, i) => this.tone(660 * Math.pow(2, n / 12), t + i * 0.06, 0.4, { vol: 0.1 })); break;
      case 'bird': { const f = rand(2200, 3400); for (let i = 0; i < 3; i++) this.tone(f, t + i * 0.12, 0.09, { vol: 0.035, slide: f * 1.3 }); break; }
      case 'bubble': this.tone(rand(120, 200), t, 0.2, { vol: 0.12, slide: rand(300, 400) }); break;
    }
  },
  // --- Musik ---
  THEMES: {
    title: { bpm: 84, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 9, 5, 7], inst: 'marimba', perc: 0, seed: 3 },
    wald: { bpm: 100, root: 62, scale: [0, 2, 4, 7, 9], chords: [0, 5, 9, 7], inst: 'marimba', perc: 1, seed: 7 },
    wueste: { bpm: 92, root: 62, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 0, 1, 10], inst: 'pluck', perc: 2, seed: 11 },
    schnee: { bpm: 80, root: 64, scale: [0, 3, 5, 7, 10], chords: [0, 8, 3, 10], inst: 'bell', perc: 0, seed: 5 },
    strand: { bpm: 108, root: 65, scale: [0, 2, 4, 7, 9], chords: [0, 5, 7, 5], inst: 'marimba', perc: 1, seed: 17 },
    sumpf: { bpm: 84, root: 55, scale: [0, 3, 5, 7, 10], chords: [0, 3, 8, 7], inst: 'pluck', perc: 2, seed: 19 },
    hoehle: { bpm: 72, root: 62, scale: [0, 2, 3, 7, 8], chords: [0, 8, 3, 7], inst: 'bell', perc: 0, seed: 23 },
    vulkan: { bpm: 118, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 8, 5, 7], inst: 'pluck', perc: 3, seed: 13 },
  },
  setTheme(name) {
    if (!this.ctx) { this.pending = name; return; }
    if (this.theme && this.theme.name === name) return;
    const th = this.THEMES[name]; if (!th) { this.theme = null; return; }
    this.theme = Object.assign({ name }, th);
    // feste Melodie pro Thema
    let s = th.seed * 9301 + 49297; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const mel = []; let idx = th.scale.length;
    for (let i = 0; i < 32; i++) {
      const p = i % 2 === 0 ? 0.62 : 0.22;
      if (r() < p) { idx = clamp(idx + Math.round((r() - 0.5) * 4), 0, th.scale.length * 2 - 1); const oct = Math.floor(idx / th.scale.length); mel.push(th.root + 12 + th.scale[idx % th.scale.length] + 12 * oct - 12); }
      else mel.push(null);
    }
    for (let i = 16; i < 24; i++) mel[i] = mel[i - 16]; // Wiederholung macht es eingängig
    this.melody = mel; this.step = 0; this.next = this.ctx.currentTime + 0.1;
  },
  mtof: m => 440 * Math.pow(2, (m - 69) / 12),
  schedule() {
    if (!this.ctx || !this.theme) return;
    if (this.pending) { const p = this.pending; this.pending = null; this.setTheme(p); }
    const th = this.theme, c = this.ctx, dest = this.music, stepDur = 60 / th.bpm / 2;
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.3) {
      const t = this.next, st = this.step, beat = st % 8, bar = Math.floor(st / 8);
      let ch = th.chords[bar % 4]; const chB = ch > 6 ? ch - 12 : ch;
      const minor = !th.scale.includes((ch + 4) % 12);
      if (beat === 0 || beat === 4) this.tone(this.mtof(th.root - 12 + chB), t, stepDur * 3.5, { type: 'triangle', vol: 0.16, dest });
      if (beat === 0) [0, minor ? 3 : 4, 7].forEach(n => this.tone(this.mtof(th.root + chB + n), t, stepDur * 8, { type: 'triangle', vol: 0.025, att: 0.3, dest }));
      const m = this.melody[st % 32];
      if (m != null) {
        const f = this.mtof(m);
        if (th.inst === 'marimba') { this.tone(f, t, 0.4, { vol: 0.13, dest }); this.tone(f * 4, t, 0.07, { vol: 0.02, dest }); }
        else if (th.inst === 'bell') { this.tone(f, t, 1.3, { vol: 0.09, dest }); this.tone(f * 2.76, t, 0.5, { vol: 0.025, dest }); }
        else { this.tone(f, t, 0.3, { type: 'sawtooth', vol: 0.06, lp: 1600, dest }); this.tone(f, t, 0.3, { type: 'triangle', vol: 0.06, dest }); }
      }
      if (th.perc === 1) {
        if (st % 2 === 1) this.noise(t, 0.04, { type: 'highpass', f: 7000, vol: 0.025, dest });
        if (beat === 0) this.tone(110, t, 0.2, { vol: 0.18, slide: 50, dest });
      } else if (th.perc === 2) {
        if (beat === 0) this.tone(95, t, 0.25, { vol: 0.25, slide: 60, dest });
        if (beat === 3 || beat === 6) { this.noise(t, 0.06, { f: 1600, q: 2, vol: 0.06, dest }); this.tone(320, t, 0.08, { vol: 0.05, dest }); }
      } else if (th.perc === 3) {
        if (beat === 0 || beat === 4) this.tone(120, t, 0.22, { vol: 0.3, slide: 40, dest });
        if (beat === 6 || beat === 7) this.tone(170, t, 0.18, { vol: 0.16, slide: 90, dest });
        if (st % 2 === 1) this.noise(t, 0.03, { type: 'highpass', f: 8000, vol: 0.025, dest });
      }
      this.next += stepDur; this.step++;
    }
  },
  // Umgebungsgeräusche
  setAmbient(kind) {
    if (!this.ctx) return;
    if (this.amb) { try { this.amb.g.gain.setTargetAtTime(0, this.t, 0.3); const a = this.amb; setTimeout(() => { try { a.src.stop(); } catch (e) {} }, 1500); } catch (e) {} this.amb = null; }
    this.ambKind = kind;
    if (!kind || kind === 'wald') return;
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf; src.loop = true; f.type = 'lowpass';
    f.frequency.value = kind === 'vulkan' ? 180 : kind === 'schnee' ? 700 : 450;
    g.gain.value = 0; g.gain.setTargetAtTime(kind === 'vulkan' ? 0.22 : 0.07, this.t, 1);
    src.connect(f); f.connect(g); g.connect(this.master); src.start();
    this.amb = { src, g, f };
  },
  tickAmbient(dt) {
    if (!this.ctx || !this.on) return;
    this.ambTimer -= dt;
    if (this.amb && this.amb.f && this.ambKind !== 'vulkan') this.amb.f.frequency.value = 400 + Math.sin(this.t * 0.3) * 200;
    if (this.ambTimer <= 0) {
      this.ambTimer = rand(2.5, 7);
      if (this.ambKind === 'wald') this.play('bird');
      if (this.ambKind === 'vulkan') this.play('bubble');
      if (this.ambKind === 'sumpf') this.play('frog');
      if (this.ambKind === 'hoehle') this.play('drip');
      if (this.ambKind === 'strand') this.play('bird');
    }
  }
};

/* ------------------------------------------------------------------ */
/* Texturen                                                            */
/* ------------------------------------------------------------------ */
const texCache = {};
function canvasTex(key, w, h, draw) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  texCache[key] = t; return t;
}
function grain(g, w, h, amt) {
  const id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0);
}
function skinTex(base, spot, pattern) {
  return canvasTex('skin' + base + '_' + spot + pattern, 256, 256, (g, w, h) => {
    g.fillStyle = hexStr(base); g.fillRect(0, 0, w, h);
    // feine Schuppen
    g.globalAlpha = 0.12; g.fillStyle = hexStr(shade(base, 0.6));
    for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 4; x < w; x += 8) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    if (pattern === 'spots') {
      g.fillStyle = hexStr(spot);
      for (let i = 0; i < 46; i++) { const x = rand(0, w), y = rand(20, h - 20), r = rand(6, 13); g.beginPath(); g.ellipse(x, y, r, r * rand(0.8, 1.1), 0, 0, TAU); g.fill(); }
    } else if (pattern === 'stripes') {
      g.fillStyle = hexStr(spot); g.globalAlpha = 0.7;
      for (let i = 0; i < 12; i++) { const x = i * (w / 12) + rand(-4, 4); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 10, 0); g.lineTo(x + 4 + rand(-4, 4), h * 0.45); g.closePath(); g.fill(); }
      g.globalAlpha = 1;
    } else if (pattern === 'bands') {
      g.fillStyle = hexStr(spot);
      for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 12);
    } else if (pattern === 'mottled') {
      for (let i = 0; i < 90; i++) { g.fillStyle = hexStr(Math.random() < 0.5 ? spot : shade(base, 1.15)); g.globalAlpha = 0.35; const x = rand(0, w), y = rand(0, h); g.beginPath(); g.arc(x, y, rand(4, 14), 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    grain(g, w, h, 14);
  });
}

/* ------------------------------------------------------------------ */
/* Geometrie-Bausteine                                                 */
/* ------------------------------------------------------------------ */
const GEO = {
  sphere: new THREE.SphereGeometry(1, 18, 12),
  lowSphere: new THREE.SphereGeometry(1, 10, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
  cone: new THREE.ConeGeometry(1, 1, 8),
  ring: new THREE.RingGeometry(0.72, 0.95, 40).rotateX(-Math.PI / 2),
};
Object.values(GEO).forEach(g => g.userData.shared = true);
function M(color, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.82, metalness: 0 }, o)); }
const M_EYEW = M(0xffffff, { roughness: 0.3 }), M_EYEB = M(0x111111, { roughness: 0.2 }), M_TOOTH = M(0xfff8e6, { roughness: 0.4 }), M_RED = M(0xc93a3a);
[M_EYEW, M_EYEB, M_TOOTH, M_RED].forEach(m => m.userData.shared = true);

function mesh(geo, mat, pos, scl, rot) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (scl) { if (typeof scl === 'number') m.scale.setScalar(scl); else m.scale.set(scl[0], scl[1], scl[2]); }
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  return m;
}
function taperTube(points, r0, r1, segs = 18, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let j = 0; j <= segs; j++) {
    const P = curve.getPointAt(j / segs), r = lerp(r0, r1, j / segs);
    for (let k = 0; k <= radial; k++) { const i = j * (radial + 1) + k; v.fromBufferAttribute(pos, i).sub(P).multiplyScalar(r).add(P); pos.setXYZ(i, v.x, v.y, v.z); }
  }
  geo.computeVertexNormals();
  return geo;
}
function eyes(parent, x, y, z, r) {
  for (const sx of [-1, 1]) {
    parent.add(mesh(GEO.sphere, M_EYEW, [sx * x, y, z], r));
    parent.add(mesh(GEO.sphere, M_EYEB, [sx * (x + r * 0.42), y + r * 0.08, z + r * 0.4], r * 0.62));
    parent.add(mesh(GEO.lowSphere, M_EYEW, [sx * (x + r * 0.7), y + r * 0.35, z + r * 0.62], r * 0.18));
  }
}
function finishModel(inner, sc) {
  const outer = new THREE.Group();
  inner.scale.setScalar(sc); outer.add(inner);
  outer.userData = inner.userData;
  outer.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  return outer;
}

/* --- Langhals (nach Maias Zeichnung: gelb, orange Flecken, zwei Fühler) --- */
function buildLanghals(o = {}) {
  const base = o.base || 0xf2c230, spot = o.spot || 0xe8862a;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(0xffffff, { map: skinTex(base, spot, 'spots') });
  const dark = M(shade(base, 0.5));
  body.add(mesh(GEO.sphere, skin, [0, 1.0, 0], [0.45, 0.42, 0.78]));
  const legs = [];
  [[0.27, 0.42, 0], [-0.27, 0.42, Math.PI], [0.27, -0.42, Math.PI], [-0.27, -0.42, 0]].forEach(([x, z, ph]) => {
    const p = new THREE.Group(); p.position.set(x, 0.98, z);
    p.add(mesh(GEO.cyl, skin, [0, -0.45, 0], [0.12, 0.9, 0.12]));
    p.add(mesh(GEO.sphere, dark, [0, -0.9, 0.03], [0.13, 0.08, 0.16]));
    body.add(p); legs.push({ p, ph });
  });
  const neck = new THREE.Group(); neck.position.set(0, 1.15, 0.5); body.add(neck);
  neck.add(new THREE.Mesh(taperTube([[0, 0, 0], [0, 0.5, 0.28], [0, 1.05, 0.42], [0, 1.45, 0.48]], 0.2, 0.12), skin));
  const head = new THREE.Group(); head.position.set(0, 1.5, 0.5); neck.add(head);
  head.add(mesh(GEO.sphere, skin, [0, 0, 0], [0.2, 0.18, 0.26]));
  head.add(mesh(GEO.sphere, skin, [0, -0.05, 0.2], [0.15, 0.12, 0.17]));
  head.add(mesh(GEO.lowSphere, dark, [0, -0.1, 0.33], [0.06, 0.015, 0.03]));
  eyes(head, 0.13, 0.06, 0.07, 0.055);
  if (o.horns !== false) for (const sx of [-1, 1]) {
    head.add(mesh(GEO.cyl, skin, [sx * 0.07, 0.25, -0.06], [0.03, 0.24, 0.03], [0, 0, -sx * 0.15]));
    head.add(mesh(GEO.sphere, M(spot), [sx * 0.09, 0.38, -0.06], 0.055));
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.0, -0.62); body.add(tail);
  tail.add(new THREE.Mesh(taperTube([[0, 0, 0], [0, -0.05, -0.5], [0, 0.12, -0.95], [0, 0.45, -1.15], [0, 0.72, -1.0]], 0.22, 0.05), skin));
  root.userData.parts = { body, legs, neck, head, tail, freq: 9, amp: 0.55 };
  return finishModel(root, 0.55);
}

/* --- Keulenschwanz (Ankylosaurus-Art, Keule am Schwanz) --- */
function buildAnky(o = {}) {
  const base = o.base || 0x8c7a46, knob = o.knob || 0x5b4a2a, clubC = o.club || 0xd8c49a;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(0xffffff, { map: skinTex(base, knob, 'mottled') });
  const knobM = M(knob, { roughness: 0.7 }), clubM = M(clubC, { roughness: 0.6 });
  body.add(mesh(GEO.sphere, skin, [0, 0.62, 0], [0.62, 0.36, 0.88]));
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
    const z = i * 0.24 + (j % 2 ? 0.12 : 0), x = j * 0.22, nx = x / 0.62, nz = z / 0.88, k = 1 - nx * nx - nz * nz;
    if (k < 0.12) continue;
    body.add(mesh(GEO.lowSphere, knobM, [x, 0.62 + 0.36 * Math.sqrt(k) - 0.01, z], [0.08, 0.06, 0.08]));
  }
  for (let i = -2; i <= 2; i++) for (const sx of [-1, 1]) {
    const z = i * 0.3, nz = z / 0.88, x = sx * 0.62 * Math.sqrt(1 - nz * nz);
    body.add(mesh(GEO.cone, knobM, [x * 1.04, 0.6, z], [0.07, 0.24, 0.07], [0, 0, -sx * Math.PI / 2]));
  }
  const head = new THREE.Group(); head.position.set(0, 0.58, 0.88); body.add(head);
  head.add(mesh(GEO.sphere, skin, [0, 0, 0.1], [0.22, 0.17, 0.26]));
  head.add(mesh(GEO.lowSphere, M(shade(base, 0.6)), [0, -0.06, 0.34], [0.07, 0.02, 0.03]));
  for (const sx of [-1, 1]) head.add(mesh(GEO.cone, knobM, [sx * 0.19, 0.08, -0.05], [0.05, 0.16, 0.05], [-1.2, 0, -sx * 0.9]));
  eyes(head, 0.15, 0.07, 0.15, 0.045);
  const legs = [];
  [[0.4, 0.5, 0], [-0.4, 0.5, Math.PI], [0.4, -0.5, Math.PI], [-0.4, -0.5, 0]].forEach(([x, z, ph]) => {
    const p = new THREE.Group(); p.position.set(x, 0.48, z);
    p.add(mesh(GEO.cyl, skin, [0, -0.24, 0], [0.13, 0.48, 0.13]));
    p.add(mesh(GEO.sphere, knobM, [0, -0.47, 0.03], [0.14, 0.06, 0.16]));
    body.add(p); legs.push({ p, ph });
  });
  const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.8); body.add(tail);
  tail.add(new THREE.Mesh(taperTube([[0, 0, 0], [0, -0.06, -0.5], [0, -0.16, -0.95], [0, -0.2, -1.3]], 0.2, 0.08), skin));
  const club = new THREE.Group(); club.position.set(0, -0.2, -1.45); tail.add(club);
  club.add(mesh(GEO.sphere, clubM, [0, 0, 0], [0.3, 0.18, 0.24]));
  [[0.2, 0.06, 0.05], [-0.2, 0.06, 0.05], [0.12, 0.1, -0.12], [-0.12, 0.1, -0.12], [0, 0.12, 0.1]].forEach(p => club.add(mesh(GEO.lowSphere, clubM, p, 0.1)));
  for (let i = 1; i <= 3; i++) for (const sx of [-1, 1]) tail.add(mesh(GEO.cone, knobM, [sx * (0.17 - i * 0.03), -0.05 * i, -i * 0.3], [0.04, 0.14, 0.04], [0, 0, -sx * Math.PI / 2]));
  root.userData.parts = { body, legs, head, tail, club, freq: 10, amp: 0.5 };
  return finishModel(root, 0.75);
}

/* --- Stegosaurus (Platten auf dem Rücken, Stacheln am Schwanz, superschnell) --- */
function buildStego(o = {}) {
  const base = o.base || 0x5f9a6a, plate = o.plate || 0xe8862a;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(0xffffff, { map: skinTex(base, shade(base, 0.7), 'mottled') });
  const plateM = M(plate, { roughness: 0.6 }), dark = M(shade(base, 0.5)), spikeM = M(0xf0e6d0, { roughness: 0.5 });
  body.add(mesh(GEO.sphere, skin, [0, 1.0, -0.05], [0.48, 0.5, 0.95], [0.1, 0, 0]));
  // Rückenplatten, abwechselnd links und rechts, in der Mitte am größten
  const plates = [];
  for (let i = 0; i < 9; i++) {
    const f = i / 8, z = lerp(0.7, -0.95, f), hgt = 0.14 + 0.2 * Math.sin(f * Math.PI);
    const y = 1.0 + 0.5 * Math.sqrt(Math.max(0, 1 - (z / 1.0) ** 2)) + hgt * 0.55 - 0.05;
    for (const sx of (i % 2 ? [1] : [-1])) { const pl = mesh(GEO.sphere, plateM, [sx * 0.07, y, z], [0.03, hgt, hgt * 0.75], [0, 0, -sx * 0.15]); pl.userData.rz = -sx * 0.15; body.add(pl); plates.push(pl); }
  }
  const legs = [];
  [[0.3, 0.55, 0, 0.72], [-0.3, 0.55, Math.PI, 0.72], [0.3, -0.55, Math.PI, 0.98], [-0.3, -0.55, 0, 0.98]].forEach(([x, z, ph, h]) => {
    const p = new THREE.Group(); p.position.set(x, h, z);
    p.add(mesh(GEO.cyl, skin, [0, -h / 2, 0], [0.12, h, 0.12]));
    p.add(mesh(GEO.sphere, dark, [0, -h, 0.04], [0.14, 0.07, 0.17]));
    body.add(p); legs.push({ p, ph });
  });
  const neck = new THREE.Group(); neck.position.set(0, 0.95, 0.75); body.add(neck);
  neck.add(new THREE.Mesh(taperTube([[0, 0, 0], [0, -0.1, 0.25], [0, -0.22, 0.45]], 0.22, 0.13, 8), skin));
  const head = new THREE.Group(); head.position.set(0, -0.24, 0.55); neck.add(head);
  head.add(mesh(GEO.sphere, skin, [0, 0, 0.05], [0.15, 0.13, 0.24]));
  head.add(mesh(GEO.lowSphere, dark, [0, -0.06, 0.25], [0.06, 0.015, 0.03]));
  eyes(head, 0.11, 0.05, 0.08, 0.045);
  const tail = new THREE.Group(); tail.position.set(0, 1.0, -0.9); body.add(tail);
  tail.add(new THREE.Mesh(taperTube([[0, 0, 0], [0, -0.12, -0.55], [0, -0.3, -1.05], [0, -0.38, -1.4]], 0.24, 0.06), skin));
  [[1, -1.2], [-1, -1.2], [1, -1.38], [-1, -1.38]].forEach(([sx, z]) => tail.add(mesh(GEO.cone, spikeM, [sx * 0.12, -0.3, z], [0.04, 0.32, 0.04], [0.5, 0, -sx * 1.0])));
  root.userData.parts = { body, legs, neck, head, tail, plates, freq: 11, amp: 0.6 };
  return finishModel(root, 0.62);
}

/* --- Raubdino / Laufdino (zweibeinig, wie der große grüne Dino) --- */
function buildThero(o = {}) {
  const base = o.base || 0x4c9a3a, stripe = o.stripe || 0x2d6b22;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(0xffffff, { map: skinTex(base, stripe, 'stripes') });
  const dark = M(shade(base, 0.55));
  body.add(mesh(GEO.sphere, skin, [0, 1.35, 0], [0.42, 0.48, 0.75], [-0.12, 0, 0]));
  const legs = [];
  [[0.28, 0], [-0.28, Math.PI]].forEach(([x, ph]) => {
    const p = new THREE.Group(); p.position.set(x, 1.25, -0.05);
    p.add(mesh(GEO.sphere, skin, [0, -0.22, 0], [0.2, 0.38, 0.27]));
    p.add(mesh(GEO.cyl, skin, [0, -0.75, -0.06], [0.085, 0.62, 0.085], [0.12, 0, 0]));
    p.add(mesh(GEO.sphere, dark, [0, -1.1, 0.1], [0.12, 0.06, 0.24]));
    body.add(p); legs.push({ p, ph });
  });
  const tail = new THREE.Group(); tail.position.set(0, 1.42, -0.6); body.add(tail);
  tail.add(new THREE.Mesh(taperTube([[0, 0, 0], [0, -0.04, -0.6], [0, -0.14, -1.2], [0, -0.3, -1.8]], 0.36, 0.04), skin));
  const neck = new THREE.Group(); neck.position.set(0, 1.55, 0.55); body.add(neck);
  neck.add(new THREE.Mesh(taperTube([[0, 0, -0.1], [0, 0.2, 0.2], [0, 0.35, 0.4]], 0.26, 0.2, 8), skin));
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.45); neck.add(head);
  head.add(mesh(GEO.sphere, skin, [0, 0.06, 0.14], [0.26, 0.22, 0.4]));
  const jaw = new THREE.Group(); jaw.position.set(0, -0.05, -0.05); head.add(jaw);
  jaw.add(mesh(GEO.sphere, skin, [0, -0.04, 0.2], [0.21, 0.08, 0.34]));
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) head.add(mesh(GEO.cone, M_TOOTH, [sx * 0.16, -0.07, 0.2 + i * 0.065], [0.022, 0.07, 0.022], [Math.PI, 0, 0]));
  eyes(head, 0.17, 0.15, 0.2, 0.05);
  for (const sx of [-1, 1]) head.add(mesh(GEO.lowSphere, dark, [sx * 0.16, 0.22, 0.2], [0.07, 0.025, 0.06]));
  for (const sx of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(sx * 0.3, 1.32, 0.48); body.add(a);
    a.add(mesh(GEO.cyl, skin, [0, -0.12, 0.05], [0.045, 0.26, 0.045], [-0.8, 0, 0]));
  }
  root.userData.parts = { body, legs, neck, head, tail, jaw, freq: 8, amp: 0.7 };
  return finishModel(root, 0.6);
}

/* --- Höhlenmensch (oranges Fell, wilde schwarze Haare, Holzkeule) --- */
function buildCaveman() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(0xc98d63), hair = M(0x1a1410, { roughness: 1 });
  const tunic = M(0xffffff, { map: skinTex(0xe89a2a, 0xa8611a, 'spots') }), wood = M(0x7a5130);
  const legs = [];
  [[0.12, 0], [-0.12, Math.PI]].forEach(([x, ph]) => {
    const p = new THREE.Group(); p.position.set(x, 0.8, 0);
    p.add(mesh(GEO.cyl, skin, [0, -0.4, 0], [0.075, 0.8, 0.075]));
    p.add(mesh(GEO.sphere, skin, [0, -0.8, 0.05], [0.09, 0.05, 0.13]));
    body.add(p); legs.push({ p, ph });
  });
  const tg = new THREE.CylinderGeometry(0.22, 0.36, 0.78, 9, 1);
  body.add(mesh(tg, tunic, [0, 1.06, 0]));
  body.add(mesh(GEO.sphere, tunic, [0, 1.42, 0], [0.24, 0.12, 0.18]));
  const arms = [];
  [[0.29, Math.PI], [-0.29, 0]].forEach(([x, ph], i) => {
    const p = new THREE.Group(); p.position.set(x, 1.4, 0);
    p.add(mesh(GEO.cyl, skin, [0, -0.3, 0], [0.06, 0.6, 0.06]));
    p.add(mesh(GEO.sphere, skin, [0, -0.62, 0], 0.075));
    if (i === 0) { const club = mesh(new THREE.CylinderGeometry(0.11, 0.04, 0.75, 8), wood, [0, -0.62, 0.3], null, [Math.PI / 2 - 0.3, 0, 0]); p.add(club); }
    body.add(p); arms.push({ p, ph });
  });
  const head = new THREE.Group(); head.position.set(0, 1.72, 0); body.add(head);
  head.add(mesh(GEO.sphere, skin, [0, 0, 0], 0.19));
  head.add(mesh(GEO.sphere, hair, [0, 0.06, -0.03], [0.21, 0.19, 0.2]));
  for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.33; head.add(mesh(GEO.cone, hair, [Math.sin(a) * 0.2, 0.08 + Math.cos(a) * 0.12, -0.04], [0.05, 0.22, 0.05], [0.2, 0, -a])); }
  eyes(head, 0.07, 0.02, 0.15, 0.04);
  head.add(mesh(GEO.lowSphere, M(0xb07850), [0, -0.04, 0.19], [0.04, 0.035, 0.04]));
  head.add(mesh(GEO.lowSphere, M_EYEB, [0, -0.11, 0.165], [0.05, 0.012, 0.02]));
  for (const sx of [-1, 1]) head.add(mesh(GEO.lowSphere, hair, [sx * 0.07, 0.08, 0.17], [0.05, 0.012, 0.02], [0, 0, sx * 0.3]));
  root.userData.parts = { body, legs, arms, head, freq: 9, amp: 0.7 };
  return finishModel(root, 0.95);
}

/* --- Kobra (orange, mit Haube) --- */
function buildCobra() {
  const root = new THREE.Group();
  const bodyM = M(0xe8902a, { roughness: 0.55 }), bandM = M(0xb8621a, { roughness: 0.55 }), hoodM = M(0xf0a640, { roughness: 0.55, side: THREE.DoubleSide });
  const segs = [], N = 18;
  for (let i = 0; i < N; i++) {
    const r = lerp(0.15, 0.045, Math.pow(i / (N - 1), 1.1));
    const m = mesh(GEO.sphere, i % 3 === 1 ? bandM : bodyM, [0, r, -i * 0.13], r); m.userData.r = r; root.add(m); segs.push(m);
  }
  const head = new THREE.Group(); root.add(head);
  head.add(mesh(GEO.sphere, bodyM, [0, 0, 0.06], [0.13, 0.085, 0.17]));
  eyes(head, 0.08, 0.05, 0.12, 0.035);
  const tongue = mesh(GEO.cyl, M_RED, [0, -0.03, 0.25], [0.008, 0.14, 0.008], [Math.PI / 2, 0, 0]); head.add(tongue);
  const fangs = new THREE.Group(); head.add(fangs);
  for (const sx of [-1, 1]) fangs.add(mesh(GEO.cone, M_TOOTH, [sx * 0.04, -0.07, 0.17], [0.012, 0.05, 0.012], [Math.PI, 0, 0]));
  const hood = mesh(GEO.sphere, hoodM, [0, -0.16, -0.06], [0.3, 0.34, 0.045]); head.add(hood);
  for (const sx of [-1, 1]) hood.add(mesh(GEO.lowSphere, M(0x3a2010), [sx * 0.42, 0.1, 0.8], [0.16, 0.16, 0.3]));
  root.userData.parts = { cobra: true, segs, head, hood, tongue, fangs, N };
  return finishModel(root, 1.0);
}

/* --- Flugsaurier (Urwald): kreist am Himmel und stürzt sich herab --- */
function buildPtero() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(0xffffff, { map: skinTex(0x9a4a3a, 0x6a2a20, 'mottled') });
  const wingM = M(0xc8704a, { side: THREE.DoubleSide, roughness: 0.7 }), beakM = M(0xe8c070);
  body.add(mesh(GEO.sphere, skin, [0, 0, 0], [0.2, 0.18, 0.5]));
  const head = new THREE.Group(); head.position.set(0, 0.14, 0.5); body.add(head);
  head.add(mesh(GEO.sphere, skin, [0, 0, 0], [0.13, 0.12, 0.18]));
  head.add(mesh(GEO.cone, beakM, [0, -0.02, 0.36], [0.055, 0.45, 0.055], [Math.PI / 2, 0, 0]));
  head.add(mesh(GEO.cone, skin, [0, 0.1, -0.2], [0.035, 0.42, 0.08], [-2.1, 0, 0]));
  eyes(head, 0.09, 0.05, 0.07, 0.04);
  const wings = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * 0.14, 0.05, 0.05); body.add(g);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.32, sx * 1.8, 0, 0.05, 0, 0, -0.38, sx * 1.8, 0, 0.05, sx * 0.9, 0, -0.32, 0, 0, -0.38], 3));
    geo.computeVertexNormals();
    g.add(mesh(geo, wingM)); g.add(mesh(GEO.cyl, skin, [sx * 0.9, 0.01, 0.2], [0.03, 1.8, 0.03], [0, 0, Math.PI / 2 - sx * 0.1]));
    wings.push({ g, sx });
  }
  body.add(mesh(GEO.cone, skin, [0, 0, -0.65], [0.06, 0.5, 0.06], [-Math.PI / 2, 0, 0]));
  for (const sx of [-1, 1]) body.add(mesh(GEO.cyl, skin, [sx * 0.08, -0.2, -0.2], [0.025, 0.3, 0.025], [0.5, 0, 0]));
  root.userData.parts = { ptero: true, body, wings, head };
  return finishModel(root, 1.4);
}
function animatePtero(m, t, flap, dive) {
  const P = m.userData.parts;
  for (const w of P.wings) w.g.rotation.z = w.sx * (Math.sin(t * flap) * 0.6 * (1 - dive) + dive * 0.5);
  P.body.rotation.x = dive * 0.6;
}

/* --- Riesenskorpion (Wüste) --- */
function buildScorpion() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shell = M(0xffffff, { map: skinTex(0x5a2a1e, 0x8a4a28, 'bands'), roughness: 0.45 }), dark = M(0x2a140e, { roughness: 0.5 }), sting = M(0xf2c230, { roughness: 0.4 });
  body.add(mesh(GEO.sphere, shell, [0, 0.28, 0], [0.32, 0.15, 0.42]));
  body.add(mesh(GEO.sphere, shell, [0, 0.27, 0.36], [0.22, 0.12, 0.16]));
  const legs = [];
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(sx * 0.25, 0.28, 0.2 - i * 0.16); body.add(p);
    p.add(mesh(GEO.cyl, dark, [sx * 0.18, -0.1, 0], [0.025, 0.44, 0.025], [0, 0, sx * 1.05]));
    legs.push({ p, ph: (i % 2 ? 0 : Math.PI) + (sx > 0 ? 0 : Math.PI) });
  }
  for (const sx of [-1, 1]) {
    body.add(mesh(GEO.cyl, shell, [sx * 0.22, 0.27, 0.6], [0.04, 0.4, 0.04], [Math.PI / 2, 0, -sx * 0.6]));
    body.add(mesh(GEO.sphere, shell, [sx * 0.34, 0.27, 0.82], [0.12, 0.08, 0.17]));
    body.add(mesh(GEO.cone, dark, [sx * 0.3, 0.27, 1.0], [0.04, 0.18, 0.03], [Math.PI / 2, 0, 0]));
    body.add(mesh(GEO.cone, dark, [sx * 0.39, 0.27, 0.98], [0.035, 0.15, 0.03], [Math.PI / 2, 0, 0]));
  }
  eyes(body, 0.07, 0.36, 0.48, 0.035);
  const tail = new THREE.Group(); tail.position.set(0, 0.3, -0.38); body.add(tail);
  for (let i = 0; i < 6; i++) { const a = i / 5 * 2.3; tail.add(mesh(GEO.sphere, shell, [0, Math.sin(a) * 0.5, -Math.cos(a) * 0.35 + 0.05], 0.1 - i * 0.008)); }
  tail.add(mesh(GEO.cone, sting, [0, 0.3, 0.38], [0.05, 0.2, 0.05], [2.4, 0, 0]));
  root.userData.parts = { body, legs, tail, freq: 16, amp: 0.4 };
  return finishModel(root, 1.4);
}

/* --- Säbelzahntiger (Eisland) --- */
function buildTiger() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = M(0xffffff, { map: skinTex(0xe08a2e, 0x2a1a10, 'stripes') }), white = M(0xf4ede0), dark = M(0x2a1a10);
  body.add(mesh(GEO.sphere, fur, [0, 0.78, 0], [0.32, 0.32, 0.72]));
  body.add(mesh(GEO.sphere, white, [0, 0.62, 0.05], [0.24, 0.16, 0.55]));
  const legs = [];
  [[0.2, 0.42, 0], [-0.2, 0.42, Math.PI], [0.2, -0.42, Math.PI], [-0.2, -0.42, 0]].forEach(([x, z, ph]) => {
    const p = new THREE.Group(); p.position.set(x, 0.66, z); body.add(p);
    p.add(mesh(GEO.cyl, fur, [0, -0.32, 0], [0.09, 0.64, 0.09]));
    p.add(mesh(GEO.sphere, white, [0, -0.64, 0.04], [0.11, 0.06, 0.13]));
    legs.push({ p, ph });
  });
  const head = new THREE.Group(); head.position.set(0, 1.0, 0.72); body.add(head);
  head.add(mesh(GEO.sphere, fur, [0, 0, 0], [0.24, 0.22, 0.24]));
  head.add(mesh(GEO.sphere, white, [0, -0.08, 0.17], [0.15, 0.1, 0.11]));
  head.add(mesh(GEO.lowSphere, dark, [0, -0.02, 0.27], [0.05, 0.035, 0.03]));
  for (const sx of [-1, 1]) {
    head.add(mesh(GEO.cone, fur, [sx * 0.15, 0.2, -0.02], [0.07, 0.13, 0.04]));
    head.add(mesh(GEO.cone, M_TOOTH, [sx * 0.06, -0.24, 0.22], [0.03, 0.24, 0.03], [Math.PI, 0, 0]));
  }
  eyes(head, 0.1, 0.06, 0.17, 0.045);
  const tail = new THREE.Group(); tail.position.set(0, 0.9, -0.68); body.add(tail);
  tail.add(new THREE.Mesh(taperTube([[0, 0, 0], [0, 0.15, -0.35], [0, 0.45, -0.5]], 0.07, 0.05, 10, 8), fur));
  root.userData.parts = { body, legs, head, tail, freq: 10, amp: 0.65 };
  return finishModel(root, 1.1);
}

/* --- Feuerechse (Feuerberg): glüht wie Lava --- */
function buildLizard() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(0xffffff, { map: skinTex(0xd8401a, 0x401008, 'spots'), emissive: 0xff4a00, emissiveIntensity: 0.35 });
  const glow = M(0xffd040, { emissive: 0xffa020, emissiveIntensity: 0.9 });
  body.add(mesh(GEO.sphere, skin, [0, 0.3, 0], [0.25, 0.16, 0.6]));
  const legs = [];
  [[0.22, 0.3, 0], [-0.22, 0.3, Math.PI], [0.22, -0.3, Math.PI], [-0.22, -0.3, 0]].forEach(([x, z, ph]) => {
    const p = new THREE.Group(); p.position.set(x, 0.3, z); body.add(p);
    p.add(mesh(GEO.cyl, skin, [Math.sign(x) * 0.12, -0.13, 0], [0.05, 0.32, 0.05], [0, 0, Math.sign(x) * 0.9]));
    legs.push({ p, ph });
  });
  for (let i = 0; i < 6; i++) body.add(mesh(GEO.cone, glow, [0, 0.45 - Math.abs(i - 2.5) * 0.01, 0.4 - i * 0.16], [0.04, 0.14, 0.04]));
  const head = new THREE.Group(); head.position.set(0, 0.32, 0.62); body.add(head);
  head.add(mesh(GEO.sphere, skin, [0, 0, 0.06], [0.17, 0.11, 0.24]));
  eyes(head, 0.11, 0.06, 0.08, 0.045);
  const tail = new THREE.Group(); tail.position.set(0, 0.3, -0.55); body.add(tail);
  tail.add(new THREE.Mesh(taperTube([[0, 0, 0], [0.1, -0.08, -0.5], [-0.05, -0.18, -1.0]], 0.15, 0.03, 12, 8), skin));
  root.userData.parts = { body, legs, head, tail, freq: 15, amp: 0.6 };
  return finishModel(root, 1.2);
}

/* --- Riesenkrabbe (Palmeninsel) --- */
function buildCrab() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shell = M(0xffffff, { map: skinTex(0xd8402a, 0xa82a1a, 'mottled'), roughness: 0.45 }), dark = M(0x8a2018);
  body.add(mesh(GEO.sphere, shell, [0, 0.35, 0], [0.48, 0.2, 0.36]));
  const legs = [];
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(sx * 0.38, 0.32, 0.12 - i * 0.16); body.add(p);
    p.add(mesh(GEO.cyl, dark, [sx * 0.2, -0.12, 0], [0.03, 0.5, 0.03], [0, 0, sx * 1.0]));
    legs.push({ p, ph: (i % 2 ? 0 : Math.PI) + (sx > 0 ? 0 : Math.PI) });
  }
  for (const sx of [-1, 1]) {
    body.add(mesh(GEO.cyl, shell, [sx * 0.42, 0.38, 0.32], [0.05, 0.35, 0.05], [Math.PI / 2, 0, -sx * 0.7]));
    body.add(mesh(GEO.sphere, shell, [sx * 0.58, 0.42, 0.52], [0.18, 0.13, 0.2]));
    body.add(mesh(GEO.cone, dark, [sx * 0.52, 0.42, 0.75], [0.06, 0.24, 0.05], [Math.PI / 2, 0, 0]));
    body.add(mesh(GEO.cone, dark, [sx * 0.66, 0.42, 0.72], [0.05, 0.2, 0.05], [Math.PI / 2, 0, 0]));
    body.add(mesh(GEO.cyl, dark, [sx * 0.12, 0.6, 0.22], [0.025, 0.25, 0.025]));
  }
  eyes(body, 0.12, 0.74, 0.22, 0.06);
  root.userData.parts = { body, legs, freq: 15, amp: 0.45 };
  return finishModel(root, 1.4);
}

/* --- Krokodil (Nebelsumpf) --- */
function buildCroc() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = M(0xffffff, { map: skinTex(0x4a6a32, 0x2a3a1a, 'mottled') }), belly = M(0xc8c08a);
  body.add(mesh(GEO.sphere, skin, [0, 0.3, 0], [0.32, 0.18, 0.75]));
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) body.add(mesh(GEO.cone, skin, [sx * 0.1, 0.46, 0.5 - i * 0.17], [0.04, 0.09, 0.04]));
  const legs = [];
  [[0.3, 0.4, 0], [-0.3, 0.4, Math.PI], [0.3, -0.4, Math.PI], [-0.3, -0.4, 0]].forEach(([x, z, ph]) => {
    const p = new THREE.Group(); p.position.set(x, 0.28, z); body.add(p);
    p.add(mesh(GEO.cyl, skin, [Math.sign(x) * 0.08, -0.12, 0], [0.06, 0.28, 0.06], [0, 0, Math.sign(x) * 0.6]));
    legs.push({ p, ph });
  });
  const head = new THREE.Group(); head.position.set(0, 0.32, 0.72); body.add(head);
  head.add(mesh(GEO.sphere, skin, [0, 0.04, 0.3], [0.18, 0.08, 0.42]));
  for (const sx of [-1, 1]) head.add(mesh(GEO.sphere, skin, [sx * 0.1, 0.13, 0.02], [0.07, 0.06, 0.07]));
  eyes(head, 0.1, 0.16, 0.04, 0.045);
  const jaw = new THREE.Group(); jaw.position.set(0, 0, 0); head.add(jaw);
  jaw.add(mesh(GEO.sphere, belly, [0, -0.04, 0.28], [0.16, 0.05, 0.4]));
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) head.add(mesh(GEO.cone, M_TOOTH, [sx * 0.15, -0.02, 0.1 + i * 0.09], [0.02, 0.06, 0.02], [Math.PI, 0, 0]));
  const tail = new THREE.Group(); tail.position.set(0, 0.3, -0.7); body.add(tail);
  tail.add(new THREE.Mesh(taperTube([[0, 0, 0], [0, -0.04, -0.6], [0, -0.1, -1.3]], 0.2, 0.04, 12, 8), skin));
  root.userData.parts = { body, legs, head, tail, jaw, freq: 12, amp: 0.5 };
  return finishModel(root, 1.3);
}

/* --- Riesenfledermaus (Kristallhöhle) --- */
function buildBat() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = M(0x3a2a48, { roughness: 1 }), wingM = M(0x5a3a6a, { side: THREE.DoubleSide, roughness: 0.8 });
  body.add(mesh(GEO.sphere, fur, [0, 0, 0], [0.24, 0.26, 0.32]));
  const head = new THREE.Group(); head.position.set(0, 0.12, 0.3); body.add(head);
  head.add(mesh(GEO.sphere, fur, [0, 0, 0], 0.17));
  for (const sx of [-1, 1]) { head.add(mesh(GEO.cone, fur, [sx * 0.1, 0.2, -0.02], [0.07, 0.22, 0.04], [0, 0, -sx * 0.3])); head.add(mesh(GEO.cone, M_TOOTH, [sx * 0.04, -0.12, 0.13], [0.015, 0.05, 0.015], [Math.PI, 0, 0])); }
  eyes(head, 0.07, 0.04, 0.12, 0.045);
  const wings = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * 0.18, 0.05, 0); body.add(g);
    const pts = [0, 0, 0.25, sx * 1.6, 0.1, 0.2, sx * 0.5, 0, -0.35, sx * 1.6, 0.1, 0.2, sx * 1.1, 0, -0.4, sx * 0.5, 0, -0.35, sx * 1.6, 0.1, 0.2, sx * 1.7, 0, -0.25, sx * 1.1, 0, -0.4];
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.computeVertexNormals();
    g.add(mesh(geo, wingM)); wings.push({ g, sx });
  }
  root.userData.parts = { ptero: true, body, wings, head };
  return finishModel(root, 1.5);
}

/* --- Animation (Laufen, Schwanzwedeln) --- */
function animateModel(m, dt, move, t) {
  const P = m.userData.parts; if (!P || P.cobra) return;
  P.phase = (P.phase || 0) + dt * (0.35 + move) * P.freq * (move > 0.05 ? 1 : 0);
  for (const L of P.legs) L.p.rotation.x = Math.sin(P.phase + L.ph) * P.amp * move;
  if (P.arms) for (const A of P.arms) A.p.rotation.x = Math.sin(P.phase + A.ph) * 0.6 * move;
  P.body.position.y = Math.abs(Math.sin(P.phase)) * 0.05 * move;
  if (P.tail && !P.tailLock) P.tail.rotation.y = Math.sin(t * 2.2 + P.phase * 0.5) * 0.22;
  if (P.neck) P.neck.rotation.x = Math.sin(t * 1.4) * 0.05 + (P.chomp || 0) * 0.5;
  if (P.jaw) P.jaw.rotation.x = (P.bite || 0) * 0.6;
  if (P.head && P.arms) P.head.rotation.y = Math.sin(t * 0.8) * 0.3;
}
function animateCobra(m, t, move, raise, strike) {
  const P = m.userData.parts, N = P.N;
  const rise = 0.12 + 0.8 * raise, k0 = 6;
  for (let i = 0; i < N; i++) {
    const s = P.segs[i], r = s.userData.r;
    const wig = Math.sin(t * 7 * (0.4 + move) - i * 0.8) * 0.13 * (0.25 + i / N) * (0.4 + move);
    if (i < k0) {
      const f = i / k0;
      s.position.set(wig * f, r + rise * Math.pow(1 - f, 1.4), -f * 0.35 + strike * 0.5 * (1 - f));
    } else s.position.set(wig, r, -0.35 - (i - k0) * 0.13);
  }
  P.head.position.set(0, rise + 0.14, 0.06 + strike * 0.5);
  P.head.rotation.x = -0.15 + strike * 0.3;
  const h = clamp(raise * 1.2, 0.05, 1); P.hood.scale.set(0.3 * h, 0.34 * h, 0.045); P.hood.visible = raise > 0.15;
  P.tongue.visible = Math.sin(t * 9) > 0.3; P.fangs.visible = strike > 0.1;
}
