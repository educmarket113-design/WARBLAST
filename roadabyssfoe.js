'use strict';
// Road Game, niveau 3, Acte 1 : les habitants de la Cité engloutie (5 classes hostiles, civils non-combattants).
// Les valeurs de vie et de dégâts sont PROVISOIRES : elles partent de celles des sbires existants (soldat 150 PV, archer 110, gardien blindé 680)
// et seront ajustées après les essais de jeu. Les points de vie sont ensuite multipliés par WB.roadScale et par 1,6 (règle commune aux sbires).
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, TS = 64, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY, D = WB.ROAD_DRAW;
  const { ball, mitt, foot, glow } = D, { dist, hurt, steer, stop, face, setSt, cdReady, idle, players, rnd } = H;
  const snd = H.snd;

  FP.ab_guerrier = { name: 'Guerrier des profondeurs', hp: 360, r: 25, scale: 1.28, speed: 204, aggro: 600, dmg: 16, wind: 0.36, reach: 62, rec: 0.5, cd: 0.35 };
  FP.ab_lanceur = { name: 'Lanceur des marées', hp: 280, r: 23, scale: 1.28, speed: 164, aggro: 680, dmg: 15, charge: 0.7, cd: 1.5, keepMin: 250, keepMax: 420, orb: 520 };
  FP.ab_eclaireur = { name: 'Éclaireur abyssal', hp: 260, r: 22, scale: 1.28, speed: 262, aggro: 760, dmg: 14, wind: 0.3, dash: 700, dashT: 0.26, rec: 0.55, cd: 2.2, orbit: 200, dodgeCd: 2.6 };
  FP.ab_cuirasse = { name: 'Gardien cuirassé', hp: 1050, r: 34, scale: 1.32, speed: 110, aggro: 600, dmg: 24, wind: 0.55, reach: 108, cd: 2.4, frontCut: 0.7, shareCut: 0.25, shareR: 190, scale: 1.15 };
  FP.ab_chasseur = { name: 'Chasseur des abysses', hp: 330, r: 24, scale: 1.28, speed: 176, aggro: 720, dmg: 17, charge: 0.85, cd: 2.8, keepMin: 270, keepMax: 470, harp: 700, slow: 1.6 };
  WB.ABYSS_CLS = ['ab_guerrier', 'ab_lanceur', 'ab_eclaireur', 'ab_cuirasse', 'ab_chasseur'];

  // ---------- projectiles (eau et harpon) ----------
  function shoot(G, f, type, tx, ty, spd, dmg, life, r) {
    const vx = tx - f.x, vy = ty - f.y, l = Math.hypot(vx, vy) || 1;
    G.road.ents.push({ type: type, x: f.x + vx / l * 26, y: f.y + vy / l * 26, vx: vx / l * spd, vy: vy / l * spd, t: 0, life: life, r: r, dmg: dmg, owner: f, trail: [], dead: false });
  }
  const prevEnts = WB.roadEntsUpdate;
  WB.roadEntsUpdate = function (G, dt) {
    prevEnts(G, dt); const R = G.road, E = R.ents;
    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i]; if (e.type !== 'aqua' && e.type !== 'harp') continue;
      e.x += e.vx * dt; e.y += e.vy * dt; e.trail.push({ x: e.x, y: e.y }); if (e.trail.length > 8) e.trail.shift();
      let end = G.world.solidAt(e.x, e.y) || e.t > e.life;
      if (!end) for (const p of players(G)) if (dist(e, p) < e.r + p.r) {
        const l = Math.hypot(e.vx, e.vy) || 1;
        hurt(G, p, e.dmg, e.owner, { kb: { x: e.vx / l, y: e.vy / l, f: e.type === 'harp' ? -120 : 200 } });
        if (e.type === 'harp') G.status(p, 'slow', FP.ab_chasseur.slow);
        G.fx('ring', e.x, e.y, { r: 34, col: '#9fe8ff', life: 0.3, w: 3 }); end = true; break;
      }
      if (end) { G.fx('burst', e.x, e.y, { col: e.type === 'harp' ? '#f0d9a0' : '#7fd8ff', n: 8, life: 0.35 }); snd('wtr', 0.25); E.splice(i, 1); }
    }
  };
  function drawEnts(ctx, G, time) {
    for (const e of G.road.ents) {
      if (e.type === 'aqua') { ctx.save(); for (let k = 0; k < e.trail.length; k++) { const q = e.trail[k]; ctx.fillStyle = 'rgba(120,210,255,' + (k / e.trail.length * 0.35) + ')'; ctx.beginPath(); ctx.arc(q.x, q.y, e.r * (0.4 + k / e.trail.length * 0.5), 0, PI2); ctx.fill(); }
        ctx.translate(e.x, e.y); ctx.fillStyle = '#7fe0ff'; ctx.strokeStyle = '#1c6a9a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, PI2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-e.r * 0.3, -e.r * 0.3, e.r * 0.3, 0, PI2); ctx.fill(); ctx.restore(); }
      else if (e.type === 'harp') { const a = Math.atan2(e.vy, e.vx); ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a); ctx.strokeStyle = 'rgba(240,225,170,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(0, 0); ctx.stroke(); ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(18, 0); ctx.stroke(); ctx.fillStyle = '#e8eef0'; ctx.strokeStyle = '#38505a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(32, 0); ctx.lineTo(14, 6); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    }
  }
  const prevHands = WB.drawHands;
  WB.drawHands = function (ctx, G, time) { if (prevHands) prevHands(ctx, G, time); if (G.road && G.world && G.world.theme === 'abyss') { drawEnts(ctx, G, time); if (WB.abyssDrawTop) WB.abyssDrawTop(ctx, G, time); } };

  // ---------- IA ----------
  AI.ab_guerrier = function (G, f, tg, dt, P) {   // mêlée directe et agressive, encerclement avec les autres combattants proches
    const R = f.road;
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg); face(f, tg), eng = P.reach + 4;
    if (R.st === 'idle') { if (d > eng) { if (d > 190) { const fp = flankPt(G, f, tg, 150); steer(G, f, fp.x, fp.y, dt, 20); } else steer(G, f, tg.x, tg.y, dt, P.reach * 0.8); } else { stop(f); if (cdReady(f, 'atk')) { setSt(f, 'wind', P.wind); R.wt = P.wind; R.atkDir = { x: f.face.x, y: f.face.y }; snd('el_hcharge', 0.2); } } }
    else if (R.st === 'wind') { stop(f); R.anim = 1 - R.wt / P.wind; R.wt -= dt; if (R.wt <= 0) { const dir = R.atkDir; snd('hit', 0.4); G.fx('burst', f.x + dir.x * 40, f.y + dir.y * 40, { col: '#9fe8ff', n: 8, life: 0.3 }); R.hitT = 0.25; for (const p of players(G)) { const dx = p.x - f.x, dy = p.y - f.y, dd = Math.hypot(dx, dy); if (dd < P.reach + p.r && (dx * dir.x + dy * dir.y) / (dd || 1) > 0.2) hurt(G, p, P.dmg, f, { kb: { x: dir.x, y: dir.y, f: 220 } }); } setSt(f, 'rec', P.rec); R.rt = P.rec; } }
    else if (R.st === 'rec') { stop(f); R.rt -= dt; if (R.rt <= 0) { setSt(f, 'idle'); R.cd.atk = P.cd; } }
  };
  var eng;
  function flankPt(G, f, tg, rad) {
    const mates = G.road.foes.filter(o => o.alive && o.road.cls === 'ab_guerrier' && dist(o, tg) < 800).sort((a, b) => a.id - b.id);
    const n = Math.max(1, mates.length), i = Math.max(0, mates.indexOf(f)), a = (i / n) * PI2 + G.t * 0.2, q = G.world.nearFloor(tg.x + Math.cos(a) * rad, tg.y + Math.sin(a) * rad, 2);
    return (G.world.los(f.x, f.y, q.x, q.y) && G.world.los(tg.x, tg.y, q.x, q.y)) ? q : tg;
  }
  // tireurs : gardent la distance ; trop approchés, ils se replient en diagonale (se repositionnent)
  function ranged(G, f, tg, dt, P, throwFn, windS) {
    const R = f.road;
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg), los = G.world.los(f.x, f.y, tg.x, tg.y); face(f, tg); R.sp0 = R.sp0 || f.speed;
    if (R.st === 'idle') {
      f.speed = R.sp0;
      if (!los) steer(G, f, tg.x, tg.y, dt, 40);
      else if (d > P.keepMax) steer(G, f, tg.x, tg.y, dt, P.keepMax * 0.85);
      else if (d < P.keepMin) { f.speed = R.sp0 * 1.3; const vx = f.x - tg.x, vy = f.y - tg.y, l = Math.hypot(vx, vy) || 1, s = R.bias; let wx = vx / l + (-vy / l) * s * 0.6, wy = vy / l + (vx / l) * s * 0.6; const q = G.world.nearFloor(f.x + wx * 120, f.y + wy * 120, 1); if (!G.world.pass(Math.floor((f.x + wx * 40) / TS), Math.floor((f.y + wy * 40) / TS))) { R.bias = -R.bias; wx = -wx; wy = -wy; } const l2 = Math.hypot(wx, wy) || 1; f.want.x = wx / l2; f.want.y = wy / l2; }
      else { stop(f); if (cdReady(f, 'atk')) { setSt(f, 'wind', windS); R.wt = windS; snd('el_hcharge2', 0.2); } }
    } else if (R.st === 'wind') {
      stop(f); R.anim = 1 - R.wt / windS; R.wt -= dt; if (R.wt > 0.2) R.aim = { x: tg.x, y: tg.y };
      if (R.wt <= 0) { const a = R.aim || tg, L = H.lead(tg, 0.15); throwFn(G, f, L.x || a.x, L.y || a.y, P); R.hitT = 0.25; setSt(f, 'rec', 0.45); R.rt = 0.45; R.cd.atk = P.cd * rnd(0.85, 1.25); R.aim = null; }
    } else if (R.st === 'rec') { stop(f); R.rt -= dt; if (R.rt <= 0) setSt(f, 'idle'); }
  }
  AI.ab_lanceur = function (G, f, tg, dt, P) { ranged(G, f, tg, dt, P, (G, f, x, y, P) => { shoot(G, f, 'aqua', x, y, P.orb, P.dmg, 1.7, 12); snd('b_wtr', 0.3); }, P.charge); };
  AI.ab_chasseur = function (G, f, tg, dt, P) { ranged(G, f, tg, dt, P, (G, f, x, y, P) => { shoot(G, f, 'harp', x, y, P.harp, P.dmg, 1.5, 11); snd('throw', 0.4); }, P.charge); };

  AI.ab_eclaireur = function (G, f, tg, dt, P) {   // rapide : tourne autour du joueur, esquive quand il est touché, fonce par surprise
    const R = f.road;
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg); face(f, tg);
    if (R.st === 'idle') {
      if (f.hurtT > 0.05 && cdReady(f, 'dodge')) { R.cd.dodge = P.dodgeCd; const dx = tg.x - f.x, dy = tg.y - f.y, l = Math.hypot(dx, dy) || 1; f.kx = -dy / l * R.bias * 560; f.ky = dx / l * R.bias * 560; G.fx('ring', f.x, f.y, { r: 30, col: '#bfe8ff', life: 0.3, w: 3 }); snd('el_tp', 0.15); R.bias = -R.bias; }
      R.ang = (R.ang == null ? Math.atan2(f.y - tg.y, f.x - tg.x) : R.ang) + R.bias * dt * 1.5;
      const q = G.world.nearFloor(tg.x + Math.cos(R.ang) * P.orbit, tg.y + Math.sin(R.ang) * P.orbit, 2); steer(G, f, q.x, q.y, dt, 14);
      if (cdReady(f, 'atk') && d < 360 && G.world.los(f.x, f.y, tg.x, tg.y)) { setSt(f, 'wind', P.wind); R.wt = P.wind; snd('el_hcharge', 0.15); }
    } else if (R.st === 'wind') { stop(f); R.anim = 1 - R.wt / P.wind; R.wt -= dt; const dx = tg.x - f.x, dy = tg.y - f.y, l = Math.hypot(dx, dy) || 1; R.cdir = { x: dx / l, y: dy / l }; if (R.wt <= 0) { setSt(f, 'dash', P.dashT); R.ct = P.dashT; R.chit = false; snd('wtr', 0.3); } }
    else if (R.st === 'dash') {
      R.ct -= dt; const dir = R.cdir; f.vx = dir.x * P.dash; f.vy = dir.y * P.dash; f.want.x = dir.x; f.want.y = dir.y; f.face.x = dir.x; f.face.y = dir.y; R.hitT = 0.1;
      if (!R.chit) for (const p of players(G)) if (dist(f, p) < f.r + p.r + 12) { R.chit = true; hurt(G, p, P.dmg, f, { kb: { x: dir.x, y: dir.y, f: 240 } }); G.fx('burst', p.x, p.y, { col: '#cfeeff', n: 8, life: 0.3 }); }
      if (R.ct <= 0 || G.world.solidAt(f.x + dir.x * (f.r + 10), f.y + dir.y * (f.r + 10))) { f.vx = f.vy = 0; setSt(f, 'rec', P.rec); R.rt = P.rec; R.cd.atk = P.cd * rnd(0.85, 1.2); }
    } else if (R.st === 'rec') { stop(f); R.rt -= dt; if (R.rt <= 0) { setSt(f, 'idle'); R.ang = null; } }
  };

  AI.ab_cuirasse = function (G, f, tg, dt, P) {   // avance, bouclier tourné vers le joueur, se place devant ses alliés tireurs
    const R = f.road;
    if (!tg) { idle(G, f, dt); return; }
    face(f, tg); const d = dist(f, tg);
    if (R.st === 'idle') {
      let ally = null, bd = 520; for (const o of G.road.foes) if (o.alive && (o.road.cls === 'ab_lanceur' || o.road.cls === 'ab_chasseur') && dist(o, f) < bd) { bd = dist(o, f); ally = o; }
      if (ally && dist(ally, tg) > 150) { const dx = tg.x - ally.x, dy = tg.y - ally.y, l = Math.hypot(dx, dy) || 1, q = G.world.nearFloor(ally.x + dx / l * 130, ally.y + dy / l * 130, 2); if (dist(f, q) > 40) steer(G, f, q.x, q.y, dt, 30); else if (d > P.reach) steer(G, f, tg.x, tg.y, dt, P.reach * 0.8); else stop(f); }
      else if (d > P.reach * 0.8) steer(G, f, tg.x, tg.y, dt, P.reach * 0.7); else stop(f);
      if (d < P.reach && cdReady(f, 'bash')) { setSt(f, 'wind', P.wind); R.wt = P.wind; R.cd.bash = P.cd; snd('el_metal', 0.3); }
    } else if (R.st === 'wind') { stop(f); R.anim = 1 - R.wt / P.wind; R.wt -= dt; if (R.wt <= 0) { snd('el_shock', 0.4); G.shake(3); R.hitT = 0.3; G.fx('ring', f.x + f.face.x * 50, f.y + f.face.y * 50, { r: P.reach, col: '#9ad8ff', life: 0.3, w: 5 }); for (const p of players(G)) { const dx = p.x - f.x, dy = p.y - f.y, dd = Math.hypot(dx, dy); if (dd < P.reach + p.r && (dx * f.face.x + dy * f.face.y) / (dd || 1) > 0.2) hurt(G, p, P.dmg, f, { kb: { x: f.face.x, y: f.face.y, f: 360 } }); } setSt(f, 'idle'); } }
  };
  const prevShield = WB.shieldFilter;
  WB.shieldFilter = function (t, amt, src, ab, opt) {
    const G = WB.G;
    if (G && G.road && t.road && G.world && G.world.abyss) {
      if (t.road.cls === 'ab_cuirasse') {
        const sx = src ? src.x : G.player.x, sy = src ? src.y : G.player.y, dx = sx - t.x, dy = sy - t.y, l = Math.hypot(dx, dy) || 1;
        if ((dx * t.face.x + dy * t.face.y) / l > 0.5 && !(opt && opt.dot)) { amt *= 1 - FP.ab_cuirasse.frontCut; t.road.spark = 0.25; snd('el_metal', 0.3); G.fx('burst', t.x + t.face.x * 30, t.y + t.face.y * 30, { col: '#bfe9ff', n: 4, life: 0.25 }); }
      } else if (!WB.isBoss(t.road.cls)) {
        for (const g of G.road.foes) if (g.alive && g !== t && g.road.cls === 'ab_cuirasse' && dist(g, t) < FP.ab_cuirasse.shareR) { amt *= 1 - FP.ab_cuirasse.shareCut; t.road.shielded = 0.2; break; }
      }
    }
    return prevShield ? prevShield(t, amt, src, ab, opt) : amt;
  };

  // ---------- corps (anatomie ronde WARBLAST : corps rond, mains et pieds rattachés) ----------
  function eye(ctx, d, y, c) { ctx.fillStyle = '#071018'; ctx.beginPath(); ctx.ellipse(d * 2, y, 8, 5, 0, 0, PI2); ctx.fill(); ctx.fillStyle = c; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * 2 + s * 3.2, y, 1.7, 2.6, 0, 0, PI2); ctx.fill(); } }
  function feet(ctx, o, fx, fy, rx, ry, col) { const s = Math.sin(o.walk), mv = o.moving ? 1 : 0; foot(ctx, -fx, fy + (mv ? Math.max(0, s) * -3 : 0), rx, ry, col, '#071018', null); foot(ctx, fx, fy + (mv ? Math.max(0, -s) * -3 : 0), rx, ry, col, '#071018', null); }
  BD.ab_guerrier = function (ctx, o) {   // corps teal, casque en conque, lame crantée en dent de requin
    const d = o.dir, wind = o.anim, act = o.act > 0 ? 1 : 0, bob = o.moving ? Math.abs(Math.sin(o.walk)) * -2 : Math.sin(o.t * 2.2) * 0.8;
    feet(ctx, o, 8, 14, 7, 5, '#2a6070');
    ctx.save(); ctx.translate(0, -3 + bob); ctx.scale(1 + wind * 0.04, 1 - wind * 0.05 + act * 0.05);
    ball(ctx, 16, 15, '#6fe0d0', '#1f8a8a', '#071018', 3);
    ctx.fillStyle = '#e8c9a0'; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, -9, 14, 9, 0, Math.PI, PI2); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#a07a50'; ctx.lineWidth = 1.4; for (const x of [-8, -3, 3, 8]) { ctx.beginPath(); ctx.moveTo(x, -9); ctx.lineTo(x * 1.2, -17); ctx.stroke(); }
    eye(ctx, d, -3, '#fff3a0'); ctx.fillStyle = '#2a7a8a'; ctx.beginPath(); ctx.moveTo(-3, -17); ctx.lineTo(0, -26); ctx.lineTo(4, -17); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    mitt(ctx, -d * 17, Math.sin(o.walk) * 2 * (o.moving ? 1 : 0), 6, '#6fe0d0', '#071018', -d, null);
    const hx = d * (17 + act * 9), hy = -2 - wind * 14 + act * 16; ctx.save(); ctx.translate(hx, hy); ctx.rotate(d * (0.5 - wind * 1.1 + act * 1.6));
    ctx.fillStyle = '#e8eef0'; ctx.strokeStyle = '#38505a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(d * 30, -6); for (let k = 0; k < 4; k++) { ctx.lineTo(d * (28 - k * 6), -1 + (k & 1) * 2); } ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    mitt(ctx, hx, hy, 7, '#6fe0d0', '#071018', d, null);
  };
  BD.ab_lanceur = function (ctx, o) {   // petit corps violet, chapeau de méduse, orbe d'eau qui grossit pendant la charge
    const d = o.dir, w = o.anim, bob = o.moving ? Math.abs(Math.sin(o.walk)) * -2 : Math.sin(o.t * 2.6) * 0.8;
    feet(ctx, o, 6, 13, 5.5, 4, '#4a3a8a');
    ctx.save(); ctx.translate(0, -4 + bob); ball(ctx, 13, 13, '#b9a4ff', '#5a4ab0', '#071018', 3); eye(ctx, d, 0, '#aef');
    ctx.fillStyle = 'rgba(190,230,255,.85)'; ctx.strokeStyle = '#2a4a8a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -12, 16, 10, 0, Math.PI, PI2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,230,255,.8)'; ctx.lineWidth = 2; for (const x of [-10, -4, 3, 9]) { ctx.beginPath(); ctx.moveTo(x, -12); ctx.quadraticCurveTo(x + Math.sin(o.t * 4 + x) * 3, -8, x, -4); ctx.stroke(); } ctx.restore();
    mitt(ctx, -d * 14, Math.sin(o.walk) * 2 * (o.moving ? 1 : 0), 5.5, '#b9a4ff', '#071018', -d, null);
    const hx = d * 15, hy = -6 - w * 16; mitt(ctx, hx, hy, 6.5, '#b9a4ff', '#071018', d, null);
    if (w > 0.05 || o.act > 0) { const r = 4 + w * 8; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, hx, hy - r - 4, r * 2.2, 'rgba(120,210,255,A)', 0.5); ctx.restore(); ctx.fillStyle = '#7fe0ff'; ctx.strokeStyle = '#1c6a9a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy - r - 4, r, 0, PI2); ctx.fill(); ctx.stroke(); }
  };
  BD.ab_eclaireur = function (ctx, o) {   // mince, vert-jaune, nageoire dorsale, deux lames d'arête
    const d = o.dir, w = o.anim, dash = o.st === 'dash';
    if (dash) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#b8f070'; ctx.beginPath(); ctx.ellipse(-d * 22, -2, 24, 8, 0, 0, PI2); ctx.fill(); ctx.restore(); }
    feet(ctx, o, 6, 12, 5, 3.6, '#5a8a2a');
    ctx.save(); ctx.translate(d * (dash ? 6 : 0) + (o.moving ? 0 : 0), -4 + (o.moving ? Math.abs(Math.sin(o.walk)) * -2 : 0)); ctx.scale(1 + w * 0.06, 1 - w * 0.08);
    ctx.fillStyle = '#e0a838'; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-d * 4, -10); ctx.quadraticCurveTo(-d * 14, -26, -d * 18, -14); ctx.quadraticCurveTo(-d * 10, -10, -d * 8, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ball(ctx, 12, 13, '#d4f07a', '#6aa02a', '#071018', 3); eye(ctx, d, -2, '#ff6a4a'); ctx.restore();
    for (const s of [-1, 1]) { const hx = d * 14 * (s > 0 ? 1 : -0.9), hy = (s > 0 ? -2 - w * 8 : 2) + (dash && s > 0 ? 0 : 0); ctx.save(); ctx.translate(hx, hy); ctx.rotate(d * (s > 0 ? -0.3 + w * -0.6 + (o.act > 0 ? 1.2 : 0) : 0.4)); ctx.fillStyle = '#f2f6f0'; ctx.strokeStyle = '#38505a'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(d * 20, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); mitt(ctx, hx, hy, 5, '#d4f07a', '#071018', d, null); }
  };
  BD.ab_cuirasse = function (ctx, o) {   // gros corps gris-bleu, plastron de carapace, grand bouclier de tortue tourné vers le joueur, masse
    const d = o.dir, w = o.anim, act = o.act > 0 ? 1 : 0, bob = o.moving ? Math.abs(Math.sin(o.walk)) * -1.5 : Math.sin(o.t * 1.8) * 0.6;
    feet(ctx, o, 10, 17, 9, 6, '#3a4a5a');
    ctx.save(); ctx.translate(0, -3 + bob); ball(ctx, 19, 18, '#9db4c8', '#4a6078', '#071018', 3.4);
    ctx.fillStyle = '#566a7e'; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, 6, 15, 8, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a4a5a'; ctx.beginPath(); ctx.ellipse(0, -12, 15, 9, 0, Math.PI, PI2); ctx.fill(); ctx.stroke(); eye(ctx, d, -5, '#ffd27a'); ctx.restore();
    mitt(ctx, -d * 21, 2, 7, '#9db4c8', '#071018', -d, null);
    ctx.save(); ctx.translate(d * (22 + act * 4), -2); ctx.fillStyle = '#6a8a62'; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(0, 0, 13, 24, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#2a4a32'; ctx.lineWidth = 1.8; for (const y of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(-9, y); ctx.lineTo(9, y); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 22); ctx.stroke();
    if (o.spark > 0) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 24, 0, 0, PI2); ctx.fill(); }
    mitt(ctx, d * 2, 0, 6, '#9db4c8', '#071018', d, null); ctx.restore();
    if (w > 0.1 || act) { ctx.save(); ctx.translate(d * 12, -20 - w * 12 + act * 22); ctx.rotate(d * (-0.5 + act * 1.8)); ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(d * 22, 0); ctx.stroke(); ctx.fillStyle = '#8aa0b0'; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(d * 26, 0, 7, 0, PI2); ctx.fill(); ctx.stroke(); ctx.restore(); }
  };
  BD.ab_chasseur = function (ctx, o) {   // corail-orange, casque hérissé, harpon brandi puis lancé
    const d = o.dir, w = o.anim, act = o.act > 0 ? 1 : 0, bob = o.moving ? Math.abs(Math.sin(o.walk)) * -2 : Math.sin(o.t * 2.4) * 0.8;
    feet(ctx, o, 7, 13, 6, 4.4, '#8a3a2a');
    ctx.save(); ctx.translate(0, -3 + bob); ball(ctx, 14, 14, '#ff9a6a', '#c04a2a', '#071018', 3); eye(ctx, d, -2, '#fff');
    ctx.fillStyle = '#5a3a2a'; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 5 - 3, -11); ctx.lineTo(k * 6, -22 + Math.abs(k) * 2); ctx.lineTo(k * 5 + 3, -11); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore();
    mitt(ctx, -d * 15, Math.sin(o.walk) * 2 * (o.moving ? 1 : 0), 5.5, '#ff9a6a', '#071018', -d, null);
    const hx = d * 14, hy = -8 - w * 14 + act * 8; ctx.save(); ctx.translate(hx, hy); ctx.rotate(d * (-0.2 - w * 0.9 + act * 0.7));
    ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-d * 20, 0); ctx.lineTo(d * 34, 0); ctx.stroke();
    ctx.fillStyle = '#e8eef0'; ctx.strokeStyle = '#38505a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d * 30, -6); ctx.lineTo(d * 48, 0); ctx.lineTo(d * 30, 6); ctx.lineTo(d * 34, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    mitt(ctx, hx, hy, 6.5, '#ff9a6a', '#071018', d, null);
  };
  BD.ab_commandant = function (ctx, o) {   // personnage de cinématique : cuirassé à grande cape et crête, trident
    const d = o.dir, bob = o.moving ? Math.abs(Math.sin(o.walk)) * -1.5 : Math.sin(o.t * 1.8) * 0.6;
    ctx.save(); ctx.fillStyle = '#5a1a3a'; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-14, -12); ctx.quadraticCurveTo(-d * 34, 6 + Math.sin(o.t * 3) * 2, -d * 26, 26); ctx.lineTo(0, 22); ctx.lineTo(14, -12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    BD.ab_cuirasse(ctx, Object.assign({}, o, { anim: 0, act: 0, spark: 0 }));
    ctx.save(); ctx.translate(0, -18 + bob); ctx.fillStyle = '#e0b83a'; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-6, -12); ctx.lineTo(0, -4); ctx.lineTo(6, -12); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(-d * 26, 0); ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -34); ctx.stroke(); ctx.strokeStyle = '#d8e4ea'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, -26); ctx.lineTo(-8, -38); ctx.moveTo(0, -30); ctx.lineTo(0, -44); ctx.moveTo(8, -26); ctx.lineTo(8, -38); ctx.moveTo(-8, -28); ctx.lineTo(8, -28); ctx.stroke(); ctx.restore();
  };
  BD.ab_civil = function (ctx, o) {   // habitant pacifique : petit, doux, sans arme, avec une sacoche
    const d = o.dir, p = o.pal || ['#f0d9a8', '#c4a060'], bob = o.moving ? Math.abs(Math.sin(o.walk)) * -2.4 : Math.sin(o.t * 2) * 0.7;
    feet(ctx, o, 5, 11, 4.6, 3.4, p[1]); ctx.save(); ctx.translate(0, -3 + bob);
    ctx.fillStyle = p[1]; ctx.strokeStyle = '#071018'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-d * 10, -2); ctx.lineTo(-d * 20, -8); ctx.lineTo(-d * 18, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ball(ctx, 11, 11, p[0], p[1], '#071018', 2.6); ctx.fillStyle = '#071018'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(d * 2 + s * 3.4, -2, 1.7, 0, PI2); ctx.fill(); } ctx.strokeStyle = '#071018'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(d * 2, 2, 3, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-d * 4 - 4, 3, 9, 7); ctx.restore();
    mitt(ctx, d * 12, 0 + Math.sin(o.walk) * 2 * (o.moving ? 1 : 0), 4.4, p[0], '#071018', d, null); mitt(ctx, -d * 12, 0, 4.4, p[0], '#071018', -d, null);
  };
  WB.abyssDrawBody = function (ctx, cls, x, y, o, sc) {   // pour les personnages hors combattants (civils, cinématique)
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(x, y + 18 * sc, 20 * sc, 7 * sc, 0, 0, PI2); ctx.fill(); ctx.translate(x, y); ctx.scale(sc, sc); BD[cls](ctx, Object.assign({ dir: 1, walk: 0, anim: 0, act: 0, t: 0, moving: false, spark: 0, st: 'idle', glow: 0 }, o)); ctx.restore();
  };
})(window.WB);
