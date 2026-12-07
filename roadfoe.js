'use strict';
// Road Game : sbires du Seigneur de la Foudre, Gardien des Tempêtes, Seigneur de la Foudre (logique, IA, attaques)
window.WB = window.WB || {};
(function (WB) {
  const TAU = Math.PI * 2, TS = 64;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const snd = (n, v) => { const G = WB.G; if (G) G.sfx(n, v); };
  WB.BOSS_CLS = { gardien: 1, seigneur: 1, blizzard: 1, zero: 1 }; WB.isBoss = c => !!WB.BOSS_CLS[c];

  // ---------- paramètres réglables ----------
  const FP = WB.FOE = {
    crate: { name: 'Barricade', hp: 70, r: 24, speed: 0 },
    soldier: { name: 'Soldat électrique', hp: 150, r: 19, speed: 206, aggro: 600, dmg: 16, wind: 0.34, reach: 60, rec: 0.48, cd: 0.32 },
    archer:  { name: 'Archer de foudre', hp: 110, r: 18, speed: 168, aggro: 680, dmg: 19, charge: 0.78, cd: 1.3, keepMin: 240, keepMax: 420, bolt: 720 },
    brute:   { name: 'Brute du tonnerre', hp: 580, r: 29, speed: 126, aggro: 560, dmg: 38, wind: 0.85, rec: 1.05, slamR: 160, slamT: 0.45, cd: 1.8 },
    mage:    { name: 'Mage des tempêtes', hp: 190, r: 20, speed: 136, aggro: 720, dmg: 13, cd: 2.8, warn: 1.1, zoneR: 100, zoneLife: 2.8, keepMin: 270, keepMax: 450 },
    guard:   { name: 'Gardien blindé', hp: 680, r: 27, speed: 96, aggro: 560, dmg: 22, frontCut: 0.78, shareCut: 0.3, shareR: 170, counterCd: 1.9, counterR: 120 },
    gardien: { name: 'Le Gardien des Tempêtes', hp: 4000, r: 40, speed: 178, dmg: 32, swing: 0.46, swingR: 124, chargeWind: 0.9, chargeSpeed: 860, chargeMax: 1.0, chargeR: 130, chargeDmg: 42, chargeCd: 3.8, stun: 0.75 },
    gen: { name: 'Générateur', hp: 240, r: 30, speed: 0 },
    npc: { name: 'Prisonnier', hp: 260, r: 20, speed: 158 },
    seigneur: { name: 'Le Seigneur de la Foudre', hp: 6000, r: 46, speed: 172, a1: { wind: 0.62, lock: 0.3, dmg: 36, w: 46, len: 1100, cd: 2.4 }, a2: { n: 11, warn: 0.92, gap: 0.2, r: 78, dmg: 30, cd: 7 }, a3: { wind: 0.55, speed: 460, dmg: 12, root: 0.8, cd: 6.5 }, a4: { wind: 0.8, R: 380, t: 0.5, dmg: 42, cd: 5 }, a5: { prep: 2.5, lock: 1.6, R: 190, dmg: 78, cd: 18 } }
  };
  // vie proportionnelle au nombre de joueurs (la coop ne rend pas les ennemis trop faciles, la solo reste faisable)
  WB.roadScale = function (G) { const n = Math.max(1, G.road ? G.road.party : 1); return 1 + 0.55 * (n - 1); };

  // ---------- création ----------
  WB.roadSpawn = function (G, cls, x, y, o) {
    o = o || {}; const P = FP[cls], R = G.road, sc = (o.ally ? 1 : WB.roadScale(G)) * (o.hpMul || 1), boss = WB.isBoss(cls);
    const tier = o.tier || 1, big = cls === 'gardien' ? 1 + 0.22 * (tier - 1) : 1;
    const hp = Math.round(P.hp * (cls === 'crate' ? 1 : sc) * ((boss || cls === 'crate' || cls === 'gen' || cls === 'npc') ? 1 : 1.6) * (o.elite ? 1.9 : 1) * (cls === 'gardien' ? 1 + 0.6 * (tier - 1) : 1));
    const f = G.mkFighter({ kind: boss ? 'boss' : 'minion', name: P.name, spec: null, team: o.ally ? 0 : 'S', level: 3, maxhp: hp, r: P.r * big, scale: P.scale ? P.scale : cls === 'gardien' ? 1.7 * big : cls === 'seigneur' ? 2.1 : cls === 'brute' ? 1.25 : cls === 'guard' ? 1.15 : cls === 'gen' ? 1.3 : cls === 'crate' ? 1.15 : (o.elite ? 1.18 : 1), speed: P.speed, nslots: 0 });
    if (cls === 'crate') f.noAim = true;
    f.x = x; f.y = y; f.home = { x: x, y: y }; f.road = { cls: cls, st: 'spawn', t: 0, cd: {}, alert: !!o.alert, patrol: o.patrol || null, pi: 0, tier: tier, group: o.group || null, elite: !!o.elite, dmgMul: o.elite ? 1.3 : 1, aimT: 0, path: null, pathT: 0, bias: Math.random() < 0.5 ? 1 : -1, big: big };
    if (boss) WB.resInit(f, (cls === 'gardien' || cls === 'blizzard' || P.mini) ? 'mini' : 'boss');
    f.st.invuln = 0; f.road.spawnT = o.noSpawn ? 0 : (boss ? 1.6 : 0.9); if (o.noSpawn) f.road.st = 'idle';
    f.speed = P.speed * (o.speedMul || 1); G.F.push(f); (o.ally ? R.allies : R.foes).push(f);
    if (!o.noSpawn) { R.ents.push({ type: 'spark', x: x, y: y, t: 0, life: 0.9 }); G.later(0.05, function () { snd('el_thunder', 0.35); }); }
    return f;
  };
  WB.roadFoesAlive = function (G, filter) { return G.road.foes.filter(f => f.alive && (!filter || filter(f))); };

  // ---------- aides ----------
  function players(G) { return G.F.filter(p => p.alive && p.team === 0 && (p.kind === 'player' || p.kind === 'bot' || (p.road && (p.road.cls === 'npc' || (p.road.comp && !p.road.ko))))); }
  function nearestPlayer(G, f, maxD) { let b = null, bd = maxD || 1e9; for (const p of players(G)) { const d = dist(f, p); if (d < bd && !(p.st.invis > 0 && d > 80)) { bd = d; b = p; } } return b; }
  function hurt(G, t, amt, f, o) {
    o = o || {}; if (!t.alive) return; if (f && f.road && f.road.dmgMul) amt *= f.road.dmgMul;
    G.damage(t, amt / (f && f.kind === 'minion' ? 0.5 : f && f.kind === 'boss' ? 0.7 : 1), f || null, 'road', { noShield: !!o.noShield });
    if (o.kb && t.alive) G.knock(t, o.kb.x, o.kb.y, o.kb.f);
    if (o.root && t.alive) G.status(t, 'root', o.root);
    if (o.stun && t.alive) G.status(t, 'stun', o.stun);
  }
  WB.roadHurt = hurt;
  function steer(G, f, tx, ty, dt, stop) {
    const W = G.world, R = f.road, d = Math.hypot(tx - f.x, ty - f.y);
    if (d <= (stop || 8)) { f.want.x = f.want.y = 0; return d; }
    let gx = tx, gy = ty;
    if (!(f.hover ? W.los : (W.walkLos || W.los)).call(W, f.x, f.y, tx, ty) && d > 90) {
      R.pathT -= dt; if (!R.path || R.pathT <= 0) { R.path = W.path(f.x, f.y, tx, ty); R.pi = 0; R.pathT = 0.6; }
      while (R.path && R.pi < R.path.length - 1 && Math.hypot(R.path[R.pi].x - f.x, R.path[R.pi].y - f.y) < 40) R.pi++;
      if (R.path && R.path[R.pi]) { gx = R.path[R.pi].x; gy = R.path[R.pi].y; }
    } else R.path = null;
    const vx = gx - f.x, vy = gy - f.y, l = Math.hypot(vx, vy) || 1; f.want.x = vx / l; f.want.y = vy / l; return d;
  }
  function face(f, t) { const vx = t.x - f.x, vy = t.y - f.y, l = Math.hypot(vx, vy) || 1; f.face.x = vx / l; f.face.y = vy / l; }
  function stop(f) { f.want.x = f.want.y = 0; }
  function setSt(f, st, t) { f.road.st = st; f.road.t = t || 0; }
  function cdReady(f, k) { return (f.road.cd[k] || 0) <= 0; }
  // position où sera la cible dans t secondes (les boss visent devant le joueur qui court)
  function lead(tg, t) { return { x: tg.x + (tg.vx || 0) * t, y: tg.y + (tg.vy || 0) * t }; }
  // les boss choisissent leur cible : plus proche, mais ils préfèrent un joueur affaibli ou celui qui vient de les frapper
  function bossTarget(G, f, cur) {
    const R = f.road; R.btT = (R.btT || 0) - 0.016; if (R.btT > 0 && cur && cur.alive) return cur;
    R.btT = 0.5; let best = cur, bs = cur ? dist(f, cur) * (0.65 + 0.35 * cur.hp / cur.maxhp) : 1e9;
    for (const p of players(G)) { if (p.st.invis > 0 && dist(f, p) > 80) continue; let sc = dist(f, p) * (0.65 + 0.35 * p.hp / p.maxhp); if (p === R.lastHitBy) sc *= 0.8; if (sc < bs * 0.8) { bs = sc; best = p; } }
    return best;
  }

  // ---------- IA ----------
  WB.roadAI = function (f, dt) {
    const G = WB.G, R = f.road; if (!G.started || !f.alive) { stop(f); return; }
    for (const k in R.cd) R.cd[k] -= dt;
    if (f.res) WB.resTick(f, dt);
    R.t += dt; f.road.anim = Math.max(0, (R.anim || 0) - dt * 3);
    if (R.spawnT > 0) { R.spawnT -= dt; stop(f); f.st.invuln = 0.1; if (R.spawnT <= 0) R.st = 'idle'; return; }
    if (G.road.freeze) { stop(f); return; }
    const P = FP[R.cls];
    if (R.cls === 'npc' || R.cls === 'gen' || R.cls === 'crate' || R.comp) { AI[R.cls](G, f, null, dt, P); return; }
    let tg = R.target; if (!tg || !tg.alive || tg.team !== 0 || (R.look = (R.look || 0) - dt) <= 0) { R.look = 0.3; tg = R.target = nearestPlayer(G, f, R.alert ? 1100 : P.aggro || 600); if (tg && !G.world.los(f.x, f.y, tg.x, tg.y) && dist(f, tg) > 260 && !R.alert) tg = R.target = null; }
    if (f.hurtT > 0.35) R.alert = true;
    if (tg && WB.isBoss(R.cls)) tg = R.target = bossTarget(G, f, tg);
    if (tg && !R.alert) { R.alert = true; if (R.group) for (const o of G.road.foes) if (o.alive && o.road.group === R.group) o.road.alert = true; }
    const fn = AI[R.cls]; if (fn) fn(G, f, tg, dt, P);
  };

  const AI = {};
  WB.ROAD_AI = AI;
  function idle(G, f, dt) {   // patrouille ou garde la position
    const R = f.road;
    if (R.patrol && R.patrol.length) { const p = R.patrol[R.pi % R.patrol.length]; if (steer(G, f, p.x, p.y, dt, 30) < 36) R.pi++; f.want.x *= 0.55; f.want.y *= 0.55; if (Math.hypot(f.want.x, f.want.y) > 0.1) { f.face.x = f.want.x; f.face.y = f.want.y; } }
    else { const d = Math.hypot(f.home.x - f.x, f.home.y - f.y); if (d > 90) steer(G, f, f.home.x, f.home.y, dt, 40); else stop(f); }
  }
  // encerclement : les corps à corps d'un même combat se répartissent autour de la cible au lieu d'arriver en file
  function flank(G, f, tg, rad) {
    const mates = G.road.foes.filter(o => o.alive && (o.road.cls === 'soldier' || o.road.cls === 'brute') && dist(o, tg) < 850).sort((a, b) => a.id - b.id);
    const n = Math.max(1, mates.length), i = Math.max(0, mates.indexOf(f)), a = (i / n) * TAU + G.t * 0.22;
    const q = G.world.nearFloor(tg.x + Math.cos(a) * rad, tg.y + Math.sin(a) * rad, 2);
    return (G.world.los(f.x, f.y, q.x, q.y) && G.world.los(tg.x, tg.y, q.x, q.y)) ? q : tg;   // pas de point d'encerclement derrière un mur
  }
  AI.soldier = function (G, f, tg, dt, P) {
    const R = f.road;
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg); face(f, tg);
    const eng = P.reach + 4;   // au contact des corps, il peut frapper même si la cible reste immobile
    if (R.st === 'idle') { if (d > eng) { if (d > 190) { const fp = flank(G, f, tg, 150); steer(G, f, fp.x, fp.y, dt, 20); } else steer(G, f, tg.x, tg.y, dt, P.reach * 0.8); } else { stop(f); if (cdReady(f, 'atk')) { setSt(f, 'wind', P.wind); R.atkDir = { x: f.face.x, y: f.face.y }; snd('el_hcharge', 0.25); } } }
    else if (R.st === 'wind') { stop(f); R.anim = 1; R.wt = (R.wt == null ? P.wind : R.wt) - dt; if (R.wt <= 0) { R.wt = null; strikeSoldier(G, f, P); setSt(f, 'rec', P.rec); } }
    else if (R.st === 'rec') { stop(f); R.rt = (R.rt == null ? P.rec : R.rt) - dt; if (R.rt <= 0) { R.rt = null; setSt(f, 'idle'); R.cd.atk = P.cd; } }
  };
  function strikeSoldier(G, f, P) {
    const dir = R_dir(f); snd('el_zap', 0.5); G.fx('burst', f.x + dir.x * 40, f.y + dir.y * 40, { col: '#7fd0ff', n: 8, life: 0.3 }); f.road.hitT = 0.25;
    for (const p of players(G)) { const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy); if (d < P.reach + p.r && (dx * dir.x + dy * dir.y) / (d || 1) > 0.2) hurt(G, p, P.dmg, f, { kb: { x: dir.x, y: dir.y, f: 220 } }); }
  }
  function R_dir(f) { return f.road.atkDir || f.face; }
  AI.archer = function (G, f, tg, dt, P) {
    const R = f.road;
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg), los = G.world.los(f.x, f.y, tg.x, tg.y); face(f, tg);
    if (R.st === 'idle') {
      if (!los) steer(G, f, tg.x, tg.y, dt, 40); else if (d > P.keepMax) steer(G, f, tg.x, tg.y, dt, P.keepMax * 0.85);
      else if (d < P.keepMin) { const vx = f.x - tg.x, vy = f.y - tg.y, l = Math.hypot(vx, vy) || 1; f.want.x = vx / l; f.want.y = vy / l; }
      else { stop(f); if (cdReady(f, 'atk')) { setSt(f, 'wind', P.charge); R.wt = P.charge; snd('el_hcharge', 0.2); } }
    } else if (R.st === 'wind') {
      stop(f); R.anim = 1 - R.wt / P.charge; R.wt -= dt; if (R.wt > 0.22) { R.aim = { x: tg.x, y: tg.y }; } // la visée se fige juste avant le tir
      if (R.wt <= 0) { const a = R.aim || tg, vx = a.x - f.x, vy = a.y - f.y, l = Math.hypot(vx, vy) || 1; G.road.ents.push({ type: 'bolt', x: f.x + vx / l * 26, y: f.y + vy / l * 26, vx: vx / l * P.bolt, vy: vy / l * P.bolt, t: 0, life: 1.6, r: 11, dmg: P.dmg, owner: f, col: '#6ec8ff', trail: [] }); snd('el_zap', 0.4); f.road.hitT = 0.2; setSt(f, 'rec', 0.45); R.rt = 0.45; R.cd.atk = P.cd * rnd(0.85, 1.25); R.aim = null; }
    } else if (R.st === 'rec') { stop(f); R.rt -= dt; if (R.rt <= 0) setSt(f, 'idle'); }
  };
  AI.brute = function (G, f, tg, dt, P) {
    const R = f.road;
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg); face(f, tg);
    if (R.st === 'idle') { if (d > P.slamR * 0.8) { if (d > 260) { const fp = flank(G, f, tg, 200); steer(G, f, fp.x, fp.y, dt, 20); } else steer(G, f, tg.x, tg.y, dt, P.slamR * 0.7); } else { stop(f); if (cdReady(f, 'atk')) { setSt(f, 'wind', P.wind); R.wt = P.wind; snd('el_metal', 0.4); } } }
    else if (R.st === 'wind') { stop(f); R.anim = 1 - R.wt / P.wind; R.wt -= dt; if (R.wt <= 0) { G.road.ents.push({ type: 'shock', x: f.x, y: f.y + 8, r: 0, maxR: P.slamR, spd: P.slamR / P.slamT, hit: new Set(), dmg: P.dmg, owner: f, col: '#6ec8ff', t: 0 }); G.shake(5); snd('el_shock', 0.6); G.fx('burst', f.x, f.y + 10, { col: '#8a93a8', n: 14, life: 0.6 }); f.road.hitT = 0.3; setSt(f, 'rec', P.rec); R.rt = P.rec; R.cd.atk = P.cd; } }
    else if (R.st === 'rec') { stop(f); R.rt -= dt; if (R.rt <= 0) setSt(f, 'idle'); }
  };
  AI.mage = function (G, f, tg, dt, P) {
    const R = f.road;
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg), los = G.world.los(f.x, f.y, tg.x, tg.y); face(f, tg);
    if (R.st === 'idle') {
      if (!los) steer(G, f, tg.x, tg.y, dt, 40); else if (d > P.keepMax) steer(G, f, tg.x, tg.y, dt, P.keepMax * 0.8);
      else if (d < P.keepMin) { const vx = f.x - tg.x, vy = f.y - tg.y, l = Math.hypot(vx, vy) || 1; f.want.x = vx / l; f.want.y = vy / l; }
      else stop(f);
      if (los && cdReady(f, 'atk')) { setSt(f, 'wind', 0.6); R.wt = 0.6; snd('el_hcharge2', 0.3); }
    } else if (R.st === 'wind') {
      stop(f); R.anim = 1 - R.wt / 0.6; R.wt -= dt;
      if (R.wt <= 0) {
        const n = tg.vx || tg.vy ? 2 : 1; for (let i = 0; i < n; i++) { const lead = i === 0 ? 0 : 0.45, zx = tg.x + (tg.vx || 0) * lead + (i ? rnd(-60, 60) : 0), zy = tg.y + (tg.vy || 0) * lead + (i ? rnd(-60, 60) : 0); G.road.ents.push({ type: 'zone', x: zx, y: zy, r: P.zoneR, warn: P.warn, life: P.zoneLife, t: 0, tick: 0, dmg: P.dmg, owner: f, col: '#7fd0ff' }); }
        snd('el_reson', 0.3); setSt(f, 'rec', 0.7); R.rt = 0.7; R.cd.atk = P.cd * rnd(0.85, 1.2);
      }
    } else if (R.st === 'rec') { stop(f); R.rt -= dt; if (R.rt <= 0) setSt(f, 'idle'); }
  };
  AI.guard = function (G, f, tg, dt, P) {
    const R = f.road; R.counter = Math.max(0, (R.counter || 0) - dt);
    if (!tg) { idle(G, f, dt); return; }
    face(f, tg); const d = dist(f, tg);
    // avance lentement, bouclier toujours tourné vers l'ennemi
    if (d > 95) steer(G, f, tg.x, tg.y, dt, 80); else { stop(f); if (cdReady(f, 'bash')) { R.cd.bash = 2.6; setSt(f, 'wind', 0.5); R.wt = 0.5; } }
    if (R.st === 'wind') { stop(f); R.anim = 1 - R.wt / 0.5; R.wt -= dt; if (R.wt <= 0) { snd('el_metal', 0.5); G.fx('burst', f.x + f.face.x * 50, f.y + f.face.y * 50, { col: '#9ad8ff', n: 8, life: 0.3 }); for (const p of players(G)) { const dx = p.x - f.x, dy = p.y - f.y, dd = Math.hypot(dx, dy); if (dd < 96 + p.r && (dx * f.face.x + dy * f.face.y) / (dd || 1) > 0.3) hurt(G, p, P.dmg, f, { kb: { x: f.face.x, y: f.face.y, f: 300 } }); } R.hitT = 0.25; setSt(f, 'idle'); } }
  };

  // bouclier du Gardien blindé : réduction de face, protection des sbires proches, décharge quand il est frappé de face
  const prevFilter = WB.shieldFilter;
  WB.shieldFilter = function (t, amt, src, ab, opt) {
    const G = WB.G; if (G && G.road) {
      if (t.road && t.road.cls === 'guard') {
        const sx = src ? src.x : (G.player ? G.player.x : t.x), sy = src ? src.y : (G.player ? G.player.y : t.y), dx = sx - t.x, dy = sy - t.y, l = Math.hypot(dx, dy) || 1;
        if ((dx * t.face.x + dy * t.face.y) / l > 0.5 && !(opt && opt.dot)) {
          amt *= 1 - FP.guard.frontCut; t.road.spark = 0.25; snd('el_metal', 0.4); G.fx('burst', t.x + t.face.x * 30, t.y + t.face.y * 30, { col: '#bfe9ff', n: 4, life: 0.25 });
          if (!t.road.counter && src && src.team === 0 && (t.road.cd.counter || 0) <= 0) { t.road.cd.counter = FP.guard.counterCd; t.road.counter = 0.4; G.road.ents.push({ type: 'shock', x: t.x, y: t.y, r: 0, maxR: FP.guard.counterR, spd: 380, hit: new Set(), dmg: FP.guard.dmg, owner: t, col: '#9ad8ff', t: 0, small: true }); snd('el_shock', 0.4); }
        }
      } else if (t.road && !WB.isBoss(t.road.cls)) {
        for (const g of G.road.foes) if (g.alive && g !== t && g.road.cls === 'guard' && dist(g, t) < FP.guard.shareR) { amt *= 1 - FP.guard.shareCut; t.road.shielded = 0.2; break; }
      }
      if (t.road && t.road.cls === 'seigneur' && (t.road.immune || t.road.st === 'phase')) amt = 0;
    }
    return prevFilter ? prevFilter(t, amt, src, ab, opt) : amt;
  };

  // ---------- Le Gardien des Tempêtes ----------
  AI.gardien = function (G, f, tg, dt, P) {
    const R = f.road, big = R.big;
    R.cd.charge = R.cd.charge == null ? 1.4 : R.cd.charge;
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg); face(f, tg);
    R.sp0 = R.sp0 || f.speed; f.speed = R.sp0 * (R.st === 'idle' && d > 340 ? 1.4 : 1);   // il fonce quand le joueur s'éloigne
    if (R.st === 'idle' && f.hurtT > 0.3 && d < P.swingR * 1.4) R.cd.swing = Math.min(R.cd.swing || 0, 0.15);   // frappé de près : il riposte tout de suite
    const ch = P.chargeCd * (1 - 0.08 * (R.tier - 1));
    if (R.st === 'idle') {
      if (d > 115 && d < 780 && cdReady(f, 'charge') && G.world.los(f.x, f.y, tg.x, tg.y)) { setSt(f, 'cwind', P.chargeWind); R.wt = P.chargeWind; R.cdir = null; snd('el_hcharge', 0.6); return; }
      if (d > P.swingR * 0.8) { if (d > 250) { const a = Math.atan2(tg.y - f.y, tg.x - f.x) + R.bias * 0.5, q = G.world.nearFloor(f.x + Math.cos(a) * 200, f.y + Math.sin(a) * 200, 2); steer(G, f, q.x, q.y, dt, 20); } else steer(G, f, tg.x, tg.y, dt, P.swingR * 0.7); }
      else { stop(f); if (cdReady(f, 'swing')) { setSt(f, 'swing', P.swing); R.wt = P.swing; R.atkDir = { x: f.face.x, y: f.face.y }; snd('el_metal', 0.5); } }
    } else if (R.st === 'cwind') {   // il s'abaisse et charge l'armure : l'angle se fige à 0,3 s de la charge
      stop(f); R.anim = 1 - R.wt / P.chargeWind; R.wt -= dt; if (R.wt > 0.3) { const L = lead(tg, 0.4), ldx = L.x - f.x, ldy = L.y - f.y, ll = Math.hypot(ldx, ldy) || 1; R.cdir = { x: ldx / ll, y: ldy / ll }; }
      if (Math.random() < dt * 30) G.fx('burst', f.x + rnd(-30, 30), f.y + rnd(-30, 30), { col: '#7fd0ff', n: 2, life: 0.25 });
      if (R.wt <= 0) { setSt(f, 'charge', P.chargeMax); R.ct = P.chargeMax; R.cdir = R.cdir || { x: f.face.x, y: f.face.y }; R.chit = new Set(); snd('el_shock', 0.5); }
    } else if (R.st === 'charge') {
      R.ct -= dt; const sp = P.chargeSpeed * (1 + 0.06 * (R.tier - 1)), dir = R.cdir; f.vx = dir.x * sp; f.vy = dir.y * sp; f.want.x = dir.x; f.want.y = dir.y; f.face.x = dir.x; f.face.y = dir.y;
      R.trail = R.trail || []; R.trail.push({ x: f.x, y: f.y, t: 0 }); if (R.trail.length > 18) R.trail.shift();
      let boom = false; for (const p of players(G)) if (dist(f, p) < f.r * f.scale * 0.8 + p.r) boom = true;
      if (G.world.solidAt(f.x + dir.x * (f.r + 14), f.y + dir.y * (f.r + 14))) boom = true;
      if (boom || R.ct <= 0) { chargeBoom(G, f, P); setSt(f, 'stun', P.stun); R.rt = P.stun; R.cd.charge = ch; f.vx = f.vy = 0; }
    } else if (R.st === 'stun') { stop(f); R.rt -= dt; R.anim = 1; if (R.rt <= 0) setSt(f, 'idle'); }
    else if (R.st === 'swing') {
      stop(f); R.anim = 1 - R.wt / P.swing; R.wt -= dt;
      if (R.wt <= 0) { const dir = R.atkDir; G.shake(6); snd('el_shock', 0.6); G.fx('ring', f.x + dir.x * 60, f.y + dir.y * 60, { r: P.swingR, col: '#9ad8ff', life: 0.4, w: 6 }); R.hitT = 0.3; for (const p of players(G)) { const dx = p.x - f.x, dy = p.y - f.y, dd = Math.hypot(dx, dy); if (dd < P.swingR * big + p.r && (dx * dir.x + dy * dir.y) / (dd || 1) > 0.1) hurt(G, p, P.dmg, f, { kb: { x: dir.x, y: dir.y, f: 420 } }); } setSt(f, 'idle'); R.combo = R.combo || 0; if (R.combo < 2 && Math.random() < 0.75) { R.combo++; R.cd.swing = 0.1; } else { R.combo = 0; R.cd.swing = 0.55; } }
    }
  };
  function chargeBoom(G, f, P) {
    G.shake(9); snd('boom', 0.7); snd('el_shock', 0.6); G.fx('ring', f.x, f.y, { r: P.chargeR * f.road.big, col: '#bfe9ff', life: 0.55, w: 9 }); G.fx('burst', f.x, f.y, { col: '#7fd0ff', n: 26, life: 0.7 });
    G.road.ents.push({ type: 'flashRing', x: f.x, y: f.y, t: 0, life: 0.5, r: P.chargeR * f.road.big });
    for (const p of players(G)) if (dist(f, p) < P.chargeR * f.road.big + p.r) { const dx = p.x - f.x, dy = p.y - f.y, l = Math.hypot(dx, dy) || 1; hurt(G, p, P.chargeDmg, f, { kb: { x: dx / l, y: dy / l, f: 520 }, stun: 0.4 }); }
  }

  AI.gen = function (G, f) { f.want.x = f.want.y = 0; f.x = f.home.x; f.y = f.home.y; f.vx = f.vy = f.kx = f.ky = 0; f.face.x = 1; f.road.glow = 0.5 + 0.5 * Math.sin(G.t * 4 + f.id); if (f.hurtT > 0.3 && Math.random() < 0.2) G.fx('burst', f.x + rnd(-18, 18), f.y + rnd(-18, 10), { col: '#7fd0ff', n: 3, life: 0.3 }); };
  AI.crate = function (G, f) { f.want.x = f.want.y = 0; f.x = f.home.x; f.y = f.home.y; f.vx = f.vy = f.kx = f.ky = 0; f.face.x = 1; f.road.st = 'idle'; };
  AI.npc = function (G, f, tg, dt) {
    const R = f.road, ps = G.F.filter(p => p.alive && p.team === 0 && (p.kind === 'player' || p.kind === 'bot')); let b = null, bd = 1e9; for (const p of ps) { const d = dist(f, p); if (d < bd) { bd = d; b = p; } }
    if (G.player.alive) { b = G.player; bd = dist(f, b); }
    if (R.hold || !b) { stop(f); return; }
    if (bd > 140) { steer(G, f, b.x, b.y, dt, 110); f.speed = 158 * (bd > 320 ? 1.35 : 1); } else stop(f);
    if (f.want.x || f.want.y) { f.face.x = f.want.x; f.face.y = f.want.y; }
  };

  // ---------- Le Seigneur de la Foudre ----------
  AI.seigneur = function (G, f, tg, dt, P) {
    const R = f.road; R.phase = f.hp < f.maxhp * 0.33 ? 3 : f.hp < f.maxhp * 0.66 ? 2 : 1;
    const ph = R.phase, rate = [0, 1, 0.82, 0.68][ph];
    R.float = 0; R.glow = Math.max(0, (R.glow || 0) - dt);
    if (R.st === 'enter' || R.st === 'dead') { stop(f); return; }
    if (!tg) { stop(f); return; }
    const d = dist(f, tg); face(f, tg);
    R.sp0 = R.sp0 || f.speed; f.speed = R.sp0 * (R.st === 'idle' && d > 300 ? 1.4 : 1);
    R.nlos = G.world.los(f.x, f.y, tg.x, tg.y) ? 0 : (R.nlos || 0) + dt;
    if (R.st === 'idle') {
      if (R.lastPhase == null) R.lastPhase = 1;
      if (R.phase > R.lastPhase) { R.lastPhase = R.phase; setSt(f, 'phase', 0); R.rt = 1.7; R.anim = 0; R.glow = 1; G.shake(11); snd('el_reson', 0.9); snd('boom', 0.6); G.road.stormTo = 1; G.road.sky = 1; G.road.ents.push({ type: 'wave', x: f.x, y: f.y + 14, r: 20, maxR: 440, spd: 440 / 0.6, hit: new Set(), dmg: 9, owner: f, t: 0 }); G.road.ents.push({ type: 'flashRing', x: f.x, y: f.y, t: 0, life: 0.7, r: 300 }); R.hitT = 0.5; return; }
      R.gcd = (R.gcd == null ? 1.0 : R.gcd) - dt;
      if (R.cd.blink == null) R.cd.blink = 6;
      if ((d > 440 || (R.nlos > 1.3 && d > 240)) && cdReady(f, 'blink')) { blink(G, f, tg, P); return; }
      if (d > 300) steer(G, f, tg.x, tg.y, dt, 280); else if (d < 150) { const vx = f.x - tg.x, vy = f.y - tg.y, l = Math.hypot(vx, vy) || 1; f.want.x = vx / l * 0.8 + (-vy / l) * R.bias * 0.5; f.want.y = vy / l * 0.8 + (vx / l) * R.bias * 0.5; } else { const vx = tg.x - f.x, vy = tg.y - f.y, l = Math.hypot(vx, vy) || 1; R.orbT = (R.orbT || 0) - dt; if (R.orbT <= 0) { R.orbT = rnd(1.6, 3.2); R.bias = -R.bias; } f.want.x = -vy / l * R.bias * 0.75; f.want.y = vx / l * R.bias * 0.75; }
      if (R.gcd <= 0) {
        const opts = []; if (cdReady(f, 'a1')) opts.push(1, 1); if (cdReady(f, 'a1') && d > 450) opts.push(1, 1); if (cdReady(f, 'a2') && Math.hypot(tg.vx || 0, tg.vy || 0) < 60) opts.push(2, 2); if (cdReady(f, 'a2')) opts.push(2, 2); if (cdReady(f, 'a3') && d > 120) opts.push(3); if (cdReady(f, 'a4') && d < 330) opts.push(4, 4); if (cdReady(f, 'a5') && (R.since5 = (R.since5 || 0)) > 0) opts.push(5, 5, 5);
        if (cdReady(f, 'a4') && d < 200) opts.push(4, 4, 4);
        const a = opts.length ? opts[(Math.random() * opts.length) | 0] : 0;
        if (a) { startAtk(G, f, tg, a, P); R.gcd = rnd(0.4, 0.85) * rate; } else R.gcd = 0.5;
      }
      R.since5 = (R.since5 || 0) + 1;
    } else if (R.st.charAt(0) === 'a') ATK[R.st](G, f, tg, dt, P);
    else if (R.st === 'blink') { stop(f); R.rt -= dt; if (R.rt <= 0) setSt(f, 'idle'); }
    else if (R.st === 'phase') { stop(f); R.rt -= dt; R.anim = Math.min(1, R.anim + dt * 2.5); R.glow = 1; if (R.rt <= 0) { G.road.stormTo = 0.5; setSt(f, 'idle'); R.gcd = 0.5; } }
  };
  function startAtk(G, f, tg, a, P) {
    const R = f.road, A = P['a' + a]; setSt(f, 'a' + a, 0); R.wt = A.wind || A.prep || 0.5; R.step = 0; R.glow = 1; R.aim = { x: tg.x, y: tg.y }; R.anim = 0;
    snd(a === 5 ? 'el_reson' : 'el_hcharge', a === 5 ? 0.7 : 0.55);
    if (a === 5) { R.immune = false; G.road.stormTo = 1; G.road.sky = 1; }
    if (a === 2) { G.road.stormTo = 0.8; }
  }
  const ATK = {};
  ATK.a1 = function (G, f, tg, dt, P) {   // ÉCLAIR PERFORANT
    const R = f.road, A = P.a1; stop(f); R.wt -= dt; R.anim = 1 - R.wt / A.wind;
    if (R.wt > A.lock) R.aim = lead(tg, 0.35);
    if (R.wt <= 0) {
      const a = R.aim, vx = a.x - f.x, vy = a.y - f.y, l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l, ox = f.x + ux * 60, oy = f.y + uy * 60;
      let len = A.len; for (let s = 60; s < A.len; s += 24) if (G.world.solidAt(ox + ux * s, oy + uy * s)) { len = s; break; }
      G.road.ents.push({ type: 'beam', x: ox, y: oy, ex: ox + ux * len, ey: oy + uy * len, t: 0, life: 0.3, w: A.w }); snd('el_zap', 0.8); snd('el_thunder', 0.4); G.shake(5); R.hitT = 0.3;
      for (const p of players(G)) { const px = p.x - ox, py = p.y - oy, proj = px * ux + py * uy; if (proj < 0 || proj > len) continue; const perp = Math.abs(px * uy - py * ux); if (perp < A.w / 2 + p.r) hurt(G, p, A.dmg, f, { kb: { x: ux, y: uy, f: 260 } }); }
      G.fx('burst', ox + ux * len, oy + uy * len, { col: '#bfe9ff', n: 16, life: 0.5 }); G.fx('ring', ox + ux * len, oy + uy * len, { r: 50, col: '#bfe9ff', life: 0.3, w: 4 });
      R.cd.a1 = A.cd * (R.phase === 3 ? 0.7 : 1); setSt(f, 'blink', 0); R.rt = 0.5;
    }
  };
  ATK.a2 = function (G, f, tg, dt, P) {   // PLUIE DE FOUDRE
    const R = f.road, A = P.a2; stop(f); R.wt -= dt; R.anim = Math.min(1, R.anim + dt * 2);
    if (R.step === 0 && R.wt <= 0.1) {
      R.step = 1; const n = A.n + (R.phase - 1) * 2, ps = players(G);
      for (let i = 0; i < n; i++) {
        let x, y; if (i % 2 === 0 && ps.length) { const p = ps[(i / 2 | 0) % ps.length]; x = p.x + rnd(-40, 40) + (p.vx || 0) * 0.5; y = p.y + rnd(-40, 40) + (p.vy || 0) * 0.5; } else { x = f.x + rnd(-480, 480); y = f.y + rnd(-340, 340); }
        const q = G.world.nearFloor(x, y, 2); G.road.ents.push({ type: 'strike', x: q.x, y: q.y, t: -(i * A.gap), warn: A.warn, life: A.warn + 0.35, r: A.r, dmg: A.dmg, owner: f, done: false });
      }
      snd('el_sky', 0.5); R.rt = A.warn + n * A.gap + 0.6; R.wait = R.rt;
    }
    if (R.step === 1) { R.rt -= dt; if (R.rt <= 0) { R.cd.a2 = A.cd; G.road.stormTo = 0.35; setSt(f, 'idle'); } }
  };
  ATK.a3 = function (G, f, tg, dt, P) {   // CHAÎNES ÉLECTRIQUES
    const R = f.road, A = P.a3; stop(f); R.wt -= dt; R.anim = 1 - Math.max(0, R.wt) / A.wind;
    if (R.wt > 0.1) R.aim = { x: tg.x, y: tg.y };
    if (R.step === 0 && R.wt <= 0) {
      R.step = 1; const a = R.aim, base = Math.atan2(a.y - f.y, a.x - f.x), n = R.phase === 1 ? 2 : 3;
      for (let i = 0; i < n; i++) { const ang = base + (i - (n - 1) / 2) * 0.26; G.road.ents.push({ type: 'chain', x: f.x + Math.cos(ang) * 50, y: f.y + Math.sin(ang) * 50, ox: f.x, oy: f.y, vx: Math.cos(ang) * A.speed, vy: Math.sin(ang) * A.speed, t: 0, life: 1.9, dmg: A.dmg, root: A.root, owner: f, links: [], hit: false, ph: i * 1.7 }); }
      snd('el_mag', 0.6); R.rt = 0.8;
    }
    if (R.step === 1) { R.rt -= dt; if (R.rt <= 0) { R.cd.a3 = A.cd; setSt(f, 'idle'); } }
  };
  ATK.a4 = function (G, f, tg, dt, P) {   // EXPLOSION DE TONNERRE
    const R = f.road, A = P.a4; stop(f); R.wt -= dt; R.anim = 1 - Math.max(0, R.wt) / A.wind;
    if (R.step === 0 && R.wt <= 0) {
      R.step = 1; G.shake(10); snd('boom', 0.8); snd('el_shock', 0.8); G.road.ents.push({ type: 'wave', x: f.x, y: f.y + 14, r: 20, maxR: A.R, spd: A.R / A.t, hit: new Set(), dmg: A.dmg, owner: f, t: 0 });
      G.road.ents.push({ type: 'cracks', x: f.x, y: f.y + 14, t: 0, life: 3.2, seed: Math.random() * 99 }); G.fx('burst', f.x, f.y + 20, { col: '#8a93a8', n: 22, life: 0.9 }); R.hitT = 0.4; R.rt = 0.9;
    }
    if (R.step === 1) { R.rt -= dt; if (R.rt <= 0) { R.cd.a4 = A.cd; setSt(f, 'idle'); } }
  };
  ATK.a5 = function (G, f, tg, dt, P) {   // JUGEMENT CÉLESTE
    const R = f.road, A = P.a5, Rt = G.road; R.anim = 1; stop(f);
    R.u = (R.u || 0) + dt; R.float = Math.min(1, R.u / 0.7);
    if (R.step === 0) {   // préparation longue : l'énergie converge vers le marteau
      if (R.u < A.lock) R.target5 = { x: tg.x + (tg.vx || 0) * 0.35, y: tg.y + (tg.vy || 0) * 0.35 };
      if (Math.random() < dt * 14) Rt.ents.push({ type: 'conv', x: f.x + rnd(-500, 500), y: f.y - rnd(260, 420), tx: f.x, ty: f.y - 90, t: 0, life: 0.5 });
      if (R.u >= A.lock && !R.zone) { R.zone = { x: R.target5.x, y: R.target5.y }; Rt.ents.push({ type: 'judge', x: R.zone.x, y: R.zone.y, r: A.R, t: 0, warn: A.prep - A.lock, life: A.prep - A.lock + 0.55, dmg: A.dmg, owner: f, done: false }); snd('el_reson', 0.8); }
      if (R.u >= A.prep) { R.step = 1; R.rt = 1.2; }
    } else { R.float = Math.max(0, R.float - dt * 2); R.rt -= dt; if (R.rt <= 0) { R.cd.a5 = A.cd; R.zone = null; R.u = 0; Rt.stormTo = 0.5; setSt(f, 'idle'); } }
  };
  function blink(G, f, tg, P) {   // déplacement spécial : pas de foudre
    const R = f.road, W = G.world, ang = Math.atan2(f.y - tg.y, f.x - tg.x) + rnd(-0.9, 0.9), r = rnd(230, 330);
    const q = W.nearFloor(tg.x + Math.cos(ang) * r, tg.y + Math.sin(ang) * r, 3); G.road.ents.push({ type: 'blink', x0: f.x, y0: f.y, x1: q.x, y1: q.y, t: 0, life: 0.5 });
    f.x = q.x; f.y = q.y; setSt(f, 'blink', 0); R.rt = 0.45; R.cd.blink = 4.5; snd('el_tp', 0.5); G.shake(3); R.glow = 0.6;
  }

  // ---------- entités d'attaque ----------
  WB.roadEntsUpdate = function (G, dt) {
    const R = G.road, E = R.ents;
    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i]; e.t += dt; let dead = false;
      switch (e.type) {
        case 'bolt': {
          e.x += e.vx * dt; e.y += e.vy * dt; e.trail.push({ x: e.x, y: e.y }); if (e.trail.length > 9) e.trail.shift();
          if (G.world.solidAt(e.x, e.y) || e.t > e.life) { G.fx('burst', e.x, e.y, { col: '#7fd0ff', n: 6, life: 0.3 }); dead = true; break; }
          for (const p of players(G)) if (dist(e, p) < e.r + p.r) { hurt(G, p, e.dmg, e.owner, { kb: { x: e.vx / 640, y: e.vy / 640, f: 160 } }); G.fx('burst', e.x, e.y, { col: '#bfe9ff', n: 10, life: 0.35 }); G.fx('ring', e.x, e.y, { r: 36, col: '#7fd0ff', life: 0.25, w: 3 }); snd('el_shock', 0.3); dead = true; break; }
          break; }
        case 'shock': {
          e.r += e.spd * dt; for (const p of players(G)) if (!e.hit.has(p.id) && Math.abs(dist(e, p) - e.r) < p.r + 16 && !p.st.jump) { e.hit.add(p.id); const dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy) || 1; hurt(G, p, e.dmg, e.owner, { kb: { x: dx / l, y: dy / l, f: 380 }, stun: e.small ? 0 : 0.3 }); }
          if (e.r >= e.maxR) dead = true; break; }
        case 'wave': {
          e.r += e.spd * dt; for (const p of players(G)) if (!e.hit.has(p.id) && Math.abs(dist(e, p) - e.r) < p.r + 20 && !p.st.jump) { e.hit.add(p.id); const dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy) || 1; hurt(G, p, e.dmg, e.owner, { kb: { x: dx / l, y: dy / l, f: 520 }, stun: 0.35, noShield: true }); G.fx('burst', p.x, p.y, { col: '#bfe9ff', n: 10, life: 0.4 }); }
          if (e.r >= e.maxR) dead = true; break; }
        case 'zone': {   // zone électrique du mage : avertissement puis décharges répétées
          if (e.t > e.warn) { e.tick -= dt; if (e.tick <= 0) { e.tick = 0.45; for (const p of players(G)) if (dist(e, p) < e.r + p.r * 0.5) hurt(G, p, e.dmg, e.owner, { noShield: false }); if (Math.random() < 0.6) snd('el_zap', 0.12); } }
          if (e.t > e.warn + e.life) dead = true; break; }
        case 'strike': {
          if (!e.done && e.t >= e.warn) { e.done = true; G.shake(4); snd('el_sky', 0.45); G.fx('burst', e.x, e.y, { col: '#bfe9ff', n: 16, life: 0.6 }); G.fx('ring', e.x, e.y, { r: e.r, col: '#bfe9ff', life: 0.4, w: 5 }); R.flash = 0.5; R.ents.push({ type: 'smoke', x: e.x, y: e.y, t: 0, life: 1.4 }); for (const p of players(G)) if (dist(e, p) < e.r + p.r * 0.4) hurt(G, p, e.dmg, e.owner, { kb: { x: (p.x - e.x) / (dist(e, p) || 1), y: (p.y - e.y) / (dist(e, p) || 1), f: 300 } }); }
          if (e.t > e.life) dead = true; break; }
        case 'judge': {
          if (!e.done && e.t >= e.warn) { e.done = true; G.shake(14); snd('boom', 1); snd('el_thunder', 0.9); R.flash = 1; G.fx('burst', e.x, e.y, { col: '#fff', n: 40, life: 0.9 }); G.fx('ring', e.x, e.y, { r: e.r * 1.4, col: '#bfe9ff', life: 0.7, w: 10 }); R.ents.push({ type: 'smoke', x: e.x, y: e.y, t: 0, life: 2.2, big: true }); R.ents.push({ type: 'cracks', x: e.x, y: e.y, t: 0, life: 3.5, seed: Math.random() * 99, small: true });
            for (const p of players(G)) { const d = dist(e, p); if (d < e.r + p.r * 0.4) hurt(G, p, e.dmg, e.owner, { kb: { x: (p.x - e.x) / (d || 1), y: (p.y - e.y) / (d || 1), f: 560 }, stun: 0.5, noShield: true }); } }
          if (e.t > e.life) dead = true; break; }
        case 'chain': {
          e.x += e.vx * dt; e.y += e.vy * dt; e.links.push({ x: e.x, y: e.y, t: e.t }); if (e.links.length > 22) e.links.shift();
          if (G.world.solidAt(e.x, e.y) || e.t > e.life) dead = true;
          else for (const p of players(G)) if (dist(e, p) < 30 + p.r) { hurt(G, p, e.dmg, e.owner, { root: e.root }); G.fx('burst', p.x, p.y, { col: '#cfe9ff', n: 14, life: 0.5 }); R.ents.push({ type: 'bind', who: p, t: 0, life: e.root }); snd('el_shock', 0.5); dead = true; break; }
          break; }
        case 'beam': case 'flashRing': case 'spark': case 'blink': case 'cracks': case 'smoke': case 'conv': case 'bind': if (e.t > e.life) dead = true; if (e.type === 'bind' && (!e.who.alive)) dead = true; break;
      }
      if (dead) E.splice(i, 1);
    }
    R.flash = Math.max(0, (R.flash || 0) - dt * 2.4);
    R.storm += ((R.stormTo == null ? 0.35 : R.stormTo) - R.storm) * Math.min(1, dt * 1.5); R.sky = Math.max(0, (R.sky || 0) - dt * 0.35);
    for (const f of R.foes) if (f.alive) { f.road.hitT = Math.max(0, (f.road.hitT || 0) - dt); f.road.spark = Math.max(0, (f.road.spark || 0) - dt); f.road.shielded = Math.max(0, (f.road.shielded || 0) - dt); }
    for (let i = R.corpses.length - 1; i >= 0; i--) { R.corpses[i].t += dt; if (R.corpses[i].t > R.corpses[i].life) R.corpses.splice(i, 1); }
  };

  // ---------- mort d'un ennemi de la campagne ----------
  WB.roadKill = function (t, killer, ab) {
    const G = WB.G, R = G.road; if (!R) return false;
    const cls = t.road.cls, boss = WB.isBoss(cls);
    // Un soldat invoqué qui tombe disparaît sans être compté comme un ennemi vaincu et sans laisser de butin.
    if (t.road.summon) { const i = G.F.indexOf(t); if (i >= 0) G.F.splice(i, 1); R.allies = R.allies.filter(x => x !== t); t.alive = false; G.fx('burst', t.x, t.y, { col: '#bcecff', n: 12, life: 0.42 }); return true; }
    if (cls === 'crate') {   // barricade détruite : débris, quelques pièces, parfois un cœur
      const i0 = G.F.indexOf(t); if (i0 >= 0) G.F.splice(i0, 1); R.foes = R.foes.filter(x => x !== t);
      G.fx('burst', t.x, t.y, { col: '#b58a52', n: 22, life: 0.7 }); G.fx('ring', t.x, t.y, { r: 60, col: '#e7c98a', life: 0.4, w: 4 }); G.shake(3); snd('boom', 0.35); R.ents.push({ type: 'smoke', x: t.x, y: t.y, t: 0, life: 1.4 });
      for (let k = 0; k < 2; k++) G.addPickup({ kind: 'coin', x: t.x + rnd(-20, 20), y: t.y + rnd(-20, 20), noPick: G.t + 0.4 });
      if (Math.random() < 0.2) G.addPickup({ kind: 'heart', x: t.x, y: t.y + 20, noPick: G.t + 0.4 });
      R.stats.crates = (R.stats.crates || 0) + 1; return true;
    }
    if (cls === 'npc' || cls === 'gen') {
      if (cls === 'npc') { R.npcObj = t; R.npcIn = { foes: R.foes.indexOf(t) >= 0, allies: R.allies.indexOf(t) >= 0 }; }
      const i0 = G.F.indexOf(t); if (i0 >= 0) G.F.splice(i0, 1); R.foes = R.foes.filter(x => x !== t); R.allies = R.allies.filter(x => x !== t);
      G.fx('burst', t.x, t.y, { col: '#7fd0ff', n: 26, life: 0.8 }); G.fx('ring', t.x, t.y, { r: cls === 'gen' ? 150 : 60, col: '#bfe9ff', life: 0.5, w: 6 }); if (cls === 'gen') { G.shake(7); snd('boom', 0.7); snd('el_boom', 0.6); R.flash = 0.6; R.ents.push({ type: 'smoke', x: t.x, y: t.y, t: 0, life: 2.4, big: true }); }
      if (killer && killer !== t && cls === 'gen') killer.kills++;
      if (R.onFoeDeath) R.onFoeDeath(t, killer); return true;
    }
    if (killer && killer !== t) { killer.kills++; if (G.levelAbility) G.levelAbility(killer, ab); if (killer === G.player) G.text(killer.x, killer.y - 60, boss ? 'ENNEMI VAINCU !' : 'Ennemi éliminé', '#ffd24a', 18); }
    R.stats.kills += (killer && killer.team === 0) ? 1 : 0; R.foes = R.foes.filter(x => x !== t);
    const i = G.F.indexOf(t); if (i >= 0) G.F.splice(i, 1);
    R.corpses.push({ x: t.x, y: t.y, cls: cls, face: { x: t.face.x, y: t.face.y }, t: 0, life: boss ? 2.4 : (FP[cls] && FP[cls].corpse) || 1.0, scale: t.scale, big: t.road.big || 1 });
    G.fx('burst', t.x, t.y, { col: '#7fd0ff', n: boss ? 30 : 14, life: 0.7 }); G.fx('ring', t.x, t.y, { r: boss ? 120 : 50, col: '#bfe9ff', life: 0.5, w: 5 }); snd(boss ? 'boom' : 'el_vanish', boss ? 0.8 : 0.5);
    const coins = boss ? 12 : cls === 'brute' || cls === 'guard' ? 3 : 1; for (let k = 0; k < coins; k++) G.addPickup({ kind: 'coin', x: t.x + rnd(-26, 26), y: t.y + rnd(-26, 26), noPick: G.t + 0.4 });
    if (!t.road.oneHeart && Math.random() < (boss ? 1 : 0.18)) G.addPickup({ kind: 'heart', x: t.x + 14, y: t.y + 8, noPick: G.t + 0.5 });
    if (!boss && Math.random() < 0.12) G.addPickup({ kind: 'bloc', id: WB.randomAbility(), lvl: 1, x: t.x, y: t.y, noPick: G.t + 0.6 });
    if (R.onFoeDeath) R.onFoeDeath(t, killer);
    return true;
  };
  WB.ROAD_H = { players, nearestPlayer, steer, stop, face, setSt, cdReady, lead, idle, dist, clamp, rnd, snd, hurt };
})(window.WB);
