'use strict';
// Road Game, niveau 4 (Royaume du Feu) : CENDRAR, général fidèle, la Danse des Cendres. Flamme blanche.
// APPARENCE SEULE pour l'instant (à valider par l'auteur) : pas encore chargé par index.html, aucune capacité.
// Demandes de l'auteur (27/12) : beaucoup de petites formes assemblées (main, tête), cornes bien sorties, corps blanc à signes,
// pantalon noir, pieds blancs, flammes blanches collées au corps qui se tortillent et s'en détachent, arme dans le dos.
// Détails originaux : la Cinéraire (éventail de fer), l'emblème à la phalène, le collier de lames.
window.WB = window.WB || {};
(function (WB) {
  const TAU = Math.PI * 2, FX = WB.fire = WB.fire || {}, D = Math.PI / 180;
  const PC = {}, P = d => PC[d] || (PC[d] = new Path2D(d));
  const INK = '#2a2127', CLAW = '#171216';

  function grad(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function S(c, d, fill, stroke, lw) { const p = P(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.lineJoin = 'round'; c.stroke(p); } }
  function L(c, d, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 1; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(P(d)); }
  function mir(c, fn) { for (const s of [1, -1]) { c.save(); c.scale(s, 1); fn(s); c.restore(); } }
  let FAR = 0;                                       // membre en retrait : 0 éclairé, 1 côté caché
  const mix = (a, b) => { if (!FAR) return a; const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), ch = sh => Math.round(((x >> sh) & 255) * (1 - FAR) + ((y >> sh) & 255) * FAR); return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')'; };
  const SKIN = c => grad(c, -20, -20, 24, 30, [mix('#ffffff', '#b3a8ac'), mix('#eeeae4', '#9d9096'), mix('#bdb5b2', '#74676f')]);
  const skin = (c, d, lw) => S(c, d, SKIN(c), INK, lw == null ? 1.1 : lw);
  const shade = (c, d, a) => S(c, d, 'rgba(92,78,86,' + (a == null ? 0.28 : a) + ')');
  // signe du corps : trait sombre rouge-noir qui s'effile, avec un fin reflet rouge
  function sign(c, d, w) { L(c, d, '#2a0c10', w || 2.6); L(c, d, '#8e1f22', (w || 2.6) * 0.38); }

  // ---------- flammes blanches ----------
  function ribbon(c, x, y, ang, len, w, t, seed, k, col) {
    const N = 14, ux = Math.cos(ang), uy = Math.sin(ang), px = -uy, py = ux, A = [], B = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, bend = Math.sin(u * 6.2 - t * 6 + seed) * u * w * 1.25 + Math.sin(u * 11 - t * 9 + seed * 2.3) * u * w * 0.35;
      const hw = w * k * Math.pow(1 - u, 0.85) * (0.6 + 0.4 * Math.sin(Math.min(1, u * 3.2) * Math.PI / 2)) * (0.86 + 0.14 * Math.sin(u * 9 - t * 7 + seed));
      const l = len * (k * 0.35 + 0.65), x0 = x + ux * l * u + px * bend, y0 = y + uy * l * u + py * bend - u * u * len * 0.22;
      A.push([x0 + px * hw, y0 + py * hw]); B.push([x0 - px * hw, y0 - py * hw]);
    }
    const pts = A.concat(B.reverse()); c.beginPath(); c.moveTo((pts[0][0] + pts[pts.length - 1][0]) / 2, (pts[0][1] + pts[pts.length - 1][1]) / 2);
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    c.closePath(); c.fillStyle = col; c.fill();
  }
  // une flamme accrochée au corps : liseré bleu pâle, chair crème, coeur blanc, puis des éclats qui s'en vont
  function wisp(c, x, y, ang, len, w, t, seed, a) {
    c.save(); c.globalAlpha *= a == null ? 1 : a;
    if (FX.flame) FX.flame(c, x, y, w * 1.7, t, seed, { pal: FX.PAL.blanche, dx: Math.cos(ang) * 0.7, dy: Math.sin(ang) - 0.3, len: 2.6, n: 6 });
    ribbon(c, x, y, ang, len * 1.04, w * 1.14, t, seed, 1, 'rgba(160,190,255,.24)');
    ribbon(c, x, y, ang, len, w, t, seed, 0.82, 'rgba(255,233,205,.62)');
    ribbon(c, x, y, ang, len, w, t, seed, 0.44, 'rgba(255,255,255,.95)');
    for (const [u, side, f] of [[0.18, 1, 0.55], [0.34, -1, 0.5], [0.58, 1, 0.32]]) {                        // langues secondaires
      const bx = x + Math.cos(ang) * len * u, by = y + Math.sin(ang) * len * u, na = ang + side * (0.42 + 0.18 * Math.sin(t * 4 + seed + u * 9));
      ribbon(c, bx, by, na, len * f, w * 0.62, t * 1.2, seed + u * 11, 0.8, 'rgba(255,236,212,.6)'); ribbon(c, bx, by, na, len * f, w * 0.62, t * 1.2, seed + u * 11, 0.4, 'rgba(255,255,255,.9)');
    }
    for (let k = 0; k < 2; k++) {
      const ph = (t * 0.85 + k * 0.5 + seed * 0.137) % 1, d = len * (0.75 + ph * 0.75), sx = x + Math.cos(ang) * d + Math.sin(t * 5 + seed + k * 3) * w * ph, sy = y + Math.sin(ang) * d - ph * len * 0.45;
      ribbon(c, sx, sy, -Math.PI / 2 + Math.cos(ang) * 0.4, w * 1.9 * (1 - ph), w * 0.34 * (1 - ph), t, seed + k, 1, 'rgba(255,250,240,' + (0.85 * (1 - ph)) + ')');
    }
    c.restore();
  }
  function aura(c, x, y, rx, ry, a) { c.save(); c.translate(x, y); c.scale(1, ry / rx); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(255,245,225,' + a + ')'); g.addColorStop(1, 'rgba(160,190,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); }

  // ---------- la Cinéraire : éventail de fer. Origine au pivot, lames vers le haut. open : 0 fermée, 1 déployée ----------
  function cineraire(c, t, open) {
    const N = 9, spread = 0.75 + open * 18.85;
    c.save(); c.lineJoin = 'round';
    if (open > 0.05) {                                                  // voile de cendre entre les lames, bord de flamme blanche
      const a0 = -((N - 1) / 2) * spread * D - Math.PI / 2, a1 = ((N - 1) / 2) * spread * D - Math.PI / 2;
      const g = c.createRadialGradient(0, 0, 40, 0, 0, 168); g.addColorStop(0, 'rgba(48,42,50,.95)'); g.addColorStop(0.7, 'rgba(105,96,104,.92)'); g.addColorStop(1, 'rgba(235,228,222,.95)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 168, a0, a1); c.arc(0, 0, 52, a1, a0, true); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 168, a0, a1); c.stroke();
      for (let k = 0; k < 16; k++) { const a = a0 + (a1 - a0) * (k + 0.5) / 16; wisp(c, Math.cos(a) * 166, Math.sin(a) * 166, a, 26, 5, t, k * 1.7, 0.8 * open); }
    }
    const order = []; for (let i = 0; i < N; i++) order.push(i);
    order.sort((a, b) => Math.abs(b - (N - 1) / 2) - Math.abs(a - (N - 1) / 2));      // les lames du milieu par-dessus
    for (const i of order) {
      const m = i - (N - 1) / 2, len = 1 - (1 - open) * Math.abs(m) * 0.035;
      c.save(); c.rotate(m * spread * D); c.translate(m * (1 - open) * 1.5, 0); c.scale(1, len);
      S(c, 'M -2.6 0 L -3.6 -130 L -6.4 -150 L -4.4 -156 L -7.6 -166 C -7 -182 -3 -196 0 -208 C 4 -194 8 -180 7.4 -164 L 4.6 -156 L 6.4 -150 L 3.6 -130 L 2.6 0 Z', grad(c, -8, 0, 8, 0, ['#23252c', '#8b909d', '#4a4d57', '#1c1d23']), '#0d0c10', 1);
      L(c, 'M -0.8 -40 L -1.4 -160 C -1.4 -176 0 -188 0.4 -198', 'rgba(235,240,255,.55)', 0.9);
      S(c, 'M 0 -176 L 2.4 -168 L 0 -158 L -2.4 -168 Z', '#f6f1ea', '#15121a', 0.7);                 // fente où brûle la flamme
      for (const y of [-62, -96, -124]) { c.fillStyle = '#14131a'; c.beginPath(); c.arc(0, y, 1.3, 0, TAU); c.fill(); }
      c.restore();
    }
    if (open < 0.5) for (const y of [-52, -118]) {                       // deux colliers de fer qui tiennent les lames fermées
      S(c, 'M -13 ' + (y - 4) + ' L 13 ' + (y - 6) + ' L 14 ' + (y + 1) + ' L -12 ' + (y + 3) + ' Z', grad(c, -13, y, 14, y, ['#3b2f2a', '#b99a78', '#4a3a30']), '#120c0a', 0.9);
      for (const x of [-8, 0, 8]) { c.fillStyle = '#20160f'; c.beginPath(); c.arc(x, y - 1.5, 1.1, 0, TAU); c.fill(); }
    }
    // poignée sous le pivot
    S(c, 'M -4 6 L 4 6 L 3.4 36 L -3.4 36 Z', '#221d24', '#0c090d', 1);
    for (let i = 0; i < 6; i++) L(c, 'M -4 ' + (10 + i * 4.4) + ' L 4 ' + (13 + i * 4.4), '#cfc4b4', 1.5);
    S(c, 'M -5 36 L 5 36 L 7 41 L 0 49 L -7 41 Z', '#777c88', '#0d0c10', 1);
    // pivot : anneau de fer où brûle la flamme blanche
    c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fillStyle = grad(c, -14, -14, 14, 14, ['#a6abb8', '#33353e', '#77695a']); c.fill(); c.strokeStyle = '#0d0c10'; c.lineWidth = 1.3; c.stroke();
    c.beginPath(); c.arc(0, 0, 8.4, 0, TAU); c.fillStyle = '#17121a'; c.fill();
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; c.fillStyle = '#1a1418'; c.beginPath(); c.arc(Math.cos(a) * 11.2, Math.sin(a) * 11.2, 1.2, 0, TAU); c.fill(); }
    aura(c, 0, 0, 26, 26, 0.55); wisp(c, 0, 4, -Math.PI / 2, 24, 6, t, 4.2, 1);
    c.restore();
  }
  FX.weapons = FX.weapons || {}; FX.weapons.cendrar = cineraire;
  function backFan(c, t, view) {
    if (FX.cendrarNoW) return;                        // mort : l'arme est brisée
    c.save();
    if (view === 'f') { c.translate(-50, -54); c.rotate(42 * D); }
    else if (view === 'b') { c.translate(42, -54); c.rotate(-36 * D); }
    else { c.translate(-27, -60); c.rotate(-13 * D); }
    c.scale(0.72, 0.72); cineraire(c, t, 0); c.restore();
  }

  // ---------- main : paume, quatre doigts de trois phalanges, pouce, griffes. Contour d'abord puis chair : une seule main, pas des os ----------
  let PASS = 1;
  const flesh = (c, w) => { if (!PASS) { c.strokeStyle = INK; c.lineWidth = 2.1; c.lineJoin = 'round'; c.stroke(); } else { c.fillStyle = grad(c, -w, 0, w, 0, [mix('#fdfbf8', '#b6abaf'), mix('#ece7e1', '#9f9298'), mix('#c4bbba', '#7a6d75')]); c.fill(); } };
  function phalanx(c, len, w0, w1) {
    c.beginPath(); c.moveTo(-w0 / 2, 0); c.quadraticCurveTo(-w0 * 0.56, len * 0.45, -w1 / 2, len); c.quadraticCurveTo(0, len + w1 * 0.55, w1 / 2, len); c.quadraticCurveTo(w0 * 0.56, len * 0.45, w0 / 2, 0); c.quadraticCurveTo(0, -w0 * 0.5, -w0 / 2, 0); c.closePath();
    flesh(c, w0 / 2);
  }
  const crease = (c, w) => { if (PASS) { c.strokeStyle = 'rgba(105,82,88,.55)'; c.lineWidth = 0.65; c.beginPath(); c.moveTo(-w / 2 + 0.6, 0); c.quadraticCurveTo(0, 1.3, w / 2 - 0.6, 0); c.stroke(); } };
  function claw(c, k) { if (PASS) S(c, 'M -1.7 -0.6 C -1.9 2.6 -0.6 5.4 1.8 7.2 C 1.7 4.4 2.2 1.8 1.7 -0.8 C 0.5 0.4 -0.5 0.4 -1.7 -0.6 Z', CLAW, '#000', 0.4); else S(c, 'M -1.7 -0.6 C -1.9 2.6 -0.6 5.4 1.8 7.2 C 1.7 4.4 2.2 1.8 1.7 -0.8 Z', null, INK, 1.4); }
  function finger(c, x, y, ang, curl, k) {
    c.save(); c.translate(x, y); c.rotate(ang);
    phalanx(c, 6 * k, 5.3, 4.6); c.translate(0, 5.6 * k); c.rotate(curl); phalanx(c, 4.8 * k, 4.6, 4); crease(c, 4.6); c.translate(0, 4.4 * k); c.rotate(curl * 1.1);
    phalanx(c, 3.2 * k, 4, 3.2); crease(c, 4); c.translate(0, 3.4 * k); claw(c, k);
    c.restore();
  }
  // s : +1 main droite à l'écran (pouce vers le corps)
  function hand(c, s, curl) {
    c.save(); c.scale(s, 1);
    const two = fn => { for (PASS = 0; PASS < 2; PASS++) fn(); };
    two(() => { c.save(); c.translate(-6.4, 2.4); c.rotate(0.66); phalanx(c, 7, 6, 4.4); c.translate(0, 6.4); c.rotate(-0.34 - curl * 0.4); phalanx(c, 4.6, 4.4, 3.2); crease(c, 4.4); c.translate(0, 4.4); claw(c, 1); c.restore(); });
    for (const [x, a, k] of [[8, -0.2, 0.84], [-5.6, 0.14, 0.96], [3.6, -0.08, 1.06], [-1, 0.03, 1.12]]) two(() => { c.save(); c.translate(x, 10.4); c.rotate(a); c.scale(0.84, 1); finger(c, 0, 0, 0, curl * 0.7, k); c.restore(); });
    two(() => { c.beginPath(); c.moveTo(-6.5, -2); c.lineTo(6, -2.6); c.bezierCurveTo(9.6, 1, 10.8, 7, 9.8, 11); c.quadraticCurveTo(1, 14, -7.4, 11.4); c.bezierCurveTo(-9.6, 8, -9, 2, -6.5, -2); c.closePath(); flesh(c, 9); });
    PASS = 1;
    shade(c, 'M -7.4 2 C -8 8 -6 11 -4 11.6 C -5 8 -5 4 -3 0 Z', 0.22);
    for (const x of [-3, 1.4, 5.4]) L(c, 'M ' + (x * 0.6) + ' 0 Q ' + x + ' 4 ' + (x * 1.05) + ' 8', 'rgba(120,100,106,.4)', 0.7);        // tendons
    for (const x of [-5.4, -1, 3.6, 7.6]) L(c, 'M ' + (x - 1.6) + ' 9.6 Q ' + x + ' 8 ' + (x + 1.6) + ' 9.6', 'rgba(105,82,88,.55)', 0.7);   // jointures
    c.restore();
  }

  // ---------- bras : épaule, biceps, coude à piquants, avant-bras, bandelettes, main ----------
  function limb(c, parts) { for (const d of parts) S(c, d, null, INK, 2.4); for (const d of parts) S(c, d, SKIN(c)); }
  const UPPER = ['M -7 0 C 2 -4 13 4 14 16 C 16 28 12 40 8 50 L -4 50 C -5 38 -10 26 -9 12 Z', 'M -9 -6 C 0 -15 19 -9 19.5 7 C 19 15 14 20 10 26 C 5 14 -2 6 -9 8 Z'];
  const FORE = ['M -6 -5 C 2 -9 13 -4 13.5 8 C 13.5 19 8.5 30 7.5 44 L -3.5 44 C -5 32 -9.5 17 -8 4 Z'];
  function arm(c, s, a, t) {                     // s : côté à l'écran ; a : { sa, eb, curl }
    c.save(); c.translate(s * 33, -121); c.rotate(-s * a.sa);
    c.save(); c.scale(s, 1);
    limb(c, UPPER);
    shade(c, 'M -9 12 C -8 26 -5 38 -4 50 L 1 50 C -1 36 -4 24 -9 12 Z');
    L(c, 'M -7 6 C 4 6 10 16 10 26', 'rgba(120,104,110,.55)', 0.9);            // bord du deltoïde
    L(c, 'M 3 24 C 9 30 9 40 4 47', 'rgba(120,104,110,.5)', 0.9);              // biceps
    sign(c, 'M 3 -6 C 12 -4 16 4 13 12', 2.4); sign(c, 'M 11 -1 C 17 4 16 10 13 16', 1.5); sign(c, 'M -1 22 C 6 26 6 33 1 37 C 8 36 10 41 6 46', 2.2);
    c.restore();
    c.translate(s * 3, 47); c.rotate(s * a.eb);
    c.save(); c.scale(s, 1);
    S(c, 'M 4 -10 L 19 -22 L 13 -6 L 23 -5 L 11 2 L 18 9 L 5 8 Z', grad(c, 4, -20, 22, 8, ['#4a434c', '#100d13']), '#000', 0.9);   // piquants du coude
    limb(c, FORE);
    shade(c, 'M -8 4 C -8 18 -5 30 -3.5 44 L 1 44 C -1 30 -4 14 -8 4 Z');
    L(c, 'M 8 0 C 9 10 6 20 3 28', 'rgba(120,104,110,.45)', 0.9);
    S(c, 'M 11 8 L 20 13 L 14 16 L 20 25 L 11 26 L 13 33 L 7 31 C 10 22 11 15 11 8 Z', '#1b161d', '#000', 0.8);
    sign(c, 'M 1 4 C -4 12 4 16 0 24', 2);
    for (let i = 0; i < 4; i++) { const y = 29 + i * 3.9; S(c, 'M -5 ' + y + ' L 9 ' + (y - 2.2) + ' L 8.8 ' + (y + 2) + ' L -4.8 ' + (y + 4.2) + ' Z', i % 2 ? '#2f2832' : '#17131a', '#000', 0.6); }
    c.restore();
    c.translate(s * 2, 45); c.rotate(s * -0.06); if (a.hs) c.scale(a.hs, a.hs); hand(c, s, a.curl);
    c.restore();
  }

  // ---------- jambes : pantalon noir bouffant, bandelettes, pied blanc à griffes ----------
  const CLOTH = c => grad(c, -30, -70, 34, 24, ['#34303a', '#1a171d', '#0d0b10']);
  function toe(c, x, y, ang, k) {               // un orteil : deux renflements et une griffe courbe
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k);
    S(c, 'M -1.8 4.6 C -2 7.6 -0.6 10 1.2 11.4 C 1.2 9 2 6.8 1.8 4.4 Z', CLAW, '#000', 0.5);
    skin(c, 'M -3.3 -3 C -4.4 1 -3.4 5.6 0 6 C 3.4 5.6 4.4 1 3.3 -3 C 1 -4.4 -1 -4.4 -3.3 -3 Z', 0.85);
    L(c, 'M -2.6 1 Q 0 2.4 2.6 1', 'rgba(110,88,94,.6)', 0.7);
    c.restore();
  }
  function foot(c, view) {                     // origine à la cheville
    if (view === 's') {
      toe(c, 16, 8.6, -1.25, 0.9);
      skin(c, 'M -7 -4 L 5 -4 C 6 3 10 5 18 7 C 22 9 21 14 16 15.4 L -5 16 C -10 14 -10 4 -7 -4 Z');
      L(c, 'M 2 1 C 5 6 10 8 15 8.6', 'rgba(120,104,110,.6)', 0.8); L(c, 'M -5 9 C -2 12 4 13 9 12.6', 'rgba(120,104,110,.45)', 0.8);
      toe(c, 17.5, 11.6, -1.42, 1.05);
    } else {
      if (view === 'f') { toe(c, -7.4, 9.4, 0.42, 0.9); toe(c, 10.6, 8.6, -0.5, 0.82); }
      skin(c, 'M -6 -4 L 6 -4 C 7 3 11 6 12 11 C 8 14 -6 14 -10 11 C -9 6 -7 3 -6 -4 Z');
      if (view === 'f') { toe(c, 6, 11.4, -0.16, 0.98); toe(c, -1.4, 12, 0.08, 1.12); L(c, 'M -1 -1 C 0 3 0 6 -1 8 M 4 1 L 6 7', 'rgba(120,104,110,.45)', 0.7); }
      else { skin(c, 'M -6 4 C -4 14 6 14 8 4 C 3 8 -2 8 -6 4 Z', 0.8); L(c, 'M 0 -3 L 0 7 M 2.6 -2 L 2.4 5', 'rgba(120,104,110,.5)', 0.8); }
    }
    for (let i = 0; i < 3; i++) { const y = -9 + i * 3.6; S(c, 'M -7.4 ' + y + ' L 7.4 ' + (y - 1.6) + ' L 7.2 ' + (y + 2) + ' L -7.2 ' + (y + 3.6) + ' Z', i % 2 ? '#cfc8c2' : '#ebe6df', INK, 0.6); }
  }
  // ---------- marche : angles articulaires d'un homme qui marche (% du cycle, degrés), à partir du talon qui se pose ----------
  // hanche : + cuisse en avant ; genou : + jambe pliée ; cheville : + pointe relevée. Appui 0-60 %, balancement 60-100 %.
  const HIP = [[0, 22], [10, 20], [20, 12], [30, 3], [40, -5], [50, -9], [60, -1], [70, 15], [80, 25], [90, 27]];
  const KNEE = [[0, 3], [5, 11], [13, 18], [22, 13], [30, 6], [40, 7], [50, 20], [60, 40], [72, 60], [80, 46], [90, 12], [95, 3]];
  const ANKLE = [[0, 0], [7, -7], [15, 0], [30, 7], [45, 10], [55, -4], [62, -18], [70, -9], [80, 0], [90, 1]];
  const mod1 = v => ((v % 1) + 1) % 1, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function track(T, p) {                        // courbe lisse et cyclique passant par les points
    const n = T.length, u = mod1(p) * 100;
    let i = n - 1; while (i > 0 && T[i][0] > u) i--;
    const at = k => { const m = ((k % n) + n) % n; return [T[m][0] + 100 * Math.floor(k / n), T[m][1]]; };
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), w = c[0] - b[0], v = (u - b[0]) / w, v2 = v * v, v3 = v2 * v;
    const m1 = (c[1] - a[1]) / (c[0] - a[0]) * w, m2 = (d[1] - b[1]) / (d[0] - b[0]) * w;
    return (2 * v3 - 3 * v2 + 1) * b[1] + (v3 - 2 * v2 + v) * m1 + (-2 * v3 + 3 * v2) * c[1] + (v3 - v2) * m2;
  }
  function gait(p) {                            // angles + x (-1 pied derrière, +1 devant) et lift (petit : on ne lève le pied que de quelques cm)
    const h = track(HIP, p), k = track(KNEE, p), d = track(ANKLE, p);
    return { h: h, k: k, d: d, x: clamp((h - 8) / 19, -1, 1), lift: 0.3 * clamp((k - 15) / 45, 0, 1), sole: h - k < -30 };
  }
  FX.cendrarGait = gait;
  const STILL = { h: 0, k: 3, d: 0, x: 0, lift: 0, sole: false };
  // jambe de face ou de dos : la cuisse, le genou et le tibia se déforment ; g : état du pas
  function legFront(c, s, g, view, bob) {
    const fwd = view === 'f' ? 1 : -1, l = g.lift;                                    // de face, avancer = venir vers nous (plus bas, plus grand)
    const ay = fwd * g.x * 6.5 - l * 27, ax = -3 * l, kx = 6 * l, ky = -20 * l + fwd * g.x * 2;
    c.save(); c.scale(s, 1);
    c.save(); c.translate(26 + ax, 27 + ay); const k = 1 + fwd * g.x * 0.13; c.scale(k, k);
    if (view === 'b' && g.sole) {                                                   // de dos, pied levé : on voit la plante
      skin(c, 'M -8 -6 L 8 -6 C 11 0 11 9 6 12 L -6 12 C -11 9 -11 0 -8 -6 Z');
      shade(c, 'M -6 0 C -2 -3 3 -3 6 0 C 7 5 4 9 0 9 C -4 9 -7 5 -6 0 Z', 0.45);
      for (const x of [-5, 0, 5]) { c.fillStyle = '#d9d2cd'; c.beginPath(); c.ellipse(x, 11.6, 2.4, 2.8, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.7; c.stroke(); S(c, 'M ' + (x - 1) + ' 13.6 L ' + (x + 1) + ' 13.6 L ' + x + ' 17 Z', CLAW); }
      for (let i = 0; i < 2; i++) S(c, 'M -7.4 ' + (-9 + i * 3.6) + ' L 7.4 ' + (-10.6 + i * 3.6) + ' L 7.2 ' + (-7 + i * 3.6) + ' L -7.2 ' + (-5.4 + i * 3.6) + ' Z', i % 2 ? '#cfc8c2' : '#ebe6df', INK, 0.6);
    } else foot(c, view);
    c.restore();
    const y0 = -78 + bob, K = (x, y) => (x + kx) + ' ' + (y + ky), A = (x, y) => (x + ax) + ' ' + (y + ay);
    const d = 'M 1 ' + y0 + ' L 27 ' + y0 + ' C 38 ' + (-66 + bob) + ' ' + K(47, -44) + ' ' + K(45, -18) + ' C ' + K(44, -2) + ' ' + A(40, 10) + ' ' + A(33, 19) + ' L ' + A(17, 19) + ' C ' + A(16, 6) + ' ' + K(13, -10) + ' ' + K(9, -22) + ' C ' + K(6, -30) + ' 3 ' + (-34 + bob) + ' 0 ' + (-36 + bob) + ' Z';
    const path = new Path2D(d); c.fillStyle = CLOTH(c); c.fill(path); c.strokeStyle = '#050406'; c.lineWidth = 1.4; c.stroke(path);
    c.save(); c.clip(path);
    const line = (dd, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(new Path2D(dd)); };
    if (l > 0.02) { const g2 = c.createRadialGradient(29 + kx, -22 + ky, 1, 29 + kx, -18 + ky, 19); g2.addColorStop(0, 'rgba(150,140,168,' + 0.75 * l + ')'); g2.addColorStop(1, 'rgba(150,140,168,0)'); c.fillStyle = g2; c.beginPath(); c.arc(29 + kx, -19 + ky, 19, 0, TAU); c.fill(); }   // le genou vient en avant
    line('M 24 ' + (-74 + bob) + ' C 34 ' + (-56 + bob) + ' ' + K(38, -38) + ' ' + K(33, -24), 'rgba(155,145,170,.32)', 2.6);
    line('M 13 ' + (-68 + bob) + ' C 20 ' + (-50 + bob) + ' ' + K(22, -34) + ' ' + K(19, -24), 'rgba(155,145,170,.2)', 2);
    line('M ' + K(16, -20) + ' Q ' + K(29, -31) + ' ' + K(43, -19), 'rgba(196,186,214,' + (0.3 + 0.6 * l) + ')', 2.4);      // rotule
    line('M ' + K(12, -10) + ' Q ' + K(28, -3) + ' ' + K(44, -12), '#000', 2.4);                                        // plis sous le genou
    line('M ' + K(16, -4) + ' Q ' + K(28, 1) + ' ' + K(40, -4), 'rgba(155,145,170,' + (0.18 + 0.4 * l) + ')', 1.4);
    line('M ' + K(30, -4) + ' C ' + A(30, 2) + ' ' + A(28, 8) + ' ' + A(27, 16), 'rgba(155,145,170,.28)', 2);
    c.restore();
    S(c, 'M ' + A(16, 14) + ' L ' + A(34, 13) + ' L ' + A(33, 21) + ' L ' + A(29, 19) + ' L ' + A(26, 24) + ' L ' + A(23, 19) + ' L ' + A(19, 23) + ' L ' + A(16, 19) + ' Z', '#141117', '#050406', 0.9);   // ourlet déchiré
    c.restore();
  }
  function sash(c, view, t) {
    for (const [y, col] of [[-87, '#2c2731'], [-81, '#1d1921'], [-76, '#332d38']]) S(c, 'M -27 ' + y + ' C -8 ' + (y + 3) + ' 8 ' + (y + 3) + ' 27 ' + y + ' L 29 ' + (y + 6) + ' C 8 ' + (y + 10) + ' -8 ' + (y + 10) + ' -29 ' + (y + 6) + ' Z', col, '#06050a', 1);
    L(c, 'M -22 -83 C -6 -79 8 -79 24 -84', 'rgba(170,160,185,.4)', 1.1);
    if (view === 'f') {
      const sw = Math.sin(t * 2.4) * 2;
      c.save(); c.translate(-14, -76); S(c, 'M -5 -4 L 6 -5 L 8 4 L -2 7 L -7 2 Z', '#3a3440', '#06050a', 1);
      S(c, 'M -5 4 C -8 16 ' + (-12 + sw) + ' 26 ' + (-11 + sw) + ' 38 L ' + (-7 + sw) + ' 33 L ' + (-5 + sw) + ' 40 C -3 26 0 14 1 6 Z', '#221e27', '#06050a', 0.9); c.restore();
    }
  }
  function hipCloth(c, s, t) {                 // lambeaux pâles aux hanches
    c.save(); c.scale(s, 1); const sw = Math.sin(t * 2 + s) * 1.6;
    S(c, 'M 20 -78 C 32 -80 40 -70 43 -56 L 38 -58 L ' + (40 + sw) + ' -46 L 33 -54 L ' + (33 + sw) + ' -42 L 28 -56 L 22 -52 C 24 -62 22 -70 20 -78 Z', grad(c, 20, -78, 42, -44, ['#d9d3cd', '#8d8589']), INK, 0.9);
    L(c, 'M 26 -72 C 32 -66 35 -60 36 -54 M 23 -68 C 27 -64 28 -58 29 -56', 'rgba(80,68,76,.5)', 0.9);
    c.restore();
  }

  // ---------- torse ----------
  function neck(c) { skin(c, 'M -9 -142 L 9 -142 L 13 -126 L -13 -126 Z'); shade(c, 'M -9 -142 L 9 -142 L 10 -135 C 3 -131 -3 -131 -10 -135 Z', 0.4); L(c, 'M -5 -138 C -4 -132 -3 -128 -1 -126 M 5 -138 C 4 -132 3 -128 1 -126', 'rgba(110,95,100,.6)', 0.9); }
  function emblem(c, t) {                      // emblème : la phalène dans un cercle de cendre brisé
    c.save(); c.translate(0, -100); c.scale(0.96, 0.96);
    c.strokeStyle = '#1b141a'; c.lineWidth = 1.8; for (const [a, b] of [[-1.35, 0.25], [0.55, 1.3], [1.85, 2.75], [3.05, 4.4]]) { c.beginPath(); c.arc(0, 0, 11.5, a, b); c.stroke(); }
    mir(c, () => { S(c, 'M 0.8 -2 C 3 -8 8 -9 10 -7 C 9 -3 6 0 1 1 Z', '#1b141a'); S(c, 'M 0.8 1 C 5 1 7 4 6 8 C 3 8 1 5 0.6 3 Z', '#1b141a'); L(c, 'M 0.6 -5 C 2 -8 3 -10 5 -11', '#1b141a', 0.8); c.fillStyle = '#f3eee8'; c.beginPath(); c.arc(6, -5, 1.1, 0, TAU); c.fill(); });
    S(c, 'M 0 -6 C 2 -3 1.6 3 0 9 C -1.6 3 -2 -3 0 -6 Z', '#1b141a');
    c.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(t * 3)) + ')'; c.beginPath(); c.arc(0, -1, 1.2, 0, TAU); c.fill();
    c.restore();
  }
  function collar(c, t) {                      // collier de petites lames de fer
    L(c, 'M -17 -130 C -14 -117 14 -117 17 -130', '#3a3038', 1.6);
    for (let i = 0; i < 9; i++) { const u = i / 8, x = -17 + 34 * u, y = -130 + 39 * u * (1 - u) + 0.5, a = (0.5 - u) * 0.9 + Math.sin(t * 2.2 + i) * 0.04;
      c.save(); c.translate(x, y); c.rotate(a); c.scale(0.72, 0.72); S(c, 'M -2.3 -1 L 2.3 -1 L 2.7 4 L 0 9.5 L -2.7 4 Z', grad(c, -3, 0, 3, 0, ['#b4bac8', '#4c505b', '#23242b']), '#0d0b10', 0.7); c.fillStyle = '#efe9e2'; c.beginPath(); c.arc(0, 0.6, 0.8, 0, TAU); c.fill(); c.restore(); }
  }
  function torsoFront(c, t) {
    skin(c, 'M -34 -126 C -18 -133 18 -133 34 -126 C 38 -114 30 -100 24 -84 C 8 -78 -8 -78 -24 -84 C -30 -100 -38 -114 -34 -126 Z', 1.4);
    L(c, 'M 0 -119 L 0 -82', 'rgba(120,100,108,.55)', 1);
    mir(c, () => {
      shade(c, 'M 7 -134 C 14 -130 26 -129 33 -125 L 30 -122 C 20 -126 12 -125 5 -123 Z', 0.22);                    // trapèze
      L(c, 'M 1 -105 C 6 -99 24 -98 33 -112', 'rgba(105,82,92,.75)', 1.2); // pectoral
      shade(c, 'M 3 -104 C 10 -99 24 -100 33 -111 C 31 -102 22 -96 11 -97 C 7 -98 4 -100 3 -104 Z', 0.32);
      L(c, 'M 3 -124 C 12 -127 22 -126 30 -122', 'rgba(120,104,110,.7)', 0.9);                                    // clavicule
      for (let i = 0; i < 3; i++) L(c, 'M ' + (30 - i * 2.4) + ' ' + (-101 + i * 5) + ' Q ' + (25 - i * 2) + ' ' + (-99 + i * 5) + ' ' + (21 - i * 1.8) + ' ' + (-95 + i * 5), 'rgba(120,100,108,.6)', 1.1);   // dentelés
      for (let i = 0; i < 3; i++) { const y = -96 + i * 5, w = 10 - i * 1.1; shade(c, 'M 1.2 ' + (y + 3.6) + ' C 4 ' + (y + 5.4) + ' ' + (w - 2) + ' ' + (y + 5) + ' ' + w + ' ' + (y + 2) + ' C ' + (w - 1) + ' ' + (y + 4) + ' 5 ' + (y + 3) + ' 1.2 ' + (y + 3.6) + ' Z', 0.42); }   // abdominaux
      L(c, 'M 13 -97 C 14 -92 12 -87 10 -83', 'rgba(120,100,108,.5)', 0.9);
      sign(c, 'M 30 -123 C 24 -118 27 -111 21 -108 C 24 -107 24 -103 20 -101', 2.6); sign(c, 'M 33 -117 C 30 -113 32 -109 28 -105', 1.6); sign(c, 'M 17 -94 C 20 -90 17 -87 19 -84', 1.6);
    });
  }
  function torsoBack(c) {
    skin(c, 'M -34 -126 C -18 -135 18 -135 34 -126 C 38 -113 29 -98 24 -84 C 8 -79 -8 -79 -24 -84 C -29 -98 -38 -113 -34 -126 Z', 1.4);
    mir(c, () => {
      skin(c, 'M 2 -136 C 10 -131 24 -129 34 -124 C 22 -122 12 -116 2 -108 Z', 0.8);
      skin(c, 'M 8 -117 C 18 -122 30 -119 31 -110 C 26 -102 14 -100 8 -104 C 6 -108 6 -114 8 -117 Z', 0.8);           // omoplate
      shade(c, 'M 9 -104 C 16 -99 27 -102 31 -110 C 29 -99 17 -95 9 -101 Z', 0.3);
      L(c, 'M 5 -96 C 12 -92 18 -90 23 -92 M 5 -89 C 11 -86 16 -85 20 -86', 'rgba(120,104,110,.6)', 0.9);
      sign(c, 'M 32 -122 C 24 -118 26 -110 18 -107 C 22 -105 20 -100 15 -99', 2.6); sign(c, 'M 10 -131 C 16 -126 14 -121 18 -118', 1.8);
    });
    for (let i = 0; i < 9; i++) { const y = -132 + i * 5.6, w = 3.8 - i * 0.18; skin(c, 'M 0 ' + (y - 3) + ' L ' + w + ' ' + y + ' L 0 ' + (y + 3) + ' L ' + (-w) + ' ' + y + ' Z', 0.7); }   // vertèbres
  }

  // ---------- tête ----------
  const HORN = c => grad(c, 4, -44, 26, -6, ['#6d6570', '#221d25', '#0b090d']);
  function tuftSpike(c, x, y, ang, len, w, fill) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.moveTo(-w / 2, 2); c.quadraticCurveTo(-w * 0.55, -len * 0.5, w * 0.22, -len); c.quadraticCurveTo(w * 0.34, -len * 0.45, w / 2, 2); c.closePath();
    c.fillStyle = fill; c.fill(); c.strokeStyle = 'rgba(60,48,58,.8)'; c.lineWidth = 0.65; c.stroke(); c.restore();
  }
  function mane(c, t, list) { for (let i = 0; i < list.length; i++) { const m = list[i]; tuftSpike(c, m[0], m[1], m[2] * D + Math.sin(t * 3 + i * 1.3) * 0.05, m[3], m[4], m[5] ? '#f8f5f0' : '#c4bcbc'); } }
  const MANE_F = [[-13, -6, -96, 17, 9], [-13, 2, -112, 16, 8], [-12, 9, -132, 14, 7], [-12, -12, -70, 20, 9], [-8, -15, -44, 19, 9], [-3, -17, -18, 17, 8], [3, -17, 18, 17, 8], [8, -15, 44, 19, 9], [12, -12, 70, 20, 9], [13, -6, 96, 17, 9], [13, 2, 112, 16, 8], [12, 9, 132, 14, 7],
    [-12, -7, -86, 12, 6, 1], [-12, 1, -104, 11, 6, 1], [-9, -13, -52, 13, 6, 1], [-4, -15, -24, 12, 6, 1], [4, -15, 24, 12, 6, 1], [9, -13, 52, 13, 6, 1], [12, -7, 86, 12, 6, 1], [12, 1, 104, 11, 6, 1]];
  function horn(c) {
    S(c, 'M 6 -13 C 13 -17 20 -26 21 -37 C 22 -43 20 -49 17 -54 C 26 -49 31 -39 29 -28 C 27 -18 22 -11 14 -6 Z', HORN(c), '#050406', 1.2);
    for (const d of ['M 11 -15 C 14 -13 16 -11 18 -9', 'M 17 -23 C 20 -22 23 -20 26 -18', 'M 20 -31 C 23 -31 26 -30 29 -29', 'M 21 -39 C 24 -40 26 -39 28 -38']) L(c, d, '#000', 1.3);
    L(c, 'M 11 -17 C 18 -23 23 -32 22 -42 C 22 -46 21 -49 19 -52', 'rgba(215,210,230,.5)', 1);
  }
  function headFront(c, t, open) {
    mane(c, t, MANE_F);
    mir(c, () => {
      horn(c);
      S(c, 'M 12 -5 L 25 -13 L 19 -4 L 24 -1 L 13 3 Z', HORN(c), '#050406', 0.9);                    // petite corne de tempe
      S(c, 'M 12 7 L 23 11 L 16 12 L 19 17 L 10 14 Z', '#1d181f', '#000', 0.8);                       // piques de joue
    });
    skin(c, 'M -13 -7 C -13 -19 13 -19 13 -7 L 14 4 L 9 13 L -9 13 L -14 4 Z', 1.2);                    // crâne
    mir(c, () => {
      skin(c, 'M 1 -16 C 6 -18 11 -14 12.6 -9 L 6 -8 L 2 -11 Z', 0.7);                                  // plaques du front
      skin(c, 'M 8.5 3 L 15 -1 L 14 10 L 8 16 L 6.5 9 Z', 0.9);                                         // pommette
      S(c, 'M 2.4 -1.6 L 13.2 -7 L 12 0.4 C 9 3 5 3.4 3.4 2.6 Z', '#1a1218');                           // orbite
      S(c, 'M 4 0.4 L 11.6 -3.6 C 10.6 0 7.4 1.8 4 0.4 Z', '#ffffff');                                  // oeil
      skin(c, 'M 1.2 -5.4 L 14.4 -11.6 L 15.4 -7 L 3.4 -0.6 Z', 0.9);                                   // arcade
      L(c, 'M 3 -3.4 L 13 -8.4', 'rgba(70,55,66,.7)', 0.9);
      sign(c, 'M 9 6 C 11 8 11 10 9.6 12', 1.3);
    });
    skin(c, 'M 0 -21 L 3.6 -13 L 0 -5 L -3.6 -13 Z', 0.9);
    skin(c, 'M -2.8 -6 L 2.8 -6 L 4.8 9 L 0 13.4 L -4.8 9 Z', 0.9);                                    // arête du museau
    L(c, 'M -2.6 -1 L 2.6 -1 M -3 2.4 L 3 2.4 M -3.4 5.8 L 3.4 5.8', 'rgba(110,95,100,.65)', 0.8);
    mir(c, () => S(c, 'M 1.4 9 L 3.8 7.8 L 2.8 10.6 Z', '#2a1d26'));
    const o = 3.5 * (open || 0);
    S(c, 'M -8.6 14 L 8.6 14 L 6.4 ' + (23 + o) + ' L -6.4 ' + (23 + o) + ' Z', '#160d12', INK, 0.9);      // gueule
    c.save(); c.translate(0, o);
    skin(c, 'M -7.2 21.6 L 7.2 21.6 L 4.4 27.4 L -4.4 27.4 Z', 0.9);                                    // menton
    for (const [x, h] of [[-5.6, 4.8], [-2.9, 2.6], [-0.9, 2.2], [1.1, 2.2], [3.1, 2.6], [5.8, 4.8]]) S(c, 'M ' + (x - 1.1) + ' 22 L ' + x + ' ' + (22 - h) + ' L ' + (x + 1.1) + ' 22 Z', '#fbf8f2', INK, 0.4);
    mir(c, () => S(c, 'M 2.4 26 L 6 25 L 5 30.5 Z', '#1d181f', '#000', 0.6)); S(c, 'M -2.2 27 L 2.2 27 L 0 33 Z', '#1d181f', '#000', 0.6);
    c.restore();
    skin(c, 'M -9.6 11.4 L -3 13 L 0 12.4 L 3 13 L 9.6 11.4 L 8.6 15.4 L -8.6 15.4 Z', 0.9);             // mâchoire du haut
    for (const [x, h] of [[-6.8, 5.4], [-4.2, 2.8], [-2.1, 2.2], [0, 2.4], [2.1, 2.2], [4.2, 2.8], [6.8, 5.4]]) S(c, 'M ' + (x - 1.1) + ' 15 L ' + x + ' ' + (15 + h) + ' L ' + (x + 1.1) + ' 15 Z', '#fbf8f2', INK, 0.4);
  }
  function headBack(c, t) {
    skin(c, 'M -13 -7 C -13 -19 13 -19 13 -7 L 13 8 L 7 16 L -7 16 L -13 8 Z', 1.2);
    mane(c, t, MANE_F);
    const low = []; [[5, 5, 22], [-1, 6, 24], [-7, 6, 22], [-13, 5, 17]].forEach(([y, n, len], r) => { for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; low.push([u * 22, y + Math.abs(u) * 5, 180 - u * 62, len * (1 - Math.abs(u) * 0.35), 7, (i + r) % 2]); } });
    mane(c, t, low);
    mir(c, () => horn(c));
  }
  function headSide(c, t, open) {             // tourné vers la droite : museau long et anguleux, crête, piques de joue
    mane(c, t, [[-4, -14, -44, 22, 9], [-9, -10, -66, 28, 10], [-11, -3, -88, 30, 10], [-10, 5, -106, 26, 9], [-7, 10, -128, 19, 8], [-6, -11, -58, 17, 6, 1], [-9, -4, -92, 18, 6, 1], [-7, 4, -112, 14, 6, 1]]);
    c.save(); c.translate(6, -5); c.rotate(0.22); c.scale(-0.86, 0.86); c.translate(-3, 0); horn(c); c.restore();       // corne du fond
    for (const [x, y, a, len] of [[8, -11, -28, 11], [3, -14, -46, 13], [-3, -14, -62, 12]]) tuftSpike(c, x, y, a * D, len, 6, '#f8f5f0');        // crête
    // crâne et museau d'un seul tenant : front bas, bosse du nez, bout du museau crochu
    skin(c, 'M -10 -8 C -9 -18 3 -20 10 -13 L 15 -7 L 22 -4 L 25 -6 L 28 -2 L 34 0 C 37 2 37 6 34 8 L 33 13 L 30 9 L 12 11 L 6 16 L -8 11 C -11 4 -12 -2 -10 -8 Z', 1.3);
    L(c, 'M 15 -6 L 13 -2 M 22 -3.4 L 20 1 M 28 -1 L 26 3', 'rgba(110,95,100,.7)', 0.9);              // plaques du museau
    shade(c, 'M 12 11 L 30 9 L 29 5 L 14 6 Z', 0.25);
    skin(c, 'M 2 3 L 11 1 L 14 8 L 8 14 L 1 9 Z', 0.9);                                              // pommette
    S(c, 'M 5 -4 L 17 -5.4 L 14 1.4 L 8 1.6 Z', '#1a1218'); S(c, 'M 8 -1 L 15.6 -3.8 C 14.6 -0.4 11 0.6 8 -1 Z', '#ffffff');
    skin(c, 'M 1 -7.6 L 18 -9.6 L 20 -5 L 15 -4.4 L 6 -3.4 Z', 0.9);                                  // arcade saillante
    S(c, 'M 30 2 C 32 1.4 33.6 2.6 33 4.4 C 31.6 4 30.6 3.4 30 2 Z', '#2a1d26');                       // narine
    const o = 3.5 * (open || 0);
    S(c, 'M 9 11.4 L 32 9.4 L 25 ' + (17 + o) + ' L 9 ' + (18 + o) + ' Z', '#160d12', INK, 0.8);          // gueule
    c.save(); c.translate(0, o);
    skin(c, 'M -3 12 L 9 17 L 27 15 L 26 19 L 19 21 L 6 22 Z', 1);                                    // mâchoire du bas
    for (const [x, h] of [[11, 2.4], [14.4, 2.6], [17.8, 2.6], [21.2, 2.8], [25, 5]]) S(c, 'M ' + (x - 1.2) + ' 16.6 L ' + x + ' ' + (16.6 - h) + ' L ' + (x + 1.2) + ' 16.2 Z', '#fbf8f2', INK, 0.4);
    S(c, 'M 7 21.4 L 13 21 L 9 28 Z', '#1d181f', '#000', 0.6); S(c, 'M 13 21 L 17 20.4 L 15 25.6 Z', '#1d181f', '#000', 0.6); c.restore();
    for (const [x, h] of [[12, 2.4], [15.4, 2.6], [18.8, 2.6], [22.2, 2.8], [25.6, 3], [30, 5.6]]) S(c, 'M ' + (x - 1.2) + ' ' + (11.4 - (x - 12) * 0.11) + ' L ' + x + ' ' + (11.4 - (x - 12) * 0.11 + h) + ' L ' + (x + 1.2) + ' ' + (11.2 - (x - 12) * 0.11) + ' Z', '#fbf8f2', INK, 0.4);
    S(c, 'M -1 5 L 8 13 L 1 13 L 2 20 L -7 13 Z', '#1d181f', '#000', 0.8);                              // piques de joue
    sign(c, 'M 3 6 C 6 7 8 9 8 12', 1.2);
    c.save(); c.translate(-2, -1); c.scale(-1, 1); c.translate(-3, 0); horn(c); c.restore();           // corne du premier plan, rejetée en arrière
  }

  // ---------- flammes placées sur la silhouette ----------
  const UP = -Math.PI / 2;
  function backFlames(c, t, side, fl, wind) {
    const list = side ? [[-13, -122, -122, 56, 9], [-16, -106, -142, 48, 8], [-14, -84, -156, 40, 7], [-18, -56, -150, 38, 7], [-16, -22, -138, 30, 6], [-4, -140, -100, 46, 7], [14, -110, -74, 30, 5]]
      : [[-40, -124, -112, 58, 10], [40, -124, -68, 58, 10], [-26, -130, -100, 50, 8], [26, -130, -80, 50, 8], [-52, -96, -132, 40, 7], [52, -96, -48, 40, 7], [-58, -64, -122, 34, 6], [58, -64, -58, 34, 6], [-40, -56, -134, 34, 6], [40, -56, -46, 34, 6], [-42, -12, -128, 28, 5], [42, -12, -52, 28, 5], [-10, -156, -96, 40, 7], [10, -156, -84, 40, 7]];
    for (let i = 0; i < list.length; i++) { const e = list[i]; wisp(c, e[0], e[1], e[2] * D + Math.sin(t * 1.9 + i) * 0.09 + (wind || 0), e[3] * (fl || 1), e[4] * (0.5 + 0.5 * (fl || 1)), t, i * 2.3, 0.95); }
  }
  function frontFlames(c, t, side, fl, wind) {
    const list = side ? [[4, -122, -104, 26, 3.6], [8, -62, -96, 24, 3.4], [2, -14, -92, 18, 3]]
      : [[-41, -126, -96, 30, 4.2], [41, -126, -84, 30, 4.2], [-52, -74, -100, 24, 3.4], [52, -74, -80, 24, 3.4], [-57, -38, -94, 18, 2.8], [57, -38, -86, 18, 2.8], [-17, -82, -100, 16, 2.4], [30, -6, -86, 18, 2.6]];
    for (let i = 0; i < list.length; i++) { const e = list[i]; wisp(c, e[0], e[1], e[2] * D + (wind || 0), e[3] * (fl || 1), e[4], t * 1.15, 40 + i * 1.9, 0.82); }
  }

  // ---------- animations des techniques : TOUT le corps bouge (jambes, bassin, buste, tête, deux bras, arme, flammes) ----------
  // act = { n, u } : n = geste, u = avancement 0..1. Chaque geste est une suite d'images clés ; entre deux clés on interpole.
  const ez = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mixn = (a, b, u) => a + (b - a) * u;
  // de face / de dos. dp : bassin qui descend ; jy : saut ; hx : bassin vers le côté de l'arme ; ln : buste penché vers ce côté ;
  // tw : largeur du buste (torsion) ; sq : étirement vertical ; hr, hy : tête ; aw / ao : [écartement, coude, doigts, taille de main] bras de l'arme / autre bras ;
  // fw / fo : [x, y] pied côté arme / autre pied ; wa : angle de l'arme (+ vers l'extérieur) ; op : ouverture ; bl : 0 au dos, 1 en main.
  const F0 = { hx: 0, dp: 0, jy: 0, ln: 0, tw: 1, sq: 1, hr: 0, hy: 0, mo: 0, aw: [0.2, 0.12, 0.3, 1], ao: [0.2, 0.12, 0.3, 1], fw: [26, 0], fo: [26, 0], wa: 0.6, op: 0, bl: 0, fl: 1, sp: 0, gl: 0 };
  // de profil (tourné vers la droite). sx : le corps avance ; ln : buste penché en avant ; ll / lr : [hanche, genou, cheville] jambe avant / arrière ;
  // aw : bras proche [balancement, coude, doigts] ; ao : bras du fond ; wa : angle de l'arme (+ vers l'avant).
  const S0 = { sx: 0, jy: 0, ln: 0, tw: 1, sq: 1, hr: 0, hy: 0, mo: 0, aw: [-0.06, -0.1, 0.25], ao: [0.08, -0.1, 0.3], ll: [6, 3, -3], lr: [-3, 2, 1], wa: -0.23, op: 0, bl: 0, fl: 1, sp: 0, gl: 0 };
  const K = (base, prev, o) => Object.assign({}, base, prev, o);
  function chain(base, list) { const out = []; let prev = {}; for (const [u, o, e] of list) { prev = K(base, prev, o || {}); if (!o) prev = K(base, {}, {}); out.push([u, prev, e || 'io']); } return out; }
  const EASE = { io: ez, in: u => u * u, out: u => 1 - (1 - u) * (1 - u), snap: u => 1 - Math.pow(1 - u, 4), lin: u => u };
  function sample(list, u) {
    let i = 0; while (i < list.length - 2 && u > list[i + 1][0]) i++;
    const a = list[i], b = list[i + 1], e = EASE[b[2]](clamp((u - a[0]) / (b[0] - a[0] || 1), 0, 1)), out = {};
    for (const k in a[1]) { const x = a[1][k], y = b[1][k]; out[k] = Array.isArray(x) ? x.map((v, j) => mixn(v, y[j], e)) : mixn(x, y, e); }
    return out;
  }
  const KF = {};
  // --- Mur de cendres ---
  const F_DRAWN = { hx: -8, dp: 6, ln: -0.17, tw: 1.07, sq: 1.05, hr: -0.14, hy: -5, aw: [2.55, 0.18, 0.75, 1.12], ao: [1.15, 0.35, -0.1, 1.15], fw: [36, 0], fo: [46, 0], wa: 0.45, bl: 1, fl: 1.25 };
  const S_DRAWN = { sx: -8, ln: -0.2, hr: -0.16, hy: -3, aw: [2.85, 0.1, 0.75], ao: [1.5, 0.2, -0.1], ll: [20, 14, -6], lr: [-24, 16, 30], wa: -0.55, bl: 1, fl: 1.25 };
  KF.draw = {                                     // il se ramasse, saisit l'éventail dans son dos puis se redresse d'un coup en le levant
    f: chain(F0, [[0, null], [0.34, { hx: 11, dp: 26, ln: 0.22, tw: 0.84, sq: 0.94, hr: 0.28, hy: 5, aw: [0.34, 0.06, 0.6, 1], ao: [1.35, 0.3, -0.1, 1.2], fw: [40, 0], fo: [36, 0] }, 'out'],
      [0.62, { hx: 4, dp: 18, ln: 0.06, tw: 0.92, aw: [1.55, 0.25, 0.75, 1.12], wa: 0.95, bl: 0.75, hy: 2 }, 'in'], [1, F_DRAWN, 'snap']]),
    s: chain(S0, [[0, null], [0.34, { sx: -4, ln: 0.34, hr: 0.2, hy: 4, aw: [-0.42, -0.08, 0.6], ao: [1.15, -0.3, -0.1], ll: [36, 52, 16], lr: [-20, 40, 26], fl: 1 }, 'out'],
      [0.62, { sx: -2, ln: 0.08, aw: [1.3, -0.2, 0.75], wa: 0.6, bl: 0.75, ll: [28, 34, 6], lr: [-20, 26, 28] }, 'in'], [1, S_DRAWN, 'snap']])
  };
  const F_STANCE = { hx: -6, dp: 24, jy: 0, ln: -0.11, tw: 1.09, sq: 0.97, hr: -0.08, hy: 3, aw: [1.95, 0.28, 0.75, 1.15], ao: [1.3, 0.75, -0.1, 1.25], fw: [46, 0], fo: [52, 0], wa: 0.28, op: 1, bl: 1, fl: 1.35, sp: 1 };
  const S_STANCE = { sx: -4, ln: -0.1, hr: -0.1, hy: 2, aw: [2.35, -0.15, 0.75], ao: [1.3, -0.5, -0.1], ll: [40, 50, 10], lr: [-32, 32, 34], wa: -0.3, op: 1, bl: 1, fl: 1.35, sp: 1 };
  KF.open = {                                     // tour complet sur un pied, réception en position basse, puis les lames s'ouvrent une à une
    f: chain(F0, [[0, F_DRAWN], [0.13, { jy: 16, dp: 0, ln: 0.12, tw: 0.95, sq: 1.04, aw: [1.75, 0.15, 0.75, 1.12], ao: [1.75, 0.1, -0.1, 1.15], fw: [24, 0], fo: [20, -42], wa: 1.55, sp: 0.3 }, 'out'],
      [0.27, { jy: 22, ln: -0.12, aw: [2.35, 0.2, 0.75, 1.12], ao: [1.4, 0.8, -0.1, 1.1], fw: [20, -30], fo: [28, -10], wa: 0.1, sp: 0.75 }, 'lin'],
      [0.36, { jy: 0, dp: 34, ln: 0, tw: 1.14, sq: 0.9, hy: 7, aw: [1.75, 0.2, 0.75, 1.15], ao: [1.0, 1.25, 0.4, 1.1], fw: [50, 0], fo: [50, 0], wa: 0.35, sp: 1, fl: 1.5 }, 'in'],
      [0.48, { dp: 26, sq: 0.98, hy: 2 }, 'out'], [1, F_STANCE, 'io']]),
    s: chain(S0, [[0, S_DRAWN], [0.13, { jy: 16, ln: 0.14, aw: [2.2, -0.2, 0.75], ao: [1.8, -0.1, -0.1], ll: [66, 96, 10], lr: [-6, 8, -20], wa: 0.9, sp: 0.3 }, 'out'],
      [0.27, { jy: 22, ln: -0.12, aw: [2.9, 0.2, 0.75], ll: [44, 80, 6], lr: [-20, 46, 0], wa: -0.6, sp: 0.75 }, 'lin'],
      [0.36, { jy: 0, sx: 2, ln: 0.2, sq: 0.92, aw: [2.0, -0.3, 0.75], ao: [0.9, -1.2, 0.3], ll: [48, 68, 16], lr: [-34, 40, 34], wa: 0.1, sp: 1, fl: 1.5 }, 'in'],
      [0.48, { ln: 0.04, sq: 0.99, ll: [42, 56, 12] }, 'out'], [1, S_STANCE, 'io']])
  };
  const F_FOLLOW = { hx: -20, dp: 36, ln: -0.4, tw: 1.18, sq: 0.95, hr: -0.24, hy: 7, mo: 1.4, aw: [-0.3, 0.95, 0.75, 1.15], ao: [2.15, 0.2, -0.1, 1.3], fw: [30, 0], fo: [58, 0], wa: -2.0, op: 1, bl: 1, fl: 1.7, sp: 1 };
  const S_FOLLOW = { sx: 24, ln: 0.5, hr: 0.14, hy: 5, mo: 1.4, aw: [0.55, -0.25, 0.75], ao: [-1.25, -0.3, -0.1], ll: [54, 64, 10], lr: [-44, 22, 16], wa: 2.05, op: 1, bl: 1, fl: 1.7, sp: 1 };
  KF.sweep = {                                    // armé (poids en arrière, jambe levée), pas en avant qui claque, le corps entier fouette
    f: chain(F0, [[0, F_STANCE], [0.3, { hx: 18, dp: 16, jy: 0, ln: 0.3, tw: 0.78, sq: 1.02, hr: 0.2, hy: 0, aw: [2.8, -0.15, 0.75, 1.1], ao: [1.45, 0.15, -0.2, 1.35], fw: [34, 0], fo: [26, -38], wa: 1.3 }, 'out'],
      [0.56, { hx: -16, dp: 34, ln: -0.3, tw: 1.2, sq: 0.93, hr: -0.14, hy: 8, mo: 1.6, aw: [1.0, 1.15, 0.75, 1.18], ao: [1.85, 0.3, -0.1, 1.3], fw: [30, 0], fo: [58, 0], wa: -0.9, fl: 1.8 }, 'snap'], [1, F_FOLLOW, 'out']]),
    s: chain(S0, [[0, S_STANCE], [0.3, { sx: -18, ln: -0.34, hr: -0.14, aw: [3.5, 0.55, 0.75], ao: [1.55, 0, -0.2], ll: [64, 84, 0], lr: [-4, 22, -16], wa: -1.25 }, 'out'],
      [0.56, { sx: 18, ln: 0.38, hr: 0.1, hy: 4, mo: 1.6, aw: [1.6, -0.2, 0.75], ao: [-0.8, -0.35, -0.1], ll: [50, 58, 8], lr: [-38, 16, 20], wa: 1.2, fl: 1.8 }, 'snap'], [1, S_FOLLOW, 'out']])
  };
  const F_HEAVY = { hx: -10, dp: 40, ln: -0.2, tw: 1.1, sq: 0.95, hr: -0.08, hy: 11, mo: 0.6, aw: [0.8, 0.3, 0.75, 1.12], ao: [0.55, 0.95, 0.4, 1.05], fw: [46, 0], fo: [56, 0], wa: 1.9, op: 1, bl: 1, fl: 0.85, sp: 1 };
  const S_HEAVY = { sx: 14, ln: 0.54, hr: 0.16, hy: 7, mo: 0.6, aw: [0.85, -0.25, 0.75], ao: [0.75, -0.95, 0.4], ll: [58, 80, 18], lr: [-30, 46, 26], wa: 1.8, op: 1, bl: 1, fl: 0.85, sp: 1 };
  KF.hold = { f: chain(F0, [[0, F_FOLLOW], [0.22, F_HEAVY, 'out'], [1, { dp: 32, ln: -0.1, hy: 4, hr: 0, aw: [0.85, 0.3, 0.75, 1.12], mo: 0.2 }]]),
    s: chain(S0, [[0, S_FOLLOW], [0.22, S_HEAVY, 'out'], [1, { ln: 0.38, hy: 3, hr: 0, ll: [52, 66, 14], lr: [-30, 34, 30], mo: 0.2 }]]) };
  KF.stow = {                                     // il se relève, referme en levant l'arme, la glisse dans son dos et rassemble les pieds
    f: chain(F0, [[0, K(F0, F_HEAVY, { dp: 32, ln: -0.1, hy: 4, hr: 0, aw: [0.85, 0.3, 0.75, 1.12], mo: 0.2 })],
      [0.4, { hx: 2, dp: 4, ln: 0.08, tw: 1, sq: 1.06, hr: 0.05, hy: -5, mo: 0, aw: [2.6, 0.2, 0.75, 1.1], ao: [0.9, 0.3, 0.1, 1.1], fw: [34, 0], fo: [34, 0], wa: 0.45, op: 0, fl: 1.1 }, 'io'],
      [0.7, { hx: 8, dp: 14, ln: 0.14, tw: 0.9, sq: 0.98, hr: 0.2, hy: 3, aw: [0.34, 0.06, 0.6, 1], wa: 0.7, bl: 0.1, ao: [0.6, 0.3, 0.3, 1] }], [0.82, { bl: 0 }, 'lin'], [1, null, 'io']]),
    s: chain(S0, [[0, K(S0, S_HEAVY, { ln: 0.38, hy: 3, hr: 0, ll: [52, 66, 14], lr: [-30, 34, 30], mo: 0.2 })],
      [0.4, { sx: -4, ln: -0.14, hr: -0.1, hy: -4, mo: 0, aw: [2.75, 0, 0.75], ao: [0.9, -0.3, 0.1], ll: [16, 14, -2], lr: [-16, 10, 18], wa: -0.5, op: 0, fl: 1.1 }, 'io'],
      [0.7, { sx: -2, ln: 0.2, hr: 0.16, hy: 3, aw: [-0.42, -0.08, 0.6], ll: [18, 28, 8], lr: [-12, 24, 18], wa: -0.1, bl: 0.1 }], [0.82, { bl: 0 }, 'lin'], [1, null, 'io']])
  };
  // --- Tourbillon blanc ---
  const F_THRUST = { hx: -12, dp: 30, ln: -0.17, tw: 1.17, sq: 0.95, hr: -0.1, hy: 5, mo: 1, aw: [1.15, 0.2, 0.3, 1.1], ao: [1.45, -0.06, -0.25, 1.75], fw: [34, 0], fo: [56, 0], fl: 1.35, gl: 1 };
  const S_THRUST = { sx: 18, ln: 0.3, hr: 0.04, hy: 3, mo: 1, aw: [1.62, 0.03, -0.2], ao: [-1.0, -0.35, 0.3], ll: [50, 58, 6], lr: [-38, 14, 22], fl: 1.35, gl: 1 };
  KF.cast = {                                     // il ramène la main à la poitrine en se tassant, puis fente et bras projeté
    f: chain(F0, [[0, null], [0.52, { hx: 12, dp: 28, ln: 0.24, tw: 0.8, sq: 0.95, hr: 0.16, hy: 6, aw: [0.9, 0.9, 0.5, 1], ao: [0.85, 2.3, 0.6, 1.15], fw: [42, 0], fo: [32, 0], gl: 0.5 }, 'out'], [1, F_THRUST, 'snap']]),
    s: chain(S0, [[0, null], [0.52, { sx: -12, ln: -0.24, hr: -0.06, hy: 3, aw: [-0.7, -2.3, 0.6], ao: [1.2, -0.4, -0.1], ll: [22, 40, 18], lr: [-24, 42, 30], gl: 0.5 }, 'out'], [1, S_THRUST, 'snap']])
  };
  // posture tenue tant que la tornade dure : jambes très écartées, bassin bas, bras tendu vers la cible, la main tourne
  const F_GRIP = { hx: -10, dp: 44, ln: -0.16, tw: 1.14, sq: 0.95, hr: -0.1, hy: 9, mo: 1.2, aw: [0.8, 1.55, 0.6, 1.05], ao: [1.78, -0.02, -0.3, 1.85], fw: [62, 0], fo: [70, 0], fl: 1.7, gl: 1 };
  const S_GRIP = { sx: 14, ln: 0.24, hr: -0.08, hy: 7, mo: 1.2, aw: [1.8, 0.1, -0.25], ao: [-0.85, -1.7, 0.6], ll: [66, 76, 8], lr: [-48, 12, 30], fl: 1.7, gl: 1 };
  KF.lift = {                                     // il arrache le feu du sol : la paume monte, puis il retombe d'un coup en position basse, jambes écartées
    f: chain(F0, [[0, F_THRUST], [0.42, { hx: 2, dp: 12, ln: 0.1, tw: 1.02, sq: 1.08, hr: 0.04, hy: -9, mo: 1.8, aw: [0.85, 0.35, -0.1, 1.15], ao: [2.6, 0.1, -0.35, 1.6], fw: [52, 0], fo: [58, 0], fl: 1.9 }, 'out'], [0.62, { fl: 1.7 }], [1, F_GRIP, 'snap']]),
    s: chain(S0, [[0, S_THRUST], [0.42, { sx: 4, ln: -0.24, hr: -0.24, hy: -5, mo: 1.8, aw: [2.75, 0.12, -0.3], ao: [-0.8, -0.4, -0.1], ll: [40, 36, 0], lr: [-30, 14, 20], fl: 1.9 }, 'out'], [0.62, { fl: 1.7 }], [1, S_GRIP, 'snap']])
  };
  KF.grip = { f: chain(F0, [[0, F_GRIP], [1, {}]]), s: chain(S0, [[0, S_GRIP], [1, {}]]) };
  KF.loose = { f: chain(F0, [[0, F_GRIP], [0.35, { dp: 24, ln: -0.04, hy: 2, mo: 0.3, aw: [0.6, 0.5, 0.4, 1], ao: [0.9, 0.4, 0.2, 1.2], fw: [44, 0], fo: [48, 0], gl: 0.2, fl: 1.2 }, 'out'], [1, null]]),
    s: chain(S0, [[0, S_GRIP], [0.35, { sx: 6, ln: 0.14, hy: 3, mo: 0.3, aw: [0.9, -0.3, 0.2], ao: [-0.4, -0.7, 0.4], ll: [36, 40, 4], lr: [-28, 18, 22], gl: 0.2, fl: 1.2 }, 'out'], [1, null]]) };
  // --- Phalènes ardentes ---
  const F_BURST = { dp: 36, ln: 0, tw: 1.08, sq: 0.9, hy: 12, mo: 3.2, aw: [1.6, 0.25, -0.2, 1.3], ao: [1.6, 0.25, -0.2, 1.3], fw: [50, 0], fo: [50, 0], fl: 1.7 };
  const S_BURST = { sx: 16, ln: 0.44, hr: 0.2, hy: 7, mo: 3.2, aw: [-1.35, -0.3, -0.1], ao: [-1.55, -0.2, -0.1], ll: [48, 60, 10], lr: [-32, 32, 30], fl: 1.7 };
  KF.spit = {                                     // grande inspiration (il se cambre), puis il se jette en avant pour cracher
    f: chain(F0, [[0, null], [0.36, { dp: 20, ln: 0, tw: 1.14, sq: 1.11, hy: -12, mo: 0.7, aw: [0.85, 1.75, 0.6, 1], ao: [0.85, 1.75, 0.6, 1], fw: [38, 0], fo: [38, 0], fl: 1.2 }, 'out'],
      [0.48, F_BURST, 'snap'], [0.8, { dp: 31, hy: 9, mo: 2.6 }], [1, null]]),
    s: chain(S0, [[0, null], [0.36, { sx: -12, ln: -0.4, hr: -0.5, hy: -5, mo: 0.7, aw: [-0.5, -1.7, 0.6], ao: [-0.9, -0.8, 0.6], ll: [24, 34, 8], lr: [-18, 32, 26], fl: 1.2 }, 'out'],
      [0.48, S_BURST, 'snap'], [0.8, { sx: 13, ln: 0.36, mo: 2.6 }], [1, null]])
  };
  // --- à terre : il tombe à genoux, puis se relève ---
  const F_KNEEL = { dp: 56, ln: 0.09, tw: 1.02, sq: 0.93, hr: 0.3, hy: 19, mo: 0.8, aw: [0.34, 0.1, 0.55, 1], ao: [0.24, -0.05, 0.55, 1], fw: [36, 0], fo: [38, 0], fl: 0.4 };
  const S_KNEEL = { sx: 0, ln: 0.42, hr: 0.45, hy: 9, mo: 0.8, aw: [0.55, -0.05, 0.55], ao: [0.35, -0.05, 0.55], ll: [86, 90, 4], lr: [4, 96, -10], fl: 0.4 };
  KF.fall = { f: chain(F0, [[0, null], [0.2, F_KNEEL, 'in'], [0.76, { hy: 21 }], [1, null]]), s: chain(S0, [[0, null], [0.2, S_KNEEL, 'in'], [0.76, { hy: 11 }], [1, null]]) };

  // pose complète à l'instant donné. view : vue demandée ('f','s','b'). Le tour sur lui-même (sp) fait défiler les vues.
  function poseAt(a, view) {
    const k = KF[a.n]; if (!k) return null;
    const u = clamp(a.u || 0, 0, 1); let v = view, mir = 1, pinch = 1;
    if (a.n === 'open') {
      const sp = sample(k[view === 's' ? 's' : 'f'], u).sp;
      if (sp > 0.001 && sp < 0.999) {
        const seq = view === 's' ? [['s', 1], ['b', 1], ['s', -1], ['f', 1], ['s', 1]] : view === 'b' ? [['b', 1], ['s', -1], ['f', 1], ['s', 1], ['b', 1]] : [['f', 1], ['s', 1], ['b', 1], ['s', -1], ['f', 1]];
        const x = sp * 4, i = Math.min(4, Math.round(x)); v = seq[i][0]; mir = seq[i][1];
        pinch = 1 - 0.3 * Math.pow(Math.abs(x - i) * 2, 2);                     // le corps s'amincit entre deux vues
      }
    }
    const P = sample(k[v === 's' ? 's' : 'f'], u);
    if (a.n === 'open') {                                                     // les lames s'ouvrent une à une : petit à-coup de tout le corps à chaque claquement
      const o = clamp((u - 0.42) / 0.54, 0, 1), x = o * 8, st = Math.floor(x), f = x - st;
      P.op = o >= 1 ? 1 : (st + ez(f * 1.8)) / 8;
      if (o > 0 && o < 1) { const pulse = Math.sin(Math.min(1, f * 2.2) * Math.PI); if (v === 's') { P.ln -= 0.05 * pulse; P.ll = [P.ll[0], P.ll[1] + 7 * pulse, P.ll[2]]; P.lr = [P.lr[0], P.lr[1] + 7 * pulse, P.lr[2]]; } else { P.dp += 6 * pulse; P.ln -= 0.03 * pulse; } P.hy += 4 * pulse; }
    }
    if (a.n === 'grip') {                                                     // il pétrit la tornade : le poids passe d'un appui à l'autre, la main décrit un cercle
      const c1 = Math.sin(u * TAU), c2 = Math.cos(u * TAU);
      if (v === 's') { P.aw = [P.aw[0] + 0.2 * c1, P.aw[1] + 0.3 * c2, P.aw[2]]; P.ln += 0.06 * c1; P.sx += 5 * c1; P.hy += 2.5 * c2; P.ll = [P.ll[0] + 3 * c1, P.ll[1] + 8 * c1, P.ll[2]]; }
      else { P.ao = [P.ao[0] + 0.2 * c1, P.ao[1] + 0.28 * c2, P.ao[2], P.ao[3]]; P.hx += 9 * c1; P.dp += 4 * c2; P.ln += 0.05 * c1; P.hy += 2.5 * c2; }
      P.fl += 0.18 * Math.sin(u * TAU * 3);
    }
    if (a.n === 'hold') { const br = Math.sin(u * TAU * 3) * ez(u * 3); if (v === 's') { P.ln += 0.035 * br; P.hy += 2 * br; } else { P.dp += 3 * br; P.hy += 2.5 * br; P.tw += 0.025 * br; } }   // il souffle
    return { n: a.n, u: u, view: v, mir: mir, pinch: pinch, P: P };
  }
  // place de l'arme (pivot, angle, taille, ouverture) dans le repère du buste
  function wpOf(q) {
    const P = q.P, side = q.view === 's', w = q.view === 'b' ? 1 : -1; if (P.bl <= 0.001 && P.op <= 0.001) return null;
    const a = P.aw, B = BACK[q.view], e = ez(P.bl);
    const hx = side ? -3 + Math.sin(a[0]) * 47 + Math.sin(a[0] - a[1]) * 55 : w * (33 + Math.sin(a[0]) * 47 + Math.sin(a[0] - a[1]) * 55), hy = -121 + Math.cos(a[0]) * 47 + Math.cos(a[0] - a[1]) * 55;
    const tgt = side ? P.wa : w * P.wa, spinW = q.n === 'open' ? (side ? 1 : -w) * ez(clamp(q.u / 0.36, 0, 1)) * TAU * 2 : 0;   // l'éventail tournoie pendant le tour
    const r = { x: mixn(B.x, hx, e), y: mixn(B.y, hy, e), ang: mixn(B.ang, tgt, e) + spinW, k: mixn(0.72, 0.93, e), open: P.op };
    if (P.op > 0.02) {                                                          // ouvert, l'éventail ne traverse pas le sol : son angle est limité
      const F = frame(q), piv = toBody(F, r.x, r.y), world = Math.atan2(Math.sin(r.ang + F.rot), Math.cos(r.ang + F.rot));
      const max = Math.max(0.2, Math.acos(clamp(-(58 - piv[1]) / (200 * r.k), -1, 1)) - 78 * D * P.op);
      if (Math.abs(world) > max) r.ang += (Math.sign(world) * max - world) * clamp(P.op * 2.5, 0, 1);
    }
    return r;
  }
  const BACK = { f: { x: -50, y: -54, ang: 42 * D }, b: { x: 42, y: -54, ang: -36 * D }, s: { x: -27, y: -60, ang: -13 * D } };
  // transformation du buste : repère du buste -> repère du personnage
  function frame(q) {
    const P = q.P, w = q.view === 'b' ? 1 : -1;
    if (q.view === 's') { const gl = { h: P.ll[0], k: P.ll[1], d: P.ll[2] }, gr = { h: P.lr[0], k: P.lr[1], d: P.lr[2] }, bob = hipHeight(gl, gr) + 62; return { tx: P.sx, ty: bob - P.jy, rot: P.ln, sx: 1, sy: P.sq, oy: -66, gl: gl, gr: gr, bob: bob, w: w }; }
    return { tx: w * P.hx, ty: P.dp - P.jy, rot: w * P.ln, sx: P.tw, sy: P.sq, oy: -76, w: w };
  }
  function toBody(F, x, y) { let X = x * F.sx, Y = (y - F.oy) * F.sy; const c = Math.cos(F.rot), s = Math.sin(F.rot); return [F.tx + X * c - Y * s, F.ty + F.oy + X * s + Y * c]; }
  // points réels de l'arme (repère du personnage, sol à y = 44) : sert aux zones que les coups peuvent toucher
  FX.cendrarWeapon = function (a, view) {
    const q = a && a.n ? poseAt(a, view) : null; if (!q) return null; const wp = wpOf(q); if (!wp) return null; const F = frame(q);
    const pts = [[0, 135, 27], [0, 58, 23]]; if (wp.open > 0.4) pts.push([-0.95, 122, 25], [0.95, 122, 25]);
    return pts.map(([da, d, r]) => { const p = toBody(F, wp.x + Math.sin(wp.ang + da) * d * wp.k, wp.y - Math.cos(wp.ang + da) * d * wp.k); return [p[0] * q.mir * q.pinch, p[1], r]; });
  };

  // jambe de face ou de dos à partir de la hanche et du pied : le genou plie et s'écarte
  function legPose(c, s, F, foot_, view) {
    const hip = toBody(F, s * 13, -72), ax = s * foot_[0], ay = 27 + foot_[1];
    const H = [hip[0], hip[1]], A = [ax, ay], dx = A[0] - H[0], dy = A[1] - H[1], d = Math.hypot(dx, dy) || 1, L2 = 50;
    const half = Math.min(d / 2, L2), bend = Math.sqrt(Math.max(0, L2 * L2 - half * half));
    const Kn = [(H[0] + A[0]) / 2 + s * bend * 0.8, (H[1] + A[1]) / 2 - (foot_[1] < -6 ? bend * 0.35 : 0)];
    const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
    const u1 = unit(H, Kn), u2 = unit(Kn, A), out = u => [u[1] * s, -u[0] * s], n1 = out(u1), n2 = out(u2), nm = unit([0, 0], [n1[0] + n2[0], n1[1] + n2[1]]);
    const at = (p, n, w) => [p[0] + n[0] * w, p[1] + n[1] * w], mid = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    // pied : sous la jambe, tourné vers l'extérieur quand la position est large ; pointe basse quand il est levé
    c.save(); c.translate(A[0], A[1]); c.scale(s, 1); c.rotate(foot_[1] < -6 ? 0.35 : -clamp((foot_[0] - 26) / 110, -0.1, 0.22)); foot(c, view); c.restore();
    const pts = [[H[0] - s * 2, H[1] - 16], at(H, n1, 16), at(mid(H, Kn, 0.55), n1, 20), at(Kn, nm, 17), at(mid(Kn, A, 0.4), n2, 17), at(mid(Kn, A, 0.92), n2, 9),
      at(mid(Kn, A, 0.92), n2, -9), at(mid(Kn, A, 0.4), n2, -13), at(Kn, nm, -12), at(mid(H, Kn, 0.55), n1, -15), [H[0] - s * 16, H[1] + 2], [H[0] - s * 13, H[1] - 14]];
    FX.smooth(c, pts); c.fillStyle = CLOTH(c); c.fill(); c.strokeStyle = '#050406'; c.lineWidth = 1.4; c.stroke();
    c.save(); FX.smooth(c, pts); c.clip(); c.lineCap = 'round';
    const curve = (a, m, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.stroke(); };
    const hi = 0.3 + Math.min(0.55, bend / 60);
    curve(at(mid(H, Kn, 0.2), n1, 8), at(mid(H, Kn, 0.7), n1, 14), at(Kn, nm, 8), 'rgba(196,186,214,' + hi + ')', 3);
    curve(at(mid(H, Kn, 0.85), n1, -4), at(Kn, nm, 11), at(mid(Kn, A, 0.2), n2, 1), 'rgba(196,186,214,' + hi * 0.7 + ')', 2.2);
    curve(at(Kn, nm, -11), at(Kn, nm, -2), at(mid(Kn, A, 0.14), n2, 6), '#000', 2.4);
    curve(at(mid(H, Kn, 0.15), n1, -8), at(mid(H, Kn, 0.5), n1, -4), at(mid(H, Kn, 0.85), n1, -9), 'rgba(155,145,170,.24)', 1.8);
    c.restore();
    c.save(); c.translate(A[0], A[1]); c.rotate(Math.atan2(u2[1], u2[0]) - Math.PI / 2);
    S(c, 'M -11 -13 L 11 -14 L 10 -3 L 6 -7 L 2 -1 L -2 -7 L -7 -3 L -11 -8 Z', '#141117', '#050406', 0.9);
    c.restore();
  }
  // traînée blanche laissée par l'éventail pendant le grand coup
  function smear(c, a, view) {
    if (a.n !== 'sweep' || a.u < 0.34 || a.u > 0.82) return;
    const pts = [];                                                            // trajet récent du bout de l'éventail, repère du personnage
    for (let i = 0; i <= 8; i++) {
      const q = poseAt({ n: 'sweep', u: Math.max(0.3, a.u - i * 0.022) }, view), wp = wpOf(q); if (!wp) return; const F = frame(q);
      const at = d => toBody(F, wp.x + Math.sin(wp.ang) * d * wp.k, wp.y - Math.cos(wp.ang) * d * wp.k);
      pts.push([at(196), at(112)]);
    }
    for (let i = 0; i < 8; i++) {
      const A = pts[i], B = pts[i + 1];
      c.fillStyle = 'rgba(255,246,232,' + 0.3 * Math.pow(1 - i / 8, 1.6) + ')'; c.beginPath();
      c.moveTo(A[0][0], A[0][1]); c.lineTo(B[0][0], B[0][1]); c.lineTo(B[1][0], B[1][1]); c.lineTo(A[1][0], A[1][1]); c.closePath(); c.fill();
    }
  }
  // dessin d'une technique
  function posed(c, o) {
    const t = o.t || 0, q = poseAt(o.act, o.view || 'f'); if (!q) return;
    const P = q.P, view = q.view, side = view === 's', F = frame(q), wp = wpOf(q), w = F.w, br = Math.sin(t * 2.1);
    const torso = fn => { c.save(); c.translate(F.tx, F.ty); c.translate(0, F.oy); c.rotate(F.rot); c.scale(F.sx, F.sy); c.translate(0, -F.oy); fn(); c.restore(); };
    const heldFan = () => { if (!wp) return; c.save(); c.translate(wp.x, wp.y); c.rotate(wp.ang); c.scale(wp.k, wp.k); cineraire(c, t, wp.open); c.restore(); };
    const stowed = !wp, wind = side ? -F.rot * 0.9 - (P.sx > 8 ? 0.35 : 0) : -F.rot * 1.2, flare = P.fl;
    c.save(); c.scale(q.mir * q.pinch, 1);
    c.fillStyle = 'rgba(0,0,0,' + (FX.cendrarNoW ? 0 : 0.38 * (1 - P.jy / 60)) + ')'; c.beginPath(); c.ellipse(side ? 4 + P.sx : F.tx * 0.6, 45, (side ? 42 : 52) + (side ? 14 : P.tw * 8), 9, 0, 0, TAU); c.fill();
    if (!FX.cendrarNoW) aura(c, F.tx, -70 + F.ty * 0.6, 92 * (0.85 + 0.15 * flare), 130 * (0.85 + 0.15 * flare), 0.17 * flare + 0.02 * br);
    torso(() => { backFlames(c, t, side, flare, wind); });
    smear(c, o.act, view);
    if (side) {
      const armAt = a => { c.translate(0, -121); c.rotate(-a); c.translate(0, 121); };
      const fanBehind = wp && wp.open > 0.15;                                   // ouvert, il passe derrière le corps pour le laisser voir
      if (fanBehind) torso(heldFan);
      torso(() => { c.save(); c.translate(8, 0); c.scale(0.92, 0.95); c.translate(0, -6); armAt(P.ao[0]); c.translate(-2, 0); FAR = 1; armSide(c, { eb: P.ao[1], curl: P.ao[2] }); FAR = 0; c.restore(); });
      c.save(); c.translate(P.sx, -P.jy); legSide(c, F.gl, true, F.bob); c.restore();
      if (stowed) torso(() => backFan(c, t, 's'));
      c.save(); c.translate(P.sx, -P.jy); legSide(c, F.gr, false, F.bob); c.restore();
      torso(() => {
        torsoSide(c); sash(c, 's', t);
        neck(c); c.save(); c.translate(5, -158 + P.hy); c.rotate(P.hr); c.scale(1.2, 1.2); headSide(c, t, P.mo); c.restore();
        if (!fanBehind) heldFan();
        armAt(P.aw[0]); armSide(c, { eb: P.aw[1], curl: P.aw[2] });
      });
      if (P.gl > 0.05) torso(() => handGlow(c, -3 + Math.sin(P.aw[0]) * 47 + Math.sin(P.aw[0] - P.aw[1]) * 60, -121 + Math.cos(P.aw[0]) * 47 + Math.cos(P.aw[0] - P.aw[1]) * 60, t, P.gl));
    } else {
      const armP = a => ({ sa: a[0], eb: a[1], curl: a[2], hs: a[3] });
      if (view === 'f') torso(() => { if (stowed) backFan(c, t, 'f'); else heldFan(); });
      else if (wp) torso(heldFan);
      const lw = w, footFor = s => s === lw ? P.fw : P.fo;
      const order = footFor(-1)[1] > footFor(1)[1] ? [1, -1] : [-1, 1];
      for (const s of order) legPose(c, s, F, footFor(s), view);
      torso(() => {
        // entrejambe : relie les deux cuisses quel que soit l'écart
        S(c, 'M -27 -82 L 27 -82 C 26 -68 14 -62 6 -52 L 0 -46 L -6 -52 C -14 -62 -26 -68 -27 -82 Z', CLOTH(c), null);
        if (view === 'f') { S(c, 'M -9 -78 L 9 -78 C 11 -58 8 -42 11 -26 L 7 -29 L 9 -10 L 3 -20 L 1 -2 L -3 -18 L -8 -6 L -7 -27 L -11 -22 C -8 -42 -12 -60 -9 -78 Z', CLOTH(c), '#050406', 1.2); L(c, 'M -2 -72 C -4 -52 0 -38 -2 -24', 'rgba(155,145,170,.3)', 1.8); }
        else L(c, 'M 0 -74 C -2 -58 1 -48 0 -40', '#000', 2.4);
        hipCloth(c, -1, t); hipCloth(c, 1, t);
        neck(c);
        if (view === 'f') { torsoFront(c, t); emblem(c, t); } else torsoBack(c);
        sash(c, view, t);
        c.save(); c.translate(0, -150); c.rotate(w * P.hr); c.translate(0, -6 + P.hy); if (view === 'f') { c.save(); c.translate(0, 156); collar(c, t); c.restore(); c.scale(1.22, 1.22); headFront(c, t, P.mo); } else { c.scale(1.22, 1.22); headBack(c, t); } c.restore();
        for (const s of [-1, 1]) arm(c, s, armP(s === w ? P.aw : P.ao), t);
        if (view === 'b' && stowed) backFan(c, t, 'b');
        if (P.gl > 0.05) { const a = P.ao, s = -w; handGlow(c, s * (33 + Math.sin(a[0]) * 47 + Math.sin(a[0] - a[1]) * 60), -121 + Math.cos(a[0]) * 47 + Math.cos(a[0] - a[1]) * 60, t, P.gl); }
      });
    }
    torso(() => { frontFlames(c, t, side, flare, wind); });
    c.restore();
  }
  FX.cendrarPose = poseAt;
  // flamme blanche au creux de la main tendue
  function handGlow(c, x, y, t, k) { c.save(); c.globalAlpha *= k; aura(c, x, y, 26, 26, 0.8); wisp(c, x, y + 3, -Math.PI / 2, 30, 6, t * 1.4, 7.7, 1); c.restore(); }

  // ---------- assemblage. view : 'f' face, 's' profil (vers la droite), 'b' dos. Origine = position du combattant, sol à y = 44 ----------
  FX.cendrar = function (c, o) {
    const t = o.t || 0, view = o.view || 'f', mv = !!o.moving, br = Math.sin(t * 2.1);
    if (o.act && o.act.n) { posed(c, o); return; }                                  // technique : tout le corps suit une animation
    const mouth = o.mouth;
    const ph = mod1(o.walk != null ? o.walk : t * 0.95);                             // phase du pas (0..1) ; en jeu, à lier à la distance parcourue
    c.save();
    c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(view === 's' ? 4 : 0, 45, view === 's' ? 40 : 50, 9, 0, 0, TAU); c.fill();
    aura(c, 0, -70, 92, 130, 0.17 + 0.03 * br);
    backFlames(c, t, view === 's');
    const bob = mv ? hipHeight(gait(ph), gait(ph + 0.5)) + 62 : br * 1.1;            // le corps monte sur la jambe d'appui, redescend au double appui
    if (view === 's') {
      const gN = mv ? gait(ph) : { h: -3, k: 2, d: 0 }, gF = mv ? gait(ph + 0.5) : { h: 6, k: 3, d: 0 };
      const swing = g => -(g.h - 8) * Math.PI / 180 * 1.4 - 0.05;                  // bras souple, à l'opposé de la cuisse du même côté
      const aN = mv ? swing(gN) : -0.06, aF = mv ? swing(gF) : 0.08;           // le bras part à l'opposé du pied du même côté
      const armAt = a => { c.translate(0, -121); c.rotate(-a); c.translate(0, 121); }, elbow = a => -(0.1 + 0.55 * Math.max(0, a));
      c.save(); c.translate(8, bob); c.scale(0.92, 0.95); c.translate(0, -6); armAt(aF); c.translate(-2, 0); FAR = 1; armSide(c, { eb: elbow(aF), curl: 0.3 }); FAR = 0; c.restore();
      legSide(c, gF, true, bob);
      backFan(c, t, 's');
      legSide(c, gN, false, bob);
      c.save(); c.translate(0, bob);
      if (mv) { c.translate(0, -70); c.rotate(0.02); c.translate(0, 70); }          // buste droit, à peine porté vers l'avant
      torsoSide(c); sash(c, 's', t);
      neck(c); c.save(); c.translate(5, -158); c.scale(1.2, 1.2); headSide(c, t, mouth); c.restore();
      armAt(aN); armSide(c, { eb: elbow(aN), curl: 0.24 + 0.05 * br });
      c.restore();
    } else {
      const g = {}; for (const s of [-1, 1]) g[s] = mv ? gait(ph + (s > 0 ? 0.5 : 0)) : STILL;
      const sway = mv ? Math.sin(ph * TAU) * 2.2 : 0;
      const arms = {}; for (const s of [-1, 1]) {
        const a = mv ? -g[s].x : 0, f = Math.max(0, a), b = Math.max(0, -a);        // a > 0 : le bras est en avant (opposé au pied du même côté)
        const near = view === 'f' ? f : b, deep = view === 'f' ? b : f;            // vers nous / à l'opposé de nous
        arms[s] = { a: a, pose: { sa: 0.2 + 0.025 * br - 0.07 * f + 0.05 * b, eb: 0.12 + 0.2 * f - 0.08 * b, curl: 0.3 + 0.08 * Math.sin(t * 2.6 + s), hs: 1 + 0.3 * near - 0.14 * deep }, deep: deep, kx: 1 + 0.12 * near - 0.06 * deep, ky: 1 - 0.15 * near + 0.03 * deep, dy: 4 * near - 4 * deep };
      }
      const drawArm = s => { const q = arms[s]; c.save(); c.translate(s * 33, -121 + q.dy); c.scale(q.kx, q.ky); c.translate(-s * 33, 121); FAR = 0.85 * q.deep; arm(c, s, q.pose, t); FAR = 0; c.restore(); };
      const behind = s => mv && (view === 'f' ? arms[s].a < -0.25 : arms[s].a > 0.25);   // le bras le plus loin de nous passe derrière le buste
      if (view === 'f') { c.save(); c.translate(sway, bob); backFan(c, t, 'f'); c.restore(); }
      for (const s of (g[-1].lift > g[1].lift ? [1, -1] : [-1, 1])) legFront(c, s, g[s], view, bob);
      c.save(); c.translate(sway, bob);
      for (const s of [-1, 1]) if (behind(s)) drawArm(s);
      if (view === 'f') { c.save(); c.translate(0, -78); c.transform(1, 0, -sway * 0.03, 1, 0, 0); c.translate(0, 78); S(c, 'M -9 -78 L 9 -78 C 11 -58 8 -42 11 -26 L 7 -29 L 9 -10 L 3 -20 L 1 -2 L -3 -18 L -8 -6 L -7 -27 L -11 -22 C -8 -42 -12 -60 -9 -78 Z', CLOTH(c), '#050406', 1.2); L(c, 'M -2 -72 C -4 -52 0 -38 -2 -24', 'rgba(155,145,170,.3)', 1.8); c.restore(); }
      else L(c, 'M 0 -74 C -2 -58 1 -48 0 -36', '#000', 2.4);
      hipCloth(c, -1, t); hipCloth(c, 1, t);
      neck(c);
      if (view === 'f') { torsoFront(c, t); emblem(c, t); } else torsoBack(c);
      sash(c, view, t);
      if (view === 'f') { collar(c, t); c.save(); c.translate(0, -156); c.scale(1.22, 1.22); headFront(c, t, mouth); c.restore(); }
      else { c.save(); c.translate(0, -156); c.scale(1.22, 1.22); headBack(c, t); c.restore(); }
      for (const s of [-1, 1]) if (!behind(s)) drawArm(s);
      if (view === 'b') backFan(c, t, 'b');
      c.restore();
    }
    c.save(); c.translate(0, bob); frontFlames(c, t, view === 's'); c.restore();
    c.restore();
  };
  // ---------- profil ----------
  function torsoSide(c) {
    skin(c, 'M -13 -130 C 0 -136 18 -128 21 -114 C 23 -104 16 -98 15 -84 C 6 -79 -6 -80 -12 -84 C -12 -96 -20 -108 -18 -118 C -17 -124 -16 -128 -13 -130 Z', 1.4);
    skin(c, 'M 2 -122 C 14 -124 22 -116 20 -108 C 16 -101 6 -100 1 -105 Z', 0.9); shade(c, 'M 2 -103 C 8 -99 17 -101 20 -108 C 19 -98 8 -95 2 -101 Z', 0.3);
    for (let i = 0; i < 3; i++) skin(c, 'M 5 ' + (-98 + i * 5.2) + ' C 9 ' + (-100 + i * 5.2) + ' 15 ' + (-99 + i * 5.2) + ' 15 ' + (-96 + i * 5.2) + ' L 6 ' + (-93.6 + i * 5.2) + ' Z', 0.6);
    shade(c, 'M -13 -130 C -18 -118 -12 -96 -12 -84 L -5 -82 C -6 -98 -12 -112 -13 -130 Z', 0.3);
    sign(c, 'M -10 -118 C -2 -114 -8 -106 0 -102 C -5 -100 -3 -95 1 -93', 2.4); sign(c, 'M -13 -108 C -9 -104 -11 -99 -6 -96', 1.6);
  }
  function armSide(c, a) {
    c.save(); c.translate(-3, -121);
    limb(c, ['M -9 -5 C -1 -13 13 -8 13 8 C 12 20 10 32 9 49 L -4 49 C -5 36 -11 22 -11 8 Z']);
    L(c, 'M -9 8 C -1 20 8 18 12 8', 'rgba(120,104,110,.55)', 0.9); L(c, 'M 5 22 C 8 30 7 38 4 44', 'rgba(120,104,110,.45)', 0.9);
    sign(c, 'M -5 -2 C 4 -4 9 4 6 13', 2.4); sign(c, 'M 0 22 C 6 26 4 30 0 33 C 6 33 7 38 4 43', 2);
    c.translate(3, 46); c.rotate(a.eb);
    S(c, 'M -4 -6 L -18 -14 L -11 -2 L -21 1 L -8 5 L -12 12 L -2 9 Z', '#1b161d', '#000', 0.9);
    limb(c, ['M -7 -5 C 0 -10 11 -4 10.5 8 C 10.5 20 7.5 30 7 44 L -3.5 44 C -5 30 -10 15 -7 -5 Z']);
    S(c, 'M -7 8 L -15 14 L -9 17 L -15 25 L -7 26 L -8 33 L -3 30 C -5 22 -7 15 -7 8 Z', '#1b161d', '#000', 0.8);
    sign(c, 'M 2 4 C -2 12 5 16 2 24', 2);
    for (let i = 0; i < 4; i++) { const y = 29 + i * 3.9; S(c, 'M -5 ' + y + ' L 8 ' + (y - 2) + ' L 7.8 ' + (y + 2.2) + ' L -4.8 ' + (y + 4.2) + ' Z', i % 2 ? '#2f2832' : '#17131a', '#000', 0.6); }
    c.translate(1, 45); hand(c, -1, a.curl);
    c.restore();
  }
  // jambe de profil : deux segments (cuisse, tibia), le genou plie vers l'avant
  const TH = 45, SH = 45, SOLE = [[-7, 15], [16, 16], [21, 11]];
  function legSideGeo(g, hx, hy) {
    const R = Math.PI / 180, th = g.h * R, sh = (g.h - g.k) * R, r = -sh - g.d * R;
    const k = [hx + Math.sin(th) * TH, hy + Math.cos(th) * TH], a = [k[0] + Math.sin(sh) * SH, k[1] + Math.cos(sh) * SH];
    let low = -1e9; for (const [x, y] of SOLE) low = Math.max(low, a[1] + x * Math.sin(r) + y * Math.cos(r));
    return { h: [hx, hy], k: k, a: a, bend: g.k * R, roll: r, low: low };
  }
  // hauteur du bassin : le pied le plus bas touche le sol (la jambe d'appui porte le corps, presque droite)
  function hipHeight(g1, g2) { return 44 - Math.max(legSideGeo(g1, 0, 0).low, legSideGeo(g2, 0, 0).low); }
  FX.cendrarLegGeo = legSideGeo; FX.cendrarHip = hipHeight;
  function legSide(c, g, far, bob) {
    const q = legSideGeo(g, far ? 4 : -2, -62 + bob), H = q.h, K = q.k, A = q.a;
    const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
    const u1 = unit(H, K), u2 = unit(K, A), n1 = [u1[1], -u1[0]], n2 = [u2[1], -u2[0]], nm = unit([0, 0], [n1[0] + n2[0], n1[1] + n2[1]]);
    const P_ = (p, n, w) => [p[0] + n[0] * w * 0.82, p[1] + n[1] * w * 0.82], mid = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    c.save(); c.translate(A[0], A[1]); c.rotate(q.roll); FAR = far ? 1 : 0; foot(c, 's'); FAR = 0; c.restore();
    const pts = [[H[0] + 13, H[1] - 22], P_(H, n1, 17), P_(mid(H, K, 0.55), n1, 16), P_(K, nm, 11.5), P_(mid(K, A, 0.45), n2, 11), P_(mid(K, A, 0.93), n2, 8),
      P_(mid(K, A, 0.93), n2, -9), P_(mid(K, A, 0.45), n2, -15), P_(K, nm, -10), P_(mid(H, K, 0.55), n1, -17), P_(H, n1, -17), [H[0] - 12, H[1] - 22]];
    FX.smooth(c, pts); c.fillStyle = CLOTH(c); c.fill(); c.strokeStyle = '#050406'; c.lineWidth = 1.4; c.stroke();
    c.save(); FX.smooth(c, pts); c.clip(); c.lineCap = 'round';
    const curve = (a, m, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.stroke(); };
    const hi = 0.35 + Math.min(0.55, q.bend * 0.45);
    curve(P_(mid(H, K, 0.25), n1, 9), P_(mid(H, K, 0.7), n1, 13), P_(K, nm, 6), 'rgba(196,186,214,' + hi + ')', 3);      // dessus de la cuisse jusqu'à la rotule
    curve(P_(K, nm, 7), P_(mid(K, A, 0.3), n2, 9), P_(mid(K, A, 0.75), n2, 4), 'rgba(196,186,214,' + hi * 0.7 + ')', 2.2);
    curve(P_(mid(H, K, 0.86), n1, 12), P_(K, nm, 1), P_(mid(K, A, 0.14), n2, 12), 'rgba(196,186,214,' + hi * 0.55 + ')', 1.4);      // rond de la rotule
    curve(P_(K, nm, -10), P_(K, nm, -2), P_(mid(K, A, 0.1), n2, 4), '#000', 2.6);                                        // plis au creux du genou
    curve(P_(mid(H, K, 0.85), n1, -13), P_(mid(H, K, 0.95), n1, -3), P_(K, nm, 3), '#000', 2);
    curve(P_(H, n1, -4), P_(mid(H, K, 0.45), n1, -9), P_(mid(H, K, 0.85), n1, -7), 'rgba(155,145,170,.22)', 1.8);
    if (far) { c.fillStyle = 'rgba(112,88,100,.42)'; c.fillRect(-80, -100, 170, 150); }
    c.restore();
    if (!far) { c.strokeStyle = 'rgba(176,166,194,.75)'; c.lineWidth = 1.1; c.beginPath(); const f0 = P_(H, n1, 17), f1 = P_(mid(H, K, 0.55), n1, 16), f2 = P_(K, nm, 11.5), f3 = P_(mid(K, A, 0.45), n2, 11), f4 = P_(mid(K, A, 0.93), n2, 8); c.moveTo(f0[0], f0[1]); c.quadraticCurveTo(f1[0], f1[1], f2[0], f2[1]); c.quadraticCurveTo(f3[0], f3[1], f4[0], f4[1]); c.stroke(); }
    c.save(); c.translate(A[0], A[1]); c.rotate(Math.atan2(u2[1], u2[0]) - Math.PI / 2);
    S(c, 'M -10 -12 L 10 -13 L 9 -3 L 5 -7 L 1 -1 L -2 -7 L -7 -3 L -10 -8 Z', '#141117', '#050406', 0.9);                // ourlet déchiré, suit le tibia
    c.restore();
  }
})(window.WB);
