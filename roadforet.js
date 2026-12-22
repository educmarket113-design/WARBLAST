'use strict';
// Road Game, niveau 2, zone 2 : LA FORÊT DES MURMURES et le GARDIEN DU BLIZZARD (boss du Vent).
// Contient : carte, ennemis de la forêt (loup, chasseur, esprit), pierres des murmures, IA et attaques du Gardien, mission en 6 étapes.
// Le dessin du Gardien est dans roadboss.js (BODY.blizzard).
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, GW = 72, GH = 44, PI2 = Math.PI * 2;
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const L2 = WB.ROAD_LEVELS[1];
  L2.acts[1] = { id: 'z2', name: 'Zone 2', sub: 'La Forêt des Murmures', map: 'foret' };
  WB.ROAD_MAP_THEME.foret = 'ice';

  // ================= carte =================
  const GLADES = [[2, 17, 9, 10], [20, 14, 14, 16], [18, 2, 18, 6], [41, 15, 13, 14], [20, 36, 20, 6], [58, 10, 12, 24]];
  WB.ROAD_MAPS.foret = function (W, B) {
    B.rect(1, 1, GW - 2, GH - 2, 1);
    for (const r of GLADES) B.rect(r[0], r[1], r[2], r[3], 0);
    B.rect(11, 21, 9, 3, 0);                        // chemin de l'arrivée vers la clairière des loups
    B.rect(26, 8, 3, 6, 0);                         // chemin nord vers le bosquet caché
    B.rect(34, 21, 7, 3, 0);                        // chemin est vers le camp des chasseurs
    B.rect(26, 30, 3, 6, 0);                        // chemin sud vers le creux des esprits
    B.rect(54, 21, 4, 3, 0);                        // couloir vers la clairière du Gardien
    for (const [x, y] of [[60, 19], [66, 19], [60, 25], [66, 25]]) B.set(x, y, 5);   // piliers de glace de l'arène
    for (const [x, y] of [[24, 18], [30, 26], [44, 19], [50, 25], [24, 38], [34, 38], [28, 4], [22, 5]]) B.set(x, y, 5);
    const inCorr = (x, y) => (y >= 21 && y <= 23) || (x >= 26 && x <= 28) || (x >= 54 && x <= 57);
    for (const r of GLADES) for (let y = r[1]; y < r[1] + r[3]; y++) for (let x = r[0]; x < r[0] + r[2]; x++) {
      if (B.get(x, y) !== 0 || inCorr(x, y) || x >= 58 || (x < 11) ) continue;
      if (hash(x * 91 + y * 17 + 5) > 0.9) B.set(x, y, 3);
    }
    const px = B.px;
    const pts = W.pts = { start: px(5, 22), glade: px(27, 22), camp: px(47, 22), arenaIn: px(57, 22), arena: px(63, 22), gateAt: px(55, 22), exit: px(63, 22),
      stones: [px(27, 4), px(49, 18), px(30, 39)], caches: [px(20, 4), px(22, 40)], crates: [[22, 4], [23, 4], [36, 39], [37, 39]], ambush: [], elite: [] };
    W.gate = []; for (let y = 21; y <= 23; y++) { B.set(55, y, 6); W.gate.push([55, y]); }
    W.spawns = [pts.start, px(6, 19), px(6, 25), px(8, 22)];
  };

  // ================= ennemis de la forêt =================
  const FP = WB.FOE, AIt = WB.ROAD_AI, BD = WB.ROAD_BODY, H = WB.ROAD_H;
  FP.loup = { name: 'Loup des neiges', hp: 78, r: 17, speed: 318, aggro: 1000, dmg: 13, wind: 0.24, reach: 52, rec: 0.36, cd: 0.28 };
  FP.chasseur = Object.assign({}, FP.archer, { name: 'Chasseur du givre', hp: 118, dmg: 17 });
  FP.esprit = { name: 'Esprit des murmures', hp: 72, r: 17, speed: 236, aggro: 800, dmg: 12, wind: 0.3, reach: 58, rec: 0.4, cd: 0.34 };
  AIt.loup = AIt.soldier; AIt.esprit = AIt.soldier; AIt.chasseur = AIt.archer;
  FP.blizzard = { name: 'Le Gardien du Blizzard', hp: 3800, r: 38, speed: 188, dmg: 30, scale: 1.7, aggro: 1300 };

  BD.loup = function (ctx, o) {   // loup rond et trapu : oreilles pointues, museau, queue, pattes et mains rattachées
    const d = o.dir, run = o.moving ? Math.sin(o.walk * 1.4) : 0, a = o.act > 0 ? 1 : (o.st === 'wind' ? o.anim : 0), lunge = a * 8 * d;
    ctx.save(); ctx.translate(lunge, 0);
    ctx.strokeStyle = '#2c3340'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
    ctx.fillStyle = '#9aa7b8'; ctx.beginPath(); ctx.moveTo(-d * 15, 2); ctx.quadraticCurveTo(-d * (34 + run * 3), -8 + run * 2, -d * 30, -16); ctx.quadraticCurveTo(-d * 22, -4, -d * 13, 8); ctx.closePath(); ctx.fill(); ctx.stroke();   // queue
    for (const s of [-1, 1]) { ctx.fillStyle = '#7e8ca0'; ctx.beginPath(); ctx.ellipse(s * 8, 18 + (s * run > 0 ? -3 : 0), 6.5, 4.4, 0, 0, PI2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#b9c6d6'; ctx.beginPath(); ctx.ellipse(0, 3, 19, 17, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8f0f8'; ctx.beginPath(); ctx.ellipse(d * 2, 10, 11, 8, 0, 0, PI2); ctx.fill();
    for (const s of [-1, 1]) { ctx.fillStyle = '#7e8ca0'; ctx.beginPath(); ctx.moveTo(s * 5 + d * 2, -11); ctx.lineTo(s * 13 + d * 2, -27); ctx.lineTo(s * 15 + d * 2, -8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e9b4bd'; ctx.beginPath(); ctx.moveTo(s * 8 + d * 2, -12); ctx.lineTo(s * 12 + d * 2, -21); ctx.lineTo(s * 13 + d * 2, -11); ctx.fill(); }
    ctx.fillStyle = '#d3dce8'; ctx.beginPath(); ctx.ellipse(d * 12, 3, 9, 7, 0, 0, PI2); ctx.fill(); ctx.stroke();   // museau
    ctx.fillStyle = '#101418'; ctx.beginPath(); ctx.arc(d * 19, 1, 2.6, 0, PI2); ctx.fill();
    if (a > 0.2 || o.hurt) { ctx.fillStyle = '#2a0710'; ctx.beginPath(); ctx.ellipse(d * 14, 7, 6, 3 + a * 2, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * (11 + s * 3), 5); ctx.lineTo(d * (12 + s * 3), 9); ctx.lineTo(d * (13 + s * 3), 5); ctx.fill(); } }
    ctx.fillStyle = '#ffd24a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * (4 + s * 5), -4, 3, 3.6, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(d * (5 + s * 5), -4, 1.2, 3, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#ffd24a'; }
    ctx.strokeStyle = '#2c3340'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d * -1, -10); ctx.lineTo(d * 14, -5); ctx.stroke();
    ctx.fillStyle = '#9fb0c4'; ctx.beginPath(); ctx.arc(d * (10 + a * 8), 14, 5.2, 0, PI2); ctx.fill(); ctx.strokeStyle = '#2c3340'; ctx.lineWidth = 2; ctx.stroke();   // patte avant
    ctx.restore();
  };
  BD.chasseur = function (ctx, o) {   // archer à capuche de fourrure
    BD.archer(ctx, o);
    ctx.save(); ctx.fillStyle = '#7a5a3a'; ctx.strokeStyle = '#2b1d10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -15, 17, 9, 0, Math.PI, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2e6d0'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 6.5, -14 + Math.abs(i) * 0.6, 3.6, 0, PI2); ctx.fill(); }
    ctx.restore();
  };
  BD.esprit = function (ctx, o) {   // esprit : petite flamme de brume verte qui flotte, queue de vent
    const t = o.t, d = o.dir, a = o.act > 0 ? 1 : (o.st === 'wind' ? o.anim : 0), fl = Math.sin(t * 4) * 3;
    ctx.save(); ctx.translate(0, fl - 4); ctx.globalAlpha *= 0.88;
    ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 34); g.addColorStop(0, 'rgba(190,255,225,.8)'); g.addColorStop(1, 'rgba(60,200,150,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 34, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#d9fff0'; ctx.strokeStyle = '#2f9a62'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 16, Math.PI, 0); ctx.quadraticCurveTo(14, 18, 6 + Math.sin(t * 6) * 3, 26); ctx.quadraticCurveTo(0, 18, -6 + Math.sin(t * 6 + 1) * 3, 28); ctx.quadraticCurveTo(-14, 18, -16, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0d3a2a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 6 + d * 2, -2, 2.6, 4 + a, 0, 0, PI2); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(d * 2, 7, 3 + a * 3, 2 + a * 3, 0, 0, PI2); ctx.fill();
    ctx.fillStyle = '#e9fff2'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * (19 + a * d * s * 4), 6 - a * 4, 5, 0, PI2); ctx.fill(); ctx.stroke(); }   // mains rondes
    ctx.restore();
  };
  const FOR_NAME = {};
  // ================= IA du Gardien du Blizzard =================
  // Quatre attaques, une seule à la fois, chacune avec avertissement visible : ruée de vent, tornades, tempête de neige, onde de pression.
  const A = { dash: { wind: 0.85, t: 0.5, sp: 980, dmg: 34 }, twist: { wind: 0.95, n: 2, life: 8, dmg: 13 }, storm: { wind: 0.85, warn: 1.1, life: 4.6, r: 290, dmg: 12 }, press: { wind: 0.95, R: 560, dmg: 30 } };
  WB.BLIZZ = A;
  const alive = (G, type) => G.road.ents.filter(e => e.type === type).length;
  AIt.blizzard = function (G, f, tg, dt, P) {
    const R = f.road, ph2 = f.hp < f.maxhp * 0.5, { steer, stop, face, setSt, cdReady, lead, idle, dist, hurt, snd, players } = H;
    if (R.seq == null) { R.seq = 0; R.cd.act = 2; }
    if (!tg) { idle(G, f, dt); return; }
    const d = dist(f, tg); face(f, tg);
    const done = (cd, st) => { setSt(f, st || 'rec', 0); R.rt = st ? 0.9 : 0.55; R.cd.act = cd * (ph2 ? 0.65 : 1); };
    if (R.st === 'idle') {
      if (d < 240) { const a = Math.atan2(f.y - tg.y, f.x - tg.x) + R.bias * 0.7, q = G.world.nearFloor(f.x + Math.cos(a) * 180, f.y + Math.sin(a) * 180, 2); steer(G, f, q.x, q.y, dt, 10); }
      else if (d > 470) steer(G, f, tg.x, tg.y, dt, 330);
      else { const a = Math.atan2(tg.y - f.y, tg.x - f.x) + R.bias * 1.4, q = G.world.nearFloor(f.x + Math.cos(a) * 140, f.y + Math.sin(a) * 140, 2); steer(G, f, q.x, q.y, dt, 10); }
      if (cdReady(f, 'act')) {
        const seq = ph2 ? ['dash', 'storm', 'twist', 'press', 'dash', 'storm'] : ['press', 'dash', 'twist', 'storm'];
        let k = seq[R.seq++ % seq.length];
        if (k === 'dash' && (d < 120 || !G.world.los(f.x, f.y, tg.x, tg.y))) k = 'press';
        if (k === 'twist' && alive(G, 'twister') >= 3) k = 'storm';
        if (k === 'storm' && alive(G, 'blizz') >= 2) k = 'press';
        R.atk = k; const a = A[k]; setSt(f, k === 'dash' ? 'dwind' : k, a.wind); R.wt = a.wind; R.cdir = null;
        if (k === 'press') G.road.ents.push({ type: 'flashRing', x: f.x, y: f.y, t: 0, life: a.wind, r: 210 });
        snd('el_hcharge', 0.6);
      }
      return;
    }
    const spd = R.st;
    if (spd === 'dwind') {   // il recule, se baisse, l'angle se fige 0,25 s avant la ruée
      stop(f); R.anim = 1 - R.wt / A.dash.wind; R.wt -= dt;
      if (R.wt > 0.25) { const Ld = lead(tg, 0.3), dx = Ld.x - f.x, dy = Ld.y - f.y, l = Math.hypot(dx, dy) || 1; R.cdir = { x: dx / l, y: dy / l }; }
      if (Math.random() < dt * 30) G.fx('burst', f.x + (Math.random() - 0.5) * 60, f.y + (Math.random() - 0.5) * 60, { col: '#bfffe0', n: 2, life: 0.25 });
      if (R.wt <= 0) { setSt(f, 'dash', 0); R.ct = A.dash.t; R.chit = new Set(); R.cdir = R.cdir || { x: f.face.x, y: f.face.y }; snd('el_shock', 0.5); }
    } else if (spd === 'dash') {
      R.ct -= dt; const dir = R.cdir, sp = A.dash.sp * (ph2 ? 1.1 : 1); f.vx = dir.x * sp; f.vy = dir.y * sp; f.want.x = dir.x; f.want.y = dir.y; f.face.x = dir.x; f.face.y = dir.y;
      if (Math.random() < dt * 40) G.road.ents.push({ type: 'gust', x: f.x, y: f.y, t: 0, life: 0.5, dx: dir.x, dy: dir.y });
      let stopIt = false;
      for (const p of players(G)) if (!R.chit.has(p.id) && dist(f, p) < f.r * f.scale * 0.8 + p.r + 6) { R.chit.add(p.id); hurt(G, p, A.dash.dmg, f, { kb: { x: dir.x, y: dir.y, f: 560 }, stun: 0.3 }); G.shake(6); snd('el_shock', 0.6); }
      if (G.world.solidAt(f.x + dir.x * (f.r + 14), f.y + dir.y * (f.r + 14))) { stopIt = true; G.shake(7); G.fx('burst', f.x + dir.x * f.r, f.y + dir.y * f.r, { col: '#e9fff2', n: 16, life: 0.5 }); snd('boom', 0.5); }
      if (stopIt || R.ct <= 0) { f.vx = f.vy = 0; stop(f); done(1.9, 'tired'); }
    } else if (spd === 'twist') {
      stop(f); R.anim = 1 - R.wt / A.twist.wind; R.wt -= dt;
      if (R.wt <= 0) {
        const n = (ph2 ? 3 : 2), base = Math.atan2(tg.y - f.y, tg.x - f.x); let made = 0;
        for (let i = 0; i < n && alive(G, 'twister') < 4; i++) { const a = base + (i - (n - 1) / 2) * 0.9, q = G.world.nearFloor(f.x + Math.cos(a) * 130, f.y + Math.sin(a) * 130, 2); G.road.ents.push({ type: 'twister', x: q.x, y: q.y, t: 0, life: A.twist.life, r: 50, tick: 0.2, owner: f, ph: Math.random() * 6 }); G.fx('burst', q.x, q.y, { col: '#9af0b8', n: 14, life: 0.6 }); made++; }
        G.shake(5); snd('el_shock', 0.6); done(2.2);
      }
    } else if (spd === 'storm') {
      stop(f); R.anim = 1 - R.wt / A.storm.wind; R.wt -= dt;
      if (R.wt <= 0) {
        const Ld = lead(tg, 0.3), q = G.world.nearFloor(Ld.x, Ld.y, 2); G.road.ents.push({ type: 'blizz', x: q.x, y: q.y, t: 0, warn: A.storm.warn, life: A.storm.life, r: A.storm.r, tick: 0, owner: f });
        if (ph2) { const a = Math.random() * PI2, q2 = G.world.nearFloor(q.x + Math.cos(a) * 340, q.y + Math.sin(a) * 340, 3); G.road.ents.push({ type: 'blizz', x: q2.x, y: q2.y, t: 0, warn: A.storm.warn + 0.3, life: A.storm.life, r: A.storm.r * 0.8, tick: 0, owner: f }); }
        snd('el_reson', 0.6); done(2.4);
      }
    } else if (spd === 'press') {
      stop(f); R.anim = 1 - R.wt / A.press.wind; R.wt -= dt;
      if (R.wt <= 0) {
        G.shake(10); snd('boom', 0.8); snd('el_shock', 0.8); R.hitT = 0.4;
        G.road.ents.push({ type: 'wave', x: f.x, y: f.y + 14, r: 20, maxR: A.press.R, spd: 560, hit: new Set(), dmg: A.press.dmg, owner: f, t: 0 });
        if (ph2) G.later(0.45, function () { if (f.alive) G.road.ents.push({ type: 'wave', x: f.x, y: f.y + 14, r: 20, maxR: A.press.R, spd: 560, hit: new Set(), dmg: A.press.dmg, owner: f, t: 0 }); });
        G.fx('burst', f.x, f.y + 20, { col: '#d8ffe9', n: 26, life: 0.8 }); done(2.0);
      }
    } else if (spd === 'tired' || spd === 'rec') { stop(f); R.rt -= dt; R.anim = 1; if (R.rt <= 0) setSt(f, 'idle'); }
    else setSt(f, 'idle');
  };

  // ================= entités : tornade, tempête, traînée de vent =================
  const eu0 = WB.roadEntsUpdate;
  WB.roadEntsUpdate = function (G, dt) {
    eu0.apply(this, arguments);
    const R = G.road, E = R.ents, ps = H.players(G);
    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i]; let dead = false;
      if (e.type === 'twister') {
        e.t += dt; let best = null, bd = 1e9; for (const p of ps) { const d = H.dist(e, p); if (d < bd) { bd = d; best = p; } }
        if (best) { const dx = best.x - e.x, dy = best.y - e.y, l = Math.hypot(dx, dy) || 1, sp = 96 + Math.min(40, e.t * 8), wv = Math.sin(e.t * 2 + e.ph) * 50, nx = e.x + (dx / l * sp - dy / l * wv * 0.4) * dt, ny = e.y + (dy / l * sp + dx / l * wv * 0.4) * dt; if (!G.world.solidAt(nx, e.y)) e.x = nx; if (!G.world.solidAt(e.x, ny)) e.y = ny; }
        e.tick -= dt; for (const p of ps) { const d = H.dist(e, p); if (d < e.r + p.r) { if (e.tick <= 0) { H.hurt(G, p, A.twist.dmg, e.owner, { noShield: false }); G.fx('burst', p.x, p.y, { col: '#bfffe0', n: 8, life: 0.4 }); } if (!p.st.jump) G.knock(p, (e.x - p.x) / (d || 1), (e.y - p.y) / (d || 1), 90 * dt * 60 * 0.12); } }
        if (e.tick <= 0) e.tick = 0.5;
        if (e.t > e.life || (e.owner && !e.owner.alive)) { dead = true; G.fx('burst', e.x, e.y, { col: '#bfffe0', n: 14, life: 0.5 }); }
      } else if (e.type === 'blizz') {
        e.t += dt; if (e.t > e.warn) { e.tick -= dt; if (e.tick <= 0) { e.tick = 0.6; for (const p of ps) if (H.dist(e, p) < e.r + p.r * 0.4) H.hurt(G, p, A.storm.dmg, e.owner, { noShield: false }); } }
        if (e.t > e.warn + e.life || (e.owner && !e.owner.alive)) dead = true;
      } else if (e.type === 'gust') { e.t += dt; if (e.t > e.life) dead = true; }
      if (dead) E.splice(i, 1);
    }
  };
  const gd0 = WB.drawTrails;
  WB.drawTrails = function (ctx, G, time) {
    if (gd0) gd0(ctx, G, time);
    const R = G.road; if (!R) return;
    for (const f of R.foes) if (f.alive && f.road.cls === 'blizzard' && f.road.st === 'dwind' && f.road.cdir) {   // couloir de la ruée
      const r = f.road, a = 0.18 + 0.4 * r.anim, d = r.cdir, len = A.dash.sp * A.dash.t; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(Math.atan2(d.y, d.x));
      ctx.fillStyle = 'rgba(120,255,185,' + a * 0.6 + ')'; ctx.fillRect(0, -f.r, len, f.r * 2); ctx.strokeStyle = 'rgba(230,255,240,' + (0.5 + 0.4 * Math.sin(time * 16)) + ')'; ctx.lineWidth = 3; ctx.strokeRect(0, -f.r, len, f.r * 2); ctx.restore();
    }
    for (const e of R.ents) {
      if (e.type === 'blizz') {
        const warn = e.t < e.warn, a = warn ? 0.14 + 0.1 * Math.sin(time * 14) : 0.32; ctx.save(); ctx.fillStyle = 'rgba(200,235,255,' + a + ')'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, PI2); ctx.fill();
        ctx.strokeStyle = warn ? 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(time * 14)) + ')' : 'rgba(235,250,255,.75)'; ctx.lineWidth = warn ? 4 : 2.5; ctx.setLineDash(warn ? [14, 10] : []); ctx.stroke(); ctx.setLineDash([]);
        if (!warn) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (let k = 0; k < 14; k++) { const ang = k * 0.45 + time * 2.2, r0 = (k * 37 % e.r) * 0.95; ctx.beginPath(); ctx.arc(e.x, e.y, r0 + 6, ang, ang + 0.6); ctx.stroke(); } }
        ctx.restore();
      } else if (e.type === 'gust') { const u = e.t / e.life; ctx.save(); ctx.strokeStyle = 'rgba(235,255,245,' + 0.55 * (1 - u) + ')'; ctx.lineWidth = 4 * (1 - u); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.dx * 60, e.y - e.dy * 60); ctx.stroke(); ctx.restore(); }
    }
  };
  const hd0 = WB.drawHands;
  WB.drawHands = function (ctx, G, time) {
    if (hd0) hd0(ctx, G, time);
    const R = G.road; if (!R) return;
    for (const e of R.ents) if (e.type === 'twister') {   // entonnoir de vent : anneaux superposés qui tournent
      const u = Math.min(1, e.t / 0.6), fade = Math.min(1, (e.life - e.t) / 0.8); ctx.save(); ctx.translate(e.x, e.y);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 4, e.r * 0.9, e.r * 0.3, 0, 0, PI2); ctx.fill();
      for (let k = 0; k < 9; k++) { const v = k / 8, y = -v * 120 * u, w = (16 + v * 46) * u, ph = time * 8 + k * 1.1; ctx.strokeStyle = 'rgba(' + (170 + k * 8) + ',255,' + (205 + k * 4) + ',' + (0.8 - v * 0.35) * fade + ')'; ctx.lineWidth = 6 - v * 3; ctx.beginPath(); ctx.ellipse(Math.sin(ph) * 3, y, w, w * 0.3, 0, 0.2 + Math.sin(ph) * 0.2, PI2 - 0.2); ctx.stroke(); }
      ctx.fillStyle = 'rgba(150,235,175,' + 0.9 * fade + ')'; for (let k = 0; k < 6; k++) { const a = time * 5 + k * 1.05, v = (k * 0.17 + time * 0.4) % 1; ctx.beginPath(); ctx.ellipse(Math.cos(a) * (14 + v * 40), -v * 110, 5, 2.4, a, 0, PI2); ctx.fill(); }
      ctx.restore();
    }
  };

  // ================= pierres des murmures (rendu) =================
  const io0 = WB.roadIceObjDraw;
  WB.roadIceObjDraw = function (ctx, o, time) {
    if (o.type === 'stone') {
      ctx.save(); ctx.translate(o.x, o.y); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 22, 26, 8, 0, 0, PI2); ctx.fill();
      const lit = o.done ? 1 : o.p; ctx.fillStyle = '#6d7f94'; ctx.strokeStyle = '#26323f'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-18, 22); ctx.lineTo(-14, -26); ctx.lineTo(0, -38); ctx.lineTo(14, -26); ctx.lineTo(18, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(120,255,185,' + (0.35 + 0.65 * lit) + ')'; ctx.lineWidth = 2.6; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, -8 + k * 11, 7 + k * 2, Math.PI * 0.1 + time * 2 + k, Math.PI * 1.3 + time * 2 + k); ctx.stroke(); }
      const gr = ctx.createRadialGradient(0, -8, 2, 0, -8, 40 + lit * 30); gr.addColorStop(0, 'rgba(150,255,200,' + (0.25 + lit * 0.5) + ')'); gr.addColorStop(1, 'rgba(60,220,150,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, -8, 70, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      if (!o.done && o.locked) { ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -4, 34, 0, PI2); ctx.stroke(); }
      if (o.p > 0 && !o.done) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -4, 40, -Math.PI / 2, -Math.PI / 2 + PI2 * o.p); ctx.stroke(); }
      ctx.restore(); return true;
    }
    if (o.type === 'key') {
      if (o.taken) return true; ctx.save(); ctx.translate(o.x, o.y + Math.sin(time * 3) * 4); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, 60); gr.addColorStop(0, 'rgba(180,255,215,.8)'); gr.addColorStop(1, 'rgba(60,220,150,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 60, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#2f9a62'; ctx.fillStyle = '#e9fff2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-10, 0, 10, 0, PI2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2f9a62'; ctx.beginPath(); ctx.arc(-10, 0, 4, 0, PI2); ctx.fill();
      ctx.fillStyle = '#e9fff2'; ctx.beginPath(); ctx.rect(0, -3, 24, 6); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.rect(16, 3, 4, 8); ctx.rect(8, 3, 4, 6); ctx.fill(); ctx.stroke();
      if (o.p > 0) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(2, 0, 34, -Math.PI / 2, -Math.PI / 2 + PI2 * o.p); ctx.stroke(); }
      ctx.restore(); return true;
    }
    return io0 ? io0(ctx, o, time) : false;
  };

  // ================= mission de la Zone 2 =================
  WB.ROAD_ACTS.foret = function (G, R, W) {
    const P = W.pts, K = WB.roadKit, TSZ = K.TS; let stonesDone = 0, bossF = null, ph2said = false;
    const say = (w, t, d) => K.say(R, w, t, d);
    const sp = (list, group, alert) => { for (const e of list) { const p = W.nearFloor(e[1] * TSZ + TSZ / 2, e[2] * TSZ + TSZ / 2, 3); WB.roadSpawn(G, e[0], p.x, p.y, { group: group, alert: alert !== false }); } };
    const guards = [   // gardes de chaque pierre (apparaissent quand l'équipe s'approche)
      { g: 'gs0', at: [27, 4], list: [['esprit', 24, 4], ['esprit', 30, 4], ['loup', 27, 6]] },
      { g: 'gs1', at: [49, 18], list: [['chasseur', 44, 18], ['chasseur', 52, 20], ['chasseur', 47, 26], ['loup', 46, 22]] },
      { g: 'gs2', at: [30, 39], list: [['esprit', 24, 38], ['esprit', 34, 38], ['esprit', 30, 41], ['loup', 28, 38], ['loup', 33, 38]] }
    ];
    P.stones.forEach((s, i) => R.objs.push({ type: 'stone', id: i, x: s.x, y: s.y, p: 0, done: false, spawned: false, locked: false }));
    R.stats.stones = 0;
    return [
      { txt: 'Entre dans la clairière des loups', marks: () => [P.glade], init() { R.stormTo = 0.35; K.banner(R, 'ZONE 2', 'La Forêt des Murmures'); say('Narrateur', 'Une forêt morte sous la neige. Le vent murmure entre les troncs, et quelque chose te suit dans la blancheur.', 5); }, upd(G, R, dt) { return K.hold(G, R, 'gl', P.glade, 200, 0.7, dt); } },
      { txt: 'Repousse la meute de loups', marks: () => K.foesOf(G, 'pack').slice(0, 3), sub: () => 'Loups restants : ' + K.foesOf(G, 'pack').length,
        init() { R.stormTo = 0.55; const e = K.extra(G); sp([['loup', 22, 16], ['loup', 22, 28], ['loup', 31, 16], ['loup', 31, 28], ['loup', 26, 15], ['loup', 28, 29]].concat(e ? [['loup', 24, 22]] : []), 'pack', true); G.sfx('el_hcharge2', 0.6); say('Narrateur', 'Des loups des neiges bondissent hors des arbres. Ils attaquent à plusieurs : reste dos à un rocher.', 4.5); },
        upd() { return K.foesOf(G, 'pack').length === 0; } },
      { txt: 'Active les 3 pierres des murmures', marks: () => R.objs.filter(o => o.type === 'stone' && !o.done), sub: () => 'Pierres actives : ' + stonesDone + '/3',
        init() { R.stormTo = 0.4; say('Narrateur', 'Trois pierres dressées gardent le passage vers le cœur de la forêt : au nord, à l\'est et au sud. Chacune est veillée.', 5); },
        upd(G, R, dt) {
          for (const o of R.objs) {
            if (o.type !== 'stone' || o.done) continue; const gd = guards[o.id], pl = K.party(G);
            if (!o.spawned && pl.some(p => Math.hypot(p.x - o.x, p.y - o.y) < 620)) { o.spawned = true; sp(gd.list, gd.g, true); K.banner(R, 'GARDES', ['Des esprits veillent la pierre du nord', 'Des chasseurs tiennent la pierre de l\'est', 'Une meute et des esprits gardent la pierre du sud'][o.id]); G.sfx('el_hcharge2', 0.6); }
            o.locked = o.spawned && K.foesOf(G, gd.g).length > 0;
            const key = 'st' + o.id, h = R.hold[key] || 0, ok = !o.locked && o.spawned || (!o.spawned && false) ? K.nearPt(G, o, 100) : false;
            R.hold[key] = ok ? Math.min(2, h + dt) : Math.max(0, h - dt * 1.5); o.p = R.hold[key] / 2;
            if (o.p >= 1) { o.done = true; stonesDone++; R.stats.stones = stonesDone; R.xp += 10; G.sfx('levelup', 0.7); G.shake(4); G.fx('ring', o.x, o.y, { r: 140, col: '#9dffb0', life: 0.6, w: 7 }); G.fx('burst', o.x, o.y, { col: '#bfffe0', n: 24, life: 0.8 }); G.text(o.x, o.y - 60, 'Pierre éveillée ! (' + stonesDone + '/3)', '#9dffb0', 17); say('Murmure', ['« Il fut notre ami... »', '« Le vent est enchaîné... »', '« Libère-le avant qu\'il ne soit trop tard. »'][stonesDone - 1], 4); }
          }
          return stonesDone >= 3;
        } },
      { txt: 'Franchis la porte vers la clairière du Gardien', marks: () => [P.arenaIn],
        init() { R.stormTo = 0.5; for (const [x, y] of W.gate) W.g[y * GW + x] = 0; G.sfx('el_tp', 0.7); G.shake(5); G.fx('ring', P.gateAt.x, P.gateAt.y, { r: 150, col: '#bfffe0', life: 0.7, w: 8 }); K.banner(R, 'LA VOIE S\'OUVRE', 'Le Gardien du Blizzard attend'); say('Murmure', 'Les pierres s\'éclairent. Un hurlement de vent venu de l\'est : le Gardien du Blizzard est corrompu par le Zéro Éternel.', 5.5); },
        upd(G, R, dt) { return K.hold(G, R, 'ar', P.arenaIn, 150, 0.8, dt); } },
      { txt: 'Terrasse le Gardien du Blizzard', marks: () => bossF && bossF.alive ? [bossF] : [], sub: () => bossF && bossF.alive ? 'Gardien : ' + Math.max(0, Math.round(bossF.hp / bossF.maxhp * 100)) + ' %' : '',
        init() {
          R.stormTo = 1; K.banner(R, 'BOSS', 'Le Gardien du Blizzard'); G.sfx('el_reson', 0.9); G.shake(8);
          bossF = WB.roadSpawn(G, 'blizzard', P.arena.x + 130, P.arena.y, { alert: true, group: 'boss' }); R.boss = bossF; R.bossName = 'Le Gardien du Blizzard';
          for (const p of K.party(G)) p.st.invuln = Math.max(p.st.invuln || 0, 2);
        },
        upd(G, R, dt) {
          if (!R.introB) { R.introB = WB.roadScene.run(G, R, 'a2f_blizzard', () => { const a = [{ cam: [G.player, bossF], snap: true }, { face: bossF, to: G.player }, { say: ['Gardien du Blizzard', 'Le froid... me tient... Fuis, ou brise-moi !'], dur: 4.5 }, { cam: G.player, snap: true }]; a.hold = [bossF]; return a; }, dt); return false; }
          if (bossF && bossF.alive && !ph2said && bossF.hp < bossF.maxhp * 0.5) { ph2said = true; K.banner(R, 'LE VENT SE DÉCHAÎNE', 'Les attaques s\'enchaînent plus vite'); G.shake(8); G.sfx('el_reson', 0.8); say('Gardien du Blizzard', 'Plus fort... Le Zéro me pousse... Frappe encore !', 4); R.stormTo = 1; }
          return !!bossF && !bossF.alive;
        } },
      { txt: 'Libère le Gardien et prends la clé', marks: () => R.objs.filter(o => o.type === 'key' && !o.taken),
        init() {
          const x = bossF.x, y = bossF.y; R.boss = null; R.stormTo = 0.2; R.objs.push({ type: 'key', x: x, y: y, p: 0, taken: false });
          K.banner(R, 'LE GARDIEN EST LIBÉRÉ', 'La corruption quitte le vent'); G.sfx('levelup', 0.9); G.fx('ring', x, y, { r: 220, col: '#bfffe0', life: 1, w: 9 });
        },
        upd(G, R, dt) {
          const k = R.objs.find(o => o.type === 'key'); if (!k) return false;
          if (!R.freedB) { R.freedB = WB.roadScene.run(G, R, 'a2f_libere', () => [{ cam: [G.player, k], snap: true }, { say: ['Gardien du Blizzard', 'Merci... Je suis libre. Prends la clé du Blizzard : elle ouvre la route du Dieu du Zéro Éternel.'], dur: 6 }, { cam: G.player, snap: true }], dt); return false; }
          const h = R.hold.key || 0, ok = K.nearPt(G, k, 90); R.hold.key = ok ? Math.min(1.6, h + dt) : Math.max(0, h - dt); k.p = R.hold.key / 1.6;
          if (k.p >= 1 && !k.taken) { k.taken = true; const r = WB.roadSave(); r.keys = r.keys || {}; r.keys.blizzard = 1; r.guardians = r.guardians || {}; r.guardians.blizzard = 'freed'; R.stats.keys = (R.stats.keys || 0) + 1; R.newUnlock.push('Clé du Blizzard'); G.sfx('levelup', 0.9); G.text(k.x, k.y - 60, 'Clé du Blizzard obtenue', '#9dffb0', 18); if (WB.ui && WB.ui.commit) WB.ui.commit(); return true; }
          return false;
        } }
    ].map((s, i, a) => { if (i === a.length - 1) s.last = true; return s; });
  };
})(window.WB);
