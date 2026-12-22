// ---------- Presentation: stage, HUD, input, sound ----------
const $ = s => document.querySelector(s), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)'), darkMq = matchMedia('(prefers-color-scheme:dark)');
const TEAM = ['Kubu Merah', 'Kubu Biru'], MODES = {lakon:'Lakon', satu:'1 lawan 1', tim:'2 lawan 2', suntuk:'Semalam suntuk', dua:'Dua pemain'};
const YS = .62;                                       // depth squash on screen
const store = {
  get() { try { return JSON.parse(localStorage.getItem('laga-kelir') || '{}') || {}; } catch { return {}; } },
  set(o) { try { localStorage.setItem('laga-kelir', JSON.stringify({...store.get(), ...o})); } catch {} }
};
const saved = store.get(), okDeck = (d, own) => Array.isArray(d) && (d = [...new Set(d)].filter(k => own.includes(k))).length >= 4 ? byCost(d.slice(0, 12)) : null;
let mode = MODES[saved.mode] ? saved.mode : 'lakon', level = LEVELS[saved.level] ? saved.level : 'mudah';
const done = saved.done && typeof saved.done === 'object' ? saved.done : {};   // story progress: stage -> flowers (1..3)
const owned = () => [...FREE, ...LAKON.flatMap((q, i) => done[i] ? q.unlock : [])], open = i => i === 0 || done[i - 1] > 0;
const basic = own => byCost([...own.filter(k => DECK.includes(k)), ...own.filter(k => !DECK.includes(k))].slice(0, 12));
let lakon = Math.max(0, LAKON.findIndex((q, i) => !done[i])); if (done[11]) lakon = 11;
let deck = okDeck(saved.deck, KINDS) || DECK.slice(), cdeck = okDeck(saved.cdeck, owned()) || basic(owned());
let aj = Array.isArray(saved.aj) && saved.aj.length === 2 && saved.aj.every(k => AJI[k]) && saved.aj[0] !== saved.aj[1] ? saved.aj : ['ngampar', 'rontek'];
// The Javanese day turns at sunset, so after 18:00 tonight already belongs to tomorrow
function tonight() { const d = new Date(), eve = d.getHours() >= 18; if (eve) d.setDate(d.getDate() + 1); const n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1945, 7, 17)) / 864e5); return {p:((n % 5) + 5) % 5, hari:['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.getDay()], malam:eve || d.getHours() < 5}; }
let pas = tonight().p, jim = JIMAT[saved.jim] ? saved.jim : 'akik';
const TEMPAT = {malam:'Ikut malam', kebon:'Kebon pisang', omah:'Rumah kosong', ringin:'Beringin', kubur:'Kuburan', rawa:'Rawa', rimba:'Rimba', setra:'Setra', pesisir:'Pesisir', kawah:'Kawah'};
let tempat = TEMPAT[saved.tempat] ? saved.tempat : 'malam';
const sceneNow = () => mode === 'lakon' ? LAKON[lakon].scene : tempat !== 'malam' ? tempat : ['kebon', 'setra', 'omah', 'kubur', 'ringin'][pas], myDeck = () => mode === 'lakon' ? cdeck : deck;
let G, screen = 'menu', paused = false, speed = 1, acc = 0, last = 0, clock = 0, endT = 0, shake = 0, tintA = 0;
let parts = [], fallen = [], flash = null, cam = 0, camHold = 0, set, sideSet, dark = false, place = 'kebon', W = 0, H = 0, Z = 1, dpr = 1, bg, kayon;
const cv = $('#cv'), ctx = cv.getContext('2d');

// ---------- Sound: a small synthesised pelog gamelan over a night drone ----------
const snd = {on:saved.sound !== false, ac:null, next:0, beat:0, line:[], lastHit:0};
const PELOG = [0, 120, 270, 670, 785].map(c => 247 * 2 ** (c / 1200)), note = n => PELOG[((n % 5) + 5) % 5] * 2 ** Math.floor(n / 5);
function env(g, at, a, peak, d) { g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(peak, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + d); }
function tone(f, at, dur, vol, part = [1, 2.76, 5.4]) { const A = snd.ac; part.forEach((m, i) => { const o = A.createOscillator(), g = A.createGain(), d = dur / (1 + i * .9); o.frequency.value = f * m; o.connect(g); g.connect(snd.out); env(g, at, .004, vol / (1 + i * 1.8), d); o.start(at); o.stop(at + d + .05); }); }
function noise(at, dur, vol, freq, type = 'lowpass') { const A = snd.ac, s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); s.buffer = snd.buf; f.type = type; f.frequency.value = freq; s.connect(f); f.connect(g); g.connect(snd.out); env(g, at, .005, vol, dur); s.start(at, Math.random()); s.stop(at + dur + .05); }
function slide(f0, f1, at, dur, vol, type = 'sine', cut = 4000) { const A = snd.ac, o = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter(); o.type = type; f.frequency.value = cut; o.connect(f); f.connect(g); g.connect(snd.out); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); env(g, at, .012, vol, dur); o.start(at); o.stop(at + dur + .06); }
const drum = (at, f, vol) => slide(f * 1.7, f, at, .2, vol), gong = (at, v = .34) => tone(62, at, 4.6, v, [1, 1.51, 2.02, 2.7]);
const laugh = (at, v = .16) => { for (let i = 0; i < 7; i++) slide(980 - i * 45, 720 - i * 40, at + i * .1 + i * i * .004, .08, v * (1 - i * .09), 'triangle'); };
const growl = (at, f = 70, v = .42) => { slide(f, f * .62, at, .7, v, 'sawtooth', 260); slide(f * 1.02, f * .6, at, .7, v * .7, 'square', 200); };
const rooster = at => [[520, 760, .16], [780, 900, .2], [900, 1020, .5], [980, 620, .45]].reduce((t, [a, b, d]) => { slide(a, b, t, d, .24, 'sawtooth', 2200); return t + d * .95; }, at);
function wake() {
  if (!snd.on) return;
  try {
    if (!snd.ac) {
      const A = snd.ac = new (window.AudioContext || window.webkitAudioContext)(); snd.out = A.createGain(); snd.out.gain.value = .5;
      const lim = A.createDynamicsCompressor(); snd.out.connect(lim); lim.connect(A.destination);
      snd.buf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = snd.buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // night bed: wind through leaves and two slightly detuned low reeds
      const w = A.createBufferSource(), wf = A.createBiquadFilter(), wg = A.createGain(), lfo = A.createOscillator(), lg = A.createGain(); w.buffer = snd.buf; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = .7; wg.gain.value = .035; lfo.frequency.value = .09; lg.gain.value = .022; lfo.connect(lg); lg.connect(wg.gain); w.connect(wf); wf.connect(wg); wg.connect(snd.out); w.start(); lfo.start();
      for (const f of [61.7, 62.3, 92.4]) { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.value = .035; o.connect(g); g.connect(snd.out); o.start(); }
    }
    if (snd.ac.state !== 'running') snd.ac.resume().catch(() => {});
  } catch { snd.on = false; }
}
function music() {
  if (!snd.ac || !snd.on || snd.ac.state !== 'running') return;
  const A = snd.ac, quiet = screen !== 'play' || paused;
  if (snd.next < A.currentTime) snd.next = A.currentTime + .06;
  while (snd.next < A.currentTime + .3) {
    const b = snd.beat % 16, at = snd.next, len = quiet ? .66 : [.48, .4, .33][pathetOf(G)];
    if (b === 0) { let n = 2 + Math.floor(Math.random() * 3); snd.line = Array.from({length:16}, () => n = Math.max(0, Math.min(8, n + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]))); gong(at, quiet ? .16 : .24); }
    if (b % 8 === 5) for (let i = 0; i < 4; i++) slide(4300, 4200, at + i * .05, .03, .012);   // cricket
    const n = snd.line[b] || 0, nx = snd.line[(b + 1) % 16] || 0, v = quiet ? .05 : .08;
    tone(note(n), at, 1, v); if (b % 4 === 3) tone(note(n) * .5, at, 1.9, v * 1.3);
    if (!quiet) { tone(note(nx + 5), at + len / 2, .35, .03); if (b % 2) tone(note(n + 5), at + len * .25, .3, .022); if ([0, 3, 6, 8, 10, 14].includes(b)) drum(at, b % 8 ? 120 : 76, .22); if (b % 4 === 1) drum(at + len / 2, 170, .1); }
    snd.beat++; snd.next += len;
  }
}
setInterval(music, 110);
const sfx = (k, o = {}) => {
  if (!snd.ac || !snd.on || snd.ac.state !== 'running') return; const t = snd.ac.currentTime;
  if (k === 'spawn') { tone(note(4 + KINDS.indexOf(o.k) % 6), t, .4, .1); if (o.k === 'kunti' || o.k === 'sundel') laugh(t + .05); else if (['gender', 'ijo', 'begu', 'parakang', 'cindaku', 'gerasi', 'banyu', 'celuluk'].includes(o.k)) growl(t + .03, {cindaku:110, banyu:90, celuluk:120}[o.k] || 68); else if (o.k === 'aul') slide(300, 620, t + .05, .7, .16, 'triangle'); else if (o.k === 'ahool') slide(520, 1300, t + .05, .4, .12, 'triangle'); else if (o.k === 'ular') noise(t + .04, .5, .16, 5200, 'highpass'); else if (o.k === 'glundung') for (let i = 0; i < 5; i++) drum(t + i * .09, 110 - i * 8, .2); else if (o.k === 'pocong') { drum(t + .05, 70, .3); drum(t + .3, 70, .24); } else if (o.k === 'andong') for (let i = 0; i < 4; i++) tone(1650, t + i * .16, .5, .05, [1, 2.4]); else if (o.k === 'babi') growl(t, 150, .12); }
  else if (k === 'hit') { if (t - snd.lastHit > .07) { snd.lastHit = t; noise(t, .05, .09, 2600, 'bandpass'); } }
  else if (k === 'boom') { noise(t, .4, .4, 700); drum(t, 55, .4); }
  else if (k === 'up') [5, 7, 9].forEach((n, i) => tone(note(n), t + i * .08, .5, .12));
  else if (k === 'aji') { gong(t, .45); if (o.k === 'ngampar') { noise(t, .7, .3, 900); growl(t, 90, .25); } else if (o.k === 'sirep') slide(700, 220, t, 1.2, .1); else if (o.k === 'pelet') laugh(t + .1, .12); else if (o.k === 'teluh' || o.k === 'kesurupan') slide(160, 480, t, .8, .12, 'sawtooth', 900); else [5, 8, 10].forEach((n, i) => tone(note(n), t + i * .1, 1, .12)); }
  else if (k === 'lolong') { slide(280, 640, t, .5, .16, 'triangle'); slide(640, 420, t + .5, .6, .13, 'triangle'); }
  else if (k === 'takut') laugh(t, .13);
  else if (k === 'bos') { gong(t, .6); growl(t + .1, 52, .34); growl(t + .7, 46, .3); }
  else if (k === 'subuh') rooster(t);
  else if (k === 'no') drum(t, 90, .2);
  else if (k === 'win') [5, 6, 8, 10].forEach((n, i) => tone(note(n), t + i * .16, 1.2, .16));
  else if (k === 'lose') [7, 5, 4, 2].forEach((n, i) => tone(note(n), t + i * .24, 1.4, .13));
};

