'use strict';
// Boss suprêmes du Road Game dessinés d'après l'image de référence « 21 boss suprêmes ».
// Chaque boss : corps rond, mains et pieds rattachés, couronne ou élément de son pouvoir, arme unique liée à sa capacité.
// Glace : couronne de cristaux, lance de cristal du Zéro (les piques du sol jaillissent de sa pointe).
window.WB = window.WB || {};
(function (WB) {
  const D = WB.ROAD_DRAW, B = WB.ROAD_BODY, TAU = Math.PI * 2;
  const { ball, mitt, foot, glow } = D;
  const ICE = 'rgba(150,215,255,A)', WH = 'rgba(235,250,255,A)';

  // arme du boss de Glace : hampe d'acier bleu, anneau en flocon, lame de cristal à éclats, pointe qui s'illumine
  function lance(ctx, len, p, t) {
    ctx.save(); ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(-4, 0, 4, 0); g.addColorStop(0, '#9fc4ea'); g.addColorStop(1, '#4a78b5');
    ctx.fillStyle = g; ctx.strokeStyle = '#0d2147'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.rect(-3.6, -len, 7.2, len + 30); ctx.fill(); ctx.stroke();
    for (const y of [-len * 0.35, -len * 0.62]) { ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.rect(-5, y, 10, 4); ctx.fill(); ctx.stroke(); }
    // anneau en flocon sous la lame
    ctx.save(); ctx.translate(0, -len + 2); ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke(); }
    ctx.restore();
    // lame : cristal central + deux éclats
    ctx.fillStyle = '#d9f3ff'; ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -len - 44); ctx.lineTo(10, -len - 10); ctx.lineTo(0, -len + 2); ctx.lineTo(-10, -len - 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a9dcff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 9, -len - 6); ctx.lineTo(s * 24, -len - 24); ctx.lineTo(s * 12, -len - 22); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.moveTo(-2, -len - 36); ctx.lineTo(3, -len - 14); ctx.lineTo(-3, -len - 12); ctx.closePath(); ctx.fill();
    if (p > 0.05) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -len - 22, 30 + p * 26, ICE, 0.35 + p * 0.4); }
    ctx.restore();
  }
  // couronne de cristaux (sept pointes, la centrale la plus haute)
  function crystalCrown(ctx, t, p) {
    const H = [26, 36, 48, 62, 48, 36, 26], X = [-30, -20, -10, 0, 10, 20, 30];
    for (let i = 0; i < 7; i++) {
      const x = X[i], h = H[i] + Math.sin(t * 2 + i) * 1.2 + p * 5, w = 6 + (i === 3 ? 3 : 0), lean = (i - 3) * 2.2;
      const g = ctx.createLinearGradient(x, 0, x + lean, -h); g.addColorStop(0, '#7fb8ee'); g.addColorStop(1, '#f2fbff');
      ctx.fillStyle = g; ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x + lean - 1, -h); ctx.lineTo(x + w, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x - 1, -4); ctx.lineTo(x + lean * 0.6, -h * 0.7); ctx.stroke();
    }
  }
  function flake(ctx, x, y, r, a) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = 'rgba(235,250,255,' + a + ')'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke(); } ctx.restore(); }

  B.zero = function (ctx, o) {   // Dieu du Zéro Éternel (boss de Glace)
    const d = o.dir, st = o.st, w = o.anim, t = o.t, sw = Math.sin(o.walk * 0.9), hurt = o.hurt, dead = o.dead;
    const raise = (st === 'a2' || st === 'a5') ? w : 0, thrust = st === 'a1' ? w : 0, plant = (st === 'a3' || st === 'a4') ? w : 0, ph = st === 'phase' ? w : 0;
    const pw = Math.max(o.glow || 0, raise, thrust, plant, ph);
    const sx = 1 + ph * 0.14 + (dead ? 0.18 : 0), sy = 1 + raise * 0.08 - (dead ? 0.35 : 0) + Math.sin(t * 2.2) * 0.02 - (o.moving ? Math.abs(sw) * 0.03 : 0);
    // brume glacée et flocons qui tournent autour de lui
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 6, 56 + pw * 14, ICE, 0.16 + pw * 0.2); ctx.restore();
    for (let i = 0; i < 6; i++) { const a = t * 0.9 + i * TAU / 6, r = 50 + Math.sin(t * 2 + i) * 6; flake(ctx, Math.cos(a) * r, Math.sin(a) * r * 0.8 - 6, 3.2 + (i % 2) * 1.6, 0.55 + 0.25 * Math.sin(t * 3 + i)); }
    ctx.save(); ctx.translate((hurt ? -d * 5 : 0) + (ph ? Math.sin(t * 40) * 2 : 0), 4 + (1 - sy) * 30 + (dead ? 12 : 0));
    const lift = Math.abs(sw) * 3;
    foot(ctx, -14, 30 + (sw > 0 ? -lift : 0), 12, 8.5, '#a9cdf2', '#0d2147', '#e8f6ff'); foot(ctx, 14, 30 + (sw > 0 ? 0 : -lift), 12, 8.5, '#a9cdf2', '#0d2147', '#e8f6ff');
    ctx.save(); ctx.scale(sx, sy);
    ball(ctx, 34, 32, '#f0f8ff', '#8fb8ea', '#0d2147', 3.4);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(0, 12, 21, 17, 0, 0, TAU); ctx.fill();
    // cristal de glace incrusté sur le ventre
    ctx.fillStyle = '#9fd4ff'; ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(7, 12); ctx.lineTo(0, 24); ctx.lineTo(-7, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 13, 16 + pw * 10, ICE, 0.25 + pw * 0.35); ctx.globalCompositeOperation = 'source-over';
    // épaulières de cristal
    for (const s of [-1, 1]) { ctx.fillStyle = '#cdeaff'; ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s * 22, -14); ctx.lineTo(s * 40, -30); ctx.lineTo(s * 34, -8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(s * 28, -4); ctx.lineTo(s * 46, -12); ctx.lineTo(s * 36, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    // visage : sourcils froncés, grands yeux bleu glacier
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 11, -13);
      if (hurt || dead) { ctx.strokeStyle = '#0d2147'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(5, 0); ctx.lineTo(-6, 4); ctx.scale(s, 1); ctx.stroke(); }
      else {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 6.2, 9, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0d2147'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#2f8cff'; ctx.beginPath(); ctx.ellipse(-s, 1, 4.4, 6.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#071a3d'; ctx.beginPath(); ctx.ellipse(-s, 1.5, 2, 3.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-s * 2, -2, 1.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#1b3f7a'; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * 7, -13 - pw * 2); ctx.lineTo(s * 8, -7); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(140,200,255,.5)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 19, -2, 4, 2.6, 0, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(0, -29 - (1 - sy) * 4); ctx.scale(0.95, 0.95); crystalCrown(ctx, t, pw); ctx.restore();
    ctx.restore();
    // mains rondes + lance de cristal dans la main avant
    let fh = { x: d * 33, y: 4 + sw * -1 }, bh = { x: -d * 33, y: 6 + sw };
    if (raise > 0) { fh = { x: d * (33 - 16 * raise), y: 4 - 56 * raise }; bh = { x: -d * (33 - 36 * raise), y: 6 - 50 * raise }; }
    if (thrust > 0) fh = { x: d * (33 + 22 * thrust), y: -2 };
    if (plant > 0) { fh = { x: d * 24, y: 12 }; bh = { x: -d * 10, y: 14 }; }
    if (ph) { fh = { x: d * (36 + 10 * ph), y: -20 * ph }; bh = { x: -d * (36 + 10 * ph), y: -20 * ph }; }
    mitt(ctx, bh.x, bh.y, 11, '#d9ecff', '#0d2147', -d, '#e8f6ff');
    let rot = d * 0.2; if (raise) rot = d * (0.2 - w * 0.2); else if (thrust) rot = d * (1.5 - 0.1 * w); else if (plant) rot = d * 0.04; else if (ph) rot = d * (0.2 - 0.3 * ph);
    ctx.save(); ctx.translate(fh.x, fh.y); ctx.rotate(rot); lance(ctx, 60, pw, t); mitt(ctx, 0, 0, 11, '#d9ecff', '#0d2147', d, '#e8f6ff'); ctx.restore();
    ctx.restore();
  };

  // ===== Gardien du Blizzard (boss du Vent, d'après l'image de référence : petit corps vert d'eau, serre-tête de feuilles dorées, anneaux de vent verts) =====
  // Arme unique : le bâton-cyclone. Un mini-tornade vert tourne au sommet, il grossit quand le boss invoque les tornades et s'abat au sol pour l'onde de pression.
  const WIND = 'rgba(120,255,185,A)';
  function cyclone(ctx, len, p, t) {
    ctx.save(); ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(-4, 0, 4, 0); g.addColorStop(0, '#c9e9d6'); g.addColorStop(1, '#4f8f72');
    ctx.fillStyle = g; ctx.strokeStyle = '#0d3a2a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.rect(-3.4, -len, 6.8, len + 28); ctx.fill(); ctx.stroke();
    for (const y of [-len * 0.3, -len * 0.55]) { ctx.fillStyle = '#f4d77a'; ctx.beginPath(); ctx.rect(-5, y, 10, 4); ctx.fill(); ctx.stroke(); }
    // entonnoir de vent : cinq anneaux qui s'élargissent vers le haut et tournent
    const top = -len - 4; ctx.save(); ctx.translate(0, top);
    for (let i = 0; i < 5; i++) {
      const u = i / 4, y = -u * (34 + p * 14), w = 6 + u * (14 + p * 10), ph = t * 7 + i * 1.4;
      ctx.strokeStyle = 'rgba(' + (190 + i * 12) + ',255,' + (215 + i * 8) + ',' + (0.9 - u * 0.25) + ')'; ctx.lineWidth = 3.2 - u * 0.8;
      ctx.beginPath(); ctx.ellipse(Math.sin(ph) * 2, y, w, w * 0.32, 0, Math.PI * 0.05 + Math.sin(ph) * 0.1, Math.PI * 1.95); ctx.stroke();
    }
    ctx.fillStyle = '#e9fff2'; ctx.strokeStyle = '#2f9a62'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-7, -6); ctx.lineTo(7, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -18, 26 + p * 22, WIND, 0.3 + p * 0.4); ctx.restore(); ctx.restore();
  }
  function leafBand(ctx, t, p) {   // serre-tête doré à deux ailes de feuilles
    ctx.fillStyle = '#f4d77a'; ctx.strokeStyle = '#6b4e12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-26, 2); ctx.quadraticCurveTo(0, -12, 26, 2); ctx.lineTo(26, 8); ctx.quadraticCurveTo(0, -4, -26, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const a = -0.5 - i * 0.42, L = 24 - i * 3 + Math.sin(t * 3 + i + s) * 1.5 + p * 3;
      ctx.save(); ctx.translate(s * (12 + i * 5), -4 - i * 2); ctx.rotate(s * (a + 1.2)); ctx.fillStyle = i % 2 ? '#6fe39a' : '#9af0b8'; ctx.strokeStyle = '#1d6a43'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.5, -9, L, 0); ctx.quadraticCurveTo(L * 0.5, 7, 0, 0); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = '#7fffd0'; ctx.strokeStyle = '#1d6a43'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(6, -3); ctx.lineTo(0, 4); ctx.lineTo(-6, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  B.blizzard = function (ctx, o) {
    const d = o.dir, st = o.st, w = o.anim, t = o.t, sw = Math.sin(o.walk * 0.9), hurt = o.hurt, dead = o.dead;
    const wind = st === 'twist' ? w : 0, wide = st === 'storm' ? w : 0, plant = st === 'press' ? w : 0, dw = st === 'dwind' ? w : 0, dash = st === 'dash' ? 1 : 0, tired = st === 'tired' ? 1 : 0;
    const pw = Math.max(o.glow || 0, wind, wide, plant, dw, dash);
    const lean = dash ? d * 0.32 : dw ? -d * 0.2 * dw : 0;
    const sx = 1 + (dead ? 0.18 : 0) + tired * 0.06, sy = 1 - (dead ? 0.35 : 0) - tired * 0.08 + Math.sin(t * 2.4) * 0.025;
    // anneaux de vent qui tournent autour du corps + feuilles emportées
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 6, 58 + pw * 14, WIND, 0.14 + pw * 0.2); ctx.restore();
    for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(0, 4 + k * 4); ctx.rotate(t * (1.6 + k * 0.5) * (k % 2 ? -1 : 1)); ctx.strokeStyle = 'rgba(' + (150 + k * 40) + ',255,' + (190 + k * 20) + ',' + (0.55 - k * 0.08 + pw * 0.2) + ')'; ctx.lineWidth = 3.4 - k * 0.7; ctx.beginPath(); ctx.ellipse(0, 0, 54 + k * 7, 30 + k * 4, 0, 0.3, 4.4); ctx.stroke(); ctx.restore(); }
    for (let i = 0; i < 5; i++) { const a = t * 1.3 + i * TAU / 5, r = 58 + Math.sin(t * 2 + i) * 6; ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r * 0.62 - 6); ctx.rotate(a * 2); ctx.fillStyle = 'rgba(130,240,165,.85)'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 2.8, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate((hurt ? -d * 5 : 0) + (dash ? d * 6 : 0), 4 + (1 - sy) * 30 + (dead ? 12 : 0)); ctx.rotate(lean);
    const lift = Math.abs(sw) * 3;
    foot(ctx, -14, 30 + (sw > 0 ? -lift : 0), 12, 8.5, '#bfeed4', '#0d3a2a', '#f1fff7'); foot(ctx, 14, 30 + (sw > 0 ? 0 : -lift), 12, 8.5, '#bfeed4', '#0d3a2a', '#f1fff7');
    ctx.save(); ctx.scale(sx, sy);
    ball(ctx, 34, 32, '#dff9ea', '#8fd8ae', '#0d3a2a', 3.4);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(0, 12, 21, 17, 0, 0, TAU); ctx.fill();
    // spirale de vent sur le ventre
    ctx.strokeStyle = '#2f9a62'; ctx.lineWidth = 2.4; ctx.beginPath(); for (let i = 0; i < 28; i++) { const a = i * 0.45 + t * 3, r = 1.5 + i * 0.35; const x = Math.cos(a) * r, y = 13 + Math.sin(a) * r * 0.8; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 13, 16 + pw * 10, WIND, 0.22 + pw * 0.3); ctx.globalCompositeOperation = 'source-over';
    // visage : grands yeux jaune-vert, sourcils froncés
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 11, -13);
      if (hurt || dead) { ctx.strokeStyle = '#0d3a2a'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(5, 0); ctx.lineTo(-6, 4); ctx.scale(s, 1); ctx.stroke(); }
      else {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 6.2, 9, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0d3a2a'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#d6f23a'; ctx.beginPath(); ctx.ellipse(-s, 1, 4.4, 6.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#0a2418'; ctx.beginPath(); ctx.ellipse(-s, 1.5, 2, 3.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-s * 2, -2, 1.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#17543a'; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * 7, -13 - pw * 2); ctx.lineTo(s * 8, -7); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(120,230,160,.5)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 19, -2, 4, 2.6, 0, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(0, -29 - (1 - sy) * 4); ctx.scale(0.95, 0.95); leafBand(ctx, t, pw); ctx.restore();
    ctx.restore();
    // mains rondes + bâton-cyclone dans la main avant
    let fh = { x: d * 33, y: 4 + sw * -1 }, bh = { x: -d * 33, y: 6 + sw };
    if (wind > 0) { fh = { x: d * (33 - 14 * wind), y: 4 - 60 * wind }; bh = { x: -d * (33 - 30 * wind), y: 6 - 54 * wind }; }
    if (wide > 0) { fh = { x: d * (33 + 22 * wide), y: 2 - 10 * wide }; bh = { x: -d * (33 + 22 * wide), y: 2 - 10 * wide }; }
    if (plant > 0) { fh = { x: d * (26 - 6 * plant), y: 14 + 6 * plant }; bh = { x: -d * 10, y: 16 }; }
    if (dw > 0) { fh = { x: -d * 20 * dw + d * 13, y: 10 }; bh = { x: -d * (33 + 8 * dw), y: 10 }; }
    mitt(ctx, bh.x, bh.y, 11, '#e9fff2', '#0d3a2a', -d, '#f1fff7');
    let rot = d * 0.2; if (wind) rot = d * (0.2 - w * 0.2); else if (wide) rot = d * 0.9; else if (plant) rot = d * (0.2 - 0.16 * plant); else if (dw) rot = d * (0.2 + 1.0 * dw); else if (dash) rot = d * 1.3;
    ctx.save(); ctx.translate(fh.x, fh.y); ctx.rotate(rot); cyclone(ctx, 56, pw, t); mitt(ctx, 0, 0, 11, '#e9fff2', '#0d3a2a', d, '#f1fff7'); ctx.restore();
    ctx.restore();
    if (dash) for (let i = 1; i <= 4; i++) { ctx.save(); ctx.globalAlpha = 0.5 - i * 0.1; ctx.strokeStyle = '#eafff3'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-d * (36 + i * 16), -18 + i * 9); ctx.lineTo(-d * (70 + i * 26), -18 + i * 9); ctx.stroke(); ctx.restore(); }
  };

  // ===== air sauvage et méchant : calque commun posé sur le visage des mini-boss et boss =====
  // paupières obliques qui plissent les yeux, regard qui brille, gueule hargneuse à crocs (plus ouverte quand il attaque ou qu'il est touché), cicatrice
  const clamp = D.clamp;
  const MEN = {
    gardien: { ex: 9, ey: 8, my: 19, mw: 13, lid: '#10151f', eye: 'rgba(255,90,60,A)', scar: -1, scarCol: '#7f8da8' },
    seigneur: { ex: 11, ey: -9, my: 7, mw: 12, lid: '#cfe0ff', eye: 'rgba(190,120,255,A)', scar: 1, scarCol: '#5a3a9a' },
    blizzard: { ex: 11, ey: -9, my: 7, mw: 12, lid: '#e9fff2', eye: 'rgba(214,242,58,A)', scar: 1, scarCol: '#2f9a62' },
    zero: { ex: 11, ey: -9, my: 7, mw: 12, lid: '#f0f8ff', eye: 'rgba(80,170,255,A)', scar: -1, scarCol: '#3f86d6' }
  };
  function menace(ctx, o, c) {
    if (o.dead || o.charging) return;
    const t = o.t, hurt = o.hurt, m = clamp(0.28 + (o.glow || 0) * 0.6 + (o.act > 0 ? 0.45 : 0) + (hurt ? 0.5 : 0) + (o.anim > 0 && o.st && o.st !== 'chase' && o.st !== 'idle' ? 0.25 : 0), 0, 1);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {   // paupière oblique : haute côté extérieur, basse côté nez
      const x = c.ex * s, y = c.ey;
      if (!hurt) {
        ctx.fillStyle = c.lid; ctx.strokeStyle = '#080c18'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x - s * 9, y - 12); ctx.lineTo(x + s * 9, y - 12); ctx.lineTo(x + s * 9, y - 7 + 1); ctx.lineTo(x - s * 8, y + 1); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - s * 8, y + 1); ctx.lineTo(x + s * 9, y - 6); ctx.stroke();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y + 3, 0, x, y + 3, 12); g.addColorStop(0, c.eye.replace('A', 0.5 + 0.2 * Math.sin(t * 6) + m * 0.2)); g.addColorStop(1, c.eye.replace('A', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + 3, 12, 0, 6.3); ctx.fill(); ctx.restore();
      }
    }
    // cicatrice en trois entailles sur un œil
    { const sx = c.scar, x0 = sx * (c.ex + 8), y0 = c.ey; ctx.strokeStyle = c.scarCol; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * 2.4 * sx - 4 * sx, y0 - 16); ctx.lineTo(x0 + k * 2.4 * sx - 9 * sx, y0 + 14); ctx.stroke(); } ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x0 - 4 * sx, y0 - 16); ctx.lineTo(x0 - 9 * sx, y0 + 14); ctx.stroke(); }
    // gueule hargneuse
    const mw = c.mw, my = c.my, dp = 4 + 11 * m;
    ctx.fillStyle = '#2a0710'; ctx.strokeStyle = '#05020a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-mw, my - 3); ctx.quadraticCurveTo(0, my + 3, mw, my - 3); ctx.quadraticCurveTo(mw * 0.6, my + dp, 0, my + dp + 1); ctx.quadraticCurveTo(-mw * 0.6, my + dp, -mw, my - 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (m > 0.6) { ctx.fillStyle = '#c33a56'; ctx.beginPath(); ctx.ellipse(0, my + dp * 0.72, mw * 0.5, dp * 0.22, 0, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#05020a'; ctx.lineWidth = 1.2;
    for (let k = -2; k <= 2; k++) { if (Math.abs(k) === 2 || k === 0) continue; const x = k * mw * 0.28, yy = my - 1 + Math.abs(k) * 0.4; ctx.beginPath(); ctx.moveTo(x - 2.2, yy); ctx.lineTo(x, yy + 3.4); ctx.lineTo(x + 2.2, yy); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    for (const s of [-1, 1]) {   // grands crocs : haut vers le bas, bas vers le haut
      ctx.beginPath(); ctx.moveTo(s * mw * 0.72 - 2.6, my - 2); ctx.lineTo(s * mw * 0.72, my + 5 + m * 4); ctx.lineTo(s * mw * 0.72 + 2.6, my - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * mw * 0.4 - 2.2, my + dp - 1.5); ctx.lineTo(s * mw * 0.4, my + dp - 5 - m * 2); ctx.lineTo(s * mw * 0.4 + 2.2, my + dp - 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  for (const k of Object.keys(MEN)) { const orig = B[k]; if (!orig) continue; B[k] = function (ctx, o) { orig(ctx, o); menace(ctx, o, MEN[k]); }; }
})(window.WB);
