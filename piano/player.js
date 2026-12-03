// Piano practice player, shared by every piece on /piano. Studio AI Ludo.
(() => {
'use strict';
const $ = s => document.querySelector(s);
const C = { rh:'#E8B04B', lh:'#6CB6E0', wrong:'#E0604E', ink:'#1A1C22', mist:'#9AA3C4', night2:'#20253D', night3:'#2C3252' };
const handColor = h => h === 'R' ? C.rh : C.lh;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- state ----------
const S = {
  data:null, steps:[], i:0, mode:'wait', hand:'B', other:'play',
  loop:false, loopA:1, loopB:4, tempo:0.8, sound:'laptop',
  satisfied:new Set(), held:new Map(), flash:new Map(), pedal:false,
  wrong:0, right:0, wrongByBar:{}, scale:1, tView:0, playing:false,
  recent:[], // recent note-ons [{p,time}]
};

// ---------- keyboard geometry ----------
const LO = 21, HI = 108;
const isBlack = p => [1,3,6,8,10].includes(p % 12);
const whiteIdx = []; { let w = 0; for (let p = LO; p <= HI; p++) { whiteIdx[p] = w; if (!isBlack(p)) w++; } }
const NWHITE = 52;
function keyRect(p, W) {
  const ww = W / NWHITE;
  if (!isBlack(p)) return { x: whiteIdx[p] * ww, w: ww, black:false };
  const bw = ww * 0.6;
  return { x: whiteIdx[p] * ww - bw / 2, w: bw, black:true };
}

// ---------- audio ----------
let ac = null, master = null, samples = {}, samplesLoading = null, midiOut = null;
const SAMPLE_NOTES = ['A0','C1','Ds1','Fs1','A1','C2','Ds2','Fs2','A2','C3','Ds3','Fs3','A3','C4','Ds4','Fs4','A4','C5','Ds5','Fs5','A5','C6','Ds6','Fs6','A6','C7','Ds7','Fs7','A7','C8'];
const nameToMidi = n => { const m = n.match(/^([A-G])(s?)(\d)$/); return 12 * (+m[3] + 1) + {C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]] + (m[2] ? 1 : 0); };
function audio() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.7; master.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume();
  if (!samplesLoading) samplesLoading = Promise.all(SAMPLE_NOTES.map(n =>
    fetch(`https://tonejs.github.io/audio/salamander/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b))
      .then(buf => { samples[nameToMidi(n)] = buf; }).catch(() => {})));
  return ac;
}
function playNote(p, dur, when = 0, vel = 0.6) {
  if (S.sound === 'off') return;
  if (S.sound === 'piano' && midiOut) {
    const t0 = performance.now() + when * 1000;
    midiOut.send([0x90, p, Math.round(vel * 110)], t0);
    midiOut.send([0x80, p, 0], t0 + Math.max(0.12, dur) * 1000);
    return;
  }
  const a = audio(); const t = a.currentTime + when;
  const keys = Object.keys(samples).map(Number);
  const g = a.createGain(); g.connect(master);
  if (keys.length) {
    let best = keys[0]; for (const k of keys) if (Math.abs(k - p) < Math.abs(best - p)) best = k;
    const src = a.createBufferSource(); src.buffer = samples[best];
    src.playbackRate.value = Math.pow(2, (p - best) / 12);
    src.connect(g);
    const end = t + Math.max(0.25, dur) ;
    g.gain.setValueAtTime(vel, t); g.gain.setValueAtTime(vel, end); g.gain.exponentialRampToValueAtTime(0.001, end + 0.5);
    src.start(t); src.stop(end + 0.6);
  } else { // gentle fallback tone until samples arrive
    const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (p - 69) / 12); o.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.3, dur) + 0.4); o.start(t); o.stop(t + Math.max(0.3, dur) + 0.5);
  }
}

// ---------- data ----------
const active = n => S.hand === 'B' || n.h === S.hand;
const expected = step => step.n.filter(active);
let barFirst = {}, FIRST = 0, LAST = 0;
const PIECE = window.PIECE;
const MV = PIECE.movements.find(m => m.key === new URLSearchParams(location.search).get('m')) || PIECE.movements[0];
document.querySelectorAll('#mvts a').forEach(el => { if (el.dataset.m === MV.key) el.setAttribute('aria-current', 'page'); });
if (PIECE.movements.length > 1) document.title = MV.label + ', ' + document.title;

async function load() {
  const [svgText, data] = await Promise.all([fetch(MV.file + '.svg').then(r => r.text()), fetch(MV.file + '.json').then(r => r.json())]);
  FIRST = data.firstBar; LAST = data.lastBar;
  $('#barTotal').textContent = LAST;
  for (const q of ['#loopA', '#loopB']) { $(q).min = FIRST; $(q).max = LAST; }
  S.data = data; S.steps = data.steps;
  if (MV.swing) {   // swung quavers: the second quaver of each beat falls at 2/3 of the beat
    const q = data.secPerWhole / 4;
    const swing = t => { const x = t / q + 1e-6, beat = Math.floor(x), f = x - beat; return (beat + (f < 0.5 ? f * 4 / 3 : 2 / 3 + (f - 0.5) * 2 / 3)) * q; };
    S.steps.forEach(st => { st.t = swing(st.t); });
    Object.values(data.bars).forEach(v => { v[1] = swing(v[1]); });
  }
  $('#strip').insertAdjacentHTML('afterbegin', svgText);
  S.steps.forEach((st, k) => { if (!(st.b in barFirst)) barFirst[st.b] = k; });
  for (let b = LAST; b >= FIRST; b--) if (!(b in barFirst)) barFirst[b] = barFirst[b + 1] ?? S.steps.length - 1;
  buildBars(); layout(); goto(0, true); requestAnimationFrame(frame);
}

// ---------- layout ----------
const svgEl = () => $('#strip svg');
function layout() {
  const sc = $('#score'), svg = svgEl(); if (!svg) return;
  const vb = svg.viewBox.baseVal; S.scale = Math.min(sc.clientHeight / vb.height, 8.2);
  svg.style.width = (vb.width * S.scale) + 'px'; svg.style.height = (vb.height * S.scale) + 'px';
  $('#strip').style.top = Math.max(0, (sc.clientHeight - vb.height * S.scale) / 2) + 'px'; $('#strip').style.height = (vb.height * S.scale) + 'px';
  for (const id of ['fallC', 'keysC']) {
    const c = document.getElementById(id), r = c.getBoundingClientRect(), d = devicePixelRatio || 1;
    c.width = r.width * d; c.height = r.height * d;
  }
  placeStrip(true); drawKeys();
}
function stepPx(k) { return S.steps[k].x * S.scale; }
function placeStrip(instant) {
  const sc = $('#score'), strip = $('#strip');
  const x = stepPx(S.i);
  if (instant) strip.style.transition = 'none';
  strip.style.transform = `translateX(${sc.clientWidth * 0.3 - x}px)`;
  $('#cursor').style.left = x + 'px';
  if (instant) { strip.offsetWidth; strip.style.transition = ''; }
}

// ---------- bars ----------
function buildBars() {
  const el = $('#bars');
  for (let b = FIRST; b <= LAST; b++) {
    const btn = document.createElement('button'); btn.type = 'button'; btn.dataset.b = b;
    btn.title = b === 0 ? 'Pick-up' : `Bar ${b}`; btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = '<span></span>';
    btn.addEventListener('click', e => {
      if (e.shiftKey) { $('#loopB').value = b; readLoop(true); return; }
      goto(barFirst[b] ?? 0);
    });
    el.appendChild(btn);
  }
}
function paintBars() {
  const cur = S.steps[S.i].b;
  const max = Math.max(3, ...Object.values(S.wrongByBar));
  document.querySelectorAll('#bars button').forEach(btn => {
    const b = +btn.dataset.b;
    btn.classList.toggle('here', b === cur);
    btn.classList.toggle('loop', S.loop && b >= S.loopA && b <= S.loopB);
    const w = S.wrongByBar[b] || 0; btn.firstChild.style.height = (w ? 20 + 80 * w / max : 0) + '%';
    btn.title = (b === 0 ? 'Pick-up' : `Bar ${b}`) + (w ? `: ${w} wrong note${w > 1 ? 's' : ''}` : '');
  });
}

// ---------- score colouring ----------
let coloured = [];
function paintScore() {
  for (const g of coloured) g.style.color = '';
  coloured = [];
  const st = S.steps[S.i]; if (!st) return;
  for (const n of st.n) {
    const g = document.getElementById(n.id); if (!g) continue;
    g.style.color = !active(n) ? '#8b8f9c' : S.satisfied.has(n.p) ? '#6b6f7c' : (n.h === 'R' ? '#B7791A' : '#1F78B4');
    coloured.push(g);
  }
}

// ---------- stepping ----------
let autoTimer = null;
function goto(k, instant) {
  clearTimeout(autoTimer);
  if (k >= S.steps.length) { finish(); return; }
  S.i = Math.max(0, k); S.satisfied = new Set();
  $('#barNo').textContent = S.steps[S.i].b; $('#msg').innerHTML = '';
  placeStrip(instant || reduceMotion); paintScore(); paintBars(); drawKeys();
  if (instant) S.tView = S.steps[S.i].t;
  if (S.mode === 'wait') arriveWait();
}
function nextIndex(k) {
  let n = k + 1;
  if (S.loop && n < S.steps.length && S.steps[n].b > S.loopB) n = barFirst[S.loopA] ?? 0;
  if (S.loop && n >= S.steps.length) n = barFirst[S.loopA] ?? 0;
  return n;
}
function arriveWait() {
  const st = S.steps[S.i], exp = expected(st);
  if (exp.length === 0) {
    // other hand only: play it in time, then move on
    const nxt = nextIndex(S.i), gap = nxt > S.i ? (S.steps[nxt].t - st.t) : 0.3;
    if (S.other === 'play') st.n.forEach(n => playNote(n.p, n.d, 0, 0.45));
    autoTimer = setTimeout(() => goto(nxt), Math.min(2, Math.max(0.05, gap / S.tempo)) * 1000);
    return;
  }
  // notes struck a moment before this step arrived still count
  const now = performance.now();
  for (const r of S.recent) if (now - r.time < 160 && !r.used && exp.some(n => n.p === r.p)) { S.satisfied.add(r.p); r.used = true; }
  checkDone();
}
function checkDone() {
  const st = S.steps[S.i], exp = expected(st);
  paintScore(); drawKeys();
  if (exp.length && exp.every(n => S.satisfied.has(n.p))) {
    if (S.other === 'play' && S.hand !== 'B') st.n.filter(n => !active(n)).forEach(n => playNote(n.p, n.d, 0, 0.45));
    goto(nextIndex(S.i));
  }
}
function finish() {
  S.playing = false; setMode('wait', true);
  S.i = S.steps.length - 1; paintScore();
  const acc = S.right + S.wrong ? Math.round(100 * S.right / (S.right + S.wrong)) : 100;
  $('#msg').innerHTML = `You reached the end.<small>${S.right} right notes, ${S.wrong} wrong. Press Start again to go once more.</small>`;
}

// ---------- input ----------
function noteOn(p, vel = 80, fromScreen = false) {
  $('#score .hint').hidden = true;
  if (fromScreen) playNote(p, 0.6, 0, vel / 127);
  S.held.set(p, performance.now());
  const now = performance.now(); S.recent.push({ p, time: now }); S.recent = S.recent.filter(r => now - r.time < 400);
  $('#msg').innerHTML = '';
  if (S.mode === 'listen') { drawKeys(); return; }
  const st = S.steps[S.i], exp = expected(st);
  const hit = exp.find(n => n.p === p);
  if (hit && !S.satisfied.has(p)) {
    S.satisfied.add(p); S.right++; S.recent[S.recent.length - 1].used = true;
  } else if (!hit) {
    // ornaments (turns, trills, mordents) add notes the score does not print: forgive neighbours of what is expected
    const prev = S.steps.slice(Math.max(0, S.i - 2), S.i);
    const ornNear = [st, ...prev].some(s => s.o && s.n.some(n => active(n) && Math.abs(n.p - p) <= 2));
    const early = S.steps[S.i + 1] && expected(S.steps[S.i + 1]).some(n => n.p === p);
    const near = ornNear || early || prev.some(s => s.n.some(n => n.p === p));
    if (!near) { S.wrong++; S.wrongByBar[st.b] = (S.wrongByBar[st.b] || 0) + 1; S.flash.set(p, now); paintBars(); }
  }
  updateStats(); checkDone();
}
function noteOff(p) { S.held.delete(p); drawKeys(); }
function updateStats() { $('#stats').textContent = S.right + S.wrong ? `${S.right} right, ${S.wrong} wrong` : ''; }

// Web MIDI
let midiAccess = null;
async function connectMIDI() {
  if (!navigator.requestMIDIAccess) {
    $('#midiName').textContent = 'This browser can’t read MIDI. Try Chrome, Edge or Firefox.'; $('#midiBtn').hidden = true; return;
  }
  try {
    midiAccess = await navigator.requestMIDIAccess();
    midiAccess.onstatechange = bindMIDI; bindMIDI();
  } catch (e) { $('#midiName').textContent = 'MIDI access was blocked. Allow it in the address bar, then press Connect.'; }
}
function bindMIDI() {
  const ins = [...midiAccess.inputs.values()], outs = [...midiAccess.outputs.values()];
  ins.forEach(inp => inp.onmidimessage = onMIDI);
  midiOut = outs[0] || null;
  if (ins.length) { $('#midi').classList.add('on'); $('#midiName').textContent = ins.map(i => i.name).join(', '); $('#midiBtn').hidden = true; }
  else { $('#midi').classList.remove('on'); $('#midiName').textContent = 'No MIDI keyboard found. Plug it in by USB or pair it by Bluetooth.'; $('#midiBtn').hidden = false; }
}
function onMIDI(e) {
  const [st, d1, d2] = e.data, cmd = st & 0xf0;
  if (cmd === 0x90 && d2 > 0) noteOn(d1, d2);
  else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) noteOff(d1);
  else if (cmd === 0xB0 && d1 === 64) { S.pedal = d2 >= 64; drawKeys(); }
}

// on-screen keys
function keyAt(ev) {
  const c = $('#keysC'), r = c.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  if (y < r.height * 0.62) for (let p = LO; p <= HI; p++) if (isBlack(p)) { const k = keyRect(p, r.width); if (x >= k.x && x < k.x + k.w) return p; }
  for (let p = LO; p <= HI; p++) if (!isBlack(p)) { const k = keyRect(p, r.width); if (x >= k.x && x < k.x + k.w) return p; }
  return null;
}
let mouseKey = null;
$('#keysC').addEventListener('pointerdown', e => { const p = keyAt(e); if (p) { mouseKey = p; noteOn(p, 80, true); } });
addEventListener('pointerup', () => { if (mouseKey) { noteOff(mouseKey); mouseKey = null; } });

// score click
$('#score').addEventListener('click', e => {
  const r = $('#strip').getBoundingClientRect(); const x = (e.clientX - r.left) / S.scale;
  let best = 0, bd = Infinity; S.steps.forEach((s, k) => { const d = Math.abs(s.x - x); if (d < bd) { bd = d; best = k; } });
  stopListen(); goto(best);
});

// ---------- listen mode ----------
let lis = null;
function startListen() {
  audio(); S.playing = true;
  lis = { t0: S.steps[S.i].t, a0: performance.now(), sched: S.i };
}
function stopListen() { S.playing = false; lis = null; if (S.mode === 'listen') setMode('wait', true); }
function tickListen(now) {
  if (!lis) return;
  const t = lis.t0 + (now - lis.a0) / 1000 * S.tempo;
  // schedule ahead
  while (lis.sched < S.steps.length && S.steps[lis.sched].t <= t + 0.12) {
    const st = S.steps[lis.sched];
    if (S.loop && st.b > S.loopB) break;
    const when = Math.max(0, (st.t - t) / S.tempo);
    st.n.forEach(n => playNote(n.p, n.d / S.tempo, when, 0.55));
    lis.sched++;
  }
  let k = S.i; while (k + 1 < S.steps.length && S.steps[k + 1].t <= t) k++;
  if (S.loop && S.steps[k].b > S.loopB || (S.loop && k + 1 >= S.steps.length && t > S.steps[k].t + 1)) {
    const a = barFirst[S.loopA] ?? 0; S.i = a; lis = { t0: S.steps[a].t, a0: now, sched: a }; placeStrip(true); paintScore(); return;
  }
  if (k !== S.i) { S.i = k; $('#barNo').textContent = S.steps[k].b; placeStrip(); paintScore(); paintBars(); }
  S.tView = t;
  if (k + 1 >= S.steps.length && t > S.steps[k].t + 2) { stopListen(); }
}

// ---------- drawing ----------
function drawKeys() {
  const c = $('#keysC'), g = c.getContext('2d'), d = devicePixelRatio || 1, W = c.width / d, H = c.height / d;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  const st = S.steps[S.i];
  const target = new Map(); if (st) for (const n of st.n) target.set(n.p, n);
  const now = performance.now();
  const paint = (p, black) => {
    const k = keyRect(p, W), h = black ? H * 0.62 : H;
    const n = target.get(p), held = S.held.has(p), fl = S.flash.get(p), wrong = fl && now - fl < 450;
    let fill = black ? '#1B1B20' : '#F7F5EE';
    if (n && (S.mode === 'listen' || active(n))) {
      const col = handColor(n.h);
      fill = (S.satisfied.has(p) || S.mode === 'listen') ? col : mix(black ? '#1B1B20' : '#F7F5EE', col, 0.55);
    } else if (n) fill = black ? '#3a3d4c' : '#d9dbe3';
    if (wrong) fill = C.wrong;
    else if (held && !(n && active(n))) fill = black ? '#4b4f63' : '#c9ccd8';
    g.fillStyle = fill;
    const x = k.x + (black ? 0 : 0.5), w = k.w - (black ? 0 : 1);
    roundRect(g, x, black ? 0 : 0, w, h, black ? 3 : 4); g.fill();
    if (held) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, h - 5, w, 5); }
    if (n && active(n) && n.f && S.mode === 'wait') {
      g.fillStyle = black ? '#fff' : '#1A1C22'; g.font = `600 ${Math.min(18, k.w * 0.7)}px Spectral, Georgia, serif`;
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(n.f, k.x + k.w / 2, h - 10);
    }
  };
  for (let p = LO; p <= HI; p++) if (!isBlack(p)) paint(p, false);
  for (let p = LO; p <= HI; p++) if (isBlack(p)) paint(p, true);
  // middle C marker
  const mc = keyRect(60, W); g.fillStyle = '#9AA3C4'; g.beginPath(); g.arc(mc.x + mc.w / 2, H - 4, 2, 0, 7); g.fill();
  if (S.pedal) { g.fillStyle = 'rgba(232,176,75,.9)'; g.fillRect(0, 0, W, 2); }
}
function drawFall() {
  const c = $('#fallC'), g = c.getContext('2d'), d = devicePixelRatio || 1, W = c.width / d, H = c.height / d;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  const pps = H / 3.2, t0 = S.tView, steps = S.steps;
  // bar lines
  g.strokeStyle = 'rgba(154,163,196,.14)'; g.lineWidth = 1;
  for (const [b, v] of Object.entries(S.data.bars)) { const y = H - (v[1] - t0) * pps; if (y > 0 && y < H) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
  // white-key guides
  g.fillStyle = 'rgba(255,255,255,.025)';
  for (let p = LO; p <= HI; p++) if (p % 12 === 0) { const k = keyRect(p, W); g.fillRect(k.x, 0, 1, H); }
  let k0 = S.i; while (k0 > 0 && steps[k0 - 1].t > t0 - 3) k0--;
  for (let k = k0; k < steps.length; k++) {
    const st = steps[k]; if (st.t > t0 + 3.4) break;
    for (const n of st.n) {
      const kr = keyRect(n.p, W);
      const yb = H - (st.t - t0) * pps, h = Math.max(6, n.d * pps - 2);
      if (yb - h > H || yb < 0) continue;
      const on = S.mode === 'listen' || active(n);
      const past = k < S.i;
      g.globalAlpha = past ? 0.25 : on ? (k === S.i ? 1 : 0.8) : 0.18;
      g.fillStyle = handColor(n.h);
      roundRect(g, kr.x + 1, yb - h, kr.w - 2, h, 4); g.fill();
      if (on && n.f && kr.w > 12 && h > 16 && !past) {
        g.globalAlpha = 1; g.fillStyle = '#161A2E'; g.font = `600 ${Math.min(14, kr.w * 0.6)}px Spectral, Georgia, serif`;
        g.textAlign = 'center'; g.fillText(n.f, kr.x + kr.w / 2, yb - 5);
      }
    }
  }
  g.globalAlpha = 1;
  // soft fade at top
  const grd = g.createLinearGradient(0, 0, 0, 40); grd.addColorStop(0, '#161A2E'); grd.addColorStop(1, 'rgba(22,26,46,0)');
  g.fillStyle = grd; g.fillRect(0, 0, W, 40);
}
function roundRect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function mix(a, b, t) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const ch = s => [(s >> 16) & 255, (s >> 8) & 255, s & 255]; const A = ch(pa), B = ch(pb); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }

let lastFlashDraw = 0;
function frame(now) {
  if (S.mode === 'listen' && S.playing) { tickListen(now); drawKeys(); }
  else {
    const target = S.steps[S.i] ? S.steps[S.i].t : 0;
    S.tView = reduceMotion ? target : S.tView + (target - S.tView) * 0.18;
    if (S.flash.size && now - lastFlashDraw > 60) { lastFlashDraw = now; drawKeys(); for (const [p, t] of S.flash) if (now - t > 500) S.flash.delete(p); }
  }
  drawFall();
  requestAnimationFrame(frame);
}

// ---------- controls ----------
function setMode(m, quiet) {
  S.mode = m;
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  if (quiet) return;
  if (m === 'listen') startListen(); else { stopListen(); goto(S.i); }
}
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('[data-hand]').forEach(b => b.addEventListener('click', () => {
  S.hand = b.dataset.hand; document.querySelectorAll('[data-hand]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $('#otherGroup').hidden = S.hand === 'B'; goto(S.i);
}));
document.querySelectorAll('[data-other]').forEach(b => b.addEventListener('click', () => {
  S.other = b.dataset.other; document.querySelectorAll('[data-other]').forEach(x => x.setAttribute('aria-pressed', x === b));
}));
$('#otherGroup').hidden = true;
function readLoop(tidy) {
  S.loop = $('#loopOn').checked;
  const a = parseInt($('#loopA').value, 10), b = parseInt($('#loopB').value, 10);
  if (!isNaN(a)) S.loopA = Math.max(FIRST, Math.min(LAST, a));
  if (!isNaN(b)) S.loopB = Math.max(FIRST, Math.min(LAST, b));
  if (S.loopB < S.loopA) S.loopB = S.loopA;
  if (tidy) { $('#loopA').value = S.loopA; $('#loopB').value = S.loopB; }
  paintBars();
}
$('#loopOn').addEventListener('change', () => { readLoop(true); if (S.loop) goto(barFirst[S.loopA] ?? 0); });
$('#loopA').addEventListener('change', () => { readLoop(true); if (S.loop) goto(barFirst[S.loopA] ?? 0); });
$('#loopB').addEventListener('change', () => readLoop(true));
['#loopA', '#loopB'].forEach(q => $(q).addEventListener('input', () => readLoop(false)));
$('#tempo').addEventListener('input', e => { S.tempo = e.target.value / 100; $('#tempoVal').textContent = e.target.value + '%'; if (lis) { lis.t0 = S.tView; lis.a0 = performance.now(); } });
$('#sound').addEventListener('change', e => { S.sound = e.target.value; if (S.sound === 'piano' && !midiOut) $('#msg').innerHTML = 'No MIDI output found.<small>Connect your piano first, then choose Through my piano again.</small>'; if (S.sound === 'laptop') audio(); });
$('#restart').addEventListener('click', () => { stopListen(); S.right = S.wrong = 0; S.wrongByBar = {}; updateStats(); goto(S.loop ? (barFirst[S.loopA] ?? 0) : 0); });
$('#midiBtn').addEventListener('click', connectMIDI);
addEventListener('keydown', e => {
  if (e.target.matches('input, select')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); stopListen(); goto(Math.min(S.steps.length - 1, S.i + 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); stopListen(); goto(Math.max(0, S.i - 1)); }
  else if (e.key === ' ') { e.preventDefault(); setMode(S.mode === 'listen' ? 'wait' : 'listen'); }
});
addEventListener('resize', layout);
document.addEventListener('pointerdown', () => { if (S.sound === 'laptop') audio(); }, { once: true });

// test hook
window.piano = { noteOn, noteOff, state: S, goto };

load().then(() => {
  if (navigator.requestMIDIAccess && navigator.permissions) {
    navigator.permissions.query({ name: 'midi' }).then(r => { if (r.state === 'granted') connectMIDI(); }).catch(() => {});
  }
  $('#msg').innerHTML = 'Connect your MIDI keyboard, then play the lit keys.<small>The score waits for you. Gold is the right hand, blue the left.</small>';
  if (S.loop) goto(barFirst[S.loopA] ?? 0, true);
});
})();
