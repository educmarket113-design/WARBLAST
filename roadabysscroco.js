'use strict';
// Road Game, niveau 3, Acte 6 : territoire du CROCODILE DES FOSSES (monstre 5, gardien du bas du trident de Poséidon).
// Fusion demandée : tête de baudroie noire au leurre cyan + corps de bête cuirassée à quatre pattes avec deux faux dorsales.
// Planche img/croco_sheet.png : 28 images de 224 px sous 5 angles. Capacités (NOUVELLES PROPOSITIONS) et valeurs : PROVISOIRES.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, TS = 64, K = WB.roadKit, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY;
  const { dist, hurt, steer, stop, face, setSt, cdReady, players } = H, snd = H.snd;
  const FW = 224, COLS = 10, KS = 1.45, GYF = 212, CXF = 112, U = 0.8;
  const F = { idle: 0, move: 4, spawn: 8, atk: 11, c1: 14, c2: 17, c3: 20, hurt: 23, big: 24, death: 25 };
  const VIEWS = [0, 38, 72, 135, 180];

  FP.ab_croco = { name: 'Crocodile des Fosses', hp: 1900, r: 62, speed: 270, aggro: 1600, dmg: 13, scale: 1, corpse: 2.2,
    atkReach: 215, atkWind: 0.35, atkT: 0.16, atkLunge: 760, atkMul: 1.25, atkCd: 1.1, atkArc: 1.1,
    c1Wind: 0.6, c1Air: 0.5, c1Lift: 95, c1R: 160, c1Mul: 1.9, c1Rec: 0.8, c1Cd: 8, c1Min: 120, c1Max: 760,
    c2Wind: 0.55, c2Dur: 0.9, c2R: 235, c2Hits: 3, c2Mul: 0.9, c2Rec: 0.8, c2Cd: 11, c2Max: 260,
    c3Wind: 0.9, c3R: 520, c3Mul: 0.5, c3Slow: 2.5, c3Rec: 0.6, c3Cd: 15, c3Min: 110,
    phase2: 0.5, phase2Cd: 0.75, phase2Spd: 1.12 };

  const img = new Image(); let started = false, imgOk = false; img.onload = () => { imgOk = true; };
  function ensure() { if (!started) { started = true; img.src = 'img/croco_sheet.png?v=20261207a'; } }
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
      if (R.st === 'spawn') fr = F.spawn + Math.min(2, Math.floor((1 - Math.max(0, R.tm || 0) / (R.sd || 1)) * 3));
      else if (R.pf != null) fr = R.pf;
      else if (R.bigT > 0) fr = F.big; else if (o.hurt) fr = F.hurt;
      else if (o.moving) fr = F.move + Math.floor(t * 13) % 4; else fr = F.idle + Math.floor(t * 3.4) % 4;
    }
    const col = fr % COLS, row = view * 3 + Math.floor(fr / COLS), lift = R.lift || 0;
    ctx.save();
    ctx.fillStyle = 'rgba(0,10,26,' + (0.42 - lift * 0.0015) + ')'; ctx.beginPath(); ctx.ellipse(0, 30, (150 - lift * 0.3) * 0.9, 32 - lift * 0.04, 0, 0, PI2); ctx.fill();
    ctx.imageSmoothingEnabled = false; ctx.save(); ctx.translate(0, -lift); ctx.scale(mir, 1);
    ctx.drawImage(img, col * FW, row * FW, FW, FW, -CXF * k, 30 - GYF * k, FW * k, FW * k); ctx.restore();
    if (o.corpse == null) {   // lueur du leurre et bulles : en continu, même à l'arrêt
      const gl = R.st === 'c3w' ? 0.6 + 0.4 * Math.sin(t * 30) : R.st === 'c3' ? 1 : 0.25 + 0.12 * Math.sin(t * 3), phi = VIEWS[view] * Math.PI / 180;
      const sx = Math.sin(phi) * 60 * U * k * mir, sy = 30 + (-146 + Math.cos(phi) * 60 * 0.3) * U * k - lift;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 100 * k * (0.7 + 0.5 * gl)); g.addColorStop(0, 'rgba(140,250,255,' + 0.6 * gl + ')'); g.addColorStop(1, 'rgba(60,200,230,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 100 * k * (0.7 + 0.5 * gl), 0, PI2); ctx.fill();
      for (let i = 0; i < 8; i++) { const u = (t * 0.45 + hh(i)) % 1, bx = (hh(i + 3) - 0.5) * 240 * k * 0.8, by = 20 - u * 170 * k * 0.8 - lift; ctx.globalAlpha = (1 - u) * 0.5; ctx.fillStyle = '#bff4ff'; ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 6, by, 1.5 + 2 * hh(i + 9), 0, PI2); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
  };

  // ---------- IA ----------
  const go = (f, st, dur) => { setSt(f, st, dur); f.road.tm = dur; f.road.sd = dur; };
  const cm = f => f.road.ph2 ? FP.ab_croco.phase2Cd : 1;
  AI.ab_croco = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world; f.hover = true;
    R.bigT = Math.max(0, (R.bigT || 0) - dt); if (R.lastHp != null && R.lastHp - f.hp > f.maxhp * 0.05) R.bigT = 0.4; R.lastHp = f.hp;
    if (!R.ph2 && f.hp < f.maxhp * P.phase2) { R.ph2 = true; G.fx('ring', f.x, f.y, { r: 190, col: '#7ae8f2', life: 0.5, w: 6 }); snd('el_reson', 0.5); }
    if (R.st === 'spawn') { if (R.tm == null) go(f, 'spawn', 1.4); stop(f); f.st.invuln = 0.3; R.tm -= dt; R.pf = null; if (R.tm <= 0) { setSt(f, 'idle'); R.cd.atk = 1; R.cd.c1 = 3; R.cd.c2 = 6; R.cd.c3 = 5; } return; }
    R.tel = null; if (!tg) { stop(f); R.pf = null; return; }
    const d = dist(f, tg), ux = (tg.x - f.x) / (d || 1), uy = (tg.y - f.y) / (d || 1);
    if (R.st !== 'c1' && R.st !== 'c2') { face(f, tg); R.fx = ux; R.fy = uy; }
    if (R.st === 'idle') {
      R.pf = null; R.lift = 0; f.speed = P.speed * (R.ph2 ? P.phase2Spd : 1);
      if (d > 200) steer(G, f, tg.x, tg.y, dt, 170); else if (d < 90) { f.want.x = -ux * 0.5; f.want.y = -uy * 0.5; } else stop(f);
      if (cdReady(f, 'c3') && d > P.c3Min) { go(f, 'c3w', P.c3Wind); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'c2') && d < P.c2Max) { go(f, 'c2w', P.c2Wind); snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'c1') && d > P.c1Min && d < P.c1Max) { go(f, 'c1w', P.c1Wind); R.tx = tg.x; R.ty = tg.y; snd('el_hcharge', 0.5); }
      else if (cdReady(f, 'atk') && d < P.atkReach - 40) { go(f, 'atkw', P.atkWind); snd('el_hcharge', 0.3); }
      return;
    }
    R.tm -= dt;
    // Faux : balayage frontal
    if (R.st === 'atkw') { stop(f); R.pf = F.atk; if (R.tm <= 0) { go(f, 'atk', P.atkT); R.hit = false; R.ld = { x: ux, y: uy }; } }
    else if (R.st === 'atk') {
      R.pf = F.atk + 1; f.vx = R.ld.x * P.atkLunge; f.vy = R.ld.y * P.atkLunge; f.want.x = R.ld.x; f.want.y = R.ld.y;
      if (!R.hit) for (const p of players(G)) { const q = dist(f, p), ang = Math.abs(Math.atan2((p.y - f.y) * R.ld.x - (p.x - f.x) * R.ld.y, (p.x - f.x) * R.ld.x + (p.y - f.y) * R.ld.y)); if (q < f.r + p.r + 120 && ang < P.atkArc) { R.hit = true; snd('hit', 0.6); G.shake(5); hurt(G, p, P.dmg * P.atkMul, f, { kb: { x: R.ld.x, y: R.ld.y, f: 360 } }); G.fx('burst', p.x, p.y, { col: '#9ae8f2', n: 9, life: 0.4 }); } }
      if (R.tm <= 0) { f.vx = f.vy = 0; go(f, 'atkr', 0.35); R.cd.atk = P.atkCd * cm(f); }
    } else if (R.st === 'atkr') { stop(f); R.pf = F.atk + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Bond vorace : accroupi, saut, morsure à l'atterrissage
    else if (R.st === 'c1w') { stop(f); R.pf = F.c1; R.tel = { kind: 'ring', x: R.tx, y: R.ty, r: P.c1R, a: 1 - R.tm / R.sd, col: '120,230,255' }; if (R.tm <= 0) { go(f, 'c1', P.c1Air); R.sx = f.x; R.sy = f.y; R.fx = (R.tx - f.x) / (dist(f, { x: R.tx, y: R.ty }) || 1); R.fy = (R.ty - f.y) / (dist(f, { x: R.tx, y: R.ty }) || 1); snd('el_shock', 0.5); } }
    else if (R.st === 'c1') {
      const u = 1 - Math.max(0, R.tm) / R.sd; R.pf = F.c1 + 1; R.lift = P.c1Lift * Math.sin(Math.PI * Math.min(1, u));
      f.vx = (R.tx - R.sx) / R.sd; f.vy = (R.ty - R.sy) / R.sd; f.want.x = 0; f.want.y = 0; f.st.invuln = 0.1; R.tel = { kind: 'ring', x: R.tx, y: R.ty, r: P.c1R, a: 1, col: '120,230,255' };
      if (R.tm <= 0) {
        f.vx = f.vy = 0; R.lift = 0; G.shake(10); snd('boom', 0.7); G.fx('ring', f.x, f.y, { r: P.c1R, col: '#cff8ff', life: 0.4, w: 8 }); G.fx('burst', f.x, f.y, { col: '#cfe8f0', n: 14, life: 0.5 });
        for (const p of players(G)) { const q = dist(f, p); if (q < P.c1R + p.r) hurt(G, p, P.dmg * P.c1Mul, f, { kb: { x: (p.x - f.x) / (q || 1), y: (p.y - f.y) / (q || 1), f: 420 } }); }
        go(f, 'c1r', P.c1Rec); R.cd.c1 = P.c1Cd * cm(f);
      }
    } else if (R.st === 'c1r') { stop(f); R.pf = F.c1 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Fouet de queue : tourbillon, trois passages
    else if (R.st === 'c2w') { stop(f); R.pf = F.c2; R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c2R, a: 1 - R.tm / R.sd, col: '255,150,90' }; if (R.tm <= 0) { go(f, 'c2', P.c2Dur); R.hn = 0; snd('el_thunder', 0.5); } }
    else if (R.st === 'c2') {
      stop(f); R.pf = F.c2 + 1; R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c2R, a: 1, col: '255,150,90' };
      const u = 1 - Math.max(0, R.tm) / R.sd; R.fx = Math.cos(u * 12); R.fy = Math.sin(u * 12);
      if (u >= (R.hn + 1) / (P.c2Hits + 1) - 0.1 && R.hn < P.c2Hits) { R.hn++; G.shake(4); snd('hit', 0.5); G.fx('ring', f.x, f.y, { r: P.c2R, col: '#ffd0a0', life: 0.25, w: 6 });
        for (const p of players(G)) { const q = dist(f, p); if (q < P.c2R + p.r) hurt(G, p, P.dmg * P.c2Mul, f, { kb: { x: (p.x - f.x) / (q || 1), y: (p.y - f.y) / (q || 1), f: 380 } }); } }
      if (R.tm <= 0) { go(f, 'c2r', P.c2Rec); R.cd.c2 = P.c2Cd * cm(f); }
    } else if (R.st === 'c2r') { stop(f); R.pf = F.c2 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // Leurre aveuglant : le leurre s'embrase, onde de lumière qui ralentit, puis bond immédiat
    else if (R.st === 'c3w') { stop(f); R.pf = F.c3; R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c3R, a: 1 - R.tm / R.sd, col: '120,240,255' }; if (R.tm <= 0) { go(f, 'c3', 0.5); R.did = false; } }
    else if (R.st === 'c3') {
      stop(f); R.pf = F.c3 + 1;
      if (!R.did) { R.did = true; snd('el_shock', 0.6); G.shake(6); G.fx('ring', f.x, f.y, { r: P.c3R, col: '#e6ffff', life: 0.5, w: 12 }); R.flash = 0.6;
        for (const p of players(G)) if (dist(f, p) < P.c3R + p.r) { hurt(G, p, P.dmg * P.c3Mul, f, {}); G.status(p, 'slow', P.c3Slow); } }
      if (R.tm <= 0) { go(f, 'c3r', P.c3Rec); R.cd.c3 = P.c3Cd * cm(f); R.cd.c1 = 0; }
    } else if (R.st === 'c3r') { stop(f); R.pf = F.c3 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    if (R.flash > 0) R.flash -= dt;
  };

  // ---------- télégraphes, fragment, barre de vie ----------
  function drawLow(ctx, x, y, time, big) {
    const s = big || 1, bob = Math.sin(time * 3) * 5;
    ctx.save(); ctx.translate(x, y + bob - 20); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 56 * s); g.addColorStop(0, 'rgba(255,230,140,.7)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 56 * s, 0, PI2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.scale(s, s); ctx.rotate(Math.sin(time * 1.5) * 0.08);
    ctx.fillStyle = '#f2c44a'; ctx.strokeStyle = '#6a4a08'; ctx.lineWidth = 2.5;
    ctx.fillRect(-5, -26, 10, 46); ctx.strokeRect(-5, -26, 10, 46);
    ctx.beginPath(); ctx.moveTo(-8, 20); ctx.lineTo(0, 38); ctx.lineTo(8, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -22, 12, 5, 0, 0, PI2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 4, 10, 4, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-2, -20, 2, 24); ctx.restore();
  }
  const prevTop = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) {
    if (prevTop) prevTop(ctx, G, time); const R = G.road; if (!R) return;
    if (R.frag3 && !R.frag3.taken) drawLow(ctx, R.frag3.x, R.frag3.y, time, 1.15);
    for (const f of R.foes) if (f.alive && f.road.cls === 'ab_croco' && f.road.tel) {
      const T = f.road.tel; ctx.save(); const a = Math.min(1, Math.max(0.45, T.a)), pr = 0.85 + 0.15 * Math.sin(time * 18);
      ctx.fillStyle = 'rgba(' + T.col + ',' + 0.2 * a + ')'; ctx.strokeStyle = 'rgba(' + T.col + ',' + (0.35 + 0.55 * a) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r, T.r * 0.62, 0, 0, PI2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r * a * pr, T.r * 0.62 * a * pr, 0, 0, PI2); ctx.stroke(); ctx.restore();
    }
  };
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || R.cin) return;
    const s = R.foes.find(o => o.alive && o.road.cls === 'ab_croco' && o.road.st !== 'spawn'); if (!s) return; const T = WB.ui.text;
    if (s.road.flash > 0) { ctx.save(); ctx.fillStyle = 'rgba(210,255,255,' + Math.min(0.55, s.road.flash) + ')'; ctx.fillRect(0, 0, W, H2); ctx.restore(); }
    const bw = Math.min(440, W * 0.5), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 3, y - 3, bw + 6, 20); ctx.fillStyle = '#0c1c28'; ctx.fillRect(x, y, bw, 14);
    const g = ctx.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#5ad0e0'); g.addColorStop(1, '#15506a'); ctx.fillStyle = g; ctx.fillRect(x, y, bw * r, 14);
    ctx.strokeStyle = s.road.ph2 ? '#ffd27a' : '#cfd8ee'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 20); ctx.restore();
    T('CROCODILE DES FOSSES', W / 2, y + 36, 13, '#d6f6fb', 'center', 3);
  };

  // ---------- carte : les fosses (arène en anneau autour d'un gouffre) ----------
  const hxy = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  WB.ROAD_MAP_THEME.abysse_croco = 'abyss';
  WB.ROAD_MAP_DIMS.abysse_croco = { w: 96, h: 64 };
  WB.ROAD_MAPS.abysse_croco = function (W, B) {
    const GW = W.gw, GH = W.gh, g = W.g, set = B.set; g.fill(2); W.abyss = true;
    const zone = W.zone = new Uint8Array(GW * GH), fv = W.fvar = new Uint8Array(GW * GH);
    const floor = (x, y, z, st) => { if (x < 4 || y < 4 || x >= GW - 4 || y >= GH - 4) return; const i = y * GW + x; if (g[i] === 1 || g[i] === 5) return; g[i] = 0; zone[i] = z; fv[i] = st * 4 + (hxy(x, y) & 1) + 1; };
    const disc = (cx, cy, r, z, st) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const a = Math.atan2(y - cy, x - cx), k = 1 + 0.1 * Math.sin(a * 3 + cx) + 0.05 * Math.sin(a * 5 + cy); if (Math.hypot(x - cx, y - cy) <= r * k) floor(x, y, z, st); } };
    const road = (p, w, z, st) => { for (let s = 0; s < p.length - 1; s++) { const [x0, y0] = p[s], [x1, y1] = p[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w / 2, z, st); } };
    disc(12, 32, 8, 1, 0); road([[12, 32], [24, 30], [36, 34], [50, 32], [58, 32]], 3.6, 1, 0);
    disc(26, 14, 5, 2, 1); road([[22, 31], [26, 14]], 3, 2, 1);
    disc(28, 50, 5.5, 2, 1); road([[26, 32], [28, 50]], 3, 2, 1);
    disc(42, 14, 5, 2, 1); road([[38, 33], [42, 14]], 3, 2, 1);
    disc(44, 51, 5, 2, 1); road([[40, 34], [44, 51]], 3, 2, 1);
    const cx = 72, cy = 32, ar = 18; disc(cx, cy, ar, 3, 4);
    for (let y = cy - ar - 4; y <= cy + ar + 4; y++) for (let x = cx - ar - 4; x <= cx + ar + 4; x++) {
      const d = Math.hypot(x - cx, y - cy), a = (Math.atan2(y - cy, x - cx) * 180 / Math.PI + 360) % 360;
      if (d > ar * 0.98 && d < ar * 0.98 + 2.2 && Math.abs(a - 180) > 22) { const i = y * GW + x; if (x > 3 && y > 3 && x < GW - 3 && y < GH - 3) g[i] = 1; }
      if (d < 5.5) { const i = y * GW + x; g[i] = 2; }   // gouffre central : on ne peut que le contourner
    }
    W.pts = { start: B.px(10, 32), lair: B.px(cx + 11, cy), gate: B.px(cx - ar - 1, cy), keepSeeds: [], shelters: [], cave: false, zoneCenter: [null, B.px(12, 32), B.px(32, 32), B.px(cx, cy)] };
    W.spawns = [W.pts.start, B.px(10, 34), B.px(12, 30), B.px(9, 31)];
    W.pts.guards = [[24, 30, 'ab_guerrier'], [26, 14, 'ab_lanceur'], [28, 49, 'ab_chasseur'], [32, 33, 'ab_eclaireur'], [42, 14, 'ab_guerrier'], [44, 50, 'ab_lanceur'], [40, 34, 'ab_cuirasse'], [50, 32, 'ab_eclaireur'], [54, 32, 'ab_guerrier']];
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
      if (t.road && t.road.cls === 'ab_croco') { A.bossDead = true; const q = W.nearFloor(t.x, t.y, 6); A.at = q; for (let i = 0; i < 3; i++) G.addPickup({ kind: 'heart', x: q.x + (i - 1) * 40, y: q.y + 24, noPick: G.t + 0.8 }); }
    };
    return [
      { txt: 'Traverse le territoire et élimine ses gardes', marks: () => A.guards.filter(f => f.alive), sub: () => 'Gardes éliminés : ' + A.killed + '/' + A.total,
        init() {
          K.banner(R, 'TERRITOIRE DU CROCODILE DES FOSSES', 'Acte 6 : suis la chaussée jusqu\'au gouffre');
          for (const [tx, ty, cls] of W.pts.guards) { const f = WB.roadSpawn(G, cls, tx * TS + TS / 2, ty * TS + TS / 2, { group: 'fg' + tx, alert: false, noSpawn: true }); f.road.sg = 1; f.road.oneHeart = true; A.guards.push(f); }
          A.total = A.guards.length;
        },
        upd() { return A.killed >= A.total; } },
      { txt: 'Affronte le Crocodile des Fosses', marks: () => A.boss && A.boss.alive ? [A.boss] : [W.pts.lair], sub: () => A.boss ? '' : 'Entre dans l\'anneau du gouffre',
        init() { R.stormTo = 0.3; },
        upd() {
          if (!A.boss) { const ps = K.party(G); if (ps.some(p => dist(p, W.pts.lair) < 780)) {
            const f = WB.roadSpawn(G, 'ab_croco', W.pts.lair.x, W.pts.lair.y, { group: 'croco', alert: true, noSpawn: true }); f.road.st = 'spawn'; f.road.oneHeart = true; f.hover = true; f.road.tm = 1.4; f.road.sd = 1.4; A.boss = f;
            G.fx('ring', f.x, f.y, { r: 200, col: '#7ae8f2', life: 0.7, w: 8 }); G.shake(10); snd('boom', 0.7); K.banner(R, 'CROCODILE DES FOSSES', 'Gardien du bas du trident de Poséidon'); } }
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
