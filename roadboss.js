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

  // ===== air sauvage et méchant : calque commun posé sur le visage des mini-boss et boss =====
  // paupières obliques qui plissent les yeux, regard qui brille, gueule hargneuse à crocs (plus ouverte quand il attaque ou qu'il est touché), cicatrice
  const clamp = D.clamp;
  const MEN = {
    gardien: { ex: 9, ey: 8, my: 19, mw: 13, lid: '#10151f', eye: 'rgba(255,90,60,A)', scar: -1, scarCol: '#7f8da8' },
    seigneur: { ex: 11, ey: -9, my: 7, mw: 12, lid: '#cfe0ff', eye: 'rgba(190,120,255,A)', scar: 1, scarCol: '#5a3a9a' },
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
