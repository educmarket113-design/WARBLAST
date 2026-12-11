// Niveau 3 : les cinq territoires refaits en fond d'océan (îlots flottants, sentiers sinueux, grottes, spirale, ruines à terrasses, trous, coquillages, algues, petits poissons)
(function (WB) {
  'use strict';
  const TS = WB.TS || 64, PI2 = Math.PI * 2;
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; };
  const rng = (s) => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hxy = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const OLD_CROCO = WB.ROAD_MAPS.abysse_croco;   // les cartes des rois gardent l'ancienne arène à piliers
  for (const m of ['abysse_sanctuaire', 'abysse_atelier', 'abysse_trone']) WB.ROAD_MAPS[m] = function (W, B) { OLD_CROCO(W, B); W.pts.guards = []; };

  // styles de sol ajoutés (index de style 7 à 11, 4 variantes chacun)
  const ST = { sand: 7, bed: 8, weed: 9, cave: 10, ruin: 11 };
  const PAL = { 7: ['#8d9a82', '#97a68a'], 8: ['#4f6d6a', '#58766f'], 9: ['#2b5a4a', '#316452'], 10: ['#232c3c', '#2a3446'], 11: ['#4a5d70', '#536879'] };

  function shell(c, x, y, r, col, edge) {   // coquille en éventail
    c.fillStyle = col; c.strokeStyle = edge; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y + r * 0.6); c.arc(x, y + r * 0.6, r, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { c.beginPath(); c.moveTo(x, y + r * 0.6); c.lineTo(x + Math.sin(a) * r, y + r * 0.6 - Math.cos(a) * r); c.stroke(); }
  }
  function snail(c, x, y, r, col, edge) {
    c.fillStyle = col; c.strokeStyle = edge; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); c.stroke();
    c.beginPath(); for (let t = 0; t < 9; t += 0.4) { const rr = r * t / 9; c.lineTo(x + Math.cos(t * 1.1) * rr, y + Math.sin(t * 1.1) * rr); } c.stroke();
  }
  function star(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x, y, r * 0.2, 0, PI2); c.fill();
  }
  function tuft(c, x, y, h, col) {   // touffe d'algues
    c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = 'round';
    for (const k of [-5, 0, 5]) { c.beginPath(); c.moveTo(x + k, y); c.bezierCurveTo(x + k + 7, y - h * 0.4, x + k - 7, y - h * 0.7, x + k + 2, y - h - Math.abs(k)); c.stroke(); }
  }
  function floorTile(st, v) {
    const R = rng(st * 977 + v * 31 + 5), p = PAL[st][v & 1];
    return mk(TS, TS, c => {
      c.fillStyle = p; c.fillRect(0, 0, TS, TS);
      const spec = (n, cols, a, b) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.beginPath(); c.arc(R() * TS, R() * TS, a + R() * (b - a), 0, PI2); c.fill(); } };
      if (st === ST.sand) {   // plage de sable : rides, coquillages, étoile de mer
        c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.6; for (let j = 0; j < 3; j++) { const y = 10 + j * 20 + R() * 6; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(18, y - 5, 40, y + 5, TS, y - 2); c.stroke(); }
        spec(14, ['rgba(255,255,255,.18)', 'rgba(0,0,0,.1)'], 1, 3);
        if (v === 0) shell(c, 16 + R() * 30, 20 + R() * 20, 7, '#f1d5c6', '#9a6a6a'); if (v === 1) snail(c, 20 + R() * 24, 24 + R() * 20, 6, '#ecd9b8', '#8a6a4a'); if (v === 2) star(c, 14 + R() * 36, 16 + R() * 30, 8, '#f08a5a'); if (v === 3) { shell(c, 12, 44, 6, '#e8c4d8', '#8a5a78'); snail(c, 46, 16, 5, '#f0e0c0', '#8a6a4a'); }
      } else if (st === ST.bed) {   // fond marin : galets, coquillages, petites algues
        spec(16, ['rgba(255,255,255,.12)', 'rgba(0,0,0,.16)', 'rgba(120,200,190,.14)'], 1, 5);
        c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1; c.strokeRect(0.5, 0.5, TS - 1, TS - 1);
        if (v === 0) { shell(c, 14 + R() * 30, 26 + R() * 18, 8, '#e9b9b0', '#7a4a52'); tuft(c, 50, 60, 16, '#58c88e'); }
        if (v === 1) { snail(c, 18 + R() * 26, 22 + R() * 24, 7, '#e8d6b0', '#7a6240'); star(c, 48, 48, 6, '#e8795a'); }
        if (v === 2) { for (let i = 0; i < 4; i++) { c.fillStyle = ['#8fa3a8', '#6f858c', '#a8b8b8'][i % 3]; c.beginPath(); c.ellipse(8 + R() * 48, 10 + R() * 44, 3 + R() * 4, 2 + R() * 3, R() * 3, 0, PI2); c.fill(); } }
        if (v === 3) { shell(c, 44, 30, 6, '#d9c4f0', '#6a5a8a'); tuft(c, 14, 58, 20, '#46b27c'); }
      } else if (st === ST.weed) {   // prairie d'algues
        spec(10, ['rgba(80,200,140,.18)', 'rgba(0,0,0,.14)'], 1, 4);
        const cols = ['#58d69a', '#3fb27a', '#7ae6a8']; for (let i = 0; i < 4 + (v & 1); i++) tuft(c, 8 + R() * 48, 62, 16 + R() * 20, cols[i % 3]);
        if (v === 1) snail(c, 36, 30, 5, '#e8d6b0', '#7a6240'); if (v === 2) shell(c, 22, 26, 6, '#f0c9c0', '#9a6a6a');
      } else if (st === ST.cave) {   // sol de grotte : roche sombre, cristaux lumineux
        spec(12, ['rgba(0,0,0,.25)', 'rgba(90,120,160,.12)'], 2, 6);
        c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(R() * 20, 0); c.lineTo(20 + R() * 20, 22); c.lineTo(10 + R() * 30, TS); c.stroke();
        c.fillStyle = 'rgba(120,235,255,.8)'; for (let i = 0; i < 2 + (v & 1); i++) { const x = 6 + R() * 52, y = 6 + R() * 52; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + 2.4, y + 3); c.lineTo(x - 2.4, y + 3); c.closePath(); c.fill(); }
      } else {   // ruines : dalles bleues, fissures, mousse
        c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = 2; c.strokeRect(1, 1, TS - 2, TS - 2); c.strokeStyle = 'rgba(255,255,255,.1)'; c.strokeRect(5, 5, TS - 10, TS - 10);
        c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.4; if (v > 1) { c.beginPath(); c.moveTo(8, 56); c.lineTo(26, 38); c.lineTo(22, 22); c.lineTo(40, 8); c.stroke(); }
        c.fillStyle = 'rgba(80,190,130,.4)'; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(R() * TS, R() * TS, 8 + R() * 8, 4 + R() * 4, R(), 0, PI2); c.fill(); }
        if (v === 3) shell(c, 32, 34, 7, '#f0c9c0', '#9a6a6a');
      }
    });
  }
  function bigSprites() {   // décors hauts : algues géantes, éponge tubulaire, palourde, flèche de cristal
    const out = [];
    out.push(mk(128, 128, c => {   // forêt d'algues
      const R = rng(11); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(70, 100, 28, 8, 0, 0, PI2); c.fill(); c.lineCap = 'round';
      for (let k = -3; k <= 3; k++) { c.strokeStyle = k & 1 ? '#3fb27a' : '#2a8a62'; c.lineWidth = 8; c.beginPath(); c.moveTo(64 + k * 9, 100); c.bezierCurveTo(64 + k * 14 + 18, 70, 64 + k * 6 - 18, 46, 64 + k * 10 + (R() - .5) * 14, 14 + Math.abs(k) * 8); c.stroke(); c.strokeStyle = 'rgba(190,255,215,.4)'; c.lineWidth = 2; c.stroke(); }
    }));
    out.push(mk(128, 128, c => {   // éponges tubulaires
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(66, 100, 28, 8, 0, 0, PI2); c.fill();
      for (const [x, h, col] of [[44, 50, '#d9605a'], [66, 72, '#e8a64c'], [86, 44, '#c76ad8'], [56, 40, '#f08a6a']]) { c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 10, 100); c.lineTo(x - 7, 100 - h); c.lineTo(x + 7, 100 - h); c.lineTo(x + 10, 100); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.ellipse(x, 100 - h, 7, 3, 0, 0, PI2); c.fill(); }
    }));
    out.push(mk(128, 128, c => {   // palourde géante entrouverte
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(66, 100, 34, 9, 0, 0, PI2); c.fill();
      shell(c, 64, 52, 34, '#f0c9c0', '#7a4a52'); c.fillStyle = '#7a4a52'; c.beginPath(); c.ellipse(64, 84, 30, 8, 0, 0, PI2); c.fill(); c.fillStyle = '#fff6ea'; c.beginPath(); c.arc(64, 82, 7, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(62, 80, 2.4, 0, PI2); c.fill();
    }));
    out.push(mk(128, 128, c => {   // flèche de cristal bleu (comme les pics des îles flottantes)
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(66, 100, 30, 8, 0, 0, PI2); c.fill();
      for (const [x, h, w, col] of [[50, 56, 12, '#5aa8d8'], [66, 90, 16, '#7ac8f0'], [82, 50, 11, '#4a90c8']]) { c.fillStyle = col; c.strokeStyle = '#143a56'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w, 100); c.lineTo(x - w * 0.6, 100 - h * 0.7); c.lineTo(x, 100 - h); c.lineTo(x + w * 0.6, 100 - h * 0.7); c.lineTo(x + w, 100); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x - w * 0.5, 100); c.lineTo(x - w * 0.4, 100 - h * 0.7); c.lineTo(x, 100 - h); c.lineTo(x - 2, 100); c.closePath(); c.fill(); }
    }));
    return out;
  }
  const REEF = { abysse_croco: 1, abysse_crabe: 1, abysse_raie: 1, abysse_devoreur: 1, abysse_serpent: 1 };
  let reefNow = false;
  const mrw = WB.makeRoadWorld; WB.makeRoadWorld = function (id, seed) { reefNow = !!REEF[id]; return mrw.call(WB, id, seed); };
  const T0 = WB.ROAD_THEMES.abyss;
  WB.ROAD_THEMES.abyss = function () {
    const S = T0(); if (!reefNow) return S;
    for (let st = 7; st <= 11; st++) for (let v = 0; v < 4; v++) S.floors.push(floorTile(st, v));
    S.trees = S.trees.concat(bigSprites()); S.reef = true;
    return S;
  };

  // petits poissons et bulles dans le vide marin
  const tile0 = WB.roadAbyssTile;
  const FISH = [['#ffb347', '#ff6a3d'], ['#7ae6ff', '#2a9ad8'], ['#ffe27a', '#e8a62a'], ['#c8a0ff', '#7a5ad8'], ['#8affc0', '#2ab27a']];
  WB.roadAbyssTile = function (ctx, X, Y, time, tx, ty, W) {
    tile0(ctx, X, Y, time, tx, ty, W);
    if (!W.reefMap) return;
    const h = hxy(tx, ty);
    if (h % 5 === 0) {
      const n = 1 + (h >>> 8) % 3, col = FISH[(h >>> 4) % FISH.length], sp = 0.5 + ((h >>> 12) % 5) * 0.12;
      for (let i = 0; i < n; i++) {
        const ph = time * sp + i * 1.3 + (h % 97), x = X + 32 + Math.sin(ph) * (22 + i * 3) + i * 4, y = Y + 30 + Math.sin(ph * 1.7 + i) * 9 + i * 6, dir = Math.cos(ph) >= 0 ? 1 : -1, s = 0.9 + ((h >>> 3) % 3) * 0.22;
        ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.globalAlpha = 0.9;
        ctx.fillStyle = col[0]; ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.2, 0, 0, PI2); ctx.fill();
        const wag = Math.sin(time * 9 + i * 2) * 1.6; ctx.fillStyle = col[1]; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-10, -3.4 + wag); ctx.lineTo(-10, 3.4 + wag); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#04101a'; ctx.beginPath(); ctx.arc(3, -0.8, 0.9, 0, PI2); ctx.fill(); ctx.restore();
      }
    }
    if (h % 13 === 1) { const b = (time * 0.35 + (h % 50) / 50) % 1; ctx.fillStyle = 'rgba(170,230,255,' + (0.5 * (1 - b)) + ')'; ctx.beginPath(); ctx.arc(X + 14 + (h % 36), Y + TS - b * TS, 2 + (h % 3), 0, PI2); ctx.fill(); }
  };

  // ---------- outils de construction ----------
  function kit(W, B) {
    const GW = W.gw, GH = W.gh, g = W.g; g.fill(2); W.abyss = true; W.reefMap = true;
    const zone = W.zone = new Uint8Array(GW * GH), fv = W.fvar = new Uint8Array(GW * GH), mask = new Uint8Array(GW * GH), clear = [];
    const inb = (x, y) => x >= 4 && y >= 4 && x < GW - 4 && y < GH - 4;
    const H = { GW, GH, g, clear, mask };
    H.floor = (x, y, z, st) => { if (!inb(x, y)) return; const i = y * GW + x; if (g[i] === 1) return; g[i] = 0; zone[i] = z; fv[i] = st * 4 + (hxy(x, y) & 1) + 1; };
    H.disc = (cx, cy, r, z, st) => { for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) { const a = Math.atan2(y - cy, x - cx), k = 1 + 0.09 * Math.sin(a * 3 + cx) + 0.05 * Math.sin(a * 5 + cy); if (Math.hypot(x - cx, y - cy) <= r * k) H.floor(x, y, z, st); } };
    H.road = (p, w, z, st, noMask) => { for (let s = 0; s < p.length - 1; s++) { const [x0, y0] = p[s], [x1, y1] = p[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6); for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, py = y0 + (y1 - y0) * i / n; H.disc(px, py, w / 2, z, st); if (!noMask) for (let y = Math.round(py - w / 2); y <= Math.round(py + w / 2); y++) for (let x = Math.round(px - w / 2); x <= Math.round(px + w / 2); x++) if (inb(x, y)) mask[y * GW + x] = 1; } } };
    H.meander = (a, b, amp, waves, n) => { const out = [], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; n = n || 14; for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(t * waves * Math.PI) * amp * Math.sin(Math.min(1, t * 6) * Math.PI / 2) * Math.min(1, (1 - t) * 6); out.push([a[0] + dx * t + nx * o, a[1] + dy * t + ny * o]); } return out; };
    H.hole = (cx, cy, r) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (inb(x, y) && Math.hypot(x - cx, y - cy) <= r && g[y * GW + x] === 0) g[y * GW + x] = 2; };
    H.wall = (x, y) => { if (inb(x, y)) g[y * GW + x] = 1; };
    H.cave = (cx, cy, r, gaps, z) => {   // grotte : anneau de roche percé d'ouvertures (angles en degrés)
      H.disc(cx, cy, r, z, ST.cave);
      for (let y = Math.floor(cy - r - 3); y <= Math.ceil(cy + r + 3); y++) for (let x = Math.floor(cx - r - 3); x <= Math.ceil(cx + r + 3); x++) {
        const d = Math.hypot(x - cx, y - cy), a = (Math.atan2(y - cy, x - cx) * 180 / Math.PI + 360) % 360;
        if (d > r - 0.6 && d < r + 1.9 && !gaps.some(q => { let e = Math.abs(a - q); if (e > 180) e = 360 - e; return e < 26; })) H.wall(x, y);
      }
      clear.push([cx, cy, r - 1]);
    };
    H.spire = (x, y, big) => { H.wall(x, y); H.wall(x + 1, y); H.wall(x, y + 1); if (big) { H.wall(x - 1, y); H.wall(x + 1, y + 1); } };
    H.dec = (x, y, code) => { if (inb(x, y) && g[y * GW + x] === 0) g[y * GW + x] = code; };
    H.decor = (pe, pi) => {   // coquillages (code 5), algues et coraux (code 3) : denses au bord, rares ailleurs, jamais sur les sentiers ni près des points clés
      for (let y = 5; y < GH - 5; y++) for (let x = 5; x < GW - 5; x++) {
        const i = y * GW + x; if (g[i] !== 0 || mask[i]) continue;
        if (clear.some(q => Math.hypot(x - q[0], y - q[1]) < q[2])) continue;
        let edge = false; for (let dy = -2; dy <= 2 && !edge; dy++) for (let dx = -2; dx <= 2; dx++) if (g[(y + dy) * GW + x + dx] === 2) { edge = true; break; }
        const r = (hxy(x * 3, y * 7) % 1000) / 1000; if (r < (edge ? pe : pi)) g[i] = (hxy(x, y) & 3) < 2 ? 5 : 3;
      }
    };
    return H;
  }
  function finishPts(W, B, H, start, lair, gate, zc, spawns, guards) {
    W.pts = { start: B.px(start[0], start[1]), lair: B.px(lair[0], lair[1]), gate: B.px(gate[0], gate[1]), keepSeeds: [], shelters: [], cave: false, zoneCenter: [null].concat(zc.map(p => B.px(p[0], p[1]))) };
    W.spawns = spawns.map(p => B.px(p[0], p[1])); W.pts.guards = guards;
  }
  const CLS = ['ab_guerrier', 'ab_lanceur', 'ab_chasseur', 'ab_eclaireur', 'ab_cuirasse'];
  const mkGuards = (pts) => pts.map((p, i) => [p[0], p[1], CLS[i % CLS.length]]);
  const shore = (H) => { H.disc(12, 32, 8, 1, ST.sand); H.disc(10, 25, 3, 1, ST.sand); H.disc(10, 39, 3, 1, ST.sand); H.hole(15, 36, 1.2); H.clear.push([12, 32, 5]); };
  const spawns = [[10, 32], [10, 34], [12, 30], [9, 31]];
  const rockRing = (H, cx, cy, ar, openAng) => { for (let y = cy - ar - 4; y <= cy + ar + 4; y++) for (let x = cx - ar - 4; x <= cx + ar + 4; x++) { const d = Math.hypot(x - cx, y - cy), a = (Math.atan2(y - cy, x - cx) * 180 / Math.PI + 360) % 360; let e = Math.abs(a - openAng); if (e > 180) e = 360 - e; if (d > ar * 0.98 && d < ar * 0.98 + 2.2 && e > 22) H.wall(x, y); } };

  // ---------- 1. Crocodile : chaîne d'îlots flottants, sentier sinueux, arène en anneau autour d'un puits ----------
  WB.ROAD_MAPS.abysse_croco = function (W, B) {
    const H = kit(W, B); shore(H);
    const main = [[12, 32], [20, 27], [28, 36], [36, 28], [44, 36], [52, 29], [60, 32]];
    H.road(main, 3.4, 1, ST.bed);
    const isl = [[24, 14, 5, 22, 28], [27, 51, 5.5, 29, 37], [44, 13, 5, 37, 29], [47, 51, 5, 45, 36]];
    for (const [x, y, r, bx, by] of isl) { H.disc(x, y, r, 2, ST.weed); H.road(H.meander([bx, by], [x, y], 2, 2, 10), 3, 2, ST.bed); H.hole(x + 2.2, y - 1.4, 1.3); H.clear.push([x, y, 3]); }
    const cx = 72, cy = 32, ar = 19; H.disc(cx, cy, ar, 3, 4); H.hole(cx, cy, 9);
    H.road([[cx - 10, cy], [cx + 10, cy]], 4, 3, 5, true); H.road([[cx, cy - 10], [cx, cy + 10]], 4, 3, 5, true);   // ponts en croix au-dessus du puits
    rockRing(H, cx, cy, ar, 180);
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI2 + 0.5, px = Math.round(cx + Math.cos(a) * 14), py = Math.round(cy + Math.sin(a) * 14); H.dec(px, py, 3); }
    H.clear.push([cx, cy, ar - 4], [cx - ar, cy, 5]);
    H.spire(33, 22, 1); H.spire(48, 42, 1); H.spire(18, 20, 0);
    H.decor(0.1, 0.03);
    finishPts(W, B, H, [10, 32], [cx + 13, cy], [cx - ar + 2, cy], [[12, 32], [32, 32], [cx, cy]], spawns,
      mkGuards([[22, 27], [24, 16], [28, 36], [27, 50], [36, 28], [44, 15], [44, 36], [47, 50], [54, 30]]));
  };

  // ---------- 2. Crabe : récif percé de grottes, tunnels de roche, arène de lit marin avec trous ----------
  WB.ROAD_MAPS.abysse_crabe = function (W, B) {
    const H = kit(W, B); shore(H);
    H.road(H.meander([16, 32], [24, 32], 1.5, 1, 6), 3.4, 1, ST.bed);
    H.cave(30, 32, 6, [180, 0, 90, 270], 1); H.road([[36, 32], [44, 30]], 3.4, 1, ST.bed);
    H.cave(51, 30, 6, [180, 0, 90, 270], 2); H.road([[57, 30], [60, 32]], 3.4, 1, ST.bed);
    H.cave(26, 14, 5, [90], 2); H.road(H.meander([29, 27], [26, 19], 2, 1, 8), 3, 2, ST.bed);
    H.cave(30, 50, 5, [270], 2); H.road(H.meander([31, 38], [30, 45], 2, 1, 8), 3, 2, ST.bed);
    H.disc(52, 12, 4.5, 2, ST.weed); H.road(H.meander([51, 24], [52, 15], 2, 2, 8), 3, 2, ST.bed); H.hole(54, 11, 1.2);
    H.disc(54, 51, 5, 2, ST.weed); H.road(H.meander([52, 36], [54, 47], 2, 2, 8), 3, 2, ST.bed); H.hole(56, 52, 1.3);
    const cx = 72, cy = 32, ar = 18; H.disc(cx, cy, ar, 3, ST.bed); rockRing(H, cx, cy, ar, 180);
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI2 + 0.45; H.hole(cx + Math.cos(a) * 10.5, cy + Math.sin(a) * 10.5, 1.5); }
    for (let k = 0; k < 7; k++) { const a = k / 7 * PI2 + 0.1; H.dec(Math.round(cx + Math.cos(a) * 15), Math.round(cy + Math.sin(a) * 15), 3); }
    H.clear.push([cx, cy, ar - 3], [cx - ar, cy, 5]);
    H.decor(0.09, 0.03);
    finishPts(W, B, H, [10, 32], [cx + 3, cy], [cx - ar - 1, cy], [[12, 32], [32, 32], [cx, cy]], spawns,
      mkGuards([[28, 32], [32, 31], [26, 14], [30, 50], [50, 30], [53, 31], [52, 12], [54, 50], [58, 30]]));
  };

  // ---------- 3. Raie : lagon en spirale (sentier enroulé autour d'un plateau central) ----------
  WB.ROAD_MAPS.abysse_raie = function (W, B) {
    const H = kit(W, B); shore(H);
    H.road(H.meander([16, 32], [47, 32], 3, 3, 16), 3.4, 1, ST.bed);
    for (const [x, y, r, bx, by] of [[26, 15, 5, 25, 30], [28, 50, 5, 27, 34], [38, 14, 4.5, 38, 29], [40, 51, 4.5, 40, 35]]) { H.disc(x, y, r, 2, ST.weed); H.road(H.meander([bx, by], [x, y], 2, 1, 10), 3, 2, ST.bed); H.hole(x + 1.8, y + 1.2, 1.2); H.clear.push([x, y, 3]); }
    const cx = 68, cy = 32, sp = [];
    for (let i = 0; i <= 70; i++) { const t = i / 70, r = 21 - 10 * t, a = Math.PI + t * PI2 * 1.25; sp.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.95]); }
    H.road(sp, 4.4, 3, 4);
    H.disc(cx, cy, 8.5, 3, 4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI2 + 0.3, px = Math.round(cx + Math.cos(a) * 6), py = Math.round(cy + Math.sin(a) * 6); H.dec(px, py, 3); }
    H.clear.push([cx, cy, 7]);
    H.spire(56, 20, 1); H.spire(80, 44, 1);
    H.decor(0.1, 0.03);
    const q = i => sp[i].map(Math.round);
    finishPts(W, B, H, [10, 32], [cx, cy], [cx - 21, cy], [[12, 32], [34, 32], [cx, cy]], spawns,
      mkGuards([[26, 16], [28, 49], [38, 15], [40, 50], [24, 32], [36, 31], q(16), q(34), q(52)]));
  };

  // ---------- 4. Dévoreur : ruines englouties à terrasses (dalles, colonnades, tours, bassins) ----------
  WB.ROAD_MAPS.abysse_devoreur = function (W, B) {
    const H = kit(W, B); shore(H);
    const rect = (x0, y0, x1, y1, z, st) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) H.floor(x, y, z, st); };
    const mp = H.meander([16, 32], [48, 32], 2.5, 2, 16); H.road(mp, 3.4, 1, ST.bed);
    for (const [x, y, bx, by] of [[27, 17, Math.round(mp[5][0]), Math.round(mp[5][1])], [33, 48, Math.round(mp[9][0]), Math.round(mp[9][1])], [44, 16, 42, 29], [46, 49, 45, 35]]) { rect(x - 3, y - 3, x + 3, y + 3, 2, ST.ruin); H.road([[bx, by], [x, y + (y < 32 ? 3 : -3)]], 3, 2, ST.bed); for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) H.dec(x + dx, y + dy, 3); H.hole(x + 1.8, y - 1.8, 1.1); H.clear.push([x, y, 3.6]); }
    rect(50, 18, 86, 46, 3, ST.bed); rect(56, 23, 80, 41, 3, ST.ruin); rect(63, 27, 73, 37, 3, 4);
    for (let y = 18; y <= 46; y++) for (let x = 50; x <= 86; x++) { const edge = x === 50 || x === 86 || y === 18 || y === 46; if (edge && !(x === 50 && y >= 29 && y <= 35) && ((x + y) % 5 !== 0)) H.wall(x, y); }
    for (const [x, y] of [[51, 19], [85, 19], [51, 45], [85, 45]]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) H.wall(x + dx, y + dy);
    for (let x = 58; x <= 78; x += 4) { if (Math.abs(x - 68) > 3) { H.dec(x, 24, 3); H.dec(x, 40, 3); } }
    for (const [x, y] of [[58, 26], [78, 26], [58, 38], [78, 38]]) H.hole(x, y, 1.5);
    H.clear.push([68, 32, 10], [50, 32, 5]);
    H.decor(0.1, 0.02);
    finishPts(W, B, H, [10, 32], [68, 32], [49, 32], [[12, 32], [34, 32], [68, 32]], spawns,
      mkGuards([[27, 17], [33, 48], [44, 16], [46, 49], mp[4].map(Math.round), mp[7].map(Math.round), mp[10].map(Math.round), mp[13].map(Math.round), [56, 32]]));
  };

  // ---------- 5. Serpent : grand sentier en S entre des pics de roche, arène ovale autour d'un lac en croissant ----------
  WB.ROAD_MAPS.abysse_serpent = function (W, B) {
    const H = kit(W, B); shore(H);
    const main = [[12, 32], [20, 42], [30, 44], [36, 32], [30, 20], [38, 14], [48, 22], [52, 36], [58, 44], [64, 36], [66, 32]];
    H.road(main, 3.6, 1, ST.bed);
    for (const [x, y, r, bx, by] of [[24, 54, 4.5, 21, 43], [46, 10, 4, 41, 15], [44, 52, 4.5, 31, 44], [60, 12, 4.5, 50, 22]]) { H.disc(x, y, r, 2, ST.weed); H.road(H.meander([bx, by], [x, y], 2, 1, 10), 3, 2, ST.bed); H.hole(x + 1.7, y - 1, 1.1); H.clear.push([x, y, 3]); }
    const cx = 76, cy = 32;
    for (let y = 8; y <= 56; y++) for (let x = 60; x <= 90; x++) { const dx = (x - cx) / 15.5, dy = (y - cy) / 23; if (dx * dx + dy * dy <= 1) H.floor(x, y, 3, ST.bed); }
    for (let y = 18; y <= 46; y++) for (let x = 66; x <= 90; x++) { const a = Math.hypot(x - 75, y - cy), b = Math.hypot(x - 79, y - cy); if (a <= 8 && b > 6.5) H.floor(x, y, 3, ST.bed) , H.g[y * H.GW + x] = 2; }
    for (const [x, y] of [[65, 14], [86, 12], [86, 52], [65, 50], [90, 32], [70, 24], [70, 40]]) H.spire(x, y, 1);
    for (let k = 0; k < 8; k++) { const a = k / 8 * PI2 + 0.2; H.dec(Math.round(cx + Math.cos(a) * 12), Math.round(cy + Math.sin(a) * 19), 3); }
    H.spire(26, 31, 1); H.spire(44, 30, 1); H.spire(18, 28, 0);
    H.clear.push([cx, cy, 9], [60, 32, 6]);
    H.decor(0.09, 0.03);
    const q = i => main[i].map(Math.round);
    finishPts(W, B, H, [10, 32], [cx + 6, cy - 12], [62, 33], [[12, 32], [34, 30], [cx, cy]], spawns,
      mkGuards([q(2), q(4), q(5), q(6), q(8), [24, 53], [46, 11], [44, 51], [60, 13]]));
  };

  for (const m of Object.keys(REEF)) { WB.ROAD_MAP_THEME[m] = 'abyss'; }
})(window.WB);
