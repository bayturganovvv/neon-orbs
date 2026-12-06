/* Neon Orbs — bir xil sharlarni qo'shib o'stiring.
   Metro uchun: bir qo'l, avto-pauza, avto-saqlash, internetsiz. */
(() => {
'use strict';
const GAME_ID = 'orbs';
const $ = (id) => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const TAU = Math.PI * 2;
const isStandalone = () => window.DemoGate ? (window.DemoGate.isStandalone() || window.DemoGate.isGameInstalled(GAME_ID)) : (
  (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
  window.navigator.standalone === true
);
const NT = 10;                                        // sharlar turi
const HUES = [48, 20, 330, 176, 146, 352, 216, 272, 38, 190];
const RAD = [0.052, 0.066, 0.083, 0.103, 0.129, 0.160, 0.198, 0.243, 0.292, 0.338];   // × idish kengligi
const GRAV = 4.4, BOUNCE_V = 0.34, E = 0.14;

/* ---------------- Til ---------------- */
const LANGS = ['uz', 'ru', 'en'];
const NAMES = {
  uz: ['Uchqun', 'Cho\'g\'', 'Marvarid', 'Feruza', 'Zumrad', 'Yoqut', 'Safir', 'Ametist', 'Quyosh', 'Nova'],
  ru: ['Искра', 'Уголёк', 'Жемчуг', 'Бирюза', 'Изумруд', 'Рубин', 'Сапфир', 'Аметист', 'Солнце', 'Нова'],
  en: ['Spark', 'Ember', 'Pearl', 'Turquoise', 'Emerald', 'Ruby', 'Sapphire', 'Amethyst', 'Sun', 'Nova']
};
const D = {
  uz: { tagline: 'Sharlarni qo\'shing. To\'xtab bo\'lmaydi.', best: 'Rekord', coll: 'Kolleksiya', streak: 'Kunlik seriya', offline: 'Internetsiz ishlaydi. Metroda ham.',
    play: 'O\'ynash', cont: 'Davom etish', newgame: 'Yangi o\'yin', allgames: 'Barcha o\'yinlar', paused: 'Pauza', pausedText: 'Holat saqlandi. Istalgan payt qaytasiz.', menu: 'Menyu',
    resume: 'Davom etish', score: 'ball', top: 'Eng katta shar', retry: 'Qayta urinish', back: 'Orqaga', over: 'Idish to\'ldi', newbest: 'Yangi rekord!',
    next: 'Keyingi', found: 'Yangi kashfiyot', hint: 'Suring va qo\'yib yuboring', foundOf: '{a} / {b} shar topildi', days: '{n} kun', nova: 'NOVA! Ikki Nova yo\'qoldi' },
  ru: { tagline: 'Соединяй шары. Остановиться невозможно.', best: 'Рекорд', coll: 'Коллекция', streak: 'Серия дней', offline: 'Работает без интернета. Даже в метро.',
    play: 'Играть', cont: 'Продолжить', newgame: 'Новая игра', allgames: 'Все игры', paused: 'Пауза', pausedText: 'Прогресс сохранён. Возвращайся в любой момент.', menu: 'Меню',
    resume: 'Продолжить', score: 'очков', top: 'Лучший шар', retry: 'Ещё раз', back: 'Назад', over: 'Сосуд полон', newbest: 'Новый рекорд!',
    next: 'Далее', found: 'Новое открытие', hint: 'Двигай и отпускай', foundOf: 'Найдено шаров: {a} из {b}', days: '{n} дн.', nova: 'НОВА! Две Новы исчезли' },
  en: { tagline: 'Merge the orbs. You will not stop.', best: 'Best', coll: 'Collection', streak: 'Day streak', offline: 'Works offline. Even in the subway.',
    play: 'Play', cont: 'Continue', newgame: 'New game', allgames: 'All games', paused: 'Paused', pausedText: 'Progress saved. Come back anytime.', menu: 'Menu',
    resume: 'Resume', score: 'points', top: 'Biggest orb', retry: 'Try again', back: 'Back', over: 'Jar is full', newbest: 'New best!',
    next: 'Next', found: 'New discovery', hint: 'Slide and release', foundOf: '{a} of {b} orbs found', days: '{n} d', nova: 'NOVA! Two Novas vanished' }
};
let lang = 'uz';
try { const s = localStorage.getItem('games_lang'); if (LANGS.includes(s)) lang = s; else { const n = (navigator.language || 'uz').toLowerCase(); lang = n.startsWith('ru') ? 'ru' : n.startsWith('en') ? 'en' : 'uz'; } } catch (e) { /* ignore */ }
const t = (k, v) => { let s = (D[lang] && D[lang][k]) || D.uz[k] || k; if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (v[x] != null ? v[x] : m)); return s; };

/* ---------------- Saqlash ---------------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};
let best = store.get('orbs_best', 0);
let found = store.get('orbs_found', [1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
let sound = store.get('orbs_sound', true);

/* kunlik seriya */
(function streakInit() {
  const d = new Date(); const today = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const last = store.get('orbs_day', 0); let s = store.get('orbs_streak', 0);
  if (last !== today) {
    const y = new Date(d.getTime() - 86400000); const yd = y.getFullYear() * 10000 + (y.getMonth() + 1) * 100 + y.getDate();
    s = last === yd ? s + 1 : 1;
    store.set('orbs_day', today); store.set('orbs_streak', s);
  }
})();

/* ---------------- Tovush (ASMR) ---------------- */
let ac = null, master = null, wet = null;
function audioInit() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.7;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
    const dl = ac.createDelay(1); dl.delayTime.value = 0.27;
    const fb = ac.createGain(); fb.gain.value = 0.32;
    wet = ac.createGain(); wet.gain.value = 0.3;
    master.connect(lp); lp.connect(ac.destination);
    wet.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(lp);
  } catch (e) { ac = null; }
}
function note(f, dur, vol, type, send, f2) {
  if (!ac || !sound) return;
  const tm = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, tm);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, tm + dur);
  g.gain.setValueAtTime(0.0001, tm); g.gain.exponentialRampToValueAtTime(vol, tm + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, tm + dur);
  o.connect(g); g.connect(master);
  if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(wet); }
  o.start(tm); o.stop(tm + dur + 0.05);
}
const PENTA = [0, 2, 4, 7, 9];
const freqOf = (n) => 220 * Math.pow(2, (PENTA[n % 5] + 12 * Math.floor(n / 5)) / 12);
function chime(tier, chain) {
  const f = freqOf(Math.min(14, tier + chain - 1));
  note(f, 1.2, 0.24, 'sine', 0.55); note(f * 2.005, 0.8, 0.07, 'triangle', 0.5); note(f * 3.01, 0.45, 0.03, 'sine', 0.4);
}
let lastTick = 0;
function tick(p) { const n = performance.now(); if (n - lastTick < 40) return; lastTick = n; note(480 + Math.random() * 260, 0.06, Math.min(0.1, p * 0.0004), 'sine', 0.1); }
const thud = () => note(190, 0.14, 0.2, 'sine', 0.15, 62);
const buzz = (ms) => { if (sound && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } };

