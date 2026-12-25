'use strict';
// Niveau 4 (Royaume du Feu) : outils de dessin communs aux généraux et au boss.
// Règle de l'auteur (24/12) : pas de grosses formes géométriques droites. Tout est tracé en courbes lissées, en nombreuses petites plaques ;
// entre les plaques on voit de la lave, jamais du noir. Flammes animées, jamais vertes (noir, violet, rouge, jaune, orange, blanc seulement).
window.WB = window.WB || {};
(function (WB) {
  const TAU = Math.PI * 2;
  const FX = WB.fire = WB.fire || {};

  FX.rng = function (seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  // contour fermé passant par les points (Catmull-Rom converti en courbes de Bézier)
  FX.smooth = function (c, pts) {
    const n = pts.length; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    c.closePath();
  };
  // polygone aux coins arrondis (plaques de roche)
  FX.round = function (c, poly) {
    const n = poly.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let m = mid(poly[0], poly[1]);
    c.beginPath(); c.moveTo(m[0], m[1]);
    for (let i = 1; i <= n; i++) { const v = poly[i % n], m2 = mid(v, poly[(i + 1) % n]); c.quadraticCurveTo(v[0], v[1], m2[0], m2[1]); }
    c.closePath();
  };
  function clip(poly, ux, uy, mx, my) {
    const out = [], n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], da = (a[0] - mx) * ux + (a[1] - my) * uy, db = (b[0] - mx) * ux + (b[1] - my) * uy;
      if (da <= 0) out.push(a);
      if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  // cellules de Voronoï séparées d'un jour (gap) : ce sont les plaques, le jour laisse voir la lave
  FX.cells = function (bb, seeds, gap) {
    return seeds.map((s, i) => {
      let poly = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]];
      for (let j = 0; j < seeds.length && poly.length >= 3; j++) {
        if (j === i) continue; const o = seeds[j], nx = o[0] - s[0], ny = o[1] - s[1], l = Math.hypot(nx, ny) || 1, ux = nx / l, uy = ny / l;
        poly = clip(poly, ux, uy, (s[0] + o[0]) / 2 - ux * gap / 2, (s[1] + o[1]) / 2 - uy * gap / 2);
      }
      return { poly: poly, seed: s };
    }).filter(c => c.poly.length >= 3);
  };

  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const ROCK = ['#2a2328', '#302a30', '#27212a', '#352d33', '#2c262b', '#38302f'];

  // Fabrique une pièce du corps : plaques sombres, deux textures de lave (fondu animé) et une couche de tatouages de feu.
  // def : { outline:[[x,y]..], seedN, cell, gap, tattoo:[[x0,y0,cx,cy,x1,y1]..] (courbes quadratiques), seed, hot:[[x,y,r]..] }
  FX.part = function (def) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of def.outline) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const M = 8, ox = -x0 + M, oy = -y0 + M, W = x1 - x0 + 2 * M, H = y1 - y0 + 2 * M, rnd = FX.rng(def.seed || 1);
    const out = def.outline.map(p => [p[0] + ox, p[1] + oy]);
    const plates = cv(W, H), pc = plates.getContext('2d'), lavaA = cv(W, H), lavaB = cv(W, H), ink = cv(W, H);
    // graines des plaques : grille irrégulière gardée à l'intérieur du contour
    pc.save(); FX.smooth(pc, out); const seeds = [], cs = def.cell || 30;
    for (let gy = M; gy < H - M; gy += cs) for (let gx = M; gx < W - M; gx += cs) { const sx = gx + cs * (0.15 + 0.7 * rnd()), sy = gy + cs * (0.15 + 0.7 * rnd()); if (pc.isPointInPath(sx, sy)) seeds.push([sx, sy]); }
    if (!seeds.length) seeds.push([W / 2, H / 2]);
    pc.clip();
    const cells = FX.cells([-4, -4, W + 4, H + 4], seeds, def.gap || 3.6);
    for (const ce of cells) {
      const cx = ce.seed[0], cy = ce.seed[1], poly = ce.poly.map(p => [cx + (p[0] - cx) * 0.97, cy + (p[1] - cy) * 0.97]);
      FX.round(pc, poly); const g = pc.createLinearGradient(cx - cs * 0.7, cy - cs * 0.7, cx + cs * 0.7, cy + cs * 0.7);
      const base = ROCK[Math.floor(rnd() * ROCK.length)]; g.addColorStop(0, '#3a3238'); g.addColorStop(0.4, base); g.addColorStop(1, '#0f0b0e'); pc.fillStyle = g; pc.fill();
      pc.save(); pc.clip(); pc.lineJoin = 'round';
      FX.round(pc, poly); pc.strokeStyle = 'rgba(255,92,18,.5)'; pc.lineWidth = 3.4; pc.stroke();     // bord rougeoyant de la plaque
      pc.strokeStyle = 'rgba(255,176,60,.55)'; pc.lineWidth = 1.1; pc.stroke();
      pc.strokeStyle = 'rgba(8,4,6,.55)'; pc.lineWidth = 1.2; pc.beginPath();                          // fissure fine
      const a = rnd() * TAU, l = cs * (0.25 + 0.3 * rnd()); pc.moveTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); pc.quadraticCurveTo(cx + Math.cos(a + 1.4) * l * 0.4, cy + Math.sin(a + 1.4) * l * 0.4, cx - Math.cos(a) * l * 0.8, cy - Math.sin(a) * l * 0.8); pc.stroke();
      pc.restore();
    }
    pc.restore(); FX.smooth(pc, out); pc.strokeStyle = '#120a0b'; pc.lineWidth = 3.2; pc.lineJoin = 'round'; pc.stroke();
    pc.save(); FX.smooth(pc, out); pc.clip(); pc.strokeStyle = 'rgba(255,120,30,' + (def.rim == null ? 0.45 : def.rim) + ')'; pc.lineWidth = 5; FX.smooth(pc, out); pc.stroke(); pc.restore();
    FX.smooth(pc, out); pc.strokeStyle = '#120a0b'; pc.lineWidth = 2.2; pc.stroke();
    // lave : deux variantes qui se fondent l'une dans l'autre
    [lavaA, lavaB].forEach((L, k) => {
      const lc = L.getContext('2d'); lc.save(); FX.smooth(lc, out); lc.clip();
      const bg = lc.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#ff9a20'); bg.addColorStop(0.55, '#e8470c'); bg.addColorStop(1, '#a91a06'); lc.fillStyle = bg; lc.fillRect(0, 0, W, H);
      const r2 = FX.rng((def.seed || 1) * 31 + k * 7), hot = def.hot || [[W / 2 - ox, H / 2 - oy, Math.max(W, H) * 0.6]];
      for (const h of hot) { const g = lc.createRadialGradient(h[0] + ox + (k ? 4 : -4), h[1] + oy + (k ? -3 : 3), 0, h[0] + ox, h[1] + oy, h[2]); g.addColorStop(0, 'rgba(255,248,170,1)'); g.addColorStop(0.35, 'rgba(255,200,60,.85)'); g.addColorStop(1, 'rgba(255,120,20,0)'); lc.fillStyle = g; lc.fillRect(0, 0, W, H); }
      for (let i = 0; i < 9; i++) { const g = lc.createRadialGradient(r2() * W, r2() * H, 0, 0, 0, 1); const px = r2() * W, py = r2() * H, pr = 8 + r2() * 14, gg = lc.createRadialGradient(px, py, 0, px, py, pr); gg.addColorStop(0, 'rgba(255,236,120,.9)'); gg.addColorStop(1, 'rgba(255,150,30,0)'); lc.fillStyle = gg; lc.beginPath(); lc.arc(px, py, pr, 0, TAU); lc.fill(); }
      lc.restore();
    });
    // tatouages de feu
    const ic = ink.getContext('2d'); ic.save(); FX.smooth(ic, out); ic.clip(); ic.lineCap = 'round'; ic.lineJoin = 'round';
    for (const [w, col] of [[6, 'rgba(255,90,10,.35)'], [2.8, '#ff9d2a'], [1.1, '#fff0a8']]) { ic.strokeStyle = col; ic.lineWidth = w; for (const s of def.tattoo || []) { ic.beginPath(); ic.moveTo(s[0] + ox, s[1] + oy); if (s.length >= 8) ic.bezierCurveTo(s[2] + ox, s[3] + oy, s[4] + ox, s[5] + oy, s[6] + ox, s[7] + oy); else ic.quadraticCurveTo(s[2] + ox, s[3] + oy, s[4] + ox, s[5] + oy); ic.stroke(); } }
    ic.restore();
    return { plates: plates, lavaA: lavaA, lavaB: lavaB, ink: ink, ox: ox, oy: oy, w: W, h: H, seed: def.seed || 1 };
  };
  // dessine une pièce à l'origine courante ; k = intensité des tatouages
  FX.drawPart = function (c, p, t, k, tint) {
    const x = -p.ox, y = -p.oy, ph = p.seed * 1.7;
    c.drawImage(p.lavaA, x, y);
    c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3.1 + ph); c.drawImage(p.lavaB, x, y); c.globalAlpha = 1;
    c.drawImage(p.plates, x, y);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, (0.55 + 0.35 * Math.sin(t * 4.2 + ph * 2.3)) * (k == null ? 1 : k)); c.drawImage(p.ink, x, y); c.restore();
  };

  // ---------- flammes ----------
  // palette : jamais de vert. 'orange' par défaut ; d'autres généraux pourront utiliser 'noire', 'violette', 'jaune', 'blanche'
  FX.PAL = {
    orange: ['rgba(255,70,14,.85)', '#ff8a1c', '#ffd23a', '#fff4b8'],
    rouge: ['rgba(190,20,10,.85)', '#f03a14', '#ff8a24', '#ffd890'],
    jaune: ['rgba(255,150,10,.85)', '#ffc21a', '#ffe85a', '#fffbd0'],
    blanche: ['rgba(255,200,120,.8)', '#fff0cc', '#ffffff', '#ffffff'],
    violette: ['rgba(90,20,150,.85)', '#8a30d8', '#d070ff', '#f8e0ff'],
    noire: ['rgba(20,6,30,.9)', '#2e0e46', '#7a2cc0', '#e0a8ff']
  };
  // langue de feu : base en (x,y), pointe vers le haut ; quatre couches emboîtées
  FX.tongue = function (c, x, y, w, h, t, ph, pal) {
    pal = pal || FX.PAL.orange; const sw = Math.sin(t * 5 + ph) * w * 0.9, hh = h * (0.82 + 0.18 * Math.sin(t * 9 + ph * 2.1)), K = [1, 0.74, 0.48, 0.24];
    for (let i = 0; i < 4; i++) {
      const k = K[i], wk = w * k, tx = x + sw * (0.8 + 0.25 * i), ty = y - hh * (k * 0.86 + 0.14 * (i === 0 ? 1 : 0.5));
      c.fillStyle = pal[i]; c.beginPath(); c.moveTo(x - wk, y);
      c.bezierCurveTo(x - wk * 1.35, y - hh * 0.4 * k, x + sw * 0.15, y - hh * 0.72 * k, tx, ty);
      c.bezierCurveTo(x + sw * 1.1 + wk * 0.5, y - hh * 0.56 * k, x + wk * 1.4, y - hh * 0.3 * k, x + wk, y); c.closePath(); c.fill();
    }
  };
  // touffe de n langues avec halo additif
  FX.tuft = function (c, x, y, size, t, seed, n, pal) {
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y - size * 0.4, 0, x, y - size * 0.4, size * 1.1); g.addColorStop(0, 'rgba(255,150,40,.38)'); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y - size * 0.4, size * 1.1, 0, TAU); c.fill(); c.restore();
    for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) - 0.5, hh = size * (1 - Math.abs(u) * 0.85) * (0.8 + 0.3 * Math.sin(seed * 3 + i * 2.1)); FX.tongue(c, x + u * size * 0.7, y, size * 0.22, hh, t, seed + i * 1.3, pal); }
  };
  // long panache courbe qui s'effile (cornes de feu, crinière) : p0 base, p1 contrôle, p2 pointe, r0 rayon à la base
  FX.plume = function (c, p0, p1, p2, r0, t, ph, pal) {
    pal = pal || FX.PAL.orange; const N = 30;
    for (let L = 0; L < 4; L++) {
      c.fillStyle = pal[L]; const sc = [1, 0.74, 0.5, 0.26][L];
      for (let i = 0; i <= N; i++) {
        const u = i / N, w = Math.sin(t * 4 + ph + u * 5) * 6 * u, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u;
        const x = a * p0[0] + b * (p1[0] + w) + d * (p2[0] + w * 1.6), y = a * p0[1] + b * p1[1] + d * p2[1] - Math.sin(t * 7 + ph + u * 4) * 2 * u;
        c.beginPath(); c.arc(x, y, Math.max(0.5, r0 * sc * Math.pow(1 - u, 0.85)), 0, TAU); c.fill();
      }
    }
  };
  // braises qui montent autour de (x,y)
  FX.embers = function (c, x, y, spread, rise, t, n, seed) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const ph = (t * (0.45 + 0.1 * (i % 3)) + i * 0.173 + seed) % 1, px = x + Math.sin(i * 7.3 + seed * 5 + t * 1.3) * spread * (0.4 + ph * 0.6), py = y - ph * rise, a = (1 - ph) * 0.9;
      c.fillStyle = 'rgba(255,' + (150 + (i * 23) % 90) + ',50,' + a + ')'; c.beginPath(); c.arc(px, py, 1.4 + (i % 3) * 0.7 * (1 - ph), 0, TAU); c.fill();
    }
    c.restore();
  };

  // ---------- vrai feu : sprites doux additifs, émission continue sans état (fonction du temps), turbulence, braises, fumée noire ----------
  const SPR = {};
  function sprite(col, kind) {
    const key = col + kind; if (SPR[key]) return SPR[key];
    const c = cv(64, 64), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'destination-in';
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(kind === 'smoke' ? 0.35 : 0.3, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return SPR[key] = c;
  }
  const solid = col => col.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, 'rgb($1,$2,$3)');
  function blob(c, spr, x, y, r, sq, ang, a) { c.globalAlpha = a; c.save(); c.translate(x, y); c.rotate(ang); c.drawImage(spr, -r, -r * sq, r * 2, r * 2 * sq); c.restore(); }
  // flamme : orientée par (dx,dy) ; size = largeur de la base ; hauteur environ 2,4 fois size
  FX.flame = function (c, x, y, size, t, seed, o) {
    o = o || {}; const pal = o.pal || FX.PAL.orange, dx = o.dx || 0, dy = o.dy == null ? -1 : o.dy, N = o.n || 8, H = size * (o.len || 2.5), px = -dy, py = dx, ang = Math.atan2(dy, dx) + Math.PI / 2, s0 = sprite(solid(pal[0]), 'f'), s1 = sprite(solid(pal[1]), 'f'), s2 = sprite(solid(pal[2]), 'f'), s3 = sprite(solid(pal[3]), 'f');
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < N; k++) {
      const ph = (t * 1.35 + k / N + seed * 0.37) % 1, wob = Math.sin(ph * 6.5 + seed * 3 + k * 1.9 + t * 2.6) * size * 0.45 * ph + Math.sin(t * 8 + k * 2.1 + seed) * size * 0.06,
        r = size * (0.62 * Math.pow(1 - ph, 0.75) * (0.8 + 0.2 * Math.sin(k * 2.3 + seed)) + 0.07), cx = x + dx * ph * H + px * wob, cy = y + dy * ph * H + py * wob, al = Math.pow(1 - ph, 0.9);
      if (pass === 0) blob(c, ph < 0.55 ? s1 : s0, cx, cy, r * 1.5, 1.35, ang, 0.4 * al);
      else if (pass === 1) blob(c, s2, cx, cy, r * 0.95, 1.3, ang, 0.5 * al);
      else if (ph < 0.4) blob(c, s3, cx, cy, r * 0.5, 1.25, ang, 0.8 * (1 - ph * 2.5));
    }
    c.restore();
    if (o.smoke) FX.smoke(c, x + dx * H * 0.75, y + dy * H * 0.75, size * 0.9, t, seed + 3, { dx: dx, dy: dy });
  };
  // fumée noire : sprites sombres en fusion normale, qui grossissent et s'effacent en montant
  FX.smoke = function (c, x, y, size, t, seed, o) {
    o = o || {}; const dx = o.dx || 0, dy = o.dy == null ? -1 : o.dy, N = o.n || 6, H = size * 4.2, sp = sprite('rgb(26,22,26)', 'smoke');
    c.save(); for (let k = 0; k < N; k++) {
      const ph = (t * 0.55 + k / N + seed * 0.29) % 1, wob = Math.sin(ph * 4 + seed + k * 2.2 + t) * size * 0.9 * ph, r = size * (0.35 + ph * 1.15);
      c.globalAlpha = 0.42 * Math.sin(Math.min(1, ph * 1.15) * Math.PI) * (o.a == null ? 1 : o.a); c.drawImage(sp, x + dx * ph * H - dy * wob - r, y + dy * ph * H + dx * wob - r, r * 2, r * 2); }
    c.restore(); c.globalAlpha = 1;
  };
  FX.tuft = function (c, x, y, size, t, seed, n, pal) {
    n = n || 3; for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) - 0.5; FX.flame(c, x + u * size * 0.9, y - Math.abs(u) * size * 0.2, size * (0.34 - Math.abs(u) * 0.12), t, seed + i * 1.7, { pal: pal, dx: u * 0.35, dy: -1, n: 5, len: 2.8 }); }
  };
  FX.plume = function (c, p0, p1, p2, r0, t, ph, pal) {
    const dx = p2[0] - p0[0], dy = p2[1] - p0[1], L = Math.hypot(dx, dy) || 1;
    FX.flame(c, p0[0], p0[1], Math.max(6, L / 2.6 * 0.5 + r0 * 0.9), t, ph, { pal: pal, dx: dx / L, dy: dy / L, n: 11, len: 2.6 });
  };
})(window.WB);
