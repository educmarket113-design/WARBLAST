'use strict';
// Road Game, niveau 3, Acte 4 : territoire du CRABE COLOSSE (monstre 3, gardien du milieu du trident de Poséidon).
// Planche img/crabe_sheet.png : 28 images de 224 px sous 5 angles (face, trois quarts avant, profil, trois quarts arrière, dos avec le crâne).
// Capacités (NOUVELLES PROPOSITIONS) et valeurs : PROVISOIRES.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, TS = 64, K = WB.roadKit, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY;
  const { dist, hurt, steer, stop, face, setSt, cdReady, players } = H, snd = H.snd;
  const FW = 224, CW = 224, CH = 224, COLS = 10, KS = 1.45, GYF = 212, CXF = 112;
  const F = { idle: 0, move: 4, spawn: 8, atk: 11, c1: 14, c2: 17, c3: 20, hurt: 23, big: 24, death: 25 };
  const VIEWS = [0, 38, 72, 135, 180];

  FP.ab_crabe = { name: 'Crabe Colosse', hp: 1700, r: 68, speed: 245, aggro: 1600, dmg: 12, scale: 1, corpse: 2.2,
    atkReach: 200, atkWind: 0.42, atkT: 0.16, atkLunge: 700, atkMul: 1.3, atkCd: 1.3,
    c1Wind: 0.8, c1Lock: 0.25, c1Dur: 0.75, c1Speed: 900, c1W: 96, c1Mul: 1.8, c1Rec: 0.7, c1Stun: 1.1, c1Cd: 9, c1Min: 130, c1Max: 900,
    c2Wind: 0.7, c2Air: 0.75, c2Lift: 130, c2R: 215, c2Mul: 1.7, c2Rec: 0.9, c2Cd: 11, c2Min: 160, c2Max: 700,
    c3Wind: 0.9, c3N: 9, c3Arc: 1.7, c3Spd: 430, c3Life: 1.7, c3Mul: 0.8, c3Rec: 0.9, c3Cd: 13,
    phase2: 0.5, phase2Cd: 0.75, phase2Spd: 1.12 };

  let img = new Image(); let imgOk = false, started = false; const mkImg = () => { img = new Image(); img.onload = () => { imgOk = true; }; }; mkImg();
  WB.abyssSheets = WB.abyssSheets || {}; WB.abyssSheets['ab_crabe'] = () => { if (!started) return; started = false; imgOk = false; try { img.onload = null; img.src = ''; } catch (e) {} mkImg(); };   // libère la planche (mémoire mobile)
  function ensure() { if (!started) { started = true; img.src = 'img/crabe_sheet.png?v=20261209c'; } }

  function pickView(fx, fy) {
    const a = Math.atan2(Math.abs(fx), fy) * 180 / Math.PI; let b = 0, bd = 999;
    for (let i = 0; i < VIEWS.length; i++) { const d = Math.abs(VIEWS[i] - a); if (d < bd) { bd = d; b = i; } }
    return b;
  }
  const hh = i => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  BD.ab_crabe = function (ctx, o) {
    ensure(); if (!imgOk) return;
    const R = o.R || {}, k = KS, t = o.t; let fr, view = 0, mir = 1;
    if (o.corpse != null) fr = F.death + Math.min(2, Math.floor(o.corpse * 3));
    else {
      const fx = R.fx == null ? 0 : R.fx, fy = R.fy == null ? 1 : R.fy; view = pickView(fx, fy); mir = fx < 0 ? -1 : 1;
      if (R.st === 'spawn') fr = F.spawn + Math.min(2, Math.floor((1 - Math.max(0, R.tm || 0) / (R.sd || 1)) * 3));
      else if (R.pf != null) fr = R.pf;
      else if (R.bigT > 0) fr = F.big; else if (o.hurt) fr = F.hurt;
      else if (o.moving) fr = F.move + Math.floor(t * 12) % 4; else fr = F.idle + Math.floor(t * 3.2) % 4;
    }
    const col = fr % COLS, row = view * 3 + Math.floor(fr / COLS), lift = R.lift || 0;
    ctx.save();
    ctx.fillStyle = 'rgba(0,10,26,' + (0.42 - lift * 0.0015) + ')'; ctx.beginPath(); ctx.ellipse(0, 30, (150 - lift * 0.3) * 0.95, 34 - lift * 0.04, 0, 0, PI2); ctx.fill();
    ctx.imageSmoothingEnabled = false; ctx.translate(0, -lift); ctx.scale(mir, 1);
    ctx.drawImage(img, col * CW, row * CH, CW, CH, (-CXF * k) + 0 * k, (30 - GYF * k) + 0 * k, CW * k, CH * k);
    ctx.restore();
    // lueur du crâne dorsal et bulles qui montent de la carapace, même à l'arrêt
    if (o.corpse == null) {
      const gl = R.st === 'c3w' ? 0.5 : R.st === 'c3' ? 1 : 0.14, ph = view === 0 || view === 1 ? -1 : 1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const phi = VIEWS[view] * Math.PI / 180, sx = Math.sin(phi) * -34 * k * 0.8 * mir, sy = (-104 + Math.cos(phi) * -34 * 0.3) * 0.8 * k + 30 - lift;
      const g = ctx.createRadialGradient(sx, sy, 6, sx, sy, 90 * k); g.addColorStop(0, 'rgba(90,240,240,' + 0.45 * gl + ')'); g.addColorStop(1, 'rgba(90,240,240,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 90 * k, 0, PI2); ctx.fill();
      for (let i = 0; i < 9; i++) { const u = (t * 0.4 + hh(i)) % 1, bx = (hh(i + 3) - 0.5) * 220 * k * 0.8, by = 20 - u * 190 * k * 0.8 - lift; ctx.globalAlpha = (1 - u) * 0.6; ctx.fillStyle = '#bff4ff'; ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 6, by, 1.6 + 2 * hh(i + 9), 0, PI2); ctx.fill(); }
      ctx.restore();
    }
  };

  // ---------- IA ----------
  const go = (f, st, dur) => { setSt(f, st, dur); f.road.tm = dur; f.road.sd = dur; };
  const cm = f => f.road.ph2 ? FP.ab_crabe.phase2Cd : 1;
  AI.ab_crabe = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world; f.hover = true; R.arrows = R.arrows || [];
    R.bigT = Math.max(0, (R.bigT || 0) - dt); if (R.lastHp != null && R.lastHp - f.hp > f.maxhp * 0.05) R.bigT = 0.4; R.lastHp = f.hp;
    // flèches d'os du crâne
    for (const a of R.arrows) { a.x += a.vx * dt; a.y += a.vy * dt; a.t -= dt; for (const p of players(G)) if (!a.hit && dist(a, p) < 24 + p.r) { a.hit = true; a.t = 0; hurt(G, p, P.dmg * P.c3Mul, f, {}); G.fx('burst', a.x, a.y, { col: '#f6dca0', n: 5, life: 0.3 }); } if (W.codeAt && W.codeAt(a.x, a.y) === 1) a.t = 0; }
    R.arrows = R.arrows.filter(a => a.t > 0);
    if (!R.ph2 && f.hp < f.maxhp * P.phase2) { R.ph2 = true; G.fx('ring', f.x, f.y, { r: 190, col: '#7ec0ff', life: 0.5, w: 6 }); snd('el_reson', 0.5); }
    if (R.st === 'spawn') { if (R.tm == null) go(f, 'spawn', 1.4); stop(f); f.st.invuln = 0.3; R.tm -= dt; R.pf = null; if (R.tm <= 0) { setSt(f, 'idle'); R.cd.atk = 1; R.cd.c1 = 3; R.cd.c2 = 5; R.cd.c3 = 4; } return; }
    R.tel = null; if (!tg) { stop(f); R.pf = null; return; }
    const d = dist(f, tg), ux = (tg.x - f.x) / (d || 1), uy = (tg.y - f.y) / (d || 1);
    if (R.st !== 'c1' && R.st !== 'c2' && R.st !== 'c3w' && R.st !== 'c3') { face(f, tg); R.fx = ux; R.fy = uy; }
    if (R.st === 'idle') {
      R.pf = null; R.lift = 0; f.speed = P.speed * (R.ph2 ? P.phase2Spd : 1);
      if (d > 190) steer(G, f, tg.x, tg.y, dt, 160); else if (d < 100) { f.want.x = -ux * 0.5; f.want.y = -uy * 0.5; } else stop(f);
      if (cdReady(f, 'c3') && d > 120) { go(f, 'c3w', P.c3Wind); R.aim = Math.atan2(uy, ux); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'c2') && d > P.c2Min && d < P.c2Max) { go(f, 'c2w', P.c2Wind); R.tx = tg.x; R.ty = tg.y; snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'c1') && d > P.c1Min && d < P.c1Max) { go(f, 'c1w', P.c1Wind); R.ang = Math.atan2(uy, ux); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'atk') && d < P.atkReach - 40) { go(f, 'atkw', P.atkWind); snd('el_hcharge', 0.3); }
      return;
    }
    R.tm -= dt;
    // Coup de pince
    if (R.st === 'atkw') { stop(f); R.pf = F.atk; if (R.tm <= 0) { go(f, 'atk', P.atkT); R.hit = false; R.ld = { x: ux, y: uy }; } }
    else if (R.st === 'atk') {
      R.pf = F.atk + 1; f.vx = R.ld.x * P.atkLunge; f.vy = R.ld.y * P.atkLunge; f.want.x = R.ld.x; f.want.y = R.ld.y;
      if (!R.hit) for (const p of players(G)) if (dist(f, p) < f.r + p.r + 70) { R.hit = true; snd('hit', 0.6); G.shake(5); hurt(G, p, P.dmg * P.atkMul, f, { kb: { x: R.ld.x, y: R.ld.y, f: 340 } }); G.fx('burst', p.x, p.y, { col: '#8ac8ff', n: 9, life: 0.4 }); }
      if (R.tm <= 0) { f.vx = f.vy = 0; go(f, 'atkr', 0.4); R.cd.atk = P.atkCd * cm(f); }
    } else if (R.st === 'atkr') { stop(f); R.pf = F.atk + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Charge des Tenailles : ligne verrouillée, ruée, étourdi s'il percute un mur
    else if (R.st === 'c1w') {
      stop(f); R.pf = F.c1; if (R.tm > P.c1Lock) { R.ang = Math.atan2(uy, ux); R.fx = Math.cos(R.ang); R.fy = Math.sin(R.ang); }
      R.tel = { kind: 'line', x: f.x, y: f.y, dx: Math.cos(R.ang), dy: Math.sin(R.ang), len: 780, w: P.c1W, a: 1 - R.tm / R.sd, lock: R.tm <= P.c1Lock };
      if (R.tm <= 0) { go(f, 'c1', P.c1Dur); R.hitSet = {}; R.blk = 0; R.lx = f.x; R.ly = f.y; snd('el_thunder', 0.6); }
    } else if (R.st === 'c1') {
      R.pf = F.c1 + 1; R.fx = Math.cos(R.ang); R.fy = Math.sin(R.ang); f.vx = R.fx * P.c1Speed; f.vy = R.fy * P.c1Speed; f.want.x = R.fx; f.want.y = R.fy;
      for (const p of players(G)) if (!R.hitSet[p.id || 0] && dist(f, p) < f.r + p.r + 30) { R.hitSet[p.id || 0] = 1; hurt(G, p, P.dmg * P.c1Mul, f, { kb: { x: R.fx, y: R.fy, f: 520 } }); G.shake(6); }
      const mv = Math.hypot(f.x - R.lx, f.y - R.ly); R.lx = f.x; R.ly = f.y; if (mv < P.c1Speed * dt * 0.35) R.blk++; else R.blk = 0;
      if (R.blk >= 3) { f.vx = f.vy = 0; G.shake(12); snd('boom', 0.7); G.fx('burst', f.x + R.fx * f.r, f.y + R.fy * f.r, { col: '#cfd8ee', n: 14, life: 0.5 }); go(f, 'c1r', P.c1Stun); R.cd.c1 = P.c1Cd * cm(f); R.stunned = true; }
      else if (R.tm <= 0) { f.vx = f.vy = 0; go(f, 'c1r', P.c1Rec); R.cd.c1 = P.c1Cd * cm(f); R.stunned = false; }
    } else if (R.st === 'c1r') { stop(f); R.pf = R.stunned ? F.hurt : F.c1 + 2; if (R.tm <= 0) { R.stunned = false; setSt(f, 'idle'); } }
    // Écrasement : saut, retombée en onde de choc sur la position verrouillée
    else if (R.st === 'c2w') { stop(f); R.pf = F.c2; R.tel = { kind: 'ring', x: R.tx, y: R.ty, r: P.c2R, a: 1 - R.tm / R.sd, col: '255,120,70' }; if (R.tm <= 0) { go(f, 'c2', P.c2Air); R.sx = f.x; R.sy = f.y; snd('el_shock', 0.5); } }
    else if (R.st === 'c2') {
      const u = 1 - Math.max(0, R.tm) / R.sd; R.pf = u < 0.7 ? F.c2 + 1 : F.c2 + 2; R.lift = P.c2Lift * Math.sin(Math.PI * Math.min(1, u));
      f.vx = (R.tx - R.sx) / R.sd; f.vy = (R.ty - R.sy) / R.sd; f.want.x = 0; f.want.y = 0; f.st.invuln = 0.1;
      R.tel = { kind: 'ring', x: R.tx, y: R.ty, r: P.c2R, a: 1, col: '255,120,70' };
      if (R.tm <= 0) {
        f.vx = f.vy = 0; R.lift = 0; G.shake(14); snd('boom', 0.8); G.fx('ring', f.x, f.y, { r: P.c2R, col: '#cfe8ff', life: 0.45, w: 10 }); G.fx('burst', f.x, f.y, { col: '#ffd9a0', n: 18, life: 0.6 });
        for (const p of players(G)) { const q = dist(f, p); if (q < P.c2R + p.r) { hurt(G, p, P.dmg * P.c2Mul, f, { kb: { x: (p.x - f.x) / (q || 1), y: (p.y - f.y) / (q || 1), f: 460 } }); } }
        go(f, 'c2r', P.c2Rec); R.cd.c2 = P.c2Cd * cm(f);
      }
    } else if (R.st === 'c2r') { stop(f); R.pf = F.c2 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Cri du Crâne : il tourne le dos, le crâne s'allume et crache un éventail de flèches d'os
    else if (R.st === 'c3w') {
      stop(f); R.pf = F.c3; R.fx = -Math.cos(R.aim); R.fy = -Math.sin(R.aim);
      R.tel = { kind: 'cone', x: f.x, y: f.y - 40, ang: R.aim, arc: P.c3Arc, len: 640, a: 1 - R.tm / R.sd };
      if (R.tm <= 0) { go(f, 'c3', 0.55); R.did = false; }
    } else if (R.st === 'c3') {
      stop(f); R.pf = F.c3 + 1; R.fx = -Math.cos(R.aim); R.fy = -Math.sin(R.aim);
      if (!R.did) { R.did = true; snd('boom', 0.5); G.shake(5); const n = P.c3N + (R.ph2 ? 4 : 0);
        for (let i = 0; i < n; i++) { const a = R.aim + (i / (n - 1) - 0.5) * P.c3Arc; R.arrows.push({ x: f.x - Math.cos(R.aim) * 30, y: f.y - 40, vx: Math.cos(a) * P.c3Spd, vy: Math.sin(a) * P.c3Spd, t: P.c3Life, a: a }); } }
      if (R.tm <= 0) { go(f, 'c3r', P.c3Rec); R.cd.c3 = P.c3Cd * cm(f); }
    } else if (R.st === 'c3r') { stop(f); R.pf = F.c3 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
  };

  // ---------- télégraphes, flèches, fragment, barre de vie ----------
  function drawMid(ctx, x, y, time, big) {
    const s = big || 1, bob = Math.sin(time * 3) * 5;
    ctx.save(); ctx.translate(x, y + bob - 20); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 56 * s); g.addColorStop(0, 'rgba(255,230,140,.7)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 56 * s, 0, PI2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.scale(s, s); ctx.rotate(Math.sin(time * 1.5) * 0.08);
    ctx.fillStyle = '#f2c44a'; ctx.strokeStyle = '#6a4a08'; ctx.lineWidth = 2.5;
    ctx.fillRect(-5, -30, 10, 60); ctx.strokeRect(-5, -30, 10, 60);
    for (const yy of [-24, 0, 24]) { ctx.beginPath(); ctx.ellipse(0, yy, 11, 5, 0, 0, PI2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#7ee8ff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, PI2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-2, -26, 2, 20);
    ctx.restore();
  }
  WB.abyssDrawMid = drawMid;
  const prevTop = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) {
    if (prevTop) prevTop(ctx, G, time); const R = G.road; if (!R) return;
    if (R.frag2 && !R.frag2.taken) drawMid(ctx, R.frag2.x, R.frag2.y, time, 1.15);
    for (const f of R.foes) if (f.alive && f.road.cls === 'ab_crabe') {
      for (const a of f.road.arrows || []) {
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.a); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,240,240,.35)'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#f0dcb0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(12, 0); ctx.stroke(); ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(8, -7); ctx.lineTo(8, 7); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      const T = f.road.tel; if (!T) continue; ctx.save();
      if (T.kind === 'line') {
        const a = (T.lock ? 0.75 + 0.25 * Math.sin(time * 40) : 0.55), cx = T.x + T.dx * T.len / 2, cy = T.y + T.dy * T.len / 2;
        ctx.translate(cx, cy + 14); ctx.rotate(Math.atan2(T.dy, T.dx)); ctx.fillStyle = 'rgba(' + (T.lock ? '255,70,50' : '255,190,110') + ',' + a * 0.3 + ')'; ctx.fillRect(-T.len / 2, -T.w / 2, T.len, T.w);
        ctx.strokeStyle = 'rgba(' + (T.lock ? '255,70,50' : '255,200,120') + ',' + a + ')'; ctx.lineWidth = 3; ctx.strokeRect(-T.len / 2, -T.w / 2, T.len, T.w);
      } else if (T.kind === 'cone') {
        const a = 0.2 + 0.25 * T.a; ctx.translate(T.x, T.y); ctx.fillStyle = 'rgba(120,240,240,' + a + ')'; ctx.strokeStyle = 'rgba(200,255,255,' + (0.4 + 0.5 * T.a) + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, T.len, T.ang - T.arc / 2, T.ang + T.arc / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        const a = Math.min(1, Math.max(0.45, T.a)), pr = 0.85 + 0.15 * Math.sin(time * 18);
        ctx.fillStyle = 'rgba(' + T.col + ',' + 0.2 * a + ')'; ctx.strokeStyle = 'rgba(' + T.col + ',' + (0.35 + 0.55 * a) + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r, T.r * 0.62, 0, 0, PI2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r * a * pr, T.r * 0.62 * a * pr, 0, 0, PI2); ctx.stroke();
      }
      ctx.restore();
    }
  };
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || R.cin) return;
    const s = R.foes.find(o => o.alive && o.road.cls === 'ab_crabe' && o.road.st !== 'spawn'); if (!s) return; const T = WB.ui.text;
    const bw = Math.min(440, W * 0.5), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 3, y - 3, bw + 6, 20); ctx.fillStyle = '#0c2040'; ctx.fillRect(x, y, bw, 14);
    const g = ctx.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#6aa8f0'); g.addColorStop(1, '#1b3f8a'); ctx.fillStyle = g; ctx.fillRect(x, y, bw * r, 14);
    ctx.strokeStyle = s.road.ph2 ? '#ffd27a' : '#cfd8ee'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 20); ctx.restore();
    T('CRABE COLOSSE', W / 2, y + 36, 13, '#dbe8ff', 'center', 3);
  };

  // ---------- carte : le cimetière d'épaves ----------
  const hxy = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  WB.ROAD_MAP_THEME.abysse_crabe = 'abyss';
  WB.ROAD_MAP_DIMS.abysse_crabe = { w: 96, h: 64 };
  WB.ROAD_MAPS.abysse_crabe = function (W, B) {
    const GW = W.gw, GH = W.gh, g = W.g, set = B.set; g.fill(2); W.abyss = true;
    const zone = W.zone = new Uint8Array(GW * GH), fv = W.fvar = new Uint8Array(GW * GH);
    const floor = (x, y, z, st) => { if (x < 4 || y < 4 || x >= GW - 4 || y >= GH - 4) return; const i = y * GW + x; if (g[i] === 1 || g[i] === 5) return; g[i] = 0; zone[i] = z; fv[i] = st * 4 + (hxy(x, y) & 1) + 1; };
    const disc = (cx, cy, r, z, st) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const a = Math.atan2(y - cy, x - cx), k = 1 + 0.1 * Math.sin(a * 3 + cx) + 0.05 * Math.sin(a * 5 + cy); if (Math.hypot(x - cx, y - cy) <= r * k) floor(x, y, z, st); } };
    const road = (p, w, z, st) => { for (let s = 0; s < p.length - 1; s++) { const [x0, y0] = p[s], [x1, y1] = p[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w / 2, z, st); } };
    disc(12, 32, 8, 1, 0); road([[12, 32], [24, 32], [36, 28], [48, 32], [58, 32]], 3.6, 1, 0);
    disc(24, 16, 5, 2, 1); road([[22, 32], [24, 16]], 3, 2, 1);
    disc(26, 49, 5.5, 2, 1); road([[24, 32], [26, 49]], 3, 2, 1);
    disc(40, 12, 5, 2, 1); road([[36, 28], [40, 12]], 3, 2, 1);
    disc(42, 50, 5, 2, 1); road([[36, 28], [42, 50]], 3, 2, 1);
    // grande arène circulaire cernée de roches, ouverte à l'ouest, parsemée d'épaves
    const cx = 70, cy = 32, ar = 18; disc(cx, cy, ar, 3, 4);
    for (let y = cy - ar - 4; y <= cy + ar + 4; y++) for (let x = cx - ar - 4; x <= cx + ar + 4; x++) {
      const d = Math.hypot(x - cx, y - cy), a = (Math.atan2(y - cy, x - cx) * 180 / Math.PI + 360) % 360;
      if (d > ar * 0.98 && d < ar * 0.98 + 2.2 && Math.abs(a - 180) > 22) { const i = y * GW + x; if (x > 3 && y > 3 && x < GW - 3 && y < GH - 3) { g[i] = 1; } }
    }
    for (const [dx, dy] of [[-6, -8], [7, -7], [-8, 7], [9, 6], [0, -11], [1, 11]]) for (let j = -1; j <= 1; j++) set(cx + dx + j, cy + dy, 5);
    W.pts = { start: B.px(10, 32), lair: B.px(cx, cy), gate: B.px(cx - ar - 1, cy), keepSeeds: [], shelters: [], cave: false, zoneCenter: [null, B.px(12, 32), B.px(30, 30), B.px(cx, cy)] };
    W.spawns = [W.pts.start, B.px(10, 34), B.px(12, 30), B.px(9, 31)];
    W.pts.guards = [[24, 32, 'ab_guerrier'], [24, 16, 'ab_lanceur'], [26, 48, 'ab_chasseur'], [30, 31, 'ab_eclaireur'], [40, 12, 'ab_guerrier'], [42, 49, 'ab_lanceur'], [38, 29, 'ab_cuirasse'], [47, 32, 'ab_eclaireur'], [50, 31, 'ab_guerrier']];
  };

  // ---------- mission ----------
  WB.ROAD_ACTS.abysse_crabe = function (G, R, W) {
    const S = WB.roadSave(); S.abyss = S.abyss || { dead: {}, cine: false }; S.abyss.trident = S.abyss.trident || { head: false, mid: false, low: false };
    W.walkLos = function (x0, y0, x1, y1) { if (!W.los(x0, y0, x1, y1)) return false; const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 24); for (let i = 1; i < n; i++) { const t = i / n; if (W.codeAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) === 2) return false; } return true; };
    const A = R.cb = { guards: [], killed: 0, total: 0, boss: null, bossDead: false };
    const prevDeath = R.onFoeDeath;
    R.onFoeDeath = function (t, killer) {
      if (prevDeath) prevDeath(t, killer);
      if (t.road && t.road.sg) { A.killed++; const q = W.nearFloor(t.x, t.y, 8); G.addPickup({ kind: 'heart', x: q.x, y: q.y, noPick: G.t + 0.4 }); }
      if (t.road && t.road.cls === 'ab_crabe') { A.bossDead = true; const q = W.nearFloor(t.x, t.y, 6); A.at = q; t.road.arrows = []; for (let i = 0; i < 3; i++) G.addPickup({ kind: 'heart', x: q.x + (i - 1) * 40, y: q.y + 24, noPick: G.t + 0.8 }); }
    };
    return [
      { txt: 'Traverse le territoire et élimine ses gardes', marks: () => A.guards.filter(f => f.alive), sub: () => 'Gardes éliminés : ' + A.killed + '/' + A.total,
        init() {
          K.banner(R, 'TERRITOIRE DU CRABE COLOSSE', 'Chapitre 2 : traverse les grottes du récif jusqu\'au lit marin');
          for (const [tx, ty, cls] of W.pts.guards) { const f = WB.roadSpawn(G, cls, tx * TS + TS / 2, ty * TS + TS / 2, { group: 'cg' + tx, alert: false, noSpawn: true }); f.road.sg = 1; f.road.oneHeart = true; A.guards.push(f); }
          A.total = A.guards.length;
        },
        upd() { return A.killed >= A.total; } },
      { txt: 'Affronte le Crabe Colosse', marks: () => A.boss && A.boss.alive ? [A.boss] : [W.pts.lair], sub: () => A.boss ? '' : 'Entre dans le cimetière d\'épaves',
        init() { R.stormTo = 0.3; },
        upd() {
          if (!A.boss) { const ps = K.party(G); if (ps.some(p => dist(p, W.pts.lair) < 760)) {
            const f = WB.roadSpawn(G, 'ab_crabe', W.pts.lair.x, W.pts.lair.y, { group: 'crabe', alert: true, noSpawn: true }); f.road.st = 'spawn'; f.road.oneHeart = true; f.hover = true; f.road.tm = 1.4; f.road.sd = 1.4; A.boss = f;
            G.fx('ring', f.x, f.y, { r: 200, col: '#7ec0ff', life: 0.7, w: 8 }); G.shake(10); snd('boom', 0.7); K.banner(R, 'CRABE COLOSSE', 'Gardien du milieu du trident de Poséidon'); } }
          return A.bossDead;
        } },
      { txt: 'Récupère le milieu du trident de Poséidon', last: true, marks: () => R.frag2 && !R.frag2.taken ? [R.frag2] : [],
        init() {
          const T = S.abyss.trident, at = A.at || W.pts.lair;
          if (T.mid) { R.frag2 = { x: at.x, y: at.y, taken: true }; K.banner(R, 'FRAGMENT DÉJÀ POSSÉDÉ', 'Tu détiens déjà le milieu du trident'); }
          else { R.frag2 = { x: at.x, y: at.y, taken: false }; G.sfx('levelup'); }
        },
        upd() {
          const F2 = R.frag2; if (F2.taken) return true;
          for (const p of K.party(G)) if (dist(p, F2) < 60) { F2.taken = true; S.abyss.trident.mid = true; try { WB.ui.commit(); } catch (e) {} G.sfx('heal'); G.fx('ring', F2.x, F2.y, { r: 90, col: '#ffe08a', life: 0.6, w: 6 }); K.banner(R, 'MILIEU DU TRIDENT OBTENU', 'Fragment 2 sur 3 : Crabe Colosse'); return true; }
          return false;
        } }
    ];
  };
})(window.WB);
