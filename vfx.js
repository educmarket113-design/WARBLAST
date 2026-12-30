// Effets visuels des capacités : couleurs vives, lumière additive, auras, particules calculées en fonction du temps (aucune mise à jour à gérer)
(function (WB) {
  'use strict';
  const PI2 = Math.PI * 2;
  const hs = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ease = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, a)) + ')'; };
  const glow = (c, x, y, r, col, a) => { if (r < 0.5 || a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); };
  const add = (c) => { c.save(); c.globalCompositeOperation = 'lighter'; };
  const poly = (c, x, y, r, n, rot) => { c.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * PI2; i ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };
  const star = (c, x, y, r, n, rot, k) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * PI2, rr = i & 1 ? r * k : r; i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); };

  // palettes vives par capacité : [couleur dominante, lumière, accent]
  const PAL = {
    fire: ['#ff3a00', '#ffe14a', '#ff9a00'], ice: ['#17e0ff', '#eaffff', '#8a5cff'], bolt: ['#ffe600', '#ffffff', '#2f8bff'], shield: ['#14e6ff', '#ffffff', '#9a5cff'],
    hole: ['#c400ff', '#ff3fd8', '#3a0070'], wall: ['#ffb020', '#fff0a0', '#ff6a00'], tp: ['#ff2fd0', '#ffffff', '#00e5ff'], dash: ['#00ff9d', '#ffffff', '#00b3ff'],
    scythe: ['#ff1f5a', '#ffd0e0', '#9a00ff'], invis: ['#a56bff', '#ffffff', '#00e5ff'], spider: ['#7dff2a', '#eaffc0', '#00d68f'], clown: ['#ff2fa8', '#ffee33', '#2fd8ff'],
    necro: ['#00ff88', '#d9ffe9', '#7a2cff'], turret: ['#ff8a00', '#fff1b0', '#ff2a00'], jump: ['#ffd400', '#ffffff', '#ff6a00'], glut: ['#ff5c1f', '#ffe14a', '#a2ff00'],
    summon: ['#7a5cff', '#e6e0ff', '#00e5ff'], cancel: ['#d8f0ff', '#ffffff', '#ff4a7a'], clone: ['#00e5ff', '#ffffff', '#ff2fd0']
  };
  WB.VFX_PAL = PAL;

  // ---------- projectiles ----------
  function fireProj(c, p, t) {
    const ang = Math.atan2(p.dy, p.dx), ca = Math.cos(ang), sa = Math.sin(ang), fl = 1 + 0.1 * Math.sin(t * 42 + p.x0);
    add(c);
    for (let i = 13; i >= 0; i--) {   // traînée de flammes qui ondule
      const q = i / 14, d = i * 10, w = Math.sin(t * 16 + i * 1.2) * q * 9, px = p.x - ca * d - sa * w, py = p.y - sa * d + ca * w, r = (17 - 12 * q) * fl;
      glow(c, px, py, r * 1.9, q < 0.35 ? '#ff6a00' : '#ff1f00', 0.5 * (1 - q));
      glow(c, px, py, r, q < 0.3 ? '#ffe14a' : q < 0.6 ? '#ff9a00' : '#ff3a00', 0.85 * (1 - q * 0.8));
    }
    glow(c, p.x, p.y, 46 * fl, '#ff4a00', 0.5); glow(c, p.x, p.y, 28 * fl, '#ff9a00', 0.9); glow(c, p.x, p.y, 16, '#fff3b0', 1);
    for (let k = 0; k < 5; k++) {   // langues de feu autour du cœur
      const a = ang + Math.PI + (k - 2) * 0.5 + Math.sin(t * 12 + k) * 0.2, L = 26 + 8 * Math.sin(t * 20 + k * 2);
      c.fillStyle = rgba(k & 1 ? '#ffb000' : '#ff5a00', 0.8); c.beginPath(); c.moveTo(p.x + Math.cos(a + 1.57) * 8, p.y + Math.sin(a + 1.57) * 8); c.lineTo(p.x + Math.cos(a) * L, p.y + Math.sin(a) * L); c.lineTo(p.x + Math.cos(a - 1.57) * 8, p.y + Math.sin(a - 1.57) * 8); c.closePath(); c.fill();
    }
    for (let k = 0; k < 6; k++) { const ph = (t * 2.2 + k / 6) % 1, a = ang + Math.PI + (hs(k + p.x0) - 0.5) * 1.8; glow(c, p.x + Math.cos(a) * ph * 52, p.y + Math.sin(a) * ph * 52, 3.4, '#ffe14a', 1 - ph); }   // étincelles
    c.restore();
  }

  // ---------- effets ----------
  const FX = {}, SIGREF = {};
  FX.fireBeam = function (c, e, u, a, t) {
    const dx = e.x2 - e.x, dy = e.y2 - e.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = (e.w || 20) * (0.8 + 0.2 * Math.sin(t * 50)) * Math.min(1, (1 - u) * 2.5 + 0.35);
    add(c); c.lineCap = 'round';
    for (const [k, col, al] of [[3.2, '#ff2a00', 0.28], [2.1, '#ff7a00', 0.5], [1.3, '#ffc21a', 0.8], [0.55, '#fff6c8', 1]]) { c.strokeStyle = rgba(col, al * Math.min(1, a * 1.8)); c.lineWidth = w * k; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x2, e.y2); c.stroke(); }
    for (let k = 0; k < 18; k++) {   // flammèches qui s'échappent du rayon
      const q = (k / 18 + u * 1.6) % 1, off = Math.sin(k * 5.1 + t * 14) * w * (0.6 + q), x = e.x + dx * q + nx * off, y = e.y + dy * q + ny * off;
      glow(c, x, y, 10 + 8 * (1 - q), q < 0.5 ? '#ffd23a' : '#ff5a00', 0.75 * a);
    }
    glow(c, e.x, e.y, w * 2.6, '#ffe14a', 0.9 * a); glow(c, e.x2, e.y2, w * 3, '#ff6a00', 0.85 * a); glow(c, e.x2, e.y2, w * 1.4, '#fff3b0', a);
    c.restore();
  };
  FX.fireWhirl = function (c, e, u, a, t) {
    const cx = e.f ? e.f.x : e.x, cy = e.f ? e.f.y : e.y, R = e.r * Math.min(1, u * 6), fade = u > 0.8 ? (1 - u) / 0.2 : 1, ang = e.t * 7;
    add(c); glow(c, cx, cy, R * 1.15, '#ff3a00', 0.38 * fade); glow(c, cx, cy, R * 0.6, '#ffb000', 0.3 * fade);
    c.strokeStyle = rgba('#ffe14a', 0.7 * fade); c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, 0, PI2); c.stroke();
    for (let k = 0; k < 12; k++) { const aa = -ang * 0.5 + k / 12 * PI2; c.fillStyle = rgba('#fff3b0', 0.85 * fade); c.beginPath(); c.arc(cx + Math.cos(aa) * R, cy + Math.sin(aa) * R * 0.9, 4, 0, PI2); c.fill(); }   // runes qui tournent
    for (let arm = 0; arm < 5; arm++) for (let k = 0; k < 24; k++) {
      const q = k / 24, aa = ang + arm * PI2 / 5 + q * 2.6, rr = R * (0.18 + 0.82 * q), x = cx + Math.cos(aa) * rr, y = cy + Math.sin(aa) * rr * 0.92;
      glow(c, x, y, 8 + 14 * q, q < 0.35 ? '#fff0a0' : q < 0.7 ? '#ff9a00' : '#ff2a00', 0.7 * fade);
    }
    c.restore();
  };
  FX.iceNova = function (c, e, u, a, t) {
    const R = e.r * Math.min(1, u * 3.2), fade = u > 0.55 ? (1 - u) / 0.45 : 1; add(c);
    glow(c, e.x, e.y, R * 1.05, '#17e0ff', 0.4 * fade); glow(c, e.x, e.y, R * 0.45, '#eaffff', 0.5 * fade);
    c.restore(); c.save();
    for (let k = 0; k < 14; k++) {   // pointes de glace qui jaillissent
      const big = !(k & 1), ang = k / 14 * PI2 + 0.2, L = R * (big ? 0.55 + 0.4 * hs(k) : 0.3 + 0.2 * hs(k + 9)) * ease(u * 4), r0 = R * 0.14, wd = big ? 17 : 10;
      const x0 = e.x + Math.cos(ang) * r0, y0 = e.y + Math.sin(ang) * r0, x1 = e.x + Math.cos(ang) * (r0 + L), y1 = e.y + Math.sin(ang) * (r0 + L), nx = -Math.sin(ang) * wd, ny = Math.cos(ang) * wd;
      const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, rgba('#17e0ff', 0.95 * fade)); g.addColorStop(0.6, rgba('#c8fbff', 0.95 * fade)); g.addColorStop(1, rgba('#ffffff', fade));
      c.fillStyle = g; c.beginPath(); c.moveTo(x0 + nx, y0 + ny); c.lineTo(x1, y1); c.lineTo(x0 - nx, y0 - ny); c.closePath(); c.fill();
      c.fillStyle = rgba('#8a5cff', 0.5 * fade); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x0 - nx, y0 - ny); c.closePath(); c.fill();
      c.strokeStyle = rgba('#ffffff', 0.9 * fade); c.lineWidth = 1.4; c.stroke();
    }
    add(c); c.strokeStyle = rgba('#7dfbff', 0.9 * fade); c.lineWidth = 3;
    poly(c, e.x, e.y, R * 0.96, 6, t * 1.4); c.stroke(); poly(c, e.x, e.y, R * 0.7, 6, -t * 1.8); c.strokeStyle = rgba('#b79bff', 0.8 * fade); c.stroke();
    for (let k = 0; k < 26; k++) { const ph = (u * 1.3 + hs(k)) % 1, ang = hs(k + 40) * PI2, rr = R * (0.2 + 0.8 * hs(k + 7)) * Math.min(1, u * 4), x = e.x + Math.cos(ang) * rr, y = e.y + Math.sin(ang) * rr - ph * 30; c.fillStyle = rgba(k & 1 ? '#ffffff' : '#7dfbff', 0.9 * fade * (1 - ph)); star(c, x, y, 5 + 3 * hs(k + 3), 4, t * 2 + k, 0.3); c.fill(); }
    c.restore();
  };
  FX.iceRing = function (c, e, u, a) { add(c); const R = Math.abs(e.r) * (0.2 + 0.8 * Math.min(1, u * 2.4)); c.strokeStyle = rgba('#17e0ff', a); c.lineWidth = 12 * a + 2; c.beginPath(); c.arc(e.x, e.y, R, 0, PI2); c.stroke(); c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 4 * a + 1; c.stroke(); c.restore(); };
  FX.warnElec = function (c, e, u, a, t) {
    const R = e.r * (1 + 0.06 * Math.sin(t * 30)), k = Math.min(1, u * 2.2); add(c);
    glow(c, e.x, e.y, R * 1.2, '#ffe600', 0.25 + 0.2 * k); c.lineWidth = 3; c.strokeStyle = rgba('#ffe600', 0.95); c.setLineDash([10, 8]); c.lineDashOffset = -t * 60; c.beginPath(); c.arc(e.x, e.y, R, 0, PI2); c.stroke(); c.setLineDash([]);
    c.strokeStyle = rgba('#2f8bff', 0.9); c.lineWidth = 2.4; poly(c, e.x, e.y, R * 0.72, 3, t * 5); c.stroke(); poly(c, e.x, e.y, R * 0.72, 3, t * 5 + Math.PI); c.stroke();
    for (let i = 0; i < 6; i++) { const ph = (t * 2.6 + i / 6) % 1, ang = i / 6 * PI2 + t * 2, rr = R * 1.5 * (1 - ph); glow(c, e.x + Math.cos(ang) * rr, e.y + Math.sin(ang) * rr, 5, '#ffffff', 0.9 * ph); }   // étincelles qui convergent
    glow(c, e.x, e.y, 10 + 18 * k, '#ffffff', 0.4 + 0.5 * k); c.restore();
  };
  FX.lightning = function (c, e, u, a, t) {
    const fl = Math.floor(e.t * 24), pts = e.pts; if (!pts || pts.length < 2) return; add(c); c.lineJoin = 'round'; c.lineCap = 'round';
    const jit = (i, k) => (hs(i * 3.1 + fl * 1.7 + k) - 0.5) * 16, path = (o) => { c.beginPath(); pts.forEach((p, i) => { const x = p[0] + (i && i < pts.length - 1 ? jit(i, o) : 0), y = p[1]; i ? c.lineTo(x, y) : c.moveTo(x, y); }); };
    for (const [w, col, al] of [[34, '#2f8bff', 0.22], [18, '#7ad0ff', 0.45], [9, '#ffe600', 0.9], [3.6, '#ffffff', 1]]) { c.strokeStyle = rgba(col, al * Math.min(1, a * 2)); c.lineWidth = w * (0.5 + 0.5 * a); path(0); c.stroke(); }
    for (let i = 1; i < pts.length - 1; i++) if (hs(i * 9 + fl) > 0.45) {   // branches secondaires
      const dir = hs(i + 3) > 0.5 ? 1 : -1, bx = pts[i][0], by = pts[i][1]; c.strokeStyle = rgba('#9ad8ff', 0.9 * a); c.lineWidth = 2.4; c.beginPath(); c.moveTo(bx, by);
      let x = bx, y = by; for (let s = 0; s < 3; s++) { x += dir * (14 + hs(i + s + fl) * 22); y += 10 + hs(i * 2 + s) * 20; c.lineTo(x, y); } c.stroke();
    }
    const ex = pts[pts.length - 1][0], ey = pts[pts.length - 1][1], R = 36 + 80 * ease(u * 2.5);
    glow(c, ex, ey, R * 1.2, '#2f8bff', 0.5 * a); glow(c, ex, ey, R * 0.6, '#ffe600', 0.8 * a); glow(c, ex, ey, 20, '#ffffff', a);
    c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 5 * a + 1; c.beginPath(); c.arc(ex, ey, R, 0, PI2); c.stroke();
    for (let k = 0; k < 8; k++) { const ang = k / 8 * PI2 + 0.4, L = R * (0.7 + 0.5 * hs(k)); c.strokeStyle = rgba('#ffe600', 0.9 * a); c.lineWidth = 3; c.beginPath(); c.moveTo(ex + Math.cos(ang) * 14, ey + Math.sin(ang) * 14); c.lineTo(ex + Math.cos(ang + 0.1) * L, ey + Math.sin(ang + 0.1) * L); c.stroke(); }
    c.restore(); c.fillStyle = 'rgba(20,10,0,' + 0.25 * a + ')'; c.beginPath(); c.ellipse(ex, ey, 34, 20, 0, 0, PI2); c.fill();
  };
  FX.arcLink = function (c, e, u, a, t) {
    const fl = Math.floor(e.t * 30), dx = e.x2 - e.x, dy = e.y2 - e.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.max(5, Math.round(L / 22)); add(c); c.lineJoin = 'round'; c.lineCap = 'round';
    const path = () => { c.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n, o = i && i < n ? (hs(i * 2.3 + fl) - 0.5) * 30 : 0; const x = e.x + dx * q + nx * o, y = e.y + dy * q + ny * o; i ? c.lineTo(x, y) : c.moveTo(x, y); } };
    for (const [w, col, al] of [[16, '#2f8bff', 0.3], [7, '#ffe600', 0.9], [2.6, '#ffffff', 1]]) { c.strokeStyle = rgba(col, al * a); c.lineWidth = w; path(); c.stroke(); }
    glow(c, e.x2, e.y2, 30, '#ffe600', 0.8 * a); c.restore();
  };
  FX.cast = function (c, e, u, a, t) {   // fioriture au lanceur : anneaux, colonne de lumière, étincelles de la couleur de la capacité
    const P = PAL[e.ab] || ['#ffffff', '#ffffff', '#ffffff'], R = (e.r || 44), k = ease(u * 1.6); add(c);
    glow(c, e.x, e.y, R * 1.9 * (1 - u * 0.4), P[0], 0.34 * a); glow(c, e.x, e.y, R * 0.9, P[1], 0.22 * a);
    c.strokeStyle = rgba(P[0], a); c.lineWidth = 6 * a + 1; c.beginPath(); c.ellipse(e.x, e.y + 10, R * (0.4 + 1.5 * k), R * (0.4 + 1.5 * k) * 0.55, 0, 0, PI2); c.stroke();
    c.strokeStyle = rgba(P[1], a); c.lineWidth = 2.4 * a + 0.5; c.beginPath(); c.ellipse(e.x, e.y + 10, R * (0.3 + 1.1 * k), R * (0.3 + 1.1 * k) * 0.55, 0, 0, PI2); c.stroke();
    c.strokeStyle = rgba(P[2], 0.8 * a); c.lineWidth = 3; poly(c, e.x, e.y + 10, R * (0.5 + 1.2 * k), 6, t * 3); c.stroke();
    for (let i = 0; i < 12; i++) { const ang = hs(i + e.seed) * PI2, d = R * (0.4 + 1.1 * hs(i * 3 + e.seed)) * k, y = e.y - u * (30 + 50 * hs(i + 7)); glow(c, e.x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.5, 5, i & 1 ? P[1] : P[2], a); }
    if (SIGREF.s && SIGREF.s[e.ab]) SIGREF.s[e.ab](c, e, u, a, t, P, k);
    c.restore();
  };


  // couleurs saturées : toute teinte hexadécimale passe en pleine saturation pour rester vive
  const VC = {}; const vivid = (hex) => {
    if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return hex || '#ffffff'; if (VC[hex]) return VC[hex];
    const n = parseInt(hex.slice(1), 16); let r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0;
    if (mx !== mn) { const d = mx - mn; h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    const sat = (mx - mn) < 0.08 ? 0 : 100, lig = Math.min(62, Math.max(48, l * 100 + 6)); return (VC[hex] = 'hsl(' + Math.round(h) + ',' + sat + '%,' + Math.round(lig) + '%)');
  };
  FX.ringV = function (c, e, u, a) {
    const R = Math.max(0.1, Math.abs(e.r) * (0.2 + 0.8 * Math.min(1, u * 2.2))), w = (e.w || 4) * a + 1, col = vivid(e.col); add(c);
    c.strokeStyle = col; c.globalAlpha = 0.3 * a; c.lineWidth = w * 3.2; c.beginPath(); c.arc(e.x, e.y, R, 0, PI2); c.stroke();
    c.globalAlpha = a; c.lineWidth = w; c.stroke(); c.strokeStyle = '#ffffff'; c.globalAlpha = 0.85 * a; c.lineWidth = Math.max(0.8, w * 0.35); c.stroke(); c.restore();
  };
  FX.burstV = function (c, e, u, a) {
    const col = vivid(e.col); add(c);
    for (const p of e.ps) { const x = e.x + p.vx * e.t, y = e.y + p.vy * e.t, r = p.r * a + 0.6; c.globalAlpha = 0.35 * a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 2.6, 0, PI2); c.fill(); c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = 0.8 * a; c.beginPath(); c.arc(x, y, r * 0.45, 0, PI2); c.fill(); }
    c.restore();
  };
  FX.boomV = function (c, e, u, a, t) {
    const R = 86 * Math.min(1, u * 3 + 0.2); add(c);
    glow(c, e.x, e.y, R * 1.3, '#ff2a00', 0.6 * a); glow(c, e.x, e.y, R * 0.9, '#ff8a00', 0.9 * a); glow(c, e.x, e.y, R * 0.5, '#ffe14a', a); glow(c, e.x, e.y, R * 0.25, '#ffffff', a);
    c.strokeStyle = rgba('#ffe14a', a); c.lineWidth = 6 * a + 1; c.beginPath(); c.arc(e.x, e.y, R * (0.5 + 0.8 * Math.min(1, u * 2.5)), 0, PI2); c.stroke();
    for (let k = 0; k < 10; k++) { const ang = k / 10 * PI2 + hs(k), d = R * (0.5 + 1.2 * ease(u * 1.5)) * (0.7 + 0.5 * hs(k + 5)); glow(c, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d, 6 * a + 1, k & 1 ? '#ffe14a' : '#ff5a00', a); }
    c.restore();
  };
  FX.waveV = function (c, e, u, a) {
    const rr = e.r * Math.min(1, u * 2.4 + 0.2), col = vivid(e.col); c.save(); c.translate(e.x, e.y); c.rotate(e.ang); add(c);
    const g = c.createRadialGradient(0, 0, rr * 0.2, 0, 0, rr); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, col); g.addColorStop(1, '#ffffff'); c.globalAlpha = 0.55 * a; c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, rr, -e.half, e.half); c.closePath(); c.fill();
    c.globalAlpha = a; c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, rr, -e.half, e.half); c.stroke(); c.strokeStyle = col; c.lineWidth = 10 * a; c.globalAlpha = 0.5 * a; c.stroke();
    for (let k = 0; k < 7; k++) { const q = (k + 0.5) / 7, an = -e.half + 2 * e.half * q, d = rr * (0.4 + 0.6 * ((u * 1.5 + hs(k)) % 1)); glow(c, Math.cos(an) * d, Math.sin(an) * d, 7, col, a); }
    c.restore(); c.restore();
  };
  FX.arcV = function (c, e, u, a) {
    const col = vivid(e.col), s0 = e.side > 0 ? -e.half : e.half, s1 = e.side > 0 ? e.half : -e.half, sweep = s0 + (s1 - s0) * Math.min(1, u * 2.5); c.save(); c.translate(e.x, e.y); c.rotate(e.ang); add(c); c.lineCap = 'round';
    for (const [w, cc, al] of [[26, col, 0.25], [14, col, 0.7], [5, '#ffffff', 1]]) { c.strokeStyle = cc; c.globalAlpha = al * a; c.lineWidth = w * a + 1.5; c.beginPath(); c.arc(0, 0, e.r * 0.85, s0, sweep, e.side < 0); c.stroke(); }
    glow(c, Math.cos(sweep) * e.r * 0.85, Math.sin(sweep) * e.r * 0.85, 22, '#ffffff', a); c.restore(); c.restore();
  };

  // signatures : chaque capacité a sa propre animation à l'activation
  const SIG = {
    fire(c, e, u, a, t, P, k) { for (let i = 0; i < 9; i++) { const ang = i / 9 * PI2 + t, rr = 20 + 26 * k; glow(c, e.x + Math.cos(ang) * rr, e.y + Math.sin(ang) * rr * 0.6 - u * 40, 12 * (1 - u * 0.5), i % 3 ? '#ff9a00' : '#ffe14a', 0.8 * a); } },
    ice(c, e, u, a, t, P, k) { c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 2.6; for (let i = 0; i < 6; i++) { const ang = i / 6 * PI2 + 0.3, L = e.r * (0.3 + 1.5 * k); c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + Math.cos(ang) * L, e.y + Math.sin(ang) * L); c.stroke(); for (const sd of [-1, 1]) { const bx = e.x + Math.cos(ang) * L * 0.6, by = e.y + Math.sin(ang) * L * 0.6; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(ang + sd * 0.8) * L * 0.25, by + Math.sin(ang + sd * 0.8) * L * 0.25); c.stroke(); } } },
    bolt(c, e, u, a, t, P, k) { c.strokeStyle = rgba('#ffe600', a); c.lineWidth = 3; for (let i = 0; i < 5; i++) { const ang = hs(i + Math.floor(t * 18)) * PI2; c.beginPath(); c.moveTo(e.x, e.y); for (let s = 1; s <= 4; s++) c.lineTo(e.x + Math.cos(ang + (hs(s * i + t) - 0.5)) * s * 16 * (1 + k), e.y + Math.sin(ang + (hs(s * i + t) - 0.5)) * s * 16 * (1 + k)); c.stroke(); } },
    shield(c, e, u, a, t, P, k) { c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 3; poly(c, e.x, e.y, e.r * (0.5 + 1.4 * k), 6, 0); c.stroke(); poly(c, e.x, e.y, e.r * (0.3 + 1.0 * k), 6, 0.5); c.stroke(); },
    hole(c, e, u, a, t, P, k) { for (let i = 0; i < 16; i++) { const ph = (u * 1.4 + i / 16) % 1, ang = i * 2.4 + ph * 5, d = e.r * 2 * (1 - ph); glow(c, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d * 0.6, 5, i & 1 ? '#ff3fd8' : '#ffffff', 0.9 * a); } },
    wall(c, e, u, a, t, P, k) { for (let i = -3; i <= 3; i++) { const h = (14 + 18 * hs(i + 4)) * k, x = e.x + i * 16; c.fillStyle = rgba(i & 1 ? '#ffb020' : '#ff6a00', a); c.beginPath(); c.moveTo(x - 7, e.y + 14); c.lineTo(x, e.y + 14 - h); c.lineTo(x + 7, e.y + 14); c.closePath(); c.fill(); } },
    tp(c, e, u, a, t, P, k) { for (let i = 0; i < 18; i++) { const ph = (u * 1.5 + i / 18) % 1, ang = i / 18 * PI2 + ph * 6, d = e.r * 1.8 * (1 - ph); glow(c, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d, 6, i & 1 ? '#ff2fd0' : '#00e5ff', a); } glow(c, e.x, e.y - 30 * k, 16, '#ffffff', 0.6 * a); },
    dash(c, e, u, a, t, P, k) { for (let i = 0; i < 5; i++) { c.strokeStyle = rgba(i & 1 ? '#00ff9d' : '#ffffff', a); c.lineWidth = 3; const y = e.y - 22 + i * 11, L = 60 * k; c.beginPath(); c.moveTo(e.x - L - 10, y); c.lineTo(e.x - 10, y); c.stroke(); } },
    scythe(c, e, u, a, t, P, k) { for (let i = 0; i < 3; i++) { const ang = t * 6 + i * PI2 / 3, rr = e.r * (0.8 + 0.5 * k); c.strokeStyle = rgba(i ? '#ff1f5a' : '#ffffff', a); c.lineWidth = 5; c.beginPath(); c.arc(e.x, e.y, rr, ang, ang + 0.9); c.stroke(); } },
    invis(c, e, u, a, t, P, k) { c.setLineDash([6, 8]); c.lineDashOffset = -t * 40; for (let i = 1; i <= 3; i++) { c.strokeStyle = rgba(i & 1 ? '#a56bff' : '#00e5ff', a * (1 - i * 0.2)); c.lineWidth = 2.5; c.beginPath(); c.arc(e.x, e.y, e.r * i * 0.7 * (0.4 + k), 0, PI2); c.stroke(); } c.setLineDash([]); },
    spider(c, e, u, a, t, P, k) { c.strokeStyle = rgba('#eaffc0', a); c.lineWidth = 1.8; const R = e.r * (0.5 + 1.6 * k); for (let i = 0; i < 8; i++) { const ang = i / 8 * PI2; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + Math.cos(ang) * R, e.y + Math.sin(ang) * R); c.stroke(); } for (let r = 1; r <= 3; r++) { c.beginPath(); for (let i = 0; i <= 8; i++) { const ang = i / 8 * PI2; c.lineTo(e.x + Math.cos(ang) * R * r / 3 * 0.92, e.y + Math.sin(ang) * R * r / 3 * 0.92); } c.stroke(); } },
    clown(c, e, u, a, t, P, k) { const cols = ['#ff2fa8', '#ffee33', '#2fd8ff', '#7dff2a']; for (let i = 0; i < 22; i++) { const ang = hs(i) * PI2, d = e.r * 2.2 * k * hs(i + 9), y = e.y + Math.sin(ang) * d - 30 * k + 40 * u * u; c.fillStyle = rgba(cols[i & 3], a); c.save(); c.translate(e.x + Math.cos(ang) * d, y); c.rotate(t * 8 + i); c.fillRect(-4, -2, 8, 4); c.restore(); } },
    necro(c, e, u, a, t, P, k) { for (let i = 0; i < 7; i++) { const ph = (u * 1.2 + i / 7) % 1, ang = i * 1.9 + ph * 4, d = e.r * (0.6 + ph), x = e.x + Math.cos(ang) * d, y = e.y - ph * 60; glow(c, x, y, 11, i & 1 ? '#00ff88' : '#7a2cff', 0.8 * (1 - ph)); c.fillStyle = rgba('#d9ffe9', 0.9 * (1 - ph)); c.beginPath(); c.arc(x, y - 2, 3.2, 0, PI2); c.fill(); } },
    turret(c, e, u, a, t, P, k) { c.strokeStyle = rgba('#ff8a00', a); c.lineWidth = 3; star(c, e.x, e.y, e.r * (0.5 + 0.8 * k), 8, t * 3, 0.78); c.stroke(); c.strokeStyle = rgba('#ff2a00', a); c.beginPath(); c.moveTo(e.x - e.r * 1.4, e.y); c.lineTo(e.x + e.r * 1.4, e.y); c.moveTo(e.x, e.y - e.r * 1.4); c.lineTo(e.x, e.y + e.r * 1.4); c.stroke(); },
    jump(c, e, u, a, t, P, k) { c.strokeStyle = rgba('#ffd400', a); c.lineWidth = 4; for (let i = 0; i < 3; i++) { const y = e.y + 8 - (u * 40 + i * 12); c.beginPath(); c.moveTo(e.x - 10, y + 8); c.lineTo(e.x, y - 2); c.lineTo(e.x + 10, y + 8); c.stroke(); } },
    glut(c, e, u, a, t, P, k) { for (let i = 0; i < 20; i++) { const ph = (u * 1.4 + i / 20) % 1, ang = i * 0.7 - ph * 7, d = e.r * 1.7 * (1 - ph); glow(c, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d, 5, i & 1 ? '#ff5c1f' : '#a2ff00', 0.9 * a); } },
    summon(c, e, u, a, t, P, k) { c.strokeStyle = rgba('#7a5cff', a); c.lineWidth = 3; const R = e.r * (0.6 + 1.3 * k); c.beginPath(); c.arc(e.x, e.y, R, 0, PI2); c.stroke(); star(c, e.x, e.y, R, 5, t * 1.5 - Math.PI / 2, 0.382); c.strokeStyle = rgba('#00e5ff', a); c.stroke(); },
    cancel(c, e, u, a, t, P, k) { c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 2.6; for (let i = 0; i < 9; i++) { const ang = i / 9 * PI2 + 0.3, L = e.r * (0.5 + 1.4 * k) * (0.6 + 0.6 * hs(i)); c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + Math.cos(ang) * L * 0.5 + (hs(i + 2) - 0.5) * 10, e.y + Math.sin(ang) * L * 0.5); c.lineTo(e.x + Math.cos(ang) * L, e.y + Math.sin(ang) * L); c.stroke(); } },
    clone(c, e, u, a, t, P, k) { for (const sd of [-1, 1]) { glow(c, e.x + sd * e.r * 1.3 * k, e.y, e.r * 0.9, sd > 0 ? '#ff2fd0' : '#00e5ff', 0.7 * a); c.strokeStyle = rgba(sd > 0 ? '#ff2fd0' : '#00e5ff', a); c.lineWidth = 3; c.beginPath(); c.arc(e.x + sd * e.r * 1.3 * k, e.y, e.r * 0.55, 0, PI2); c.stroke(); } }
  };

  SIGREF.s = SIG;
  // ---------- dispatch ----------
  WB.vfxFx = function (c, e, G, time, u, a) {
    if (WB.cineFx && WB.cineFx(c, e)) return true;   // effets en plusieurs temps (cine.js)
    switch (e.type) {
      case 'beam': if (e.col === '#ff7a1c') { FX.fireBeam(c, e, u, a, e.t); return true; } break;
      case 'whirl': FX.fireWhirl(c, e, u, a, e.t); return true;
      case 'snow': FX.iceNova(c, e, u, a, e.t); return true;
      case 'ring': if (e.col === '#bff0ff') { FX.iceRing(c, e, u, a); return true; } FX.ringV(c, e, u, a); return true;
      case 'burst': if (e.ps) { FX.burstV(c, e, u, a); return true; } break;
      case 'boom': FX.boomV(c, e, u, a, e.t); return true;
      case 'wave': FX.waveV(c, e, u, a); return true;
      case 'arc': FX.arcV(c, e, u, a); return true;
      case 'warn': if (e.col === '#ffe94a') { FX.warnElec(c, e, u, a, e.t); return true; } break;
      case 'bolt': FX.lightning(c, e, u, a, e.t); return true;
      case 'chain': FX.arcLink(c, e, u, a, e.t); return true;
      case 'v_cast': FX.cast(c, e, u, a, e.t); return true;
    }
    return false;
  };
  WB.vfxProj = function (c, p, time) { if (p.kind === 'fire') { fireProj(c, p, time); return true; } return false; };

  // ---------- trou noir ----------
  WB.vfxHole = function (c, h, t) {
    const u = Math.min(1, (1.7 - h.life) / 0.4), r = h.r * u, fade = h.life < 0.3 ? h.life / 0.3 : 1; c.save(); c.translate(h.x, h.y); add(c);
    glow(c, 0, 0, r * 1.25, '#c400ff', 0.45 * fade); c.restore(); c.save(); c.translate(h.x, h.y);
    const g = c.createRadialGradient(0, 0, 2, 0, 0, r * 0.62); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(26,0,48,.95)'); g.addColorStop(1, 'rgba(26,0,48,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.62, 0, PI2); c.fill();
    add(c); c.rotate(t * 4.2);
    for (let arm = 0; arm < 4; arm++) { c.rotate(PI2 / 4); for (let a = 0; a < 4.4; a += 0.12) { const rr = 8 + a * r * 0.2, x = Math.cos(a) * rr, y = Math.sin(a) * rr; glow(c, x, y, 7 + a * 1.6, a < 2 ? '#ff3fd8' : '#9a3cff', 0.55 * fade * (1 - a / 5)); } }
    c.restore(); c.save(); c.translate(h.x, h.y); add(c); c.strokeStyle = rgba('#ff3fd8', 0.9 * fade); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r * 0.62, 0, PI2); c.stroke();
    c.strokeStyle = rgba('#ffffff', 0.85 * fade); c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r * 0.62 + 4, 0, PI2); c.stroke();
    for (let i = 0; i < 14; i++) { const ph = (t * 0.9 + i / 14) % 1, ang = i * 2.4 + t * 2.5 * (1 - ph), d = r * (1 - ph); glow(c, Math.cos(ang) * d, Math.sin(ang) * d, 4 + 4 * ph, i & 1 ? '#ffffff' : '#ff3fd8', 0.9 * fade * (ph + 0.1)); }   // débris aspirés
    c.restore(); return true;
  };

  // ---------- auras sur les combattants ----------
  WB.vfxOver = function (c, G, t) {
    const v = G.view; if (!v) return;
    if (WB.vfxExclLayer) WB.vfxExclLayer(c, G, t, v);
    for (const f of G.F) {
      if (!f.alive || !f.st || f.x < v.x0 - 120 || f.x > v.x0 + v.w + 120 || f.y < v.y0 - 120 || f.y > v.y0 + v.h + 120) continue;
      if (f.st.shield > 0) {
        const L = f.shieldL || 1, R = f.r + 28 + 3 * L, blink = f.st.shield < 0.9 ? 0.55 + 0.45 * Math.sin(t * 24) : 1, pul = 1 + 0.04 * Math.sin(t * 6);
        add(c); const g = c.createRadialGradient(f.x, f.y, R * 0.55, f.x, f.y, R * pul); g.addColorStop(0, 'rgba(20,230,255,0)'); g.addColorStop(0.8, rgba('#14e6ff', 0.3 * blink)); g.addColorStop(1, rgba('#ffffff', 0.7 * blink)); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, R * pul, 0, PI2); c.fill();
        c.lineWidth = 2.6; c.strokeStyle = rgba('#7dfbff', 0.95 * blink); poly(c, f.x, f.y, R * 0.93, 6, t * 1.2); c.stroke(); c.strokeStyle = rgba('#9a5cff', 0.85 * blink); poly(c, f.x, f.y, R * 0.74, 6, -t * 1.7); c.stroke();
        if (L >= 3) { c.strokeStyle = rgba('#ffffff', 0.6 * blink); c.lineWidth = 1.6; poly(c, f.x, f.y, R * 0.55, 3, t * 2.4); c.stroke(); }
        for (let i = 0; i < 6; i++) { const a = t * 2.4 + i / 6 * PI2; glow(c, f.x + Math.cos(a) * R * 0.93, f.y + Math.sin(a) * R * 0.93, 9, '#ffffff', blink); }
        const sa = t * 1.9; c.strokeStyle = rgba('#ffffff', 0.9 * blink); c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, R * pul, sa, sa + 1.1); c.stroke();   // reflet qui tourne
        c.restore();
      }
      // aura d'évolution : plus le niveau de la capacité lancée est haut, plus l'aura est riche (anneaux, runes, colonnes de lumière)
      if (f._vfxAb && f._vfxL >= 3) {
        const age = (performance.now() - f._vfxT) / 1000, dur = f._vfxL >= 5 ? 2.2 : f._vfxL >= 4 ? 1.5 : 1.0;
        if (age < dur) {
          const P = PAL[f._vfxAb] || PAL.shield, L = f._vfxL, fa = age < 0.2 ? age / 0.2 : (dur - age) / (dur - 0.2), R = f.r + 26 + 8 * L; add(c);
          glow(c, f.x, f.y, R * 1.5, P[0], 0.35 * fa);
          c.lineWidth = 3; c.strokeStyle = rgba(P[1], 0.9 * fa); c.beginPath(); c.ellipse(f.x, f.y + 12, R, R * 0.5, 0, 0, PI2); c.stroke();
          c.strokeStyle = rgba(P[2], 0.85 * fa); poly(c, f.x, f.y + 12, R * 0.85, L >= 5 ? 8 : 6, t * (L >= 5 ? 2.4 : 1.6)); c.stroke();
          for (let i = 0; i < L + 1; i++) { const a = t * 3 + i / (L + 1) * PI2; glow(c, f.x + Math.cos(a) * R, f.y + 12 + Math.sin(a) * R * 0.5, 7, i & 1 ? P[1] : P[0], fa); }
          if (L >= 4) for (let i = 0; i < 4; i++) { const a = i / 4 * PI2 + t, x = f.x + Math.cos(a) * R * 0.8, y = f.y + 12 + Math.sin(a) * R * 0.4, g2 = c.createLinearGradient(x, y, x, y - 70); g2.addColorStop(0, rgba(P[1], 0.8 * fa)); g2.addColorStop(1, rgba(P[0], 0)); c.fillStyle = g2; c.fillRect(x - 4, y - 70, 8, 70); }
          if (L >= 5) { glow(c, f.x, f.y - 20, R * 2.1, P[2], 0.3 * fa); for (let i = 0; i < 12; i++) { const ph = (t * 1.1 + i / 12) % 1, a = i * 0.9 + ph * 6; glow(c, f.x + Math.cos(a) * R * (1 - ph * 0.6), f.y - ph * 110 + 12, 5, i & 1 ? '#ffffff' : P[1], (1 - ph) * fa); } c.strokeStyle = rgba('#ffffff', 0.8 * fa); c.lineWidth = 2; star(c, f.x, f.y + 12, R * 1.05, 12, -t * 1.2, 0.82); c.stroke(); }
          c.restore();
        }
      }
      if (f.whirl) continue;   // caché dans un tourbillon : aucun marqueur au-dessus de lui
      // états : brûlure, silence, racines, invisibilité
      if (f.dots && f.dots.some(d => d.ab === 'fire')) { add(c); for (let i = 0; i < 5; i++) { const ph = (t * 1.8 + i / 5) % 1, x = f.x + (hs(i + 2) - 0.5) * f.r * 1.5, y = f.y + f.r * 0.5 - ph * (f.r + 28); glow(c, x, y, 10 * (1 - ph) + 3, ph < 0.4 ? '#ffe14a' : '#ff4a00', 0.85 * (1 - ph * 0.6)); } c.restore(); }
      if (f.st.silence > 0) { c.save(); c.strokeStyle = 'rgba(255,230,0,.95)'; c.lineWidth = 3; c.setLineDash([5, 5]); c.lineDashOffset = -t * 30; c.beginPath(); c.arc(f.x, f.y - f.r - 22, 11, 0, PI2); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(f.x - 8, f.y - f.r - 14); c.lineTo(f.x + 8, f.y - f.r - 30); c.stroke(); c.restore(); }
      if (f.st.root > 0) { c.save(); c.strokeStyle = '#7dff2a'; c.lineWidth = 3.4; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = i / 5 * PI2 + 0.4; c.beginPath(); c.moveTo(f.x + Math.cos(a) * (f.r + 14), f.y + f.r * 0.6 + Math.sin(a) * 6); c.quadraticCurveTo(f.x + Math.cos(a) * (f.r + 4), f.y + f.r * 0.3, f.x + Math.cos(a + 0.5) * f.r * 0.7, f.y + f.r * 0.7); c.stroke(); } c.restore(); }
      if (f.st.invis > 0) { add(c); c.strokeStyle = rgba('#a56bff', 0.6); c.lineWidth = 2; c.setLineDash([4, 7]); c.lineDashOffset = -t * 25; c.beginPath(); c.arc(f.x, f.y, f.r + 12 + 2 * Math.sin(t * 5), 0, PI2); c.stroke(); c.setLineDash([]); for (let i = 0; i < 4; i++) { const ph = (t * 0.8 + i / 4) % 1; glow(c, f.x + Math.sin(i * 3 + t) * f.r, f.y - ph * 40, 4, '#00e5ff', 0.8 * (1 - ph)); } c.restore(); }
      if (f.special && f.specialElement && WB.vfxSpecialAura) WB.vfxSpecialAura(c, f, t);
      if (f.st.frozen > 0) {
        const R = f.r + 10; add(c); glow(c, f.x, f.y, R * 1.8, '#17e0ff', 0.4); c.restore(); c.save();
        c.fillStyle = 'rgba(160,245,255,.35)'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.6; poly(c, f.x, f.y, R * 1.12, 6, 0.5); c.fill(); c.stroke();
        for (let k = 0; k < 6; k++) { const a = k / 6 * PI2 + 0.5, x0 = f.x + Math.cos(a) * R * 1.05, y0 = f.y + Math.sin(a) * R * 1.05, x1 = f.x + Math.cos(a) * (R + 16 + 6 * hs(k)), y1 = f.y + Math.sin(a) * (R + 16 + 6 * hs(k)); c.fillStyle = '#c8fbff'; c.strokeStyle = '#17e0ff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 - Math.sin(a) * 6, y0 + Math.cos(a) * 6); c.lineTo(x1, y1); c.lineTo(x0 + Math.sin(a) * 6, y0 - Math.cos(a) * 6); c.closePath(); c.fill(); c.stroke(); }
        add(c); for (let k = 0; k < 4; k++) { const ph = (t * 1.2 + k / 4) % 1; c.fillStyle = rgba('#ffffff', 1 - ph); star(c, f.x + (hs(k) - 0.5) * R * 1.6, f.y + (hs(k + 5) - 0.5) * R * 1.6 - ph * 14, 5, 4, t * 3, 0.25); c.fill(); } c.restore();
      }
    }
  };

  // lueur sur le bouton de capacité prête (hud.js)
  WB.vfxBtn = function (c, id, cx, cy, r) {
    const P = PAL[id]; if (!P) return; const t = performance.now() / 1000, p = 0.5 + 0.5 * Math.sin(t * 3.2 + cx * 0.01); c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, cx, cy, r * (1.55 + 0.12 * p), P[0], 0.38 + 0.2 * p); c.strokeStyle = rgba(P[1], 0.55 + 0.35 * p); c.lineWidth = 2.5; c.beginPath(); c.arc(cx, cy, r + 4 + 3 * p, 0, PI2); c.stroke();
    for (let i = 0; i < 3; i++) { const a = t * 2 + i * PI2 / 3; glow(c, cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5), 5, i ? P[2] : P[1], 0.9); }
    c.restore();
  };

  // ---------- fioriture à l'activation de chaque capacité ----------
  function wrapAll() {
    const A = WB.ABIL; if (!A) return;
    for (const id in A) {
      if (!PAL[id] || !A[id] || typeof A[id].cast !== 'function' || A[id]._vfx) continue;
      const orig = A[id].cast; A[id]._vfx = 1;
      A[id].cast = function (f, ab) { const r = orig.apply(this, arguments); try { if (r !== false && f && ab) { f._vfxAb = id; f._vfxL = ab.lvl || 1; f._vfxT = performance.now(); } } catch (e) { } try { if (r !== false && WB.G && f) WB.G.fx('v_cast', f.x, f.y, { ab: id, r: (f.r || 20) + 22, life: 0.6, seed: Math.floor(f.x + f.y) % 97 }); } catch (e) { } return r; };
    }
  }

  // ---------- personnages particuliers : capacités exclusives ----------
  const XP = {
    griffes: ['#00e5ff', '#ffffff', '#ffe600', 'claws'], prison: ['#b56bff', '#ffffff', '#2f8bff', 'cage'], charge: ['#ffd400', '#ffffff', '#ff6a00', 'dash'], jugement: ['#fff200', '#ffffff', '#ffb000', 'pillar'],
    fouet: ['#2fb4ff', '#ffffff', '#ffe600', 'whip'], orbes: ['#9a5cff', '#ffffff', '#00e5ff', 'orbs'], absorption: ['#2dff9a', '#ffffff', '#00b3ff', 'absorb'], cataclysme: ['#ffffff', '#ffe600', '#ff2fd0', 'blast'],
    armure: ['#17e0ff', '#ffffff', '#2f6bff', 'plates'], eruption: ['#00c8ff', '#ffffff', '#7a5cff', 'spikes'], avalanche: ['#7fe6ff', '#ffffff', '#2f8bff', 'rain'], cryo: ['#00e5ff', '#ffffff', '#ff2fd0', 'vortex'],
    prison_glacier: ['#17e0ff', '#eaffff', '#6a5cff', 'cage'], miroirs_givre: ['#7afcff', '#ffffff', '#ff5cf0', 'mirror'], orbes_p: ['#17e0ff', '#ffffff', '#9a5cff', 'orbs'], prison_c: ['#00e5ff', '#ffffff', '#2f8bff', 'cage'],
    tempete: ['#9ae8ff', '#ffffff', '#7a5cff', 'vortex'], epee0: ['#00e5ff', '#ffffff', '#ff2fd0', 'slash'], cercle0: ['#2fd8ff', '#ffffff', '#9a5cff', 'runes'], glacier0: ['#7fe6ff', '#ffffff', '#2f6bff', 'spikes'],
    rayon0: ['#00e5ff', '#ffffff', '#2f8bff', 'ray'], prisons0: ['#17e0ff', '#ffffff', '#9a5cff', 'cage'], meteores0: ['#7fe6ff', '#ffffff', '#ff6a3d', 'rain'], colere0: ['#aaf2ff', '#ffffff', '#ff2fd0', 'blast'],
    cata0: ['#ffffff', '#17e0ff', '#9a5cff', 'blast'], cimeterre0: ['#0099ff', '#a0f0ff', '#00ffc8', 'slash'], orbe0: ['#00c8ff', '#ffffff', '#7a5cff', 'orbs'], colonnes0: ['#0078ff', '#7afcff', '#00ffc8', 'columns'],
    spectres0: ['#9a5cff', '#e6e0ff', '#00e5ff', 'ghosts'], maree0: ['#0099ff', '#ffffff', '#00ffc8', 'tide']
  };
  const MOT = {
    claws(c, e, u, a, t, P, k) { for (let i = -1; i <= 1; i++) { c.strokeStyle = rgba(i ? P[0] : P[1], a); c.lineWidth = 6 * a + 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(e.x - 30 + i * 22, e.y - 50 * k); c.quadraticCurveTo(e.x + i * 22, e.y, e.x + 30 + i * 22, e.y + 50 * k); c.stroke(); } },
    cage(c, e, u, a, t, P, k) { const R = e.r * (0.6 + 0.7 * k); c.strokeStyle = rgba(P[1], a); c.lineWidth = 4; for (let i = 0; i < 8; i++) { const ang = i / 8 * PI2; const x = e.x + Math.cos(ang) * R, y = e.y + Math.sin(ang) * R * 0.55; c.beginPath(); c.moveTo(x, y + 8); c.lineTo(x, y - 70 * k); c.stroke(); glow(c, x, y - 70 * k, 8, P[0], a); } c.strokeStyle = rgba(P[0], a); c.lineWidth = 3; c.beginPath(); c.ellipse(e.x, e.y - 70 * k, R, R * 0.55, 0, 0, PI2); c.stroke(); },
    dash(c, e, u, a, t, P, k) { for (let i = 0; i < 7; i++) { c.strokeStyle = rgba(i & 1 ? P[0] : P[1], a); c.lineWidth = 4; const y = e.y - 30 + i * 10, L = 90 * k * (0.6 + 0.4 * hs(i)); c.beginPath(); c.moveTo(e.x - L, y); c.lineTo(e.x, y); c.stroke(); } },
    pillar(c, e, u, a, t, P, k) { const w = 16 + 30 * Math.sin(Math.min(1, u * 2) * Math.PI / 2); const g2 = c.createLinearGradient(0, e.y - 300, 0, e.y); g2.addColorStop(0, rgba(P[0], 0)); g2.addColorStop(1, rgba(P[1], 0.9 * a)); c.fillStyle = g2; c.fillRect(e.x - w, e.y - 300, w * 2, 300); c.fillStyle = rgba('#ffffff', a); c.fillRect(e.x - w * 0.3, e.y - 300, w * 0.6, 300); },
    whip(c, e, u, a, t, P, k) { c.strokeStyle = rgba(P[1], a); c.lineWidth = 5 * a + 1; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 16; i++) { const q = i / 16, x = e.x + q * 150 * k, y = e.y + Math.sin(q * 9 - t * 25) * 22 * (1 - q * 0.4); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); glow(c, e.x + 150 * k, e.y, 16, P[2], a); },
    orbs(c, e, u, a, t, P, k) { for (let i = 0; i < 5; i++) { const ang = t * 3 + i / 5 * PI2, R = e.r * (0.7 + 0.8 * k); glow(c, e.x + Math.cos(ang) * R, e.y + Math.sin(ang) * R * 0.7, 16, P[0], a); glow(c, e.x + Math.cos(ang) * R, e.y + Math.sin(ang) * R * 0.7, 7, P[1], a); } },
    absorb(c, e, u, a, t, P, k) { for (let i = 0; i < 22; i++) { const ph = (u * 1.6 + i / 22) % 1, ang = i * 2.4, d = e.r * 2.4 * (1 - ph); glow(c, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d, 5, i & 1 ? P[0] : P[1], a * (0.3 + ph)); } },
    blast(c, e, u, a, t, P, k) { for (let i = 0; i < 3; i++) { c.strokeStyle = rgba(i ? P[i] : P[1], a); c.lineWidth = 8 - i * 2; c.beginPath(); c.arc(e.x, e.y, e.r * (1 + 3 * ease(u * 1.4 - i * 0.12)), 0, PI2); c.stroke(); } glow(c, e.x, e.y, e.r * 3 * (1 - u * 0.5), P[0], 0.3 * a); for (let i = 0; i < 12; i++) { const ang = i / 12 * PI2, L = e.r * (2 + 3 * k); c.strokeStyle = rgba(P[2], a); c.lineWidth = 3; c.beginPath(); c.moveTo(e.x + Math.cos(ang) * e.r, e.y + Math.sin(ang) * e.r); c.lineTo(e.x + Math.cos(ang) * L, e.y + Math.sin(ang) * L); c.stroke(); } },
    plates(c, e, u, a, t, P, k) { for (let i = 0; i < 6; i++) { const ang = i / 6 * PI2 + t, R = e.r * (0.8 + 0.5 * k); c.save(); c.translate(e.x + Math.cos(ang) * R, e.y + Math.sin(ang) * R); c.rotate(ang); c.fillStyle = rgba(P[0], 0.8 * a); c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 2; c.fillRect(-9, -14, 18, 28); c.strokeRect(-9, -14, 18, 28); c.restore(); } },
    spikes(c, e, u, a, t, P, k) { for (let i = 0; i < 12; i++) { const ang = i / 12 * PI2, L = e.r * (0.8 + 1.8 * k) * (0.7 + 0.5 * hs(i)); c.fillStyle = rgba(i & 1 ? P[0] : P[1], 0.9 * a); c.beginPath(); c.moveTo(e.x + Math.cos(ang - 0.14) * e.r * 0.6, e.y + Math.sin(ang - 0.14) * e.r * 0.6); c.lineTo(e.x + Math.cos(ang) * L, e.y + Math.sin(ang) * L); c.lineTo(e.x + Math.cos(ang + 0.14) * e.r * 0.6, e.y + Math.sin(ang + 0.14) * e.r * 0.6); c.closePath(); c.fill(); } },
    rain(c, e, u, a, t, P, k) { for (let i = 0; i < 14; i++) { const x = e.x + (hs(i) - 0.5) * e.r * 4, ph = (u * 1.8 + hs(i + 5)) % 1, y = e.y - 200 + ph * 200; c.fillStyle = rgba(i & 1 ? P[0] : P[2], a); c.beginPath(); c.moveTo(x, y + 18); c.lineTo(x - 5, y - 8); c.lineTo(x + 5, y - 8); c.closePath(); c.fill(); glow(c, x, y, 9, P[1], 0.6 * a); } },
    vortex(c, e, u, a, t, P, k) { for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 18; i++) { const q = i / 18, ang = t * 5 + arm * PI2 / 3 + q * 3.4, d = e.r * (0.3 + 1.6 * q * k); glow(c, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d * 0.7, 6 + 5 * q, q < 0.5 ? P[1] : P[0], a * (1 - q * 0.5)); } },
    mirror(c, e, u, a, t, P, k) { for (let i = 0; i < 5; i++) { const ang = i / 5 * PI2 + t * 0.6, R = e.r * (0.9 + 0.7 * k); c.save(); c.translate(e.x + Math.cos(ang) * R, e.y + Math.sin(ang) * R); c.rotate(ang + 1.57); c.fillStyle = rgba(P[0], 0.45 * a); c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -22); c.lineTo(13, 0); c.lineTo(0, 22); c.lineTo(-13, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); } },
    slash(c, e, u, a, t, P, k) { for (const [w, col, al] of [[22, P[0], 0.35], [10, P[2], 0.8], [4, '#ffffff', 1]]) { c.strokeStyle = rgba(col, al * a); c.lineWidth = w * a + 1; c.lineCap = 'round'; c.beginPath(); c.arc(e.x, e.y, e.r * (1 + k), -2.2, -2.2 + 3.6 * Math.min(1, u * 2.5)); c.stroke(); } },
    runes(c, e, u, a, t, P, k) { const R = e.r * (0.8 + 1.6 * k); c.strokeStyle = rgba(P[0], a); c.lineWidth = 3; c.beginPath(); c.ellipse(e.x, e.y + 8, R, R * 0.6, 0, 0, PI2); c.stroke(); for (let i = 0; i < 10; i++) { const ang = i / 10 * PI2 + t * 1.5; glow(c, e.x + Math.cos(ang) * R, e.y + 8 + Math.sin(ang) * R * 0.6, 7, i & 1 ? P[1] : P[2], a); } star(c, e.x, e.y + 8, R * 0.9, 6, -t, 0.55); c.strokeStyle = rgba(P[2], a); c.stroke(); },
    ray(c, e, u, a, t, P, k) { for (const [w, col, al] of [[34, P[0], 0.3], [16, P[0], 0.7], [6, '#ffffff', 1]]) { c.strokeStyle = rgba(col, al * a); c.lineWidth = w * a; c.lineCap = 'round'; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + 220 * k, e.y); c.stroke(); } glow(c, e.x, e.y, 30, '#ffffff', a); },
    columns(c, e, u, a, t, P, k) { for (let i = -2; i <= 2; i++) { const h = 110 * ease(u * 3) * (0.7 + 0.3 * hs(i + 3)), x = e.x + i * 34; const g2 = c.createLinearGradient(0, e.y + 12, 0, e.y + 12 - h); g2.addColorStop(0, rgba(P[0], 0.9 * a)); g2.addColorStop(1, rgba(P[1], 0.3 * a)); c.fillStyle = g2; c.fillRect(x - 11, e.y + 12 - h, 22, h); glow(c, x, e.y + 12 - h, 16, P[2], a); } },
    ghosts(c, e, u, a, t, P, k) { for (let i = 0; i < 6; i++) { const ph = (u * 1.1 + i / 6) % 1, ang = i * 1.05 + ph * 3, d = e.r * (0.7 + ph * 1.6), x = e.x + Math.cos(ang) * d, y = e.y + Math.sin(ang) * d * 0.7 - ph * 50; glow(c, x, y, 18, P[0], 0.65 * (1 - ph)); c.fillStyle = rgba(P[1], 0.9 * (1 - ph)); c.beginPath(); c.arc(x, y - 3, 7, Math.PI, 0); c.lineTo(x + 7, y + 8); c.lineTo(x, y + 4); c.lineTo(x - 7, y + 8); c.closePath(); c.fill(); } },
    tide(c, e, u, a, t, P, k) { for (let i = 0; i < 3; i++) { c.strokeStyle = rgba(i ? P[0] : P[1], a * (1 - i * 0.2)); c.lineWidth = 7 - i * 2; c.beginPath(); for (let x = -1; x <= 1.001; x += 0.05) { const px = e.x + x * e.r * (1.5 + 2 * k), py = e.y + Math.sin(x * 9 + t * 8 + i) * 12 - i * 14 + Math.abs(x) * 20; x < -0.99 ? c.moveTo(px, py) : c.lineTo(px, py); } c.stroke(); } }
  };
  for (const id in XP) { const P = XP[id]; PAL[id] = P.slice(0, 3); SIG[id] = MOT[P[3]]; if (WB.EXCL && WB.EXCL[id]) WB.EXCL[id].col = P[0]; }

  // aura permanente d'un personnage particulier, selon son élément
  WB.vfxSpecialAura = function (c, f, t) {
    const el = f.specialElement; if (!el) return; const R = f.r + 22; add(c);
    if (el === 'lightning') {
      glow(c, f.x, f.y, R * 1.5, '#ffe600', 0.22); const fl = Math.floor(t * 14); c.strokeStyle = rgba('#ffffff', 0.9); c.lineWidth = 2; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) { const ang = hs(i * 5 + fl) * PI2; c.strokeStyle = rgba(i & 1 ? '#ffe600' : '#7ad0ff', 0.95); c.beginPath(); c.moveTo(f.x + Math.cos(ang) * f.r * 0.7, f.y + Math.sin(ang) * f.r * 0.7); let x = f.x, y = f.y; for (let s = 1; s <= 3; s++) { x = f.x + Math.cos(ang + (hs(s + i + fl) - 0.5) * 0.9) * (f.r * 0.7 + s * 11); y = f.y + Math.sin(ang + (hs(s * 3 + i + fl) - 0.5) * 0.9) * (f.r * 0.7 + s * 11); c.lineTo(x, y); } c.stroke(); }
    } else if (el === 'ice') {
      glow(c, f.x, f.y, R * 1.6, '#17e0ff', 0.2); c.strokeStyle = rgba('#7dfbff', 0.7); c.lineWidth = 2; poly(c, f.x, f.y, R, 6, t * 0.7); c.stroke();
      for (let i = 0; i < 7; i++) { const ph = (t * 0.45 + i / 7) % 1, ang = i * 1.9 + t * 0.6; c.fillStyle = rgba(i & 1 ? '#ffffff' : '#7dfbff', 0.9 * (1 - ph)); star(c, f.x + Math.cos(ang) * R * (0.6 + 0.5 * ph), f.y + Math.sin(ang) * R * 0.5 + ph * 30 - 10, 4 + 3 * hs(i), 4, t * 2, 0.3); c.fill(); }
    } else if (el === 'water') {
      glow(c, f.x, f.y, R * 1.6, '#0099ff', 0.22); c.strokeStyle = rgba('#7afcff', 0.7); c.lineWidth = 2.4; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(f.x, f.y + f.r * 0.5, R * (0.9 + 0.2 * ((t * 0.6 + i * 0.5) % 1)), R * 0.4, 0, 0, PI2); c.stroke(); }
      for (let i = 0; i < 6; i++) { const ph = (t * 0.55 + i / 6) % 1, x = f.x + Math.sin(i * 2.3 + t) * R * 0.8, y = f.y + f.r * 0.4 - ph * (R + 30); c.strokeStyle = rgba('#d8ffff', 0.9 * (1 - ph)); c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, 3 + 3 * hs(i), 0, PI2); c.stroke(); }
    }
    c.restore();
  };


  // couche d'énergie vivante sur les zones et projectiles des capacités exclusives (dessin d'origine conservé dessous)
  const VTMAP = { whip: 'fouet', tp: 'charge', boom: 'orbes', cloud: 'cataclysme', slam: 'jugement', sky: 'jugement', print: 'prison' };
  WB.vfxExclLayer = function (c, G, t, v) {
    const items = []; if (G.exfx) for (const e of G.exfx) items.push([e, e.ab, e.x, e.y, e.R || e.r]);
    if (G.vt) for (const e of G.vt) { const id = VTMAP[e.k]; if (id) items.push([e, id, e.x != null ? e.x : e.x1 != null ? e.x1 : e.f && e.f.x, e.y != null ? e.y : e.y1 != null ? e.y1 : e.f && e.f.y, e.R]); }
    let n = 0;
    for (const [e, id, x, y, R0] of items) {
      if (n >= 9) break; const P = XP[id]; if (!P || x == null || y == null || e.k === 'mark' || e.k === 'dischWarn' || e.k === 'bolt' || e.k === 'strikeLine' || e.t >= e.life) continue;
      if (x < v.x0 - 300 || x > v.x0 + v.w + 300 || y < v.y0 - 300 || y > v.y0 + v.h + 300) continue; n++;
      const R = Math.min(R0 || 70, 300), fade = Math.min(1, e.t / 0.25, (e.life - e.t) / 0.4), o = { x: x, y: y, r: Math.min(R * 0.55, 130) };
      add(c); glow(c, x, y, Math.min(R, 220) * 0.7, P[0], 0.16 * fade); MOT[P[3]](c, o, (e.t * 0.7) % 1, 0.5 * fade, t, P, 1); c.restore();
    }
  };

  // fioriture au lancement d'une capacité exclusive
  (function () {
    const ex0 = WB.exCast; if (!ex0 || ex0._vfx) return;
    WB.exCast = function (f, i) {
      const id = f && f.excl && f.excl.abs && f.excl.abs[i] ? f.excl.abs[i].id : null, r = ex0.apply(this, arguments);
      try { if (r && id && WB.G) { const boss = WB.EXCL[id] && WB.EXCL[id].tier === 'boss'; WB.G.fx('v_cast', f.x, f.y, { ab: id, r: (f.r || 24) + (boss ? 56 : 34), life: boss ? 0.95 : 0.7, seed: Math.floor(f.x + f.y) % 97 }); f._vfxAb = id; f._vfxL = boss ? 5 : 4; f._vfxT = performance.now(); } } catch (e) { }
      return r;
    };
    WB.exCast._vfx = 1;
  })();

  wrapAll(); WB.vfxWrapAll = wrapAll;
})(window.WB);