/* ---------------- Maydon ---------------- */
let W = 0, H = 0, DPR = 1;
let jar = null;
let sprites = [];
let state = 'menu';                  // menu | play | pause | over | coll
let balls = [], parts = [], rings = [], floats = [];
let score = 0, nextT = 0, aimX = 0.5, cooldown = 0, chain = 0, lastMerge = -9, shake = 0, banner = null, topTier = 0, hinted = false, timeNow = 0;
let danger = 0;

const rad = (tier) => RAD[tier] * jar.w;
const rnd = (a, b) => a + Math.random() * (b - a);
const randTier = () => { const r = Math.random(); return r < 0.34 ? 0 : r < 0.64 ? 1 : r < 0.86 ? 2 : 3; };

function layout() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const vh = window.visualViewport ? Math.min(window.innerHeight, window.visualViewport.height) : window.innerHeight;
  W = innerWidth; H = vh;
  document.documentElement.style.setProperty('--vh', Math.round(H) + 'px');
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const top = 128, bot = H - 26, h = bot - top;
  const w = Math.max(200, Math.min(W - 20, 460, h * 0.78));
  const old = jar;
  jar = { x: (W - w) / 2, y: top, w, h, b: bot };
  if (old && balls.length) {
    const k = w / old.w;
    balls.forEach((b) => { b.x = jar.x + (b.x - old.x) * k; b.y = jar.b - (old.b - b.y) * k; b.vx *= k; b.vy *= k; });
  }
  buildSprites();
}

