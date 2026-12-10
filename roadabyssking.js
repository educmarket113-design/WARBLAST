'use strict';
// Roi des Abysses jouable (boss suprême du niveau 3) : cinq capacités exclusives. Valeurs provisoires, à équilibrer par le jeu réel.
window.WB = window.WB || {};
(function (WB) {
  const H = WB.exH, PI2 = Math.PI * 2, clamp = H.clamp, snd = (n, v) => H.snd(n, v), rnd = (a, b) => a + Math.random() * (b - a);
  // planche jouable (22 vignettes de 256 px) : générée depuis la planche du monstre par tools/king_play_sheet.py
  WB.IMG = WB.IMG || {}; const im = new Image(); im.src = 'img/roi_ab_sheet.png?v=20261210a'; WB.IMG.roi_ab = im;
  const SH = WB.SHEETS = WB.SHEETS || {};
  SH.roi_ab = { fw: 256, adj: 1.15, size: 2.5, FR: { idle: 0, walk: 4, sword: 8, ray: 11, pillars: 14, call: 17, hurt: 20, tide: 21 } };
  const FR = SH.roi_ab.FR;
  WB.ABILITY_ELEMENT = Object.assign(WB.ABILITY_ELEMENT || {}, { cimeterre0: 'water', orbe0: 'water', colonnes0: 'water', spectres0: 'void', maree0: 'water' });
  const COL = { sword: '#7fe6ff', ray: '#9ff3ff', pil: '#58c8ff', spe: '#c8a0ff', tide: '#5ac8ff' };

  function foesOf(f) { return H.foes(f); }
  function glow(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); c.restore(); }

  // 1. Cimeterre du Roi : grand arc devant lui (porte 330, ouverture 126°)
  const CM = { wind: 0.22, reach: 330, half: 1.1, dmg: 40, knock: 520 };
  WB.exRegister('cimeterre0', { name: 'Cimeterre du Roi', col: COL.sword, rech: 3.2, tier: 'boss', dmg: CM.dmg }, function (f, aim, c) {
    H.add({ k: 'cimeterre0', owner: f, ab: 'cimeterre0', keep: true, x: f.x, y: f.y, ang: Math.atan2(aim.y, aim.x), life: 0.8, mul: c.mul, done: false });
    WB.gPose(f, [[FR.sword, 0.16], [FR.sword + 1, 0.14], [FR.sword + 2, 0.3]]); f.excl.busy = 0.45; snd('gl_slash', 0.7);
  });
  WB.EXK.cimeterre0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt; if (!f.alive) return true; e.x = f.x; e.y = f.y;
      if (!e.done && e.t >= CM.wind) {
        e.done = true; const T = H.nearestFoe(f, 700); if (T) e.ang = Math.atan2(T.y - f.y, T.x - f.x);
        for (const t of foesOf(f)) { const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy); if (d > CM.reach + t.r) continue; let da = Math.atan2(dy, dx) - e.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) <= CM.half || d < 60) { H.hit(f, t, CM.dmg, e, CM.knock, dx / (d || 1), dy / (d || 1)); G.fx('ring', t.x, t.y, { r: 40, col: '#bff6ff', life: 0.25, w: 4 }); } }
        G.shake(6); snd('gl_slash', 0.85);
      }
      return e.life <= 0;
    },
    top: function (c, e, time) {
      const u = e.t - CM.wind; if (u < 0 || u > 0.3) return; const k = u / 0.3; c.save(); c.translate(e.x, e.y); c.rotate(e.ang); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (const w of [[16, 'rgba(60,170,255,.35)'], [6, '#d8fbff']]) { c.lineWidth = w[0]; c.strokeStyle = w[1]; c.globalAlpha = 1 - k; c.beginPath(); c.arc(0, 0, CM.reach * (0.55 + 0.4 * k), -CM.half + 2 * CM.half * clamp(k * 1.6, 0, 1) - 0.9, -CM.half + 2 * CM.half * clamp(k * 1.6, 0, 1)); c.stroke(); }
      c.restore();
    }
  };

  // 2. Rayon de l'orbe : faisceau droit de 1300 de long, deux impacts
  const RY = { wind: 0.7, fire: 0.5, len: 1300, w: 55, dmg: 26 };
  WB.exRegister('orbe0', { name: "Rayon de l'orbe", col: COL.ray, rech: 6.5, tier: 'boss', dmg: RY.dmg * 2 }, function (f, aim, c) {
    H.add({ k: 'orbe0', owner: f, ab: 'orbe0', keep: true, x: f.x, y: f.y, ang: Math.atan2(aim.y, aim.x), life: RY.wind + RY.fire + 0.3, mul: c.mul, hits: 0 });
    WB.gPose(f, [[FR.ray, 0.35], [FR.ray + 1, 0.35], [FR.ray + 2, RY.fire + 0.1]]); f.excl.busy = RY.wind + RY.fire; snd('gl_summon', 0.8);
  });
  function beamHit(e, f, G) { const dx = Math.cos(e.ang), dy = Math.sin(e.ang); for (const t of foesOf(f)) { const rx = t.x - e.x, ry = t.y - e.y, al = rx * dx + ry * dy, sd = Math.abs(-rx * dy + ry * dx); if (al > -20 && al < RY.len && sd < RY.w + t.r * 0.6) H.hit(f, t, RY.dmg, e, 160, dx, dy); } G.shake(5); }
  WB.EXK.orbe0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt; if (!f.alive) return true; e.x = f.x; e.y = f.y;
      if (e.t < RY.wind - 0.1) { const T = H.nearestFoe(f, 1000); if (T) e.ang = Math.atan2(T.y - f.y, T.x - f.x); }
      if (e.hits === 0 && e.t >= RY.wind) { e.hits = 1; beamHit(e, f, G); snd('ab_bolt', 0.7); }
      if (e.hits === 1 && e.t >= RY.wind + RY.fire * 0.5) { e.hits = 2; beamHit(e, f, G); }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      c.save(); c.translate(e.x, e.y); c.rotate(e.ang);
      if (e.t < RY.wind) { const u = e.t / RY.wind; c.strokeStyle = 'rgba(160,240,255,' + (0.25 + 0.4 * u) + ')'; c.lineWidth = 3; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(0, 0); c.lineTo(RY.len, 0); c.stroke(); c.setLineDash([]); glow(c, 80, -20, 40 + 30 * u, 'rgba(120,220,255,.9)', 0.6); }
      else if (e.t < RY.wind + RY.fire) { const k = 1 - (e.t - RY.wind) / RY.fire; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const w of [[RY.w * 2.2, 'rgba(40,140,255,.28)'], [RY.w * 1.2, 'rgba(120,220,255,.6)'], [RY.w * 0.4, '#ffffff']]) { c.lineWidth = w[0] * (0.7 + 0.3 * k); c.strokeStyle = w[1]; c.beginPath(); c.moveTo(60, -20); c.lineTo(RY.len, 0); c.stroke(); } }
      c.restore();
    }
  };

  // 3. Colonnes d'eau : trois colonnes surgissent sous les ennemis les plus proches, après un marquage
  const CL = { n: 3, fuse: 1.1, r: 120, dmg: 38 };
  WB.exRegister('colonnes0', { name: "Colonnes d'eau", col: COL.pil, rech: 8, tier: 'boss', dmg: CL.dmg * CL.n }, function (f, aim, c) {
    const T = foesOf(f).sort((a, b) => H.dist(f, a) - H.dist(f, b)), pts = [];
    for (let i = 0; i < CL.n; i++) { const t = T[i % Math.max(1, T.length)]; if (t) pts.push([t.x + (i >= T.length ? rnd(-140, 140) : 0), t.y + (i >= T.length ? rnd(-140, 140) : 0)]); else pts.push([f.x + aim.x * (240 + i * 120) + rnd(-90, 90), f.y + aim.y * (240 + i * 120) + rnd(-90, 90)]); }
    pts.forEach(function (p, i) { setTimeout(function () { if (!f.alive || !WB.G || WB.G.over) return; H.marker(f, p[0], p[1], CL.r, CL.fuse, function () { burst(f, p[0], p[1], c.mul); }, 'colonnes0', '#6fd8ff'); }, i * 150); });
    WB.gPose(f, [[FR.pillars, 0.35], [FR.pillars + 1, 0.4], [FR.pillars + 2, 0.7]]); f.excl.busy = 0.8; snd('gl_rumble', 0.8);
  });
  function burst(f, x, y, mul) {
    const G = WB.G; if (!G) return; H.add({ k: 'colwater', owner: f, ab: 'colonnes0', x: x, y: y, life: 0.7 });
    for (const t of foesOf(f)) { const d = Math.hypot(t.x - x, t.y - y); if (d < CL.r + t.r) H.hit(f, t, CL.dmg, { mul: mul, ab: 'colonnes0' }, 520, (t.x - x) / (d || 1), (t.y - y) / (d || 1)); }
    G.shake(5); G.fx('ring', x, y, { r: CL.r, col: '#bff0ff', life: 0.4, w: 6 }); snd('ab_bolt', 0.5);
  }
  WB.EXK.colwater = {
    upd: function (e, dt) { e.life -= dt; return e.life <= 0; },
    top: function (c, e) { const u = e.t / 0.7, h = 260 * Math.sin(Math.min(1, u * 2.4) * Math.PI / 2) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1), w = CL.r * (0.75 + 0.1 * Math.sin(e.t * 30)); c.save(); c.translate(e.x, e.y); const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, 'rgba(220,250,255,.85)'); g.addColorStop(1, 'rgba(40,150,230,.75)'); c.fillStyle = g; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.8, -h); c.quadraticCurveTo(0, -h - 24, w * 0.8, -h); c.lineTo(w, 0); c.ellipse(0, 0, w, w * 0.32, 0, 0, Math.PI, false); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(-w * 0.8, -h); c.lineTo(-w, 0); c.moveTo(w * 0.8, -h); c.lineTo(w, 0); c.stroke(); c.restore(); }
  };

  // 4. Appel des spectres : quatre spectres poursuivent les ennemis (un contact chacun)
  const SP = { n: 4, speed: 520, life: 4.5, dmg: 16 };
  WB.exRegister('spectres0', { name: 'Appel des spectres', col: COL.spe, rech: 11, tier: 'boss', dmg: SP.dmg * SP.n }, function (f, aim, c) {
    for (let i = 0; i < SP.n; i++) { const a = i / SP.n * PI2 + rnd(-0.3, 0.3); H.add({ k: 'spectre0', owner: f, ab: 'spectres0', keep: true, x: f.x + Math.cos(a) * 60, y: f.y + Math.sin(a) * 60, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: SP.life, mul: c.mul, dead: false, seed: Math.random() * 9 }); }
    WB.gPose(f, [[FR.call, 0.4], [FR.call + 1, 0.4], [FR.call + 2, 0.5]]); f.excl.busy = 0.9; snd('gl_summon', 0.85);
  });
  WB.EXK.spectre0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt; if (e.dead) return true;
      const T = H.nearestFoe(f, 1600);
      if (T) { const dx = T.x - e.x, dy = T.y - e.y, d = Math.hypot(dx, dy) || 1, sp = SP.speed * Math.min(1, 0.4 + e.t * 1.2); e.vx += (dx / d * sp - e.vx) * Math.min(1, dt * 4); e.vy += (dy / d * sp - e.vy) * Math.min(1, dt * 4); if (d < T.r + 34) { H.hit(f, T, SP.dmg, e, 260, dx / d, dy / d); G.fx('ring', T.x, T.y, { r: 46, col: '#e3ccff', life: 0.3, w: 4 }); e.dead = true; return true; } }
      e.x += e.vx * dt; e.y += e.vy * dt; return e.life <= 0 || !f.alive;
    },
    top: function (c, e, time) { c.save(); c.translate(e.x, e.y + Math.sin(time * 8 + e.seed) * 4); glow(c, 0, 0, 60, 'rgba(180,130,255,.9)', 0.55); c.fillStyle = 'rgba(235,225,255,.92)'; c.beginPath(); c.arc(0, -6, 17, Math.PI, 0); c.lineTo(17, 18); for (let k = 0; k < 4; k++) c.quadraticCurveTo(17 - k * 8.5 - 4.25, 26 + (k % 2 ? 5 : -2), 17 - (k + 1) * 8.5, 18); c.closePath(); c.fill(); c.fillStyle = '#2a1a50'; c.beginPath(); c.arc(-6, -6, 3, 0, PI2); c.arc(6, -6, 3, 0, PI2); c.fill(); c.restore(); }
  };

  // 5. Marée du Roi : attire les ennemis pendant 2,2 s, puis vague de choc
  const MR = { wind: 0.8, pull: 2.2, R: 900, nova: 360, dmg: 60 };
  WB.exRegister('maree0', { name: 'Marée du Roi', col: COL.tide, rech: 16, tier: 'boss', dmg: MR.dmg }, function (f, aim, c) {
    H.add({ k: 'maree0', owner: f, ab: 'maree0', keep: true, x: f.x, y: f.y, life: MR.wind + MR.pull + 0.8, mul: c.mul, tick: 0, boom: false });
    WB.gPose(f, [[FR.tide, MR.wind + MR.pull + 0.2]]); f.excl.busy = MR.wind + MR.pull + 0.4; snd('gl_rumble', 0.9);
  });
  WB.EXK.maree0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt; if (!f.alive) return true; e.x = f.x; e.y = f.y;
      if (e.t >= MR.wind && e.t < MR.wind + MR.pull) { e.tick -= dt; if (e.tick <= 0) { e.tick = 0.1; for (const t of foesOf(f)) { const dx = f.x - t.x, dy = f.y - t.y, d = Math.hypot(dx, dy); if (d < MR.R && d > 90) G.knock(t, dx / d, dy / d, 150); } } }
      if (!e.boom && e.t >= MR.wind + MR.pull) { e.boom = true; G.shake(11); G.fx('ring', f.x, f.y, { r: MR.nova, col: '#d8f8ff', life: 0.6, w: 10 }); snd('ab_bolt', 0.9); for (const t of foesOf(f)) { const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy); if (d < MR.nova + t.r) { H.hit(f, t, MR.dmg, e, 760, dx / (d || 1), dy / (d || 1)); WB.exSlow && WB.exSlow(t, 0.45, 1.6, 'ice'); } } }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      c.save(); c.translate(e.x, e.y); c.globalCompositeOperation = 'lighter';
      if (e.t < MR.wind + MR.pull) { const k = clamp((e.t - MR.wind) / MR.pull, 0, 1); for (let i = 0; i < 3; i++) { const r = MR.R * (1 - ((time * 0.6 + i / 3) % 1)) * (e.t < MR.wind ? clamp(e.t / MR.wind, 0, 1) : 1); c.strokeStyle = 'rgba(110,210,255,' + (0.5 * (r / MR.R)) + ')'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, r, r * 0.85, 0, 0, PI2); c.stroke(); } glow(c, 0, 0, 160 + 60 * k, 'rgba(60,170,255,.8)', 0.4); }
      else { const u = (e.t - MR.wind - MR.pull) / 0.6; if (u < 1) { c.strokeStyle = 'rgba(230,250,255,' + (1 - u) + ')'; c.lineWidth = 14 * (1 - u); c.beginPath(); c.ellipse(0, 0, MR.nova * u, MR.nova * u * 0.85, 0, 0, PI2); c.stroke(); } }
      c.restore();
    }
  };

  // icônes de capacité
  const GL = WB.EXGLYPH;
  GL.cimeterre0 = function (c, h) { c.beginPath(); c.moveTo(-h * 0.7, h * 0.7); c.quadraticCurveTo(h * 0.9, h * 0.5, h * 0.75, -h * 0.8); c.quadraticCurveTo(h * 0.35, h * 0.2, -h * 0.7, h * 0.7); c.fill(); };
  GL.orbe0 = function (c, h) { c.beginPath(); c.arc(-h * 0.5, 0, h * 0.28, 0, PI2); c.fill(); c.beginPath(); c.moveTo(-h * 0.2, -h * 0.12); c.lineTo(h * 0.9, -h * 0.3); c.lineTo(h * 0.9, h * 0.3); c.lineTo(-h * 0.2, h * 0.12); c.closePath(); c.stroke(); };
  GL.colonnes0 = function (c, h) { for (const x of [-0.55, 0, 0.55]) { c.beginPath(); c.moveTo(x * h - h * 0.15, h * 0.8); c.lineTo(x * h - h * 0.1, -h * 0.5); c.quadraticCurveTo(x * h, -h * 0.85, x * h + h * 0.1, -h * 0.5); c.lineTo(x * h + h * 0.15, h * 0.8); c.closePath(); c.fill(); } };
  GL.spectres0 = function (c, h) { c.beginPath(); c.arc(0, -h * 0.15, h * 0.5, Math.PI, 0); c.lineTo(h * 0.5, h * 0.7); c.lineTo(h * 0.25, h * 0.5); c.lineTo(0, h * 0.7); c.lineTo(-h * 0.25, h * 0.5); c.lineTo(-h * 0.5, h * 0.7); c.closePath(); c.fill(); };
  GL.maree0 = function (c, h) { for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(0, h * 0.2, h * (0.3 + k * 0.28), Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } };
})(window.WB);
