'use strict';
// Lot 3 : effets à plusieurs temps pour Rebond (séisme), Annulation (implosion), Voleur (vol) et Nécromancien (cercle runique).
// Visuels seulement : ils se superposent aux effets existants, aucune règle de jeu n'est touchée.
(function (WB) {
  const PI2 = Math.PI * 2, SQ = 0.58;
  const hs = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const cl = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v));
  const ease = u => 1 - Math.pow(1 - cl(u), 3);
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + cl(a) + ')'; };
  function glow(c, x, y, r, col, a) { if (r < 0.6 || a <= 0.01) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); }
  function ell(c, x, y, rx, ry, a0, a1) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, a0 || 0, a1 == null ? PI2 : a1); }

  // REBOND : poussière qui jaillit, fissures qui s'ouvrent depuis le point d'impact, onde, débris qui retombent
  function quake(c, e) {
    const t = e.t, R = e.r || 120, x = e.y !== undefined ? e.x : 0, y = e.y, s0 = e._s = e._s != null ? e._s : Math.random() * 50, u = t / e.life;
    c.save();
    c.fillStyle = rgba('#3a2a18', 0.35 * (1 - seg(u, 0.4, 1))); ell(c, x, y, R * 0.55 * ease(seg(u, 0, 0.3)), R * 0.55 * SQ * ease(seg(u, 0, 0.3))); c.fill();
    const open = ease(seg(u, 0, 0.35)); c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * PI2 + hs(i + s0) * 0.5, L = R * (0.5 + 0.5 * hs(i + 7 + s0)) * open; if (L < 3) continue;
      const pts = [[0, 0]]; for (let k = 1; k <= 5; k++) pts.push([Math.cos(a + (hs(i * 9 + k + s0) - 0.5) * 0.45) * L * k / 5, Math.sin(a + (hs(i * 9 + k + s0) - 0.5) * 0.45) * L * k / 5 * SQ]);
      for (const [w, col, al] of [[5, '#1a1008', 0.8], [2, '#ffd890', 0.55]]) { c.strokeStyle = rgba(col, al * (1 - seg(u, 0.55, 1))); c.lineWidth = w; c.beginPath(); pts.forEach((p, k) => k ? c.lineTo(x + p[0], y + p[1]) : c.moveTo(x + p[0], y + p[1])); c.stroke(); }
    }
    const w = seg(u, 0, 0.45); if (w < 1) { c.strokeStyle = rgba('#e8d8b8', 0.7 * (1 - w)); c.lineWidth = 6 * (1 - w) + 1; ell(c, x, y, R * ease(w), R * ease(w) * SQ); c.stroke(); }
    for (let i = 0; i < 14; i++) {   // débris : montée puis chute
      const ph = seg(u, 0.02, 0.7 + 0.2 * hs(i + s0)); if (ph <= 0 || ph >= 1) continue; const a = hs(i + 3 + s0) * PI2, d = R * 0.7 * hs(i + 5 + s0) * ph, hgt = Math.sin(ph * Math.PI) * (40 + 50 * hs(i + 9));
      c.fillStyle = rgba(i % 3 ? '#8a6a3a' : '#5a4224', 1 - ph * 0.5); c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * SQ - hgt); c.rotate(ph * 7 + i); c.fillRect(-3.5, -2.5, 7, 5); c.restore();
    }
    c.restore();
  }

  // ANNULATION : l'espace se creuse (anneau qui se resserre), noyau sombre, éclats violets aspirés puis onde de relâchement
  function voidBurst(c, e) {
    const t = e.t, R = e.r || 90, x = e.x, y = e.y, u = t / e.life, s0 = e._s = e._s != null ? e._s : Math.random() * 50;
    c.save();
    const pull = seg(u, 0, 0.5), rel = seg(u, 0.5, 1);
    glow(c, x, y, R * (0.9 - 0.4 * pull), '#2a0a44', 0.6 * (1 - rel));
    c.fillStyle = rgba('#07020f', 0.85 * (1 - rel)); ell(c, x, y, R * 0.34 * (0.4 + 0.6 * pull) * (1 + rel * 0.4), R * 0.34 * SQ * (0.4 + 0.6 * pull) * (1 + rel * 0.4)); c.fill();
    if (pull < 1) { c.strokeStyle = rgba('#b07aff', 0.9 * (1 - pull)); c.lineWidth = 3; const rr = R * (1.1 - 0.85 * ease(pull)); ell(c, x, y, rr, rr * SQ); c.stroke(); }
    for (let i = 0; i < 16; i++) { const ph = seg(u, 0.02 + 0.015 * i, 0.55); if (ph <= 0 || ph >= 1) continue; const a = hs(i + s0) * PI2 + ph * 2.4, d = R * 1.05 * (1 - ph); glow(c, x + Math.cos(a) * d, y + Math.sin(a) * d * SQ, 3.2, '#c8a0ff', 0.9 * (1 - ph * 0.4)); }
    if (rel > 0 && rel < 1) { c.strokeStyle = rgba('#8a4aff', 0.8 * (1 - rel)); c.lineWidth = 7 * (1 - rel) + 1; const rr = R * 0.3 + R * 0.9 * ease(rel); ell(c, x, y, rr, rr * SQ); c.stroke(); glow(c, x, y, R * 0.6, '#ffffff', 0.35 * (1 - rel)); }
    c.restore();
  }

  // VOLEUR : filaments qui partent de la cible vers le voleur avec un éclat doré à l'arrivée (e.tx, e.ty = destination)
  function steal(c, e) {
    const t = e.t, u = t / e.life, x = e.x, y = e.y, tx = e.tx != null ? e.tx : x, ty = e.ty != null ? e.ty : y - 60, s0 = e._s = e._s != null ? e._s : Math.random() * 50;
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, x, y, 46 * (1 - seg(u, 0, 0.4)), '#ff8ad0', 0.6);
    for (let i = 0; i < 7; i++) {
      const ph = seg(u, 0.05 + i * 0.05, 0.7 + i * 0.04); if (ph <= 0 || ph >= 1) continue;
      const q = ease(ph), mx = (x + tx) / 2 + (hs(i + s0) - 0.5) * 90, my = (y + ty) / 2 - 40 - 40 * hs(i + 4 + s0);
      const px = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * mx + q * q * tx, py = (1 - q) * (1 - q) * y + 2 * (1 - q) * q * my + q * q * ty;
      glow(c, px, py, 7, '#ff5ac0', 0.5); glow(c, px, py, 3.2, '#fff0fa', 0.95);
    }
    const arr = seg(u, 0.55, 1); if (arr > 0) { glow(c, tx, ty, 30 * Math.sin(arr * Math.PI) + 4, '#ffd24a', 0.8 * (1 - arr * 0.5)); c.strokeStyle = rgba('#ffe890', 0.8 * (1 - arr)); c.lineWidth = 3; ell(c, tx, ty, 10 + 34 * arr, (10 + 34 * arr) * SQ); c.stroke(); }
    c.restore();
  }

  // NÉCROMANCIEN : cercle runique au sol, tracé en tournant, runes qui s'allument, brume verte qui monte
  function runes(c, e) {
    const t = e.t, R = e.r || 80, x = e.x, y = e.y, u = t / e.life, s0 = e._s = e._s != null ? e._s : Math.random() * 50, a = 1 - seg(u, 0.75, 1), draw = ease(seg(u, 0, 0.35));
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, R * 1.1, '#3aff9a', 0.22 * a);
    c.save(); c.translate(x, y); c.scale(1, SQ);
    for (const [rr, rot, n] of [[R, t * 0.8, 10], [R * 0.66, -t * 1.1, 7]]) {
      c.strokeStyle = rgba('#6affb8', 0.9 * a); c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, rr, rot, rot + PI2 * draw); c.stroke();
      c.strokeStyle = rgba('#d8ffe8', 0.8 * a); c.lineWidth = 1; c.beginPath(); c.arc(0, 0, rr - 5, rot, rot + PI2 * draw); c.stroke();
      for (let i = 0; i < n; i++) { const ang = rot + i / n * PI2; if (i / n > draw) break; const lit = 0.5 + 0.5 * Math.sin(t * 9 + i * 1.7 + s0); c.save(); c.rotate(ang); c.translate(rr, 0); c.strokeStyle = rgba('#aaffd0', (0.45 + 0.5 * lit) * a); c.lineWidth = 2; c.beginPath(); c.moveTo(-4, -6); c.lineTo(4, 0); c.lineTo(-4, 6); c.moveTo(0, -7); c.lineTo(0, 7); c.stroke(); c.restore(); }
    }
    c.strokeStyle = rgba('#6affb8', 0.55 * a); c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 5; i++) { const q = -Math.PI / 2 + i * 2 * PI2 / 5 + t * 0.4; i ? c.lineTo(Math.cos(q) * R * 0.66, Math.sin(q) * R * 0.66) : c.moveTo(Math.cos(q) * R * 0.66, Math.sin(q) * R * 0.66); } c.closePath(); c.stroke();
    c.restore();
    for (let i = 0; i < 12; i++) { const ph = (t * 0.9 + hs(i + s0)) % 1, ang = hs(i + 2 + s0) * PI2, d = R * 0.85 * hs(i + 6 + s0); glow(c, x + Math.cos(ang) * d, y + Math.sin(ang) * d * SQ - ph * 60, 4 + 4 * ph, '#3aff9a', 0.5 * (1 - ph) * a * draw); }
    c.restore();
  }


  // GOLEM : formation. Cercle au sol, éclats de pierre qui convergent depuis le sol, silhouette lumineuse qui se solidifie (à la façon d'un esprit géant qui se forme)
  const dg0 = WB.drawGolem;
  WB.drawGolem = function (c, f, px, py, time, o) {
    const v = f.iv; if (!v || v.emerge >= 1 || !dg0) return dg0 ? dg0(c, f, px, py, time, o) : undefined;
    const u = v.emerge, s = f.scale || 1, R = 70 * s, seed = v.seed || 1;
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, px, py, R * 1.4, '#ffb347', 0.28 * Math.sin(Math.min(1, u * 1.3) * Math.PI));
    c.save(); c.translate(px, py); c.scale(1, SQ); c.strokeStyle = rgba('#ffd890', 0.85 * (1 - seg(u, 0.8, 1))); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R * (0.5 + 0.5 * ease(seg(u, 0, 0.3))), time * 1.5, time * 1.5 + PI2 * ease(seg(u, 0, 0.4))); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, R * 0.6, -time * 2, -time * 2 + PI2 * ease(seg(u, 0.05, 0.5))); c.stroke(); c.restore();
    c.restore();
    c.save();
    const ghost = seg(u, 0.12, 0.6), solid = seg(u, 0.45, 1);
    if (ghost > 0) { c.globalAlpha = 0.35 * ghost * (1 - solid); c.globalCompositeOperation = 'lighter'; dg0(c, f, px, py, time, o); c.globalCompositeOperation = 'source-over'; }
    c.globalAlpha = ease(solid); if (solid > 0) dg0(c, f, px, py, time, o);
    c.restore();
    c.save();
    for (let i = 0; i < 16; i++) {   // éclats : surgissent du sol, montent en arc vers le corps puis s'y fondent
      const ph = seg(u, 0.03 + 0.03 * i * (1 - u * 0.3), 0.72 + 0.02 * i); if (ph <= 0 || ph >= 1) continue;
      const a = hs(i + seed) * PI2, d0 = R * (0.9 + 0.7 * hs(i + 4 + seed)), q = ease(ph), x = px + Math.cos(a) * d0 * (1 - q), y = py + Math.sin(a) * d0 * (1 - q) * SQ - q * 70 * s * (0.4 + hs(i + 8 + seed)) - Math.sin(ph * Math.PI) * 30;
      c.save(); c.translate(x, y); c.rotate(ph * 6 + i); c.globalAlpha = 1 - seg(ph, 0.8, 1); c.fillStyle = i % 2 ? '#8a8f9c' : '#6a6e7a'; const w = (5 + 6 * hs(i + 2 + seed)) * s * 0.8; c.fillRect(-w / 2, -w / 2.4, w, w / 1.2); c.strokeStyle = '#d8d0b8'; c.lineWidth = 1; c.strokeRect(-w / 2, -w / 2.4, w, w / 1.2); c.restore();
    }
    c.restore();
  };

  const prev = WB.cineFx;
  WB.cineFx = function (c, e) {
    switch (e.type) {
      case 'cn_quake': quake(c, e); return true;
      case 'cn_void': voidBurst(c, e); return true;
      case 'cn_steal': steal(c, e); return true;
      case 'cn_runes': runes(c, e); return true;
    }
    return prev ? prev(c, e) : false;
  };
})(window.WB);
