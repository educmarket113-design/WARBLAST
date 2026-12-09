'use strict';
// Road Game, niveau 3, Actes 7 à 9 : ROI DES ABYSSES, artisan-magicien, trident restauré.
// Planche img/roi_abysses_sheet.png (28 images de 256 px, 5 angles). Capacités (NOUVELLES PROPOSITIONS) et valeurs : PROVISOIRES.
//  1 Coup de cimeterre   2 Rayon de l'orbe   3 Colonnes d'eau   4 Appel des spectres (invocation)   5 Marée du Roi (aspiration puis onde)
// Acte 7 : première confrontation, dégâts reçus par le Roi réduits de 90 % (appliqué au calcul réel), défaite scénarisée.
// Acte 8 : l'artisan-magicien reconstitue le trident (désactive la réduction). Acte 9 : revanche, combat à dégâts normaux, conclusion.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, TS = 64, K = WB.roadKit, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY, ST = WB.abyssStory;
  const { dist, hurt, steer, stop, face, setSt, cdReady, players } = H, snd = H.snd;
  const FW = 256, CW = 246, CH = 241, COLS = 10, KS = 1.75, GYF = 238, CXF = 128;
  const F = { idle: 0, move: 4, spawn: 8, atk: 11, c1: 14, c2: 17, c3: 20, hurt: 23, big: 24, death: 25 };
  const VIEWS = [0, 38, 72, 135, 180];
  WB.BOSS_CLS.ab_roi = 1;

  FP.ab_roi = { name: 'Roi des Abysses', hp: 5200, r: 70, speed: 235, aggro: 2200, dmg: 20, scale: 1, corpse: 2.4,
    atkReach: 330, atkWind: 0.55, atkT: 0.22, atkLunge: 560, atkMul: 1.2, atkCd: 1.6, atkArc: 1.1,
    c1Wind: 1.0, c1Fire: 0.5, c1W: 110, c1Len: 1300, c1Mul: 1.4, c1Rec: 0.8, c1Cd: 8, c1Min: 260,
    c2Wind: 0.8, c2N: 3, c2R: 120, c2Fuse: 1.15, c2Mul: 1.4, c2Rec: 0.8, c2Cd: 10,
    c3Wind: 1.1, c3Max: 2, c3HpMul: 0.12, c3Rec: 0.7, c3Cd: 17,
    c4Wind: 0.9, c4Dur: 2.2, c4Pull: 900, c4Spd: 230, c4Nova: 360, c4Mul: 1.7, c4Rec: 0.9, c4Cd: 14,
    phase2: 0.5, phase2Cd: 0.75, phase2Spd: 1.12 };

  let img = new Image(); let imgOk = false, started = false; const mkImg = () => { img = new Image(); img.onload = () => { imgOk = true; }; }; mkImg();
  WB.abyssSheets = WB.abyssSheets || {}; WB.abyssSheets['ab_roi'] = () => { if (!started) return; started = false; imgOk = false; try { img.onload = null; img.src = ''; } catch (e) {} mkImg(); };   // libère la planche (mémoire mobile)
  function ensure() { if (!started) { started = true; img.src = 'img/roi_abysses_sheet.png?v=20261209c'; } }
  function pickView(fx, fy) { const a = Math.atan2(Math.abs(fx), fy) * 180 / Math.PI; let b = 0, bd = 999; for (let i = 0; i < VIEWS.length; i++) { const d = Math.abs(VIEWS[i] - a); if (d < bd) { bd = d; b = i; } } return b; }
  BD.ab_roi = function (ctx, o) {
    ensure(); if (!imgOk) return;
    const R = o.R || {}, k = KS, t = o.t; let fr, view = 0, mir = 1;
    if (o.corpse != null) fr = F.death + Math.min(2, Math.floor(o.corpse * 3));
    else {
      const fx = R.fx == null ? 0 : R.fx, fy = R.fy == null ? 1 : R.fy; view = pickView(fx, fy); mir = fx < 0 ? -1 : 1;
      if (R.st === 'spawn') fr = F.spawn + Math.min(2, Math.floor((1 - Math.max(0, R.tm || 0) / (R.sd || 1)) * 3));
      else if (R.pf != null) fr = R.pf; else if (R.bigT > 0) fr = F.big; else if (o.hurt) fr = F.hurt;
      else if (o.moving) fr = F.move + Math.floor(t * 8) % 4; else fr = F.idle + Math.floor(t * 2.6) % 4;
    }
    const col = fr % COLS, row = view * 3 + Math.floor(fr / COLS);
    ctx.save(); ctx.fillStyle = 'rgba(0,10,26,.42)'; ctx.beginPath(); ctx.ellipse(0, 50, 120, 34, 0, 0, PI2); ctx.fill();
    ctx.imageSmoothingEnabled = false; ctx.save(); ctx.scale(mir, 1); ctx.drawImage(img, col * CW, row * CH, CW, CH, (-CXF * k) + 9 * k, (50 - GYF * k) + 15 * k, CW * k, CH * k); ctx.restore();
    if (o.corpse == null && (R.st === 'c4' || R.st === 'c3w' || R.st === 'c3')) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 14); ctx.fillStyle = R.st === 'c4' ? '#5ac8ff' : '#c8a0ff'; ctx.beginPath(); ctx.arc(0, -90, 90, 0, PI2); ctx.fill(); }
    ctx.restore();
  };

  // ---------- IA ----------
  const go = (f, st, dur) => { setSt(f, st, dur); f.road.tm = dur; f.road.sd = dur; };
  const cm = f => f.road.ph2 ? FP.ab_roi.phase2Cd : 1;
  const SUMN = ['ab_serpent', 'ab_devoreur', 'ab_crabe', 'ab_raie', 'ab_croco'];
  function summon(G, f, P) {
    const R = f.road; R.sum = (R.sum || []).filter(s => s.alive); if (R.sum.length >= P.c3Max) return;
    const have = R.sum.map(s => s.road.cls), free = SUMN.filter(c => have.indexOf(c) < 0 && FP[c]); if (!free.length) return;   // jamais de doublon, jamais la pieuvre
    const cls = free[Math.floor(Math.random() * free.length)], W = G.world;
    for (let tries = 0; tries < 12; tries++) {
      const a = Math.random() * PI2, x = f.x + Math.cos(a) * 340, y = f.y + Math.sin(a) * 340;
      if (W.codeAt(x, y) !== 0) continue;
      const m = WB.roadSpawn(G, cls, x, y, { group: 'sum', alert: true, noSpawn: true, hpMul: P.c3HpMul }); m.road.st = 'spawn'; m.road.tm = 1.2; m.road.sd = 1.2; m.road.summon = 1; m.road.oneHeart = false; R.sum.push(m);
      G.fx('ring', x, y, { r: 120, col: '#c8a0ff', life: 0.6, w: 6 }); snd('el_thunder', 0.4); return;
    }
  }
  AI.ab_roi = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world; f.hover = true; R.pil = R.pil || []; R.used = R.used || {};
    R.bigT = Math.max(0, (R.bigT || 0) - dt); if (R.lastHp != null && R.lastHp - f.hp > f.maxhp * 0.06) R.bigT = 0.35; R.lastHp = f.hp;
    for (const q of R.pil) { q.t -= dt; if (!q.done && q.t <= 0) { q.done = true; q.fx = 0.5; G.shake(6); snd('boom', 0.5); G.fx('burst', q.x, q.y, { col: '#8ae0ff', n: 12, life: 0.5 });
      for (const p of players(G)) { const d = dist(q, p); if (d < P.c2R + p.r * 0.5) hurt(G, p, P.dmg * P.c2Mul, f, { kb: { x: (p.x - q.x) / (d || 1), y: (p.y - q.y) / (d || 1), f: 380 } }); } } if (q.done) q.fx -= dt; }
    R.pil = R.pil.filter(q => !q.done || q.fx > 0);
    if (R.bm) { R.bm.t -= dt; R.bm.k = (R.bm.k || 0) - dt; if (R.bm.k <= 0) { R.bm.k = 0.12; for (const p of players(G)) { const rx = p.x - R.bm.x, ry = p.y - R.bm.y, u = rx * R.bm.dx + ry * R.bm.dy, v = Math.abs(rx * R.bm.dy - ry * R.bm.dx); if (u > 0 && u < P.c1Len && v < P.c1W / 2 + p.r) hurt(G, p, P.dmg * P.c1Mul * 0.5, f, {}); } } if (R.bm.t <= 0) R.bm = null; }
    if (R.vx) { R.vx.t -= dt; for (const p of players(G)) { const d = dist(f, p); if (d < P.c4Pull && d > 90) { const nx = p.x + (f.x - p.x) / d * P.c4Spd * dt, ny = p.y + (f.y - p.y) / d * P.c4Spd * dt; if (W.codeAt(nx, ny) === 0) { p.x = nx; p.y = ny; } } } if (R.vx.t <= 0) R.vx = null; }
    if (!R.ph2 && f.hp < f.maxhp * P.phase2) { R.ph2 = true; G.fx('ring', f.x, f.y, { r: 260, col: '#7fe3ff', life: 0.6, w: 8 }); snd('el_reson', 0.6); }
    if (R.st === 'spawn') { if (R.tm == null) go(f, 'spawn', 1.6); stop(f); f.st.invuln = 0.3; R.tm -= dt; R.pf = null; if (R.tm <= 0) { setSt(f, 'idle'); R.cd.atk = 1; R.cd.c1 = 3; R.cd.c2 = 6; R.cd.c3 = 9; R.cd.c4 = 12; } return; }
    R.tel = null; if (!tg) { stop(f); R.pf = null; return; }
    const d = dist(f, tg), ux = (tg.x - f.x) / (d || 1), uy = (tg.y - f.y) / (d || 1); face(f, tg); R.fx = ux; R.fy = uy;
    const use = n => { R.used[n] = 1; snd('el_hcharge', 0.5); };
    if (R.st === 'idle') {
      R.pf = null; f.speed = P.speed * (R.ph2 ? P.phase2Spd : 1);
      if (d > 480) steer(G, f, tg.x, tg.y, dt, 300); else if (d < 220) { f.want.x = -ux * 0.4; f.want.y = -uy * 0.4; } else stop(f);
      const alive = (R.sum || []).filter(s => s.alive).length, order = ['c3', 'c4', 'c2', 'c1']; R.rot = (R.rot || 0);
      for (let i = 0; i < 4; i++) {
        const c = order[(R.rot + i) % 4]; if (!cdReady(f, c)) continue;
        if (c === 'c3' && alive < P.c3Max) { go(f, 'c3w', P.c3Wind); use('c3'); R.rot++; return; }
        if (c === 'c4' && d < 1000) { go(f, 'c4w', P.c4Wind); use('c4'); R.rot++; return; }
        if (c === 'c2' && d < 900) { go(f, 'c2w', P.c2Wind); use('c2'); R.rot++; R.pil = []; R.pend = true; return; }
        if (c === 'c1' && d > P.c1Min) { go(f, 'c1w', P.c1Wind); use('c1'); R.aim = Math.atan2(uy, ux); R.rot++; return; }
      }
      if (cdReady(f, 'atk') && d < P.atkReach) { go(f, 'atkw', P.atkWind); use('atk'); }
      return;
    }
    R.tm -= dt;
    if (R.st === 'atkw') { stop(f); R.pf = F.atk; if (R.tm <= 0) { go(f, 'atk', P.atkT); R.hit = false; R.ld = { x: ux, y: uy }; } }
    else if (R.st === 'atk') {
      R.pf = F.atk + 1; f.vx = R.ld.x * P.atkLunge; f.vy = R.ld.y * P.atkLunge; f.want.x = R.ld.x; f.want.y = R.ld.y;
      if (!R.hit) for (const p of players(G)) { const q = dist(f, p), ang = Math.abs(Math.atan2((p.y - f.y) * R.ld.x - (p.x - f.x) * R.ld.y, (p.x - f.x) * R.ld.x + (p.y - f.y) * R.ld.y)); if (q < f.r + p.r + 150 && ang < P.atkArc) { R.hit = true; snd('hit', 0.7); G.shake(6); hurt(G, p, P.dmg * P.atkMul, f, { kb: { x: R.ld.x, y: R.ld.y, f: 340 } }); } }
      if (R.tm <= 0) { f.vx = f.vy = 0; go(f, 'atkr', 0.45); R.cd.atk = P.atkCd * cm(f); }
    } else if (R.st === 'atkr') { stop(f); R.pf = F.atk + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    else if (R.st === 'c1w') { stop(f); R.pf = F.c1; if (R.tm > 0.25) R.aim = Math.atan2(uy, ux); R.fx = Math.cos(R.aim); R.fy = Math.sin(R.aim); R.tel = [{ kind: 'line', x: f.x, y: f.y, dx: Math.cos(R.aim), dy: Math.sin(R.aim), len: P.c1Len, w: P.c1W, a: 1 - R.tm / R.sd, lock: R.tm <= 0.25 }]; if (R.tm <= 0) { go(f, 'c1', P.c1Fire); R.bm = { x: f.x, y: f.y - 10, dx: Math.cos(R.aim), dy: Math.sin(R.aim), t: P.c1Fire, k: 0 }; G.shake(7); snd('el_thunder', 0.6); } }
    else if (R.st === 'c1') { stop(f); R.pf = F.c1 + 1; R.fx = Math.cos(R.aim); R.fy = Math.sin(R.aim); if (R.tm <= 0) { go(f, 'c1r', P.c1Rec); R.cd.c1 = P.c1Cd * cm(f); } }
    else if (R.st === 'c1r') { stop(f); R.pf = F.c1 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    else if (R.st === 'c2w') {
      stop(f); R.pf = F.c2;
      if (R.pend && R.tm < P.c2Wind * 0.5) { R.pend = false; const ps = players(G), n = P.c2N + (R.ph2 ? 2 : 0);
        for (let i = 0; i < n; i++) { const b = ps.length && i < ps.length ? ps[i] : null; let x, y; if (b) { x = b.x + (Math.random() - 0.5) * 60; y = b.y + (Math.random() - 0.5) * 60; } else { const a = Math.random() * PI2, rr = 150 + Math.random() * 500; x = f.x + Math.cos(a) * rr; y = f.y + Math.sin(a) * rr; } if (W.codeAt(x, y) === 0) R.pil.push({ x: x, y: y, t: P.c2Fuse + i * 0.12, done: false, fx: 0 }); } }
      if (R.tm <= 0) { go(f, 'c2', 1.0); G.shake(5); snd('boom', 0.5); } }
    else if (R.st === 'c2') { stop(f); R.pf = F.c2 + 1; if (R.tm <= 0 && R.pil.every(q => q.done)) { go(f, 'c2r', P.c2Rec); R.cd.c2 = P.c2Cd * cm(f); } else if (R.tm <= -2) { go(f, 'c2r', P.c2Rec); R.cd.c2 = P.c2Cd * cm(f); } }
    else if (R.st === 'c2r') { stop(f); R.pf = F.c2 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    else if (R.st === 'c3w') { stop(f); R.pf = F.c3; R.tel = [{ kind: 'ring', x: f.x, y: f.y, r: 200, col: '200,160,255', a: 1 - R.tm / R.sd }]; if (R.tm <= 0) { go(f, 'c3', 0.6); summon(G, f, P); G.shake(6); } }
    else if (R.st === 'c3') { stop(f); R.pf = F.c3 + 1; if (R.tm <= 0) { go(f, 'c3r', P.c3Rec); R.cd.c3 = P.c3Cd * cm(f); } }
    else if (R.st === 'c3r') { stop(f); R.pf = F.c3 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    else if (R.st === 'c4w') { stop(f); R.pf = F.c3; R.tel = [{ kind: 'ring', x: f.x, y: f.y, r: P.c4Nova, col: '120,210,255', a: 1 - R.tm / R.sd }]; if (R.tm <= 0) { go(f, 'c4', P.c4Dur); R.vx = { t: P.c4Dur }; snd('el_reson', 0.6); } }
    else if (R.st === 'c4') { stop(f); R.pf = F.c3 + 1; R.tel = [{ kind: 'ring', x: f.x, y: f.y, r: P.c4Nova, col: '120,210,255', a: 1, pull: P.c4Pull }];
      if (R.tm <= 0) { R.vx = null; G.shake(12); snd('boom', 0.8); G.fx('ring', f.x, f.y, { r: P.c4Nova, col: '#7fe3ff', life: 0.5, w: 10 }); for (const p of players(G)) { const d = dist(f, p); if (d < P.c4Nova + p.r) hurt(G, p, P.dmg * P.c4Mul, f, { kb: { x: (p.x - f.x) / (d || 1), y: (p.y - f.y) / (d || 1), f: 520 } }); } go(f, 'c4r', P.c4Rec); R.cd.c4 = P.c4Cd * cm(f); } }
    else if (R.st === 'c4r') { stop(f); R.pf = F.c3 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
  };

  // ---------- dessin : télégraphes, colonnes, rayon, artisan, reconstitution ----------
  function drawArtisan(ctx, x, y, t, cast) {
    ctx.save(); ctx.translate(x, y); const b = Math.sin(t * 2) * 2;
    ctx.fillStyle = 'rgba(0,10,26,.4)'; ctx.beginPath(); ctx.ellipse(0, 46, 46, 14, 0, 0, PI2); ctx.fill();
    ctx.fillStyle = '#35547a'; ctx.strokeStyle = '#0b1a2e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-34, 44); ctx.lineTo(-26, -20 + b); ctx.lineTo(26, -20 + b); ctx.lineTo(34, 44); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-26, 10 + b, 52, 8); ctx.strokeRect(-26, 10 + b, 52, 8);
    ctx.fillStyle = '#e8e8ee'; ctx.beginPath(); ctx.moveTo(-16, -14 + b); ctx.quadraticCurveTo(0, 38 + b, 16, -14 + b); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c89a6a'; ctx.beginPath(); ctx.arc(0, -30 + b, 15, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#35547a'; ctx.beginPath(); ctx.moveTo(-22, -26 + b); ctx.quadraticCurveTo(0, -66 + b, 22, -26 + b); ctx.lineTo(14, -22 + b); ctx.quadraticCurveTo(0, -40 + b, -14, -22 + b); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4f4f8'; ctx.fillRect(-9, -32 + b, 6, 3); ctx.fillRect(3, -32 + b, 6, 3);
    for (const sx of [-1, 1]) { const hx = sx * (30 + cast * 14), hy = -4 - cast * 34 + b; ctx.strokeStyle = '#35547a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(sx * 22, -14 + b); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(hx, hy, 2, hx, hy, 26 + cast * 20); g.addColorStop(0, 'rgba(255,220,140,.95)'); g.addColorStop(1, 'rgba(255,160,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 26 + cast * 20, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore();
  }
  function drawTrid(ctx, x, y, time, s, glow) {
    ctx.save(); if (glow) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 10, x, y, 150 * s); g.addColorStop(0, 'rgba(255,230,150,' + glow + ')'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 150 * s, 0, PI2); ctx.fill(); }
    ctx.restore(); if (WB.abyssDrawLow) WB.abyssDrawLow(ctx, x, y + 52 * s, time, 1.2 * s); if (WB.abyssDrawMid) WB.abyssDrawMid(ctx, x, y, time, 1.2 * s); if (WB.abyssDrawTrident) WB.abyssDrawTrident(ctx, x, y - 56 * s, time, 1.2 * s);
  }

  // décor au sol : cercles de runes (Sanctuaire) ou braises et enclume (forge) ; tracé fin et translucide, il ne cache pas les personnages
  function drawDecor(ctx, G, time) {
    const R = G.road, W = G.world; if (!R || !R.decor || !W.pts) return; const L = W.pts.lair, v = G.view; if (v && (L.x < v.x0 - 700 || L.x > v.x0 + v.w + 700 || L.y < v.y0 - 700 || L.y > v.y0 + v.h + 700)) return;
    ctx.save(); ctx.translate(L.x, L.y + 14); ctx.scale(1, 0.62);
    if (R.decor === 'sanct') {
      for (const [r, a, sp] of [[250, 0.5, 0.15], [420, 0.35, -0.1], [580, 0.25, 0.07]]) { ctx.strokeStyle = 'rgba(140,220,255,' + a + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r, 0, PI2); ctx.stroke();
        for (let i = 0; i < 12; i++) { const q = time * sp + i * PI2 / 12; ctx.fillStyle = 'rgba(190,240,255,' + (a + 0.15 * Math.sin(time * 2 + i)) + ')'; ctx.fillRect(Math.cos(q) * r - 5, Math.sin(q) * r - 5, 10, 10); } }
      ctx.strokeStyle = 'rgba(255,220,140,.35)'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = i * PI2 / 6 + time * 0.1; ctx.lineTo(Math.cos(q) * 250, Math.sin(q) * 250); } ctx.closePath(); ctx.stroke();
      ctx.restore(); ctx.save(); ctx.translate(L.x + 330, L.y - 40);
      ctx.fillStyle = '#7a3a52'; ctx.strokeStyle = '#2a0f1c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-60, 60); ctx.lineTo(-70, -30); ctx.lineTo(-40, -90); ctx.lineTo(-20, -50); ctx.lineTo(0, -110); ctx.lineTo(20, -50); ctx.lineTo(40, -90); ctx.lineTo(70, -30); ctx.lineTo(60, 60); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8b4b8'; ctx.fillRect(-46, 20, 92, 14); ctx.strokeRect(-46, 20, 92, 14);
    } else {
      for (let i = 0; i < 18; i++) { const q = i * 2.4 + time * 0.2, r = 120 + (i * 53 % 260); const a = 0.25 + 0.25 * Math.sin(time * 3 + i); ctx.fillStyle = 'rgba(255,' + (140 + (i * 17 % 90)) + ',60,' + a + ')'; ctx.beginPath(); ctx.arc(Math.cos(q) * r, Math.sin(q) * r, 6 + (i % 4), 0, PI2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,170,70,.35)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 200, 0, PI2); ctx.stroke();
      ctx.restore(); ctx.save(); ctx.translate(L.x - 120, L.y + 70);
      ctx.fillStyle = '#4a4e58'; ctx.strokeStyle = '#14161c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-40, -18); ctx.lineTo(44, -18); ctx.lineTo(30, -4); ctx.lineTo(18, -4); ctx.lineTo(24, 26); ctx.lineTo(-24, 26); ctx.lineTo(-18, -4); ctx.lineTo(-30, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a5a2a'; ctx.fillRect(60, -6, 14, 40); ctx.fillStyle = '#6a6e78'; ctx.fillRect(50, -14, 34, 14);
    }
    ctx.restore();
  }
  const prevTop = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) {
    if (prevTop) prevTop(ctx, G, time); const R = G.road; if (!R) return; drawDecor(ctx, G, time);
    if (R.art) {
      const a = R.art, rp = R.rep; drawArtisan(ctx, a.x, a.y, time, rp ? Math.min(1, rp.t) : 0);
      if (rp) { const cx = a.x, cy = a.y - 110, t = rp.t;
        if (t < 3.4) { const k = Math.max(0, 1 - t / 3.2), ang = time * 2.2; [['head', 0], ['mid', 2.1], ['low', 4.2]].forEach(([n, o]) => { const px = cx + Math.cos(ang + o) * (30 + 140 * k), py = cy + Math.sin(ang + o) * (16 + 60 * k) - 10 * k; const fn = n === 'head' ? WB.abyssDrawTrident : n === 'mid' ? WB.abyssDrawMid : WB.abyssDrawLow; if (fn) fn(ctx, px, py, time, 1.1); });
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(140,220,255,' + (0.3 + 0.5 * (1 - k)) + ')'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const q = ang * 1.3 + i * 1.05; ctx.beginPath(); ctx.arc(cx, cy, 40 + 70 * k + 14 * Math.sin(time * 5 + i), q, q + 0.9); ctx.stroke(); } ctx.restore();
        } else { const fl = Math.max(0, 1 - (t - 3.4) / 0.6); drawTrid(ctx, cx, cy - Math.min(40, (t - 3.4) * 30), time, 1.15, 0.5 + 0.5 * fl);
          if (fl > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,' + fl * 0.7 + ')'; ctx.beginPath(); ctx.arc(cx, cy, 260 * (1.2 - fl), 0, PI2); ctx.fill(); ctx.restore(); } }
      }
    }
    if (R.trid) drawTrid(ctx, R.trid.x, R.trid.y, time, 1, 0.4);
    for (const f of R.foes) if (f.alive && f.road.cls === 'ab_roi') {
      const B = f.road;
      for (const q of B.pil || []) { ctx.save(); if (!q.done) { const u = Math.max(0, Math.min(1, 1 - q.t / 1.2)); ctx.fillStyle = 'rgba(90,200,255,' + (0.12 + 0.2 * u) + ')'; ctx.strokeStyle = 'rgba(180,240,255,' + (0.4 + 0.5 * u) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(q.x, q.y + 10, FP.ab_roi.c2R, FP.ab_roi.c2R * 0.62, 0, 0, PI2); ctx.fill(); ctx.stroke(); }
        else { const u = q.fx / 0.5, h = Math.sin(Math.PI * (1 - u)) * 190; ctx.fillStyle = 'rgba(130,220,255,' + 0.55 * u + ')'; ctx.fillRect(q.x - 46, q.y + 10 - h, 92, h); ctx.fillStyle = 'rgba(255,255,255,' + 0.5 * u + ')'; ctx.fillRect(q.x - 16, q.y + 10 - h, 32, h); } ctx.restore(); }
      if (B.bm) { const b = B.bm, u = Math.max(0, b.t / FP.ab_roi.c1Fire); ctx.save(); ctx.translate(b.x, b.y + 14); ctx.rotate(Math.atan2(b.dy, b.dx)); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(80,190,255,' + 0.5 * u + ')'; ctx.fillRect(0, -FP.ab_roi.c1W / 2, FP.ab_roi.c1Len, FP.ab_roi.c1W); ctx.fillStyle = 'rgba(255,255,255,' + 0.8 * u + ')'; ctx.fillRect(0, -FP.ab_roi.c1W / 6, FP.ab_roi.c1Len, FP.ab_roi.c1W / 3); ctx.restore(); }
      for (const T of B.tel || []) { ctx.save();
        if (T.kind === 'line') { const a = T.lock ? 0.75 + 0.25 * Math.sin(time * 40) : 0.55; ctx.translate(T.x + T.dx * T.len / 2, T.y + T.dy * T.len / 2 + 14); ctx.rotate(Math.atan2(T.dy, T.dx)); ctx.fillStyle = 'rgba(' + (T.lock ? '255,70,50' : '120,200,255') + ',' + a * 0.3 + ')'; ctx.fillRect(-T.len / 2, -T.w / 2, T.len, T.w); ctx.strokeStyle = 'rgba(' + (T.lock ? '255,70,50' : '160,220,255') + ',' + a + ')'; ctx.lineWidth = 3; ctx.strokeRect(-T.len / 2, -T.w / 2, T.len, T.w); }
        else { const a = Math.min(1, Math.max(0.3, T.a)); ctx.strokeStyle = 'rgba(' + T.col + ',' + (0.35 + 0.5 * a) + ')'; ctx.fillStyle = 'rgba(' + T.col + ',' + 0.1 * a + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r, T.r * 0.62, 0, 0, PI2); ctx.fill(); ctx.stroke(); }
        ctx.restore(); }
    }
  };
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || R.cin || R.scn) return;
    const s = R.foes.find(o => o.alive && o.road.cls === 'ab_roi' && o.road.st !== 'spawn'); if (!s) return; const T = WB.ui.text;
    const bw = Math.min(460, W * 0.5), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 3, y - 3, bw + 6, 20); ctx.fillStyle = '#0a1a30'; ctx.fillRect(x, y, bw, 14);
    const g = ctx.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#6ad0ff'); g.addColorStop(1, '#1a54a0'); ctx.fillStyle = g; ctx.fillRect(x, y, bw * r, 14);
    ctx.strokeStyle = s.road.dmgIn != null && s.road.dmgIn < 1 ? '#ffb0b0' : (s.road.ph2 ? '#ffd27a' : '#cfd8ee'); ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 20); ctx.restore();
    T('ROI DES ABYSSES', W / 2, y + 36, 13, '#d6f0ff', 'center', 3);
    if (s.road.dmgIn != null && s.road.dmgIn < 1) T('Sans le trident, tes coups ne valent que 10 %', W / 2, y + 54, 12, '#ffb0b0', 'center', 3);
  };

  // ---------- cartes (même décor que la fosse : arène à piliers, sans gardes) ----------
  for (const m of ['abysse_sanctuaire', 'abysse_atelier', 'abysse_trone']) {
    WB.ROAD_MAP_THEME[m] = 'abyss'; WB.ROAD_MAP_DIMS[m] = { w: 96, h: 64 };
    WB.ROAD_MAPS[m] = function (W, B) { WB.ROAD_MAPS.abysse_croco(W, B); W.pts.guards = []; };
  }

  // ---------- scènes ----------
  Object.assign(ST.SC, {
    roi_intro: [['Narrateur', 'Les portes du Sanctuaire s\'ouvrent sur une salle de corail et de nacre. Au fond, un trône. Une silhouette bleue s\'y lève, un bâton lumineux à la main.'],
      ['Roi des Abysses', 'Vous voilà donc. Cinq de mes bêtes abattues, et vous croyez que cela suffit à faire de vous des héros.'],
      ['Roi des Abysses', 'Les marées m\'obéissent depuis avant votre naissance. Approchez, étrangers. Montrez-moi ce que vous valez.']],
    roi_defeat: [['Narrateur', 'Vos coups glissent sur lui comme l\'eau sur la pierre. Il n\'a pas encore fait un pas.'],
      ['Roi des Abysses', 'Vous sentez ce poids dans vos bras ? Sans le trident de Poséidon, vos armes ne sont que des jouets.'],
      ['Roi des Abysses', 'Je pourrais vous achever ici. Un adversaire qui comprend me sert mieux qu\'un cadavre. Partez.'],
      ['Narrateur', 'D\'un geste, il rappelle la marée. Le sol cède et le courant vous emporte hors du Sanctuaire.'],
      ['Voix', 'Cherchez celui qui sait forger ce qui est brisé. Vous êtes encore en vie, c\'est déjà un début.']],
    artisan_meet: [['Narrateur', 'Une forge flotte dans une grotte de corail. Un vieil homme encapuchonné relève la tête, des étincelles bleues entre les doigts.'],
      ['Artisan', 'Vivants, donc. Le Roi vous a montré ce que vaut un coup porté sans le trident, n\'est-ce pas ?'],
      ['Artisan', 'Le trident de Poséidon n\'est pas une simple arme. C\'est la clé de ce royaume. Sans lui, rien de ce que vous frappez ne blesse vraiment le Roi : vos coups ne valent que le dixième de leur force.'],
      ['Artisan', 'Il a été brisé en trois : la tête, le milieu du manche et le bas du manche. Vous les avez. Posez-les devant moi.']],
    repair_a: [['Narrateur', 'Les trois pièces s\'élèvent d\'elles-mêmes et tournent autour de l\'artisan, de plus en plus vite.'],
      ['Artisan', 'Que le métal se souvienne de la mer.']],
    repair_b: [['Narrateur', 'Un éclair blanc. Quand la lumière retombe, le trident de Poséidon flotte, entier, et chante doucement.'],
      ['Artisan', 'Voilà. Votre force n\'est plus bridée : le Roi saignera désormais comme n\'importe qui.'],
      ['Narrateur', 'Vous sentez la puissance du trident parcourir vos bras. Pour la première fois depuis votre arrivée, la mer est de votre côté.'],
      ['Artisan', 'Allez. Et méfiez-vous : il a dû sentir que quelque chose a changé.']],
    revanche: [['Narrateur', 'Les portes du Sanctuaire cèdent sans que personne les touche. Le trident, dans vos mains, vibre.'],
      ['Roi des Abysses', 'Ce chant... Le trident de Poséidon. Réparé. Qui a pu ?'],
      ['Roi des Abysses', 'Soit. Si vous croyez qu\'un morceau de métal change le sort d\'un royaume, voyez ce qu\'il reste de ma colère.']],
    conclusion: [['Narrateur', 'Le Roi des Abysses s\'effondre, appuyé sur son bâton. L\'eau du Sanctuaire s\'apaise.'],
      ['Roi des Abysses', 'Vaincu par des étrangers. Le trident a choisi de vous obéir. Je ne peux pas lutter contre lui.'],
      ['Roi des Abysses', 'Mes bêtes ne m\'obéiront plus, elles dorment. Quant à la pieuvre, je n\'ai plus aucun droit sur elle. Elle appartient à celui qui me l\'a prise : mon frère, le Roi des Invocations.'],
      ['Roi des Abysses', 'Il prépare quelque chose, et je ne sais pas quoi. Si vous voulez le savoir, cherchez au-delà de ces eaux.'],
      ['Narrateur', 'Le royaume retrouve son calme. Au loin, une lueur rose tremble un instant, puis s\'éteint. La suite de WARBLAST vous attend.']]
  });

  // ---------- missions ----------
  const dmgHook = G => { if (G._roiHook) return; G._roiHook = 1; const od = G.damage; G.damage = function (t, amt, src, ab, opt) { if (t && t.road && t.road.cls === 'ab_roi' && t.road.dmgIn != null) amt *= t.road.dmgIn; return od.call(this, t, amt, src, ab, opt); }; };
  function common(G, R, W, kind) {
    R.decor = kind; if (WB.abyssFreeSheets) WB.abyssFreeSheets(['ab_roi']); const S = WB.roadSave(), s = ST.state(), A = { boss: null, bossDead: false, ft: 0 };
    dmgHook(G);
    W.walkLos = function (x0, y0, x1, y1) { if (!W.los(x0, y0, x1, y1)) return false; const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 24); for (let i = 1; i < n; i++) { const t = i / n; if (W.codeAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) === 2) return false; } return true; };
    const prevDeath = R.onFoeDeath;
    R.onFoeDeath = function (t, killer) {
      if (prevDeath) prevDeath(t, killer);
      if (t.road && t.road.summon && WB.abyssSheets && WB.abyssSheets[t.road.cls] && !R.foes.some(o => o !== t && o.alive && o.road.cls === t.road.cls)) setTimeout(() => { try { if (!R.foes.some(o => o.alive && o.road.cls === t.road.cls)) WB.abyssSheets[t.road.cls](); } catch (e) {} }, 1500);
      if (t.road && t.road.cls === 'ab_roi') { A.bossDead = true; t.road.pil = []; t.road.bm = null; t.road.vx = null; for (const m of t.road.sum || []) if (m.alive) { m.hp = 0; try { G.kill(m, killer || null, 'x'); } catch (e) {} }
        const q = W.nearFloor(t.x, t.y, 6); for (let i = 0; i < 3; i++) G.addPickup({ kind: 'heart', x: q.x + (i - 1) * 40, y: q.y + 24, noPick: G.t + 0.8 }); }
    };
    const spawnRoi = (dmgIn) => { const f = WB.roadSpawn(G, 'ab_roi', W.pts.lair.x, W.pts.lair.y, { group: 'roi', alert: true, noSpawn: true }); f.road.st = 'spawn'; f.road.oneHeart = true; f.hover = true; f.road.tm = 1.6; f.road.sd = 1.6; f.road.dmgIn = dmgIn; A.boss = f;
      G.fx('ring', f.x, f.y, { r: 260, col: '#7fe3ff', life: 0.8, w: 10 }); G.shake(10); snd('boom', 0.8); K.banner(R, 'ROI DES ABYSSES', dmgIn < 1 ? 'Sans le trident, tu ne peux pas le vaincre' : 'Le trident est restauré'); };
    return { S: S, s: s, A: A, spawnRoi: spawnRoi, near: () => K.party(G).some(p => dist(p, W.pts.lair) < 1000), lair: () => ({ x: W.pts.lair.x, y: W.pts.lair.y }) };
  }
  WB.ROAD_ACTS.abysse_sanctuaire = function (G, R, W) {
    const C = common(G, R, W, 'sanct'), A = C.A;
    return [{ txt: 'Affronte le Roi des Abysses', last: true, marks: () => A.boss && A.boss.alive ? [A.boss] : [W.pts.lair], sub: () => A.boss ? '' : 'Traverse la chaussée jusqu\'au Sanctuaire',
      init() { R.stormTo = 0.3; K.banner(R, 'SANCTUAIRE DU ROI', 'Chapitre 3 : première confrontation'); },
      upd(G2, R2, dt) {
        if (ST.tick(G2, R2, dt)) return false; if (A.fin) { return true; }
        if (!A.boss) { if (C.near()) { if (!A.intro) { A.intro = true; if (ST.play(R2, 'roi_intro', null, C.lair())) return false; } C.spawnRoi(0.1); } return false; }
        const b = A.boss; if (b.road.st !== 'spawn' && b.alive) A.ft += dt;
        if (A.ft > 14 && !A.hint) { A.hint = 1; K.banner(R2, 'TES COUPS SONT PRESQUE SANS EFFET', 'Il te manque quelque chose'); }
        const used = Object.keys(b.road.used || {}).length;
        if (!A.defeat && ((A.ft > 50 && used >= 4) || A.ft > 80 || b.hp < b.maxhp * 0.9 || A.bossDead)) { A.defeat = 1; if (!ST.play(R2, 'roi_defeat', () => { A.fin = true; }, C.lair())) A.fin = true; }
        return false;
      } }];
  };
  WB.ROAD_ACTS.abysse_atelier = function (G, R, W) {
    const C = common(G, R, W, 'forge'), A = C.A, s = C.s;
    return [{ txt: 'Rends-toi à la forge de l\'artisan-magicien', last: true, marks: () => [W.pts.lair], sub: () => 'Apporte les trois pièces du trident',
      init() { K.banner(R, 'LA FORGE', 'Chapitre 4 : le Forgeron et la reconstruction'); R.art = { x: W.pts.lair.x, y: W.pts.lair.y }; A.ph = 0; },
      upd(G2, R2, dt) {
        if (ST.tick(G2, R2, dt)) return false;
        if (A.ph === 0) { if (K.party(G2).some(p => dist(p, W.pts.lair) < 320)) { A.ph = 1; const ps = K.party(G2); ps.forEach((p, i) => { p.x = W.pts.lair.x - 220 - i * 36; p.y = W.pts.lair.y + 30; }); if (!ST.play(R2, 'artisan_meet', () => { A.ph = 2; }, C.lair())) A.ph = 2; } return false; }
        if (A.ph === 1) return false;
        if (A.ph === 2) { A.ph = 3; if (!ST.play(R2, 'repair_a', () => { A.ph = 4; R2.rep = { t: 0 }; }, C.lair())) { A.ph = 4; R2.rep = { t: 0 }; } return false; }
        if (A.ph === 3) return false;
        if (A.ph === 4) { R2.freeze = true; R2.camT = { x: W.pts.lair.x, y: W.pts.lair.y }; R2.rep.t += dt; for (const p of G2.F) if (p.team === 0) p.st.invuln = Math.max(p.st.invuln || 0, 3);
          if (R2.rep.t > 3.4 && !R2.rep.f) { R2.rep.f = 1; G2.sfx('levelup'); G2.shake(10); snd('boom', 0.6); }
          if (R2.rep.t > 5.2) { A.ph = 5; R2.freeze = false; R2.camT = null; s.restored = true; ST.commit(); K.banner(R2, 'TRIDENT DE POSÉIDON RESTAURÉ', 'Le Roi des Abysses peut maintenant être blessé'); if (!ST.play(R2, 'repair_b', () => { A.ph = 6; }, C.lair())) A.ph = 6; } return false; }
        if (A.ph === 5) return false;
        return A.ph === 6;
      } }];
  };
  WB.ROAD_ACTS.abysse_trone = function (G, R, W) {
    const C = common(G, R, W, 'sanct'), A = C.A, s = C.s;
    return [{ txt: 'Vaincs le Roi des Abysses', last: true, marks: () => A.boss && A.boss.alive ? [A.boss] : [W.pts.lair], sub: () => A.boss ? '' : 'Retourne au Sanctuaire',
      init() { R.stormTo = 0.3; K.banner(R, 'LA REVANCHE', 'Chapitre 5 : le combat final'); },
      upd(G2, R2, dt) {
        if (ST.tick(G2, R2, dt)) return false; if (A.fin) return true;
        if (!A.boss) { if (C.near()) { if (!A.intro) { A.intro = true; if (ST.play(R2, 'revanche', null, C.lair())) return false; } C.spawnRoi(s.restored ? 1 : 0.1); } return false; }
        if (A.bossDead && !A.end) { A.end = 1; s.won = true; ST.commit(); if (!ST.play(R2, 'conclusion', () => { A.fin = true; }, C.lair())) A.fin = true; }
        return false;
      } }];
  };
  WB.abyssRoi = { dmgHook: dmgHook };
})(window.WB);