function drawOrb(c, h, size, tier) {
  const s = size, m = s / 2, r = s / 2 / 1.4;
  c.clearRect(0, 0, s, s);
  let g = c.createRadialGradient(m, m, r * 0.7, m, m, r * 1.4);
  g.addColorStop(0, 'hsla(' + h + ',100%,60%,0.55)'); g.addColorStop(1, 'hsla(' + h + ',100%,60%,0)');
  c.fillStyle = g; c.beginPath(); c.arc(m, m, r * 1.4, 0, TAU); c.fill();
  g = c.createRadialGradient(m - r * 0.32, m - r * 0.38, r * 0.05, m, m, r);
  g.addColorStop(0, 'hsl(' + h + ',100%,90%)'); g.addColorStop(0.35, 'hsl(' + h + ',96%,62%)'); g.addColorStop(1, 'hsl(' + ((h + 18) % 360) + ',92%,30%)');
  c.fillStyle = g; c.beginPath(); c.arc(m, m, r, 0, TAU); c.fill();
  if (tier === 9 && c.createConicGradient) {
    const cg = c.createConicGradient(0, m, m);
    for (let i = 0; i <= 6; i++) cg.addColorStop(i / 6, 'hsl(' + (i * 60) + ',100%,65%)');
    c.globalAlpha = 0.55; c.fillStyle = cg; c.beginPath(); c.arc(m, m, r, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
  c.strokeStyle = 'hsla(' + ((h + 25) % 360) + ',100%,80%,0.55)'; c.lineWidth = Math.max(1.5, r * 0.05);
  c.beginPath(); c.arc(m, m, r * 0.93, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.arc(m + r * 0.05, m + r * 0.08, r * 0.3, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(m - r * 0.36, m - r * 0.42, r * 0.2, r * 0.12, -0.7, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(m + r * 0.42, m + r * 0.46, r * 0.07, 0, TAU); c.fill();
}
function buildSprites() {
  sprites = [];
  for (let i = 0; i < NT; i++) {
    const size = Math.max(48, Math.ceil(2 * RAD[i] * jar.w * 1.4 * DPR));
    const c = document.createElement('canvas'); c.width = c.height = size;
    drawOrb(c.getContext('2d'), HUES[i], size, i);
    sprites.push(c);
  }
}

/* ---------------- O'yin boshqaruvi ---------------- */
function newBall(tier, x, y) {
  return { t: tier, x, y, vx: 0, vy: 0, age: 0, pop: 1, over: 0, dead: false, m: false };
}
function discover(tier) {
  if (found[tier]) return;
  found[tier] = 1; store.set('orbs_found', found);
  if (tier >= 4) { banner = { tier, life: 2.6 }; buzz([20, 40, 30]); [0, 2, 4].forEach((k, i) => setTimeout(() => note(freqOf(tier + k) * 2, 0.8, 0.16, 'sine', 0.6), i * 110)); }
}
function save() {
  if (state !== 'play' && state !== 'pause') return;
  store.set('orbs_save', { score, nextT, balls: balls.map((b) => [b.t, +((b.x - jar.x) / jar.w).toFixed(4), +((jar.b - b.y) / jar.w).toFixed(4), +(b.vx / jar.w).toFixed(3), +(b.vy / jar.w).toFixed(3)]) });
}
function startGame(resume) {
  if (window.DemoGate && !window.DemoGate.canPlay(GAME_ID)) {
    refreshDemoGateUI();
    triggerInstallFlow(false);
    return;
  }
  if (window.DemoGate) window.DemoGate.consumeDemo(GAME_ID);
  balls = []; parts = []; rings = []; floats = []; banner = null; chain = 0; cooldown = 0.2; topTier = 0; danger = 0;
  const sv = resume ? store.get('orbs_save', null) : null;
  if (sv && sv.balls) {
    score = sv.score || 0; nextT = sv.nextT || 0;
    sv.balls.forEach((a) => { const b = newBall(a[0], jar.x + a[1] * jar.w, jar.b - a[2] * jar.w); b.vx = a[3] * jar.w; b.vy = a[4] * jar.w; b.age = 5; b.pop = 1; balls.push(b); topTier = Math.max(topTier, a[0]); });
    hinted = true;
  } else { score = 0; nextT = randTier(); store.del('orbs_save'); hinted = false; }
  aimX = 0.5; show(null); state = 'play'; $('btnPause').hidden = false; audioInit();
}
function setAim(cx) { aimX = Math.max(0, Math.min(1, (cx - jar.x) / jar.w)); }
function drop() {
  if (state !== 'play' || cooldown > 0) return;
  const r = rad(nextT);
  const x = Math.max(jar.x + r, Math.min(jar.x + jar.w - r, jar.x + aimX * jar.w));
  balls.push(newBall(nextT, x, jar.y + r + 4));
  discover(nextT); topTier = Math.max(topTier, nextT);
  nextT = randTier(); cooldown = 0.5; hinted = true; thud(); buzz(6); save();
}

function addFloat(x, y, txt, h) { floats.push({ x, y, txt, h, l: 1 }); }
function burst(x, y, h, n, spd) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(0.3, 1) * spd; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.2, l: 1, h: h + rnd(-20, 20), s: rnd(1.5, 3.6) }); }
  rings.push({ x, y, r: 4, l: 1, h });
}
function doMerge(a, b) {
  a.dead = b.dead = true;
  const ma = a.t + 1, mb = b.t + 1;
  const x = (a.x * ma + b.x * mb) / (ma + mb), y = (a.y * ma + b.y * mb) / (ma + mb);
  chain = (timeNow - lastMerge < 1.15) ? chain + 1 : 1; lastMerge = timeNow;
  const mult = 1 + 0.25 * (chain - 1);
  if (a.t >= NT - 1) {                                  // Nova + Nova: yo'qoladi, katta mukofot
    const pts = Math.round(1500 * mult); score += pts;
    burst(x, y, 190, 70, jar.w * 1.2); addFloat(x, y, '+' + pts, 190); shake = 14; toast(t('nova'));
    [0, 2, 4, 7].forEach((k, i) => setTimeout(() => note(freqOf(8 + k) * 2, 1.2, 0.2, 'sine', 0.7), i * 90));
    buzz([30, 30, 60]); return;
  }
  const nt = a.t + 1, nb = newBall(nt, x, y);
  nb.vx = (a.vx + b.vx) * 0.3; nb.vy = (a.vy + b.vy) * 0.3 - jar.w * 0.05; nb.age = 0.8; nb.pop = 0;
  balls.push(nb);
  const pts = Math.round((nt + 1) * (nt + 2) * 5 * mult); score += pts;
  burst(x, y, HUES[nt], 10 + nt * 4, jar.w * (0.35 + nt * 0.05));
  addFloat(x, y - rad(nt) * 0.4, '+' + pts + (chain > 1 ? '  x' + mult.toFixed(2).replace(/0$/, '') : ''), HUES[nt]);
  chime(nt, chain); buzz(nt > 5 ? 22 : 9); shake = Math.max(shake, nt * 0.9);
  discover(nt); topTier = Math.max(topTier, nt);
}

function step(dt) {
  const L = jar.x, R = jar.x + jar.w, B = jar.b, g = GRAV * jar.w, thr = BOUNCE_V * jar.w;
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i]; b.c = false; b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.age += dt;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp < 0.3 * jar.w) { const k = 1 - 3.5 * dt; b.vx *= k; b.vy *= k; }
    if (sp > 3 * jar.w) { const k = 3 * jar.w / sp; b.vx *= k; b.vy *= k; }
  }
  const merges = [];
  for (let it = 0; it < 3; it++) {
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i]; if (b.dead) continue; const r = rad(b.t);
      if (b.x - r < L) { b.c = true; b.x = L + r; if (b.vx < 0) b.vx = -b.vx > thr ? -b.vx * E : 0; }
      if (b.x + r > R) { b.c = true; b.x = R - r; if (b.vx > 0) b.vx = b.vx > thr ? -b.vx * E : 0; }
      if (b.y + r > B) { b.c = true; b.y = B - r; if (b.vy > 0) { if (it === 0 && b.vy > thr) tick(b.vy * 0.5); b.vy = b.vy > thr ? -b.vy * E : 0; } b.vx *= 1 - Math.min(1, 5 * dt); }
    }
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]; if (a.dead) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]; if (b.dead) continue;
        const ra = rad(a.t), rb = rad(b.t), rr = ra + rb;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) continue;
        if (a.t === b.t && !a.m && !b.m) { a.m = b.m = true; merges.push([a, b]); continue; }
        a.c = b.c = true;
        const d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d, ov = (rr - d) * 0.9;
        const ma = ra * ra, mb = rb * rb, wa = mb / (ma + mb), wb = ma / (ma + mb);
        a.x -= nx * ov * wa; a.y -= ny * ov * wa; b.x += nx * ov * wb; b.y += ny * ov * wb;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const e = -vn > thr ? E : 0, jimp = -(1 + e) * vn / (1 / ma + 1 / mb);
          a.vx -= jimp * nx / ma; a.vy -= jimp * ny / ma; b.vx += jimp * nx / mb; b.vy += jimp * ny / mb;
          if (it === 0 && -vn > thr * 0.7) tick(-vn * 0.5);
        }
      }
    }
  }
  const rest = 0.05 * jar.w;                              // tinch turgan sharlar titramasin
  for (let i = 0; i < balls.length; i++) { const b = balls[i]; if (b.c && Math.abs(b.vx) < rest && Math.abs(b.vy) < rest) { b.vx = 0; b.vy = 0; } }
  if (merges.length) {
    merges.forEach((p) => { if (!p[0].dead && !p[1].dead) doMerge(p[0], p[1]); else { p[0].m = p[1].m = false; } });
    balls = balls.filter((b) => !b.dead);
  }
}