// ---------- Stage painting ----------
function themeDark() { const s = root.dataset.side, t = root.dataset.theme; return s ? s === 'bayangan' : t ? t === 'dark' : darkMq.matches; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const KAYON = 'M-24 0L24 0L27-14C54-22 62-54 53-84C46-114 17-140 0-198C-17-140-46-114-53-84C-62-54-54-22-27-14Z';
function paintKayon(side, res) {
  const c0 = mk(140 * res, 215 * res), c = c0.getContext('2d'), pal = PAL[dark ? 'dark' : 'light'], T = pal.team[side], body = pth(KAYON);
  c.scale(res, res); c.translate(70, 206); c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = pal.o; c.lineWidth = 9; c.stroke(body); c.strokeStyle = pal.g; c.lineWidth = 6.5; c.stroke(body);
  const gr = c.createLinearGradient(0, -198, 0, 0); gr.addColorStop(0, T[2]); gr.addColorStop(.45, T[0]); gr.addColorStop(1, T[1]); c.fillStyle = gr; c.fill(body);
  c.save(); c.setLineDash([0, 8]); c.strokeStyle = dark ? '#2a1006' : '#fff6df'; c.lineWidth = 3.2; c.stroke(body); c.restore();
  c.save(); c.translate(0, -8); c.scale(.84, .86); c.strokeStyle = pal.g; c.lineWidth = 1.6; c.stroke(body); c.restore();
  // tree of life: trunk, mirrored curling branches, leaves, fruit
  for (const m of [1, -1]) { c.save(); c.scale(m, 1); c.strokeStyle = pal.g; c.fillStyle = pal.g;
    for (let i = 0; i < 6; i++) { const y = -68 - i * 17, w = [33, 34, 29, 21, 13, 7][i]; c.lineWidth = 2.6 - i * .25; c.beginPath(); c.moveTo(1, y); c.bezierCurveTo(w * .4, y - 2, w * .9, y - 1, w, y - 11); c.bezierCurveTo(w, y - 19, w * .62, y - 18, w * .66, y - 11); c.stroke();
      c.beginPath(); c.arc(w * .68, y - 10, 2.2, 0, 7); c.fill(); if (i < 4) { c.beginPath(); c.ellipse(w * .5, y + 3.500, 4.500, 1.900, -.4, 0, 7); c.fill(); } }
    c.restore(); }
  c.fillStyle = pal.l; c.strokeStyle = pal.o; c.lineWidth = .8; for (const d of ['M-5-50C-3-90-2-130 0-176C2-130 3-90 5-50Z']) { c.fill(pth(d)); c.stroke(pth(d)); }
  // tiered gate at the foot
  for (const [k, d] of [['g', 'M-30-8L30-8L30-3L-30-3Z'], ['w', 'M-22-38L22-38L24-8L-24-8Z'], ['l', 'M-8-32L8-32L8-8L-8-8Z'], ['T', 'M-32-36L0-58L32-36C22-40-22-40-32-36Z'], ['g', 'M-19-50L0-66L19-50C12-53-12-53-19-50Z'], ['T', 'M-3-64L0-74L3-64Z']]) { c.fillStyle = ink(pal, side, k); c.fill(pth(d)); c.stroke(pth(d)); }
  c.strokeStyle = pal.g; c.lineWidth = 1.2; c.stroke(pth('M0-32L0-8M-16-32L-16-12M16-32L16-12'));
  c.strokeStyle = pal.o; c.lineWidth = .9;                // kala, the guardian face above the gate
  for (const [k, d] of [['g', 'M-20-92C-26-112-10-112-8-106C-4-116 4-116 8-106C10-112 26-112 20-92C22-78 12-70 0-70C-12-70-22-78-20-92Z'], ['w', ci(-8.5, -93, 5.6) + ci(8.5, -93, 5.6)], ['o', ci(-8, -92.5, 2.5) + ci(8, -92.5, 2.5)], ['r', 'M-13-83C-6-80 6-80 13-83C11-74 6-72 0-72C-6-72-11-74-13-83Z'], ['w', 'M-11-83L-8.500-75L-6-82ZM6-82L8.500-75L11-83ZM-3-81.500L-1.500-77L0-81.500ZM0-81.500L1.500-77L3-81.500Z'], ['T', 'M-3-89L3-89L4-84L-4-84Z']]) { c.fillStyle = ink(pal, side, k); c.fill(pth(d)); c.stroke(pth(d)); }
  return c0;
}
// The sky is one screen wide and stays put; the land is painted per 1200-wide stretch of the lane,
// every other stretch mirrored so the joins match and the long road does not look copied.
let land = [];
function paintStage() {
  place = G && screen === 'play' ? place : sceneNow();
  const vw = W / Z, vh = H / Z, gy = vh - DEPTH * YS - 30, res = Z * dpr, s = SC[place], q = dark ? s.D : s.L, cx = vw / 2;
  const A = dark ? mix(q[1], q[2], .62) : q[3], B = dark ? mix(q[2], q[3], .5) : q[4], K = dark ? mix(q[2], q[3], .9) : mix(q[4], '#000000', .22), lit = dark ? '#ffe9a0' : '#fff3b8';
  const c0 = mk(vw * res, vh * res), c = c0.getContext('2d'), r = seeded(77); c.scale(res, res);
  let g = c.createRadialGradient(cx, gy * .3, 20, cx, gy * .55, Math.max(740, vw * .62));
  (dark ? [[0, q[0]], [.28, q[1]], [.66, q[2]], [1, q[3]]] : [[0, q[0]], [.5, q[1]], [1, q[2]]]).forEach(e => g.addColorStop(...e)); c.fillStyle = g; c.fillRect(0, 0, vw, vh);
  // the moon, and curling cloud bands in the spirit of coastal batik
  const mx = vw * .76, my = Math.max(64, gy * .26);
  c.fillStyle = dark ? mix(q[0], '#ffffff', .45) : mix(q[2], '#ffffff', .72); c.beginPath(); c.arc(mx, my, 34, 0, 7); c.fill(); c.strokeStyle = dark ? mix(q[0], q[1], .5) : q[4]; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.arc(mx, my, 41, 0, 7); c.stroke();
  c.lineWidth = 2; c.strokeStyle = dark ? mix(q[1], q[2], .55) : q[3];
  for (let i = 0; i < Math.ceil(vw / 150); i++) { const x = 80 + i * 150 + r() * 50, y = 44 + r() * gy * .34; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x, y, 18 - k * 5, Math.PI, 0); c.arc(x + 24 - k * 2, y, 12 - k * 3.5, Math.PI, 0); c.arc(x - 23 + k * 2, y, 10 - k * 3, Math.PI, 0); c.stroke(); } }
  // poleng: the black and white cloth tied around guarded places
  for (let y = 0; y < 2; y++) for (let x = 0; x < vw / 9; x++) { c.fillStyle = (x + y) % 2 ? (dark ? '#0d0508' : '#1c1016') : dark ? '#b98f56' : '#fffaf0'; c.fillRect(x * 9, y * 8, 9.5, 8.5); }
  c.fillStyle = dark ? '#c98227' : '#f2c12e'; c.fillRect(0, 16, vw, 2.5);
  land = [];
  for (let i = 0; i < LANE; i++) {
    const c1 = mk(SEG * res, vh * res), d = c1.getContext('2d'), rr = seeded(77 + i * 31); d.scale(res, res); if (i % 2) { d.translate(SEG, 0); d.scale(-1, 1); }
    paintDeco(d, place, gy, A, B, K, lit, seeded(1300 + place.length * 71 + i * 977), i);
    // gedebog: the banana trunk that holds every puppet
    g = d.createLinearGradient(0, gy - 8, 0, vh); const lush = place === 'kebon' || place === 'rimba';
    (dark ? [[0, mix(q[1], '#ffffff', .12)], [.1, mix(q[1], q[2], .55)], [.6, mix(q[2], q[3], .3)], [1, q[3]]] : lush ? [[0, '#dbe8a0'], [.1, '#a9c963'], [.6, '#7fae48'], [1, '#3f7433']] : [[0, mix('#dbe8a0', q[2], .35)], [.1, mix('#a9c963', q[4], .45)], [.6, mix('#7fa650', q[4], .4)], [1, mix('#3d6434', q[4], .12)]]).forEach(e => g.addColorStop(...e)); d.fillStyle = g; d.fillRect(-1, gy - 8, SEG + 2, vh);
    d.strokeStyle = dark ? 'rgba(10,4,2,.3)' : 'rgba(40,66,36,.28)'; d.lineWidth = 1;
    for (let k = 0; k < 90; k++) { const x = rr() * (SEG - 60), y = gy + 2 + rr() * (vh - gy), w = 40 + rr() * Math.min(160, SEG - x); d.beginPath(); d.moveTo(x, y); d.quadraticCurveTo(x + w / 2, y + 2, x + w, y); d.stroke(); }
    land.push(c1);
  }
  bg = c0;
}
function rebuild() {
  dark = themeDark(); const r = cv.parentElement.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = Math.max(200, r.width); H = Math.max(120, r.height);
  cv.width = W * dpr; cv.height = H * dpr; Z = W / SEG; if (H / Z > 580) Z = H / 400;
  set = bakeAll(dark, Math.max(1.2, Z * dpr)); kayon = [0, 1].map(s => paintKayon(s, Math.max(1.2, Z * dpr))); paintStage(); paintCards();
}
function paintCards() {
  if (!set) return;                                  // figures are not baked yet; rebuild() calls this again
  document.querySelectorAll('canvas[data-k]').forEach(q => {
    const k = q.dataset.k, s = +q.dataset.s, w = q.clientWidth || 56, h = q.clientHeight || 52, B = BOX[k] || [-40, -100, 80, 106], reach = {wewe:26, begu:34, gender:20, ijo:16, banyu:20, celuluk:26, gerasi:44}[k] || 0, back = k === 'ahool' ? 44 : 0; q.width = w * 2; q.height = h * 2;
    const c = q.getContext('2d'), z = Math.min(w / (B[2] + reach - 8), h / (B[3] - 4), 1.15) * (back ? .72 : 1); c.scale(2, 2); c.translate(w / 2, h - 2); c.scale(s ? -z : z, z); c.translate(-(B[0] + (B[2] + reach) / 2), -(B[1] + B[3]) + 2 + (ART[k].float || 0)); drawPuppet(c, sideBake()[s], k, {t:.35, ph:0});
  });
}
const sideBake = () => sideSet && sideSet.dark === dark ? sideSet : (sideSet = Object.assign(bakeAll(dark, 2), {dark}));

