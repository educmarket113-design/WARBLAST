'use strict';
// Road Game : rendu 2D des ennemis, des boss, des attaques et de l'ambiance du Royaume de la Foudre
window.WB = window.WB || {};
(function (WB) {
  const TAU = Math.PI * 2, TS = 64;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const C = { blue: '#4fc3ff', ice: '#bfe9ff', white: '#f2fbff', deep: '#0b2a66', vio: '#9a7bff', gold: '#e7b94a', gold2: '#a8801f', steel: '#2d3648', steel2: '#47536e', dark: '#171c2a' };
  function glow(ctx, x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a == null ? 0.8 : a)); g.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  const GB = 'rgba(120,200,255,A)', GW = 'rgba(230,248,255,A)', GV = 'rgba(170,130,255,A)', GG = 'rgba(255,214,120,A)';
  function zig(ctx, x0, y0, x1, y1, n, amp, seed, col, w) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < n; i++) { const t = i / n, o = (Math.sin(seed * 12.9 + i * 78.2) * 43758.5453 % 1) * 2 - 1; ctx.lineTo(x0 + dx * t + nx * o * amp, y0 + dy * t + ny * o * amp); }
    ctx.lineTo(x1, y1); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function bolt(ctx, x0, y0, x1, y1, t, amp, w) {
    const s = Math.floor(t * 22);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; zig(ctx, x0, y0, x1, y1, 9, amp, s, 'rgba(80,160,255,.55)', w * 3); zig(ctx, x0, y0, x1, y1, 9, amp, s, '#bfe9ff', w); zig(ctx, x0, y0, x1, y1, 9, amp, s + 0.3, '#fff', w * 0.45); ctx.restore();
  }
  WB.roadZig = bolt;
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function arcs(ctx, x, y, r, n, t, w) { for (let i = 0; i < n; i++) { const a = t * 6 + i * TAU / n, a2 = a + 0.7; bolt(ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, x + Math.cos(a2) * r, y + Math.sin(a2) * r, t + i, r * 0.18, w || 1.6); } }

  // ---------- les corps ----------
  // o : dir (+1/-1), walk, anim (0..1 préparation), act (>0 pendant la frappe), hurt, flash, alpha, t, spark, shielded, tier, float, glow, dead (0..1), spawn (0..1)
  const BODY = {};
  BODY.soldier = function (ctx, o) {
    const d = o.dir, sw = Math.sin(o.walk) * 4, wind = o.anim, act = o.act > 0 ? 1 : 0;
    ctx.fillStyle = C.dark; rr(ctx, -9, 6 + (sw > 0 ? 0 : 1), 7, 13, 2); ctx.fill(); rr(ctx, 2, 6 + (sw > 0 ? 1 : 0), 7, 13, 2); ctx.fill();
    ctx.fillStyle = C.steel; rr(ctx, -13, -12, 26, 22, 6); ctx.fill(); ctx.strokeStyle = '#0d111b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.blue; ctx.fillRect(-3, -9, 6, 15); glow(ctx, 0, -2, 9, GB, 0.7);
    // bras du côté de l'arme : lève pendant la préparation, frappe ensuite
    ctx.save(); ctx.translate(d * 13, -8); ctx.rotate(d * (-0.4 - wind * 2.0 + act * 2.6)); ctx.fillStyle = C.steel2; rr(ctx, -4, 0, 8, 17, 3); ctx.fill(); ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.strokeRect(-4.5, 4, 9, 4); ctx.restore();
    ctx.save(); ctx.translate(-d * 13, -8); ctx.rotate(-d * (0.2 + sw * 0.05)); ctx.fillStyle = C.steel2; rr(ctx, -4, 0, 8, 17, 3); ctx.fill(); ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.strokeRect(-4.5, 4, 9, 4); ctx.restore();
    ctx.fillStyle = '#3a455c'; rr(ctx, -10, -27, 20, 18, 7); ctx.fill(); ctx.strokeStyle = '#0d111b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#0a0e17'; ctx.fillRect(-8, -20, 16, 6); ctx.fillStyle = '#8fe6ff'; ctx.fillRect(-7, -19, 5, 3); ctx.fillRect(2, -19, 5, 3); glow(ctx, 0, -17, 14, GB, 0.5);
    if (wind > 0.2 || act) { ctx.save(); ctx.translate(d * 24, -16 + (act ? 14 : 0)); arcs(ctx, 0, 0, 16, 2, o.t, 1.4); ctx.restore(); }
  };
  BODY.archer = function (ctx, o) {
    const d = o.dir, sw = Math.sin(o.walk) * 3, ch = o.anim;
    ctx.fillStyle = '#10141f'; rr(ctx, -6, 8 + (sw > 0 ? 0 : 1), 5, 14, 2); ctx.fill(); rr(ctx, 1, 8 + (sw > 0 ? 1 : 0), 5, 14, 2); ctx.fill();
    ctx.fillStyle = '#1f2433'; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.lineTo(13, 14); ctx.lineTo(-13, 14); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#0a0d15'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.blue; ctx.fillRect(-1.5, -9, 3, 20);
    ctx.fillStyle = '#242a3c'; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(0, -34); ctx.lineTo(9, -12); ctx.quadraticCurveTo(0, -6, -9, -12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#05070c'; ctx.beginPath(); ctx.ellipse(0, -19, 6, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#9fe8ff'; ctx.fillRect(-4, -20, 3, 2.4); ctx.fillRect(1, -20, 3, 2.4); glow(ctx, 0, -19, 12, GB, 0.5);
    // arc énergétique
    ctx.save(); ctx.translate(d * 15, -4); ctx.strokeStyle = C.ice; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-d * 4, 0, 19, d > 0 ? -1.2 : Math.PI - 1.2 + 0.4, d > 0 ? 1.2 : Math.PI + 1.2 - 0.4 + 0.0); ctx.stroke();
    glow(ctx, 0, 0, 24, GB, 0.25 + ch * 0.4);
    const pull = ch * 10; ctx.strokeStyle = 'rgba(200,235,255,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-d * 4 + d * 3, -17); ctx.lineTo(-d * (6 + pull), 0); ctx.lineTo(-d * 4 + d * 3, 17); ctx.stroke();
    if (ch > 0.05) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-d * (6 + pull), 0); ctx.lineTo(d * 20, 0); ctx.stroke(); glow(ctx, d * 20, 0, 10, GW, 0.5 + ch * 0.4); }
    ctx.restore();
  };
  BODY.brute = function (ctx, o) {
    const sw = Math.sin(o.walk) * 3, w = o.anim, act = o.act > 0;
    ctx.fillStyle = C.dark; rr(ctx, -14, 6 + (sw > 0 ? 0 : 2), 11, 14, 3); ctx.fill(); rr(ctx, 3, 6 + (sw > 0 ? 2 : 0), 11, 14, 3); ctx.fill();
    ctx.fillStyle = '#39425a'; rr(ctx, -22, -14, 44, 28, 9); ctx.fill(); ctx.strokeStyle = '#0d111b'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#4a5572'; ctx.beginPath(); ctx.arc(-22, -12, 11, 0, TAU); ctx.arc(22, -12, 11, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.blue; ctx.fillRect(-6, -9, 12, 3); ctx.fillRect(-6, -2, 12, 3); glow(ctx, 0, 0, 14, GB, 0.5);
    const fy = 10 - w * 34 + (act ? 40 : 0);   // les poings montent puis s'abattent
    for (const sd of [-1, 1]) { ctx.strokeStyle = '#2b3347'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sd * 22, -10); ctx.lineTo(sd * (26 - w * 4), fy); ctx.stroke(); ctx.fillStyle = '#556182'; ctx.beginPath(); ctx.arc(sd * (26 - w * 4), fy, 11, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0d111b'; ctx.lineWidth = 2; ctx.stroke(); glow(ctx, sd * (26 - w * 4), fy, 18, GB, 0.35 + w * 0.5); if (w > 0.3) { ctx.save(); ctx.translate(sd * (26 - w * 4), fy); arcs(ctx, 0, 0, 16, 2, o.t, 1.5); ctx.restore(); } }
    ctx.fillStyle = '#323b52'; rr(ctx, -11, -30, 22, 19, 7); ctx.fill(); ctx.strokeStyle = '#0d111b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#06080e'; ctx.fillRect(-8, -24, 16, 5); ctx.fillStyle = '#9fe8ff'; ctx.fillRect(-7, -23, 5, 3); ctx.fillRect(2, -23, 5, 3);
  };
  BODY.mage = function (ctx, o) {
    const d = o.dir, w = o.anim;
    ctx.fillStyle = '#171a36'; ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(8, -14); ctx.lineTo(18, 20); ctx.quadraticCurveTo(0, 25, -18, 20); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#080a18'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = C.vio; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-17, 18); ctx.quadraticCurveTo(0, 23, 17, 18); ctx.stroke();
    ctx.fillStyle = '#1f2347'; ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(0, -35); ctx.lineTo(11, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8cde0'; ctx.beginPath(); ctx.ellipse(0, -19, 6.5, 8, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7fd0ff'; ctx.fillRect(-4.5, -21, 3, 2); ctx.fillRect(1.5, -21, 3, 2); glow(ctx, 0, -20, 10, GB, 0.5);
    // bâton métallique + noyau flottant
    ctx.save(); ctx.translate(d * 20, 0); ctx.strokeStyle = '#6b7590'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -28 - w * 6); ctx.stroke();
    ctx.strokeStyle = '#9aa5c2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -34 - w * 6, 7, 0.4, Math.PI * 2 - 0.4); ctx.stroke();
    const cy = -34 - w * 6 + Math.sin(o.t * 3) * 2.5; glow(ctx, 0, cy, 16 + w * 12, GB, 0.5 + w * 0.4); ctx.fillStyle = '#e6f8ff'; ctx.beginPath(); ctx.arc(0, cy, 4 + w * 2, 0, TAU); ctx.fill();
    if (w > 0.1) arcs(ctx, 0, cy, 14 + w * 14, 2, o.t, 1.4);
    ctx.restore();
  };
  BODY.guard = function (ctx, o) {
    const d = o.dir, sw = Math.sin(o.walk) * 2.5;
    ctx.fillStyle = C.dark; rr(ctx, -10, 8 + (sw > 0 ? 0 : 1), 8, 14, 3); ctx.fill(); rr(ctx, 2, 8 + (sw > 0 ? 1 : 0), 8, 14, 3); ctx.fill();
    ctx.fillStyle = '#4a5470'; rr(ctx, -16, -16, 32, 28, 7); ctx.fill(); ctx.strokeStyle = '#0d111b'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#5c688a'; ctx.beginPath(); ctx.arc(-17, -13, 9, 0, TAU); ctx.arc(17, -13, 9, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.blue; ctx.fillRect(-2.5, -12, 5, 18);
    ctx.fillStyle = '#3d4763'; rr(ctx, -13, -34, 26, 22, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#6a7699'; ctx.fillRect(-2, -40, 4, 14); ctx.fillRect(-6, -38, 12, 4);
    ctx.fillStyle = '#05070c'; ctx.fillRect(-9, -26, 18, 6); ctx.fillStyle = '#9fe8ff'; ctx.fillRect(-8, -25, 6, 4); ctx.fillRect(2, -25, 6, 4);
    // bouclier énergétique tourné vers l'ennemi
    ctx.save(); ctx.translate(d * 24, -2); const sp = o.spark > 0 ? 1 : 0;
    ctx.fillStyle = 'rgba(70,170,255,' + (0.28 + sp * 0.3) + ')'; rr(ctx, -9, -26, 18, 52, 8); ctx.fill(); ctx.strokeStyle = sp ? '#fff' : C.ice; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(200,235,255,.5)'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-8, i * 9); ctx.lineTo(8, i * 9); ctx.stroke(); }
    glow(ctx, 0, 0, 34, GB, 0.18 + sp * 0.3); ctx.restore();
  };
  BODY.gardien = function (ctx, o) {
    const d = o.dir, sw = Math.sin(o.walk * 0.8) * 3, w = o.anim, st = o.stunned, ch = o.charging;
    const crouch = (o.cwind ? w * 8 : 0) + (st ? 10 : 0), lean = (ch ? 10 : (o.cwind ? w * 6 : 0)) * d;
    ctx.save(); ctx.translate(lean * 0.5, crouch);
    ctx.fillStyle = '#0c0f18'; rr(ctx, -15, 8 - crouch * 0.3 + (sw > 0 ? 0 : 2), 12, 16, 3); ctx.fill(); rr(ctx, 3, 8 - crouch * 0.3 + (sw > 0 ? 2 : 0), 12, 16, 3); ctx.fill();
    ctx.fillStyle = '#242b3d'; rr(ctx, -24, -18, 48, 32, 8); ctx.fill(); ctx.strokeStyle = '#05070b'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#323a52'; ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(-24, -26); ctx.lineTo(-10, -16); ctx.lineTo(-18, 0); ctx.closePath(); ctx.moveTo(34, -8); ctx.lineTo(24, -26); ctx.lineTo(10, -16); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4a5572'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 30, -22); ctx.lineTo(sd * 36, -42); ctx.lineTo(sd * 24, -26); ctx.closePath(); ctx.fill(); }
    // veines d'énergie dans l'armure, de plus en plus brillantes à l'approche de la charge
    const en = ch ? 1 : (o.cwind ? w : 0.25); ctx.strokeStyle = 'rgba(110,200,255,' + (0.4 + en * 0.6) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(-4, 0); ctx.lineTo(-12, 10); ctx.moveTo(14, -12); ctx.lineTo(4, 0); ctx.lineTo(12, 10); ctx.stroke(); glow(ctx, 0, -2, 20 + en * 14, GB, 0.2 + en * 0.45);
    if (en > 0.4) arcs(ctx, 0, -4, 38, 3, o.t, 1.8);
    // tête : casque menaçant à cornes
    ctx.fillStyle = '#1b2132'; rr(ctx, -14, -42, 28, 24, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4a5572'; ctx.beginPath(); ctx.moveTo(-12, -38); ctx.lineTo(-24, -58); ctx.lineTo(-8, -44); ctx.moveTo(12, -38); ctx.lineTo(24, -58); ctx.lineTo(8, -44); ctx.fill();
    ctx.fillStyle = '#04060a'; ctx.fillRect(-11, -33, 22, 7); ctx.fillStyle = '#bfefff'; ctx.fillRect(-10, -32, 7, 4); ctx.fillRect(3, -32, 7, 4); glow(ctx, 0, -30, 20, GB, 0.5);
    // hache de guerre
    ctx.save(); ctx.translate(d * 30, -6); ctx.rotate(d * (0.4 - (o.swing ? w * 2.2 : 0) + (o.act > 0 ? 2.6 : 0)));
    ctx.strokeStyle = '#3a3f4f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(0, -44); ctx.stroke();
    ctx.fillStyle = '#7e8aa6'; ctx.strokeStyle = '#05070b'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, -44); ctx.quadraticCurveTo(d * 36, -50, d * 32, -18); ctx.quadraticCurveTo(d * 12, -26, 0, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -44); ctx.quadraticCurveTo(-d * 22, -48, -d * 20, -26); ctx.lineTo(0, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
    bolt(ctx, d * 4, -46, d * 28, -22, o.t, 5, 1.6); glow(ctx, d * 18, -34, 28, GB, 0.4 + en * 0.3); ctx.restore();
    ctx.restore();
  };

  BODY.gen = function (ctx, o) {
    const g = o.glow || 0.5;
    ctx.fillStyle = '#10141f'; rr(ctx, -24, 4, 48, 20, 5); ctx.fill(); ctx.strokeStyle = '#05070b'; ctx.lineWidth = 2.4; ctx.stroke();
    const gr = ctx.createLinearGradient(-20, 0, 20, 0); gr.addColorStop(0, '#2d3648'); gr.addColorStop(0.5, '#56627f'); gr.addColorStop(1, '#2d3648'); ctx.fillStyle = gr; rr(ctx, -19, -26, 38, 36, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.gold2; ctx.fillRect(-19, -10, 38, 4); ctx.fillRect(-19, -22, 38, 3);
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(110,200,255,' + (0.4 + g * 0.5) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -12 + i * 7, 11, Math.PI, 0); ctx.stroke(); }
    ctx.fillStyle = '#8fe6ff'; ctx.beginPath(); ctx.arc(0, -34, 6, 0, TAU); ctx.fill(); glow(ctx, 0, -34, 26 + g * 10, GB, 0.5 + g * 0.3);
    ctx.strokeStyle = '#2d3648'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -31); ctx.stroke();
    if (o.t % 1.3 < 0.18) bolt(ctx, -4, -34, 14, -50, o.t, 6, 1.6);
  };
  BODY.npc = function (ctx, o) {
    const d = o.dir, sw = Math.sin(o.walk) * 3;
    ctx.fillStyle = '#3b2f2a'; rr(ctx, -7, 8 + (sw > 0 ? 0 : 1), 6, 13, 2); ctx.fill(); rr(ctx, 1, 8 + (sw > 0 ? 1 : 0), 6, 13, 2); ctx.fill();
    ctx.fillStyle = '#6b6a5e'; ctx.beginPath(); ctx.moveTo(-11, -10); ctx.lineTo(11, -10); ctx.lineTo(13, 12); ctx.lineTo(8, 9); ctx.lineTo(3, 13); ctx.lineTo(-3, 9); ctx.lineTo(-8, 13); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1b1a16'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-d * 12, 2, 3.4, 0, TAU); ctx.moveTo(-d * 16, 4); ctx.lineTo(-d * 22, 14); ctx.stroke(); ctx.beginPath(); ctx.arc(d * 12, 2, 3.4, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#c9a58a'; ctx.beginPath(); ctx.arc(0, -19, 9.5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1b1a16'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#4a3a2c'; ctx.beginPath(); ctx.arc(0, -23, 10, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#1b1a16'; ctx.fillRect(-5, -20, 3, 3); ctx.fillRect(2, -20, 3, 3);
  };

  // Le Seigneur de la Foudre
  function hammer(ctx, o, len, raise, power) {
    // manche
    ctx.strokeStyle = '#2a2f40'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -len); ctx.stroke(); ctx.strokeStyle = C.gold2; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-3.5, 24 - i * 14); ctx.lineTo(3.5, 20 - i * 14); ctx.stroke(); }
    // tête : bloc massif aux gravures anciennes
    ctx.save(); ctx.translate(0, -len);
    ctx.fillStyle = '#3a4258'; ctx.strokeStyle = '#05070b'; ctx.lineWidth = 3; rr(ctx, -38, -20, 76, 40, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#505a76'; ctx.fillRect(-38, -20, 76, 7); ctx.strokeStyle = C.gold; ctx.lineWidth = 2.4; ctx.strokeRect(-34, -16, 68, 32);
    ctx.strokeStyle = 'rgba(130,200,255,' + (0.55 + power * 0.45) + ')'; ctx.lineWidth = 1.6; for (const sx of [-26, 26]) { ctx.beginPath(); ctx.moveTo(sx - 5, -8); ctx.lineTo(sx, -12); ctx.lineTo(sx + 5, -8); ctx.moveTo(sx - 5, 0); ctx.lineTo(sx + 5, 0); ctx.moveTo(sx, 0); ctx.lineTo(sx, 10); ctx.moveTo(sx - 5, 10); ctx.lineTo(sx + 5, 6); ctx.stroke(); }
    glow(ctx, 0, 0, 30 + power * 26, GB, 0.5 + power * 0.4); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 7 + power * 3, 0, TAU); ctx.fill(); ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 11 + power * 3, 0, TAU); ctx.stroke();
    if (power > 0.15) arcs(ctx, 0, 0, 40 + power * 20, 3, o.t, 1.8);
    ctx.restore();
  }
  BODY.seigneur = function (ctx, o) {
    const d = o.dir, st = o.st, w = o.anim, sw = Math.sin(o.walk * 0.9) * 3, br = Math.sin(o.t * 2) * 1.6, kneel = o.dead ? 1 : 0;
    const raiseUp = (st === 'a2' || st === 'a5') ? w : (st === 'a4' ? clamp(w * 1.1, 0, 1) : 0), slam = (st === 'a4' && o.act > 0) ? 1 : 0, pw = Math.max(o.glow || 0, raiseUp, st === 'a1' ? w : 0);
    // cape qui réagit aux mouvements
    ctx.save(); const cw = Math.sin(o.t * 3) * 4 + (o.moving ? 10 : 0) * -d;
    ctx.fillStyle = '#0b2a66'; ctx.strokeStyle = '#05122e'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(22, -22); ctx.quadraticCurveTo(34 + cw, 14, 30 + cw * 1.6, 46); ctx.quadraticCurveTo(10 + cw, 40 + Math.sin(o.t * 4) * 3, 0, 46); ctx.quadraticCurveTo(-10 + cw * 0.6, 40 + Math.sin(o.t * 4 + 1) * 3, -30 + cw * 1.6, 46); ctx.quadraticCurveTo(-34 + cw, 14, -22, -22); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30 + cw * 1.6, 45); ctx.quadraticCurveTo(0, 40 + Math.sin(o.t * 4) * 3, 30 + cw * 1.6, 45); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(0, kneel * 14);
    // jambes
    ctx.fillStyle = '#1a2036'; for (const [sx, k] of [[-11, sw > 0 ? 0 : 2], [3, sw > 0 ? 2 : 0]]) { rr(ctx, sx, 10 + k, 10, 20, 3); ctx.fill(); ctx.strokeStyle = '#05070b'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = C.gold; ctx.fillRect(sx + 1, 14 + k, 8, 5); ctx.fillStyle = '#1a2036'; }
    // torse : armure royale or et bleu
    const g = ctx.createLinearGradient(0, -24, 0, 14); g.addColorStop(0, '#2c5db8'); g.addColorStop(1, '#16367a'); ctx.fillStyle = g; rr(ctx, -22, -24 + br * 0.4, 44, 38, 9); ctx.fill(); ctx.strokeStyle = '#05122e'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(14, -20); ctx.lineTo(10, -6); ctx.lineTo(0, 2); ctx.lineTo(-10, -6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C.gold2; ctx.stroke();
    glow(ctx, 0, -9, 16 + pw * 14, GB, 0.55 + pw * 0.3); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -9, 4.5, 0, TAU); ctx.fill();
    ctx.fillStyle = C.gold; ctx.fillRect(-22, 8, 44, 5); for (let i = -2; i <= 2; i++) ctx.fillRect(i * 8 - 1.5, 8, 3, 5);
    // épaulières à pointes
    for (const sd of [-1, 1]) { ctx.fillStyle = C.gold; ctx.strokeStyle = C.gold2; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sd * 18, -26); ctx.quadraticCurveTo(sd * 40, -30, sd * 36, -4); ctx.lineTo(sd * 22, -10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.moveTo(sd * 34, -26); ctx.lineTo(sd * 44, -38); ctx.lineTo(sd * 30, -30); ctx.fill(); ctx.strokeStyle = '#6ec8ff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sd * 24, -20); ctx.lineTo(sd * 30, -14); ctx.lineTo(sd * 26, -8); ctx.stroke(); }
    // bras libre (chaînes : tendu vers l'avant)
    ctx.save(); ctx.translate(-d * 22, -12); ctx.rotate(-d * (st === 'a3' ? -1.5 + w * 0.2 : 0.35)); ctx.fillStyle = '#16367a'; rr(ctx, -5, 0, 10, 24, 4); ctx.fill(); ctx.strokeStyle = '#05122e'; ctx.stroke(); ctx.fillStyle = C.gold; ctx.fillRect(-5, 10, 10, 5); if (st === 'a3') { glow(ctx, 0, 28, 20, GB, 0.5 + w * 0.4); } ctx.restore();
    // tête : heaume ailé, yeux électriques
    ctx.fillStyle = '#12306e'; rr(ctx, -14, -46 + br * 0.4, 28, 26, 9); ctx.fill(); ctx.strokeStyle = '#05122e'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(-14, -38); ctx.lineTo(-30, -52); ctx.lineTo(-26, -34); ctx.lineTo(-14, -30); ctx.moveTo(14, -38); ctx.lineTo(30, -52); ctx.lineTo(26, -34); ctx.lineTo(14, -30); ctx.fill(); ctx.beginPath(); ctx.moveTo(-3, -46); ctx.lineTo(0, -62); ctx.lineTo(3, -46); ctx.fill();
    ctx.fillStyle = '#03050a'; ctx.fillRect(-11, -37, 22, 8); ctx.fillStyle = '#fff'; ctx.fillRect(-10, -36, 8, 5); ctx.fillRect(2, -36, 8, 5); glow(ctx, -6, -33, 14, GW, 0.85); glow(ctx, 6, -33, 14, GW, 0.85);
    // marteau de guerre divin
    ctx.save(); const hx = d * 30, hy = -10;
    let rot = d * 0.28; if (st === 'a2' || st === 'a5') rot = d * (0.28 - w * 0.28); else if (st === 'a4') rot = d * (0.28 - (slam ? -0.9 : w * 0.9)); else if (st === 'a1') rot = d * (-0.9 + w * 0.2);
    ctx.translate(hx, hy - raiseUp * 18 + (slam ? 20 : 0)); ctx.rotate(rot); hammer(ctx, o, 62, raiseUp, pw); ctx.restore();
    ctx.restore();
  };

  // ---------- point d'entrée du rendu d'un ennemi ----------
  WB.roadDrawFoe = function (ctx, f, G, time) {
    const R = f.road, cls = R.cls, boss = cls === 'gardien' || cls === 'seigneur', dir = f.face.x >= 0 ? 1 : -1;
    const sp = R.spawnT > 0 ? 1 - R.spawnT / (boss ? 1.6 : 0.9) : 1, sc = (f.scale || 1) * (cls === 'gardien' ? 1 : 1) * (cls === 'gardien' ? 0.72 : cls === 'seigneur' ? 0.62 : 1);
    let alpha = clamp(sp * 1.4, 0, 1); if (f.hurtT > 0.35 && !boss) alpha *= 0.85;
    const fl = R.float || 0, py = f.y - fl * 30;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.beginPath(); ctx.ellipse(f.x, f.y + 20 * sc, 22 * sc * (1 - fl * 0.2), 8 * sc, 0, 0, TAU); ctx.fill();
    if (R.glow > 0 || (cls === 'gardien' && (R.st === 'cwind' || R.st === 'charge'))) { const a = cls === 'gardien' ? (R.st === 'charge' ? 1 : R.anim) : R.glow; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(70,160,255,' + 0.25 * a + ')'; ctx.beginPath(); ctx.ellipse(f.x, f.y + 22 * sc, 60 * sc * (1 + a * 0.3), 22 * sc, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.translate(f.x + (f.hurtT > 0.4 ? Math.sin(time * 60) * 2 : 0), py - 6 * sc * (cls === 'seigneur' ? 0 : 0)); ctx.scale(sc * (1 + (1 - sp) * 0.3), sc * (sp * 0.4 + 0.6)); ctx.globalAlpha = alpha;
    const o = { dir: dir, walk: f.walk, anim: R.anim || 0, act: R.hitT || 0, hurt: f.hurtT > 0, flash: f.flash > 0, t: time + f.id, spark: R.spark || 0, st: R.st, glow: R.glow || 0, moving: f.moving, stunned: R.st === 'stun', charging: R.st === 'charge', cwind: R.st === 'cwind', swing: R.st === 'swing' };
    if (cls === 'seigneur' && R.st === 'a1') o.anim = R.anim;
    if (R.st === 'wind' && cls !== 'archer' && cls !== 'brute' && cls !== 'mage') o.anim = 1 - (R.wt || 0) / (FPw(cls) || 1);
    BODY[cls](ctx, o);
    if (f.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; BODY[cls](ctx, Object.assign({}, o, { glow: 0 })); }
    ctx.restore();
    // barre de vie des sbires (les boss ont la barre en haut de l'écran)
    if (!boss && f.hp < f.maxhp) { const w = 36, x = f.x - w / 2, y = f.y - 44 * f.scale; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 1, y - 1, w + 2, 6); ctx.fillStyle = '#ff6a5a'; ctx.fillRect(x, y, w * clamp(f.hp / f.maxhp, 0, 1), 4); }
    // lien d'énergie du Gardien blindé vers les sbires qu'il protège
    if (cls === 'guard') for (const o2 of G.road.foes) if (o2.alive && o2 !== f && o2.road.shielded > 0) { ctx.save(); ctx.globalAlpha = 0.5; bolt(ctx, f.x, f.y - 10, o2.x, o2.y - 10, time, 8, 1.4); ctx.restore(); }
    if (cls === 'seigneur' && R.st === 'a5') { glow(ctx, f.x, py - 70, 90, GW, 0.18 + 0.2 * R.float); }
  };
  function FPw(cls) { const P = WB.FOE[cls]; return P && (P.wind || P.swing || P.charge) || 1; }

  // cadavres : désintégration en étincelles
  function drawCorpse(ctx, c) {
    const u = c.t / c.life, big = c.cls === 'gardien' || c.cls === 'seigneur', sc = (c.scale || 1) * (big ? 0.62 : 1);
    ctx.save(); ctx.translate(c.x, c.y - u * 14); ctx.scale(sc, sc * (1 - u * 0.25)); ctx.globalAlpha = 1 - u;
    BODY[c.cls](ctx, { dir: c.face.x >= 0 ? 1 : -1, walk: 0, anim: 0, act: 0, t: c.t * 6, spark: 0, st: 'idle', glow: 0, dead: big ? 1 : 0 });
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - u) * 0.6; glow(ctx, 0, -10, 40 + u * 30, GB, 0.6); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const a = i * 0.8 + c.t * 2, r = u * 50; ctx.fillStyle = 'rgba(160,220,255,' + (1 - u) + ')'; ctx.fillRect(c.x + Math.cos(a) * r - 1.5, c.y - u * 50 - Math.sin(a * 1.3) * r * 0.5, 3, 3); } ctx.restore();
  }

  // ---------- attaques : couche du sol (sous les combattants) ----------
  const prevTrails = WB.drawTrails;
  WB.drawTrails = function (ctx, G, time) {
    if (prevTrails) prevTrails(ctx, G, time);
    const R = G.road; if (!R) return;
    if (WB.roadObjDraw) WB.roadObjDraw(ctx, G, time, 'ground');
    for (const e of R.ents) {
      if (e.type === 'zone') { const warn = e.t < e.warn, a = warn ? 0.18 + 0.12 * Math.sin(time * 14) : 0.3; ctx.save(); ctx.fillStyle = 'rgba(80,170,255,' + a + ')'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.fill(); ctx.strokeStyle = warn ? 'rgba(255,230,120,.95)' : 'rgba(180,230,255,.9)'; ctx.lineWidth = 3; if (warn) ctx.setLineDash([12, 8]); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = 'rgba(150,210,255,.7)'; ctx.lineWidth = 1.6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.3 + i * 0.25), 0, TAU); ctx.stroke(); } if (!warn) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) bolt(ctx, e.x + Math.cos(time * 3 + i * 2) * e.r * 0.6, e.y + Math.sin(time * 3 + i * 2) * e.r * 0.6, e.x + Math.cos(time * 5 + i * 2.4) * e.r * 0.2, e.y + Math.sin(time * 5 + i * 2.4) * e.r * 0.2, time + i, 8, 1.4); } else { ctx.fillStyle = 'rgba(255,230,120,.9)'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', e.x, e.y + 6); } ctx.restore(); }
      else if (e.type === 'strike' && e.t >= 0 && e.t < e.warn) { const u = e.t / e.warn; ctx.save(); ctx.strokeStyle = 'rgba(255,226,120,' + (0.55 + 0.4 * Math.sin(time * 16)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,200,90,' + 0.12 * u + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(255,226,120,.8)'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * u, 0, TAU); ctx.stroke(); ctx.restore(); }
      else if (e.type === 'judge' && e.t < e.warn) { const u = e.t / e.warn; ctx.save(); ctx.fillStyle = 'rgba(255,70,50,' + (0.14 + 0.1 * Math.sin(time * 12)) + ')'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,110,80,.95)'; ctx.lineWidth = 4; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -time * 40; ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,230,160,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * u, 0, TAU); ctx.stroke(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + time; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * e.r * 0.8, e.y + Math.sin(a) * e.r * 0.8); ctx.lineTo(e.x + Math.cos(a) * e.r * 0.95, e.y + Math.sin(a) * e.r * 0.95); ctx.stroke(); } ctx.restore(); }
      else if (e.type === 'cracks') { const u = e.t / e.life, a = 1 - u, n = e.small ? 8 : 12, L = e.small ? 150 : 260; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const ang = i * TAU / n + e.seed, l = L * (0.6 + ((Math.sin(e.seed + i * 5.3) + 1) / 2) * 0.5) * Math.min(1, e.t * 6); zig(ctx, e.x, e.y, e.x + Math.cos(ang) * l, e.y + Math.sin(ang) * l, 6, 12, e.seed + i, 'rgba(110,200,255,' + a * 0.9 + ')', 2.4); } ctx.restore(); }
      else if (e.type === 'smoke') { const u = e.t / e.life; ctx.save(); for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(40,46,62,' + 0.32 * (1 - u) + ')'; ctx.beginPath(); ctx.arc(e.x + Math.sin(i * 2.1 + e.t) * 18, e.y - u * 40 - i * 6, (e.big ? 34 : 20) * (0.5 + u), 0, TAU); ctx.fill(); } ctx.restore(); }
      else if (e.type === 'bind') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = e.t * 3 + i * TAU / 4; zig(ctx, e.who.x + Math.cos(a) * 30, e.who.y + Math.sin(a) * 18, e.who.x + Math.cos(a + 1) * 30, e.who.y + Math.sin(a + 1) * 18, 5, 4, e.t * 9 + i, 'rgba(160,220,255,.9)', 2); } ctx.restore(); }
    }
    // lignes de visée : archers et Gardien en préparation
    for (const f of R.foes) { if (!f.alive) continue; const r = f.road;
      if (r.cls === 'archer' && r.st === 'wind' && r.aim) { ctx.save(); ctx.strokeStyle = 'rgba(120,210,255,' + (0.25 + 0.5 * r.anim) + ')'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(f.x, f.y); const vx = r.aim.x - f.x, vy = r.aim.y - f.y, l = Math.hypot(vx, vy) || 1; ctx.lineTo(f.x + vx / l * 520, f.y + vy / l * 520); ctx.stroke(); ctx.restore(); }
      if (r.cls === 'gardien' && r.st === 'cwind' && r.cdir) { ctx.save(); const a = 0.3 + 0.5 * r.anim; const g = ctx.createLinearGradient(f.x, f.y, f.x + r.cdir.x * 640, f.y + r.cdir.y * 640); g.addColorStop(0, 'rgba(255,120,80,' + a + ')'); g.addColorStop(1, 'rgba(255,120,80,0)'); ctx.strokeStyle = g; ctx.lineWidth = 2 * f.r; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + r.cdir.x * 640, f.y + r.cdir.y * 640); ctx.stroke(); ctx.restore(); }
      if (r.cls === 'gardien' && r.trail) for (const p of r.trail) { p.t += 0.016; }
      if (r.cls === 'brute' && r.st === 'wind') { ctx.save(); ctx.strokeStyle = 'rgba(255,230,120,.8)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(f.x, f.y + 8, WB.FOE.brute.slamR, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,200,90,' + 0.12 * r.anim + ')'; ctx.fill(); ctx.restore(); }
      if (r.cls === 'seigneur' && r.st === 'a1' && r.aim && r.wt > 0) { ctx.save(); const vx = r.aim.x - f.x, vy = r.aim.y - f.y, l = Math.hypot(vx, vy) || 1, lock = r.wt < WB.FOE.seigneur.a1.lock; ctx.strokeStyle = lock ? 'rgba(255,90,70,.9)' : 'rgba(150,215,255,.55)'; ctx.lineWidth = lock ? 3 : 2; ctx.setLineDash(lock ? [] : [10, 8]); ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + vx / l * 1100, f.y + vy / l * 1100); ctx.stroke(); ctx.restore(); }
      if (r.cls === 'seigneur' && r.st === 'a4' && r.step === 0) { ctx.save(); ctx.strokeStyle = 'rgba(255,230,120,.85)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.arc(f.x, f.y + 14, WB.FOE.seigneur.a4.R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,230,160,.9)'; ctx.beginPath(); ctx.arc(f.x, f.y + 14, WB.FOE.seigneur.a4.R * (1 - r.anim), 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,200,90,' + 0.1 * r.anim + ')'; ctx.beginPath(); ctx.arc(f.x, f.y + 14, WB.FOE.seigneur.a4.R, 0, TAU); ctx.fill(); ctx.restore(); }
    }
    for (const c of R.corpses) drawCorpse(ctx, c);
  };

  // ---------- attaques : couche haute ----------
  const prevHands = WB.drawHands;
  WB.drawHands = function (ctx, G, time) {
    if (prevHands) prevHands(ctx, G, time);
    const R = G.road; if (!R) return;
    if (WB.roadObjDraw) WB.roadObjDraw(ctx, G, time, 'top');
    ctx.save();
    for (const e of R.ents) {
      switch (e.type) {
        case 'bolt': { ctx.globalCompositeOperation = 'lighter'; for (let i = 1; i < e.trail.length; i++) { ctx.strokeStyle = 'rgba(110,200,255,' + (i / e.trail.length) * 0.6 + ')'; ctx.lineWidth = 2 + i * 0.5; ctx.beginPath(); ctx.moveTo(e.trail[i - 1].x, e.trail[i - 1].y); ctx.lineTo(e.trail[i].x, e.trail[i].y); ctx.stroke(); } glow(ctx, e.x, e.y, 20, GB, 0.8); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x, e.y, 4, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; break; }
        case 'shock': case 'wave': { const big = e.type === 'wave', a = 1 - e.r / e.maxR * 0.5; ctx.strokeStyle = 'rgba(150,220,255,' + a + ')'; ctx.lineWidth = big ? 14 : 8; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,255,255,' + a * 0.7 + ')'; ctx.lineWidth = big ? 5 : 3; ctx.stroke(); for (let i = 0; i < (big ? 10 : 6); i++) { const ang = i * TAU / (big ? 10 : 6) + e.t * 2; bolt(ctx, e.x + Math.cos(ang) * e.r, e.y + Math.sin(ang) * e.r, e.x + Math.cos(ang + 0.2) * (e.r + 24), e.y + Math.sin(ang + 0.2) * (e.r + 24), e.t + i, 5, 1.4); } ctx.globalCompositeOperation = 'source-over'; break; }
        case 'strike': if (e.t >= e.warn && e.t < e.life) { const u = (e.t - e.warn) / (e.life - e.warn); ctx.globalAlpha = 1 - u * 0.6; bolt(ctx, e.x + 40, e.y - 700, e.x, e.y, e.t, 40, 5); glow(ctx, e.x, e.y, e.r * 1.3, GW, 0.8 * (1 - u)); ctx.globalAlpha = 1; } break;
        case 'judge': if (e.t >= e.warn && e.t < e.life) { const u = (e.t - e.warn) / (e.life - e.warn); ctx.globalAlpha = 1 - u * 0.7; for (let k = 0; k < 3; k++) bolt(ctx, e.x + (k - 1) * 70, e.y - 900, e.x + (k - 1) * 14, e.y, e.t + k, 60, 12 - k * 3); glow(ctx, e.x, e.y, e.r * 1.8, GW, 1 - u); ctx.globalAlpha = 1; } break;
        case 'beam': { const a = 1 - e.t / e.life; ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(80,170,255,.7)'; ctx.lineWidth = e.w * 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.ex, e.ey); ctx.stroke(); ctx.strokeStyle = '#e6f8ff'; ctx.lineWidth = e.w * 0.5; ctx.stroke(); bolt(ctx, e.x, e.y, e.ex, e.ey, e.t, 10, 2); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; break; }
        case 'chain': { ctx.globalCompositeOperation = 'lighter'; const L = e.links; for (let i = 1; i < L.length; i++) { const k = i / L.length, w = Math.sin(e.t * 14 + i * 0.9 + e.ph) * 9; const nx = L[i].x + w * -(e.vy / 400), ny = L[i].y + w * (e.vx / 400); ctx.fillStyle = 'rgba(170,225,255,' + k + ')'; ctx.save(); ctx.translate(nx, ny); ctx.rotate(Math.atan2(e.vy, e.vx) + (i % 2 ? Math.PI / 2 : 0)); ctx.strokeStyle = 'rgba(190,235,255,' + k + ')'; ctx.lineWidth = 2.4; rr(ctx, -6, -3.5, 12, 7, 3); ctx.stroke(); ctx.restore(); if (i % 3 === 0) { ctx.fillStyle = 'rgba(255,255,255,' + k + ')'; ctx.fillRect(nx + Math.sin(i * 7) * 6, ny + Math.cos(i * 5) * 6, 2, 2); } } ctx.strokeStyle = 'rgba(100,180,255,.5)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(e.ox, e.oy); for (let i = 0; i < L.length; i += 2) ctx.lineTo(L[i].x, L[i].y); ctx.stroke(); glow(ctx, e.x, e.y, 26, GB, 0.8); ctx.globalCompositeOperation = 'source-over'; break; }
        case 'flashRing': { const u = e.t / e.life; ctx.globalCompositeOperation = 'lighter'; glow(ctx, e.x, e.y, e.r * (0.8 + u * 0.6), GW, 0.7 * (1 - u)); ctx.globalCompositeOperation = 'source-over'; break; }
        case 'spark': { const u = e.t / e.life; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u * u; bolt(ctx, e.x + 10, e.y - 400, e.x, e.y, e.t, 24, 5); glow(ctx, e.x, e.y, 60, GW, 0.7 * (1 - u)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; break; }
        case 'blink': { const u = e.t / e.life; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u; bolt(ctx, e.x0, e.y0, e.x1, e.y1, e.t, 30, 4); glow(ctx, e.x0, e.y0, 50, GB, 0.6); glow(ctx, e.x1, e.y1, 60, GW, 0.7); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; break; }
        case 'conv': { const u = e.t / e.life; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u * 0.4; bolt(ctx, e.x, e.y, e.x + (e.tx - e.x) * u, e.y + (e.ty - e.y) * u, e.t, 18, 2.4); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; break; }
      }
    }
    // traînée électrique du Gardien pendant la charge
    for (const f of R.foes) if (f.alive && f.road.cls === 'gardien' && f.road.trail) { const T = f.road.trail; ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < T.length; i++) { const k = i / T.length; ctx.fillStyle = 'rgba(100,190,255,' + 0.22 * k + ')'; ctx.beginPath(); ctx.ellipse(T[i].x, T[i].y + 6, 40 * k + 8, 18 * k + 4, 0, 0, TAU); ctx.fill(); } if (f.road.st !== 'charge' && T.length) T.shift(); ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore();
  };

  // ---------- gouffre ----------
  WB.roadChasm = function (ctx, X, Y, time, tx, ty) {
    ctx.fillStyle = '#05070d'; ctx.fillRect(X, Y, TS, TS);
    const ph = time * 0.8 + tx * 0.9 + ty * 1.3, a = 0.07 + 0.05 * Math.sin(ph);
    ctx.fillStyle = 'rgba(70,110,230,' + a + ')'; ctx.beginPath(); ctx.ellipse(X + 32 + Math.sin(ph) * 10, Y + 32 + Math.cos(ph * 1.3) * 8, 22, 14, ph * 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(X, Y, TS, 6);
    if ((tx * 31 + ty * 17) % 9 === 0) { ctx.strokeStyle = 'rgba(100,180,255,' + (0.15 + 0.15 * Math.sin(time * 6 + tx)) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X + 10, Y + 54); ctx.lineTo(X + 24, Y + 34); ctx.lineTo(X + 20, Y + 20); ctx.stroke(); }
  };

  // ---------- ambiance : pluie, nuages, éclairs, lumières ----------
  function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  const prevOverlay = WB.ui && WB.ui.drawWorldOverlay;
  if (WB.ui) WB.ui.drawWorldOverlay = function (ctx, G, time) {
    if (prevOverlay) prevOverlay(ctx, G, time);
    const R = G.road; if (!R || !G.view) return;
    const v = G.view, W = G.world, storm = R.storm || 0.35;
    ctx.save();
    // ombres de nuages en mouvement, à deux profondeurs
    for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) { const par = k ? 0.7 : 0.4, sp = (k ? 18 : 9), cx0 = ((hash(i + k * 9) * 4200 + time * sp) % 5200) - 300 + v.x0 * (1 - par) - 0, cy0 = hash(i * 3 + k) * 2800 + v.y0 * (1 - par); ctx.fillStyle = 'rgba(4,8,20,' + (0.10 + storm * 0.09) + ')'; ctx.beginPath(); ctx.ellipse(cx0 + v.x0 * 0, cy0, 380, 170, 0, 0, TAU); ctx.fill(); }
    // assombrissement général lié à l'orage
    ctx.fillStyle = 'rgba(2,6,18,' + (0.1 + storm * 0.22 + (R.sky || 0) * 0.28) + ')'; ctx.fillRect(v.x0, v.y0, v.w, v.h);
    // pluie
    ctx.strokeStyle = 'rgba(170,210,255,.38)'; ctx.lineWidth = 1.3; ctx.beginPath();
    const n = Math.min(160, Math.floor(v.w * v.h / 8000));
    for (let i = 0; i < n; i++) { const sx = hash(i) * v.w, sy = ((hash(i + 50) * v.h) + time * (900 + hash(i + 9) * 300)) % v.h, x = v.x0 + sx, y = v.y0 + sy; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); }
    ctx.stroke();
    // lueurs des tours qui attirent la foudre et arcs occasionnels
    if (W.towers) for (const t of W.towers) { if (t.x < v.x0 - 80 || t.x > v.x0 + v.w + 80 || t.y < v.y0 - 140 || t.y > v.y0 + v.h + 80) continue; ctx.globalCompositeOperation = 'lighter'; glow(ctx, t.x, t.y - 92, 34 + Math.sin(time * 5 + t.x) * 6, GB, 0.5); if (Math.sin(time * 1.7 + t.x * 0.01) > 0.93) bolt(ctx, t.x, t.y - 96, t.x + 40, t.y - 150, time, 8, 1.6); ctx.globalCompositeOperation = 'source-over'; }
    // éclairs lointains dans le ciel : aux bords supérieurs de la vue
    R.lt = (R.lt || 0) - 0.016; if (R.lt <= 0) { R.lt = 2.2 + Math.random() * 4.5; R.bolt = { x: v.x0 + Math.random() * v.w, t: 0, life: 0.35 }; R.flash = Math.max(R.flash || 0, 0.28); G.sfx('el_thunder', 0.25); }
    if (R.bolt) { R.bolt.t += 0.016; if (R.bolt.t > R.bolt.life) R.bolt = null; else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - R.bolt.t / R.bolt.life; bolt(ctx, R.bolt.x, v.y0 - 20, R.bolt.x + 60, v.y0 + v.h * 0.3, R.bolt.t, 50, 3.4); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } }
    if (R.flash > 0.01) { ctx.fillStyle = 'rgba(200,225,255,' + R.flash * 0.35 + ')'; ctx.fillRect(v.x0, v.y0, v.w, v.h); }
    // vignette
    const g = ctx.createRadialGradient(v.cx || v.x0 + v.w / 2, v.cy || v.y0 + v.h / 2, Math.min(v.w, v.h) * 0.35, v.x0 + v.w / 2, v.y0 + v.h / 2, Math.max(v.w, v.h) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,.45)'); ctx.fillStyle = g; ctx.fillRect(v.x0, v.y0, v.w, v.h);
    ctx.restore();
    if (WB.roadObjDraw) WB.roadObjDraw(ctx, G, time, 'overlay');
  };
})(window.WB);
