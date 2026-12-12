'use strict';
// Arènes premium : six arènes vastes (90 x 56 cases), chacune avec sa géométrie et son décor, débloquées à la fin d'un niveau du Road Game.
//  - Îles flottantes (Archipel Orageux, Couronne de Givre, Récif des Abysses) : le vide (code 7) bloque les pas mais pas les tirs, falaises dessinées sous les îles, ciel animé.
//  - Fortes et labyrinthes (Citadelle du Cœur électrique, Labyrinthe des Reflets, Trône des Abysses) : murs, salles, couloirs, barrières.
// Tout est dessiné par le code. Les codes de case sont ceux de world.js (0 sol, 1 mur, 2 eau/ralentissement, 3 grand décor, 5 petit décor, 6 barrière) + 7 vide.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, PI2 = Math.PI * 2, GWP = 90, GHP = 56;
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; };
  const rng = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const PREM = WB.PREMIUM = {}; WB.PREM_ORDER = [];
  const BRIDGE = 6, RUNE = 7;          // numéros de variantes de sol (fvar = variante + 1 → floors[5] pont, floors[6] dalle spéciale)

  // ---------- constructeur de grille ----------
  function builder(W, R) {
    const GW = W.gw, GH = W.gh, g = W.g, fv = W.fvar;
    const inb = (x, y) => x > 0 && y > 0 && x < GW - 1 && y < GH - 1;
    const set = (x, y, v) => { if (inb(x, y)) g[y * GW + x] = v; };
    const get = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH) ? 1 : g[y * GW + x];
    const B = {
      GW: GW, GH: GH, R: R, set: set, get: get, px: (tx, ty) => ({ x: tx * TS + TS / 2, y: ty * TS + TS / 2 }),
      rect: (x, y, w, h, v, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { set(x + i, y + j, v); if (k != null && inb(x + i, y + j)) fv[(y + j) * GW + x + i] = k; } },
      // île ou salle ovale à bord irrégulier
      disc: (cx, cy, rx, ry, v, wob, ph, k) => { for (let y = Math.floor(cy - ry * 1.3); y <= Math.ceil(cy + ry * 1.3); y++) for (let x = Math.floor(cx - rx * 1.3); x <= Math.ceil(cx + rx * 1.3); x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry, a = Math.atan2(dy, dx), lim = 1 + (wob || 0) * (Math.sin(3 * a + (ph || 0)) * 0.6 + Math.sin(5 * a + (ph || 0) * 1.7) * 0.4); if (Math.hypot(dx, dy) <= lim) { set(x, y, v); if (k != null && inb(x, y)) fv[y * GW + x] = k; } } },
      // anneau (île en couronne)
      ring: (cx, cy, rx0, ry0, rx1, ry1, v, wob, ph) => { for (let y = Math.floor(cy - ry1 * 1.3); y <= Math.ceil(cy + ry1 * 1.3); y++) for (let x = Math.floor(cx - rx1 * 1.3); x <= Math.ceil(cx + rx1 * 1.3); x++) { const a = Math.atan2((y - cy) / ry1, (x - cx) / rx1), w = 1 + (wob || 0) * (Math.sin(3 * a + (ph || 0)) * 0.6 + Math.sin(5 * a + (ph || 0) * 1.7) * 0.4), d1 = Math.hypot((x - cx) / rx1, (y - cy) / ry1), d0 = Math.hypot((x - cx) / rx0, (y - cy) / ry0); if (d1 <= w && d0 >= 1) set(x, y, v); } },
      // pont de planches : ne remplace que le vide
      bridge: (x0, y0, x1, y1, w) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let i = 0; i <= n; i++) { const t = i / n, cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t; for (let dy = -w / 2; dy <= w / 2; dy++) for (let dx = -w / 2; dx <= w / 2; dx++) { const x = Math.round(cx + dx), y = Math.round(cy + dy); if (inb(x, y) && get(x, y) === 7) { set(x, y, 0); fv[y * GW + x] = BRIDGE; } } } },
      nearBridge: (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (fv[(y + j) * GW + x + i] === BRIDGE) return true; return false; },
      scatter: (code, n, ok, avoid) => { for (let t = 0, k = 0; k < n && t < 4000; t++) { const x = 2 + Math.floor(R() * (GW - 4)), y = 2 + Math.floor(R() * (GH - 4)); if (get(x, y) !== 0 || B.nearBridge(x, y)) continue; if (ok && !ok(x, y)) continue; if (avoid && avoid.some(a => Math.hypot(a[0] - x, a[1] - y) < (a[2] || 3))) continue; let edge = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (get(x + i, y + j) === 7) edge = true; if (edge && code !== 5) continue; set(x, y, code); k++; } }
    };
    return B;
  }
  function reg(id, def) { def.id = id; PREM[id] = def; WB.PREM_ORDER.push(id); }

  // ---------- les six arènes ----------
  // 1. Archipel Orageux : huit îles dans les nuages d'orage, reliées par des passerelles métalliques
  reg('storm_isles', { name: 'Archipel Orageux', desc: 'Îles flottantes dans les nuages d\'orage, passerelles étroites', col: '#6a5be0', level: 1, theme: 'stormsky', void: true,
    build: function (B) {
      const cx = 45, cy = 28; B.disc(cx, cy, 14, 10, 0, 0.16, 1.2);
      const sats = []; for (let k = 0; k < 6; k++) { const a = k * PI2 / 6 + 0.3, x = Math.round(cx + Math.cos(a) * 31), y = Math.round(cy + Math.sin(a) * 20), r = 6.5 + (k % 3) * 1.4; sats.push([x, y, r]); B.disc(x, y, r, r * 0.75, 0, 0.2, k * 1.7); }
      const far = [[9, 8, 4.6], [81, 9, 5], [8, 48, 5], [82, 47, 4.6]]; far.forEach((f, i) => B.disc(f[0], f[1], f[2], f[2] * 0.8, 0, 0.2, i));
      sats.forEach(s => B.bridge(cx + (s[0] - cx) * 0.4, cy + (s[1] - cy) * 0.4, s[0], s[1], 3));
      for (let k = 0; k < 6; k += 2) B.bridge(sats[k][0], sats[k][1], sats[(k + 1) % 6][0], sats[(k + 1) % 6][1], 2);
      far.forEach(f => { let best = sats[0], bd = 1e9; sats.forEach(s => { const d = Math.hypot(s[0] - f[0], s[1] - f[1]); if (d < bd) { bd = d; best = s; } }); B.bridge(f[0], f[1], best[0], best[1], 2); });
      B.disc(cx, cy, 4, 3, 0, 0, 0, RUNE);
      B.scatter(3, 16, (x, y) => true); B.scatter(5, 26, null);
      for (let i = 0; i < 4; i++) { const a = i * PI2 / 4 + 0.78; B.set(Math.round(cx + Math.cos(a) * 8), Math.round(cy + Math.sin(a) * 6), 3); }
    } });
  // 2. Citadelle du Cœur électrique : forteresse à anneaux, quatre portes, chambres d'angle
  reg('storm_hall', { name: 'Citadelle du Cœur électrique', desc: 'Forteresse à anneaux, quatre portes et chambres d\'angle', col: '#6686d8', level: 1, theme: 'stormfort', void: false,
    build: function (B) {
      B.rect(1, 1, B.GW - 2, B.GH - 2, 1); const cx = 45, cy = 28;
      B.disc(cx, cy, 26, 22, 0, 0.03, 0);
      [[4, 4], [70, 4], [4, 41], [70, 41]].forEach((r, i) => { B.rect(r[0], r[1], 16, 11, 0); });
      B.rect(19, 8, 13, 3, 0); B.rect(58, 8, 13, 3, 0); B.rect(19, 45, 13, 3, 0); B.rect(58, 45, 13, 3, 0);
      [[24, 8], [24, 9], [24, 10], [65, 8], [65, 9], [65, 10], [24, 45], [24, 46], [24, 47], [65, 45], [65, 46], [65, 47]].forEach(p => B.set(p[0], p[1], 6));
      B.ring(cx, cy, 11, 9.5, 14, 12, 1, 0, 0); B.disc(cx, cy, 10, 8.4, 0, 0, 0, null);
      B.rect(cx - 2, cy - 14, 4, 6, 0); B.rect(cx - 2, cy + 8, 4, 6, 0); B.rect(cx - 15, cy - 2, 6, 4, 0); B.rect(cx + 9, cy - 2, 6, 4, 0);
      B.disc(cx, cy, 3.5, 3, 0, 0, 0, RUNE);
      for (let k = 0; k < 8; k++) { const a = k * PI2 / 8 + 0.39; B.set(Math.round(cx + Math.cos(a) * 20), Math.round(cy + Math.sin(a) * 16.5), 3); }
      for (let k = 0; k < 4; k++) { const a = k * PI2 / 4 + 0.78; B.set(Math.round(cx + Math.cos(a) * 6.2), Math.round(cy + Math.sin(a) * 5), 5); }
      B.scatter(5, 28, (x, y) => Math.hypot((x - cx) / 26, (y - cy) / 22) > 0.62 || x < 20 || x > 70); B.scatter(3, 6, (x, y) => x < 20 || x > 70);
    } });
  // 3. Couronne de Givre : anneau de glace, plate-forme centrale, quatre îlots d'angle
  reg('frozen_sanctum', { name: 'Couronne de Givre', desc: 'Île de glace en couronne, cristaux violets, ponts de givre', col: '#8fd2ff', level: 2, theme: 'icesky', void: true,
    build: function (B) {
      const cx = 45, cy = 28; B.ring(cx, cy, 15, 11, 26, 21, 0, 0.1, 0.8);
      B.disc(cx, cy, 8.5, 6.5, 0, 0.12, 2, RUNE);
      B.bridge(cx, cy - 6, cx, cy - 14, 3); B.bridge(cx, cy + 6, cx, cy + 14, 3); B.bridge(cx - 8, cy, cx - 16, cy, 3); B.bridge(cx + 8, cy, cx + 16, cy, 3);
      [[11, 8], [79, 8], [11, 48], [79, 48]].forEach((p, i) => { B.disc(p[0], p[1], 5.6, 4.6, 0, 0.2, i * 2); B.bridge(p[0] + (p[0] < 45 ? 4 : -4), p[1] + (p[1] < 28 ? 3 : -3), cx + (p[0] < 45 ? -21 : 21), cy + (p[1] < 28 ? -13 : 13), 2); });
      B.disc(cx, 5, 6, 3, 0, 0.15, 4); B.bridge(cx, 7, cx, 10, 2); B.disc(cx, 51, 6, 3, 0, 0.15, 5); B.bridge(cx, 48, cx, 45, 2);
      B.scatter(3, 18, null); B.scatter(5, 34, null);
    } });
  // 4. Labyrinthe des Reflets : labyrinthe de glace à couloirs larges, salle centrale, congères
  reg('ice_maze', { name: 'Labyrinthe des Reflets', desc: 'Labyrinthe de glace à couloirs larges et congères', col: '#9fe0ff', level: 2, theme: 'icemaze', void: false,
    build: function (B) {
      const R = B.R, cols = 22, rows = 13, X0 = 2, Y0 = 2, P = 4; B.rect(1, 1, B.GW - 2, B.GH - 2, 1);
      const vis = new Uint8Array(cols * rows), open = []; for (let i = 0; i < cols * rows; i++) open.push([0, 0]); // [droite, bas]
      const st = [0]; vis[0] = 1; while (st.length) { const c = st[st.length - 1], x = c % cols, y = (c / cols) | 0, nb = []; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const nx = x + d[0], ny = y + d[1]; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !vis[ny * cols + nx]) nb.push([nx, ny, d]); });
        if (!nb.length) { st.pop(); continue; } const n = nb[Math.floor(R() * nb.length)]; vis[n[1] * cols + n[0]] = 1; if (n[2][0] === 1) open[c][0] = 1; else if (n[2][0] === -1) open[n[1] * cols + n[0]][0] = 1; else if (n[2][1] === 1) open[c][1] = 1; else open[n[1] * cols + n[0]][1] = 1; st.push(n[1] * cols + n[0]); }
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { if (x < cols - 1 && R() < 0.2) open[y * cols + x][0] = 1; if (y < rows - 1 && R() < 0.2) open[y * cols + x][1] = 1; }
      for (let y = 5; y <= 7; y++) for (let x = 9; x <= 12; x++) { if (x < 12) open[y * cols + x][0] = 1; if (y < 7) open[y * cols + x][1] = 1; }
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const px = X0 + x * P, py = Y0 + y * P; B.rect(px, py, 3, 3, 0); if (open[y * cols + x][0] && x < cols - 1) B.rect(px + 3, py, 1, 3, 0); if (open[y * cols + x][1] && y < rows - 1) B.rect(px, py + 3, 3, 1, 0); }
      for (let y = 5; y <= 7; y++) for (let x = 9; x <= 12; x++) { B.rect(X0 + x * P + 3, Y0 + y * P + 3, 1, 1, 0); }
      B.rect(X0 + 9 * P, Y0 + 5 * P, 4 * 4 - 1, 3 * 4 - 1, 0); B.disc(45, 28, 3, 2.4, 0, 0, 0, RUNE);
      [[41, 25], [49, 25], [41, 31], [49, 31]].forEach(p => B.set(p[0], p[1], 5));
      for (let i = 0; i < 16; i++) { const x = 3 + Math.floor(R() * 84), y = 3 + Math.floor(R() * 50); if (B.get(x, y) === 0 && B.get(x + 1, y) === 0 && B.get(x, y + 1) === 0 && Math.hypot(x - 45, y - 28) > 12) { B.set(x, y, 2); B.set(x + 1, y, 2); B.set(x, y + 1, 2); } }
      B.scatter(3, 22, (x, y) => Math.hypot(x - 45, y - 28) > 10); B.scatter(5, 20, (x, y) => Math.hypot(x - 45, y - 28) > 10);
    } });
  // 5. Trône des Abysses : temple englouti, nef à colonnes, estrade au nord, chapelles, bassins
  reg('abyss_throne', { name: 'Trône des Abysses', desc: 'Temple englouti : nef à colonnes, estrade, chapelles et bassins', col: '#58e0d0', level: 3, theme: 'templedeep', void: false,
    build: function (B) {
      B.rect(1, 1, B.GW - 2, B.GH - 2, 1);
      B.rect(22, 15, 46, 27, 0); B.rect(36, 5, 18, 9, 0, RUNE); B.rect(42, 13, 6, 3, 0);
      B.rect(30, 6, 4, 6, 2); B.rect(56, 6, 4, 6, 2);
      B.rect(4, 4, 16, 11, 0); B.rect(19, 8, 18, 3, 0); B.rect(70, 4, 16, 11, 0); B.rect(53, 8, 18, 3, 0);
      B.rect(4, 22, 14, 14, 0); B.rect(17, 27, 6, 4, 0); B.rect(72, 22, 14, 14, 0); B.rect(67, 27, 6, 4, 0);
      B.rect(33, 44, 24, 9, 0); B.rect(42, 41, 6, 4, 0);
      B.rect(6, 41, 14, 12, 0); B.rect(19, 46, 14, 3, 0); B.rect(70, 41, 14, 12, 0); B.rect(57, 46, 14, 3, 0);
      B.disc(11, 29, 3, 3, 2, 0, 0); B.disc(79, 29, 3, 3, 2, 0, 0); B.rect(7, 7, 3, 3, 2); B.rect(80, 7, 3, 3, 2);
      for (let x = 27; x <= 63; x += 6) { if (Math.abs(x - 45) > 3) { B.set(x, 20, 3); B.set(x, 37, 3); } }
      B.rect(43, 22, 4, 13, 0, RUNE); B.disc(45, 28, 4.5, 3.6, 0, 0, 0, RUNE);
      B.scatter(5, 34, (x, y) => true);
    } });
  // 6. Récif des Abysses : sept îles de corail en serpentin dans l'eau profonde
  reg('abyss_reef', { name: 'Récif des Abysses', desc: 'Îles de corail en serpentin au-dessus de l\'eau profonde', col: '#2fb0a8', level: 3, theme: 'reefsky', void: true,
    build: function (B) {
      const pts = []; for (let i = 0; i < 6; i++) pts.push([Math.round(10 + i * 14), Math.round(28 + 16 * Math.sin(i * 1.35 + 0.5))]);
      pts.forEach((p, i) => { const r = i === 3 ? 9 : 5.2 + (i % 2); B.disc(p[0], p[1], r, r * 0.8, 0, 0.2, i * 1.3); p.push(r); });
      for (let i = 0; i < 5; i++) B.bridge(pts[i][0] + 1, pts[i][1], pts[i + 1][0] - 1, pts[i + 1][1], 3);
      B.bridge(pts[0][0], pts[0][1], pts[3][0], pts[3][1], 2); B.bridge(pts[2][0], pts[2][1], pts[5][0], pts[5][1], 2);
      [[26, 8, 3.8], [60, 49, 4], [48, 7, 3.4], [30, 49, 3.8], [75, 28, 3.6], [10, 50, 3.4]].forEach((s, i) => { B.disc(s[0], s[1], s[2], s[2] * 0.8, 0, 0.2, i + 3); let best = pts[0], bd = 1e9; pts.forEach(p => { const d = Math.hypot(p[0] - s[0], p[1] - s[1]); if (d < bd) { bd = d; best = p; } }); B.bridge(s[0], s[1], best[0], best[1], 2); });
      B.disc(pts[3][0], pts[3][1], 3.2, 2.6, 0, 0, 0, RUNE);
      B.scatter(3, 20, null); B.scatter(5, 28, null);
    } });

  // ---------- fabrication du monde ----------
  const cache = {};
  WB.makePremiumWorld = function (id, seed) {
    const P = PREM[id], W = WB.makeWorld('donjon', 5, { w: GWP, h: GHP }), GW = W.gw, GH = W.gh;
    W.g.fill(7); W.room.fill(0); W.grass.fill(0); W.houses.length = 0; W.vents.length = 0; W.torches.length = 0; W.spiderHomes.length = 0; W.fvar = new Uint8Array(GW * GH);
    const R = rng((seed | 0) ^ 0x9e3779b1), B = builder(W, rng(77 + id.length * 13));
    P.build(B);
    // connectivité : seul ce qui est atteignable depuis le centre reste du sol
    let sx = GW >> 1, sy = GH >> 1, found = false;
    for (let r = 0; r < 30 && !found; r++) for (let j = -r; j <= r && !found; j++) for (let i = -r; i <= r; i++) if (W.g[(sy + j) * GW + sx + i] === 0) { sx += i; sy += j; found = true; break; }
    const seen = new Uint8Array(GW * GH), q = [sy * GW + sx]; seen[q[0]] = 1;
    for (let h = 0; h < q.length; h++) { const c = q[h], x = c % GW, y = (c / GW) | 0; for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const k = ny * GW + nx; if (!seen[k] && (W.g[k] === 0 || W.g[k] === 6)) { seen[k] = 1; q.push(k); } } }
    for (let i = 0; i < W.g.length; i++) if (W.g[i] === 0 && !seen[i]) { W.g[i] = P.void ? 7 : 1; }
    // un décor ne doit jamais fermer un passage : on retire les décors qui couperaient la carte en deux
    W.arena = id; W.theme = P.theme; W.premium = id; W.mapId = null;
    // points d'apparition : échantillonnage du plus éloigné
    const cands = []; for (let ty = 3; ty < GH - 3; ty++) for (let tx = 3; tx < GW - 3; tx++) { let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1; i++) if (W.g[(ty + j) * GW + tx + i] !== 0) { ok = false; break; } if (ok && seen[ty * GW + tx]) cands.push({ x: tx * TS + TS / 2, y: ty * TS + TS / 2 }); }
    const sp = [cands[Math.floor(R() * cands.length)]];
    while (sp.length < 24) { let best = null, bd = -1; for (let k = 0; k < 120; k++) { const c = cands[Math.floor(R() * cands.length)]; let md = 1e9; for (const s of sp) md = Math.min(md, Math.hypot(c.x - s.x, c.y - s.y)); if (md > bd) { bd = md; best = c; } } sp.push(best); }
    W.spawns = sp;
    W.sprites = WB.premTheme(P.theme);
    return W;
  };
  // aperçu 200 x 110 : la vraie carte vue de haut, en aplats
  WB.premPreview = function (id) {
    if (cache['p' + id]) return cache['p' + id];
    const P = PREM[id], oldW = [WB.GW, WB.GH, WB.WW, WB.WH], W = WB.makePremiumWorld(id, 3), TH = THEMES[P.theme].pal;
    WB.GW = oldW[0]; WB.GH = oldW[1]; WB.WW = oldW[2]; WB.WH = oldW[3];
    const c = document.createElement('canvas'); c.width = 200; c.height = 110; const g = c.getContext('2d'), sx = 200 / W.gw, sy = 110 / W.gh;
    g.fillStyle = TH.void; g.fillRect(0, 0, 200, 110);
    for (let y = 0; y < W.gh; y++) for (let x = 0; x < W.gw; x++) { const k = W.g[y * W.gw + x]; let col = null; if (k === 0) col = W.fvar[y * W.gw + x] === BRIDGE ? TH.bridge : (W.fvar[y * W.gw + x] === RUNE ? TH.rune : TH.floor); else if (k === 1 || k === 6) col = TH.wall; else if (k === 2) col = TH.water; else if (k === 3) col = TH.prop; else if (k === 5) col = TH.rock; if (col) { g.fillStyle = col; g.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); } }
    cache['p' + id] = c; return c;
  };

  // ================= décors =================
  const THEMES = {};
  WB.premTheme = function (name) { if (!cache[name]) { cache[name] = THEMES[name].make(); cache[name].theme = name; } return cache[name]; };
  const noise = (c, R, n, cols, a, b) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.beginPath(); c.arc(R() * TS, R() * TS, a + R() * (b - a), 0, PI2); c.fill(); } };

  // texture de ciel / d'eau profonde : 320 x 320, période 256, défile à la vitesse du temps
  function skyTex(kind, seed) {
    const R = rng(seed);
    return mk(320, 320, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      if (kind === 'storm') { g.addColorStop(0, '#0d0b2b'); g.addColorStop(1, '#2b2358'); } else if (kind === 'ice') { g.addColorStop(0, '#6db7ee'); g.addColorStop(1, '#bfe6ff'); } else { g.addColorStop(0, '#02121f'); g.addColorStop(1, '#064459'); }
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const blob = (x, y, r, col) => { for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { c.fillStyle = col; c.beginPath(); c.ellipse(x + ox, y + oy, r * 1.5, r * 0.8, 0, 0, PI2); c.fill(); } };
      if (kind === 'deep') { for (let i = 0; i < 16; i++) { c.strokeStyle = 'rgba(90,235,215,' + (0.05 + R() * 0.07) + ')'; c.lineWidth = 3 + R() * 6; const x = R() * 256, y = R() * 256; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.bezierCurveTo(x + 30 + ox, y - 20 + oy, x + 60 + ox, y + 30 + oy, x + 100 + ox, y + oy); c.stroke(); } } for (let i = 0; i < 26; i++) { const x = R() * 256, y = R() * 256; c.fillStyle = 'rgba(160,255,240,' + (0.12 + R() * 0.2) + ')'; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { c.beginPath(); c.arc(x + ox, y + oy, 1 + R() * 2.5, 0, PI2); c.fill(); } } return; }
      for (let i = 0; i < 18; i++) { const x = R() * 256, y = R() * 256, r = 16 + R() * 26; if (kind === 'storm') { blob(x, y + 6, r, 'rgba(8,6,28,.5)'); blob(x, y, r * 0.8, 'rgba(70,62,130,.5)'); blob(x - 4, y - 5, r * 0.45, 'rgba(120,110,190,.3)'); } else { blob(x, y + 7, r, 'rgba(110,160,215,.4)'); blob(x, y, r * 0.85, 'rgba(255,255,255,.78)'); blob(x - 4, y - 5, r * 0.5, 'rgba(255,255,255,.55)'); } }
    });
  }
  function voidDrawer(S, kind, speed) {
    S.vtex = skyTex(kind, kind === 'storm' ? 5 : kind === 'ice' ? 6 : 7);
    S.voidDraw = function (ctx, X, Y, time, tx, ty) {
      const sx = ((X + time * speed) % 256 + 256) % 256, sy = ((Y + time * speed * 0.35) % 256 + 256) % 256;
      ctx.drawImage(S.vtex, sx, sy, 64, 64, X, Y, 64, 64);
      if (kind === 'storm') { const f = Math.sin(time * 0.9) * Math.sin(time * 2.3 + 1.3); if (f > 0.82) { ctx.fillStyle = 'rgba(190,200,255,' + (f - 0.82) * 2.4 + ')'; ctx.fillRect(X, Y, 64, 64); } }
      if (kind === 'deep') { const ph = time * 1.2 + tx * 0.7 + ty * 1.1; ctx.fillStyle = 'rgba(150,255,240,' + (0.06 + 0.05 * Math.sin(ph)) + ')'; ctx.beginPath(); ctx.arc(X + 32 + Math.sin(ph * 0.7) * 18, Y + ((time * 14 + tx * 37 + ty * 11) % 64), 3 + (tx + ty) % 3, 0, PI2); ctx.fill(); }
    };
  }
  // falaise sous une île : strates de roche qui s'effilent en pointes
  function cliffTex(top, bot, tip, line) {
    return mk(TS, 46, (c) => { const R = rng(17); const g = c.createLinearGradient(0, 0, 0, 46); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(TS, 0); c.lineTo(TS, 24 + R() * 6); for (let x = TS; x >= 0; x -= 8) c.lineTo(x, 26 + (x % 16 ? 6 : 18) + R() * 8); c.lineTo(0, 28); c.closePath(); c.fill();
      c.strokeStyle = line; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 8 + i * 6 + R() * 2); c.lineTo(TS, 8 + i * 6 + R() * 2); c.stroke(); } c.fillStyle = tip; c.fillRect(0, 0, TS, 4); });
  }
  function shell(S, key) { // sprites obligatoires pour le moteur
    S.arena = key; S.storm = false; S.abyss = false; S.floors = S.floors || []; S.trees = S.trees || []; S.houses = []; S.grass = []; return S;
  }
  const floorCanvas = (R, cols, line, deco) => cols.map((col, v) => mk(TS, TS, c => { c.fillStyle = col; c.fillRect(0, 0, TS, TS); noise(c, R, 14, ['rgba(255,255,255,.07)', 'rgba(0,0,0,.12)'], 1, 4); c.strokeStyle = line; c.lineWidth = 1.5; c.strokeRect(0.5, 0.5, TS - 1, TS - 1); if (deco) deco(c, v, R); }));
  const bridgeTile = (a, b, rail) => mk(TS, TS, c => { c.fillStyle = a; c.fillRect(0, 0, TS, TS); c.fillStyle = b; for (let i = 0; i < 4; i++) c.fillRect(0, i * 16 + 1, TS, 13); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) c.strokeRect(0.5, i * 16 + 1.5, TS - 1, 12); c.fillStyle = rail; c.fillRect(0, 0, 3, TS); c.fillRect(TS - 3, 0, 3, TS); });

  // ---- Archipel Orageux : base basalte / circuits, ciel d'orage ----
  function stormBase(key) {
    const S = WB.buildStormSprites(); S.arena = key; S.storm = false; S.grass = []; S.houses = []; const R = rng(41);
    S.water = mk(TS, TS, c => { c.fillStyle = '#0a1226'; c.fillRect(0, 0, TS, TS); noise(c, R, 10, ['rgba(80,160,255,.18)'], 3, 9); c.strokeStyle = 'rgba(160,220,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(6, 40); c.lineTo(20, 30); c.lineTo(28, 38); c.lineTo(44, 22); c.lineTo(58, 30); c.stroke(); });
    S.floors[5] = bridgeTile('#1a2030', '#2b3550', '#7fc0ff');
    S.floors[6] = mk(TS, TS, c => { c.fillStyle = '#232c42'; c.fillRect(0, 0, TS, TS); c.strokeStyle = '#8fd0ff'; c.lineWidth = 2; c.beginPath(); c.arc(32, 32, 22, 0, PI2); c.stroke(); c.beginPath(); c.moveTo(32, 8); c.lineTo(22, 34); c.lineTo(34, 34); c.lineTo(28, 56); c.lineTo(44, 28); c.lineTo(33, 28); c.closePath(); c.fillStyle = 'rgba(255,230,110,.85)'; c.fill(); });
    return S;
  }
  THEMES.stormsky = { pal: { void: '#14123a', floor: '#2f3850', bridge: '#6b7ca8', rune: '#ffd34a', wall: '#10131c', water: '#2a4a8a', prop: '#9fb0d8', rock: '#58628a' }, make: function () {
    const S = stormBase('stormsky'); S.cliff = cliffTex('#3a4260', '#151a2c', '#9fc4ff', 'rgba(0,0,0,.4)'); S.rim = 'rgba(140,190,255,.55)'; voidDrawer(S, 'storm', 14); return S; } };
  THEMES.stormfort = { pal: { void: '#0a0c14', floor: '#2a3142', bridge: '#2b3550', rune: '#ffd34a', wall: '#10131c', water: '#2a4a8a', prop: '#9fb0d8', rock: '#58628a' }, make: function () { return stormBase('stormfort'); } };

  // ---- Couronne de Givre : glace facettée, cristaux violets, ciel clair ----
  THEMES.icesky = { pal: { void: '#9bd0f4', floor: '#cfe6f6', bridge: '#8fb8dc', rune: '#e6c8ff', wall: '#6f94b8', water: '#f4fbff', prop: '#a46be0', rock: '#c9b2f0' }, make: function () {
    const S = shell({}, 'icesky'), R = rng(91);
    S.floors = floorCanvas(R, ['#d6e9f7', '#cfe3f3', '#dbeefa', '#c8def0', '#bcd6ec'], 'rgba(120,165,210,.4)', (c, v) => { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(6, 20 + v * 4); c.lineTo(26, 8); c.lineTo(40, 22); c.stroke(); if (v % 2) { c.fillStyle = 'rgba(160,110,230,.14)'; c.beginPath(); c.moveTo(30, 30); c.lineTo(52, 26); c.lineTo(44, 50); c.closePath(); c.fill(); } });
    S.floors[5] = bridgeTile('#8fb8dc', '#b9d8f2', '#e8f6ff');
    S.floors[6] = mk(TS, TS, c => { c.fillStyle = '#d9c8f5'; c.fillRect(0, 0, TS, TS); c.strokeStyle = '#8a5fd0'; c.lineWidth = 2; for (let r = 24; r > 4; r -= 8) { c.beginPath(); c.arc(32, 32, r, 0, PI2); c.stroke(); } c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(32, 32); c.lineTo(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26); } c.stroke(); });
    S.wall = mk(TS, TS, c => { c.fillStyle = '#6f94b8'; c.fillRect(0, 0, TS, TS); });
    S.water = mk(TS, TS, c => { c.fillStyle = '#eef8ff'; c.fillRect(0, 0, TS, TS); noise(c, R, 18, ['rgba(255,255,255,.9)', 'rgba(170,200,230,.4)'], 3, 9); });
    const crystal = (c, cx, by, h, w, a, b) => { c.fillStyle = a; c.strokeStyle = '#3d2a78'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx - w, by); c.lineTo(cx - w * 0.7, by - h * 0.7); c.lineTo(cx, by - h); c.lineTo(cx + w * 0.7, by - h * 0.65); c.lineTo(cx + w, by); c.closePath(); c.fill(); c.stroke(); c.fillStyle = b; c.beginPath(); c.moveTo(cx, by - h); c.lineTo(cx + w * 0.7, by - h * 0.65); c.lineTo(cx + w, by); c.lineTo(cx + 2, by); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - w * 0.3, by - 4); c.lineTo(cx - w * 0.2, by - h * 0.7); c.stroke(); };
    for (let v = 0; v < 3; v++) S.trees.push(mk(128, 128, c => { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(76, 98, 34, 10, 0, 0, PI2); c.fill(); crystal(c, 56, 96, 78 + v * 10, 16, '#9a6be0', '#6a3fc0'); crystal(c, 82, 98, 58 + v * 6, 13, '#79d3f2', '#3fa0cf'); crystal(c, 40, 100, 38, 10, '#c7a2f5', '#8f64d6'); }));
    S.rock = mk(TS, TS, c => { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(34, 52, 20, 7, 0, 0, PI2); c.fill(); crystal(c, 24, 54, 34, 8, '#a984e8', '#7a4fd0'); crystal(c, 40, 54, 26, 7, '#86d6f4', '#48a8d4'); });
    S.cliff = cliffTex('#8aa8d0', '#3d4f86', '#f2fbff', 'rgba(40,60,120,.35)'); S.rim = 'rgba(255,255,255,.7)'; voidDrawer(S, 'ice', 8); return S; } };

  // ---- Labyrinthe des Reflets : glace du Royaume, sols miroirs ----
  THEMES.icemaze = { pal: { void: '#0a1a2e', floor: '#cfe0f0', bridge: '#9fb8d4', rune: '#e6c8ff', wall: '#35567e', water: '#f4fbff', prop: '#7fa6d0', rock: '#a8c0de' }, make: function () {
    const S = WB.ROAD_THEMES.ice(); S.arena = 'icemaze'; S.storm = false; const R = rng(23);
    S.floors = S.floors.map((f, v) => mk(TS, TS, c => { c.drawImage(f, 0, 0); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(8 + v * 4, 56); c.lineTo(40 + v * 4, 6); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.moveTo(20 + v * 4, 60); c.lineTo(48 + v * 4, 14); c.stroke(); }));
    S.floors[5] = S.floors[2]; S.floors[6] = mk(TS, TS, c => { c.fillStyle = '#b9d6f2'; c.fillRect(0, 0, TS, TS); c.strokeStyle = '#4a82c8'; c.lineWidth = 2; c.beginPath(); c.arc(32, 32, 24, 0, PI2); c.stroke(); c.beginPath(); c.arc(32, 32, 14, 0, PI2); c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(32, 32, 6, 0, PI2); c.fill(); });
    S.water = mk(TS, TS, c => { c.fillStyle = '#f2f9ff'; c.fillRect(0, 0, TS, TS); noise(c, R, 22, ['rgba(255,255,255,.95)', 'rgba(170,200,230,.45)'], 3, 11); });
    return S; } };

  // ---- Trône des Abysses : temple englouti ----
  THEMES.templedeep = { pal: { void: '#031018', floor: '#33505c', bridge: '#33505c', rune: '#58e0d0', wall: '#0d1e2a', water: '#1d9fb0', prop: '#7fd6c8', rock: '#486a72' }, make: function () {
    const S = shell({}, 'templedeep'), R = rng(57);
    S.floors = floorCanvas(R, ['#33505c', '#2e4a56', '#37545f', '#2a444f', '#274049'], 'rgba(10,25,32,.7)', (c, v) => { if (v === 1) { c.strokeStyle = 'rgba(90,230,210,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(10, 50); c.lineTo(22, 38); c.lineTo(34, 44); c.stroke(); } if (v === 3) { c.fillStyle = 'rgba(70,150,120,.35)'; c.beginPath(); c.ellipse(20, 44, 14, 6, 0.3, 0, PI2); c.fill(); } if (v === 4) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(40, 20, 3, 0, PI2); c.fill(); } });
    S.floors[5] = S.floors[0];
    S.floors[6] = mk(TS, TS, c => { c.fillStyle = '#1f3a46'; c.fillRect(0, 0, TS, TS); c.strokeStyle = '#58e0d0'; c.lineWidth = 2; c.strokeRect(6, 6, TS - 12, TS - 12); c.beginPath(); c.moveTo(32, 12); c.lineTo(50, 44); c.lineTo(14, 44); c.closePath(); c.stroke(); c.fillStyle = 'rgba(88,224,208,.35)'; c.fill(); });
    S.wall = mk(TS, TS, c => { c.fillStyle = '#0a1822'; c.fillRect(0, 0, TS, TS); c.fillStyle = '#1b3442'; c.fillRect(0, 0, TS, TS - 12); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; for (let r = 0; r < 3; r++) { c.beginPath(); c.moveTo(0, 12 + r * 16); c.lineTo(TS, 12 + r * 16); c.stroke(); } c.strokeStyle = 'rgba(88,224,208,.5)'; c.lineWidth = 1.5; c.strokeRect(12, 8, 12, 14); c.beginPath(); c.moveTo(40, 10); c.lineTo(52, 20); c.lineTo(40, 30); c.stroke(); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, TS - 12, TS, 12); noise(c, R, 5, ['rgba(255,110,150,.8)'], 1.5, 3); });
    S.wall2 = S.wall;
    S.water = mk(TS, TS, c => { c.fillStyle = '#12606e'; c.fillRect(0, 0, TS, TS); noise(c, R, 10, ['rgba(120,255,235,.22)'], 3, 9); });
    for (let v = 0; v < 3; v++) S.trees.push(mk(128, 128, c => { const cx = 64, by = 98; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(cx + 12, by + 2, 26, 8, 0, 0, PI2); c.fill(); const h = 78 + v * 6; c.fillStyle = '#44646e'; c.strokeStyle = '#0b1a22'; c.lineWidth = 2.6; c.fillRect(cx - 15, by - 8, 30, 10); c.strokeRect(cx - 15, by - 8, 30, 10); c.fillRect(cx - 10, by - h, 20, h - 8); c.strokeRect(cx - 10, by - h, 20, h - 8); c.fillRect(cx - 17, by - h - 8, 34, 10); c.strokeRect(cx - 17, by - h - 8, 34, 10); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(cx - 7, by - h, 5, h - 8); c.strokeStyle = 'rgba(88,224,208,.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx + 2, by - 14); c.lineTo(cx + 2, by - 36); c.moveTo(cx - 3, by - 46); c.lineTo(cx + 5, by - 58); c.stroke(); if (v === 1) { c.fillStyle = '#d96a8a'; c.beginPath(); c.arc(cx - 8, by - 20, 5, 0, PI2); c.arc(cx + 8, by - 36, 4, 0, PI2); c.fill(); } if (v === 2) { c.strokeStyle = '#2e8f62'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 10, by - 6); c.quadraticCurveTo(cx + 20, by - 30, cx + 8, by - 60); c.stroke(); } }));
    S.rock = mk(TS, TS, c => { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(34, 52, 22, 7, 0, 0, PI2); c.fill(); c.fillStyle = '#4a6a74'; c.strokeStyle = '#0b1a22'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(14, 52); c.lineTo(18, 30); c.lineTo(32, 22); c.lineTo(46, 32); c.lineTo(52, 52); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e9a0b8'; c.beginPath(); c.arc(40, 34, 5, Math.PI, 0); c.fill(); });
    return S; } };

  // ---- Récif des Abysses : coraux, eau profonde ----
  THEMES.reefsky = { pal: { void: '#031a28', floor: '#d8c89a', bridge: '#8a6a44', rune: '#58e0d0', wall: '#0d1e2a', water: '#3fc8c0', prop: '#f06a8c', rock: '#f0a860' }, make: function () {
    const S = shell({}, 'reefsky'), R = rng(63);
    S.floors = floorCanvas(R, ['#d8c89a', '#d1c190', '#dccd9f', '#c9b988', '#c2b480'], 'rgba(120,95,50,.25)', (c, v) => { c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(8 + R() * 48, 8 + R() * 48, 1.6, 0, PI2); c.fill(); } if (v === 2) { c.fillStyle = '#f0a0b8'; c.beginPath(); c.arc(44, 40, 5, Math.PI, 0); c.fill(); } if (v === 4) { c.strokeStyle = '#e07a98'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, 48); c.lineTo(22, 34); c.moveTo(22, 34); c.lineTo(16, 28); c.stroke(); } });
    S.floors[5] = bridgeTile('#6a4a2c', '#8f6a42', '#d9c08a');
    S.floors[6] = mk(TS, TS, c => { c.fillStyle = '#cdbd8f'; c.fillRect(0, 0, TS, TS); c.strokeStyle = '#1fa9a0'; c.lineWidth = 2.4; c.beginPath(); c.arc(32, 32, 22, 0.4, PI2 * 0.9); c.stroke(); c.beginPath(); c.arc(32, 32, 12, 2, PI2 * 1.1); c.stroke(); c.fillStyle = '#1fa9a0'; c.beginPath(); c.arc(32, 32, 3.4, 0, PI2); c.fill(); });
    S.wall = mk(TS, TS, c => { c.fillStyle = '#0d1e2a'; c.fillRect(0, 0, TS, TS); });
    S.water = mk(TS, TS, c => { c.fillStyle = '#3fc8c0'; c.fillRect(0, 0, TS, TS); noise(c, R, 12, ['rgba(255,255,255,.3)', 'rgba(20,120,140,.3)'], 3, 9); });
    const coral = (c, x, by, h, col, dk) => { c.strokeStyle = dk; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, by); c.lineTo(x, by - h * 0.5); c.moveTo(x, by - h * 0.35); c.lineTo(x - 18, by - h * 0.8); c.moveTo(x, by - h * 0.5); c.lineTo(x + 20, by - h * 0.9); c.moveTo(x - 18, by - h * 0.8); c.lineTo(x - 26, by - h); c.stroke(); c.strokeStyle = col; c.lineWidth = 7; c.stroke(); c.fillStyle = col; for (const p of [[x - 26, by - h], [x + 20, by - h * 0.9], [x, by - h * 0.55]]) { c.beginPath(); c.arc(p[0], p[1], 7, 0, PI2); c.fill(); } };
    for (let v = 0; v < 3; v++) S.trees.push(mk(128, 128, c => { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(72, 98, 34, 9, 0, 0, PI2); c.fill(); const cols = [['#f06a8c', '#b02a56'], ['#ff9a3c', '#b8561a'], ['#b46af0', '#6a2aa8']][v]; coral(c, 58, 98, 70, cols[0], cols[1]); coral(c, 84, 100, 46, cols[v === 1 ? 0 : 1], cols[1]); }));
    S.rock = mk(TS, TS, c => { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(34, 52, 22, 7, 0, 0, PI2); c.fill(); c.fillStyle = '#f2e6d0'; c.strokeStyle = '#8a6a44'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, 52); c.quadraticCurveTo(14, 18, 32, 18); c.quadraticCurveTo(52, 18, 52, 52); c.closePath(); c.fill(); c.stroke(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(33, 52); c.lineTo(18 + i * 8, 24 + Math.abs(i - 2) * 3); c.stroke(); } });
    S.cliff = cliffTex('#c8a874', '#3a4a50', '#f2e6c0', 'rgba(60,40,20,.4)'); S.rim = 'rgba(255,255,230,.6)'; voidDrawer(S, 'deep', 10); return S; } };

  // ---------- déblocage ----------
  WB.premPal = id => THEMES[PREM[id].theme].pal;
  WB.PREM_REQ = { 1: 'Termine le niveau 1', 2: 'Termine le niveau 2', 3: 'Termine le niveau 3' };
  // une arène premium est débloquée dès que son niveau de la Route est terminé (déblocage automatique), ou si elle a été accordée explicitement
  WB.premUnlocked = function (id) {
    const r = WB.roadSave ? WB.roadSave() : null; if (!r) return false;
    if (r.arenas && r.arenas[id]) return true;
    const P = PREM[id]; if (!P || !P.level || !WB.roadLevelDone) return false;
    let ok = false; try { ok = !!WB.roadLevelDone(P.level); } catch (e) { }
    if (ok) { r.arenas = r.arenas || {}; r.arenas[id] = true; }
    return ok;
  };
})(window.WB);
