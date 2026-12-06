'use strict';
// Road Game : rendu 2D des ennemis, des boss, des attaques et de l'ambiance du Royaume de la Foudre
window.WB = window.WB || {};
(function (WB) {
  const TAU = Math.PI * 2, TS = 64;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const C = { blue: '#4fc3ff', ice: '#bfe9ff', white: '#f2fbff', deep: '#0b2a66', vio: '#9a7bff', gold: '#e7b94a', gold2: '#a8801f', steel: '#2d3648', steel2: '#47536e', dark: '#171c2a' };
  // ---------- thème de glace : les sbires gardent leur anatomie ronde, seules les couleurs passent au givre ----------
  const C_STORM = Object.assign({}, C), C_ICE = { blue: '#7fe3ff', ice: '#e4f8ff', white: '#ffffff', deep: '#123a6a', vio: '#b9d4ff', gold: '#e7b94a', gold2: '#a8801f', steel: '#aebfd8', steel2: '#c8d8ee', dark: '#4a5a78' };
  let ICE = false; const KC = {};
  function K(h) {
    if (!ICE) return h; let v = KC[h]; if (v) return v;
    const r = parseInt(h.substr(1, 2), 16) / 255, g = parseInt(h.substr(3, 2), 16) / 255, b = parseInt(h.substr(5, 2), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let s2 = mx === mn ? 0 : (l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn)); s2 *= 0.55; const hh = 0.56, L = Math.min(0.9, l * 1.1 + 0.2);
    const q = L < 0.5 ? L * (1 + s2) : L + s2 - L * s2, p2 = 2 * L - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
    const hx = x => ('0' + Math.round(x * 255).toString(16)).slice(-2); return (KC[h] = '#' + hx(f(hh + 1 / 3)) + hx(f(hh)) + hx(f(hh - 1 / 3)));
  }
  WB.roadIceLook = function (on) { ICE = !!on; Object.assign(C, on ? C_ICE : C_STORM); };
  function frost(ctx, cls, o) {   // éclats de cristal sur les épaules et brume froide : même silhouette ronde, ambiance de glace
    const k = cls === 'brute' || cls === 'guard' ? 1.25 : 1, t = o.t || 0;
    ctx.save(); ctx.fillStyle = 'rgba(235,250,255,.92)'; ctx.strokeStyle = '#7fc4e8'; ctx.lineWidth = 1.2;
    for (const [x, y, h, w] of [[-13 * k, -13 * k, 11, 4], [-8 * k, -17 * k, 7, 3], [13 * k, -12 * k, 10, 4], [9 * k, -17 * k, 6, 3]]) { ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.globalAlpha = 0.28 + 0.1 * Math.sin(t * 2); ctx.fillStyle = '#d8f2ff'; ctx.beginPath(); ctx.ellipse(0, 14 * k, 17 * k, 5, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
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
  WB.ROAD_BODY = BODY;
  // ---------- sbires : anatomie ronde WARBLAST (corps rond, mains et pieds rattachés, pas de bâtons) ----------
  function eyes(ctx, d, y, w, h, col, gl) {   // visière sombre + deux yeux lumineux qui regardent vers d
    ctx.fillStyle = '#080b14'; ctx.beginPath(); ctx.ellipse(d * 2, y, w, h, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(d * 2 - w * 0.4, y, w * 0.22, h * 0.5, 0, 0, TAU); ctx.ellipse(d * 2 + w * 0.4, y, w * 0.22, h * 0.5, 0, 0, TAU); ctx.fill();
    if (gl) glow(ctx, d * 2, y, w * 1.5, GB, 0.45);
  }
  function stepFeet(ctx, o, fx, fy, rx, ry, col, cap) {   // deux pieds ronds qui alternent, petit rebond du corps géré par l'appelant
    const s = Math.sin(o.walk), mv = o.moving ? 1 : 0;
    foot(ctx, -fx, fy + (mv ? Math.max(0, s) * -3 : 0), rx, ry, col, '#0a0d15', cap);
    foot(ctx, fx, fy + (mv ? Math.max(0, -s) * -3 : 0), rx, ry, col, '#0a0d15', cap);
  }
  BODY.soldier = function (ctx, o) {
    const d = o.dir, wind = o.anim, act = o.act > 0 ? 1 : 0, bob = o.moving ? Math.abs(Math.sin(o.walk)) * -2 : Math.sin(o.t * 2.2) * 0.8;
    stepFeet(ctx, o, 8, 14, 7, 5, C.steel, C.blue);
    ctx.save(); ctx.translate(0, -3 + bob); ctx.scale(1 + wind * 0.04, 1 - wind * 0.05 + act * 0.05);
    ball(ctx, 16, 15, K('#6d7da0'), C.steel, K('#0d111b'), 3);
    ctx.fillStyle = C.blue; ctx.beginPath(); ctx.ellipse(0, 9, 8, 3, 0, 0, Math.PI); ctx.fill(); glow(ctx, 0, 8, 10, GB, 0.5);   // ceinture lumineuse
    ctx.fillStyle = K('#3a455c'); ctx.beginPath(); ctx.ellipse(0, -9, 13, 8, 0, Math.PI, TAU); ctx.fill(); ctx.strokeStyle = K('#0d111b'); ctx.lineWidth = 2.4; ctx.stroke();   // casque
    eyes(ctx, d, -4, 9, 4.6, K('#8fe6ff'), true);
    ctx.restore();
    // main libre (balancier) et main d'attaque : se lève pendant la préparation puis frappe
    mitt(ctx, -d * 17, 0 + Math.sin(o.walk) * 2 * (o.moving ? 1 : 0), 6, C.steel2, K('#0d111b'), -d, C.blue);
    const hx = d * (17 + act * 9), hy = -2 - wind * 14 + act * 16;
    mitt(ctx, hx, hy, 7, C.steel2, K('#0d111b'), d, C.blue);
    if (wind > 0.2 || act) { ctx.save(); ctx.translate(hx + d * 8, hy); arcs(ctx, 0, 0, 16, 2, o.t, 1.4); ctx.restore(); }
  };
  BODY.archer = function (ctx, o) {
    const d = o.dir, ch = o.anim, bob = o.moving ? Math.abs(Math.sin(o.walk)) * -2 : Math.sin(o.t * 2.6) * 0.7;
    stepFeet(ctx, o, 6, 13, 5.5, 4.2, K('#10141f'), null);
    ctx.save(); ctx.translate(0, -4 + bob);
    ball(ctx, 13, 13, K('#46506f'), K('#1f2433'), K('#0a0d15'), 3);
    // capuche pointue arrondie
    ctx.fillStyle = K('#242a3c'); ctx.beginPath(); ctx.moveTo(-12, -4); ctx.quadraticCurveTo(-8, -20, 0, -23); ctx.quadraticCurveTo(8, -20, 12, -4); ctx.quadraticCurveTo(0, -10, -12, -4); ctx.fill(); ctx.strokeStyle = K('#0a0d15'); ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = K('#05070c'); ctx.beginPath(); ctx.ellipse(d * 1.5, -1, 8, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = K('#9fe8ff'); ctx.beginPath(); ctx.arc(d * 1.5 - 3, -1, 1.9, 0, TAU); ctx.arc(d * 1.5 + 3, -1, 1.9, 0, TAU); ctx.fill(); glow(ctx, d * 1.5, -1, 11, GB, 0.5);
    ctx.fillStyle = C.blue; ctx.fillRect(-1.5, 7, 3, 5);
    ctx.restore();
    // arc énergétique tenu à bout de bras, corde tirée par l'autre main
    ctx.save(); ctx.translate(d * 20, -5); ctx.strokeStyle = C.ice; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-d * 4, 0, 19, d > 0 ? -1.2 : Math.PI - 1.2 + 0.4, d > 0 ? 1.2 : Math.PI + 1.2 - 0.4); ctx.stroke();
    glow(ctx, 0, 0, 24, GB, 0.25 + ch * 0.4);
    const pull = ch * 10; ctx.strokeStyle = 'rgba(200,235,255,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-d * 1, -17); ctx.lineTo(-d * (6 + pull), 0); ctx.lineTo(-d * 1, 17); ctx.stroke();
    if (ch > 0.05) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-d * (6 + pull), 0); ctx.lineTo(d * 20, 0); ctx.stroke(); glow(ctx, d * 20, 0, 10, GW, 0.5 + ch * 0.4); }
    mitt(ctx, 0, 0, 5.5, K('#46506f'), K('#0a0d15'), d, null);            // main avant sur l'arc
    mitt(ctx, -d * (6 + pull), 0, 5, K('#46506f'), K('#0a0d15'), d, null);   // main qui tire la corde
    ctx.restore();
  };
  BODY.brute = function (ctx, o) {
    // Mini-boss niveau 1 : armure de foudre lisible, casque fermé sans bouche,
    // silhouette compacte et marteau-hache clairement tenu pendant le déplacement.
    const d = o.dir, w = o.anim, act = o.act > 0, t = o.t || 0;
    const bob = o.moving ? Math.abs(Math.sin(o.walk)) * -3 : Math.sin(t * 1.8) * 1.1;
    const stride = o.moving ? Math.sin(o.walk) : 0;
    stepFeet(ctx, o, 13, 17, 11, 7, '#20283a', '#ffd45c');
    // Arme derrière le corps : manche + tête de marteau-hache.
    ctx.save(); ctx.translate(d * 25, -3 + bob + act * 4); ctx.rotate(d * (-0.28 + w * 0.5 + (o.moving ? stride * 0.08 : 0)));
    ctx.strokeStyle = '#20283a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, 22); ctx.lineTo(8, -34); ctx.stroke();
    ctx.strokeStyle = '#ffd45c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-2, 18); ctx.lineTo(8, -30); ctx.stroke();
    ctx.fillStyle = '#35445d'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(18, -43); ctx.lineTo(27, -32); ctx.lineTo(16, -18); ctx.lineTo(-10, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd45c'; ctx.beginPath(); ctx.moveTo(17, -42); ctx.lineTo(34, -49); ctx.lineTo(29, -29); ctx.lineTo(17, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.translate(0, -2 + bob); ctx.scale(1 + w * 0.035, 1 - w * 0.035 + (act ? 0.06 : 0));
    // Plastron massif en trois plaques distinctes.
    ball(ctx, 25, 23, '#66758e', '#263249', '#101827', 3.4);
    ctx.fillStyle = '#3b4961'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(-22, -13); ctx.lineTo(-15, -25); ctx.lineTo(-4, -20); ctx.lineTo(0, -10); ctx.lineTo(-8, 5); ctx.lineTo(-23, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -13); ctx.lineTo(15, -25); ctx.lineTo(4, -20); ctx.lineTo(0, -10); ctx.lineTo(8, 5); ctx.lineTo(23, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#202b40'; ctx.beginPath(); ctx.moveTo(-15, -17); ctx.lineTo(0, -23); ctx.lineTo(15, -17); ctx.lineTo(12, 5); ctx.lineTo(0, 13); ctx.lineTo(-12, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Noyau électrique central.
    glow(ctx, 0, -3, 25, 'rgba(255,210,80,A)', 0.55 + 0.18 * Math.sin(t * 8));
    ctx.fillStyle = '#fff2a6'; ctx.strokeStyle = '#d99b22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(9, -3); ctx.lineTo(0, 9); ctx.lineTo(-9, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Casque fermé : deux yeux lumineux, aucun nez ni bouche.
    ctx.fillStyle = '#202a40'; ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-17, -23); ctx.lineTo(-12, -39); ctx.lineTo(-4, -34); ctx.lineTo(0, -42); ctx.lineTo(5, -34); ctx.lineTo(13, -39); ctx.lineTo(18, -22); ctx.lineTo(14, -9); ctx.lineTo(0, -5); ctx.lineTo(-14, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd45c'; ctx.shadowColor = '#ffd45c'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(-11, -22); ctx.lineTo(-2, -19); ctx.lineTo(-5, -15); ctx.lineTo(-12, -17); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(11, -22); ctx.lineTo(2, -19); ctx.lineTo(5, -15); ctx.lineTo(12, -17); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    // Cornes courtes, épaulières et rivets : lecture nette de l'équipement.
    ctx.fillStyle = '#596982'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.5;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 12, -31); ctx.lineTo(sd * 21, -44); ctx.lineTo(sd * 18, -25); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#ffd45c'; for (const x of [-18, 18]) { ctx.beginPath(); ctx.arc(x, -9, 2.4, 0, TAU); ctx.fill(); }
    ctx.restore();
    // Main libre rattachée au corps, avec brassard électrique.
    const hx = -d * (25 + stride * 2), hy = 5 + bob + Math.abs(stride) * 2;
    mitt(ctx, hx, hy, 10, '#485873', '#101827', -d, '#ffd45c');
    if (o.moving || w > 0.12 || act) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      bolt(ctx, -d * 20, -22 + bob, -d * 34, -39 + bob + Math.sin(t * 12) * 4, t, 7, 1.7);
      bolt(ctx, d * 4, -3 + bob, d * 17, -13 + bob + Math.cos(t * 10) * 4, t + 1, 5, 1.3);
      ctx.restore();
    }
  };
  BODY.mage = function (ctx, o) {
    const d = o.dir, w = o.anim, hov = Math.sin(o.t * 3) * 1.6;   // le mage flotte légèrement
    ctx.save(); ctx.translate(0, hov);
    foot(ctx, -5, 17 - (o.moving ? Math.max(0, Math.sin(o.walk)) * 2 : 0), 5, 3.6, K('#1a1d3a'), K('#080a18'), C.vio); foot(ctx, 5, 17 - (o.moving ? Math.max(0, -Math.sin(o.walk)) * 2 : 0), 5, 3.6, K('#1a1d3a'), K('#080a18'), C.vio);
    ctx.save(); ctx.translate(0, -2); ctx.scale(1 + w * 0.03, 1 - w * 0.03);
    ball(ctx, 15, 15, K('#3a3f78'), K('#171a36'), K('#080a18'), 3);
    ctx.strokeStyle = C.vio; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 11.5, 0.35, Math.PI - 0.35); ctx.stroke();   // liseré de robe
    // visage clair sous un chapeau pointu
    ctx.fillStyle = K('#c8cde0'); ctx.strokeStyle = K('#080a18'); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(d * 1.5, -3, 8.5, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = K('#7fd0ff'); ctx.beginPath(); ctx.arc(d * 1.5 - 3.2, -3.5, 1.9, 0, TAU); ctx.arc(d * 1.5 + 3.2, -3.5, 1.9, 0, TAU); ctx.fill(); glow(ctx, d * 1.5, -3.5, 11, GB, 0.5);
    ctx.fillStyle = K('#1f2347'); ctx.beginPath(); ctx.moveTo(-14, -8); ctx.quadraticCurveTo(0, -13, 14, -8); ctx.lineTo(4, -30 - w * 3); ctx.quadraticCurveTo(-2, -20, -14, -8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.vio; ctx.fillRect(-12, -10, 24, 2.4);
    ctx.restore();
    // main tenant l'orbe de magie (plus de bâton) : l'orbe grossit pendant la charge
    const hx = d * 21, hy = -3 - w * 6;
    mitt(ctx, hx, hy, 5.5, K('#3a3f78'), K('#080a18'), d, C.vio);
    const cy = hy - 14 - w * 4 + Math.sin(o.t * 3) * 2; glow(ctx, hx, cy, 16 + w * 12, GB, 0.5 + w * 0.4); ctx.fillStyle = K('#e6f8ff'); ctx.beginPath(); ctx.arc(hx, cy, 4.5 + w * 2.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(160,215,255,.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(hx, cy, 8 + w * 3, o.t * 2, o.t * 2 + 4); ctx.stroke();
    if (w > 0.1) { ctx.save(); ctx.translate(hx, cy); arcs(ctx, 0, 0, 14 + w * 14, 2, o.t, 1.4); ctx.restore(); }
    mitt(ctx, -d * 16, 2, 5, K('#3a3f78'), K('#080a18'), -d, C.vio);
    ctx.restore();
  };
  BODY.guard = function (ctx, o) {
    const d = o.dir, sp = o.spark > 0 ? 1 : 0, bob = o.moving ? Math.abs(Math.sin(o.walk)) * -1.6 : Math.sin(o.t * 1.6) * 0.8;
    stepFeet(ctx, o, 10, 16, 9, 6, C.dark, C.blue);
    ctx.save(); ctx.translate(0, -3 + bob);
    ball(ctx, 21, 19, K('#7a86a8'), K('#4a5470'), K('#0d111b'), 3.2);
    ctx.fillStyle = K('#5c688a'); ctx.strokeStyle = K('#0d111b'); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(-17, -10, 8.5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(17, -10, 8.5, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.blue; ctx.beginPath(); ctx.ellipse(0, 8, 7, 5, 0, 0, TAU); ctx.fill(); glow(ctx, 0, 8, 14, GB, 0.45);
    ctx.fillStyle = K('#3d4763'); ctx.beginPath(); ctx.ellipse(0, -10, 15, 11, 0, Math.PI, TAU); ctx.fill(); ctx.stroke();   // casque
    ctx.fillStyle = K('#6a7699'); ctx.beginPath(); ctx.moveTo(-2.5, -20); ctx.lineTo(0, -30); ctx.lineTo(2.5, -20); ctx.closePath(); ctx.fill(); ctx.stroke();   // crête
    eyes(ctx, d, -6, 11, 5, K('#9fe8ff'), true);
    ctx.restore();
    // bouclier énergétique tenu par une main ronde, tourné vers l'ennemi
    ctx.save(); ctx.translate(d * 27, -3);
    ctx.fillStyle = 'rgba(70,170,255,' + (0.28 + sp * 0.3) + ')'; rr(ctx, -9, -26, 18, 52, 9); ctx.fill(); ctx.strokeStyle = sp ? '#fff' : C.ice; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(200,235,255,.5)'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-8, i * 9); ctx.lineTo(8, i * 9); ctx.stroke(); }
    glow(ctx, 0, 0, 34, GB, 0.18 + sp * 0.3);
    mitt(ctx, -d * 6, 4, 7, K('#5c688a'), K('#0d111b'), d, C.blue);
    ctx.restore();
    mitt(ctx, -d * 21, 2, 7, K('#5c688a'), K('#0d111b'), -d, C.blue);
  };
  // ---------- anatomie ronde WARBLAST : corps rond, mains et pieds rattachés au corps ----------
  function ball(ctx, rx, ry, c1, c2, line, lw) {
    const g = ctx.createRadialGradient(-rx * 0.35, -ry * 0.45, rx * 0.08, 0, 0, rx * 1.15); g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = lw || 3; ctx.stroke();
  }
  function mitt(ctx, x, y, r, col, line, d, cuff) {   // main ronde avec un petit pouce, rattachée au corps
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = line; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(d * r * 0.55, -r * 0.55, r * 0.38, r * 0.3, d * -0.5, 0, TAU); ctx.fill(); ctx.stroke();
    if (cuff) { ctx.strokeStyle = cuff; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r * 0.98, Math.PI * 0.62 * (d > 0 ? 1 : -0.6) + (d > 0 ? 0.3 : 3.1), Math.PI * 1.12 + (d > 0 ? 0.3 : 3.1)); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.28, r * 0.18, -0.6, 0, TAU); ctx.fill(); ctx.restore();
  }
  function foot(ctx, x, y, rx, ry, col, line, cap) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = line; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if (cap) { ctx.fillStyle = cap; ctx.beginPath(); ctx.ellipse(0, ry * 0.25, rx * 0.8, ry * 0.45, 0, 0, Math.PI); ctx.fill(); }
    ctx.restore();
  }
  function stars(ctx, y, t, n) { ctx.save(); ctx.fillStyle = '#ffe27a'; for (let i = 0; i < n; i++) { const a = t * 4 + i * TAU / n; ctx.save(); ctx.translate(Math.cos(a) * 24, y + Math.sin(a) * 6); ctx.rotate(a); ctx.beginPath(); for (let k = 0; k < 5; k++) { const b = k * TAU / 5; ctx.lineTo(Math.cos(b) * 5, Math.sin(b) * 5); ctx.lineTo(Math.cos(b + TAU / 10) * 2, Math.sin(b + TAU / 10) * 2); } ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.restore(); }

  BODY.gardien = function (ctx, o) {
    // Gardien des Tempêtes : silhouette blindée, massive et anguleuse, animée par un noyau d'orage.
    const d = o.dir || 1, w = o.anim || 0, t = o.t || 0, hurt = o.hurt, dead = o.dead;
    const ch = o.charging, cw = o.cwind, st = o.stunned, sw = Math.sin((o.walk || 0) * 0.9);
    const en = ch ? 1 : (cw ? w : 0.28), swing = o.swing, hit = o.act > 0;
    const sx = 1 + (cw ? w * .12 : 0) + (st ? .06 : 0) + (dead ? .12 : 0);
    const sy = 1 - (cw ? w * .16 : 0) - (st ? .12 : 0) - (dead ? .26 : 0) + Math.sin(t * 3) * .012;
    const lean = (hurt ? -d * 4 : 0) + (st ? Math.sin(t * 9) * 2 : 0);
    const by = 5 + (1 - sy) * 28;

    // Le noyau électrique et les arcs orbitaux restent visibles derrière l'armure.
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, -d * 27, -43, 37 + en * 15, '#69cfff', .34 + en * .3);
    ctx.fillStyle = '#17365b'; ctx.strokeStyle = '#a9edff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(-d * 27, -43, 18 + en * 2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2fdff'; ctx.beginPath(); ctx.arc(-d * 27, -43, 8 + en * 3, 0, TAU); ctx.fill();
    for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * TAU / 3; bolt(ctx, -d * 27 + Math.cos(a) * 22, -43 + Math.sin(a) * 22, -d * 27 + Math.cos(a + .8) * 32, -43 + Math.sin(a + .8) * 32, t + i, 5, 1.25); }
    ctx.restore();

    if (ch) {
      // Charge : le gardien se compacte, hérissé de pointes, puis jaillit en éclair.
      ctx.save(); ctx.rotate(t * 13 * d); ball(ctx, 32, 30, '#637b99', '#111b2b', '#050a13', 3.4);
      for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i * TAU / 8 + .2); ctx.fillStyle = '#243e5e'; ctx.strokeStyle = '#07111f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, -27); ctx.lineTo(0, -48 - (i % 2) * 5); ctx.lineTo(9, -27); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
      ctx.restore(); glow(ctx, 0, 0, 66, '#72dfff', .72); arcs(ctx, 0, 0, 52, 5, t, 2.6);
      for (let i = 0; i < 4; i++) bolt(ctx, -30 + i * 20, -20, -42 + i * 28, 28, t + i, 7, 1.5);
      return;
    }

    ctx.save(); ctx.translate(lean, by);
    // Cape courte et déchirée, visible derrière les épaules.
    ctx.fillStyle = '#17243a'; ctx.strokeStyle = '#050a13'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-22, -19); ctx.lineTo(22, -19); ctx.quadraticCurveTo(37 + Math.sin(t * 3) * 4, 8, 27, 39); ctx.lineTo(12, 30); ctx.lineTo(1, 43); ctx.lineTo(-8, 29); ctx.lineTo(-27, 39); ctx.quadraticCurveTo(-36, 7, -22, -19); ctx.fill(); ctx.stroke();
    // Pieds lourds et bottes blindées.
    const lift = Math.abs(sw) * 3;
    foot(ctx, -15, 29 + (sw > 0 ? -lift : 0), 13, 9, '#314967', '#050a13', '#8bdfff');
    foot(ctx, 15, 29 + (sw > 0 ? 0 : -lift), 13, 9, '#314967', '#050a13', '#8bdfff');
    ctx.scale(sx, sy);

    // Corps sombre sous une cuirasse segmentée.
    ball(ctx, 32, 31, '#65758e', '#121b2a', '#050a13', 3.5);
    ctx.fillStyle = '#101b2b'; ctx.strokeStyle = '#050a13'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(-24, -9); ctx.lineTo(-17, -25); ctx.lineTo(0, -31); ctx.lineTo(17, -25); ctx.lineTo(25, -8); ctx.lineTo(17, 20); ctx.lineTo(0, 27); ctx.lineTo(-18, 19); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Plastron à facettes et rune d'éclair.
    ctx.fillStyle = '#2c4968'; ctx.beginPath(); ctx.moveTo(-16, -18); ctx.lineTo(0, -25); ctx.lineTo(16, -18); ctx.lineTo(20, 3); ctx.lineTo(0, 18); ctx.lineTo(-20, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b7edff'; ctx.strokeStyle = '#15314e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(3, -16); ctx.lineTo(-7, 1); ctx.lineTo(1, 1); ctx.lineTo(-3, 14); ctx.lineTo(10, -5); ctx.lineTo(2, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    glow(ctx, 0, 0, 26 + en * 18, '#65d9ff', .28 + en * .38);

    // Épaulières massives en pointes, inspirées de la silhouette de référence.
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(sd * 27, -17); ctx.rotate(sd * -.16);
      ctx.fillStyle = '#263b56'; ctx.strokeStyle = '#050a13'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(-17, -10); ctx.lineTo(-4, -8); ctx.lineTo(4, -28); ctx.lineTo(11, -10); ctx.lineTo(17, -3); ctx.lineTo(8, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#a8eaff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -23); ctx.lineTo(8, -8); ctx.lineTo(13, -3); ctx.stroke();
      ctx.fillStyle = '#78dfff'; ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(0, -13); ctx.lineTo(4, -4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Casque fermé à cornes en forme d'éclairs et visière cyan.
    ctx.fillStyle = '#182a42'; ctx.strokeStyle = '#050a13'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-22, -20); ctx.lineTo(-19, -43); ctx.lineTo(-8, -55); ctx.lineTo(0, -47); ctx.lineTo(8, -55); ctx.lineTo(19, -43); ctx.lineTo(22, -20); ctx.lineTo(12, -8); ctx.lineTo(-12, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 13, -43); ctx.lineTo(sd * 28, -62); ctx.lineTo(sd * 24, -35); ctx.lineTo(sd * 17, -27); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#07111e'; ctx.beginPath(); ctx.moveTo(-17, -28); ctx.lineTo(17, -28); ctx.lineTo(12, -15); ctx.lineTo(-12, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8fbff'; ctx.shadowColor = '#66dfff'; ctx.shadowBlur = 13 + en * 12;
    ctx.beginPath(); ctx.moveTo(-14, -23); ctx.lineTo(-3, -21); ctx.lineTo(0, -18); ctx.lineTo(3, -21); ctx.lineTo(14, -23); ctx.lineTo(10, -17); ctx.lineTo(-10, -17); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;

    // Chaîne de maillons d'acier autour du torse.
    ctx.strokeStyle = '#b8d9ed'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 9; i++) { const x = -22 + i * 5.5, y = 8 + Math.sin(i / 8 * Math.PI) * 7; ctx.beginPath(); ctx.ellipse(x, y, 3.3, 2.1, i % 2 ? .7 : -.7, 0, TAU); ctx.stroke(); }

    // Poing arrière et bras avant cuirassés.
    mitt(ctx, -d * 34, 8 + sw * 1.5, 12, '#344f70', '#050a13', -d, '#9beaff');
    ctx.save(); ctx.translate(d * 30, 5 + sw * -1.5);
    ctx.fillStyle = '#263e5a'; ctx.strokeStyle = '#050a13'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-11, -7); ctx.lineTo(8, -12); ctx.lineTo(17, -3); ctx.lineTo(13, 12); ctx.lineTo(-7, 14); ctx.lineTo(-16, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Hache-marteau de foudre : longue hampe, tête en double croc et noyau lumineux.
    const rot = d * (.45 - (swing ? w * 2.25 : 0) + (hit ? 2.55 : 0));
    ctx.save(); ctx.translate(d * 34, 3 + sw * -1.5); ctx.rotate(rot);
    ctx.strokeStyle = '#15263b'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -57); ctx.stroke();
    ctx.strokeStyle = '#a9eaff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-2, 15); ctx.lineTo(-2, -48); ctx.stroke();
    ctx.fillStyle = '#2b4869'; ctx.strokeStyle = '#050a13'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(-27, -70); ctx.lineTo(-34, -52); ctx.lineTo(-15, -43); ctx.lineTo(-28, -31); ctx.lineTo(-5, -34); ctx.lineTo(0, -43); ctx.lineTo(5, -34); ctx.lineTo(28, -31); ctx.lineTo(15, -45); ctx.lineTo(34, -54); ctx.lineTo(25, -72); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dff9ff'; ctx.beginPath(); ctx.moveTo(-26, -67); ctx.lineTo(-14, -60); ctx.lineTo(-25, -54); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(26, -68); ctx.lineTo(14, -60); ctx.lineTo(25, -54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5fdff'; ctx.beginPath(); ctx.arc(0, -52, 7 + en * 2, 0, TAU); ctx.fill();
    glow(ctx, 0, -52, 30 + en * 18, '#68dfff', .5 + en * .35);
    bolt(ctx, -24, -65, 22, -42, t, 7, 1.8);
    mitt(ctx, 0, 0, 11, '#344f70', '#050a13', d, '#9beaff');
    ctx.restore();

    // Décharges qui parcourent l'armure, plus fréquentes pendant la préparation d'attaque.
    if (en > .25 || t % 1.4 < .16) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) { const x = -22 + i * 21, y = -9 + Math.sin(t * 8 + i * 2) * 10; bolt(ctx, x, y - 10, x + (i - 1) * 9, y + 15, t + i * 2, 5, .9 + en * .9); }
      ctx.restore();
    }
    if (en > .5) arcs(ctx, 0, -4, 43, 4, t, 2.2);
    if (st) stars(ctx, -59, t, 3);
    ctx.restore();
  };

  BODY.crate = function (ctx, o) {   // barricade de planches et de fer, avec des fissures qui s'élargissent
    const dmg = 1 - (o.hpr == null ? 1 : o.hpr), sh = o.hurt ? (Math.random() - 0.5) * 3 : 0;
    ctx.save(); ctx.translate(sh, 0);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 20, 26, 8, 0, 0, TAU); ctx.fill();
    for (const [x, y, w, h, c] of [[-24, -4, 25, 26, '#6a4a28'], [1, -4, 24, 26, '#7a5530'], [-12, -26, 25, 24, '#8a6238']]) {
      ctx.fillStyle = c; ctx.strokeStyle = '#1b1008'; ctx.lineWidth = 2.4; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.4; for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x, y + k * h / 3); ctx.lineTo(x + w, y + k * h / 3); ctx.stroke(); }
      ctx.strokeStyle = '#4b566e'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + w - 2, y + h - 2); ctx.moveTo(x + w - 2, y + 2); ctx.lineTo(x + 2, y + h - 2); ctx.stroke();
      ctx.fillStyle = '#7fd0ff'; for (const [rx, ry] of [[x + 3, y + 3], [x + w - 3, y + 3], [x + 3, y + h - 3], [x + w - 3, y + h - 3]]) { ctx.beginPath(); ctx.arc(rx, ry, 1.8, 0, TAU); ctx.fill(); }
    }
    ctx.strokeStyle = 'rgba(15,8,2,.8)'; ctx.lineWidth = 2; const nc = Math.floor(dmg * 6);
    for (let i = 0; i < nc; i++) { const a = i * 2.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, -4 + Math.sin(a) * 10); ctx.lineTo(Math.cos(a) * 18 + 3, -4 + Math.sin(a) * 18); ctx.stroke(); }
    if (o.hurt) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; ctx.fillRect(-24, -26, 49, 48); }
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

  // Le Seigneur de la Foudre : boule bleu orage couronnée d'éclairs d'or, mains et pieds ronds, marteau divin
  function hammer(ctx, o, len, power) {
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = '#2a2f40'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(0, -len); ctx.stroke(); ctx.strokeStyle = C.gold2; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-3.5, 18 - i * 14); ctx.lineTo(3.5, 14 - i * 14); ctx.stroke(); }
    ctx.translate(0, -len); ctx.scale(0.85, 0.85);
    ctx.fillStyle = '#3a4258'; ctx.strokeStyle = '#05070b'; ctx.lineWidth = 3; rr(ctx, -38, -20, 76, 40, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#505a76'; ctx.fillRect(-38, -20, 76, 7); ctx.strokeStyle = C.gold; ctx.lineWidth = 2.4; ctx.strokeRect(-34, -16, 68, 32);
    ctx.strokeStyle = 'rgba(130,200,255,' + (0.55 + power * 0.45) + ')'; ctx.lineWidth = 1.6; for (const sx of [-26, 26]) { ctx.beginPath(); ctx.moveTo(sx - 5, -8); ctx.lineTo(sx, -12); ctx.lineTo(sx + 5, -8); ctx.moveTo(sx - 5, 0); ctx.lineTo(sx + 5, 0); ctx.moveTo(sx, 0); ctx.lineTo(sx, 10); ctx.stroke(); }
    glow(ctx, 0, 0, 30 + power * 26, GB, 0.5 + power * 0.4); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 7 + power * 3, 0, TAU); ctx.fill(); ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 11 + power * 3, 0, TAU); ctx.stroke();
    if (power > 0.15) arcs(ctx, 0, 0, 40 + power * 20, 3, o.t, 1.8);
    ctx.restore();
  }
  function crown(ctx, t, pw) {   // couronne d'or : bandeau et pointes en forme d'éclair
    ctx.save(); ctx.fillStyle = C.gold; ctx.strokeStyle = '#6b4d0b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(17, 0); ctx.lineTo(15, -7); ctx.lineTo(-15, -7); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [sx, h, sk] of [[-13, 18, -1], [-5, 26, 1], [5, 26, -1], [13, 18, 1]]) { ctx.beginPath(); ctx.moveTo(sx - 4, -6); ctx.lineTo(sx + sk * 5, -h * 0.5); ctx.lineTo(sx - sk * 1, -h * 0.5 + 1); ctx.lineTo(sx + sk * 3, -h); ctx.lineTo(sx + 5, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#e6c6ff'; ctx.beginPath(); ctx.arc(0, -3.5, 3, 0, TAU); ctx.fill(); glow(ctx, 0, -14, 22, GG, 0.25 + pw * 0.3); ctx.restore();
  }
  BODY.seigneur = function (ctx, o) {
    const d = o.dir, st = o.st, w = o.anim, sw = Math.sin(o.walk * 0.9), t = o.t, hurt = o.hurt, dead = o.dead;
    const raise = (st === 'a2' || st === 'a5') ? w : (st === 'a4' ? clamp(w * 1.1, 0, 1) : 0), slam = (st === 'a4' && o.act > 0) ? 1 : 0, ph = st === 'phase' ? w : 0;
    const pw = Math.max(o.glow || 0, raise, st === 'a1' ? w : 0, ph);
    const sx = 1 + ph * 0.16 + slam * 0.14 + (dead ? 0.18 : 0), sy = 1 + raise * 0.1 - slam * 0.18 - (dead ? 0.35 : 0) + Math.sin(t * 2.2) * 0.02 - (o.moving ? Math.abs(sw) * 0.03 : 0);
    const lean = (hurt ? -d * 5 : 0) + (st === 'a1' ? -d * 5 * w : 0) + (ph ? Math.sin(t * 40) * 2 : 0);
    // flammes d'orage derrière lui (bleu-blanc), plus vives avec la puissance
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const a = t * 1.6 + i * TAU / 7, rr0 = 34 + pw * 10, fx = Math.cos(a) * rr0, fy = Math.sin(a) * rr0 * 0.9 - 4, hh = 22 + Math.sin(t * 7 + i * 2) * 6 + pw * 14; ctx.fillStyle = 'rgba(' + (i % 2 ? '140,200,255' : '190,170,255') + ',' + (0.28 + pw * 0.2) + ')'; ctx.beginPath(); ctx.moveTo(fx - 8, fy); ctx.quadraticCurveTo(fx - 3, fy - hh * 0.6, fx + Math.cos(a) * 4, fy - hh); ctx.quadraticCurveTo(fx + 4, fy - hh * 0.5, fx + 8, fy); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    // courte cape d'orage derrière le corps
    ctx.save(); const cw = Math.sin(t * 3) * 3 + (o.moving ? -d * 8 : 0); ctx.fillStyle = '#16367a'; ctx.strokeStyle = '#05122e'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-24, -10); ctx.lineTo(24, -10); ctx.quadraticCurveTo(34 + cw, 18, 26 + cw * 1.5, 40); ctx.quadraticCurveTo(0, 33 + Math.sin(t * 4) * 3, -26 + cw * 1.5, 40); ctx.quadraticCurveTo(-34 + cw, 18, -24, -10); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(lean, 4 + (1 - sy) * 30 + (dead ? 12 : 0));
    // pieds ronds
    const lift = Math.abs(sw) * 3; foot(ctx, -14, 30 + (sw > 0 ? -lift : 0), 12, 8.5, '#5b78d8', '#05122e', C.gold); foot(ctx, 14, 30 + (sw > 0 ? 0 : -lift), 12, 8.5, '#5b78d8', '#05122e', C.gold);
    ctx.save(); ctx.scale(sx, sy);
    // corps rond
    ball(ctx, 34, 32, '#cfe0ff', '#3d5fd0', '#05122e', 3.4);
    ctx.fillStyle = 'rgba(235,244,255,.55)'; ctx.beginPath(); ctx.ellipse(0, 12, 21, 17, 0, 0, TAU); ctx.fill();   // ventre clair
    ctx.strokeStyle = C.gold2; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-3, 3); ctx.lineTo(3, 9); ctx.lineTo(-2, 11); ctx.lineTo(4, 19); ctx.stroke();   // rune de foudre sur le ventre
    glow(ctx, 0, 12, 18 + pw * 14, GB, 0.18 + pw * 0.3);
    // plastron et épaulières d'or fusionnés avec le corps
    ctx.fillStyle = C.gold; ctx.strokeStyle = C.gold2; ctx.lineWidth = 2;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 12, -29); ctx.quadraticCurveTo(sd * 34, -26, sd * 33, -3); ctx.lineTo(sd * 23, -8); ctx.quadraticCurveTo(sd * 22, -20, sd * 12, -23); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.moveTo(sd * 27, -22); ctx.lineTo(sd * 36, -33); ctx.lineTo(sd * 30, -17); ctx.fill(); ctx.fillStyle = C.gold; }
    ctx.beginPath(); ctx.moveTo(-9, -4); ctx.quadraticCurveTo(0, 5, 9, -4); ctx.lineTo(7, -10); ctx.quadraticCurveTo(0, -3, -7, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
    // visage : sourcils furieux, grands yeux violets
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(sd * 11, -13);
      if (hurt || dead) { ctx.strokeStyle = '#1a1030'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(5, 0); ctx.lineTo(-6, 4); ctx.scale(sd, 1); ctx.stroke(); }
      else {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 6.2, 9, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#05122e'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#7a4be0'; ctx.beginPath(); ctx.ellipse(-sd * 1, 1, 4.2, 6.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#12082e'; ctx.beginPath(); ctx.ellipse(-sd * 1, 1.5, 2, 3.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-sd * 2, -2, 1.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#1a2a66'; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-sd * 7, -13 - pw * 2); ctx.lineTo(sd * 8, -7); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,150,190,.45)'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 19, -2, 4, 2.6, 0, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(0, -29 - (1 - sy) * 4); ctx.scale(1.35, 1.35); crown(ctx, t, pw); ctx.restore();
    ctx.restore();
    // mains rondes rattachées + marteau divin dans la main avant
    let fh = { x: d * 33, y: 4 + sw * -1 }, bh = { x: -d * 33, y: 6 + sw * 1 };
    if (raise > 0) { fh = { x: d * (33 - 18 * raise), y: 4 - 58 * raise }; bh = { x: -d * (33 - 40 * raise), y: 6 - 54 * raise }; }
    if (st === 'a4' && slam) { fh = { x: d * 22, y: 22 }; bh = { x: -d * 8, y: 20 }; }
    if (st === 'a3') bh = { x: d * (12 + 44 * Math.min(1, w * 1.4)), y: -2 };
    if (st === 'a1') fh = { x: d * (33 + 14 * w), y: -2 };
    if (ph) { fh = { x: d * (36 + 10 * ph), y: -20 * ph }; bh = { x: -d * (36 + 10 * ph), y: -20 * ph }; }
    mitt(ctx, bh.x, bh.y, 11, '#cfe0ff', '#05122e', -d, C.gold);
    let rot = d * 0.28; if (st === 'a2' || st === 'a5') rot = d * (0.28 - w * 0.28); else if (st === 'a4') rot = d * (0.28 - (slam ? -0.9 : w * 0.9)); else if (st === 'a1') rot = d * (-0.9 + w * 0.2); else if (ph) rot = d * (0.28 - 0.5 * ph);
    ctx.save(); ctx.translate(fh.x, fh.y + (slam ? 6 : 0)); ctx.rotate(rot); hammer(ctx, o, 54, pw); mitt(ctx, 0, 0, 11, '#cfe0ff', '#05122e', d, C.gold); ctx.restore();
    ctx.restore();
    if (pw > 0.3) arcs(ctx, 0, -4, 52, 3, t, 1.8);
  };

  // ---------- point d'entrée du rendu d'un ennemi ----------
  WB.roadDrawFoe = function (ctx, f, G, time) {
    const R = f.road, cls = R.cls, boss = WB.isBoss(cls), dir = f.face.x >= 0 ? 1 : -1;
    const sp = R.spawnT > 0 ? 1 - R.spawnT / (boss ? 1.6 : 0.9) : 1, sc = (f.scale || 1) * (cls === 'gardien' ? 1 : 1) * ((cls === 'gardien' || cls === 'blizzard') ? 0.72 : cls === 'seigneur' ? 0.62 : 1);
    let alpha = clamp(sp * 1.4, 0, 1); if (f.hurtT > 0.35 && !boss) alpha *= 0.85;
    const fl = R.float || 0, py = f.y - fl * 30;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.beginPath(); ctx.ellipse(f.x, f.y + 20 * sc, 22 * sc * (1 - fl * 0.2), 8 * sc, 0, 0, TAU); ctx.fill();
    if (R.elite) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,210,80,' + (0.55 + 0.25 * Math.sin(time * 5)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(f.x, f.y + 18 * sc, 34 * sc, 12 * sc, 0, 0, TAU); ctx.stroke(); glow(ctx, f.x, f.y, 46 * sc, GG, 0.22); ctx.restore(); }
    if (R.glow > 0 || (cls === 'gardien' && (R.st === 'cwind' || R.st === 'charge'))) { const a = cls === 'gardien' ? (R.st === 'charge' ? 1 : R.anim) : R.glow; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(70,160,255,' + 0.25 * a + ')'; ctx.beginPath(); ctx.ellipse(f.x, f.y + 22 * sc, 60 * sc * (1 + a * 0.3), 22 * sc, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.translate(f.x + (f.hurtT > 0.4 ? Math.sin(time * 60) * 2 : 0), py - 6 * sc * (cls === 'seigneur' ? 0 : 0)); ctx.scale(sc * (1 + (1 - sp) * 0.3), sc * (sp * 0.4 + 0.6)); ctx.globalAlpha = alpha;
    if (f.res && f.res.absorb > 0.02) { const ab = f.res.absorb; ctx.rotate(ab * Math.sin(time * 9) * 0.6); ctx.scale(1 - ab * 0.5, 1 - ab * 0.5); ctx.globalAlpha = alpha * (1 - ab * 0.35); }
    const o = { R: R, hpr: f.hp / f.maxhp, elite: !!f.road.elite, dir: dir, walk: f.walk, anim: R.anim || 0, act: R.hitT || 0, hurt: f.hurtT > 0.38, flash: f.flash > 0, t: time + f.id, spark: R.spark || 0, st: R.st, glow: R.glow || 0, moving: f.moving, stunned: R.st === 'stun', charging: R.st === 'charge', cwind: R.st === 'cwind', swing: R.st === 'swing' };
    if (cls === 'seigneur' && R.st === 'a1') o.anim = R.anim;
    if (R.st === 'wind' && cls !== 'archer' && cls !== 'brute' && cls !== 'mage') o.anim = 1 - (R.wt || 0) / (FPw(cls) || 1);
    BODY[cls](ctx, o); if (ICE && !boss && cls !== 'crate' && cls !== 'gen') frost(ctx, cls, o);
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
    const u = c.t / c.life, big = WB.isBoss(c.cls), sc = (c.scale || 1) * (big ? 0.62 : 1);
    ctx.save(); ctx.translate(c.x, c.y - u * 14); ctx.scale(sc, sc * (1 - u * 0.25)); ctx.globalAlpha = 1 - u;
    BODY[c.cls](ctx, { dir: c.face.x >= 0 ? 1 : -1, walk: 0, anim: 0, act: 0, t: c.t * 6, spark: 0, st: 'idle', glow: 0, dead: big ? 1 : 0, corpse: u });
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
    if (G.world && G.world.theme === 'ice' && WB.iceOverlay) { WB.iceOverlay(ctx, G, time); return; }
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
  WB.ROAD_DRAW = { ball: ball, mitt: mitt, foot: foot, glow: glow, arcs: arcs, bolt: bolt, C: C, TAU: TAU, clamp: clamp };
})(window.WB);