function endGame() {
  if (state !== 'play') return;
  state = 'over'; store.del('orbs_save'); $('btnPause').hidden = true; buzz([60, 50, 90]);
  [0, 3, 5].forEach((k, i) => setTimeout(() => note(freqOf(8 - k) * 0.5, 0.9, 0.16, 'sine', 0.6), i * 160));
  const isBest = score > best; if (isBest) { best = score; store.set('orbs_best', best); }
  $('overKicker').textContent = isBest ? t('newbest') : t('over');
  $('overScore').textContent = score; $('oBest').textContent = best; $('oTop').textContent = NAMES[lang][topTier];
  refreshDemoGateUI();
  setTimeout(() => { if (state === 'over') show('over'); }, 700);
}

function update(dt) {
  timeNow += dt;
  if (state === 'play') {
    cooldown = Math.max(0, cooldown - dt);
    const sub = 1 / 120; let acc = dt, n = 0;
    while (acc > 1e-6 && n < 6) { const s = Math.min(sub, acc); step(s); acc -= s; n++; }
    const dy = jar.y + jar.h * 0.17; let warn = false;
    for (const b of balls) {
      if (b.pop < 1) b.pop = Math.min(1, b.pop + dt * 5);
      if (b.age > 1.3 && b.y - rad(b.t) < dy) { b.over += dt; warn = true; if (b.over > 2.4) { endGame(); break; } } else b.over = 0;
    }
    danger += ((warn ? 1 : 0) - danger) * Math.min(1, dt * 6);
  }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += jar ? jar.w * 0.8 * dt : 0; p.l -= dt * 1.3; }
  parts = parts.filter((p) => p.l > 0);
  for (const r of rings) { r.r += dt * (jar ? jar.w * 0.9 : 300); r.l -= dt * 2.2; }
  rings = rings.filter((r) => r.l > 0);
  for (const f of floats) { f.y -= dt * 46; f.l -= dt * 0.9; }
  floats = floats.filter((f) => f.l > 0);
  if (banner) { banner.life -= dt; if (banner.life <= 0) banner = null; }
  shake *= Math.pow(0.002, dt);
}

