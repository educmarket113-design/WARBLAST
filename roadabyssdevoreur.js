'use strict';
// Road Game, niveau 3, Acte 3 : territoire du DÉVOREUR (monstre 2, aucun fragment du trident).
// Apparence : planche img/devoreur_sheet.png, 29 images de 192 px sous 5 angles (face, trois quarts avant, profil, trois quarts arrière, dos),
// dessinée par script d'après l'image fournie. Le profil gauche est le miroir du profil droit.
// Capacités (NOUVELLES PROPOSITIONS) et valeurs : PROVISOIRES.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, TS = 64, K = WB.roadKit, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY;
  const { dist, hurt, steer, stop, face, setSt, cdReady, players } = H, snd = H.snd;
  const FW = 192, CW = 192, CH = 192, COLS = 10, KS = 1.2;   // taille d'une image, échelle d'affichage (monstre d'environ 190 px avec ses tiges)
  const F = { idle: 0, move: 4, spawn: 8, atk: 11, c1: 14, c2: 17, c3: 20, hurt: 23, big: 24, death: 25 };
  const VIEWS = [0, 42, 82, 138, 180];

  FP.ab_devoreur = { name: 'Dévoreur', hp: 1300, r: 58, speed: 120, aggro: 1500, dmg: 11, scale: 1, corpse: 2.0,
    atkReach: 170, atkWind: 0.6, atkT: 0.2, atkLunge: 520, atkMul: 1.2, atkCd: 1.8,
    c1Wind: 1.0, c1Lock: 0.3, c1Dur: 1.4, c1Len: 540, c1W: 50, c1Arc: 0.85, c1Tick: 0.25, c1Mul: 0.6, c1Rec: 0.8, c1Cd: 10, c1Min: 200, c1Max: 560,
    c2Wind: 0.9, c2R: 440, c2Dur: 1.8, c2Pull: 200, c2In: 95, c2Mul: 0.7, c2Tick: 0.3, c2Heal: 12, c2Rec: 0.9, c2Cd: 13, c2Min: 140,
    c3Wind: 0.8, c3N: 3, c3Max: 6, c3Rec: 0.8, c3Cd: 16,
    phase2: 0.5, phase2Cd: 0.75, phase2Spd: 1.15 };
  FP.ab_oeil = { name: 'Œil flottant', hp: 55, r: 17, speed: 175, aggro: 1200, dmg: 9, scale: 1, corpse: 0.5, fuse: 0.6, blastR: 105, blastMul: 1.2, triggerR: 78 };

  let img = new Image(); let imgOk = false, started = false; const mkImg = () => { img = new Image(); img.onload = () => { imgOk = true; }; }; mkImg();
  WB.abyssSheets = WB.abyssSheets || {}; WB.abyssSheets['ab_devoreur'] = () => { if (!started) return; started = false; imgOk = false; try { img.onload = null; img.src = ''; } catch (e) {} mkImg(); };   // libère la planche (mémoire mobile)
  function ensure() { if (!started) { started = true; img.src = 'img/devoreur_sheet.png?v=20261209c'; } }

  // ---------- corps ----------
  function pickView(fx, fy) {
    const a = Math.atan2(Math.abs(fx), fy) * 180 / Math.PI; let b = 0, bd = 999;   // 0 = face (vers le bas de l'écran), 180 = dos
    for (let i = 0; i < VIEWS.length; i++) { const d = Math.abs(VIEWS[i] - a); if (d < bd) { bd = d; b = i; } }
    return b;
  }
  const hh = i => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  function motes(ctx, t, k, back, st, pr) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const inward = st === 'c2' ? 1 - Math.min(1, pr) * 0.0 : 0;
    for (let i = 0; i < 20; i++) {
      const sp = 0.35 + 0.55 * hh(i), dir = i % 2 ? 1 : -1, a = t * sp * dir + i * 2.4, sn = Math.sin(a);
      if ((sn > 0) === back) continue;
      let rad = 98 + 26 * Math.sin(t * 0.7 + i); if (st === 'c2') rad *= 0.55 + 0.45 * Math.abs(Math.sin(t * 3 + i));
      const x = Math.cos(a) * rad * k, y = -26 * k + sn * rad * 0.36 * k - 8 * Math.sin(t * 1.3 + i), s = (1.6 + 2.2 * hh(i + 5)) * k * (st === 'c3' ? 1.4 : 1);
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(t * 3 + i * 1.7); ctx.fillStyle = ['#8af0ff', '#ffe27a', '#ff9a50'][i % 3];
      ctx.beginPath(); ctx.arc(x, y, s, 0, PI2); ctx.fill(); ctx.globalAlpha *= 0.35; ctx.beginPath(); ctx.arc(x, y, s * 2.4, 0, PI2); ctx.fill();
    }
    ctx.restore();
  }
  function spores(ctx, t, k, st) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      const u = (t * (st === 'c2' ? 1.3 : 0.55) + i / 12) % 1, sgn = st === 'c2' ? -1 : 1;
      const x = Math.sin(i * 7.3 + u * 3.2) * (st === 'c2' ? 150 * (1 - u) : 34 * u + 8) * k, y = (st === 'c2' ? -80 + 70 * (1 - u) * -sgn * -1 : -10 - u * 120) * k + (st === 'c2' ? 0 : 0);
      ctx.globalAlpha = (st === 'c2' ? u : 1 - u) * 0.8; ctx.fillStyle = i % 2 ? '#ffb050' : '#9dffd8';
      ctx.beginPath(); ctx.arc(x, y + 6 * k, (1.2 + 1.6 * hh(i)) * k, 0, PI2); ctx.fill();
    }
    ctx.restore();
  }
  BD.ab_devoreur = function (ctx, o) {
    ensure(); if (!imgOk) return;
    const R = o.R || {}, k = KS, t = o.t; let fr, view = 0, mir = 1;
    if (o.corpse != null) fr = F.death + Math.min(3, Math.floor(o.corpse * 4));
    else {
      const fx = R.fx == null ? 0 : R.fx, fy = R.fy == null ? 1 : R.fy; view = pickView(fx, fy); mir = fx < 0 ? -1 : 1;
      const st = R.st;
      if (st === 'spawn') fr = F.spawn + Math.min(2, Math.floor((1 - Math.max(0, R.tm || 0) / (R.sd || 1)) * 3));
      else if (R.pf != null) fr = R.pf;
      else if (R.bigT > 0) fr = F.big; else if (o.hurt) fr = F.hurt;
      else if (o.moving) fr = F.move + Math.floor(t * 8) % 4; else fr = F.idle + Math.floor(t * 4) % 4;
    }
    const col = fr % COLS, row = view * 3 + Math.floor(fr / COLS), hover = 20 + Math.sin(t * 2.2) * 5;
    ctx.save();
    ctx.fillStyle = 'rgba(0,10,26,.45)'; ctx.beginPath(); ctx.ellipse(0, 24, 74 * (1 - hover * 0.004), 20, 0, 0, PI2); ctx.fill();
    if (o.corpse == null) {
      const g = ctx.createRadialGradient(0, -30 * k, 10, 0, -30 * k, 120 * k); const ex = R.st === 'c1' ? 0.4 : R.st === 'c3w' || R.st === 'c3' ? 0.3 : 0.14;
      ctx.globalCompositeOperation = 'lighter'; g.addColorStop(0, 'rgba(90,230,230,' + ex + ')'); g.addColorStop(1, 'rgba(90,230,230,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -30 * k, 120 * k, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      motes(ctx, t, k, true, R.st);
    }
    ctx.imageSmoothingEnabled = false; ctx.save(); ctx.translate(0, -hover); ctx.scale(mir, 1);
    ctx.drawImage(img, col * CW, row * CH, CW, CH, (-96 * k) + 0 * k, (-(160 - 0) * k + 52 * k - 22) + 0 * k, CW * k, CH * k); ctx.restore();
    if (o.corpse == null) { motes(ctx, t, k, false, R.st); spores(ctx, t, k, R.st); }
    ctx.restore();
  };
  // œil flottant (invoqué)
  BD.ab_oeil = function (ctx, o) {
    const R = o.R || {}, t = o.t, fuse = R.st === 'fuse', fl = fuse && Math.sin(t * 40) > 0, y = -14 + Math.sin(t * 3.4) * 4;
    ctx.save(); ctx.fillStyle = 'rgba(0,10,26,.4)'; ctx.beginPath(); ctx.ellipse(0, 18, 14, 5, 0, 0, PI2); ctx.fill();
    ctx.translate(0, y); const s = fuse ? 1 + 0.25 * Math.sin(t * 30) : 1;
    ctx.strokeStyle = '#2a97a4'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { const a = i * 1.6 + t * 1.5; ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(Math.cos(a) * 8, 18, Math.cos(a) * 10, 24 + Math.sin(a) * 3); ctx.stroke(); }
    ctx.fillStyle = fl ? '#ffd0c0' : '#f6e4a0'; ctx.strokeStyle = '#0a1620'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 15 * s, 0, PI2); ctx.fill(); ctx.stroke();
    const ix = (R.lx || 0) * 5, iy = (R.ly || 0) * 5; ctx.fillStyle = fuse ? '#ff3a2a' : '#e8601e'; ctx.beginPath(); ctx.arc(ix, iy, 8, 0, PI2); ctx.fill();
    ctx.fillStyle = '#140406'; ctx.beginPath(); ctx.arc(ix, iy, 4, 0, PI2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(ix - 4, iy - 4, 2, 2);
    if (fuse) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,80,40,.35)'; ctx.beginPath(); ctx.arc(0, 0, 24 * s, 0, PI2); ctx.fill(); }
    ctx.restore();
  };

  // ---------- IA ----------
  const go = (f, st, dur) => { setSt(f, st, dur); f.road.tm = dur; f.road.sd = dur; };
  const cm = f => f.road.ph2 ? FP.ab_devoreur.phase2Cd : 1;
  const oeilCount = G => G.road.foes.filter(o => o.alive && o.road.cls === 'ab_oeil').length;
  AI.ab_devoreur = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world; f.hover = true;
    R.bigT = Math.max(0, (R.bigT || 0) - dt); if (R.lastHp != null && R.lastHp - f.hp > f.maxhp * 0.05) R.bigT = 0.4; R.lastHp = f.hp;
    if (!R.ph2 && f.hp < f.maxhp * P.phase2) { R.ph2 = true; G.fx('ring', f.x, f.y, { r: 150, col: '#8af0ff', life: 0.5, w: 6 }); snd('el_reson', 0.5); }
    if (R.st === 'spawn') { if (R.tm == null) go(f, 'spawn', 1.4); stop(f); f.st.invuln = 0.3; R.tm -= dt; R.pf = null; if (R.tm <= 0) { setSt(f, 'idle'); R.cd.atk = 1; R.cd.c1 = 3; R.cd.c2 = 6; R.cd.c3 = 4; } return; }
    R.tel = null; if (!tg) { stop(f); R.pf = null; return; }
    const d = dist(f, tg), ux = (tg.x - f.x) / (d || 1), uy = (tg.y - f.y) / (d || 1);
    if (R.st !== 'c1') { face(f, tg); R.fx = ux; R.fy = uy; }
    if (R.st === 'idle') {
      R.pf = null; f.speed = P.speed * (R.ph2 ? P.phase2Spd : 1);
      if (d > 250) steer(G, f, tg.x, tg.y, dt, 210); else if (d < 120) { f.want.x = -ux; f.want.y = -uy; } else stop(f);
      if (cdReady(f, 'c3') && d > 140 && oeilCount(G) < 2) { go(f, 'c3w', P.c3Wind); snd('el_hcharge', 0.4); }
      else if (cdReady(f, 'c2') && d > P.c2Min && d < P.c2R - 40) { go(f, 'c2w', P.c2Wind); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'c1') && d > P.c1Min && d < P.c1Max) { go(f, 'c1w', P.c1Wind); R.ang = Math.atan2(uy, ux); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'atk') && d < P.atkReach - 30) { go(f, 'atkw', P.atkWind); snd('el_hcharge', 0.3); }
      return;
    }
    R.tm -= dt;
    // Morsure vorace
    if (R.st === 'atkw') { stop(f); R.pf = F.atk; if (R.tm <= 0) { go(f, 'atk', P.atkT); R.hit = false; R.ld = { x: ux, y: uy }; } }
    else if (R.st === 'atk') {
      R.pf = F.atk + 1; f.vx = R.ld.x * P.atkLunge; f.vy = R.ld.y * P.atkLunge; f.want.x = R.ld.x; f.want.y = R.ld.y;
      if (!R.hit) for (const p of players(G)) if (dist(f, p) < f.r + p.r + 52) { R.hit = true; snd('hit', 0.6); G.shake(4); hurt(G, p, P.dmg * P.atkMul, f, { kb: { x: R.ld.x, y: R.ld.y, f: 300 } }); G.fx('burst', p.x, p.y, { col: '#ffb050', n: 8, life: 0.4 }); }
      if (R.tm <= 0) { f.vx = f.vy = 0; go(f, 'atkr', 0.5); R.cd.atk = P.atkCd * cm(f); }
    } else if (R.st === 'atkr') { stop(f); R.pf = F.atk + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Rayon du Grand Œil : charge puis balayage
    else if (R.st === 'c1w') {
      stop(f); R.pf = F.c1; if (R.tm > P.c1Lock) R.ang = Math.atan2(uy, ux);
      R.tel = { kind: 'line', x: f.x, y: f.y - 24, dx: Math.cos(R.ang), dy: Math.sin(R.ang), len: P.c1Len, w: 14, a: 1 - R.tm / R.sd, lock: R.tm <= P.c1Lock };
      if (R.tm <= 0) { go(f, 'c1', P.c1Dur); R.sgn = Math.random() < 0.5 ? -1 : 1; R.a0 = R.ang - R.sgn * P.c1Arc; R.bt = 0; snd('el_thunder', 0.6); }
    } else if (R.st === 'c1') {
      stop(f); R.pf = F.c1 + 1; const u = 1 - R.tm / R.sd, ang = R.a0 + R.sgn * 2 * P.c1Arc * u; R.fx = Math.cos(ang); R.fy = Math.sin(ang);
      R.tel = { kind: 'beam', x: f.x, y: f.y - 24, dx: Math.cos(ang), dy: Math.sin(ang), len: P.c1Len, w: P.c1W, a: 1 }; R.bt -= dt;
      if (R.bt <= 0) { R.bt = P.c1Tick; for (const p of players(G)) { const rx = p.x - f.x, ry = p.y - (f.y - 24), al = rx * R.tel.dx + ry * R.tel.dy, pe = Math.abs(-rx * R.tel.dy + ry * R.tel.dx); if (al > 0 && al < P.c1Len && pe < P.c1W / 2 + p.r) hurt(G, p, P.dmg * P.c1Mul, f, {}); } G.shake(2); }
      if (R.tm <= 0) { go(f, 'c1r', P.c1Rec); R.cd.c1 = P.c1Cd * cm(f); }
    } else if (R.st === 'c1r') { stop(f); R.pf = F.c1 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Dévoration : aspiration, dégâts au centre, il se soigne
    else if (R.st === 'c2w') { stop(f); R.pf = F.c2; R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c2R, a: 1 - R.tm / R.sd, col: '255,170,70' }; if (R.tm <= 0) { go(f, 'c2', P.c2Dur); R.pt = 0; R.bt = 0; snd('el_shock', 0.5); } }
    else if (R.st === 'c2') {
      stop(f); R.pf = F.c2 + 1; R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c2R * (0.55 + 0.45 * R.tm / R.sd), a: 1, col: '255,170,70' }; R.pt -= dt; R.bt -= dt;
      if (R.pt <= 0) { R.pt = 0.07; for (const p of players(G)) { const q = dist(f, p); if (q < P.c2R && q > 50) G.knock(p, (f.x - p.x) / q, (f.y - p.y) / q, P.c2Pull); } }
      if (R.bt <= 0) { R.bt = P.c2Tick; for (const p of players(G)) if (dist(f, p) < P.c2In + p.r) { hurt(G, p, P.dmg * P.c2Mul, f, {}); f.hp = Math.min(f.maxhp, f.hp + P.c2Heal); G.fx('burst', p.x, p.y, { col: '#ff9a50', n: 5, life: 0.4 }); } }
      if (R.tm <= 0) { G.shake(5); snd('hit', 0.7); go(f, 'c2r', P.c2Rec); R.cd.c2 = P.c2Cd * cm(f); }
    } else if (R.st === 'c2r') { stop(f); R.pf = F.c2 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Fission des yeux : invoque des yeux explosifs
    else if (R.st === 'c3w') { stop(f); R.pf = F.c3; if (R.tm <= 0) { go(f, 'c3', 0.5); R.did = false; } }
    else if (R.st === 'c3') {
      stop(f); R.pf = F.c3 + 1;
      if (!R.did) { R.did = true; snd('boom', 0.5); const n = Math.min(P.c3N + (R.ph2 ? 1 : 0), P.c3Max - oeilCount(G));
        for (let i = 0; i < n; i++) { const a = R.t0 = (i / Math.max(1, n)) * PI2 + Math.random(), e = WB.roadSpawn(G, 'ab_oeil', f.x + Math.cos(a) * 90, f.y + Math.sin(a) * 70 - 20, { group: 'oeil', alert: true, noSpawn: true }); e.hover = true; e.road.oneHeart = true; G.fx('burst', e.x, e.y, { col: '#ffe27a', n: 8, life: 0.5 }); } }
      if (R.tm <= 0) { go(f, 'c3r', P.c3Rec); R.cd.c3 = P.c3Cd * cm(f); }
    } else if (R.st === 'c3r') { stop(f); R.pf = F.c3 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
  };
  AI.ab_oeil = function (G, f, tg, dt, P) {
    const R = f.road; f.hover = true; if (!tg) { stop(f); return; }
    const d = dist(f, tg), ux = (tg.x - f.x) / (d || 1), uy = (tg.y - f.y) / (d || 1); R.lx = ux; R.ly = uy; f.speed = P.speed;
    if (R.st === 'fuse') {
      stop(f); R.tm -= dt; if (R.tm <= 0) {
        G.fx('ring', f.x, f.y, { r: P.blastR, col: '#ff8a50', life: 0.35, w: 6 }); G.fx('burst', f.x, f.y, { col: '#ffb050', n: 14, life: 0.5 }); snd('boom', 0.5);
        for (const p of players(G)) if (dist(f, p) < P.blastR + p.r) hurt(G, p, P.dmg * P.blastMul, f, { kb: { x: (p.x - f.x) / (dist(f, p) || 1), y: (p.y - f.y) / (dist(f, p) || 1), f: 280 } });
        G.kill(f, null, 'boom');
      } return;
    }
    if (d < P.triggerR) { setSt(f, 'fuse'); R.tm = P.fuse; R.sd = P.fuse; return; }
    steer(G, f, tg.x + Math.sin(G.t * 2 + f.id) * 30, tg.y + Math.cos(G.t * 2 + f.id) * 30, dt, 10);
  };

  // ---------- rendu des télégraphes (rayon) et barre de vie ----------
  const prevTop = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) {
    if (prevTop) prevTop(ctx, G, time); const R = G.road; if (!R) return;
    for (const f of R.foes) if (f.alive && f.road.cls === 'ab_devoreur' && f.road.tel) {
      const T = f.road.tel; ctx.save();
      if (T.kind === 'beam') {
        const ex = T.x + T.dx * T.len, ey = T.y + T.dy * T.len, fl = 0.8 + 0.2 * Math.sin(time * 50);
        ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,90,40,' + 0.35 * fl + ')'; ctx.lineWidth = T.w * 1.5; ctx.beginPath(); ctx.moveTo(T.x, T.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,200,90,' + 0.85 * fl + ')'; ctx.lineWidth = T.w * 0.8; ctx.beginPath(); ctx.moveTo(T.x, T.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,230,' + fl + ')'; ctx.lineWidth = T.w * 0.3; ctx.beginPath(); ctx.moveTo(T.x, T.y); ctx.lineTo(ex, ey); ctx.stroke();
      } else if (T.kind === 'line') {
        const a = Math.min(1, 0.5 + T.a * 0.5) * (T.lock ? 0.7 + 0.3 * Math.sin(time * 40) : 0.8);
        ctx.strokeStyle = 'rgba(' + (T.lock ? '255,70,50' : '255,200,120') + ',' + a + ')'; ctx.lineWidth = 3 + T.a * 4; ctx.setLineDash(T.lock ? [] : [14, 10]); ctx.beginPath(); ctx.moveTo(T.x, T.y); ctx.lineTo(T.x + T.dx * T.len, T.y + T.dy * T.len); ctx.stroke();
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
    const s = R.foes.find(o => o.alive && o.road.cls === 'ab_devoreur' && o.road.st !== 'spawn'); if (!s) return; const T = WB.ui.text;
    const bw = Math.min(440, W * 0.5), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 3, y - 3, bw + 6, 20); ctx.fillStyle = '#0c3640'; ctx.fillRect(x, y, bw, 14);
    const g = ctx.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#6ed2d2'); g.addColorStop(1, '#16606e'); ctx.fillStyle = g; ctx.fillRect(x, y, bw * r, 14);
    ctx.strokeStyle = s.road.ph2 ? '#ffd27a' : '#cfd8ee'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 20); ctx.restore();
    T('DÉVOREUR', W / 2, y + 36, 13, '#d6fbfb', 'center', 3);
  };

  // ---------- carte : la cité-gueule ----------
  const hxy = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  WB.ROAD_MAP_THEME.abysse_devoreur = 'abyss';
  WB.ROAD_MAP_DIMS.abysse_devoreur = { w: 96, h: 64 };
  WB.ROAD_MAPS.abysse_devoreur = function (W, B) {
    const GW = W.gw, GH = W.gh, g = W.g, set = B.set; g.fill(2); W.abyss = true;
    const zone = W.zone = new Uint8Array(GW * GH), fv = W.fvar = new Uint8Array(GW * GH);
    const floor = (x, y, z, st) => { if (x < 4 || y < 4 || x >= GW - 4 || y >= GH - 4) return; const i = y * GW + x; if (g[i] === 1 || g[i] === 5) return; g[i] = 0; zone[i] = z; fv[i] = st * 4 + (hxy(x, y) & 1) + 1; };
    const disc = (cx, cy, r, z, st) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const a = Math.atan2(y - cy, x - cx), k = 1 + 0.12 * Math.sin(a * 3 + cx) + 0.06 * Math.sin(a * 5 + cy); if (Math.hypot(x - cx, y - cy) <= r * k) floor(x, y, z, st); } };
    const rect = (x0, y0, x1, y1, z, st) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) floor(x, y, z, st); };
    const road = (p, w, z, st) => { for (let s = 0; s < p.length - 1; s++) { const [x0, y0] = p[s], [x1, y1] = p[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w / 2, z, st); } };
    // rivage, pont long, îlots des gardes
    disc(12, 32, 8, 1, 0); road([[12, 32], [26, 32], [38, 32]], 3.6, 1, 0);
    disc(26, 18, 5, 2, 1); road([[22, 32], [26, 18]], 3, 2, 1);
    disc(28, 48, 5.5, 2, 1); road([[26, 32], [28, 48]], 3, 2, 1);
    disc(44, 14, 5, 2, 1); disc(46, 50, 5, 2, 1); road([[40, 32], [44, 14]], 3, 2, 1); road([[40, 32], [46, 50]], 3, 2, 1);
    // grande place en ruine, colonnade et quatre tours
    const px0 = 48, px1 = 84, py0 = 20, py1 = 44; rect(px0, py0, px1, py1, 3, 1); rect(px0 + 12, py0 + 7, px1 - 12, py1 - 7, 3, 4);
    road([[38, 32], [47, 32]], 3.6, 1, 0);
    for (let x = px0 + 3; x <= px1 - 3; x += 5) { for (const y of [py0 + 1, py1 - 1]) set(x, y, 5); }
    for (let y = py0 + 5; y <= py1 - 5; y += 5) { set(px1 - 1, y, 5); if (Math.abs(y - 32) > 3) set(px0 + 1, y, 5); }
    for (const [tx, ty] of [[px0 + 2, py0 + 2], [px1 - 2, py0 + 2], [px0 + 2, py1 - 2], [px1 - 2, py1 - 2]]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(tx + dx, ty + dy, 5);
    const R = B.R; for (let t = 0, n = 0; t < 4000 && n < 40; t++) { const x = 6 + Math.floor(R() * (GW - 12)), y = 6 + Math.floor(R() * (GH - 12)); if (g[y * GW + x] !== 0 || (zone[y * GW + x] === 3 && x > px0 + 8 && x < px1 - 8)) continue; if (Math.hypot(x - 12, y - 32) < 5 || (x > px0 - 2 && x < px1 + 2 && y > py0 - 2 && y < py1 + 2)) continue; set(x, y, 3); n++; }
    W.pts = { start: B.px(10, 32), lair: B.px(66, 32), gate: B.px(47, 32), keepSeeds: [], shelters: [], cave: false, zoneCenter: [null, B.px(12, 32), B.px(36, 32), B.px(66, 32)] };
    W.spawns = [W.pts.start, B.px(10, 34), B.px(12, 30), B.px(9, 31)];
    W.pts.guards = [[26, 32, 'ab_guerrier'], [26, 18, 'ab_lanceur'], [28, 47, 'ab_chasseur'], [30, 32, 'ab_eclaireur'], [44, 14, 'ab_guerrier'], [46, 50, 'ab_lanceur'], [40, 32, 'ab_cuirasse'], [52, 24, 'ab_eclaireur'], [52, 40, 'ab_guerrier']];
  };

  // ---------- mission ----------
  WB.ROAD_ACTS.abysse_devoreur = function (G, R, W) {
    const S = WB.roadSave(); S.abyss = S.abyss || { dead: {}, cine: false };
    W.walkLos = function (x0, y0, x1, y1) { if (!W.los(x0, y0, x1, y1)) return false; const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 24); for (let i = 1; i < n; i++) { const t = i / n; if (W.codeAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) === 2) return false; } return true; };
    const A = R.dv = { guards: [], killed: 0, total: 0, boss: null, bossDead: false };
    const prevDeath = R.onFoeDeath;
    R.onFoeDeath = function (t, killer) {
      if (prevDeath) prevDeath(t, killer);
      if (t.road && t.road.sg) { A.killed++; const q = W.nearFloor(t.x, t.y, 8); G.addPickup({ kind: 'heart', x: q.x, y: q.y, noPick: G.t + 0.4 }); }
      if (t.road && t.road.cls === 'ab_devoreur') {
        A.bossDead = true; const q = W.nearFloor(t.x, t.y, 6); for (let i = 0; i < 3; i++) G.addPickup({ kind: 'heart', x: q.x + (i - 1) * 40, y: q.y + 24, noPick: G.t + 0.8 });
        for (const o of R.foes) if (o.alive && o.road.cls === 'ab_oeil') G.kill(o, null, 'boom');   // ses yeux disparaissent avec lui
      }
    };
    return [
      { txt: 'Traverse le territoire et élimine ses gardes', marks: () => A.guards.filter(f => f.alive), sub: () => 'Gardes éliminés : ' + A.killed + '/' + A.total,
        init() {
          K.banner(R, 'TERRITOIRE DU DÉVOREUR', 'Chapitre 2 : gravis les terrasses des ruines englouties');
          for (const [tx, ty, cls] of W.pts.guards) { const f = WB.roadSpawn(G, cls, tx * TS + TS / 2, ty * TS + TS / 2, { group: 'dg' + tx, alert: false, noSpawn: true }); f.road.sg = 1; f.road.oneHeart = true; A.guards.push(f); }
          A.total = A.guards.length;
        },
        upd() { return A.killed >= A.total; } },
      { txt: 'Affronte le Dévoreur', last: true, marks: () => A.boss && A.boss.alive ? [A.boss] : [W.pts.lair], sub: () => A.boss ? '' : 'Entre sur la grande place',
        init() { R.stormTo = 0.3; },
        upd() {
          if (!A.boss) { const ps = K.party(G); if (ps.some(p => dist(p, W.pts.lair) < 700)) {
            const f = WB.roadSpawn(G, 'ab_devoreur', W.pts.lair.x, W.pts.lair.y, { group: 'devoreur', alert: true, noSpawn: true }); f.road.st = 'spawn'; f.road.oneHeart = true; f.hover = true; f.road.tm = 1.4; f.road.sd = 1.4; A.boss = f;
            G.fx('ring', f.x, f.y, { r: 180, col: '#8af0ff', life: 0.7, w: 8 }); G.shake(8); snd('boom', 0.7); K.banner(R, 'DÉVOREUR', 'Il ne détient aucun fragment, mais il garde la place'); } }
          return A.bossDead;
        } }
    ];
  };
})(window.WB);
