'use strict';
// Road Game, niveau 3, Acte 2 : territoire du SERPENT DES PROFONDEURS (monstre 1, gardien de la tête du trident de Poséidon).
// Apparence : planche de sprites img/serpent_sheet.png (33 images de 240 px, dessinées par script d'après les deux références fournies).
// Capacités (NOUVELLES PROPOSITIONS, aucune n'existait dans les anciennes spécifications) et toutes les valeurs sont PROVISOIRES.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, TS = 64, K = WB.roadKit, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY;
  const { dist, hurt, steer, stop, face, setSt, cdReady, idle, players, rnd } = H, snd = H.snd;
  const FW = 240, KS = 0.72;   // taille d'une image de la planche, échelle d'affichage (monstre d'environ 125 px de haut)
  // numéros d'images : repos 0-3, déplacement 4-9, apparition 10-13, coup de tête 14-16, morsure 17-19, étreinte 20-22, surgissement 23-25, dégâts 26, coup puissant 27, mort 28-32
  const F = { idle: 0, move: 4, spawn: 10, atk: 14, c1: 17, c2: 20, c3: 23, hurt: 26, big: 27, death: 28 };

  FP.ab_serpent = { name: 'Serpent des Profondeurs', hp: 900, r: 40, speed: 150, aggro: 1500, dmg: 10, scale: 1, corpse: 1.7,
    atkReach: 200, atkWind: 0.55, atkCd: 1.6,
    c1Wind: 0.9, c1Dash: 1500, c1T: 0.24, c1Rec: 0.7, c1Cd: 7, c1Mul: 1.7, c1Min: 240, c1Max: 600, poison: 3, poisonTick: 0.5, poisonDmg: 3,
    c2Wind: 1.0, c2R: 250, c2Pull: 0.55, c2Squeeze: 150, c2Rec: 0.8, c2Cd: 9, c2Mul: 1.5, c2Slow: 2.2,
    c3Dive: 0.55, c3Sub: 1.5, c3Speed: 380, c3Freeze: 0.7, c3R: 170, c3Erupt: 0.35, c3Rec: 1.4, c3Cd: 12, c3Mul: 1.9,
    phase2: 0.5, phase2Cd: 0.7 };
  WB.ABYSS_CLS2 = ['ab_serpent'];

  const img = new Image(); let imgOk = false; img.onload = () => { imgOk = true; }; img.src = 'img/serpent_sheet.png?v=20261206a';

  // ---------- corps ----------
  BD.ab_serpent = function (ctx, o) {
    if (!imgOk) return;
    const R = (o.R) || {}, k = KS; let fr;
    if (o.corpse != null) fr = F.death + Math.min(4, Math.floor(o.corpse * 5));
    else if (R.st === 'spawn') fr = F.spawn + Math.min(3, Math.floor((1 - Math.max(0, R.tm || 0) / (R.sd || 1)) * 4));
    else if (R.pf != null) fr = R.pf;
    else if (R.bigT > 0) fr = F.big;
    else if (o.hurt) fr = F.hurt;
    else if (o.moving) fr = F.move + Math.floor(o.t * 9) % 6;
    else fr = F.idle + Math.floor(o.t * 4) % 4;
    ctx.save();
    if (R.st !== 'c3s' && R.st !== 'c3f') { ctx.fillStyle = 'rgba(0,10,26,.42)'; ctx.beginPath(); ctx.ellipse(0, 20, 62, 17, 0, 0, PI2); ctx.fill(); }
    ctx.imageSmoothingEnabled = false; ctx.scale(o.dir, 1);
    const bob = (R.st === 'idle' && !o.moving) ? Math.sin(o.t * 3) * 1.2 : 0;
    ctx.drawImage(img, fr * FW, 0, FW, FW, -120 * k, 20 - 216 * k + bob, FW * k, FW * k);
    ctx.restore();
  };

  // ---------- IA et capacités ----------
  const go = (f, st, dur) => { setSt(f, st, dur); f.road.tm = dur; f.road.sd = dur; };
  const cm = f => f.road.ph2 ? FP.ab_serpent.phase2Cd : 1;
  function addDot(G, p, owner, P) {
    const R = G.road; R.dots = R.dots || []; const d = R.dots.find(x => x.t === p);
    if (d) { d.left = P.poison; return; }
    R.dots.push({ t: p, left: P.poison, tick: P.poisonTick, owner: owner, P: P });
  }
  AI.ab_serpent = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world;
    R.bigT = Math.max(0, (R.bigT || 0) - dt); if (R.lastHp != null && R.lastHp - f.hp > f.maxhp * 0.06) R.bigT = 0.4; R.lastHp = f.hp;
    if (!R.ph2 && f.hp < f.maxhp * P.phase2) { R.ph2 = true; G.fx('ring', f.x, f.y, { r: 120, col: '#ff6a8a', life: 0.5, w: 6 }); snd('el_reson', 0.5); }
    if (R.st === 'spawn') { if (!R.tm && R.tm !== 0) go(f, 'spawn', 1.3); stop(f); f.st.invuln = 0.3; R.tm -= dt; R.pf = null; if (R.tm <= 0) { setSt(f, 'idle'); R.pf = null; R.cd.c1 = 2; R.cd.c2 = 4; R.cd.c3 = 6; R.cd.atk = 1; } return; }
    const hid = R.st === 'c3s' || R.st === 'c3f'; if (hid) f.st.invuln = Math.max(f.st.invuln || 0, 0.25);
    R.tel = null;
    if (!tg) { stop(f); R.pf = null; return; }
    face(f, tg); const d = dist(f, tg), ux = (tg.x - f.x) / (d || 1), uy = (tg.y - f.y) / (d || 1);
    if (R.st === 'idle') {
      R.pf = null; f.speed = P.speed * (R.ph2 ? 1.15 : 1);
      if (d > 230) steer(G, f, tg.x, tg.y, dt, 200); else if (d < 140) { f.want.x = -ux; f.want.y = -uy; } else stop(f);
      if (cdReady(f, 'c2') && d < P.c2R - 10) { go(f, 'c2w', P.c2Wind); snd('el_hcharge', 0.4); }
      else if (cdReady(f, 'c1') && d > P.c1Min && d < P.c1Max && (W.walkLos || W.los).call(W, f.x, f.y, tg.x, tg.y)) { go(f, 'c1w', P.c1Wind); R.dir = { x: ux, y: uy }; snd('el_hcharge', 0.4); }
      else if (cdReady(f, 'c3') && d > 130) { go(f, 'c3d', P.c3Dive); snd('wtr', 0.5); }
      else if (cdReady(f, 'atk') && d < P.atkReach - 20) { go(f, 'atkw', P.atkWind); snd('el_hcharge', 0.3); }
      return;
    }
    R.tm -= dt;
    // coup de tête
    if (R.st === 'atkw') { stop(f); R.pf = F.atk; if (R.tm <= 0) { go(f, 'atk', 0.22); R.hit = false; } }
    else if (R.st === 'atk') {
      stop(f); R.pf = F.atk + 1; if (!R.hit) { R.hit = true; snd('hit', 0.5); G.shake(3); for (const p of players(G)) { const q = dist(f, p); if (q < P.atkReach + p.r && Math.cos(Math.atan2(p.y - f.y, p.x - f.x) - Math.atan2(f.face.y, f.face.x)) > 0.45) hurt(G, p, P.dmg, f, { kb: { x: (p.x - f.x) / (q || 1), y: (p.y - f.y) / (q || 1), f: 260 } }); } G.fx('ring', f.x + f.face.x * 110, f.y + f.face.y * 110 - 10, { r: 70, col: '#ffd0d8', life: 0.25, w: 4 }); }
      if (R.tm <= 0) { go(f, 'atkr', 0.5); R.cd.atk = P.atkCd * cm(f); }
    } else if (R.st === 'atkr') { stop(f); R.pf = F.atk + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // C1 : Morsure plongeante
    else if (R.st === 'c1w') {
      stop(f); R.pf = F.c1; if (R.tm > 0.3) R.dir = { x: ux, y: uy };
      R.tel = { kind: 'line', x: f.x, y: f.y, dx: R.dir.x, dy: R.dir.y, len: P.c1Dash * P.c1T + 130, w: 74, a: 1 - R.tm / R.sd, lock: R.tm <= 0.3 };
      if (R.tm <= 0) { go(f, 'c1', P.c1T); R.hit = false; snd('wtr', 0.6); }
    } else if (R.st === 'c1') {
      R.pf = F.c1 + 1; const dr = R.dir; f.vx = dr.x * P.c1Dash; f.vy = dr.y * P.c1Dash; f.want.x = dr.x; f.want.y = dr.y; f.face.x = dr.x; f.face.y = dr.y; R.hitT = 0.1;
      if (!R.hit) for (const p of players(G)) if (dist(f, p) < f.r + p.r + 85) { R.hit = true; hurt(G, p, P.dmg * P.c1Mul, f, { kb: { x: dr.x, y: dr.y, f: 300 } }); addDot(G, p, f, P); G.fx('burst', p.x, p.y, { col: '#9dff6a', n: 10, life: 0.4 }); }
      if (R.tm <= 0 || W.solidAt(f.x + dr.x * (f.r + 14), f.y + dr.y * (f.r + 14)) || W.codeAt(f.x + dr.x * 70, f.y + dr.y * 70) === 2) { f.vx = f.vy = 0; go(f, 'c1r', P.c1Rec); R.cd.c1 = P.c1Cd * cm(f); }
    } else if (R.st === 'c1r') { stop(f); R.pf = F.c1 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // C2 : Étreinte des anneaux
    else if (R.st === 'c2w') {
      stop(f); R.pf = F.c2; R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c2R, a: 1 - R.tm / R.sd, col: '255,110,150' };
      if (R.tm <= 0) { go(f, 'c2', P.c2Pull); R.pt = 0; snd('el_shock', 0.5); }
    } else if (R.st === 'c2') {
      stop(f); R.pf = F.c2 + 1; R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c2R * (R.tm / R.sd * 0.4 + 0.6), a: 1, col: '255,110,150' }; R.pt -= dt;
      if (R.pt <= 0) { R.pt = 0.07; for (const p of players(G)) { const q = dist(f, p); if (q < P.c2R && q > 70) G.knock(p, (f.x - p.x) / q, (f.y - p.y) / q, 300); } }
      if (R.tm <= 0) {
        for (const p of players(G)) if (dist(f, p) < P.c2Squeeze + p.r) { hurt(G, p, P.dmg * P.c2Mul, f, { stun: 0.3 }); G.status(p, 'slow', P.c2Slow); }
        G.shake(6); snd('el_shock', 0.7); G.fx('ring', f.x, f.y, { r: P.c2Squeeze, col: '#ff6a8a', life: 0.35, w: 7 }); go(f, 'c2r', P.c2Rec); R.cd.c2 = P.c2Cd * cm(f);
      }
    } else if (R.st === 'c2r') { stop(f); R.pf = F.c2 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
    // C3 : Surgissement des profondeurs
    else if (R.st === 'c3d') { stop(f); R.pf = F.c3; if (R.tm <= 0) { go(f, 'c3s', P.c3Sub); G.fx('ring', f.x, f.y, { r: 90, col: '#9fe8ff', life: 0.4, w: 5 }); snd('wtr', 0.5); } }
    else if (R.st === 'c3s') {
      R.pf = F.c3 + 1; f.speed = P.c3Speed; steer(G, f, tg.x, tg.y, dt, 20); R.bub = (R.bub || 0) - dt; if (R.bub <= 0) { R.bub = 0.12; G.fx('burst', f.x, f.y, { col: '#cfeeff', n: 3, life: 0.4 }); }
      R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c3R, a: 0.25, col: '255,200,120' };
      if (R.tm <= 0) go(f, 'c3f', P.c3Freeze);
    } else if (R.st === 'c3f') { stop(f); R.pf = F.c3 + 1; R.tel = { kind: 'ring', x: f.x, y: f.y, r: P.c3R, a: 1 - R.tm / R.sd * 0.5, col: '255,90,90' }; if (R.tm <= 0) { go(f, 'c3e', P.c3Erupt); R.hit = false; } }
    else if (R.st === 'c3e') {
      stop(f); R.pf = F.c3 + 2; f.st.invuln = 0;
      if (!R.hit) { R.hit = true; G.shake(9); snd('boom', 0.7); G.fx('ring', f.x, f.y, { r: P.c3R, col: '#9fe8ff', life: 0.45, w: 8 }); G.fx('burst', f.x, f.y, { col: '#cfeeff', n: 22, life: 0.6 });
        for (const p of players(G)) { const q = dist(f, p); if (q < P.c3R + p.r) hurt(G, p, P.dmg * P.c3Mul, f, { kb: { x: (p.x - f.x) / (q || 1), y: (p.y - f.y) / (q || 1), f: 520 }, stun: 0.5 }); } }
      if (R.tm <= 0) { go(f, 'c3r', P.c3Rec); R.cd.c3 = P.c3Cd * cm(f); }
    } else if (R.st === 'c3r') { stop(f); R.pf = F.c2 + 2; if (R.tm <= 0) setSt(f, 'idle'); }
  };

  // poison : dégâts répétés, ils ne s'empilent pas (la durée est simplement relancée)
  const prevEnts = WB.roadEntsUpdate;
  WB.roadEntsUpdate = function (G, dt) {
    prevEnts(G, dt); const R = G.road, L = R.dots; if (!L) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const d = L[i]; if (!d.t.alive) { L.splice(i, 1); continue; }
      d.left -= dt; d.tick -= dt; if (d.tick <= 0) { d.tick = d.P.poisonTick; hurt(G, d.t, d.P.poisonDmg, d.owner); G.fx('burst', d.t.x, d.t.y, { col: '#9dff6a', n: 3, life: 0.3 }); }
      if (d.left <= 0) L.splice(i, 1);
    }
  };

  // ---------- rendu des télégraphes, du fragment ----------
  function drawTel(ctx, f, time) {
    const T = f.road.tel; if (!T) return; ctx.save();
    if (T.kind === 'line') {
      const a = Math.min(1, 0.55 + T.a * 0.45) * (T.lock ? (0.7 + 0.3 * Math.sin(time * 40)) : 0.8), nx = -T.dy, ny = T.dx, w = T.w / 2;
      ctx.fillStyle = 'rgba(' + (T.lock ? '255,70,70' : '255,150,90') + ',' + 0.4 * a + ')'; ctx.strokeStyle = 'rgba(255,230,200,' + 0.8 * a + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(T.x + nx * w, T.y + ny * w); ctx.lineTo(T.x + nx * w + T.dx * T.len, T.y + ny * w + T.dy * T.len); ctx.lineTo(T.x - nx * w + T.dx * T.len, T.y - ny * w + T.dy * T.len); ctx.lineTo(T.x - nx * w, T.y - ny * w); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      const a = Math.min(1, Math.max(0.45, T.a)), pr = 0.85 + 0.15 * Math.sin(time * 18);
      ctx.fillStyle = 'rgba(' + T.col + ',' + 0.24 * a + ')'; ctx.strokeStyle = 'rgba(' + T.col + ',' + (0.35 + 0.55 * a) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r, T.r * 0.62, 0, 0, PI2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r * a * pr, T.r * 0.62 * a * pr, 0, 0, PI2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawTrident(ctx, x, y, time, big) {
    const s = big || 1, bob = Math.sin(time * 3) * 5;
    ctx.save(); ctx.translate(x, y + bob - 20); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 56 * s); g.addColorStop(0, 'rgba(255,230,140,.7)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 56 * s, 0, PI2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.scale(s, s); ctx.rotate(Math.sin(time * 1.5) * 0.08);
    ctx.fillStyle = '#f2c44a'; ctx.strokeStyle = '#6a4a08'; ctx.lineWidth = 2.5;
    for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(dx - 4, 6); ctx.lineTo(dx, dx === 0 ? -34 : -26); ctx.lineTo(dx + 4, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-18, 6); ctx.quadraticCurveTo(0, 20, 18, 6); ctx.lineTo(18, 12); ctx.quadraticCurveTo(0, 28, -18, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(-3, 14, 6, 14); ctx.strokeRect(-3, 14, 6, 14);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-1, -28, 2, 16);
    ctx.restore();
  }
  WB.abyssDrawTrident = drawTrident;
  const prevTop = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) {
    if (prevTop) prevTop(ctx, G, time); const R = G.road; if (!R) return;
    for (const f of R.foes) if (f.alive && f.road.cls === 'ab_serpent') drawTel(ctx, f, time);
    if (R.frag && !R.frag.taken) drawTrident(ctx, R.frag.x, R.frag.y, time, 1.15);
  };

  // ---------- barre de vie du monstre ----------
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || R.cin) return;
    const s = R.foes.find(o => o.alive && o.road.cls === 'ab_serpent' && o.road.st !== 'spawn'); if (!s) return; const U = WB.ui, T = U.text;
    const bw = Math.min(440, W * 0.5), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 3, y - 3, bw + 6, 20); ctx.fillStyle = '#3a0a24'; ctx.fillRect(x, y, bw, 14);
    const g = ctx.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#ff7a8a'); g.addColorStop(1, '#a01c3c'); ctx.fillStyle = g; ctx.fillRect(x, y, bw * r, 14);
    ctx.strokeStyle = s.road.ph2 ? '#ffd27a' : '#cfd8ee'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 20); ctx.restore();
    T('SERPENT DES PROFONDEURS', W / 2, y + 36, 13, '#ffd6dc', 'center', 3);
  };

  // ---------- carte : la tanière ----------
  const hxy = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  WB.ROAD_MAP_THEME.abysse_serpent = 'abyss';
  WB.ROAD_MAP_DIMS.abysse_serpent = { w: 92, h: 64 };
  WB.ROAD_MAPS.abysse_serpent = function (W, B) {
    const GW = W.gw, GH = W.gh, g = W.g, set = B.set;
    g.fill(2); W.abyss = true;
    const zone = W.zone = new Uint8Array(GW * GH), fv = W.fvar = new Uint8Array(GW * GH);
    const floor = (x, y, z, st) => { if (x < 4 || y < 4 || x >= GW - 4 || y >= GH - 4) return; const i = y * GW + x; if (g[i] === 1 || g[i] === 5) return; g[i] = 0; zone[i] = z; fv[i] = st * 4 + (hxy(x, y) & 1) + 1; };
    const disc = (cx, cy, r, z, st) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const a = Math.atan2(y - cy, x - cx), k = 1 + 0.13 * Math.sin(a * 3 + cx) + 0.07 * Math.sin(a * 5 + cy); if (Math.hypot(x - cx, y - cy) <= r * k) floor(x, y, z, st); } };
    const road = (p, w, z, st) => { for (let s = 0; s < p.length - 1; s++) { const [x0, y0] = p[s], [x1, y1] = p[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w / 2, z, st); } };
    // 1 : rivage d'arrivée, 2 : îlots des gardes et chaussée, 3 : île de la tanière
    disc(13, 32, 8.5, 1, 0);
    road([[13, 32], [26, 36], [36, 28], [46, 34], [55, 30], [64, 32]], 4.2, 1, 0);
    disc(30, 46, 5.5, 2, 1); road([[26, 36], [30, 46]], 3, 2, 1);
    disc(38, 14, 6.5, 2, 1); road([[36, 28], [38, 14]], 3, 2, 1);
    disc(50, 50, 5, 2, 1); road([[46, 34], [50, 50]], 3, 2, 1);
    disc(24, 18, 4.5, 2, 1); road([[13, 32], [24, 18]], 3, 2, 1);
    const cx = 71, cy = 32;
    disc(cx, cy, 16, 3, 1); disc(cx + 3, cy, 5.5, 3, 4);
    // couronne de rochers autour de la tanière, avec une brèche à l'ouest
    for (let a = 0; a < 360; a += 5) { const r = 15.4, ang = a * Math.PI / 180; if (Math.abs(a - 180) < 24) continue; const x = Math.round(cx + Math.cos(ang) * r), y = Math.round(cy + Math.sin(ang) * r * 0.97); if (g[y * GW + x] === 0) set(x, y, 5); }
    for (let a = 0; a < 360; a += 40) { const ang = (a + 15) * Math.PI / 180, x = Math.round(cx + Math.cos(ang) * 10), y = Math.round(cy + Math.sin(ang) * 10); if (g[y * GW + x] === 0) set(x, y, 3); }
    // coraux épars sur les îlots
    const R = B.R; for (let t = 0, n = 0; t < 4000 && n < 46; t++) { const x = 6 + Math.floor(R() * (GW - 12)), y = 6 + Math.floor(R() * (GH - 12)); if (g[y * GW + x] !== 0 || zone[y * GW + x] === 3 && Math.hypot(x - cx, y - cy) < 8) continue; if (Math.hypot(x - 13, y - 32) < 5) continue; set(x, y, 3); n++; }
    W.pts = { start: B.px(10, 32), lair: B.px(cx + 2, cy), gate: B.px(cx - 14, cy), keepSeeds: [], shelters: [], cave: false, zoneCenter: [null, B.px(13, 32), B.px(38, 30), B.px(cx, cy)] };
    W.spawns = [W.pts.start, B.px(10, 34), B.px(12, 30), B.px(9, 31)];
    W.pts.guards = [[26, 36, 'ab_guerrier'], [29, 45, 'ab_lanceur'], [32, 46, 'ab_guerrier'], [38, 13, 'ab_chasseur'], [40, 16, 'ab_guerrier'], [36, 28, 'ab_cuirasse'], [46, 34, 'ab_eclaireur'], [50, 50, 'ab_lanceur'], [24, 18, 'ab_eclaireur'], [55, 30, 'ab_guerrier']];
  };

  // ---------- mission ----------
  WB.ROAD_ACTS.abysse_serpent = function (G, R, W) {
    const S = WB.roadSave(); S.abyss = S.abyss || { dead: {}, cine: false }; S.abyss.trident = S.abyss.trident || { head: false, mid: false, low: false };
    W.walkLos = function (x0, y0, x1, y1) { if (!W.los(x0, y0, x1, y1)) return false; const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 24); for (let i = 1; i < n; i++) { const t = i / n; if (W.codeAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) === 2) return false; } return true; };
    const A = R.sp = { guards: [], killed: 0, total: 0, boss: null, bossDead: false };
    const prevDeath = R.onFoeDeath;
    R.onFoeDeath = function (t, killer) {
      if (prevDeath) prevDeath(t, killer);
      if (t.road && t.road.sg) { A.killed++; const q = W.nearFloor(t.x, t.y, 8); G.addPickup({ kind: 'heart', x: q.x, y: q.y, noPick: G.t + 0.4 }); }
      if (t.road && t.road.cls === 'ab_serpent') {
        A.bossDead = true; const q = W.nearFloor(t.x, t.y, 6); A.at = q;
        for (let i = 0; i < 2; i++) G.addPickup({ kind: 'heart', x: q.x + (i ? 36 : -36), y: q.y + 24, noPick: G.t + 0.8 });
      }
    };
    return [
      { txt: 'Traverse le territoire et élimine ses gardes', marks: () => A.guards.filter(f => f.alive), sub: () => 'Gardes éliminés : ' + A.killed + '/' + A.total,
        init() {
          K.banner(R, 'TERRITOIRE DU SERPENT', 'Acte 2 : traverse les îlots jusqu\'à la tanière');
          for (const [tx, ty, cls] of W.pts.guards) { const f = WB.roadSpawn(G, cls, tx * TS + TS / 2, ty * TS + TS / 2, { group: 'sg' + tx, alert: false, noSpawn: true }); f.road.sg = 1; f.road.oneHeart = true; A.guards.push(f); }
          A.total = A.guards.length;
        },
        upd() { return A.killed >= A.total; } },
      { txt: 'Affronte le Serpent des Profondeurs', marks: () => A.boss && A.boss.alive ? [A.boss] : [W.pts.lair], sub: () => A.boss ? '' : 'Entre dans la tanière',
        init() { R.stormTo = 0.3; },
        upd() {
          if (!A.boss) { const ps = K.party(G); if (ps.some(p => dist(p, W.pts.lair) < 620)) {
            const f = WB.roadSpawn(G, 'ab_serpent', W.pts.lair.x, W.pts.lair.y, { group: 'serpent', alert: true, noSpawn: true }); f.road.st = 'spawn'; f.road.oneHeart = true; f.road.tm = 1.3; f.road.sd = 1.3; A.boss = f;
            G.fx('ring', f.x, f.y, { r: 160, col: '#9fe8ff', life: 0.7, w: 8 }); G.shake(8); snd('boom', 0.7); K.banner(R, 'SERPENT DES PROFONDEURS', 'Gardien de la tête du trident de Poséidon'); } }
          return A.bossDead;
        } },
      { txt: 'Récupère la tête du trident de Poséidon', last: true, marks: () => R.frag && !R.frag.taken ? [R.frag] : [],
        init() {
          const T = S.abyss.trident, at = A.at || W.pts.lair;
          if (T.head) { R.frag = { x: at.x, y: at.y, taken: true }; K.banner(R, 'FRAGMENT DÉJÀ POSSÉDÉ', 'Tu détiens déjà la tête du trident'); }
          else { R.frag = { x: at.x, y: at.y, taken: false }; G.sfx('levelup'); }
        },
        upd(G, R, dt) {
          const F2 = R.frag; if (F2.taken) return true;
          for (const p of K.party(G)) if (dist(p, F2) < 60) { F2.taken = true; S.abyss.trident.head = true; try { WB.ui.commit(); } catch (e) {} G.sfx('heal'); G.fx('ring', F2.x, F2.y, { r: 90, col: '#ffe08a', life: 0.6, w: 6 }); K.banner(R, 'TÊTE DU TRIDENT OBTENUE', 'Fragment 1 sur 3 : Serpent des Profondeurs'); return true; }
          return false;
        } }
    ];
  };
})(window.WB);
