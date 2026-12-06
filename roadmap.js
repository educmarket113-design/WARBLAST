'use strict';
// Road Game : cartes et ambiance du Royaume de la Foudre (niveau 1). Tout est dessiné en 2D par le code.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, GW = 72, GH = 44, PI2 = Math.PI * 2;
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; };
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ---------- sprites du royaume ----------
  WB.buildStormSprites = function () {
    const S = { floors: [], wall: null, wall2: null, water: null, rock: null, trees: [], houses: [], grass: [], arena: 'storm', storm: true };
    const R = rng(77);
    const noise = (c, n, cols, rmin, rmax) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.beginPath(); c.arc(R() * TS, R() * TS, rmin + R() * (rmax - rmin), 0, PI2); c.fill(); } };
    for (let v = 0; v < 5; v++) S.floors.push(mk(TS, TS, c => {
      c.fillStyle = ['#2a3142', '#262d3d', '#2d3547', '#232a39', '#1f2432'][v]; c.fillRect(0, 0, TS, TS);
      c.strokeStyle = '#161b27'; c.lineWidth = 2; c.strokeRect(1, 1, TS - 2, TS - 2);
      noise(c, 14, ['rgba(120,160,255,.05)', 'rgba(0,0,0,.14)'], 1, 4);
      if (v === 1 || v === 3) { c.strokeStyle = 'rgba(90,170,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(8, 32); c.lineTo(24, 32); c.lineTo(30, 20); c.lineTo(46, 20); c.lineTo(52, 32); c.lineTo(58, 32); c.stroke(); c.fillStyle = 'rgba(160,220,255,.7)'; c.beginPath(); c.arc(30, 20, 2.2, 0, PI2); c.arc(52, 32, 2.2, 0, PI2); c.fill(); }
      if (v === 2) { c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(12, 10); c.lineTo(26, 28); c.lineTo(20, 44); c.stroke(); }
      if (v === 4) { c.fillStyle = 'rgba(80,120,200,.18)'; c.beginPath(); c.ellipse(34, 36, 20, 9, 0.2, 0, PI2); c.fill(); }
    }));
    S.wall = mk(TS, TS, c => {   // montagne de basalte, veinée d'énergie
      c.fillStyle = '#10131c'; c.fillRect(0, 0, TS, TS); noise(c, 18, ['#1a1f2c', '#232a3a', '#0c0f16'], 6, 14);
      c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(0, 10); c.lineTo(20, 0); c.lineTo(34, 8); c.lineTo(0, 24); c.fill();
      c.strokeStyle = 'rgba(80,160,255,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(8, TS); c.lineTo(16, 40); c.lineTo(12, 26); c.lineTo(26, 12); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, TS - 10, TS, 10);
    });
    S.wall2 = mk(TS, TS, c => {  // barrière énergétique
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(2, 42, TS - 4, 12);
      c.fillStyle = '#3a4560'; for (const x of [6, 58]) c.fillRect(x - 5, 6, 10, 48);
      const g = c.createLinearGradient(0, 0, TS, 0); g.addColorStop(0, 'rgba(70,160,255,.0)'); g.addColorStop(0.5, 'rgba(120,200,255,.55)'); g.addColorStop(1, 'rgba(70,160,255,.0)');
      c.fillStyle = g; c.fillRect(6, 10, TS - 12, 40); c.strokeStyle = '#cfeaff'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(8, 16 + i * 10); c.lineTo(TS - 8, 16 + i * 10); c.stroke(); }
    });
    S.water = mk(TS, TS, c => { c.fillStyle = '#06080f'; c.fillRect(0, 0, TS, TS); noise(c, 8, ['rgba(70,110,200,.12)'], 4, 12); });
    S.rock = mk(TS, TS, c => {   // colonne brisée
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(34, 52, 24, 8, 0, 0, PI2); c.fill();
      c.fillStyle = '#5a6480'; c.strokeStyle = '#161b27'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(14, 52); c.lineTo(16, 24); c.lineTo(26, 12); c.lineTo(34, 20); c.lineTo(44, 8); c.lineTo(52, 26); c.lineTo(50, 52); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(24, 50); c.lineTo(24, 24); c.moveTo(34, 50); c.lineTo(34, 24); c.moveTo(42, 50); c.lineTo(44, 22); c.stroke();
      c.strokeStyle = 'rgba(90,170,255,.6)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(30, 50); c.lineTo(36, 36); c.lineTo(31, 26); c.stroke();
    });
    for (let v = 0; v < 3; v++) S.trees.push(mk(128, 128, c => {   // tour métallique qui attire la foudre
      const cx = 64, by = 96, h = 78 + v * 8;
      c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(cx + 12, by + 2, 26, 9, 0, 0, PI2); c.fill();
      c.strokeStyle = '#7e8aa6'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 18, by); c.lineTo(cx - 5, by - h); c.moveTo(cx + 18, by); c.lineTo(cx + 5, by - h); c.stroke();
      c.lineWidth = 2; for (let i = 1; i < 6; i++) { const y = by - h * i / 6, w = 18 - 13 * i / 6; c.beginPath(); c.moveTo(cx - w, y); c.lineTo(cx + w, y + 0); c.lineTo(cx - w + 2, y - h / 12); c.stroke(); }
      c.fillStyle = '#2c3446'; c.fillRect(cx - 24, by - 8, 48, 10);
      c.strokeStyle = '#cfe6ff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx, by - h); c.lineTo(cx, by - h - 16); c.stroke();
      const g = c.createRadialGradient(cx, by - h - 18, 1, cx, by - h - 18, 16); g.addColorStop(0, 'rgba(210,240,255,.95)'); g.addColorStop(1, 'rgba(80,160,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, by - h - 18, 16, 0, PI2); c.fill();
    }));
    const roofs = [['#39425a', '#2a3248', '#1c2336', '#0f1420'], ['#33403f', '#26332f', '#18211f', '#0e1413'], ['#40384a', '#2f2a3a', '#1f1b29', '#120f18']];
    for (const rf of roofs) S.houses.push(mk(TS * 6 + 24, TS * 4 + 30, (c, w, h) => {
      const X = 12, Y = 8, PW = TS * 6, PH = TS * 4;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(X + 10, Y + 16, PW, PH);
      c.fillStyle = '#10141e'; c.fillRect(X - 6, Y - 6, PW + 12, PH + 12);
      let g = c.createLinearGradient(0, Y, 0, Y + PH); g.addColorStop(0, rf[0]); g.addColorStop(1, rf[2]); c.fillStyle = g; c.fillRect(X, Y, PW, PH);
      c.strokeStyle = rf[3]; c.globalAlpha = 0.5; c.lineWidth = 1.6; for (let yy = 12; yy < PH; yy += 14) { c.beginPath(); c.moveTo(X + 3, Y + yy); c.lineTo(X + PW - 3, Y + yy); c.stroke(); } c.globalAlpha = 1;
      c.fillStyle = rf[3]; for (const [hx, hy, hw, hh] of [[40, 30, 70, 46], [250, 120, 90, 60], [180, 20, 50, 30]]) { c.fillRect(X + hx, Y + hy, hw, hh); c.strokeStyle = '#05070b'; c.lineWidth = 2; c.strokeRect(X + hx, Y + hy, hw, hh); }
      c.strokeStyle = 'rgba(100,180,255,.65)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X + 70, Y + 60); c.lineTo(X + 90, Y + 40); c.lineTo(X + 140, Y + 70); c.stroke();
      c.strokeStyle = '#05070b'; c.lineWidth = 3; c.strokeRect(X - 6, Y - 6, PW + 12, PH + 12);
    }));
    S.hwall = mk(TS, TS, c => { c.fillStyle = '#12161f'; c.fillRect(0, 0, TS, TS); c.fillStyle = '#272e40'; c.fillRect(0, 0, TS, TS - 14); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; for (let r = 0; r < 3; r++) { c.beginPath(); c.moveTo(0, 10 + r * 14); c.lineTo(TS, 10 + r * 14); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(0, 0, TS, 3); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, TS - 14, TS, 14); });
    S.hfloor = [0, 1].map(v => mk(TS, TS, c => { c.fillStyle = v ? '#3a3026' : '#40352a'; c.fillRect(0, 0, TS, TS); c.strokeStyle = '#1f1812'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, k * 16); c.lineTo(TS, k * 16); c.stroke(); } noise(c, 6, ['rgba(0,0,0,.18)', 'rgba(255,255,255,.04)'], 1, 4); }));
    S.hdoor = mk(TS, TS, c => { c.fillStyle = '#10141e'; c.fillRect(0, 0, 10, TS); c.fillRect(TS - 10, 0, 10, TS); c.fillRect(0, 0, TS, 12); c.fillStyle = '#2a3144'; c.fillRect(3, 3, 6, TS - 3); c.fillRect(TS - 9, 3, 6, TS - 3); });
    return S;
  };

  // ---------- cartes ----------
  const MAPS = {};
  WB.ROAD_MAPS = MAPS; WB.ROAD_MAP_THEME = {}; WB.ROAD_THEMES = {}; WB.ROAD_MAP_DIMS = {};   // ROAD_MAP_DIMS[carte] = {w, h} : carte plus grande que 72x44   // roadice.js y ajoute ses cartes et son thème
  function builder(W, seed) {
    const GW = W.gw, GH = W.gh, g = W.g, room = W.room, R = rng(seed);
    const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < GW && y < GH) g[y * GW + x] = v; };
    const get = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH) ? 1 : g[y * GW + x];
    const rect = (x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i > 0 && y + j > 0 && x + i < GW - 1 && y + j < GH - 1) set(x + i, y + j, v); };
    const circle = (cx, cy, r, v) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r && x > 0 && y > 0 && x < GW - 1 && y < GH - 1) set(x, y, v); };
    let hid = 0;
    const house = (x, y, style) => {
      rect(x - 1, y - 1, 8, 8, 0); const id = ++hid, HW = 6, HH = 5;
      for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) set(x + i, y + j, 4);
      for (let j = 1; j <= 3; j++) for (let i = 1; i <= 4; i++) { set(x + i, y + j, 0); room[(y + j) * GW + x + i] = id; }
      set(x + 2, y + 4, 0); room[(y + 4) * GW + x + 2] = id;
      set(x + 3, y + 1, 4); set(x + 3, y + 2, 4); room[(y + 1) * GW + x + 3] = 0; room[(y + 2) * GW + x + 3] = 0;
      W.houses.push({ tx: x, ty: y, w: HW, h: HH, id: id, style: style || 0 });
      return { door: { x: (x + 2) * TS + TS / 2, y: (y + 4) * TS + TS / 2 }, inside: { x: (x + 2.5) * TS, y: (y + 2.4) * TS } };
    };
    const px = (tx, ty) => ({ x: tx * TS + TS / 2, y: ty * TS + TS / 2 });
    const scatter = (code, n, avoid, bounds) => {
      for (let t = 0, k = 0; k < n && t < 3000; t++) {
        const x = 2 + Math.floor(R() * (GW - 4)), y = 2 + Math.floor(R() * (GH - 4)); if (get(x, y) !== 0 || room[y * GW + x]) continue;
        let bad = false; for (const a of avoid) if (Math.hypot(a.tx - x, a.ty - y) < (a.r || 3)) { bad = true; break; }
        if (bounds && !bounds(x, y)) continue; if (bad) continue; set(x, y, code); k++;
      }
    };
    return { set: set, get: get, rect: rect, circle: circle, house: house, px: px, scatter: scatter, R: R };
  }
  function finish(W, B, keep) {
    // connectivité depuis le départ : tout sol inatteignable devient mur (les cases listées dans keep sont des points qui doivent rester atteignables)
    const GW = W.gw, GH = W.gh, g = W.g, s = W.pts.start, sx = Math.floor(s.x / TS), sy = Math.floor(s.y / TS);
    const seen = new Uint8Array(GW * GH), q = [sy * GW + sx]; seen[q[0]] = 1;
    for (const e of (W.pts.keepSeeds || [])) { const i0 = e[1] * GW + e[0]; if (!seen[i0] && g[i0] === 0) { seen[i0] = 1; q.push(i0); } }   // zones scellées à conserver (ex. salle d'une cinématique)
    for (let h = 0; h < q.length; h++) { const c = q[h], x = c % GW, y = (c / GW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if ((B.get(nx, ny) === 0 || B.get(nx, ny) === 6) && !seen[ny * GW + nx]) { seen[ny * GW + nx] = 1; q.push(ny * GW + nx); } } }
    for (let i = 0; i < g.length; i++) if (g[i] === 0 && !seen[i]) { g[i] = 1; W.room[i] = 0; }
    W.reach = seen;
  }
  MAPS.village = function (W, B) {
    B.rect(1, 1, GW - 2, GH - 2, 1);
    B.rect(3, 19, 66, 7, 0); B.rect(3, 15, 10, 15, 0); B.circle(36, 22, 7, 0);
    const hA = B.house(8, 4, 0); B.rect(10, 9, 3, 10, 0);
    const hB = B.house(24, 30, 1); B.rect(26, 26, 3, 5, 0);
    const hC = B.house(40, 4, 2); B.rect(42, 9, 3, 10, 0);
    const hD = B.house(56, 30, 0); B.rect(58, 26, 3, 5, 0);
    B.rect(50, 2, 20, 16, 2); B.rect(55, 5, 12, 8, 0); B.rect(60, 13, 3, 6, 0);        // gouffre, plate-forme de la tour, pont
    B.circle(14, 35, 6.5, 0); B.rect(13, 26, 3, 4, 0);                                   // place de la vague
    B.rect(60, 17, 9, 11, 0);                                                              // entrée de la prison
    B.rect(13, 11, 29, 3, 0);                                                              // ruelle nord : deuxième chemin, relie les deux maisons du nord
    B.rect(30, 5, 7, 4, 0); B.rect(33, 9, 2, 2, 0);                                        // cache secrète nord
    B.rect(31, 33, 8, 5, 0); B.rect(34, 30, 2, 3, 0);                                      // cache secrète sud, sous la place
    const pts = W.pts = { start: B.px(5, 22), hA: hA, frag1: { x: hA.inside.x, y: hA.inside.y + 8 }, tower: B.px(61, 8), frag2: B.px(61, 8), wave: B.px(14, 35), frag3: B.px(14, 35), prison: B.px(66, 22), hB: hB, hC: hC, hD: hD, patrolA: B.px(24, 22), patrolB: B.px(44, 22) };
    for (const [x, y] of [[57, 5], [57, 12], [66, 5], [66, 12], [28, 18], [47, 18], [20, 26], [52, 26], [66, 18], [66, 26], [8, 19]]) if (B.get(x, y) === 0) B.set(x, y, 3);
    Object.assign(pts, { crates: [[27, 11], [27, 12], [27, 13], [33, 10], [34, 10], [34, 31], [35, 31]], caches: [B.px(33, 7), B.px(35, 35)], ambush: [{ x: B.px(20, 12).x, y: B.px(20, 12).y, r: 150, from: [[26, 12], [14, 12], [24, 12]], list: ['soldier', 'soldier', 'archer'], txt: 'Embuscade dans la ruelle !' }], elite: [{ x: B.px(49, 22).x, y: B.px(49, 22).y, r: 300, at: [[58, 21], [58, 24], [60, 22]], list: ['brute', 'soldier', 'archer'], txt: 'Une brute d\'élite bloque la rue.' }], hazards: [{ x: B.px(33, 22).x, y: B.px(33, 22).y - 40, r: 62 }, { x: B.px(40, 22).x, y: B.px(40, 22).y + 40, r: 62 }] });
    const av = [pts.start, pts.frag1, pts.tower, pts.wave, pts.prison, pts.patrolA, pts.patrolB, hA.door, hB.door, hC.door, hD.door, B.px(20, 12), B.px(27, 12), B.px(34, 12), B.px(33, 7), B.px(35, 35), B.px(33, 22), B.px(40, 22)].map(p => ({ tx: Math.floor(p.x / TS), ty: Math.floor(p.y / TS), r: 4 }));
    B.scatter(5, 40, av); B.scatter(3, 14, av);
    W.spawns = [pts.start, B.px(6, 17), B.px(6, 27), B.px(8, 22)];
  };
  MAPS.prison = function (W, B) {
    B.rect(1, 1, GW - 2, GH - 2, 1);
    B.rect(3, 19, 7, 7, 0); B.rect(10, 12, 26, 20, 0);
    B.rect(12, 3, 9, 7, 0); B.rect(15, 10, 3, 2, 0); B.rect(25, 34, 9, 7, 0); B.rect(28, 32, 3, 2, 0); B.rect(27, 3, 9, 7, 0); B.rect(30, 10, 3, 2, 0);
    B.rect(36, 20, 10, 4, 0); B.rect(46, 15, 10, 14, 0); B.rect(56, 20, 4, 4, 0); B.rect(60, 17, 9, 10, 0);
    B.rect(3, 34, 9, 8, 0); B.rect(9, 30, 3, 5, 0);
    B.rect(59, 20, 1, 4, 6);   // grille de la cellule principale
    B.rect(38, 8, 8, 5, 0); B.rect(40, 13, 2, 7, 0);   // cellule secrète au nord du couloir, fermée par des barricades
    for (const [x, y] of [[14, 15], [20, 15], [26, 15], [32, 15], [14, 28], [20, 28], [26, 28], [32, 28], [18, 22], [28, 22]]) B.set(x, y, 5);
    const pts = W.pts = { start: B.px(5, 22), gens: [B.px(16, 6), B.px(31, 6), B.px(29, 37)], mech: B.px(51, 22), cell: B.px(65, 21), gate: B.px(59, 22), safe: B.px(7, 38), guard: B.px(22, 22) };
    Object.assign(pts, { crates: [[40, 16], [41, 16]], caches: [B.px(42, 10)], ambush: [{ x: B.px(41, 22).x, y: B.px(41, 22).y, r: 150, from: [[30, 20], [30, 24], [32, 22]], list: ['soldier', 'soldier', 'mage'], txt: 'Les gardes se referment derrière toi !' }], hazards: [{ x: B.px(50, 18).x, y: B.px(50, 18).y, r: 60 }, { x: B.px(50, 26).x, y: B.px(50, 26).y, r: 60 }] });
    W.gate = [[59, 20], [59, 21], [59, 22], [59, 23]];
    W.spawns = [pts.start];
  };
  MAPS.palace = function (W, B) {
    B.rect(1, 1, GW - 2, GH - 2, 1);
    B.rect(3, 17, 10, 10, 0); B.rect(13, 8, 22, 28, 0); B.rect(35, 20, 3, 4, 0); B.rect(37, 10, 22, 24, 0); B.rect(59, 19, 8, 6, 0); B.rect(66, 19, 4, 6, 0);
    B.rect(15, 2, 10, 5, 0); B.rect(19, 7, 2, 1, 0);   // chambre secrète au nord de la salle du trône
    for (const [x, y] of [[16, 12], [16, 32], [24, 12], [24, 32], [30, 18], [30, 26], [20, 22]]) B.set(x, y, 3);
    for (const [x, y] of [[42, 14], [42, 30], [54, 14], [54, 30], [48, 22]]) B.set(x, y, 5);
    W.gate = []; for (const x of [60, 62, 64]) for (let y = 19; y <= 24; y++) { B.set(x, y, 6); W.gate.push([x, y]); }
    const pts = W.pts = { start: B.px(5, 22), gens: [B.px(44, 12), B.px(44, 32), B.px(56, 22)], consoles: [B.px(57, 12), B.px(57, 32), B.px(58, 17)], waveC: B.px(47, 22), heart: B.px(68, 22), outer: B.px(24, 22), gateX: B.px(36, 22) };
    Object.assign(pts, { crates: [[19, 7], [20, 7]], caches: [B.px(20, 4)], ambush: [{ x: B.px(37, 22).x, y: B.px(37, 22).y, r: 140, from: [[31, 20], [31, 24], [30, 22]], list: ['soldier', 'soldier', 'brute'], txt: 'Embuscade dans la galerie !' }], elite: [{ x: B.px(46, 22).x, y: B.px(46, 22).y, r: 280, at: [[54, 20], [54, 24], [56, 22]], list: ['guard', 'mage', 'archer'], txt: 'La garde d\'élite du palais se dresse devant toi.' }], hazards: [{ x: B.px(44, 17).x, y: B.px(44, 17).y, r: 58 }, { x: B.px(44, 28).x, y: B.px(44, 28).y, r: 58 }] });
    W.spawns = [pts.start];
  };
  MAPS.hall = function (W, B) {
    B.rect(1, 1, GW - 2, GH - 2, 1); B.circle(36, 22, 17, 0);
    for (let k = 0; k < 8; k++) { const a = k * PI2 / 8 + Math.PI / 8; B.set(Math.round(36 + Math.cos(a) * 12), Math.round(22 + Math.sin(a) * 12), 5); }
    B.rect(35, 21, 2, 2, 1);
    const pts = W.pts = { start: B.px(36, 37), boss: B.px(36, 14), center: { x: 36 * TS, y: 22 * TS } };
    W.spawns = [pts.start, B.px(34, 37), B.px(38, 37), B.px(36, 35)];
  };

  WB.makeRoadWorld = function (mapId, seed) {
    const W = WB.makeWorld('donjon', 5, WB.ROAD_MAP_DIMS[mapId]);   // on réutilise toute la mécanique de monde puis on remplace la grille
    W.g.fill(1); W.room.fill(0); W.grass.fill(0); W.houses.length = 0; W.vents.length = 0; W.torches.length = 0; W.spiderHomes.length = 0;
    const th = WB.ROAD_MAP_THEME[mapId];
    W.arena = th || 'storm'; W.mapId = mapId; W.storm = !th; W.theme = th || 'storm';
    const B = builder(W, seed || 9); MAPS[mapId](W, B);
    finish(W, B);
    W.sprites = th ? WB.ROAD_THEMES[th]() : WB.buildStormSprites();
    return W;
  };
})(window.WB);