// ---------- Effects ----------
const fx = (x, y, n, col, sp = 70, up = 40) => { if (calm.matches) n = Math.min(n, 2); for (let i = 0; i < n && parts.length < 380; i++) { const a = Math.random() * 6.28, v = sp * (.3 + Math.random()); parts.push({x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v * .7 - up, t:0, T:.3 + Math.random() * .35, c:col, r:1.4 + Math.random() * 2.2}); } };
const ring = (x, y, r, col, T = .4) => parts.push({ring:r, x, y, t:0, T, c:col});
const word = (x, y, s, col) => { if (parts.length < 380) parts.push({word:s, x, y, vx:0, vy:-34, t:0, T:.8, c:col}); };
const sy = y => H / Z - DEPTH * YS - 30 + y * YS;
const beam = (x0, y0, x, y, c) => parts.push({line:[x0, y0], x, y, t:0, T:.35, c});
function digest() {
  const quiet = G.mode === 'demo', P = PAL[dark ? 'dark' : 'light'], mine = e => G.mode === 'dua' || e.s === 0, violet = dark ? '#d9a0ff' : '#7d3fb0', pale = dark ? '#fff3cf' : '#ffffff';
  for (const e of G.ev) {
    const y = e.y != null ? sy(e.y) : 0;
    if (e.e === 'hit') {
      if (e.k === 'api') { ring(e.x, y - 18, 58, '#ff8a1f'); fx(e.x, y - 18, 16, '#ffc23d', 170, 60); shake = Math.min(7, shake + 3); if (!quiet) sfx('boom'); }
      else if (e.k === 'leak') { ring(e.x, y - 24, 42, '#ff9a2f', .3); fx(e.x, y - 24, 8, '#ff8a1f', 110, 30); if (!quiet) sfx('hit'); }
      else if (U[e.k].r > 18 || e.k === 'begu') { ring(e.x, y - 4, 44, P.g, .3); fx(e.x, y - 6, 8, P.l, 120, 50); shake = Math.min(7, shake + 2); if (!quiet) sfx('hit'); }
      else if (e.k === 'santet' || e.k === 'suanggi' || e.k === 'kunti') fx(e.x, y - 36, 3, violet, 60, 20);
      else { fx(e.x, y - 34, 2, U[e.k].leech ? P.r : P.g, 70, 20); if (!quiet) sfx('hit'); }
    } else if (e.e === 'die') { if (fallen.length < 60) fallen.push({...e, t:0, rot:(Math.random() < .5 ? -1 : 1) * (1 + Math.random())}); fx(e.x, y - 30, 4, P.team[e.s][0], 80, 50); if (e.boss) { shake = 12; fx(e.x, y - 70, 40, P.g, 200, 80); if (!quiet) { sfx('boom'); say('Sang penunggu roboh.', 3); } } }
    else if (e.e === 'heal') { word(e.x, y - 70, '+', dark ? '#24401a' : '#1f8a4c'); fx(e.x, y - 30, 3, dark ? '#fff0c0' : '#8a8f86', 24, 46); }
    else if (e.e === 'steal') (e.n > 1 || Math.random() < .3) && word(e.x, y - 50, '+' + e.n, dark ? '#4a1c04' : '#a86c00');
    else if (e.e === 'spawn') { if (!quiet && mine(e)) sfx('spawn', e); }
    else if (e.e === 'up') { if (!quiet && mine(e)) sfx('up'); }
    else if (e.e === 'rise') { ring(e.x, y - 30, 34, pale, .5); fx(e.x, y - 20, 8, pale, 50, 60); }
    else if (e.e === 'luput') word(e.x, y - 80, 'luput', dark ? '#3a1408' : '#6a5a64');
    else if (e.e === 'panggil') { ring(e.x, y - 20, 24, pale, .4); fx(e.x, y - 16, 5, pale, 40, 40); }
    else if (e.e === 'kutuk') { ring(e.x, y - 34, 30, violet, .5); fx(e.x, y - 30, 8, violet, 60, 50); }
    else if (e.e === 'culik') { beam(e.fx, sy(e.fy) - 60, e.x, y - 34, P.h); fx(e.x, y - 30, 8, P.v, 80, 40); }
    else if (e.e === 'rasuk') { ring(e.x, y - 34, 38, violet, .55); fx(e.x, y - 50, 10, violet, 60, 60); }
    else if (e.e === 'sadar') fx(e.x, y - 50, 5, pale, 50, 50);
    else if (e.e === 'lahap') word(e.x, y - 60, 'nyam', dark ? '#3a1408' : '#8a4a12');
    else if (e.e === 'lolong') { ring(e.x, y - 60, 130, P.F, .6); ring(e.x, y - 60, 80, P.g, .45); if (!quiet) sfx('lolong'); }
    else if (e.e === 'takut') { ring(e.x, y - 50, 115, violet, .55); fx(e.x, y - 70, 8, violet, 120, 20); if (!quiet) sfx('takut'); }
    else if (e.e === 'gulung') { ring(e.x, y - 30, 30, P.l, .4); fx(e.x, y - 24, 6, P.g, 60, 30); }
    else if (e.e === 'aji') {
      const col = {ngampar:P.g, sekilan:P.g, rontek:pale, teluh:violet, sirep:dark ? '#9fc4ff' : '#4a7fd0', pelet:dark ? '#ff9ab0' : '#e0487a', kesurupan:'#ff5a2a', halimun:dark ? '#cfe6dc' : '#8fb0a6', kemenyan:pale, sajen:P.g}[e.k];
      if (e.k === 'ngampar') { for (let i = 0; i < 3; i++) ring(e.x, sy(60) - 60, 180 + i * 110, i % 2 ? P.team[e.s][0] : P.g, .55 + i * .12); shake = 9; } else { flash = {c:col, t:0, T:.7}; ring(e.x, sy(60) - 90, 120, col, .7); }
      if (!quiet) { sfx('aji', e); if (!mine(e) || G.mode === 'dua') say(`${G.mode === 'dua' ? 'Pemain ' + (e.s + 1) : 'Lawan'} merapal ${AJI[e.k].n}.`, 2.4); else if (e.s === 0) say(`${AJI[e.k].n}: ${AJI[e.k].note}`, 2.4); }
    }
    else if (e.e === 'nyala') { for (let i = 0; i < 3; i++) ring(e.x, sy(60) - 60, 260 + i * 130, i % 2 ? '#ff8a1f' : P.g, .7 + i * .12); fx(e.x, sy(60) - 100, 40, '#ff9a2f', 220, 90); shake = 11; if (!quiet) { sfx('aji', {k:'ngampar'}); say('Gunungan lawan menyala lagi dan menghempaskan pasukanmu. Bertahan sampai subuh.', 4); } }
    else if (e.e === 'jam') { if (!quiet) say(`Jam ${jamOf(G.t)}. Gelombang arwah baru datang.`, 2.6); }
    else if (e.e === 'bos') { flash = {c:'#5a0d12', t:0, T:1}; shake = 10; if (!quiet) { sfx('bos'); say(`${e.n} keluar dari gunungan.`, 4); } }
    else if (e.e === 'subuh') { flash = {c:'#ffd9a0', t:0, T:2.4}; if (!quiet) sfx('subuh'); for (const u of G.units) if (u.s) { u.hp = 0; G.ev.length < 200 && fx(u.x, sy(u.y) - 30, 6, pale, 60, 70); } }
    else if (e.e === 'fall') { shake = 12; fx(G.base[e.s].x, sy(60) - 90, 46, P.g, 220, 80); if (!quiet) sfx('boom'); }
  }
  G.ev.length = 0;
}
const jamOf = t => { const m = 18 * 60 + Math.floor(Math.min(1, t / DAWN) * 660); return String(Math.floor(m / 60) % 24).padStart(2, '0') + '.' + String(m % 60 - m % 5 % 60).padStart(2, '0'); };

