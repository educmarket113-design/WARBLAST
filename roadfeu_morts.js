'use strict';
// Road Game, niveau 4 : réaction aux coups et mort des généraux Volcane et Cendrar.
// Mort (l'âme vient d'être détruite) : l'arme se fissure puis éclate, sa flamme s'échappe et s'éteint, le général tombe à genoux, puis
//   Volcane se refroidit et s'écroule en blocs de basalte taillés dans son propre corps ; Cendrar part en cendre blanche de la tête aux pieds.
// Coup reçu sur le corps : recul, écrasement, éclats. Un coup sur l'arme (l'âme) ne fait rien voir : seul le bruit métallique le signale.
window.WB = window.WB || {};
(function (WB) {
  if (!WB.fire || !WB.ROAD_BODY) return;
  const TAU = Math.PI * 2, D = Math.PI / 180, FX = WB.fire, BD = WB.ROAD_BODY;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const GEN = { volcane: 1, cendrar: 1 };
  const T_BREAK = 0.55, T_KNEE = 1.6, T_END = 1.95, LIFE = 5.0, FLOOR = 22, K = 1.3;
  const sfx = (G, n) => { if (G.sfx) G.sfx(n); };
  const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  // ---------- images hors écran ----------
  const BOX = { x: -230, y: -340, w: 460, h: 470 };                 // cadre du corps, en unités locales du personnage
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function paint(box, fn, cv) {
    cv = cv || canvas(Math.ceil(box.w * K), Math.ceil(box.h * K)); const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(K, 0, 0, K, -box.x * K, -box.y * K); c.save(); fn(c); c.restore(); return cv;
  }
  function tint(cv, col) { const c = cv.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); c.restore(); }
  function filled(cv) {                                               // renvoie une fonction : le rectangle contient-il des pixels visibles ?
    const q = 4, m = canvas(Math.ceil(cv.width / q), Math.ceil(cv.height / q)), c = m.getContext('2d', { willReadFrequently: true });   // lu sur une réduction : bien moins coûteux
    c.drawImage(cv, 0, 0, m.width, m.height); const d = c.getImageData(0, 0, m.width, m.height).data, W = m.width, H = m.height;
    return (x, y, w, h) => { for (let j = Math.max(0, y / q | 0); j < Math.min(H, (y + h) / q); j++) for (let i = Math.max(0, x / q | 0); i < Math.min(W, (x + w) / q); i++) if (d[(j * W + i) * 4 + 3] > 90) return true; return false; };
  }
  // découpe l'image en morceaux irréguliers (grille aux sommets déplacés) ; chaque morceau a une version chaude (arêtes vives) et une froide.
  // La découpe est étalée sur plusieurs images (step) pour ne pas figer le jeu.
  function shatter(cv, box, nx, ny, seed, edge) {
    const r = rng(seed), W = cv.width, H = cv.height, V = [], out = [], has = filled(cv), n = nx * ny; let k = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V.push([(i + (i && i < nx ? (r() - 0.5) * 0.7 : 0)) * W / nx, (j + (j && j < ny ? (r() - 0.5) * 0.7 : 0)) * H / ny]);
    function one(i, j) {
      const at = (a, b) => V[b * (nx + 1) + a], poly = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), w = Math.ceil(Math.max(...xs)) - x0, h = Math.ceil(Math.max(...ys)) - y0;
      if (w < 2 || h < 2 || !has(x0, y0, w, h)) return false;
      const cut = hot => { const p = canvas(w, h), c = p.getContext('2d'); c.translate(-x0, -y0); c.beginPath(); poly.forEach((q, m) => m ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.save(); c.clip(); c.drawImage(cv, x0, y0, w, h, x0, y0, w, h); c.restore();
        c.globalCompositeOperation = 'source-atop'; c.lineJoin = 'round'; c.strokeStyle = hot ? edge : 'rgba(10,6,8,.9)'; c.lineWidth = hot ? 5 : 4; c.stroke(); return p; };
      out.push({ hot: cut(true), cold: cut(false), w: w / K, h: h / K, x: (x0 + w / 2) / K + box.x, y: (y0 + h / 2) / K + box.y });
      return true;
    }
    return { list: out, step: max => { let made = 0; while (k < n && made < max) { if (one(k % nx, k / nx | 0)) made++; k++; } return k >= n; } };
  }
  // trajectoire d'un morceau : projection, chute, un petit rebond, puis il reste au sol
  function fly(p, t, g) {
    const dy = p.floor - p.y, T = (-p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 2 * g * dy))) / g;
    if (t < T) return { x: p.x + p.vx * t, y: p.y + p.vy * t + g * t * t / 2, a: p.va * t };
    const s = t - T, v = (p.vy + g * T) * 0.22, T2 = 2 * v / g, q = Math.min(s, T2);
    return { x: p.x + p.vx * (T + q * 0.4), y: p.floor - v * q + g * q * q / 2, a: p.va * (T + q * 0.3) };
  }
  function drawPieces(c, list, t, g, heat) {
    for (const p of list) {
      const s = t - p.d, q = s > 0 ? fly(p, s, g) : { x: p.x, y: p.y, a: 0 };
      c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.drawImage(p.cold, -p.w / 2, -p.h / 2, p.w, p.h);
      if (heat > 0.01) { c.globalAlpha *= heat; c.drawImage(p.hot, -p.w / 2, -p.h / 2, p.w, p.h); }
      c.restore();
    }
  }

  // ---------- les deux généraux ----------
  const viewOf = d => d.fy < -0.55 ? 'b' : (Math.abs(d.fx) > 0.62 ? 's' : 'f');
  function body(c, d, age) {                                          // corps sans son arme, pendant qu'il tombe à genoux
    const u = ease((age - T_BREAK) / (T_KNEE - T_BREAK)), view = d.cls === 'volcane' ? 'f' : viewOf(d), mir = view === 's' && d.fx < 0 ? -1 : 1;
    if (d.cls === 'volcane') {
      const k = age < T_BREAK ? 0.2 * ease(age / 0.18) : 0.2 + 0.8 * u;
      BD.volcane(c, { R: { st: 'die', sd: 1, tm: 1 - k, fx: 0, fy: 1, noW: age >= 0, quench: clamp((age - 0.7) / 1.0, 0, 1) }, t: d.seed + age * (age < T_KNEE ? 1 : 0.3), moving: false, dir: mir });
    } else {
      c.save(); c.translate(0, -24); if (mir < 0) c.scale(-1, 1);
      FX.cendrarNoW = true;
      FX.cendrar(c, { view: view, t: d.seed + age, act: { n: 'fall', u: age < T_BREAK ? 0.07 * ease(age / 0.18) : 0.07 + 0.43 * u } });
      FX.cendrarNoW = false; c.restore();
    }
  }
  const WPN = {
    cendrar: { box: { x: -190, y: -200, w: 380, h: 260 }, draw: (c, t) => FX.weapons.cendrar(c, t, 1), nx: 7, ny: 5, col: '#ffffff', edge: 'rgba(255,255,255,.95)', crack: 110 },
    volcane: { box: { x: -100, y: -300, w: 200, h: 420 }, draw: (c, t) => FX.weapons.volcane(c, t, true), nx: 4, ny: 8, col: '#ff9a1a', edge: 'rgba(255,170,40,.95)', crack: 90 }
  };
  // place de l'arme à l'instant de la mort (repère local du général)
  function weaponPlace(t) {
    const R = t.road, fx = R.fx || 0, fy = R.fy == null ? 1 : R.fy, view = fy < -0.55 ? 'b' : (Math.abs(fx) > 0.62 ? 's' : 'f'), mir = view === 's' && fx < 0 ? -1 : 1;
    if (R.cls === 'volcane') {
      const w = R.wExp && R.wseg;
      if (w) { const dx = w[2] - w[0], dy = w[3] - w[1]; return { x: w[0], y: w[1], a: Math.atan2(dx, -dy), k: clamp(Math.hypot(dx, dy) / 255, 0.35, 1.1) }; }
      return { x: 40 * mir, y: -20, a: 0.5 * mir, k: 0.6 };
    }
    const st = R.st, u = R.sd > 0 ? clamp(1 - R.tm / R.sd, 0, 1) : 0, map = { c1d: 'draw', c1o: 'open', c1s: 'sweep', c1h: 'hold', c1r: 'stow' };
    const a = R.wExp ? (map[st] ? { n: map[st], u: u } : { n: 'hold', u: 0.5 }) : null, pts = a && FX.cendrarWeapon && FX.cendrarWeapon(a, view);
    if (pts) { const p0 = pts[0], p1 = pts[1], dx = p0[0] - p1[0], dy = p0[1] - p1[1], k = Math.hypot(dx, dy) / 77 || 0.9;
      return { x: (p1[0] - dx * 58 / 77) * mir, y: p1[1] - dy * 58 / 77 - 24, a: Math.atan2(dx, -dy) * mir, k: k }; }
    return { x: -40 * mir, y: -70, a: 0.7 * mir, k: 0.85 };
  }

  function weaponPieces(d, max) {                                     // prépare les éclats de l'arme ; renvoie la liste quand tout est prêt
    const S = WPN[d.cls], W = d.w;
    if (!d.wjob) { d.wjob = shatter(paint(S.box, c => S.draw(c, d.seed)), S.box, S.nx, S.ny, 17 + (d.seed | 0), S.edge); return null; }
    if (!d.wjob.step(max)) return null;
    const r = rng(d.seed * 7 + 3 | 0), cos = Math.cos(W.a), sin = Math.sin(W.a), list = d.wjob.list;
    for (const p of list) {                                           // du repère de l'arme à celui du général, puis projection en tous sens
      const lx = p.x * W.k, ly = p.y * W.k; p.x = W.x + lx * cos - ly * sin; p.y = W.y + lx * sin + ly * cos; p.w *= W.k; p.h *= W.k;
      const ox = p.x - (W.x + 90 * W.k * sin), oy = p.y - (W.y - 90 * W.k * cos), n = Math.hypot(ox, oy) || 1, sp = 110 + r() * 260;
      p.vx = ox / n * sp; p.vy = oy / n * sp - 140 - r() * 160; p.va = (r() - 0.5) * 16; p.floor = FLOOR + 4 + r() * 46; p.d = 0;
    }
    return list;
  }
  function drawWeapon(c, d, age) {                                    // avant l'éclatement : elle tremble, des fissures de lumière la parcourent
    const S = WPN[d.cls], W = d.w, u = age / T_BREAK;
    d.wcv = paint(S.box, x => S.draw(x, d.seed + age), d.wcv);
    const x = d.wcv.getContext('2d'); x.save(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = '#ffffff'; x.lineJoin = 'round'; x.lineCap = 'round';
    const r = rng(99); const n = 2 + (u * 9 | 0);
    for (let i = 0; i < n; i++) { let px = (r() - 0.5) * 30, py = -S.crack - (r() - 0.5) * 40, a = r() * TAU; x.lineWidth = 5 - i * 0.3; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.3; px += Math.cos(a) * 22 * u; py += Math.sin(a) * 22 * u; x.lineTo(px, py); } x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,' + 0.75 * ease((u - 0.65) / 0.35) + ')'; x.fillRect(-500, -500, 1000, 1000); x.restore();
    c.save(); c.translate(W.x + Math.sin(age * 90) * 4 * u, W.y + Math.cos(age * 77) * 3 * u); c.rotate(W.a); c.scale(W.k, W.k); c.drawImage(d.wcv, S.box.x, S.box.y, S.box.w, S.box.h); c.restore();
  }
  // la flamme de l'âme : elle jaillit de l'arme brisée, monte, vacille et s'éteint
  function soul(c, d, age) {
    const s = age - T_BREAK; if (s < 0 || s > 1.5) return; const W = d.w, x = W.x + Math.sin(W.a) * 90 * W.k + Math.sin(s * 9) * 8 * s, y = W.y - Math.cos(W.a) * 90 * W.k - 110 * ease(s / 1.3);
    const a = 1 - ease((s - 0.8) / 0.7), r = (26 + 8 * Math.sin(s * 30)) * (1 - 0.65 * ease((s - 0.6) / 0.9));
    c.save(); c.globalAlpha *= a;
    c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r * 2.6); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, d.cls === 'volcane' ? 'rgba(255,140,30,.7)' : 'rgba(225,215,255,.7)'); g.addColorStop(1, 'rgba(255,120,60,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, TAU); c.fill();
    c.fillStyle = d.cls === 'volcane' ? '#ffb040' : '#f4efff'; c.beginPath(); c.moveTo(x, y - r * 2.1); c.bezierCurveTo(x + r * 1.1, y - r * 0.6, x + r * 0.8, y + r * 0.8, x, y + r * 0.8); c.bezierCurveTo(x - r * 0.8, y + r * 0.8, x - r * 1.1, y - r * 0.6, x, y - r * 2.1); c.fill();
    c.restore();
  }
  function burst(c, d, age) {                                         // éclair et onde au moment où l'arme cède
    const s = age - T_BREAK; if (s < 0 || s > 0.45) return; const W = d.w, x = W.x + Math.sin(W.a) * 90 * W.k, y = W.y - Math.cos(W.a) * 90 * W.k, u = s / 0.45;
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, 120); g.addColorStop(0, 'rgba(255,255,255,' + (1 - u) + ')'); g.addColorStop(1, 'rgba(255,190,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 120, 0, TAU); c.fill();
    c.strokeStyle = WPN[d.cls].col; c.globalAlpha *= 1 - u; c.lineWidth = 12 * (1 - u) + 2; c.beginPath(); c.arc(x, y, 30 + 210 * ease(u), 0, TAU); c.stroke(); c.restore();
  }

  // Volcane : blocs tirés de son corps refroidi
  function chunks(d, max) {
    if (!d.cjob) { const cv = paint(BOX, x => body(x, d, T_END)); tint(cv, 'rgba(22,16,20,.42)'); d.cjob = shatter(cv, BOX, 10, 11, 41, 'rgba(255,120,20,.95)'); return null; }
    if (!d.cjob.step(max)) return null;
    const r = rng(31 + (d.seed | 0));
    for (const p of d.cjob.list) { p.vx = p.x * (0.7 + r() * 1.8) + (r() - 0.5) * 170; p.vy = -40 - r() * 190; p.va = (r() - 0.5) * 9; p.d = r() * 0.12 + clamp((p.y + 200) / 900, 0, 0.25); p.floor = Math.max(p.y, FLOOR - 4 - r() * 34 * clamp(1 - Math.abs(p.x) / 90, 0, 1) + r() * 26); }
    return d.cjob.list;
  }
  function crumble(c, d, age) {
    if (!d.chunks) d.chunks = chunks(d, 1e9);                        // secours si la préparation n'est pas finie
    const s = age - T_END, heat = 1 - ease(s / 1.3);
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, FLOOR, 4, 0, FLOOR, 130); g.addColorStop(0, 'rgba(255,120,20,' + 0.55 * heat * ease(s / 0.3) + ')'); g.addColorStop(1, 'rgba(255,40,0,0)'); c.fillStyle = g; c.save(); c.translate(0, FLOOR); c.scale(1, 0.34); c.translate(0, -FLOOR); c.beginPath(); c.arc(0, FLOOR, 130, 0, TAU); c.fill(); c.restore(); c.restore();
    drawPieces(c, d.chunks, s, 900, heat);
    for (let i = 0; i < 9; i++) { const v = (s - 0.25 - i * 0.06) / 1.6; if (v <= 0 || v >= 1) continue; const x = Math.sin(i * 4.7) * 70 + Math.sin(v * 5 + i) * 10, y = FLOOR - 10 - v * 130, r = 12 + v * 30; const g2 = c.createRadialGradient(x, y, 1, x, y, r); g2.addColorStop(0, 'rgba(40,32,38,' + 0.5 * (1 - v) + ')'); g2.addColorStop(1, 'rgba(40,32,38,0)'); c.fillStyle = g2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  }
  // Cendrar : le corps se défait en cendre blanche, de la tête vers les pieds, et laisse un tas de cendre
  function ashes(c, d, age) {
    const CELL = 11;
    if (!d.cells) {
      const cv = paint(BOX, x => body(x, d, T_END)), white = canvas(cv.width, cv.height), w = white.getContext('2d'); w.drawImage(cv, 0, 0); tint(white, 'rgba(246,241,234,.82)');
      const has = filled(cv), r = rng(77 + (d.seed | 0)), px = CELL * K; let top = 1e9, bot = -1e9; d.cells = [];
      for (let y = 0; y < cv.height; y += px) for (let x = 0; x < cv.width; x += px) if (has(x, y, px, px)) { d.cells.push({ sx: x, sy: y, x: x / K + BOX.x, y: y / K + BOX.y }); top = Math.min(top, y); bot = Math.max(bot, y); }
      for (const q of d.cells) { q.d = (q.sy - top) / Math.max(1, bot - top) * 1.25 + r() * 0.3; q.vx = (r() - 0.35) * 55; q.vy = -35 - r() * 80; q.ph = r() * TAU; }
      d.cv = cv; d.white = white;
    }
    const s = age - T_END, px = CELL * K, mound = ease(s / 1.6);
    c.save(); c.globalAlpha *= 0.95; for (let i = 0; i < 7; i++) { const x = Math.sin(i * 2.6) * 34, y = FLOOR - 2 + Math.cos(i * 3.9) * 7, rx = (20 + (i % 3) * 9) * mound; if (rx < 1) continue; c.fillStyle = i % 2 ? '#d9d2cc' : '#f1ece6'; c.beginPath(); c.ellipse(x, y, rx, rx * 0.34, 0, 0, TAU); c.fill(); } c.restore();
    for (const q of d.cells) {
      const v = s - q.d;
      if (v <= 0) c.drawImage(d.cv, q.sx, q.sy, px, px, q.x, q.y, CELL + 0.6, CELL + 0.6);
      else if (v < 1.1) { const u = v / 1.1, z = CELL * (1 - 0.8 * u); c.save(); c.globalAlpha *= 1 - u * u; c.drawImage(d.white, q.sx, q.sy, px, px, q.x + q.vx * v + Math.sin(q.ph + v * 6) * 9 * u, q.y + q.vy * v - 30 * v * v, z, z); c.restore(); }
    }
    if (WB.cendrarFeu && s < 1.6) for (let i = 0; i < 4; i++) {       // flammes blanches sur la ligne où le corps se défait
      const front = -150 + 165 * clamp(s / 1.4, 0, 1), F = WB.cendrarFeu, cv = F.flame(i % 3, d.seed + age * 0.9 + i * 0.3, false), h = 62 + (i % 2) * 22, w = h * F.CW / F.CH;
      c.save(); c.globalAlpha *= 0.9 * (1 - ease((s - 1.1) / 0.5)) * ease(s / 0.2); c.drawImage(cv, (i - 1.5) * 30 - w / 2, front + Math.sin(i * 3) * 10 - h * F.CB / F.CH, w, h); c.restore();
    }
  }

  function drawDeath(c, G, d) {
    const age = G.t - d.t0; if (age < 0 || age > LIFE) return;
    if (!d.shards && age < T_BREAK) d.shards = weaponPieces(d, 3);
    if (d.cls === 'volcane' && !d.chunks && age > T_KNEE - 0.35 && age < T_END) d.chunks = chunks(d, 6);
    if (age >= T_BREAK && !d.broke) { d.broke = 1; if (!d.shards) { weaponPieces(d, 1e9); d.shards = weaponPieces(d, 1e9); } G.shake(13); sfx(G, 'boom'); sfx(G, 'el_metal'); }
    if (age >= T_END && !d.fell) { d.fell = 1; if (d.cls === 'volcane') { G.shake(8); sfx(G, 'wall'); sfx(G, 'boom'); } else sfx(G, 'el_vanish'); }
    c.save(); c.translate(d.x, d.y); c.scale(d.sc, d.sc); c.globalAlpha = 1 - ease((age - (LIFE - 0.9)) / 0.9);
    const shade = age < T_END ? 1 : (d.cls === 'volcane' ? 1 - 0.5 * ease((age - T_END) / 0.5) : 1 - ease((age - T_END) / 1.2));
    c.fillStyle = 'rgba(0,0,0,' + 0.3 * shade + ')'; c.beginPath(); c.ellipse(0, FLOOR, 58, 13, 0, 0, TAU); c.fill();
    if (age < T_END) {
      const shake = age < T_BREAK ? 3 * age / T_BREAK : (age > T_KNEE ? 4 * (age - T_KNEE) / (T_END - T_KNEE) : 0);
      d.bcv = paint(BOX, x => body(x, d, age), d.bcv);
      if (d.cls === 'volcane') tint(d.bcv, 'rgba(22,16,20,' + 0.42 * ease((age - 0.7) / (T_END - 0.7)) + ')');
      else tint(d.bcv, 'rgba(246,241,234,' + 0.55 * ease((age - T_KNEE) / (T_END - T_KNEE)) + ')');
      const hit = age > T_BREAK && age < T_BREAK + 0.25 ? 1 - (age - T_BREAK) / 0.25 : 0; if (hit) tint(d.bcv, 'rgba(255,255,255,' + 0.8 * hit + ')');
      c.drawImage(d.bcv, BOX.x + Math.sin(age * 70) * shake, BOX.y, BOX.w, BOX.h);
    } else if (d.cls === 'volcane') crumble(c, d, age); else ashes(c, d, age);
    if (age >= T_BREAK) drawPieces(c, d.shards, age - T_BREAK, 1100, 1 - ease((age - T_BREAK - 0.2) / 1.4));
    else drawWeapon(c, d, age);
    soul(c, d, age); burst(c, d, age);
    c.restore();
  }

  // ---------- branchements ----------
  const prevKill = WB.roadKill;
  WB.roadKill = function (t, killer, ab) {
    const G = WB.G, R = G && G.road, cls = t && t.road && t.road.cls;
    if (!R || !GEN[cls] || t.road.summon) return prevKill(t, killer, ab);
    const d = { cls: cls, x: t.x, y: t.y, sc: t.scale || 0.72, fx: t.road.fx || 0, fy: t.road.fy == null ? 1 : t.road.fy, w: weaponPlace(t), t0: G.t, seed: 1 + (t.id || 0) };
    const fx = G.fx; G.fx = () => {};                                // sans la gerbe bleue des soldats de foudre
    let out; try { out = prevKill(t, killer, ab); } finally { G.fx = fx; }
    const C = R.corpses, last = C[C.length - 1]; if (last && last.cls === cls) C.pop();
    (R.deaths = R.deaths || []).push(d); G.shake(8); sfx(G, 'el_metal');
    return out;
  };
  const prevList = WB.roadYList;
  WB.roadYList = function (items, G, time) {
    if (prevList) prevList(items, G, time);
    const R = G.road, L = R && R.deaths; if (!L) return;
    for (let i = L.length - 1; i >= 0; i--) { const d = L[i]; if (G.t - d.t0 > LIFE) { L.splice(i, 1); continue; } items.push({ y: d.y + 6, draw: c => drawDeath(c, G, d) }); }
  };

  // ---------- coup reçu sur le corps ----------
  const HIT = 0.32;
  const prevSF = WB.shieldFilter;
  WB.shieldFilter = function (t, amt, src, ab, opt) {
    const out = prevSF ? prevSF(t, amt, src, ab, opt) : amt;
    const G = WB.G, R = t && t.road;
    if (G && R && GEN[R.cls] && out > 0 && !(opt && opt.dot) && !(G.t - R.react < 0.3)) {
      let dx = src ? t.x - src.x : 0, dy = src ? t.y - src.y : 1; const n = Math.hypot(dx, dy) || 1;
      R.react = G.t; R.reactX = dx / n; R.reactY = dy / n; R.reactK = clamp(0.55 + out / (t.maxhp * 0.04), 0.55, 1.25);
    }
    return out;
  };
  const prevDraw = WB.roadDrawFoe;
  WB.roadDrawFoe = function (ctx, f, G, time) {
    const R = f.road, s = GEN[R.cls] ? G.t - R.react : -1;
    if (!(s >= 0 && s < HIT)) { prevDraw(ctx, f, G, time); return; }
    const u = s / HIT, p = u < 0.18 ? u / 0.18 : Math.pow(1 - (u - 0.18) / 0.82, 2) * Math.cos((u - 0.18) * 7), k = R.reactK * p, sc = f.scale || 1;
    ctx.save();
    ctx.translate(f.x + R.reactX * 24 * k, f.y + 20 * sc + R.reactY * 13 * k);      // recul, buste rejeté autour des pieds, corps écrasé puis relâché
    ctx.rotate(R.reactX * 0.19 * k); ctx.scale(1 + 0.09 * k, 1 - 0.12 * k); ctx.translate(-f.x, -f.y - 20 * sc);
    prevDraw(ctx, f, G, time);
    ctx.restore();
    const fire = R.cls === 'volcane', r = rng(1 + (R.react * 1000 | 0) % 9973);      // éclats arrachés du corps : basalte chaud, ou cendre blanche
    ctx.save(); ctx.translate(f.x, f.y - 55 * sc);
    for (let i = 0; i < 11; i++) {
      const a = Math.atan2(R.reactY, R.reactX) + (r() - 0.5) * 2.2, v = 70 + r() * 150, x = Math.cos(a) * (16 + v * s), y = Math.sin(a) * (10 + v * s * 0.6) - 60 * s + 420 * s * s, z = (3 + r() * 5) * (1 - u * 0.6);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + s * 14); ctx.globalAlpha = 1 - u * u; ctx.beginPath(); ctx.moveTo(-z, -z * 0.5); ctx.lineTo(z, -z * 0.2); ctx.lineTo(z * 0.1, z); ctx.closePath();
      ctx.fillStyle = fire ? '#2a2328' : '#fbf7f1'; ctx.fill(); ctx.strokeStyle = fire ? '#ff9a2a' : '#8d7f88'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    }
    if (u < 0.4) { const g = ctx.createRadialGradient(-R.reactX * 18, -R.reactY * 10, 0, -R.reactX * 18, -R.reactY * 10, 34); g.addColorStop(0, 'rgba(255,255,255,' + (1 - u / 0.4) + ')'); g.addColorStop(1, fire ? 'rgba(255,120,20,0)' : 'rgba(210,200,255,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-R.reactX * 18, -R.reactY * 10, 34, 0, TAU); ctx.fill(); }
    ctx.restore();
  };
})(window.WB);