/* ---------------- Chizish (Zero-Lag) ---------------- */
const bokehSprites = [190, 320].map((hue) => {
  const s = 96, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'), rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  rg.addColorStop(0, 'hsla(' + hue + ',100%,60%,0.11)'); rg.addColorStop(1, 'hsla(' + hue + ',100%,60%,0)');
  g.fillStyle = rg; g.fillRect(0, 0, s, s);
  return c;
});
const bokeh = []; for (let i = 0; i < 10; i++) bokeh.push({ x: Math.random(), y: Math.random(), r: rnd(24, 64), s: rnd(0.01, 0.03), si: i % 2, p: Math.random() * TAU });
function drawBg(now) {
  ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.8);
  g.addColorStop(0, 'hsla(' + (250 + Math.sin(now / 6000) * 25) + ',60%,16%,1)'); g.addColorStop(1, '#05060f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of bokeh) {
    const x = (b.x + Math.sin(now / 9000 + b.p) * 0.05) * W, y = ((b.y - now * 0.00001 * b.s * 100) % 1 + 1) % 1 * H;
    ctx.drawImage(bokehSprites[b.si], x - b.r, y - b.r, b.r * 2, b.r * 2);
  }
  ctx.restore();
}
function drawJar() {
  const { x, y, w, h, b } = jar, rr = 26;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, b - rr); ctx.quadraticCurveTo(x, b, x + rr, b); ctx.lineTo(x + w - rr, b); ctx.quadraticCurveTo(x + w, b, x + w, b - rr); ctx.lineTo(x + w, y); ctx.fill();
  const dy = y + h * 0.17;
  ctx.setLineDash([8, 8]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,46,147,' + (0.16 + danger * (0.5 + 0.3 * Math.sin(timeNow * 14))) + ')';
  ctx.beginPath(); ctx.moveTo(x + 4, dy); ctx.lineTo(x + w - 4, dy); ctx.stroke(); ctx.setLineDash([]);
  const lg = ctx.createLinearGradient(x, y, x + w, b); lg.addColorStop(0, '#19F2FF'); lg.addColorStop(1, '#FF2E93');
  ctx.strokeStyle = lg; ctx.lineWidth = 3.5; ctx.shadowColor = '#19F2FF'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, b - rr); ctx.quadraticCurveTo(x, b, x + rr, b); ctx.lineTo(x + w - rr, b); ctx.quadraticCurveTo(x + w, b, x + w, b - rr); ctx.lineTo(x + w, y); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 10, y + 14); ctx.lineTo(x + 10, b - 40); ctx.stroke();
  ctx.restore();
}
function sprite(tier, cx, cy, d, alpha) {
  const sp = sprites[tier]; if (!sp) return;
  const s = d * 1.4; ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.drawImage(sp, cx - s / 2, cy - s / 2, s, s); ctx.globalAlpha = 1;
}
function drawHud() {
  const cx = W / 2;
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#19F2FF'; ctx.shadowBlur = 18;
  ctx.font = '900 38px ' + getComputedStyle(document.body).fontFamily; ctx.fillText(String(score), cx, 50); ctx.shadowBlur = 0;
  ctx.font = '700 13px ' + getComputedStyle(document.body).fontFamily; ctx.fillStyle = '#8E92B8'; ctx.fillText(t('best') + ' ' + Math.max(best, score), cx, 70);
  ctx.textAlign = 'left'; ctx.fillText(t('next'), 18, 30); sprite(nextT, 38, 56, rad(nextT) > 36 ? 36 : rad(nextT) * 2);
  const n = NT, gap = Math.min(30, (W - 30) / n), r = Math.min(11, gap * 0.42), y = 98, x0 = cx - gap * (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    const px = x0 + i * gap;
    sprite(i, px, y, r * 2, found[i] ? 1 : 0.16);
    if (i < n - 1) { ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(px + gap / 2 - 1, y - 1, 2, 2); }
  }
}
function drawPlay(now) {
  ctx.save();
  if (shake > 0.4) ctx.translate(rnd(-shake, shake), rnd(-shake, shake));
  drawJar();
  for (const b of balls) { const r = rad(b.t), sc = 0.55 + 0.45 * easeOut(b.pop); sprite(b.t, b.x, b.y, r * 2 * sc); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const rg of rings) { ctx.strokeStyle = 'hsla(' + rg.h + ',100%,70%,' + (rg.l * 0.6) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, TAU); ctx.stroke(); }
  for (const p of parts) { ctx.fillStyle = 'hsla(' + p.h + ',100%,72%,' + Math.max(0, p.l) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill(); }
  ctx.restore();
  if (state === 'play') {
    const r = rad(nextT), x = Math.max(jar.x + r, Math.min(jar.x + jar.w - r, jar.x + aimX * jar.w)), y = jar.y + r + 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2; ctx.setLineDash([3, 9]); ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x, jar.b); ctx.stroke(); ctx.setLineDash([]);
    const k = 1 - cooldown / 0.5; sprite(nextT, x, y, r * 2 * (0.5 + 0.5 * Math.min(1, k)), 0.45 + 0.55 * Math.min(1, k));
  }
  ctx.textAlign = 'center'; ctx.font = '900 20px ' + getComputedStyle(document.body).fontFamily;
  for (const f of floats) { ctx.globalAlpha = Math.max(0, Math.min(1, f.l * 1.6)); ctx.fillStyle = 'hsl(' + f.h + ',100%,78%)'; ctx.shadowColor = 'hsl(' + f.h + ',100%,60%)'; ctx.shadowBlur = 12; ctx.fillText(f.txt, f.x, f.y); }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  ctx.restore();
  drawHud();
  if (!hinted && state === 'play') { ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(238,240,255,' + (0.55 + 0.4 * Math.sin(now / 350)) + ')'; ctx.font = '800 18px ' + getComputedStyle(document.body).fontFamily; ctx.fillText(t('hint'), W / 2, jar.b - jar.h * 0.45); }
  if (banner) {
    const a = Math.min(1, banner.life * 2, (2.6 - banner.life) * 3);
    ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#19F2FF'; ctx.shadowBlur = 16;
    ctx.font = '800 14px ' + getComputedStyle(document.body).fontFamily; ctx.fillText(t('found').toUpperCase(), W / 2, jar.y + jar.h * 0.36);
    ctx.font = '900 30px ' + getComputedStyle(document.body).fontFamily; ctx.fillText(NAMES[lang][banner.tier], W / 2, jar.y + jar.h * 0.36 + 38);
    ctx.shadowBlur = 0; sprite(banner.tier, W / 2, jar.y + jar.h * 0.36 + 100, 80); ctx.globalAlpha = 1;
  }
}
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
let heroY = 0;
function drawHero(now) {
  const cx = W / 2, rx = Math.min(W * 0.36, 170), ry = 26, list = [];
  for (let i = 0; i < NT; i++) { const a = now / 2600 + i * TAU / NT; list.push({ i, z: Math.sin(a), x: cx + Math.cos(a) * rx, y: heroY + Math.sin(a) * ry }); }
  list.sort((a, b) => a.z - b.z);
  for (const o of list) sprite(o.i, o.x, o.y + Math.sin(now / 700 + o.i) * 4, 34 + (o.z + 1) * 15, found[o.i] ? 0.55 + 0.45 * (o.z + 1) / 2 : 0.2);
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (document.hidden) return;
  update(state === 'pause' || state === 'coll' ? 0 : dt);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBg(now);
  if (state === 'menu') drawHero(now);
  else if (state === 'play' || state === 'pause' || state === 'over') drawPlay(now);
}