// ---------- Frame ----------
function bar(x, y, w, f, col) { ctx.fillStyle = dark ? '#1a0a05' : '#26130d'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = col; ctx.fillRect(x - w / 2, y, w * Math.max(0, f), 3); }
function drawBase(b, t) {
  const gy = sy(b.y), f = b.hp / b.m, P = PAL[dark ? 'dark' : 'light']; ctx.save(); ctx.translate(b.x, gy + 10);
  if (b.hp <= 0) { const q = Math.min(1, endT / 1.3); ctx.rotate((b.s ? 1 : -1) * q * q * 1.15); ctx.translate(0, q * q * 46); ctx.globalAlpha = 1 - Math.max(0, q - .7) * 2; }
  else if (!calm.matches) ctx.rotate(Math.sin(t * .9 + b.s * 2) * .012 + (b.f > 0 ? Math.sin(t * 70) * .012 : 0));
  ctx.strokeStyle = dark ? '#2a1006' : '#4a2a14'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 22); ctx.stroke();
  ctx.save(); if (b.s) ctx.scale(-1, 1); ctx.drawImage(kayon[b.s], -70, -206, 140, 215); ctx.restore();
  if (f < .995) {                                     // the leaf burns from its tip down as health drops
    const y = -204 + 190 * (1 - f); ctx.save(); ctx.clip(pth(KAYON)); ctx.fillStyle = dark ? 'rgba(16,5,2,.86)' : 'rgba(44,24,18,.86)'; ctx.beginPath(); ctx.moveTo(-70, -210); ctx.lineTo(70, -210);
    for (let x = 70; x >= -70; x -= 10) ctx.lineTo(x, y + Math.sin(x * .33 + t * 5) * 4 + (x / 10 % 2 ? 5 : -3)); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#ff7a1a'; ctx.stroke(); ctx.lineWidth = 1.4; ctx.strokeStyle = P.F; ctx.stroke(); ctx.restore();
    if (!calm.matches && f < .6 && f > 0 && Math.random() < .25) parts.push({x:b.x + (Math.random() - .5) * 60, y:gy + 10 + y + 10, vx:(Math.random() - .5) * 14, vy:-34, t:0, T:.9, c:'#ff9a2f', r:2});
  }
  ctx.restore();
}
let mist = null, lite = false, slowT = 0, seen = 0;   // lite: drop puppet rotations when a big crowd makes frames slow
function fog(t, front) {                              // slow incense smoke behind and in front of the crowd
  if (!mist || mist.dark !== dark) { mist = mk(256, 64); mist.dark = dark; const c = mist.getContext('2d'), g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, dark ? 'rgba(255,236,196,.34)' : 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,245,225,0)'); c.scale(1, .25); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  const s = calm.matches ? 0 : t; for (let i = 0; i < 3; i++) { const w = 520 + i * 90, P = 1150 + i * 230, o = ((s * (9 + i * 5) * (front ? -1 : 1) + i * 470 + front * 220) % P + P) % P, y = sy(front ? 66 + i * 18 : -34 + i * 10); ctx.globalAlpha = front ? .55 : .8; for (let x = Math.floor((cam - w - o) / P) * P + o; x < cam + W / Z; x += P) ctx.drawImage(mist, x, y, w, 66); } ctx.globalAlpha = 1;
}
function draw(t, al) {
  const vw = W / Z, vh = H / Z, P = PAL[dark ? 'dark' : 'light'];
  let sx = 0, syy = 0; if (shake > .2 && !calm.matches) { sx = (Math.random() - .5) * shake; syy = (Math.random() - .5) * shake * .6; }
  ctx.setTransform(Z * dpr, 0, 0, Z * dpr, sx * Z * dpr, syy * Z * dpr); ctx.drawImage(bg, 0, 0, vw, vh);
  ctx.setTransform(Z * dpr, 0, 0, Z * dpr, (-cam + sx) * Z * dpr, syy * Z * dpr);
  land.forEach((L, i) => { const x0 = i * SEG; if (x0 < cam + vw + 2 && x0 + SEG > cam - 2) ctx.drawImage(L, x0 - .5, 0, SEG + 1, vh); });
  const cx = cam + vw / 2;
  // the night moves on: each pathet stains the cloth a little
  const ph = pathetOf(G), Q = SC[place].D, glow = dark ? mix(Q[0], '#ffffff', .4) : '#ffd65c', rg = rgb(glow); tintA += ((ph ? 1 : 0) - tintA) * .02; if (tintA > .01) { ctx.fillStyle = ph === 2 ? `rgba(226,70,60,${(dark ? .16 : .13) * tintA})` : `rgba(40,70,170,${(dark ? .2 : .12) * tintA})`; ctx.fillRect(cam, 18.5, vw, vh - DEPTH * YS - 56.5); }
  const fl = calm.matches ? 1 : 1 + Math.sin(t * 11) * .03 + Math.sin(t * 7.3) * .04, gl = ctx.createRadialGradient(cx, 62, 6, cx, 62, 260 * fl);
  gl.addColorStop(0, `rgba(${rg},${dark ? .8 : .55})`); gl.addColorStop(1, `rgba(${rg},0)`); ctx.fillStyle = gl; ctx.fillRect(cx - 300, 18, 600, 330);
  if (!dark) {                                        // the blencong lamp hangs only on the dalang's side
    ctx.save(); ctx.translate(cx, 16); ctx.scale(.82, .82); ctx.rotate(calm.matches ? 0 : Math.sin(t * .8) * .03); ctx.lineWidth = 1.6; ctx.strokeStyle = '#7a5212'; ctx.stroke(pth('M-16 40L0 0L16 40')); ctx.lineWidth = .9; ctx.strokeStyle = P.o; ctx.fillStyle = '#c9922c';
    for (const d of ['M-18 42C-40 30-50 34-62 24C-58 44-44 54-22 56Z', 'M18 42C40 30 50 34 62 24C58 44 44 54 22 56Z', 'M-26 40L26 40C26 58 12 66 0 66C-12 66-26 58-26 40Z']) { ctx.fill(pth(d)); ctx.stroke(pth(d)); }
    ctx.fillStyle = '#f2c230'; ctx.fillRect(-28, 37, 56, 6); ctx.strokeRect(-28, 37, 56, 6); ctx.translate(0, 66); ctx.scale(1, fl); ctx.fillStyle = '#ff8a1f'; ctx.fill(pth('M-8-4C-9 8-3 10-2 22C4 14 10 8 8-4Z')); ctx.fillStyle = '#ffe27a'; ctx.fill(pth('M-4-4C-5 4-1 6 0 13C3 7 5 4 4-4Z')); ctx.restore();
  }
  for (const b of G.base) drawBase(b, t);
  for (const f of fallen) { const q = f.t / .55, y = sy(f.y); ctx.save(); ctx.globalAlpha = 1 - q * q; ctx.translate(f.x, y + q * 16 - Math.sin(q * 3.14) * 18); ctx.rotate(f.rot * q); ctx.scale(f.s ? -(f.g || 1) : f.g || 1, f.g || 1); drawPuppet(ctx, set[f.s], f.k, {t, ph:0}); ctx.restore(); }
  const us = G.units.slice().sort((a, b) => (U[a.k].fly ? 999 : a.y) - (U[b.k].fly ? 999 : b.y));
  fog(t, 0);
  // shadows and rods for every visible figure go out in three batched paths, then the puppets on top
  const vis = [], shade = new Path2D(), rod = [new Path2D(), new Path2D()];
  for (const u of us) {
    const x = u.px + (u.x - u.px) * al; if (x < cam - 130 || x > cam + vw + 130) continue;
    const pop = Math.min(1, u.age / .3), y = sy(u.py + (u.y - u.py) * al) + (1 - pop) * (1 - pop) * 60, R = U[u.k].r * u.g, fl = ART[u.k].float;
    shade.moveTo(x + R * 1.25, y + 1); shade.ellipse(x, y + 1, R * 1.25, R * .3, 0, 0, 7);
    const q = rod[R > 18 ? 1 : 0]; q.moveTo(x, y + (fl ? -fl - 14 : -20)); q.lineTo(x, y + 13); vis.push([u, x, y]);
  }
  ctx.fillStyle = dark ? 'rgba(12,4,2,.32)' : 'rgba(30,40,20,.25)'; ctx.fill(shade);
  ctx.strokeStyle = dark ? '#1c0a05' : '#e6d6a8'; ctx.lineWidth = 1.8; ctx.stroke(rod[0]); ctx.lineWidth = 3; ctx.stroke(rod[1]);
  seen = vis.length;
  for (const [u, x, y] of vis) {
    const d = U[u.k], g = u.g, R = d.r * g, p = G.players[u.o];
    ctx.save(); ctx.translate(x, y);
    if (u.boss) { ctx.strokeStyle = P.g; ctx.lineWidth = 2.5; ctx.setLineDash([6, 7]); ctx.lineDashOffset = -t * 18; ctx.beginPath(); ctx.ellipse(0, 1, R * 1.7, R * .5, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (u.sl > 0) { ctx.strokeStyle = dark ? '#cfe0ff' : '#5a86c8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.5, R * .42, 0, t * 5, t * 5 + 4.2); ctx.stroke(); }
    const veil = p && G.players.some(o => o.s === u.s && o.veil > 0), hasty = u.hs > 0 || G.players.some(o => o.s === u.s && o.haste > 0); if (u.hid > 0 || veil) ctx.globalAlpha = u.s && G.mode !== 'dua' ? (veil ? .3 : .13) : .42;
    if (hasty) { ctx.strokeStyle = dark ? '#ff8a50' : '#e2501e'; ctx.lineWidth = 1.8; ctx.globalAlpha *= .8; for (let i = 0; i < 3; i++) { const q = (t * 2.2 + i * .33) % 1, X = (u.s ? 1 : -1) * (R + 4 + q * 14), Y = -14 - i * 15 * g; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + (u.s ? 11 : -11), Y); ctx.stroke(); } ctx.globalAlpha /= .8; }
    ctx.save(); ctx.scale(u.s ? -g : g, g); if (u.fr > 0) ctx.scale(-1, 1); drawPuppet(ctx, set[u.s], u.k, {a:u.a, t, ph:u.ph, mv:u.mv, hit:u.f > 0, lite}); ctx.restore(); ctx.globalAlpha = 1;
    if (u.wrap > 0) { ctx.fillStyle = P.l; ctx.strokeStyle = P.g; ctx.lineWidth = 1.4; const h = Math.min(46, ART[u.k].h * .5) * g; ctx.beginPath(); ctx.roundRect(-R * 1.15, -h - 6, R * 2.3, h, 6); ctx.fill(); ctx.stroke(); for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-R * 1.1, -6 - h * i / 4); ctx.lineTo(R * 1.1, -10 - h * i / 4); ctx.stroke(); } }
    if (d.taunt) { ctx.strokeStyle = P.g; ctx.globalAlpha = .5; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 1, R * 2 + Math.sin(t * 4) * 3, R * .6, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    const top = -(ART[u.k].h * g + (ART[u.k].float || 0)) - (u.boss ? 22 : 7); if (u.hp < u.m * .98 || u.boss) bar(0, top, u.boss ? 64 : Math.max(16, R * 1.9), u.hp / u.m, P.team[u.s][dark ? 2 : 0]);
    if (u.boss) { ctx.fillStyle = dark ? '#1a0a05' : '#2a0c18'; ctx.font = '400 15px Rakkas,Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText(G.boss ? G.boss.n : '', 0, top - 8); }
    if (u.dt > 0) { ctx.fillStyle = dark ? '#c98cf0' : '#7d3fb0'; for (let i = 0; i < 2; i++) { const q = (t * 1.1 + i * .5 + u.ph) % 1; ctx.globalAlpha = 1 - q; ctx.beginPath(); ctx.arc(Math.sin(u.ph + i * 3) * R * .7, top * (.35 + q * .6), 3.2 - q * 2, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    if (u.fr > 0) { ctx.fillStyle = dark ? '#1a0a05' : '#4a2a6a'; ctx.font = '800 17px "Alegreya Sans",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', Math.sin(t * 30) * 2, top - 2); }
    if (u.ps > 0) { ctx.strokeStyle = dark ? '#e7b8ff' : '#8b3fc0'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(0, top - 2, 10, 3.6, Math.sin(t * 3) * .2, 0, 7); ctx.stroke(); }
    if (p && p.ward > 0) { ctx.strokeStyle = dark ? '#ffe9b0' : '#d99a00'; ctx.globalAlpha = .55 + Math.sin(t * 8 + u.ph) * .25; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, top * .48, R * 1.5 + 5, -top * .56, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (p && p.again > 0) { ctx.fillStyle = dark ? 'rgba(255,240,190,.5)' : 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(0, 1, R * 1.4, R * .36, 0, 0, 7); ctx.fill(); }
    if (u.st > 0) { if (u.st > 1.1) { ctx.fillStyle = dark ? '#1a0a05' : '#35506f'; ctx.font = '800 13px "Alegreya Sans",sans-serif'; ctx.textAlign = 'left'; const q = (t * .8 + u.ph) % 1; ctx.globalAlpha = 1 - q; ctx.fillText('z', 5 + q * 8, top + 4 - q * 14); ctx.globalAlpha = 1; } else { ctx.fillStyle = P.F; for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 11, top - 3 + Math.sin(a) * 3, 2, 0, 7); ctx.fill(); } } }
    ctx.restore();
  }
  for (const s of G.shots) {
    const q = Math.min(1, s.q + al * STEP / s.T), z0 = {cahaya:150, api:82, jerit:60, jarum:56, mata:66, lembing:88}[s.k] || 46, tall = s.t && s.t.k ? Math.min(60, ART[s.t.k].h * .5 + (U[s.t.k].fly ? 62 : 0)) : 80;
    const pos = v => ({x:s.x0 + (s.tx - s.x0) * v, y:sy(s.y0 + (s.ty - s.y0) * v) - z0 + (z0 - tall) * v - (s.k === 'jarum' ? 26 : s.k === 'lembing' ? 12 : s.k === 'api' ? 16 : 0) * Math.sin(v * 3.14)}), a = pos(q), b = pos(Math.max(0, q - .06)), L = Math.hypot(a.x - b.x, a.y - b.y) || 1, ux = (a.x - b.x) / L, uy = (a.y - b.y) / L;
    if (s.k === 'jerit') { const an = Math.atan2(uy, ux); ctx.strokeStyle = dark ? '#3c0f3e' : '#8a5aa8'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = .9 - i * .26; ctx.lineWidth = 2.6 - i * .5; ctx.beginPath(); ctx.arc(a.x - ux * (14 + i * 8), a.y - uy * (14 + i * 8), 14 + i * 1.5, an - .75, an + .75); ctx.stroke(); } ctx.globalAlpha = 1; }
    else if (s.k === 'jarum') { ctx.strokeStyle = dark ? '#12050a' : '#2a2030'; ctx.lineWidth = 1.5; for (const d of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(a.x - uy * d - ux * 13, a.y + ux * d - uy * 13); ctx.lineTo(a.x - uy * d, a.y + ux * d); ctx.stroke(); ctx.fillStyle = P.r; ctx.beginPath(); ctx.arc(a.x - uy * d - ux * 13, a.y + ux * d - uy * 13, 2, 0, 7); ctx.fill(); } }
    else if (s.k === 'lembing') { ctx.strokeStyle = P.o; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.moveTo(a.x - ux * 52, a.y - uy * 52); ctx.lineTo(a.x, a.y); ctx.stroke(); ctx.strokeStyle = P.l; ctx.lineWidth = 2.8; ctx.stroke(); ctx.fillStyle = P.m; ctx.strokeStyle = P.o; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(a.x + ux * 16, a.y + uy * 16); ctx.lineTo(a.x - uy * 4.5, a.y + ux * 4.5); ctx.lineTo(a.x + uy * 4.5, a.y - ux * 4.5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (s.k === 'mata') { ctx.fillStyle = P.v; ctx.beginPath(); ctx.ellipse(a.x, a.y, 10, 6.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = P.e; ctx.beginPath(); ctx.arc(a.x, a.y, 4.4, 0, 7); ctx.fill(); ctx.fillStyle = P.o; ctx.beginPath(); ctx.ellipse(a.x + ux, a.y, 1.4, 3.8, 0, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = s.k === 'api' ? '#ff7a1a' : P.team[s.s][2]; ctx.beginPath(); ctx.arc(a.x, a.y, s.k === 'api' ? 8 : 5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.arc(a.x, a.y, s.k === 'api' ? 4 : 2.6, 0, 7); ctx.fill(); if (!paused && Math.random() < .6) fx(a.x, a.y, 1, s.k === 'api' ? '#ffb02f' : P.g, 16, 6); }
  }
  for (const p of parts) { const q = p.t / p.T; ctx.globalAlpha = 1 - q; if (p.ring) { ctx.strokeStyle = p.c; ctx.lineWidth = 5 * (1 - q) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.ring * (.25 + q * .75), p.ring * (.25 + q * .75) * .6, 0, 0, 7); ctx.stroke(); } else if (p.line) { ctx.strokeStyle = p.c; ctx.lineWidth = 5 * (1 - q) + 1; ctx.beginPath(); ctx.moveTo(...p.line); ctx.quadraticCurveTo((p.line[0] + p.x) / 2, Math.min(p.line[1], p.y) - 40, p.x, p.y); ctx.stroke(); } else if (p.word) { ctx.fillStyle = p.c; ctx.font = '700 17px "Alegreya Sans",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.word, p.x, p.y); } else { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - q * .6), 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1; fog(t, 1);
  for (let i = 0; i < 12; i++) { const a = calm.matches ? i : t * .25 + i * 9.7, x = cx + Math.sin(a * 1.3 + i) * vw * .47, y = sy(30) - 60 - (i % 5) * 22 + Math.cos(a * 1.9) * 24, k = .5 + Math.sin(t * 2.4 + i * 4) * .5; ctx.globalAlpha = k * .9; ctx.fillStyle = dark ? '#fffbd0' : '#e2a400'; ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 7); ctx.fill(); }   // fireflies
  ctx.globalAlpha = 1; if (flash) { ctx.globalAlpha = (dark ? .3 : .16) * (1 - flash.t / flash.T); ctx.fillStyle = flash.c; ctx.fillRect(cam, 18, vw, vh); ctx.globalAlpha = 1; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (vw < WORLD - 4) {                               // overview strip when the whole field does not fit
    const w = W - 24, k = w / WORLD, y = H - 15; ctx.fillStyle = dark ? 'rgba(20,7,3,.78)' : 'rgba(38,19,13,.74)'; ctx.fillRect(10, y - 5, w + 4, 16);
    for (const b of G.base) { ctx.fillStyle = P.team[b.s][1]; ctx.fillRect(12 + b.x * k - 4, y - 4, 8, 14); ctx.fillStyle = P.team[b.s][2]; ctx.fillRect(12 + b.x * k - 4, y + 10 - 14 * b.hp / b.m, 8, 14 * b.hp / b.m); }
    for (const u of G.units) { ctx.fillStyle = P.team[u.s][2]; const r = U[u.k].r > 14 ? 4 : 2.4; ctx.fillRect(12 + u.x * k - r / 2, y + 3 - r / 2 + (u.y / DEPTH - .5) * 8, r, r); }
    ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 2; ctx.strokeRect(12 + cam * k, y - 5, vw * k, 16);
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  if (!document.hidden) { slowT = dt > .034 && seen > 90 ? slowT + dt : Math.max(0, slowT - dt * .5); if (slowT > 2) lite = true; if (seen < 50) { lite = false; slowT = 0; } }
  const still = screen === 'menu' && calm.matches;
  if (!paused && !still) {
    clock += dt; acc += dt * (screen === 'play' && G.over < 0 ? speed : G.over >= 0 ? .5 : 1);
    while (acc >= STEP) { for (const u of G.units) { u.px = u.x; u.py = u.y; } step(G); for (const u of G.units) if (u.px == null) { u.px = u.x; u.py = u.y; } acc -= STEP; digest(); }
    for (const p of parts) { p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (!p.word && !p.ring) p.vy += 190 * dt; } parts = parts.filter(p => p.t < p.T);
    for (const f of fallen) f.t += dt; fallen = fallen.filter(f => f.t < .55); shake *= .86; if (flash && (flash.t += dt) > flash.T) flash = null;
    if (G.over >= 0) { const was = endT; endT += dt; if (screen === 'menu') { if (endT > 2.5) demo(); } else if (was < 2 && endT >= 2) finish(); }
  }
  const vw = W / Z, mx = Math.max(0, WORLD - vw);
  if (camHold > 0) camHold -= dt; else if (mx) {
    // a = my foremost figure, b = the nearest enemy; watch the clash, my march, or raiders that slipped past
    let a = 130, b = WORLD - 130; for (const u of G.units) if (u.s) b = Math.min(b, u.x); else a = Math.max(a, u.x);
    const duo = G.mode === 'dua', focus = G.over >= 0 ? G.base[1 - G.over].x : !duo && b < a - vw * .6 ? b + vw * .15 : !duo && b - a > vw * .7 ? a + vw * .12 : (a + b) / 2;
    const want = Math.min(mx, Math.max(0, focus - vw / 2)); cam += (want - cam) * Math.min(1, dt * (2.2 + 3 * Math.abs(want - cam) / vw)); }
  cam = Math.max(0, Math.min(mx, cam));
  if (bg) draw(clock, Math.min(1, acc / STEP)); hud();
}

