'use strict';
// Deuxième lot d'animations (visuel seulement, le gameplay n'est pas touché) :
// Bouclier (alvéoles hexagonales qui se déploient), Téléportation (vortex et colonne de lumière),
// Mur (blocs de pierre qui sortent du sol, fissures selon les dégâts), Vitesse (traînée effilée, images rémanentes).
// Chargé après evolve.js et cine.js : remplace WB.drawShields, WB.drawTp, WB.drawWallBlock et complète WB.drawVit.
(function (WB) {
  const PI2 = Math.PI * 2, SQ = 0.5;
  const hs = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const cl = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v));
  const ease = u => 1 - Math.pow(1 - cl(u), 3);
  const back = u => { u = cl(u); const c1 = 2.2; return 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + cl(a) + ')'; };
  function glow(c, x, y, r, col, a) { if (r < 0.6 || a <= 0.01) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); }
  function hexAdd(c, x, y, r, rot) { for (let i = 0; i < 6; i++) { const a = rot + i * PI2 / 6, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); }

  // ---------------- BOUCLIER : bande d'alvéoles hexagonales sur un arc ----------------
  // R : rayon, a0..a1 : arc, o : { t (temps), age (depuis l'activation), col:[fond, trait], flash, k (vie restante 0..1), seed }
  function hexBand(c, R, a0, a1, o) {
    const hr = 8.5, rows = [R - 6.5, R + 6.5], dep = o.age == null ? 9 : o.age, len = a1 - a0;
    // lueur de fond : l'énergie qui tient les alvéoles
    c.lineCap = 'round'; c.strokeStyle = rgba(o.col[0], 0.16 + (o.flash > 0 ? 0.3 : 0)); c.lineWidth = 22; c.beginPath(); c.arc(0, 0, R, a0, a1); c.stroke();
    for (let b = 0; b < 3; b++) {
      c.beginPath();
      for (let ri = 0; ri < 2; ri++) {
        const r = rows[ri], da = (hr * 1.74) / r, n = Math.max(1, Math.floor(len / da));
        for (let i = 0; i <= n; i++) {
          const u = n ? i / n : 0.5, an = a0 + (i + (ri ? 0.5 : 0)) * da; if (an > a1 + 0.01) continue;
          const id = i * 7 + ri * 3 + (o.seed || 0);
          if (hs(id) > 0.22 + 1.0 * (o.k == null ? 1 : o.k)) continue;                      // alvéoles manquantes = bouclier abîmé
          const delay = Math.abs(u - 0.5) * 0.4 + ri * 0.05, vis = seg(dep, delay, delay + 0.22); if (vis <= 0.02) continue;
          const ph = 0.5 + 0.5 * Math.sin(o.t * 4 - u * 7 + ri * 1.4 + (o.seed || 0)), bk = ph < 0.33 ? 0 : ph < 0.66 ? 1 : 2; if (bk !== b) continue;
          hexAdd(c, Math.cos(an) * r, Math.sin(an) * r, hr * 0.92 * back(vis), an + Math.PI / 6);
        }
      }
      c.fillStyle = o.flash > 0 ? 'rgba(255,255,255,' + (0.25 + 0.1 * b) + ')' : rgba(o.col[0], 0.1 + 0.11 * b); c.fill();
      c.strokeStyle = o.flash > 0 ? '#ffffff' : rgba(o.col[1], 0.5 + 0.2 * b); c.lineWidth = 1.3; c.stroke();
    }
    c.strokeStyle = rgba(o.col[1], o.flash > 0 ? 1 : 0.75); c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, R - 14.5, a0, a1); c.stroke(); c.beginPath(); c.arc(0, 0, R + 14.5, a0, a1); c.stroke();   // rebords
    if (dep > 0.3) { const sh = (o.t * 0.8 + (o.seed || 0) * 0.13) % 1, an = a0 + len * sh; glow(c, Math.cos(an) * R, Math.sin(an) * R, 16, o.col[1], 0.6 * Math.sin(sh * Math.PI)); }   // reflet qui balaie
  }

  WB.drawShields = function (c, g, time) {
    const V = WB.SHV; if (!V) return; const P = V.P, DUR = V.DUR, ZONE = V.ZONE;
    for (const f of g.F) {
      const sh = f.sh; if (!sh || !f.alive) continue; const p = P[sh.L], rem = Math.max(0, DUR - sh.age), low = rem < 2 ? (0.55 + 0.45 * Math.sin(time * 18)) : 1;
      c.save(); c.translate(f.x, f.y); c.globalAlpha = low;
      const mir = !!p.mirror, col = sh.emax ? ['#ffe27a', '#fff3b8'] : mir ? ['#cfe6ff', '#ffffff'] : ['#3f9cff', '#bfe8ff'];
      const dep = sh.age;
      if (dep < 0.45) { const u = dep / 0.45; c.strokeStyle = rgba(col[1], 0.7 * (1 - u)); c.lineWidth = 6 * (1 - u) + 1; c.beginPath(); c.ellipse(0, 12, (p.R + 30) * ease(u), (p.R + 30) * ease(u) * SQ, 0, 0, PI2); c.stroke(); }   // onde au sol à l'activation
      if (sh.panels) {
        if (sh.L >= 5 && g.mode.teams) { c.strokeStyle = 'rgba(180,230,255,.5)'; c.lineWidth = 2; c.setLineDash([10, 8]); c.beginPath(); c.arc(0, 0, ZONE, 0, PI2); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(120,200,255,.07)'; c.beginPath(); c.arc(0, 0, ZONE, 0, PI2); c.fill(); }
        if (sh.L >= 5) { c.strokeStyle = 'rgba(190,235,255,.3)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, p.R, 0, PI2); c.stroke(); }
        const hw = sh.L >= 5 ? 0.5 : 0.4;
        sh.panels.forEach(function (q, i) { if (!q.alive) return; const a = V.panelAng(sh, i); hexBand(c, p.R, a - hw, a + hw, { t: time, age: dep, col: col, flash: q.flash, k: q.hp / q.maxhp, seed: i * 5 }); });
      } else {
        const a = V.faceAng(f), hw = p.arc, gr = c.createRadialGradient(0, 0, 10, 0, 0, p.R + 8); gr.addColorStop(0, 'rgba(160,220,255,0)'); gr.addColorStop(1, mir ? 'rgba(235,245,255,.3)' : sh.emax ? 'rgba(255,226,122,.28)' : 'rgba(110,190,255,.28)');
        c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, p.R + 8, a - hw, a + hw); c.closePath(); c.fill();
        hexBand(c, p.R, a - hw, a + hw, { t: time, age: dep, col: col, flash: sh.flash, k: sh.hp / sh.maxhp, seed: 0 });
      }
      if (sh.emax) { const k = sh.energy / sh.emax; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 30, 0, PI2); c.stroke(); c.strokeStyle = k >= 1 ? '#ffffff' : '#ffd24a'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + PI2 * k); c.stroke(); if (k >= 1) glow(c, 0, 0, 40, '#ffe27a', 0.25 + 0.2 * Math.sin(time * 14)); }
      c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(-16, 34, 32, 5); c.fillStyle = rem < 2 ? '#ff8a6a' : '#9ad8ff'; c.fillRect(-15, 35, 30 * (rem / DUR), 3);
      c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.fillStyle = '#ffffff'; c.strokeText(rem.toFixed(1) + ' s', 0, 52); c.fillText(rem.toFixed(1) + ' s', 0, 52);
      c.restore();
    }
    if (g.shw) for (const w of g.shw) {   // explosion du bouclier : onde dorée, anneau intérieur et éclats hexagonaux qui partent
      const u = w.t / 0.6; c.save(); c.strokeStyle = 'rgba(255,230,140,' + (1 - u) + ')'; c.lineWidth = 12 * (1 - u) + 2; c.beginPath(); c.arc(w.x, w.y, w.R * ease(u), 0, PI2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,' + 0.8 * (1 - u) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(w.x, w.y, w.R * ease(u) * 0.82, 0, PI2); c.stroke();
      c.fillStyle = 'rgba(255,240,170,' + 0.9 * (1 - u) + ')'; c.beginPath(); for (let i = 0; i < 14; i++) { const an = i * PI2 / 14 + hs(i) * 0.3, r = w.R * ease(u) * (0.85 + 0.2 * hs(i + 3)); hexAdd(c, w.x + Math.cos(an) * r, w.y + Math.sin(an) * r, 5 * (1 - u) + 1, an + u * 3); } c.fill(); c.restore();
    }
  };

  // ---------------- TÉLÉPORTATION : vortex au sol, colonne de lumière, étincelles qui spiralent ----------------
  function portal(c, e, time) {
    const u = e.t / e.T, out = !!e.out, col = e.out || e.inn, k = out ? (1 - u) : (u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7), Rm = 46 * (out ? 0.55 + 0.45 * k : 0.35 + 0.65 * ease(Math.min(1, u * 3)));
    c.save(); c.translate(e.x, e.y + 12);
    glow(c, 0, -4, Rm * 1.5, col, 0.5 * k);
    // bras du vortex : spirales dans le plan du sol
    c.save(); c.scale(1, SQ); c.lineCap = 'round';
    const spin = (out ? -1 : 1) * (u * 9 + time * 2), dir = out ? -1 : 1;
    for (let arm = 0; arm < 5; arm++) {
      for (const [w, cc, al] of [[5, col, 0.4], [1.6, '#ffffff', 0.95]]) {
        c.strokeStyle = rgba(cc, al * k); c.lineWidth = w; c.beginPath();
        for (let s = 0; s <= 14; s++) { const q = s / 14, r = 4 + Rm * q, an = spin + arm * PI2 / 5 + dir * q * 2.3; s ? c.lineTo(Math.cos(an) * r, Math.sin(an) * r) : c.moveTo(Math.cos(an) * r, Math.sin(an) * r); }
        c.stroke();
      }
    }
    c.strokeStyle = rgba('#ffffff', 0.85 * k); c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, Rm, 0, PI2); c.stroke();
    c.strokeStyle = rgba(col, 0.9 * k); c.lineWidth = 5; c.beginPath(); c.arc(0, 0, Rm * 0.7, 0, PI2); c.stroke();
    c.restore();
    // colonne de lumière : monte à l'arrivée, aspirée vers le sol au départ
    const h = (out ? 100 * k : 120 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (1 - seg(u, 0.55, 1))), wd = 20 * (out ? k : 1 - seg(u, 0.5, 1));
    if (h > 2 && wd > 1) { const gr = c.createLinearGradient(0, 0, 0, -h); gr.addColorStop(0, rgba(col, 0.85 * k)); gr.addColorStop(0.5, rgba('#ffffff', 0.5 * k)); gr.addColorStop(1, rgba('#ffffff', 0)); c.fillStyle = gr; c.beginPath(); c.moveTo(-wd, 0); c.lineTo(-wd * 0.45, -h); c.lineTo(wd * 0.45, -h); c.lineTo(wd, 0); c.closePath(); c.fill(); }
    // étincelles : aspirées vers le centre au départ, projetées vers l'extérieur à l'arrivée
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) {
      const p = out ? 1 - u : u, an = i * 0.7 + u * 7 * dir + hs(i) * 3, r = (out ? p : 1 - p * 0.3) * Rm * (0.6 + 0.6 * hs(i + 2)) + (out ? 0 : 6 * p), yy = -(out ? (1 - p) : p) * 60 * hs(i + 5);
      c.globalAlpha = k * (0.4 + 0.6 * hs(i + 8)); c.beginPath(); c.arc(Math.cos(an) * r, Math.sin(an) * r * SQ + yy, 1.2 + 1.8 * hs(i + 1), 0, PI2); c.fill();
    }
    c.restore();
  }
  const drawTp0 = WB.drawTp;
  WB.drawTp = function (c, g, time) {
    const keep = g.tpFx; g.tpFx = null;          // l'ancien dessin des portails est remplacé ; fantômes, ondes et jauge restent ceux d'origine
    try { drawTp0(c, g, time); } finally { g.tpFx = keep; }
    if (keep) for (const e of keep) portal(c, e, time);
    if (g.tpWaves) for (const w of g.tpWaves) { const u = w.t / 0.6; c.save(); c.strokeStyle = 'rgba(255,255,255,' + 0.7 * (1 - u) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(w.x, w.y, 210 * ease(u) * 0.85, 0, PI2); c.stroke(); c.restore(); }
  };

  // ---------------- MUR : blocs de pierre ----------------
  const born = new WeakMap();
  WB.drawWallBlock = function (c, w) {
    const grp = w.grp, L = grp.L, hw = w.w / 2, hh = w.h / 2, flash = w.flash > 0, now = performance.now();
    let b = born.get(w); if (b == null) { b = now; born.set(w, b); }
    const age = (now - b) / 1000, rise = back(seg(age, 0, 0.3)), sc = 0.75 + 0.25 * Math.min(1, rise), dy = (1 - Math.min(1, rise)) * 16;
    const x = w.x, y = w.y, hpk = Math.max(0, Math.min(1, grp.hp / grp.maxhp)), sd = (Math.floor(x) * 13 + Math.floor(y) * 7) % 97;
    const pal = L === 1 ? ['#b3a58c', '#8a7a62', '#d6c8ac'] : L === 2 ? ['#a98458', '#76512e', '#d0a874'] : ['#85674a', '#4f3826', '#b99068'];
    if (age < 0.6) { for (let i = 0; i < 7; i++) { const an = i * PI2 / 7 + hs(i + sd) * 0.6, u = seg(age, 0, 0.6), r = Math.max(hw, hh) * (0.7 + 0.7 * u); c.fillStyle = 'rgba(205,190,160,' + 0.35 * (1 - u) + ')'; c.beginPath(); c.arc(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.8 + 6, 6 + 9 * u, 0, PI2); c.fill(); } }
    c.save(); c.translate(x, y + dy); c.scale(sc, sc);
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(5, hh + 2, hw * 1.05, hh * 0.35 + 4, 0, 0, PI2); c.fill();
    // forme irrégulière : coins cassés, décalages fixes pour chaque bloc
    const j = i => (hs(i + sd) - 0.5) * 6, pts = [[-hw + 6 + j(1), -hh + j(2)], [hw - 7 + j(3), -hh + j(4)], [hw + j(5), -hh + 8 + j(6)], [hw + j(7), hh - 7 + j(8)], [hw - 6 + j(9), hh + j(10)], [-hw + 8 + j(11), hh + j(12)], [-hw + j(13), hh - 8 + j(14)], [-hw + j(15), -hh + 7 + j(16)]];
    const gr = c.createLinearGradient(-hw, -hh, hw, hh); gr.addColorStop(0, flash ? '#fff' : pal[2]); gr.addColorStop(0.35, flash ? '#f4f4f4' : pal[0]); gr.addColorStop(1, flash ? '#ddd' : pal[1]);
    c.fillStyle = gr; c.strokeStyle = '#2d2216'; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke();
    // face supérieure en biseau : bord clair en haut et à gauche, sombre en bas et à droite
    c.strokeStyle = 'rgba(255,245,215,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(pts[7][0] + 2, pts[7][1] + 2); c.lineTo(pts[0][0] + 1, pts[0][1] + 2); c.lineTo(pts[1][0] - 1, pts[1][1] + 2); c.stroke();
    c.strokeStyle = 'rgba(25,16,8,.4)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(pts[3][0] - 2, pts[3][1]); c.lineTo(pts[4][0] - 1, pts[4][1] - 2); c.lineTo(pts[5][0] + 2, pts[5][1] - 2); c.stroke();
    // veines de la pierre
    c.strokeStyle = 'rgba(40,28,16,.28)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 3; i++) { const yy = -hh * 0.5 + i * hh * 0.5 + (hs(i + sd) - 0.5) * 6; c.moveTo(-hw * 0.7, yy); c.lineTo(-hw * 0.1, yy + (hs(i + 4 + sd) - 0.5) * 8); c.lineTo(hw * 0.65, yy + (hs(i + 9 + sd) - 0.5) * 8); } c.stroke();
    // fissures : de plus en plus nombreuses quand le mur perd de la vie
    const nc = hpk > 0.85 ? 0 : hpk > 0.6 ? 1 : hpk > 0.3 ? 3 : 5;
    if (nc) { c.strokeStyle = 'rgba(15,9,4,.85)'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < nc; i++) { let cx = (hs(i * 3 + sd) - 0.5) * hw * 1.4, cy = (hs(i * 3 + 1 + sd) - 0.5) * hh * 1.4; c.moveTo(cx, cy); for (let s = 0; s < 4; s++) { cx += (hs(i * 9 + s + sd) - 0.5) * 16; cy += 5 + hs(i * 5 + s + sd) * 9; c.lineTo(cx, cy); } } c.stroke(); }
    if (w.spike > 0) {                                      // épines tournées vers l'extérieur de l'arc
      const k = 0.35 + 0.65 * w.spike / w.spikeMax, ca = Math.cos(w.ang), sa = Math.sin(w.ang);
      for (const o of [-0.55, 0, 0.55]) { const bx = ca * hw * 0.7 - sa * o * hw, by = sa * hw * 0.7 + ca * o * hw, len = 24 * k; c.fillStyle = flash ? '#fff' : '#e4d6ae'; c.strokeStyle = '#2d2216'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx - sa * 7, by + ca * 7); c.lineTo(bx + ca * len, by + sa * len); c.lineTo(bx + sa * 7, by - ca * 7); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(bx - sa * 7, by + ca * 7); c.lineTo(bx + ca * len, by + sa * len); c.lineTo(bx, by); c.closePath(); c.fill(); }
    }
    c.restore();
    if (w === grp.mid) {
      const p = hpk, bw = 46, by = y - hh - 16 - (grp.L >= 3 ? 20 : 0);
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - bw / 2, by, bw, 6); c.fillStyle = '#ffd24a'; c.fillRect(x - bw / 2 + 1, by + 1, (bw - 2) * p, 4);
      if (grp.L >= 3) { let sp = 0, sm = 0; for (const bl of grp.blocks) { sp += bl.spike; sm += bl.spikeMax; } c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - bw / 2, by + 8, bw, 6); c.fillStyle = '#e8e0c0'; c.fillRect(x - bw / 2 + 1, by + 9, (bw - 2) * (sm ? sp / sm : 0), 4); }
    }
  };

  // ---------------- VITESSE : traînée effilée, images rémanentes, onde au départ ----------------
  const dashStart = new WeakMap(), drawVit0 = WB.drawVit;
  WB.drawVit = function (c, g, time) {
    if (drawVit0) drawVit0(c, g, time);
    for (const f of g.F) {
      const d = f.dash; if (!d || !f.alive) continue; const now = performance.now();
      let s = dashStart.get(d); if (!s) { s = { x: f.x, y: f.y, t0: now }; dashStart.set(d, s); }
      const dx = d.dx, dy = d.dy, nx = -dy, ny = dx, L = Math.hypot(f.x - s.x, f.y - s.y), age = (now - s.t0) / 1000;
      c.save(); c.lineCap = 'round';
      // ruban effilé : pointu au départ, large à la tête
      if (L > 6) {
        const wd = Math.min(f.r * 1.15, 6 + L * 0.12), gr = c.createLinearGradient(s.x, s.y, f.x, f.y); gr.addColorStop(0, 'rgba(255,226,122,0)'); gr.addColorStop(0.6, 'rgba(255,214,90,.45)'); gr.addColorStop(1, 'rgba(255,255,255,.7)');
        c.fillStyle = gr; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(f.x + nx * wd, f.y + ny * wd); c.lineTo(f.x - nx * wd, f.y - ny * wd); c.closePath(); c.fill();
        for (let i = 0; i < 6; i++) { const o = (hs(i + 2) - 0.5) * 2 * f.r * 1.3, l1 = L * (0.35 + 0.6 * hs(i + 5)), tail = (hs(i + 8) * 0.3) * L; c.strokeStyle = 'rgba(255,255,255,' + (0.45 + 0.4 * hs(i)) + ')'; c.lineWidth = 1.2 + hs(i + 3) * 1.4; c.beginPath(); c.moveTo(f.x + nx * o - dx * tail, f.y + ny * o - dy * tail); c.lineTo(f.x + nx * o - dx * (tail + l1), f.y + ny * o - dy * (tail + l1)); c.stroke(); }
        for (let i = 1; i <= 3; i++) { const q = i / 4, px = f.x - (f.x - s.x) * q * 0.9, py = f.y - (f.y - s.y) * q * 0.9; c.fillStyle = 'rgba(255,226,122,' + 0.28 * (1 - q) + ')'; c.beginPath(); c.arc(px, py, f.r * (1 - 0.15 * i), 0, PI2); c.fill(); }   // images rémanentes
      }
      // arc de choc devant la tête
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, f.r + 10, Math.atan2(dy, dx) - 0.9, Math.atan2(dy, dx) + 0.9); c.stroke();
      // onde et poussière au point de départ
      if (age < 0.4) { const u = age / 0.4; c.strokeStyle = 'rgba(255,240,170,' + (1 - u) + ')'; c.lineWidth = 5 * (1 - u) + 1; c.beginPath(); c.ellipse(s.x, s.y + 10, 16 + 38 * ease(u), (16 + 38 * ease(u)) * SQ, 0, 0, PI2); c.stroke(); for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(225,210,170,' + 0.4 * (1 - u) + ')'; c.beginPath(); c.arc(s.x - dx * (8 + 24 * u * hs(i)) + nx * (i - 2) * 9 * (0.5 + u), s.y + 8 - dy * 10 * u, 4 + 7 * u, 0, PI2); c.fill(); } }
      c.restore();
    }
  };

  // ---------------- ARAIGNÉE GÉANTE (niveau 5) : araignée de braise, dessin original ----------------
  // Corps noir en plaques, fissures de braise qui pulsent, huit pattes à deux articulations qui marchent, six yeux ambrés, deux crochets.
  function emberSpider(c, f, m, time) {
    const ang = Math.atan2(f.face.y, f.face.x), mv = Math.hypot(f.vx || 0, f.vy || 0) > 25, ph = time * (mv ? 14 : 2.4), fl = m.flash > 0, pul = 0.5 + 0.5 * Math.sin(time * 3);
    c.save(); c.translate(f.x, f.y);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 13, 74, 28, 0, 0, PI2); c.fill();
    glow(c, -18, 0, 66, '#ff6a1a', 0.16 + 0.1 * pul);
    c.rotate(ang); c.lineCap = 'round'; c.lineJoin = 'round';
    // pattes : quatre paires, deux segments, pas alternés (les pattes 1 et 3 d'un côté avec 2 et 4 de l'autre)
    const rootX = [17, 7, -6, -17], aOut = [0.62, 1.28, 1.86, 2.5], L1 = [32, 38, 38, 35], L2 = [38, 44, 44, 41];
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
      const sw = Math.sin(ph + i * 1.7 + (sd > 0 ? 0 : Math.PI)) * (mv ? 0.34 : 0.07), a = aOut[i] * sd + sw * 0.55, kx = rootX[i] + Math.cos(a) * L1[i], ky = sd * 7 + Math.sin(a) * L1[i];
      const b = a - sd * 0.5 + sw * 0.5, fx = kx + Math.cos(b) * L2[i], fy = ky + Math.sin(b) * L2[i];
      for (const [col, w1, w2] of [[fl ? '#ffffff' : '#140709', 9, 6], [fl ? '#ffd0c0' : '#3c1218', 5.5, 3.2]]) {
        c.strokeStyle = col; c.lineWidth = w1; c.beginPath(); c.moveTo(rootX[i], sd * 7); c.lineTo(kx, ky); c.stroke(); c.lineWidth = w2; c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, fy); c.stroke();
      }
      c.fillStyle = '#ff8a2a'; c.globalAlpha = 0.5 + 0.5 * pul; c.beginPath(); c.arc(kx, ky, 3.2, 0, PI2); c.fill(); c.globalAlpha = 1;       // genou incandescent
      c.strokeStyle = 'rgba(255,150,60,.75)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(rootX[i] + (kx - rootX[i]) * 0.45, sd * 7 + (ky - sd * 7) * 0.45 - 2.5); c.lineTo(rootX[i] + (kx - rootX[i]) * 0.45, sd * 7 + (ky - sd * 7) * 0.45 + 2.5); c.stroke();   // anneau sur la cuisse
      c.fillStyle = '#e6d2b4'; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.cos(b + 0.35) * 8, fy + Math.sin(b + 0.35) * 8); c.lineTo(fx + Math.cos(b - 0.35) * 5, fy + Math.sin(b - 0.35) * 5); c.closePath(); c.fill();   // pointe de la patte
    }
    // abdomen : plaques, fissures de braise, poche de venin qui pulse
    const ag = c.createRadialGradient(-26, -6, 4, -30, 0, 40); ag.addColorStop(0, fl ? '#ffe0d8' : '#3a1418'); ag.addColorStop(1, fl ? '#ffb0a0' : '#0e0507');
    c.fillStyle = ag; c.strokeStyle = '#080304'; c.lineWidth = 3; c.beginPath(); c.ellipse(-31, 0, 37, 29, 0, 0, PI2); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(120,36,40,.9)'; c.lineWidth = 2.6; for (const dx of [-52, -42, -31, -20]) { c.beginPath(); c.ellipse(-31 + (dx + 31) * 0.55, 0, 8 + (dx + 52) * 0.1, 25 - Math.abs(dx + 31) * 0.5, 0, -1.25, 1.25); c.stroke(); }
    const crack = [[[-31, 0], [-40, -8], [-48, -6], [-56, -14]], [[-31, 0], [-24, 9], [-30, 17], [-24, 25]], [[-31, 0], [-44, 8], [-54, 7], [-60, 12]], [[-31, 0], [-22, -10], [-27, -18], [-20, -24]]];
    for (const [w, col, al] of [[4.5, '#ff5a10', 0.45], [1.8, '#ffd070', 0.95]]) { c.strokeStyle = rgba(col, al * (0.6 + 0.4 * pul)); c.lineWidth = w; for (const cr of crack) { c.beginPath(); cr.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } }
    glow(c, -31, 0, 17, '#ffb040', 0.55 + 0.35 * pul); c.fillStyle = rgba('#fff2c0', 0.7 * pul); c.beginPath(); c.ellipse(-31, 0, 6, 4.5, 0, 0, PI2); c.fill();
    // épines dorsales
    c.fillStyle = '#d8c4a4'; c.strokeStyle = '#1a0a0c'; c.lineWidth = 1.3; for (let i = 0; i < 7; i++) { const x = -62 + i * 8.5, h = 6 + 4 * Math.sin(i * 0.9 + 1); c.beginPath(); c.moveTo(x - 3, 0); c.lineTo(x, -h - 2); c.lineTo(x + 3, 0); c.closePath(); c.fill(); c.stroke(); }
    // céphalothorax
    const hg = c.createRadialGradient(10, -5, 3, 14, 0, 28); hg.addColorStop(0, fl ? '#fff0ea' : '#5a2024'); hg.addColorStop(1, fl ? '#ffc0b0' : '#150709');
    c.fillStyle = hg; c.strokeStyle = '#080304'; c.lineWidth = 3; c.beginPath(); c.ellipse(13, 0, 25, 20, 0, 0, PI2); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,160,70,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(13, 0, 15, -2.4, -0.7); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 0); c.stroke();
    // palpes
    const wig = Math.sin(time * (mv ? 12 : 5)) * 0.25;
    for (const sd of [-1, 1]) { c.strokeStyle = '#200c10'; c.lineWidth = 5; c.beginPath(); c.moveTo(31, sd * 8); c.quadraticCurveTo(42, sd * (14 + wig * 6), 47, sd * (8 + wig * 8)); c.stroke(); c.strokeStyle = '#6a2428'; c.lineWidth = 2.6; c.stroke(); }
    // crochets avec goutte de venin
    for (const sd of [-1, 1]) {
      c.fillStyle = '#efe0c8'; c.strokeStyle = '#1a0a0c'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(33, sd * 6); c.quadraticCurveTo(47, sd * 12, 52, sd * 3); c.quadraticCurveTo(46, sd * 6, 37, sd * 1.5); c.closePath(); c.fill(); c.stroke();
      const dr = (time * 0.9 + (sd > 0 ? 0.5 : 0)) % 1; c.fillStyle = rgba('#8aff6a', 0.9 * (1 - dr)); c.beginPath(); c.arc(52 + dr * 3, sd * 3 + dr * 7 * sd, 1.8 * (1 - dr * 0.4), 0, PI2); c.fill();
    }
    // six yeux ambrés
    for (const [x, y, r] of [[30, -6, 3.4], [30, 6, 3.4], [24, -12, 2.5], [24, 12, 2.5], [21, -3.5, 1.8], [21, 3.5, 1.8]]) { glow(c, x, y, r * 3.2, '#ffb030', 0.5); c.fillStyle = '#ffd860'; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); c.fillStyle = '#3a1000'; c.beginPath(); c.arc(x + 0.5, y, r * 0.38, 0, PI2); c.fill(); }
    c.restore();
  }
  const drawMount0 = WB.drawMount;
  WB.drawMount = function (c, f, time) {
    const m = f.mount; if (!m) return;
    if (!emberSpider) return drawMount0 && drawMount0(c, f, time);
    emberSpider(c, f, m, time);
    const p = Math.max(0, m.hp / m.max), rem = Math.max(0, 15 - m.t); c.save(); c.translate(f.x, f.y - 74);
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(-34, 0, 68, 8); c.fillStyle = p > 0.5 ? '#ff6a5a' : p > 0.25 ? '#ffb04a' : '#ffe04a'; c.fillRect(-33, 1, 66 * p, 6);
    c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.fillStyle = '#fff'; const lab = 'ARAIGNÉE ' + Math.ceil(m.hp) + ' · ' + rem.toFixed(0) + ' s'; c.strokeText(lab, 0, -3); c.fillText(lab, 0, -3);
    if (m.labelT > 0) { c.font = 'bold 12px sans-serif'; c.strokeText(m.label, 0, -16); c.fillText(m.label, 0, -16); } c.restore();
  };
})(window.WB);
