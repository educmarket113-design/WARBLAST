'use strict';
// Road Game, niveau 3, Acte 6 : territoire du CROCODILE DES FOSSES (monstre 5, gardien du bas du trident de Poséidon).
// Planche img/croco_sheet.png : 28 images de 224 px sous 5 angles, dessinée par script d'après l'image fournie
// (grand reptile cuirassé vert et orange, pointes dorsales, queue annelée relevée, griffes d'os).
// Capacités (NOUVELLES PROPOSITIONS) et valeurs : PROVISOIRES.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, TS = 64, K = WB.roadKit, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY;
  const { dist, hurt, steer, stop, face, setSt, cdReady, players } = H, snd = H.snd;
  const FW = 256, CW = 256, CH = 174, COLS = 10, KS = 3.4, GYF = 222, CXF = 178, SC = 4;   // SC : échelle de jeu du monstre (taille 4), annulée dans le dessin pour garder KS comme taille réelle
  const F = { idle: 0, move: 4, spawn: 8, atk: 11, c1: 14, c2: 17, c3: 20, hurt: 23, big: 24, death: 25 };
  const VIEWS = [0, 38, 72, 135, 180];

  FP.ab_croco = { name: 'Crocodile des Fosses', hp: 2100, r: 140, speed: 215, aggro: 1800, dmg: 14, scale: SC, corpse: 2.4,
    atkReach: 440, atkWind: 0.5, atkT: 0.18, atkLunge: 640, atkMul: 1.4, atkCd: 1.5, atkArc: 1.0,
    c1Wind: 0.7, c1Dur: 0.5, c1N: 5, c1Arc: 0.9, c1Spd: 560, c1Life: 1.25, c1Mul: 0.7, c1Pud: 110, c1PudT: 3.2, c1PudMul: 0.3, c1Rec: 0.6, c1Cd: 9, c1Min: 200, c1Max: 900,
    c2Wind: 0.9, c2Dur: 1.6, c2Rings: [230, 400, 570], c2Band: 85, c2Mul: 1.5, c2Rec: 0.9, c2Cd: 12, c2Max: 620,
    c3Wind: 0.8, c3Dur: 1.0, c3Speed: 720, c3W: 190, c3Mul: 0.8, c3Tick: 0.35, c3Rec: 0.6, c3Stun: 1.2, c3Cd: 14, c3Min: 220, c3Max: 1100,
    phase2: 0.5, phase2Cd: 0.75, phase2Spd: 1.12 };

  let img = new Image(); let imgOk = false, started = false; const mkImg = () => { img = new Image(); img.onload = () => { imgOk = true; }; }; mkImg();
  WB.abyssSheets = WB.abyssSheets || {}; WB.abyssSheets['ab_croco'] = () => { if (!started) return; started = false; imgOk = false; try { img.onload = null; img.src = ''; } catch (e) {} mkImg(); };   // libère la planche (mémoire mobile)
  function ensure() { if (!started) { started = true; img.src = 'img/croco_sheet.png?v=20261209c'; } }
  function pickView(fx, fy) {
    const a = Math.atan2(Math.abs(fx), fy) * 180 / Math.PI; let b = 0, bd = 999;
    for (let i = 0; i < VIEWS.length; i++) { const d = Math.abs(VIEWS[i] - a); if (d < bd) { bd = d; b = i; } }
    return b;
  }
  const hh = i => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  BD.ab_croco = function (ctx, o) {
    ensure(); if (!imgOk) return;
    const R = o.R || {}, k = KS, t = o.t; let fr, view = 0, mir = 1;
    if (o.corpse != null) fr = F.death + Math.min(2, Math.floor(o.corpse * 3));
    else {
      const fx = R.fx == null ? 0 : R.fx, fy = R.fy == null ? 1 : R.fy; view = pickView(fx, fy); mir = fx < 0 ? -1 : 1;
      if (R.st === 'c3') { const q = Math.floor(t * 16) % 8; view = [0, 1, 2, 3, 4, 3, 2, 1][q]; mir = q < 4 ? 1 : -1; }   // roulis : il pivote sur lui-même
      if (R.st === 'spawn') fr = F.spawn + Math.min(2, Math.floor((1 - Math.max(0, R.tm || 0) / (R.sd || 1)) * 3));
      else if (R.pf != null) fr = R.pf;
      else if (R.bigT > 0) fr = F.big; else if (o.hurt) fr = F.hurt;
      else if (o.moving) fr = F.move + Math.floor(t * 10) % 4; else fr = F.idle + Math.floor(t * 2.8) % 4;
    }
    const col = fr % COLS, row = view * 3 + Math.floor(fr / COLS);
    ctx.save(); ctx.scale(1 / SC, 1 / SC);
    ctx.fillStyle = 'rgba(0,10,26,.42)'; ctx.beginPath(); ctx.ellipse(0, 50, 260, 58, 0, 0, PI2); ctx.fill();
    ctx.imageSmoothingEnabled = false; ctx.save(); ctx.scale(mir, 1);
    ctx.drawImage(img, col * CW, row * CH, CW, CH, (-CXF * k) + 0 * k, (50 - GYF * k) + 82 * k, CW * k, CH * k);
    ctx.restore();
    if (o.corpse == null) {   // bulles de vase qui montent de ses écailles, même à l'arrêt
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) { const u = (t * 0.4 + hh(i)) % 1, bx = (hh(i + 3) - 0.5) * 520, by = 50 - u * 420; ctx.globalAlpha = (1 - u) * 0.5; ctx.fillStyle = i % 3 ? '#9af0c8' : '#ffb060'; ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 6, by, 1.5 + 2 * hh(i + 9), 0, PI2); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
  };

  // ---------- IA ----------
  const go = (f, st, dur) => { setSt(f, st, dur); f.road.tm = dur; f.road.sd = dur; };
  const cm = f => f.road.ph2 ? FP.ab_croco.phase2Cd : 1;
  AI.ab_croco = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world; f.hover = true; R.acid = R.acid || []; R.pud = R.pud || []; R.wv = R.wv || []; R.er = R.er || [];
    R.bigT = Math.max(0, (R.bigT || 0) - dt); if (R.lastHp != null && R.lastHp - f.hp > f.maxhp * 0.05) R.bigT = 0.4; R.lastHp = f.hp;
    // crachats d'acide : touchent un joueur ou retombent en flaque
    for (const a of R.acid) {
      a.x += a.vx * dt; a.y += a.vy * dt; a.t -= dt; let boom = a.t <= 0;
      for (const p of players(G)) if (dist(a, p) < 26 + p.r) { boom = true; hurt(G, p, P.dmg * P.c1Mul, f, {}); break; }
      if (W.codeAt && W.codeAt(a.x, a.y) === 1) boom = true;
      if (boom) { a.t = -1; R.pud.push({ x: a.x, y: a.y, t: P.c1PudT, tk: 0 }); G.fx('burst', a.x, a.y, { col: '#9af0c8', n: 6, life: 0.35 }); }
    }
    R.acid = R.acid.filter(a => a.t > 0);
    for (const q of R.pud) { q.t -= dt; q.tk -= dt; if (q.tk <= 0) { q.tk = 0.45; for (const p of players(G)) if (dist(q, p) < P.c1Pud + p.r * 0.5) hurt(G, p, P.dmg * P.c1PudMul, f, {}); } }
    R.pud = R.pud.filter(q => q.t > 0);
    // vagues de pointes
    for (const w of R.wv) { w.t -= dt; if (!w.done && w.t <= 0) { w.done = true; G.shake(7); snd('hit', 0.5); R.er.push({ x: w.x, y: w.y, r: w.r, t: 0.45 });
      for (const p of players(G)) { const q = dist(w, p); if (Math.abs(q - w.r) < P.c2Band + p.r * 0.5) hurt(G, p, P.dmg * P.c2Mul, f, { kb: { x: (p.x - w.x) / (q || 1), y: (p.y - w.y) / (q || 1), f: 360 } }); } } }
    R.wv = R.wv.filter(w => !w.done); for (const e of R.er) e.t -= dt; R.er = R.er.filter(e => e.t > 0);
    if (!R.ph2 && f.hp < f.maxhp * P.phase2) { R.ph2 = true; G.fx('ring', f.x, f.y, { r: 200, col: '#ffb060', life: 0.5, w: 6 }); snd('el_reson', 0.5); }
    if (R.st === 'spawn') { if (R.tm == null) go(f, 'spawn', 1.4); stop(f); f.st.invuln = 0.3; R.tm -= dt; R.pf = null; if (R.tm <= 0) { setSt(f, 'idle'); R.cd.atk = 1; R.cd.c1 = 3; R.cd.c2 = 6; R.cd.c3 = 5; } return; }
    R.tel = null; if (!tg) { stop(f); R.pf = null; return; }
    const d = dist(f, tg), ux = (tg.x - f.x) / (d || 1), uy = (tg.y - f.y) / (d || 1);
    if (R.st !== 'c3') { face(f, tg); R.fx = ux; R.fy = uy; }
    if (R.st === 'idle') {
      R.pf = null; f.speed = P.speed * (R.ph2 ? P.phase2Spd : 1);
      if (d > 360) steer(G, f, tg.x, tg.y, dt, 300); else if (d < 190) { f.want.x = -ux * 0.4; f.want.y = -uy * 0.4; } else stop(f);
      if (cdReady(f, 'c3') && d > P.c3Min && d < P.c3Max) { go(f, 'c3w', P.c3Wind); R.ang = Math.atan2(uy, ux); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'c2') && d < P.c2Max) { go(f, 'c2w', P.c2Wind); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'c1') && d > P.c1Min && d < P.c1Max) { go(f, 'c1w', P.c1Wind); R.aim = Math.atan2(uy, ux); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'atk') && d < P.atkReach - 50) { go(f, 'atkw', P.atkWind); snd('el_hcharge', 0.3); }
      return;
    }
    R.tm -= dt;
    // Morsure : gueule grande ouverte puis claquement avec élan
    if (R.st === 'atkw') { stop(f); R.pf = F.atk; if (R.tm <= 0) { go(f, 'atk', P.atkT); R.hit = false; R.ld = { x: ux, y: uy }; } }
    else if (R.st === 'atk') {
      R.pf = F.atk + 1; f.vx = R.ld.x * P.atkLunge; f.vy = R.ld.y * P.atkLunge; f.want.x = R.ld.x; f.want.y = R.ld.y;
      if (!R.hit) for (const p of players(G)) { const q = dist(f, p), ang = Math.abs(Math.atan2((p.y - f.y) * R.ld.x - (p.x - f.x) * R.ld.y, (p.x - f.x) * R.ld.x + (p.y - f.y) * R.ld.y)); if (q < f.r + p.r + 250 && ang < P.atkArc) { R.hit = true; snd('hit', 0.7); G.shake(6); hurt(G, p, P.dmg * P.atkMul, f, { kb: { x: R.ld.x, y: R.ld.y, f: 380 } }); G.fx('burst', p.x, p.y, { col: '#ffb060', n: 9, life: 0.4 }); } }
      if (R.tm <= 0) { f.vx = f.vy = 0; go(f, 'atkr', 0.4); R.cd.atk = P.atkCd * cm(f); }
    } else if (R.st === 'atkr') { stop(f); R.pf = F.atk + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Crachat d'acide : éventail de 5 jets qui laissent des flaques
    else if (R.st === 'c1w') { stop(f); R.pf = F.c1; R.aim = Math.atan2(uy, ux); R.tel = { kind: 'cone', x: f.x, y: f.y, ang: R.aim, arc: P.c1Arc, len: 900, a: 1 - R.tm / R.sd }; if (R.tm <= 0) { go(f, 'c1', P.c1Dur); R.did = false; } }
    else if (R.st === 'c1') {
      stop(f); R.pf = F.c1 + 1;
      if (!R.did) { R.did = true; snd('el_shock', 0.5); G.shake(4); const n = P.c1N + (R.ph2 ? 2 : 0);
        for (let i = 0; i < n; i++) { const a = R.aim + (i / (n - 1) - 0.5) * P.c1Arc; R.acid.push({ x: f.x + Math.cos(R.aim) * 200, y: f.y - 10 + Math.sin(R.aim) * 80, vx: Math.cos(a) * P.c1Spd, vy: Math.sin(a) * P.c1Spd, t: P.c1Life * (0.75 + 0.25 * (i % 2)) }); } }
      if (R.tm <= 0) { go(f, 'c1r', P.c1Rec); R.cd.c1 = P.c1Cd * cm(f); }
    } else if (R.st === 'c1r') { stop(f); R.pf = F.c1 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Éruption de pointes : se cabre, s'abat, trois anneaux de pointes jaillissent du sol
    else if (R.st === 'c2w') { stop(f); R.pf = F.c2; R.tel = { kind: 'rings', x: f.x, y: f.y, rs: P.c2Rings, band: P.c2Band, a: 1 - R.tm / R.sd }; if (R.tm <= 0) { go(f, 'c2', P.c2Dur); R.wv = P.c2Rings.map((r, i) => ({ x: f.x, y: f.y, r, t: 0.35 + i * 0.4, done: false })); G.shake(8); snd('boom', 0.6); } }
    else if (R.st === 'c2') { stop(f); R.pf = F.c2 + 1; R.tel = { kind: 'rings', x: f.x, y: f.y, rs: P.c2Rings, band: P.c2Band, a: 1, only: R.wv.filter(w => !w.done).map(w => w.r) }; if (R.tm <= 0) { go(f, 'c2r', P.c2Rec); R.cd.c2 = P.c2Cd * cm(f); } }
    else if (R.st === 'c2r') { stop(f); R.pf = F.c2 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Roulis mortel : ruée en tourbillon, étourdi s'il percute un mur
    else if (R.st === 'c3w') {
      stop(f); R.pf = F.c3; if (R.tm > 0.2) R.ang = Math.atan2(uy, ux); R.fx = Math.cos(R.ang); R.fy = Math.sin(R.ang);
      R.tel = { kind: 'line', x: f.x, y: f.y, dx: Math.cos(R.ang), dy: Math.sin(R.ang), len: 900, w: P.c3W, a: 1 - R.tm / R.sd, lock: R.tm <= 0.2 };
      if (R.tm <= 0) { go(f, 'c3', P.c3Dur); R.hitT = 0; R.blk = 0; R.lx = f.x; R.ly = f.y; snd('el_thunder', 0.6); }
    } else if (R.st === 'c3') {
      R.pf = F.c3 + 1; R.fx = Math.cos(R.ang); R.fy = Math.sin(R.ang); f.vx = R.fx * P.c3Speed; f.vy = R.fy * P.c3Speed; f.want.x = R.fx; f.want.y = R.fy; R.hitT -= dt;
      if (R.hitT <= 0) { R.hitT = P.c3Tick; for (const p of players(G)) if (dist(f, p) < f.r + p.r + 40) { hurt(G, p, P.dmg * P.c3Mul, f, { kb: { x: R.fx, y: R.fy, f: 460 } }); G.shake(5); } }
      const mv = Math.hypot(f.x - R.lx, f.y - R.ly); R.lx = f.x; R.ly = f.y; if (mv < P.c3Speed * dt * 0.35) R.blk++; else R.blk = 0;
      if (R.blk >= 3) { f.vx = f.vy = 0; G.shake(12); snd('boom', 0.7); G.fx('burst', f.x + R.fx * f.r, f.y + R.fy * f.r, { col: '#cfd8ee', n: 14, life: 0.5 }); go(f, 'c3r', P.c3Stun); R.cd.c3 = P.c3Cd * cm(f); R.stunned = true; }
      else if (R.tm <= 0) { f.vx = f.vy = 0; go(f, 'c3r', P.c3Rec); R.cd.c3 = P.c3Cd * cm(f); R.stunned = false; }
    } else if (R.st === 'c3r') { stop(f); R.pf = R.stunned ? F.hurt : F.c3 + 2; if (R.tm <= 0) { R.stunned = false; setSt(f, 'idle'); } }
  };

  // ---------- télégraphes, acide, flaques, pointes, fragment, barre de vie ----------
  function drawLow(ctx, x, y, time, big) {
    const s = big || 1, bob = Math.sin(time * 3) * 5;
    ctx.save(); ctx.translate(x, y + bob - 20); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 56 * s); g.addColorStop(0, 'rgba(255,230,140,.7)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 56 * s, 0, PI2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.scale(s, s); ctx.rotate(Math.sin(time * 1.5) * 0.08);
    ctx.fillStyle = '#f2c44a'; ctx.strokeStyle = '#6a4a08'; ctx.lineWidth = 2.5;
    ctx.fillRect(-5, -26, 10, 46); ctx.strokeRect(-5, -26, 10, 46);
    ctx.beginPath(); ctx.moveTo(-9, 20); ctx.lineTo(0, 40); ctx.lineTo(9, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -22, 12, 5, 0, 0, PI2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 4, 10, 4, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-2, -20, 2, 24); ctx.restore();
  }
  WB.abyssDrawLow = drawLow;
  const prevTop = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) {
    if (prevTop) prevTop(ctx, G, time); const R = G.road; if (!R) return;
    if (R.frag3 && !R.frag3.taken) drawLow(ctx, R.frag3.x, R.frag3.y, time, 1.15);
    for (const f of R.foes) if (f.alive && f.road.cls === 'ab_croco') {
      const B = f.road;
      for (const q of B.pud || []) {   // flaques d'acide
        const a = Math.min(1, q.t / 0.8); ctx.save(); ctx.globalAlpha = 0.55 * a; ctx.fillStyle = '#2a8a5e'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 8, 110, 66, 0, 0, PI2); ctx.fill();
        ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = '#a8ffd0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(q.x, q.y + 8, 110 * (0.9 + 0.1 * Math.sin(time * 6)), 66 * (0.9 + 0.1 * Math.sin(time * 6)), 0, 0, PI2); ctx.stroke();
        for (let i = 0; i < 4; i++) { const u = (time * 0.8 + i / 4) % 1; ctx.fillStyle = '#d6ffe6'; ctx.beginPath(); ctx.arc(q.x + Math.sin(i * 2.1) * 40, q.y + 8 - u * 26, 3 * (1 - u), 0, PI2); ctx.fill(); } ctx.restore();
      }
      for (const a of B.acid || []) {   // jets d'acide
        ctx.save(); ctx.translate(a.x, a.y); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,255,190,.4)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#6ae8a0'; ctx.strokeStyle = '#0e4a34'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 12, 0, PI2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-5, -6, 4, 4); ctx.restore();
      }
      for (const e of B.er || []) {   // pointes qui jaillissent
        const u = e.t / 0.45, h = Math.sin(Math.PI * Math.min(1, 1 - u)) * 66; ctx.save(); ctx.fillStyle = '#38b088'; ctx.strokeStyle = '#07242a'; ctx.lineWidth = 2;
        for (let i = 0; i < 26; i++) { const a = i / 26 * PI2 + e.r * 0.01, px = e.x + Math.cos(a) * e.r, py = e.y + Math.sin(a) * e.r * 0.62 + 12; ctx.beginPath(); ctx.moveTo(px - 8, py); ctx.lineTo(px, py - h); ctx.lineTo(px + 8, py); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        ctx.restore();
      }
      const T = B.tel; if (!T) continue; ctx.save();
      if (T.kind === 'line') {
        const a = (T.lock ? 0.75 + 0.25 * Math.sin(time * 40) : 0.55), cx = T.x + T.dx * T.len / 2, cy = T.y + T.dy * T.len / 2;
        ctx.translate(cx, cy + 14); ctx.rotate(Math.atan2(T.dy, T.dx)); ctx.fillStyle = 'rgba(' + (T.lock ? '255,70,50' : '255,190,110') + ',' + a * 0.3 + ')'; ctx.fillRect(-T.len / 2, -T.w / 2, T.len, T.w);
        ctx.strokeStyle = 'rgba(' + (T.lock ? '255,70,50' : '255,200,120') + ',' + a + ')'; ctx.lineWidth = 3; ctx.strokeRect(-T.len / 2, -T.w / 2, T.len, T.w);
      } else if (T.kind === 'cone') {
        const a = 0.2 + 0.25 * T.a; ctx.translate(T.x, T.y + 14); ctx.fillStyle = 'rgba(120,255,190,' + a + ')'; ctx.strokeStyle = 'rgba(200,255,225,' + (0.4 + 0.5 * T.a) + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, T.len, T.ang - T.arc / 2, T.ang + T.arc / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (T.kind === 'rings') {
        for (const r of T.rs) { if (T.only && T.only.indexOf(r) < 0) continue; const a = Math.min(1, Math.max(0.4, T.a)); ctx.strokeStyle = 'rgba(255,150,70,' + (0.35 + 0.5 * a) + ')'; ctx.fillStyle = 'rgba(255,150,70,' + 0.12 * a + ')'; ctx.lineWidth = T.band * 0.9 * 0.62;
          ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, r, r * 0.62, 0, 0, PI2); ctx.globalAlpha = 0.22 * a + 0.1; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,170,90,' + (0.5 + 0.4 * a) + ')'; ctx.stroke(); }
      }
      ctx.restore();
    }
  };
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || R.cin) return;
    const s = R.foes.find(o => o.alive && o.road.cls === 'ab_croco' && o.road.st !== 'spawn'); if (!s) return; const T = WB.ui.text;
    const bw = Math.min(440, W * 0.5), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 3, y - 3, bw + 6, 20); ctx.fillStyle = '#0c2a24'; ctx.fillRect(x, y, bw, 14);
    const g = ctx.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#5ad8a0'); g.addColorStop(1, '#16644a'); ctx.fillStyle = g; ctx.fillRect(x, y, bw * r, 14);
    ctx.strokeStyle = s.road.ph2 ? '#ffd27a' : '#cfd8ee'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 20); ctx.restore();
    T('CROCODILE DES FOSSES', W / 2, y + 36, 13, '#d6fbe8', 'center', 3);
  };

  // ---------- carte : la fosse aux piliers ----------
  const hxy = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  WB.ROAD_MAP_THEME.abysse_croco = 'abyss';
  WB.ROAD_MAP_DIMS.abysse_croco = { w: 96, h: 64 };
  WB.ROAD_MAPS.abysse_croco = function (W, B) {
    const GW = W.gw, GH = W.gh, g = W.g, set = B.set; g.fill(2); W.abyss = true;
    const zone = W.zone = new Uint8Array(GW * GH), fv = W.fvar = new Uint8Array(GW * GH);
    const floor = (x, y, z, st) => { if (x < 4 || y < 4 || x >= GW - 4 || y >= GH - 4) return; const i = y * GW + x; if (g[i] === 1 || g[i] === 5) return; g[i] = 0; zone[i] = z; fv[i] = st * 4 + (hxy(x, y) & 1) + 1; };
    const disc = (cx, cy, r, z, st) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const a = Math.atan2(y - cy, x - cx), k = 1 + 0.1 * Math.sin(a * 3 + cx) + 0.05 * Math.sin(a * 5 + cy); if (Math.hypot(x - cx, y - cy) <= r * k) floor(x, y, z, st); } };
    const road = (p, w, z, st) => { for (let s = 0; s < p.length - 1; s++) { const [x0, y0] = p[s], [x1, y1] = p[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w / 2, z, st); } };
    disc(12, 32, 8, 1, 0); road([[12, 32], [24, 34], [36, 30], [50, 32], [58, 32]], 3.6, 1, 0);
    disc(25, 16, 5, 2, 1); road([[23, 33], [25, 16]], 3, 2, 1);
    disc(27, 50, 5.5, 2, 1); road([[25, 34], [27, 50]], 3, 2, 1);
    disc(41, 14, 5, 2, 1); road([[37, 31], [41, 14]], 3, 2, 1);
    disc(43, 51, 5, 2, 1); road([[39, 31], [43, 51]], 3, 2, 1);
    const cx = 72, cy = 32, ar = 19; disc(cx, cy, ar, 3, 4);
    for (let y = cy - ar - 4; y <= cy + ar + 4; y++) for (let x = cx - ar - 4; x <= cx + ar + 4; x++) {
      const d = Math.hypot(x - cx, y - cy), a = (Math.atan2(y - cy, x - cx) * 180 / Math.PI + 360) % 360;
      if (d > ar * 0.98 && d < ar * 0.98 + 2.2 && Math.abs(a - 180) > 22) { const i = y * GW + x; if (x > 3 && y > 3 && x < GW - 3 && y < GH - 3) g[i] = 1; }
    }
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI2 + 0.3, px = Math.round(cx + Math.cos(a) * 10), py = Math.round(cy + Math.sin(a) * 10); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(px + dx, py + dy, 5); }
    W.pts = { start: B.px(10, 32), lair: B.px(cx + 2, cy), gate: B.px(cx - ar - 1, cy), keepSeeds: [], shelters: [], cave: false, zoneCenter: [null, B.px(12, 32), B.px(32, 32), B.px(cx, cy)] };
    W.spawns = [W.pts.start, B.px(10, 34), B.px(12, 30), B.px(9, 31)];
    W.pts.guards = [[24, 34, 'ab_guerrier'], [25, 16, 'ab_lanceur'], [27, 49, 'ab_chasseur'], [32, 32, 'ab_eclaireur'], [41, 14, 'ab_guerrier'], [43, 50, 'ab_lanceur'], [38, 31, 'ab_cuirasse'], [50, 32, 'ab_eclaireur'], [54, 32, 'ab_guerrier']];
  };

  // ---------- mission ----------
  WB.ROAD_ACTS.abysse_croco = function (G, R, W) {
    const S = WB.roadSave(); S.abyss = S.abyss || { dead: {}, cine: false }; S.abyss.trident = S.abyss.trident || { head: false, mid: false, low: false };
    W.walkLos = function (x0, y0, x1, y1) { if (!W.los(x0, y0, x1, y1)) return false; const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 24); for (let i = 1; i < n; i++) { const t = i / n; if (W.codeAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) === 2) return false; } return true; };
    const A = R.cr = { guards: [], killed: 0, total: 0, boss: null, bossDead: false };
    const prevDeath = R.onFoeDeath;
    R.onFoeDeath = function (t, killer) {
      if (prevDeath) prevDeath(t, killer);
      if (t.road && t.road.sg) { A.killed++; const q = W.nearFloor(t.x, t.y, 8); G.addPickup({ kind: 'heart', x: q.x, y: q.y, noPick: G.t + 0.4 }); }
      if (t.road && t.road.cls === 'ab_croco') { A.bossDead = true; const q = W.nearFloor(t.x, t.y, 6); A.at = q; t.road.acid = []; t.road.wv = []; for (let i = 0; i < 3; i++) G.addPickup({ kind: 'heart', x: q.x + (i - 1) * 40, y: q.y + 24, noPick: G.t + 0.8 }); }
    };
    return [
      { txt: 'Traverse le territoire et élimine ses gardes', marks: () => A.guards.filter(f => f.alive), sub: () => 'Gardes éliminés : ' + A.killed + '/' + A.total,
        init() {
          K.banner(R, 'TERRITOIRE DU CROCODILE DES FOSSES', 'Chapitre 2 : saute d\'îlot en îlot jusqu\'à l\'anneau du puits');
          for (const [tx, ty, cls] of W.pts.guards) { const f = WB.roadSpawn(G, cls, tx * TS + TS / 2, ty * TS + TS / 2, { group: 'fg' + tx, alert: false, noSpawn: true }); f.road.sg = 1; f.road.oneHeart = true; A.guards.push(f); }
          A.total = A.guards.length;
        },
        upd() { return A.killed >= A.total; } },
      { txt: 'Affronte le Crocodile des Fosses', marks: () => A.boss && A.boss.alive ? [A.boss] : [W.pts.lair], sub: () => A.boss ? '' : 'Entre dans la fosse aux piliers',
        init() { R.stormTo = 0.3; },
        upd() {
          if (!A.boss) { const ps = K.party(G); if (ps.some(p => dist(p, W.pts.lair) < 800)) {
            const f = WB.roadSpawn(G, 'ab_croco', W.pts.lair.x, W.pts.lair.y, { group: 'croco', alert: true, noSpawn: true }); f.road.st = 'spawn'; f.road.oneHeart = true; f.hover = true; f.road.tm = 1.4; f.road.sd = 1.4; A.boss = f;
            G.fx('ring', f.x, f.y, { r: 220, col: '#6ae8a0', life: 0.7, w: 8 }); G.shake(10); snd('boom', 0.7); K.banner(R, 'CROCODILE DES FOSSES', 'Gardien du bas du trident de Poséidon'); } }
          return A.bossDead;
        } },
      { txt: 'Récupère le bas du trident de Poséidon', last: true, marks: () => R.frag3 && !R.frag3.taken ? [R.frag3] : [],
        init() {
          const T = S.abyss.trident, at = A.at || W.pts.lair;
          if (T.low) { R.frag3 = { x: at.x, y: at.y, taken: true }; K.banner(R, 'FRAGMENT DÉJÀ POSSÉDÉ', 'Tu détiens déjà le bas du trident'); }
          else { R.frag3 = { x: at.x, y: at.y, taken: false }; G.sfx('levelup'); }
        },
        upd() {
          const F2 = R.frag3; if (F2.taken) return true;
          for (const p of K.party(G)) if (dist(p, F2) < 60) { F2.taken = true; S.abyss.trident.low = true; try { WB.ui.commit(); } catch (e) {} G.sfx('heal'); G.fx('ring', F2.x, F2.y, { r: 90, col: '#ffe08a', life: 0.6, w: 6 }); K.banner(R, 'BAS DU TRIDENT OBTENU', 'Fragment 3 sur 3 : Crocodile des Fosses'); return true; }
          return false;
        } }
    ];
  };
})(window.WB);
