'use strict';
// Gardiens du Royaume des Glaces (suite) : Guerrier du Givre (lance) et Maître des Tempêtes Polaires (bâton).
// Corps et armes : pixel art 128x128 (img/guerrier_sheet.png, img/maitre_sheet.png), animations par images.
window.WB = window.WB || {};
(function (WB) {
  const H = WB.exH, PI2 = Math.PI * 2, clamp = H.clamp, snd = (n, v) => H.snd(n, v), rnd = (a, b) => a + Math.random() * (b - a);
  // Norme WARBLAST : cadre de création / hauteur visible cible : gardiens 144/120, mini-boss 168/140, boss 240/200 (personnage principal 96/80).
  // Le personnage principal mesure environ 50 px à l'écran pour 80 px de hauteur visible : 1 px de sprite = 0,625 px à l'écran pour tout le monde.
  const SH = WB.SHEETS = {
    colosse: { fw: 144, size: 1.5, FR: { idle: 0, walk: 4, armor: 8, erupt: 11, aval: 15, hurt: 18 } },
    guerrier: { fw: 144, adj: 0.889, size: 1.5, FR: { idle: 0, walk: 4, strike: 8, spears: 11, charge: 13, hurt: 15 } },
    maitre: { fw: 144, adj: 0.863, size: 1.5, FR: { idle: 0, walk: 4, orbs: 8, prison: 11, storm: 13, hurt: 15 } },
    souverain: { fw: 168, adj: 1.118, size: 1.75, FR: { idle: 0, walk: 4, sword: 8, circle: 11, glacier: 13, hurt: 15 } },
    boss: { fw: 240, adj: 1.035, size: 2.5, FR: { idle: 0, walk: 4, ray: 8, prison: 11, meteor: 13, blizz: 15, cata: 17, hurt: 19 } }
  };
  SH.gardien1 = { fw: 192, adj: 0.993, size: 1.75, FR: { idle: 0, walk: 4, hurt: 8 } };
  SH.seigneur1 = { fw: 288, adj: 1.006, size: 2.5, FR: { idle: 0, walk: 4, hurt: 8 } };
  WB.PX = 0.625;
  WB.gPose = function (f, tl) { let tot = 0; for (const s of tl) tot += s[1]; f.exPose = { tl: tl, t0: WB.G.t, tot: tot }; };
  function poseFrame(p) { if (!p) return -1; const t = WB.G.t - p.t0; if (t > p.tot) return -1; let a = 0; for (const s of p.tl) { a += s[1]; if (t <= a) return s[0]; } return -1; }
  WB.drawGarde = function (c, x, y, s, o, key) {
    if (!WB.imgReady(key)) return false; const D = SH[key], FR = D.FR, FW = D.fw, pf = poseFrame(o.pose); let fr;
    if (o.dead || o.hurt) fr = FR.hurt; else if (pf >= 0) fr = pf; else if (o.moving) fr = FR.walk + (Math.floor((o.walk || 0) * 0.5) % 4 + 4) % 4; else fr = FR.idle + (Math.floor((o.t || 0) * 5) % 4);
    if (o.moving && !o.dead && !o.hurt && pf < 0 && WB.imgReady(key + '8')) {
      const ang = Math.atan2(o.fy || 0, o.fx || 1), row = (Math.round(ang / (Math.PI / 4)) % 8 + 8) % 8, col = (Math.floor((o.walk || 0) * 0.55) % 6 + 6) % 6, k8 = WB.PX * s * (D.adj || 1) * ((o.scale || D.size) / D.size);
      c.save(); c.translate(x, y + 0.7 * (o.hr || 28)); if (o.alpha != null) c.globalAlpha = o.alpha;
      c.fillStyle = 'rgba(8,16,40,.34)'; c.beginPath(); c.ellipse(0, 0, FW * 0.2 * k8, FW * 0.045 * k8, 0, 0, PI2); c.fill();
      c.scale(k8, k8); c.imageSmoothingEnabled = false;
      c.drawImage(WB.IMG[key + '8'], col * FW, row * FW, FW, FW, -FW / 2, -(FW - 6), FW, FW); c.restore(); return true;
    }
    const dir = (o.fx || 0) >= 0 ? 1 : -1, k = WB.PX * s * (D.adj || 1) * ((o.scale || D.size) / D.size);
    c.save(); c.translate(x, y + 0.7 * (o.hr || 28)); if (o.alpha != null) c.globalAlpha = o.alpha;
    c.fillStyle = 'rgba(8,16,40,.34)'; c.beginPath(); c.ellipse(0, 0, FW * 0.2 * k, FW * 0.045 * k, 0, 0, PI2); c.fill();
    c.scale(dir * k, k); c.imageSmoothingEnabled = false;
    c.drawImage(WB.IMG[key], fr * FW, 0, FW, FW, -FW / 2, -(FW - 6), FW, FW);
    c.restore(); return true;
  };
  const fxCol = '#9be8fa';
  function converge(G, x, y, n, R, col) { G.exp = G.exp || []; for (let i = 0; i < n && G.exp.length < 190; i++) { const a = Math.random() * PI2, r = R * rnd(0.6, 1); G.exp.push({ k: 'd', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8, vx: -Math.cos(a) * r * 2.6, vy: -Math.sin(a) * r * 2.1, g: 0, life: 0.38, t: 0, s: 3 }); } }
  function spikeDraw(c, s, e, stay) {
    const u = e.t - s.t0; let fr, al = 1; if (u < 0.2) fr = Math.floor(u / 0.2 * 5.99); else if (u < stay) fr = 5; else { fr = 6 + Math.min(2, Math.floor((u - stay) / 0.16)); if (u > stay + 0.5) al = clamp(1 - (u - stay - 0.5) / 0.3, 0, 1); }
    if (al <= 0) return; const w = 78 * s.sc, h = 117 * s.sc; WB.fxSprite(c, 'spike', fr, s.x, s.y + 10, w, h, al, 0, 'b');
    if (u < 0.22) WB.fxSprite(c, 'burst', Math.floor(u / 0.22 * 5.99), s.x, s.y, 74 * s.sc, 74 * s.sc, 0.9);
  }

  // ======================= GUERRIER DU GIVRE =======================
  const GF = SH.guerrier.FR;
  // 1. Frappe cryogénique : l'arme se charge d'énergie bleue, frappe le sol, une onde de glace circulaire se propage et fissure le sol
  const CR = { wind: 0.85, speed: 560, R: 310, dmg: 34, band: 44 };
  WB.exRegister('cryo', { name: 'Frappe cryogénique', col: '#8fd8ff', rech: 6, tier: 'mini', dmg: CR.dmg }, function (f, aim, c) {
    H.add({ k: 'cryo', owner: f, ab: 'cryo', keep: true, x: f.x, y: f.y, life: CR.wind + CR.R / CR.speed + 2.4, mul: c.mul, slam: false, seed: Math.random() * 1000, cracks: null });
    WB.gPose(f, [[GF.strike, 0.4], [GF.strike + 1, 0.45]]); f.excl.busy = CR.wind + 0.5; snd('gl_charge', 0.6);
  });
  function mkCracks(e) {
    const L = [], n = 12; let sd = e.seed; const r = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
    for (let i = 0; i < n; i++) { let a = i / n * PI2 + r() * 0.4, d = 20, pts = [[0, 0]]; while (d < CR.R + 20) { d += 22 + r() * 18; a += (r() - 0.5) * 0.5; pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.92]); } L.push(pts); }
    return L;
  }
  WB.EXK.cryo = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      if (!e.slam && e.t < CR.wind) { e.x = f.x; e.y = f.y; converge(G, f.x, f.y - 40, 3, 70, fxCol); }
      if (!e.slam && e.t >= CR.wind) {
        e.slam = true; e.cracks = mkCracks(e); e.hit = {}; WB.gPose(f, [[GF.strike + 2, 0.5]]); G.shake(10); snd('gl_frost', 0.9);
        G.fx('ring', e.x, e.y, { r: 130, col: '#cdf6ff', life: 0.5, w: 8 }); WB.exShards(G, e.x, e.y, 16, 360, { s: 14, up: 120 });
      }
      if (e.slam) {
        const s = Math.min(CR.R, CR.speed * (e.t - CR.wind)); e.s = s;
        for (const t of H.foes(f)) { const d = Math.hypot(t.x - e.x, t.y - e.y); if (!e.hit[t.id] && Math.abs(d - s) < CR.band + t.r * 0.4) { e.hit[t.id] = 1; H.hit(f, t, CR.dmg, e, 380, (t.x - e.x) / (d || 1), (t.y - e.y) / (d || 1)); WB.exSlow(t, 1.4, 0.4, 'ice'); WB.exShards(G, t.x, t.y, 6, 300, { s: 13, up: 120 }); snd('gl_armorhit', 0.5); } }
        if (s < CR.R) { for (let i = 0; i < 2; i++) { const a = Math.random() * PI2; WB.exShards(G, e.x + Math.cos(a) * s, e.y + Math.sin(a) * s * 0.92, 1, 240, { s: 12, up: 200, dir: a, spread: 0.5 }); } }
      }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      if (!e.slam) {
        const u = clamp(e.t / CR.wind, 0, 1); c.save(); c.globalAlpha = 0.25 + 0.2 * Math.sin(time * 16); c.strokeStyle = fxCol; c.lineWidth = 2; c.setLineDash([10, 8]); c.beginPath(); c.arc(e.x, e.y, CR.R, 0, PI2); c.stroke(); c.setLineDash([]);
        c.globalAlpha = 0.18 + u * 0.3; const g = c.createRadialGradient(e.x, e.y, 4, e.x, e.y, 90); g.addColorStop(0, 'rgba(200,245,255,.9)'); g.addColorStop(1, 'rgba(60,160,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(e.x, e.y, 90, 0, PI2); c.fill(); c.restore(); return;
      }
      const s = e.s || 0, age = e.t - CR.wind - CR.R / CR.speed, fade = age < 0.5 ? 1 : clamp(1 - (age - 0.5) / 1.8, 0, 1); if (fade <= 0) return;
      c.save(); c.globalAlpha = 0.2 * fade; c.fillStyle = '#bfeaff'; c.beginPath(); c.ellipse(e.x, e.y, s, s * 0.92, 0, 0, PI2); c.fill();
      c.translate(e.x, e.y); c.lineCap = 'round'; c.lineJoin = 'round';
      for (const lw of [[7, 'rgba(40,120,220,.55)'], [3, '#e6faff']]) { c.lineWidth = lw[0]; c.strokeStyle = lw[1]; c.globalAlpha = fade; c.beginPath(); for (const pts of e.cracks) { let on = false; for (const p of pts) { if (Math.hypot(p[0], p[1]) > s) break; if (!on) { c.moveTo(p[0], p[1]); on = true; } else c.lineTo(p[0], p[1]); } } c.stroke(); }
      if (s < CR.R) { c.globalAlpha = 0.9; c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, s, s * 0.92, 0, 0, PI2); c.stroke(); c.strokeStyle = 'rgba(120,210,255,.6)'; c.lineWidth = 12; c.stroke(); }
      c.restore();
    }
  };
  // 2. Lances de glace : zones annoncées, grandes lances qui surgissent l'une après l'autre devant le guerrier
  const LA = { n: 7, start: 95, step: 78, warn: 0.75, gap: 0.12, dmg: 30, rad: 48, stay: 1.15 };
  WB.exRegister('lances', { name: 'Lances de glace', col: '#b6ecff', rech: 5.5, tier: 'mini', dmg: LA.dmg }, function (f, aim, c) {
    const d = Math.hypot(aim.x, aim.y) || 1, dx = aim.x / d, dy = aim.y / d, sp = [];
    for (let i = 0; i < LA.n; i++) { const L = LA.start + i * LA.step, off = (i % 2 ? 1 : -1) * (14 + i * 9); sp.push({ x: f.x + dx * L - dy * off, y: f.y + dy * L + dx * off, sc: 0.95 + i * 0.05, t0: null, i: i }); }
    H.add({ k: 'lances', owner: f, ab: 'lances', keep: true, x: f.x, y: f.y, life: LA.warn + LA.n * LA.gap + LA.stay + 1.2, mul: c.mul, spikes: sp });
    WB.gPose(f, [[GF.spears, 0.4], [GF.spears + 1, 0.5]]); f.excl.busy = 0.9; snd('gl_charge', 0.4);
  });
  WB.EXK.lances = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      for (const s of e.spikes) {
        if (s.t0 == null && e.t >= LA.warn + s.i * LA.gap) {
          s.t0 = e.t; snd('gl_lance', 0.5); WB.exShards(G, s.x, s.y, 4, 260, { s: 12, up: 180 });
          for (const t of H.foes(f)) { const d = Math.hypot(t.x - s.x, t.y - s.y); if (d < LA.rad + t.r * 0.4 && !e.hit[t.id + ':' + s.i]) { e.hit[t.id + ':' + s.i] = 1; H.hit(f, t, LA.dmg, e, 260, (t.x - s.x) / (d || 1), (t.y - s.y) / (d || 1)); } }
        }
        if (s.t0 != null && !s.brk && e.t - s.t0 > LA.stay) { s.brk = true; WB.exShards(G, s.x, s.y, 6, 280, { s: 12, up: 120 }); if (s.i % 2 === 0) snd('gl_shatter', 0.4); }
      }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      for (const s of e.spikes) if (s.t0 == null) {
        const u = clamp(e.t / (LA.warn + s.i * LA.gap), 0, 1); c.save(); c.globalAlpha = 0.25 + 0.5 * u * (0.6 + 0.4 * Math.sin(time * 22)); c.strokeStyle = '#a8f0ff'; c.fillStyle = 'rgba(120,220,255,.25)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(s.x, s.y, LA.rad * (1.1 - u * 0.25), LA.rad * 0.55 * (1.1 - u * 0.25), 0, 0, PI2); c.fill(); c.stroke(); c.restore();
      }
    },
    top: function (c, e) { const o = e.spikes.filter(s => s.t0 != null).sort((p, q) => p.y - q.y); for (const s of o) spikeDraw(c, s, e, LA.stay); }
  };
  // 3. Charge du blizzard : le guerrier se recouvre de glace et fonce, traînée glacée, explosion à l'impact
  const BC = { wind: 0.55, dist: 440, dmg: 38 };
  WB.exRegister('blizzcharge', { name: 'Charge du blizzard', col: '#7fe0ff', rech: 7, tier: 'mini', dmg: BC.dmg }, function (f, aim, c) {
    const d = Math.hypot(aim.x, aim.y) || 1;
    H.add({ k: 'bcharge', owner: f, ab: 'blizzcharge', keep: false, x: f.x, y: f.y, dx: aim.x / d, dy: aim.y / d, life: BC.wind + 1.6, mul: c.mul, go: false, seen: {} });
    WB.gPose(f, [[GF.charge, BC.wind], [GF.charge + 1, 1.2]]); f.excl.busy = BC.wind + 0.9; snd('gl_blizz', 0.7);
  });
  WB.EXK.bcharge = {
    upd: function (e, dt, f, G) {
      e.life -= dt; if (!f.alive) return true;
      if (!e.go) { e.x = f.x; e.y = f.y; converge(G, f.x, f.y, 3, 60); if (e.t >= BC.wind) { e.go = true; e.x0 = f.x; e.y0 = f.y; f.dash = { dx: e.dx, dy: e.dy, t: BC.dist / 1700, hit: new Set(), dmg: BC.dmg * e.mul }; snd('gl_blizz2', 0.8); } return false; }
      if (f.dash) {
        WB.exSnow(G, f.x - e.dx * 20, f.y - e.dy * 20, 3, 160, { dir: Math.atan2(-e.dy, -e.dx), spread: 0.7 }); if (Math.random() < 0.7) WB.exShards(G, f.x, f.y, 1, 120, { s: 12, g: 60, dir: Math.atan2(-e.dy, -e.dx), spread: 0.8 });
        for (const id of f.dash.hit) if (!e.seen[id]) { e.seen[id] = 1; const t = G.F.find(q => q.id === id); if (t) { WB.exSlow(t, 1.6, 0.45, 'ice'); WB.exShards(G, t.x, t.y, 10, 380, { s: 14, up: 120 }); G.fx('burst', t.x, t.y, { col: '#e8f6ff', n: 14, life: 0.5 }); G.shake(7); snd('gl_avahit', 0.7); } }
      } else if (!e.done) { e.done = true; const big = Object.keys(e.seen).length > 0; WB.exShards(G, f.x, f.y, big ? 16 : 10, 340, { s: 14, up: 100 }); G.fx('ring', f.x, f.y, { r: big ? 110 : 70, col: '#cdf6ff', life: 0.4, w: 6 }); snd('gl_slam', big ? 0.6 : 0.4); f.exPose = null; return true; }
      return false;
    },
    ground: function (c, e, time) { if (!e.go || !e.owner.dash) return; },
    top: function (c, e, time) {
      const f = e.owner; if (!f.alive) return; const act = !e.done;
      if (act) { c.save(); const g = c.createRadialGradient(f.x, f.y, 4, f.x, f.y, 70 * f.scale); g.addColorStop(0, 'rgba(210,248,255,.55)'); g.addColorStop(1, 'rgba(60,160,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, 70 * f.scale, 0, PI2); c.fill();
        if (e.go && f.dash) { c.strokeStyle = 'rgba(235,250,255,.85)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = -3; i <= 3; i++) { const o = i * 11, L0 = 40 + Math.abs(i) * -6 + 38; c.globalAlpha = 0.8 - Math.abs(i) * 0.1; c.beginPath(); c.moveTo(f.x - e.dy * o - e.dx * 18, f.y + e.dx * o - e.dy * 18); c.lineTo(f.x - e.dy * o - e.dx * L0 * 1.6, f.y + e.dx * o - e.dy * L0 * 1.6); c.stroke(); } } c.restore(); }
    }
  };

  // ======================= MAÎTRE DES TEMPÊTES POLAIRES =======================
  const MF = SH.maitre.FR;
  function orbDraw(c, x, y, r, a) {
    c.save(); c.globalAlpha = a; let g = c.createRadialGradient(x, y, 1, x, y, r * 2.2); g.addColorStop(0, 'rgba(210,250,255,.85)'); g.addColorStop(0.35, 'rgba(90,200,255,.45)'); g.addColorStop(1, 'rgba(40,120,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, PI2); c.fill();
    c.globalAlpha = a * 0.7; c.fillStyle = 'rgba(150,225,255,.55)'; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); c.strokeStyle = 'rgba(230,252,255,.9)'; c.lineWidth = 2; c.stroke();
    c.globalAlpha = a; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - r * 0.18, y - r * 0.18, r * 0.38, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - r * 0.45, y - r * 0.5, r * 0.16, 0, PI2); c.fill(); c.restore();
  }
  // 1. Orbes polaires : trois sphères se forment autour du maître, puis partent en se rabattant légèrement vers leurs cibles
  const OR = { wind: 0.8, n: 3, speed: 330, turn: 2.2, life: 3.4, dmg: 24, rad: 66, r: 15 };
  WB.exRegister('orbes_p', { name: 'Orbes polaires', col: '#8fe6ff', rech: 6, tier: 'mini', dmg: OR.dmg }, function (f, aim, c) {
    const fs = H.foes(f).filter(t => H.dist(f, t) < 820).sort((a, b) => H.dist(f, a) - H.dist(f, b)), orbs = [];
    for (let i = 0; i < OR.n; i++) orbs.push({ i: i, tgt: fs.length ? fs[i % fs.length] : null, x: f.x, y: f.y, vx: 0, vy: 0, live: false, dead: false, a0: aim });
    H.add({ k: 'orbsP', owner: f, ab: 'orbes_p', keep: true, x: f.x, y: f.y, life: OR.wind + OR.n * 0.18 + OR.life + 1, mul: c.mul, orbs: orbs, aim: aim });
    WB.gPose(f, [[MF.orbs, 0.3], [MF.orbs + 1, 0.5], [MF.orbs + 2, 0.4]]); f.excl.busy = OR.wind + 0.55; snd('gl_orb', 0.7);
  });
  function orbHome(e, f) { return { x: f.x + Math.cos(e.t * 3 + 2.1) * 0, y: f.y }; }
  WB.EXK.orbsP = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      for (const o of e.orbs) {
        if (o.dead) continue;
        if (!o.live) {
          const a = e.t * 3.2 + o.i * PI2 / OR.n, R = 26 + 20 * clamp(e.t / OR.wind, 0, 1); o.x = f.x + Math.cos(a) * R; o.y = f.y - 26 + Math.sin(a) * R * 0.7; o.form = clamp(e.t / OR.wind, 0, 1);
          if (e.t >= OR.wind + o.i * 0.18) { o.live = true; o.t0 = e.t; let dx = 1, dy = 0; if (o.tgt && o.tgt.alive) { const d = Math.hypot(o.tgt.x - o.x, o.tgt.y - o.y) || 1; dx = (o.tgt.x - o.x) / d; dy = (o.tgt.y - o.y) / d; } else { const d = Math.hypot(e.aim.x, e.aim.y) || 1; dx = e.aim.x / d; dy = e.aim.y / d; } o.vx = dx * OR.speed; o.vy = dy * OR.speed; snd('gl_orbfly', 0.45); }
          continue;
        }
        if (!o.tgt || !o.tgt.alive) { let b = null, bd = 1e9; for (const t of H.foes(f)) { const d = Math.hypot(t.x - o.x, t.y - o.y); if (d < bd) { bd = d; b = t; } } o.tgt = b; }
        if (o.tgt) { const sa = Math.atan2(o.vy, o.vx), ta = Math.atan2(o.tgt.y - o.y, o.tgt.x - o.x); let da = ta - sa; while (da > Math.PI) da -= PI2; while (da < -Math.PI) da += PI2; const na = sa + clamp(da, -OR.turn * dt, OR.turn * dt); o.vx = Math.cos(na) * OR.speed; o.vy = Math.sin(na) * OR.speed; }
        o.x += o.vx * dt; o.y += o.vy * dt; if (Math.random() < 0.8) WB.exSnow(G, o.x, o.y, 1, 30, {});
        let boom = e.t - o.t0 > OR.life || o.x < 40 || o.y < 40 || o.x > 6000 || o.y > 6000;
        for (const t of H.foes(f)) if (Math.hypot(t.x - o.x, t.y - o.y) < OR.r + t.r) boom = true;
        if (boom) {
          o.dead = true; o.boom = e.t; for (const t of H.foes(f)) { const d = Math.hypot(t.x - o.x, t.y - o.y); if (d < OR.rad + t.r * 0.4) { H.hit(f, t, OR.dmg, e, 300, (t.x - o.x) / (d || 1), (t.y - o.y) / (d || 1)); WB.exSlow(t, 1.2, 0.35, 'ice'); } }
          WB.exShards(G, o.x, o.y, 9, 330, { s: 12, up: 100 }); G.fx('burst', o.x, o.y, { col: '#bfeaff', n: 10, life: 0.4 }); snd('gl_orbhit', 0.55);
        }
      }
      return e.life <= 0;
    },
    top: function (c, e, time) {
      for (const o of e.orbs) {
        if (o.dead) { const u = (e.t - o.boom) / 0.4; if (u < 1) WB.fxSprite(c, 'burst', Math.floor(u * 5.99), o.x, o.y, 150, 150, 1 - u * 0.4); continue; }
        if (!o.live) orbDraw(c, o.x, o.y, OR.r * (0.3 + 0.7 * o.form), 0.4 + 0.6 * o.form);
        else { const sp = Math.hypot(o.vx, o.vy) || 1; c.save(); for (let k = 5; k >= 1; k--) { c.globalAlpha = 0.07 * (6 - k); c.fillStyle = '#9be8fa'; c.beginPath(); c.arc(o.x - o.vx / sp * k * 8, o.y - o.vy / sp * k * 8, OR.r * (1 - k * 0.12), 0, PI2); c.fill(); } c.restore(); orbDraw(c, o.x, o.y, OR.r, 1); }
      }
    }
  };
  // 2. Prison de cristal : marquage, cristaux qui jaillissent et se referment, la cible reste visible à travers, fissures puis explosion
  const PR = { mark: 0.85, dur: 3.2, dmg: 32, rad: 100 };
  WB.exRegister('prison_c', { name: 'Prison de cristal', col: '#a8f0ff', rech: 9, tier: 'mini', dmg: PR.dmg }, function (f, aim, c) {
    const t = aim.target || H.nearestFoe(f, 760);
    H.add({ k: 'cprison', owner: f, ab: 'prison_c', keep: true, x: t ? t.x : f.x + aim.x * 220, y: t ? t.y : f.y + aim.y * 220, tgt: t, life: PR.mark + PR.dur + 1.3, pdur: PR.dur, mul: c.mul, closed: false, ended: false, seed: Math.random() * 99 });
    WB.gPose(f, [[MF.prison, 0.4], [MF.prison + 1, 0.55]]); f.excl.busy = 0.8; snd('gl_orb', 0.5);
  });
  WB.EXK.cprison = {
    upd: function (e, dt, f, G) {
      e.life -= dt; const t = e.tgt;
      if (!e.closed) { if (t && t.alive) { e.x = t.x; e.y = t.y; } if (e.t >= PR.mark) { e.closed = true; e.t1 = e.t; if (t && t.alive) { G.status(t, 'root', e.pdur, 'ice'); WB.exSlow(t, e.pdur, 0.5, 'ice'); } WB.exShards(G, e.x, e.y, 14, 330, { s: 14, up: 160 }); G.shake(6); snd('gl_prison', 0.8); G.fx('ring', e.x, e.y, { r: 90, col: '#cdf6ff', life: 0.4, w: 6 }); } }
      else if (!e.ended) { if (t && t.alive) { e.x = t.x; e.y = t.y; } const u = e.t - e.t1; if (u > e.pdur - 0.9 && !e.warnS) { e.warnS = true; snd('gl_crackle', 0.6); }
        if (u >= e.pdur || !(t && t.alive)) { e.ended = true; e.t2 = e.t; for (const q of H.foes(f)) { const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < PR.rad + q.r * 0.4) H.hit(f, q, PR.dmg, e, 360, (q.x - e.x) / (d || 1), (q.y - e.y) / (d || 1)); } WB.exShards(G, e.x, e.y, 26, 430, { s: 16, up: 150 }); G.fx('burst', e.x, e.y, { col: '#e8f6ff', n: 18, life: 0.6 }); G.fx('ring', e.x, e.y, { r: PR.rad + 30, col: '#cdf6ff', life: 0.45, w: 8 }); G.shake(9); snd('gl_prisonend', 0.9); } }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      if (e.closed) return; const u = clamp(e.t / PR.mark, 0, 1), r = 90 - 45 * u; c.save(); c.translate(e.x, e.y); c.strokeStyle = '#bff3ff'; c.lineWidth = 3; c.globalAlpha = 0.45 + 0.4 * u;
      c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); c.rotate(time * 2.4); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(r + 4, 0); c.lineTo(r + 16, -7); c.lineTo(r + 16, 7); c.closePath(); c.stroke(); } c.restore();
    },
    top: function (c, e, time) {
      if (!e.closed || e.ended) return; const u = e.t - e.t1, grow = clamp(u / 0.28, 0, 1), left = e.pdur - u, crack = clamp(1 - left / 1.3, 0, 1);
      c.save(); c.translate(e.x, e.y); const shake = left < 0.9 ? Math.sin(time * 70) * 2 * (1 - left / 0.9) : 0; c.translate(shake, 0);
      // cristal translucide qui enferme la cible
      const H0 = 78 * grow, W0 = 46 * grow; c.globalAlpha = 0.34; const g = c.createLinearGradient(-W0, -H0, W0, 10); g.addColorStop(0, '#e8fdff'); g.addColorStop(0.5, '#6fd0ff'); g.addColorStop(1, '#2a7fd0'); c.fillStyle = g;
      c.beginPath(); c.moveTo(0, -H0 - 14 * grow); c.lineTo(W0, -H0 * 0.45); c.lineTo(W0 * 0.9, 14); c.lineTo(0, 24); c.lineTo(-W0 * 0.9, 14); c.lineTo(-W0, -H0 * 0.45); c.closePath(); c.fill();
      c.globalAlpha = 0.85; c.strokeStyle = '#eafcff'; c.lineWidth = 3; c.stroke(); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(0, -H0 - 14 * grow); c.lineTo(0, 24); c.moveTo(-W0, -H0 * 0.45); c.lineTo(0, -H0 * 0.1); c.lineTo(W0, -H0 * 0.45); c.stroke();
      c.globalAlpha = 0.55; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-W0 * 0.6, -H0 * 0.7); c.lineTo(-W0 * 0.3, -H0 * 0.9); c.lineTo(-W0 * 0.35, -H0 * 0.35); c.closePath(); c.fill();
      c.restore();
      // pics qui s'élèvent autour
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI2 + 0.2, R = 46, px = e.x + Math.cos(a) * R, py = e.y + Math.sin(a) * R * 0.8 + 16, fr = Math.min(5, Math.floor(grow * 5.99)); WB.fxSprite(c, 'spike', fr, px, py, 50, 75, 1, 0, 'b'); }
      if (crack > 0) WB.fxSprite(c, 'crack', Math.min(2, Math.floor(crack * 2.99)), e.x, e.y - 10, 120, 120, 0.4 + crack * 0.6);
    }
  };
  // 3. Tempête polaire : ambiance qui se glace, vent et neige, blocs de glace annoncés puis tombés, cratères qui ralentissent
  const TE = { wind: 0.9, R: 520, dur: 6.5, every: 0.4, warn: 1.0, dmg: 26, rad: 74, crater: 3.4 };
  WB.exRegister('tempete', { name: 'Tempête polaire', col: '#d6f0ff', rech: 12, tier: 'mini', dmg: TE.dmg }, function (f, aim, c) {
    H.add({ k: 'storm', owner: f, ab: 'tempete', keep: true, x: f.x, y: f.y, life: TE.wind + TE.dur + 3.8, mul: c.mul, blocks: [], craters: [], nx: TE.wind, seed: Math.random() * 99 });
    WB.gPose(f, [[MF.storm, 0.5], [MF.storm + 1, TE.wind + TE.dur * 0.5]]); f.excl.busy = 1.1; snd('gl_storm', 0.9);
  });
  function stormAmb(e) { const T = e.t; return T < TE.wind ? T / TE.wind : T < TE.wind + TE.dur ? 1 : clamp(1 - (T - TE.wind - TE.dur) / 2.2, 0, 1); }
  WB.EXK.storm = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      if (e.t < TE.wind + TE.dur) {
        while (e.t >= e.nx && e.nx < TE.wind + TE.dur) {
          e.nx += TE.every; const fs = H.foes(f).filter(t => Math.hypot(t.x - e.x, t.y - e.y) < TE.R + 60);
          for (let k = 0; k < 2; k++) { let x, y; if (k === 0 && fs.length) { const t = fs[(Math.random() * fs.length) | 0]; x = t.x + rnd(-70, 70); y = t.y + rnd(-70, 70); } else { const a = Math.random() * PI2, r = Math.sqrt(Math.random()) * TE.R; x = e.x + Math.cos(a) * r; y = e.y + Math.sin(a) * r * 0.9; } e.blocks.push({ x: x, y: y, t0: e.t, done: false, rot: rnd(0, 6.28) }); }
        }
        if (e.t % 0.18 < dt) { WB.exSnow(G, e.x + rnd(-TE.R, TE.R), e.y + rnd(-TE.R, TE.R) * 0.7, 3, 520, { dir: 0.25, spread: 0.2 }); }
        if (Math.random() < 0.03) snd('gl_wind', 0.35);
      }
      for (const b of e.blocks) if (!b.done && e.t >= b.t0 + TE.warn) {
        b.done = true; b.hitT = e.t; for (const t of H.foes(f)) { const d = Math.hypot(t.x - b.x, t.y - b.y); if (d < TE.rad + t.r * 0.4) H.hit(f, t, TE.dmg, e, 330, (t.x - b.x) / (d || 1), (t.y - b.y) / (d || 1)); }
        WB.exShards(G, b.x, b.y, 10, 380, { s: 14, up: 200 }); G.fx('burst', b.x, b.y, { col: '#e8f6ff', n: 12, life: 0.5 }); G.fx('ring', b.x, b.y, { r: TE.rad, col: '#cdf6ff', life: 0.3, w: 5 }); snd('gl_meteor', 0.45); if (e.craters.length < 40) e.craters.push({ x: b.x, y: b.y, until: e.t + TE.crater, seed: b.rot });
      }
      if (e.t % 0.25 < dt) for (const cr of e.craters) if (e.t < cr.until) for (const t of H.foes(f)) if (Math.hypot(t.x - cr.x, t.y - cr.y) < TE.rad * 0.9) WB.exSlow(t, 0.5, 0.35, 'ice');
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      const am = stormAmb(e); c.save(); c.globalAlpha = 0.1 * am; c.fillStyle = '#9fd8ff'; c.beginPath(); c.arc(e.x, e.y, TE.R, 0, PI2); c.fill(); c.globalAlpha = 0.35 * am; c.strokeStyle = '#d6f0ff'; c.lineWidth = 3; c.setLineDash([16, 14]); c.lineDashOffset = -time * 40; c.beginPath(); c.arc(e.x, e.y, TE.R, 0, PI2); c.stroke(); c.setLineDash([]); c.restore();
      for (const cr of e.craters) { const a = clamp((cr.until - e.t) / 1.2, 0, 1); if (a <= 0) continue; WB.fxSprite(c, 'crack', Math.floor(cr.seed) % 3, cr.x, cr.y, TE.rad * 2.2, TE.rad * 2, 0.75 * a); c.save(); c.globalAlpha = 0.25 * a; c.fillStyle = '#bfeaff'; c.beginPath(); c.ellipse(cr.x, cr.y, TE.rad * 0.9, TE.rad * 0.7, 0, 0, PI2); c.fill(); c.restore(); }
      for (const b of e.blocks) if (!b.done) { const u = clamp((e.t - b.t0) / TE.warn, 0, 1); c.save(); c.globalAlpha = 0.25 + 0.5 * u; c.strokeStyle = '#ff9a8a'; c.fillStyle = 'rgba(255,120,100,.14)'; c.lineWidth = 3; c.beginPath(); c.ellipse(b.x, b.y, TE.rad * (1.05 - 0.2 * u), TE.rad * 0.72 * (1.05 - 0.2 * u), 0, 0, PI2); c.fill(); c.stroke(); c.globalAlpha = 0.5 * u; c.fillStyle = 'rgba(10,20,50,.5)'; c.beginPath(); c.ellipse(b.x, b.y, TE.rad * 0.5 * u, TE.rad * 0.34 * u, 0, 0, PI2); c.fill(); c.restore(); }
    },
    top: function (c, e, time) {
      for (const b of e.blocks) if (!b.done) { const u = (e.t - b.t0) / TE.warn, p = clamp((u - 0.62) / 0.38, 0, 1); if (p <= 0) continue; const y = b.y - (1 - p) * (p * 0 + 520), sz = 74 + 20 * p; c.save(); c.globalAlpha = 0.5 * p; c.strokeStyle = '#cfefff'; c.lineWidth = 6; c.beginPath(); c.moveTo(b.x + 10, y - 150); c.lineTo(b.x, y); c.stroke(); c.restore(); WB.fxSprite(c, 'shard', (b.rot * 2 | 0) % 6, b.x, y, sz, sz, 1, b.rot + time * 3); }
    },
    screen: function (c, e, W, Hh, time) {
      const am = stormAmb(e); if (am <= 0) return; c.save(); c.globalAlpha = 0.28 * am; c.fillStyle = '#16305a'; c.fillRect(0, 0, W, Hh);
      const g = c.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.3, W / 2, Hh / 2, Math.max(W, Hh) * 0.75); g.addColorStop(0, 'rgba(180,225,255,0)'); g.addColorStop(1, 'rgba(210,240,255,.5)'); c.globalAlpha = am * 0.8; c.fillStyle = g; c.fillRect(0, 0, W, Hh);
      c.globalAlpha = 0.5 * am; c.strokeStyle = '#eaf8ff'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 46; i++) { const sp = 700 + (i % 5) * 160, x = ((i * 97.3 + time * sp) % (W + 200)) - 100, y = (i * 53.7 + Math.sin(i + time) * 8) % Hh; c.moveTo(x, y); c.lineTo(x - 36, y + 8); } c.stroke(); c.restore();
    }
  };

  // icônes
  const G = WB.EXGLYPH;
  G.cryo = function (c, h) { c.beginPath(); c.arc(0, 0, h * 0.35, 0, PI2); c.stroke(); c.beginPath(); c.arc(0, 0, h * 0.75, 0, PI2); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; c.beginPath(); c.moveTo(Math.cos(a) * h * 0.35, Math.sin(a) * h * 0.35); c.lineTo(Math.cos(a + 0.2) * h * 0.75, Math.sin(a + 0.2) * h * 0.75); c.stroke(); } };
  G.lances = function (c, h) { for (const [x, k] of [[-0.6, 0.7], [0, 1], [0.6, 0.7]]) { c.beginPath(); c.moveTo(x * h, h * 0.8); c.lineTo(x * h - h * 0.18, h * 0.8 - h * 0.7 * k); c.lineTo(x * h, h * 0.8 - h * 1.6 * k); c.lineTo(x * h + h * 0.18, h * 0.8 - h * 0.7 * k); c.closePath(); c.fill(); } };
  G.blizzcharge = function (c, h) { c.beginPath(); c.moveTo(-h * 0.9, -h * 0.4); c.lineTo(-h * 0.1, -h * 0.4); c.moveTo(-h * 0.9, h * 0.4); c.lineTo(-h * 0.1, h * 0.4); c.moveTo(-h * 0.9, 0); c.lineTo(h * 0.5, 0); c.stroke(); c.beginPath(); c.moveTo(h * 0.2, -h * 0.55); c.lineTo(h * 0.85, 0); c.lineTo(h * 0.2, h * 0.55); c.closePath(); c.fill(); };
  G.orbes_p = function (c, h) { for (const [x, y, r] of [[0, -0.45, 0.32], [-0.5, 0.35, 0.28], [0.5, 0.35, 0.28]]) { c.beginPath(); c.arc(x * h, y * h, r * h, 0, PI2); c.stroke(); c.beginPath(); c.arc(x * h - r * h * 0.2, y * h - r * h * 0.2, r * h * 0.3, 0, PI2); c.fill(); } };
  G.prison_c = function (c, h) { c.beginPath(); c.moveTo(0, -h * 0.95); c.lineTo(h * 0.6, -h * 0.35); c.lineTo(h * 0.5, h * 0.7); c.lineTo(-h * 0.5, h * 0.7); c.lineTo(-h * 0.6, -h * 0.35); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0, -h * 0.95); c.lineTo(0, h * 0.7); c.moveTo(-h * 0.6, -h * 0.35); c.lineTo(h * 0.6, -h * 0.35); c.stroke(); c.beginPath(); c.arc(0, h * 0.05, h * 0.16, 0, PI2); c.fill(); };
  G.tempete = function (c, h) { c.beginPath(); for (let i = 0; i < 28; i++) { const a = i * 0.45, r = h * 0.1 + i * h * 0.03; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); for (const [x, y] of [[0.65, -0.6], [-0.7, 0.55], [0.7, 0.6]]) { c.beginPath(); c.arc(x * h, y * h, h * 0.1, 0, PI2); c.fill(); } };
  WB.prisonCfg = PR;

  // Road Game niveau 1 : le Gardien des Tempêtes (mini-boss) et le Seigneur de la Foudre (boss) utilisent les nouveaux sprites, à la norme de taille
  // (mini-boss ≈ 108 px, boss ≈ 154 px à l'écran). Les anciens corps vectoriels restent en secours tant que les images ne sont pas chargées.
  (function () {
    const BODY = WB.ROAD_BODY; if (!BODY || !BODY.gardien || !BODY.seigneur) return;
    function wrap(cls, key, kk, V) {
      return function (ctx, o) {
        if (!WB.imgReady(key)) return V(ctx, o);
        const D = SH[key], FW = D.fw, dir = o.dir || 1, t = o.t || 0; let img, col, row = 0;
        if (o.dead || o.hurt) { img = WB.IMG[key]; col = D.FR.hurt; }
        else if (o.moving && WB.imgReady(key + '8')) { img = WB.IMG[key + '8']; row = dir > 0 ? 0 : 4; col = (Math.floor((o.walk || 0) * 0.55) % 6 + 6) % 6; }
        else { img = WB.IMG[key]; col = D.FR.idle + (Math.floor(t * 5) % 4); }
        const en = o.charging ? 1 : (o.cwind ? (o.anim || 0) : (o.glow || 0));
        ctx.save();
        if (en > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, -10, 6, 0, -10, 90 * kk / 0.86); g.addColorStop(0, 'rgba(110,200,255,' + 0.45 * en + ')'); g.addColorStop(1, 'rgba(110,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -10, 90 * kk / 0.86, 0, PI2); ctx.fill(); ctx.restore(); }
        ctx.translate(0, 24); if (o.charging) ctx.rotate(dir * 0.14); if (o.cwind) ctx.scale(1 + (o.anim || 0) * 0.06, 1 - (o.anim || 0) * 0.08);
        if (o.act > 0) ctx.scale(1.05, 0.96);
        ctx.scale(kk, kk); ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, col * FW, row * FW, FW, FW, -FW / 2, -(FW - 8), FW, FW); ctx.restore();
      };
    }
    BODY.gardienV = BODY.gardien; BODY.seigneurV = BODY.seigneur;
    BODY.gardien = wrap('gardien', 'gardien1', 0.862, BODY.gardienV); BODY.seigneur = wrap('seigneur', 'seigneur1', 1.014, BODY.seigneurV);
  })();
})(window.WB);