/* ---------------- Ekranlar & Store Integratsiyasi ---------------- */
const screens = ['menu', 'pause', 'over', 'coll', 'downloadScreen'];
function show(id) { screens.forEach((s) => $(s) && $(s).classList.toggle('show', s === id)); if (id === 'menu') { refreshMenu(); } }
function refreshDemoGateUI() {
  const T = (k, v) => (window.I18N ? window.I18N.t(k, v) : k);
  const canPlay = window.DemoGate ? window.DemoGate.canPlay(GAME_ID) : true;
  const standalone = isStandalone();
  const sv = store.get('orbs_save', null), has = !!(sv && sv.balls && sv.balls.length);

  if (window.I18N) window.I18N.apply();

  if (standalone) {
    $('menuDemoBadge').hidden = true;
    $('menuLockedBox').hidden = true;
    $('btnPlay').hidden = false;
    $('btnMenuInstallBig').hidden = true;
    $('btnInstall').hidden = true;
    $('btnNew').hidden = !has;
  } else if (canPlay) {
    $('menuDemoBadge').hidden = false;
    $('menuDemoBadge').textContent = T('demo.badgeLeft');
    $('menuLockedBox').hidden = true;
    $('btnPlay').hidden = false;
    $('btnMenuInstallBig').hidden = true;
    $('btnInstall').hidden = false;
    $('btnNew').hidden = !has;
  } else {
    $('menuDemoBadge').hidden = false;
    $('menuDemoBadge').textContent = T('demo.badgeUsed');
    $('menuLockedBox').hidden = false;
    $('btnPlay').hidden = true;
    $('btnMenuInstallBig').hidden = false;
    $('btnInstall').hidden = true;
    $('btnNew').hidden = true;
  }

  if (standalone || canPlay) {
    $('overLockedBox').hidden = true;
    $('btnRetry').hidden = false;
    $('btnOverInstallBig').hidden = true;
    $('btnOverMenu').hidden = false;
    $('btnOverHub').hidden = true;
  } else {
    $('overLockedBox').hidden = false;
    $('btnRetry').hidden = true;
    $('btnOverInstallBig').hidden = false;
    $('btnOverMenu').hidden = true;
    $('btnOverHub').hidden = false;
  }

  const dlBadge = $('dlBadge'), dlDesc = $('dlDesc'), btnDlDownload = $('btnDlDownload'), btnDlPlay = $('btnDlPlay');
  if (dlBadge && dlDesc && btnDlDownload && btnDlPlay) {
    if (standalone) {
      dlBadge.textContent = T('dl.installedBadge');
      dlBadge.className = 'inline-block px-3 py-1 rounded-full text-xs font-extrabold border border-emerald-400/50 bg-emerald-500/20 text-emerald-300 mb-2';
      dlDesc.textContent = T('dl.installedDesc');
      btnDlDownload.hidden = true;
      btnDlPlay.hidden = false;
    } else {
      dlBadge.textContent = T('dl.badge');
      dlBadge.className = 'inline-block px-3 py-1 rounded-full text-xs font-extrabold border border-sky-400/40 bg-sky-500/15 text-sky-200 mb-2';
      dlDesc.textContent = T('dl.readyDesc');
      btnDlDownload.hidden = false;
      btnDlPlay.hidden = true;
    }
  }
}
function triggerInstallFlow(skipConfirm) {
  if (isStandalone()) return;
  if (window.InstallUI) {
    window.InstallUI.start({
      appId: GAME_ID,
      title: 'Neon Orbs',
      skipConfirm: !!skipConfirm,
      onInstalled: () => { refreshDemoGateUI(); }
    });
  }
}
let lastPresenceSnap = null;
function renderPresence(snap) {
  lastPresenceSnap = snap;
  const T = (k, v) => (window.I18N ? window.I18N.t(k, v) : k);
  document.querySelectorAll('[data-online-pill]').forEach((pill) => {
    const txt = pill.querySelector('[data-online-text]');
    pill.classList.toggle('is-offline', !snap.online);
    if (txt) {
      txt.textContent = snap.online
        ? T('presence.inGame', { n: snap.roomCount, total: snap.total })
        : T('presence.offline');
    }
  });
}
if (window.Presence) {
  window.Presence.create({ room: GAME_ID }).subscribe(renderPresence);
}
let toastT = 0;
function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2400); }
function foundCount() { return found.reduce((a, b) => a + (b ? 1 : 0), 0); }
function refreshMenu() {
  const sv = store.get('orbs_save', null), has = !!(sv && sv.balls && sv.balls.length);
  document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.getAttribute('data-t')); });
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-lang') === lang));
  $('btnPlay').textContent = has ? t('cont') + '  ·  ' + (sv.score || 0) : t('play');
  $('mBest').textContent = best; $('mFound').textContent = foundCount() + '/' + NT; $('mStreak').textContent = t('days', { n: store.get('orbs_streak', 1) });
  document.documentElement.lang = lang;
  refreshDemoGateUI();
  if (lastPresenceSnap) renderPresence(lastPresenceSnap);
  requestAnimationFrame(() => { const r = $('hero').getBoundingClientRect(); heroY = r.top + r.height / 2; });
}
function openColl() {
  const grid = $('grid'); grid.textContent = '';
  for (let i = 0; i < NT; i++) {
    const cell = document.createElement('div'); cell.className = 'cell' + (found[i] ? ' on' : '');
    const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d');
    if (found[i]) drawOrb(g, HUES[i], 120, i); else { g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.arc(60, 60, 40, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '900 40px sans-serif'; g.textAlign = 'center'; g.fillText('?', 60, 74); }
    const s = document.createElement('small'); s.textContent = found[i] ? NAMES[lang][i] : '';
    cell.appendChild(c); cell.appendChild(s); grid.appendChild(cell);
  }
  $('collInfo').textContent = t('foundOf', { a: foundCount(), b: NT });
  state = 'coll'; show('coll');
}
function toMenu() { save(); state = 'menu'; $('btnPause').hidden = true; show('menu'); }
function pauseGame() { if (state !== 'play') return; state = 'pause'; save(); show('pause'); }

/* tugmalar: pointerup + click zaxira (barmoq biroz siljisa ham ishlaydi) */
let lastUi = 0;
function onTap(node, fn) {
  let down = null, doneAt = -1e9;
  const fire = () => { const n = performance.now(); if (n - lastUi < 250) return; lastUi = n; fn(); };
  node.addEventListener('pointerdown', (e) => { if (e.isPrimary) down = { x: e.clientX, y: e.clientY }; });
  node.addEventListener('pointercancel', () => { down = null; });
  node.addEventListener('pointerup', (e) => { if (!down || !e.isPrimary) return; const mv = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null; if (mv > 28) return; doneAt = performance.now(); fire(); });
  node.addEventListener('click', () => { if (performance.now() - doneAt < 700) return; fire(); });
}
document.querySelectorAll('[data-lang]').forEach((b) => onTap(b, () => { lang = b.getAttribute('data-lang'); if (window.I18N) window.I18N.set(lang); else try { localStorage.setItem('games_lang', lang); } catch (e) {} refreshMenu(); }));
onTap($('btnPlay'), () => { const sv = store.get('orbs_save', null); startGame(!!(sv && sv.balls && sv.balls.length)); });
onTap($('btnNew'), () => startGame(false));
onTap($('btnColl'), openColl);
onTap($('btnCollBack'), () => { state = 'menu'; show('menu'); });
onTap($('btnPause'), pauseGame);
onTap($('btnResume'), () => { state = 'play'; show(null); audioInit(); });
onTap($('btnToMenu'), toMenu);
onTap($('btnRetry'), () => startGame(false));
onTap($('btnOverMenu'), () => { state = 'menu'; show('menu'); });
onTap($('btnInstall'), () => triggerInstallFlow(false));
onTap($('btnMenuInstallBig'), () => triggerInstallFlow(false));
onTap($('btnOverInstallBig'), () => triggerInstallFlow(false));
onTap($('btnDlDownload'), () => triggerInstallFlow(true));
onTap($('btnDlPlay'), () => { const sv = store.get('orbs_save', null); startGame(!!(sv && sv.balls && sv.balls.length)); });
window.addEventListener('appinstalled', () => { refreshDemoGateUI(); });
onTap($('btnSound'), () => { sound = !sound; store.set('orbs_sound', sound); $('btnSound').classList.toggle('off', !sound); if (sound) audioInit(); });
$('btnSound').classList.toggle('off', !sound);

/* o'yin maydoni: bitta barmoq */
let activeId = null;
cv.addEventListener('pointerdown', (e) => { if (state !== 'play' || !e.isPrimary || activeId !== null) return; activeId = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } audioInit(); setAim(e.clientX); });
cv.addEventListener('pointermove', (e) => { if (e.pointerId === activeId) setAim(e.clientX); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => cv.addEventListener(ev, (e) => { if (e.pointerId !== activeId) return; activeId = null; if (ev === 'pointerup') drop(); }));
document.addEventListener('keydown', (e) => {
  if (state !== 'play') return;
  if (e.key === 'ArrowLeft') aimX = Math.max(0, aimX - 0.05); else if (e.key === 'ArrowRight') aimX = Math.min(1, aimX + 0.05); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); drop(); }
});
['gesturestart', 'gesturechange', 'contextmenu', 'dblclick'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'play') pauseGame(); else save(); activeId = null; if (ac && ac.state === 'running') ac.suspend(); } else if (ac && state === 'play') ac.resume(); });
window.addEventListener('pagehide', save);
window.addEventListener('resize', () => { layout(); refreshMenu(); });
window.addEventListener('orientationchange', () => setTimeout(() => { layout(); refreshMenu(); }, 250));
if (new URLSearchParams(location.search).get('dbg') === '1') window.__orbs = { get balls() { return balls; }, get score() { return score; }, get state() { return state; }, drop, setAim, startGame, set nextT(v) { nextT = v; }, set cooldown(v) { cooldown = v; }, get jar() { return jar; } };

layout(); refreshMenu();
if (window.DemoGate) {
  window.DemoGate.syncDemoUsed(GAME_ID).then((used) => { if (used) refreshDemoGateUI(); });
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
}
const wantDownload = /[?&](download|autoinstall)=1/.test(location.search);
const canPlay = window.DemoGate ? window.DemoGate.canPlay(GAME_ID) : true;
if (wantDownload || (!isStandalone() && !canPlay)) {
  show('downloadScreen');
}
requestAnimationFrame((n) => { last = n; frame(n); });
})();
