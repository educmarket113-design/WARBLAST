'use strict';
// Road Game, niveau 2, zones 4 et 5 : LE LAC DES MILLE REFLETS (Gardien du Givre) et LES JARDINS DE CRISTAL (Gardien du Froid Absolu).
// Contient : cartes, glace fragile, ennemis des deux zones, IA des deux gardiens, missions. Les gardiens utilisent les sprites guerrier et colosse.
// Valeurs de vie, dégâts et tailles : provisoires, à régler après essais.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, GW = 72, GH = 44, PI2 = Math.PI * 2;
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const L2 = WB.ROAD_LEVELS[1], FP = WB.FOE, AIt = WB.ROAD_AI, BD = WB.ROAD_BODY, H = WB.ROAD_H;
  L2.acts[3] = { id: 'z4', name: 'Zone 4', sub: 'Le Lac des Mille Reflets', map: 'lac' };
  L2.acts[4] = { id: 'z5', name: 'Zone 5', sub: 'Les Jardins de Cristal', map: 'jardin' };
  WB.ROAD_MAP_THEME.lac = 'ice'; WB.ROAD_MAP_THEME.jardin = 'ice';

  // ================= ennemis =================
  FP.serpent = { name: 'Serpent de glace', hp: 74, r: 16, speed: 300, aggro: 900, dmg: 12, wind: 0.26, reach: 54, rec: 0.38, cd: 0.3 };
  FP.cristalin = Object.assign({}, FP.guard, { name: 'Gardien de cristal' });
  FP.reflet = Object.assign({}, FP.mage, { name: 'Reflet du lac' });
  FP.golem = Object.assign({}, FP.brute, { name: 'Golem de cristal', hp: 640, dmg: 40 });
  FP.sentinelle = Object.assign({}, FP.archer, { name: 'Sentinelle de cristal', hp: 126, dmg: 18 });
  FP.givreur = Object.assign({}, FP.mage, { name: 'Givreur', hp: 200, zoneR: 115 });
  FP.fleur = { name: 'Fleur prédatrice', hp: 150, r: 20, speed: 0, aggro: 640, dmg: 9, wind: 0.7, reach: 210, rec: 0.5, cd: 2.8 };
  FP.givre = { name: 'Le Gardien du Givre', hp: 4200, r: 36, speed: 190, dmg: 28, scale: 1, aggro: 1300, mini: true };
  FP.froid = { name: 'Le Gardien du Froid Absolu', hp: 4800, r: 42, speed: 168, dmg: 30, scale: 1, aggro: 1300, mini: true };
  WB.BOSS_CLS.givre = 1; WB.BOSS_CLS.froid = 1;
  AIt.serpent = AIt.soldier; AIt.cristalin = AIt.guard; AIt.reflet = AIt.mage; AIt.golem = AIt.brute; AIt.sentinelle = AIt.archer; AIt.givreur = AIt.mage;
  BD.cristalin = BD.guard; BD.reflet = BD.mage; BD.golem = BD.brute; BD.sentinelle = BD.archer; BD.givreur = BD.mage;

  BD.serpent = function (ctx, o) {   // serpent de glace : tête ronde, corps en S qui ondule, langue
    const d = o.dir, t = o.t, a = o.act > 0 ? 1 : (o.st === 'wind' ? o.anim : 0), sw = o.moving ? 5 : 2, lunge = a * 9 * d;
    ctx.save(); ctx.translate(lunge, 0); ctx.strokeStyle = '#1f4a6b'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let k = 7; k >= 0; k--) { const u = k / 7, x = -d * (4 + u * 34) + Math.sin(t * 7 + k * 0.9) * sw * u, y = 12 + Math.cos(t * 6 + k) * 2 * u, r = 11 - u * 7; ctx.fillStyle = k % 2 ? '#8fd0f0' : '#b8e6fa'; ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#c9ecff'; ctx.beginPath(); ctx.ellipse(d * 4, -2, 15, 13, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8f8ff'; ctx.beginPath(); ctx.ellipse(d * 6, 5, 9, 6, 0, 0, PI2); ctx.fill();
    ctx.fillStyle = '#ffd24a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * 4 + s * 6, -6, 3, 3.6, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(d * 5 + s * 6, -6, 1.1, 3, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#ffd24a'; }
    if (a > 0.2 || o.hurt) { ctx.fillStyle = '#2a0710'; ctx.beginPath(); ctx.ellipse(d * 12, 3, 6, 2 + a * 4, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(d * 9, 1); ctx.lineTo(d * 10, 7); ctx.lineTo(d * 12, 1); ctx.fill(); }
    else { ctx.strokeStyle = '#e24a6a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d * 17, 4); ctx.lineTo(d * (23 + Math.sin(t * 12) * 2), 4); ctx.stroke(); }
    ctx.fillStyle = '#e4f6ff'; for (const [x, h] of [[-3, 9], [4, 11], [-9, 7]]) { ctx.beginPath(); ctx.moveTo(x - 3, -12); ctx.lineTo(x, -12 - h); ctx.lineTo(x + 3, -12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3a79a3'; ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.restore();
  };
  BD.fleur = function (ctx, o) {   // fleur prédatrice : tige, grande corolle de pétales de cristal qui s'ouvre, bouche ronde
    const t = o.t, a = o.st === 'wind' ? o.anim : (o.act > 0 ? 1 : 0), open = 0.25 + a * 0.75;
    ctx.save(); ctx.translate(0, 6); ctx.strokeStyle = '#1d5a43'; ctx.fillStyle = '#4fbf8a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-4, 24); ctx.quadraticCurveTo(-8 + Math.sin(t * 2) * 2, 8, 0, -4); ctx.lineTo(5, -4); ctx.quadraticCurveTo(0, 8, 5, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 13, 14, 10, 4, s * 0.5, 0, PI2); ctx.fill(); ctx.stroke(); }
    for (let k = 0; k < 7; k++) { const ang = -Math.PI / 2 + (k - 3) * (0.34 + open * 0.22), len = 24 + open * 10; ctx.fillStyle = k % 2 ? '#cfeeff' : '#9fd8f5'; ctx.strokeStyle = '#3a79a3'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.cos(ang - 0.2) * len * 0.7, -6 + Math.sin(ang - 0.2) * len * 0.7); ctx.lineTo(Math.cos(ang) * len, -6 + Math.sin(ang) * len); ctx.lineTo(Math.cos(ang + 0.2) * len * 0.7, -6 + Math.sin(ang + 0.2) * len * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#e24a8a'; ctx.strokeStyle = '#4a0f2a'; ctx.beginPath(); ctx.ellipse(0, -6, 12, 10 + open * 3, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a0710'; ctx.beginPath(); ctx.ellipse(0, -4, 7, 4 + open * 5, 0, 0, PI2); ctx.fill(); ctx.fillStyle = '#fff'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 3 - 1.5, -4 - open * 4); ctx.lineTo(k * 3, -4 - open * 4 + 4); ctx.lineTo(k * 3 + 1.5, -4 - open * 4); ctx.fill(); }
    ctx.fillStyle = '#ffd24a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 5, -14, 2.4, 0, PI2); ctx.fill(); }
    ctx.restore();
  };

  // la fleur piège : racines qui retiennent les joueurs proches
  AIt.fleur = function (G, f, tg, dt, P) {
    const R = f.road, { stop, face, setSt, cdReady, dist, hurt, snd, players } = H;
    stop(f); f.vx = f.vy = 0;
    if (R.st === 'idle') { if (tg) face(f, tg); if (tg && dist(f, tg) < P.reach && cdReady(f, 'act')) { setSt(f, 'wind', P.wind); R.wt = P.wind; snd('el_hcharge', 0.4); } else if (!R.st) setSt(f, 'idle'); return; }
    if (R.st === 'wind') {
      R.wt -= dt; R.anim = 1 - R.wt / P.wind;
      if (R.wt <= 0) {
        for (const p of players(G)) if (dist(f, p) < P.reach + p.r) { hurt(G, p, P.dmg, f, { root: 1.3 }); G.road.ents.push({ type: 'bind', who: p, t: 0, life: 1.3 }); G.fx('burst', p.x, p.y, { col: '#cfe9ff', n: 12, life: 0.5 }); }
        G.fx('ring', f.x, f.y, { r: P.reach, col: '#9fd8f5', life: 0.5, w: 5 }); snd('el_shock', 0.5); R.cd.act = P.cd; setSt(f, 'rec', 0); R.rt = P.rec; R.hitT = 0.3;
      }
      return;
    }
    if (R.st === 'rec') { R.rt -= dt; if (R.rt <= 0) setSt(f, 'idle'); return; }
    setSt(f, 'idle');
  };

  // ================= gardiens : sprites + IA commune =================
  function wrapSprite(key, kk, atkKey) {
    const SH = WB.SHEETS, fallback = BD.gardien;
    return function (ctx, o) {
      if (!WB.imgReady || !WB.imgReady(key)) return fallback(ctx, o);
      const D = SH[key], FW = D.fw, dir = o.dir || 1, t = o.t || 0; let img, col, row = 0;
      if (o.dead || o.hurt) { img = WB.IMG[key]; col = D.FR.hurt; }
      else if (o.st === 'wind' && D.FR[atkKey] != null) { img = WB.IMG[key]; col = D.FR[atkKey] + Math.min(2, Math.floor((o.anim || 0) * 2.99)); }
      else if (o.moving && WB.imgReady(key + '8')) { img = WB.IMG[key + '8']; row = dir > 0 ? 0 : 4; col = (Math.floor((o.walk || 0) * 0.55) % 6 + 6) % 6; }
      else { img = WB.IMG[key]; col = D.FR.idle + (Math.floor(t * 5) % 4); }
      const en = o.st === 'wind' ? (o.anim || 0) : (o.glow || 0);
      ctx.save();
      if (en > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, -10, 6, 0, -10, 80); g.addColorStop(0, 'rgba(150,220,255,' + 0.5 * en + ')'); g.addColorStop(1, 'rgba(150,220,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -10, 80, 0, PI2); ctx.fill(); ctx.restore(); }
      ctx.translate(0, 24); if (o.st === 'dash') ctx.rotate(dir * 0.16);
      ctx.scale(kk, kk); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, col * FW, row * FW, FW, FW, -FW / 2, -(FW - 8), FW, FW); ctx.restore();
    };
  }
  BD.givre = wrapSprite('guerrier', 0.78, 'strike');
  BD.froid = wrapSprite('colosse', 0.84, 'erupt');

  const alive = (G, type) => G.road.ents.filter(e => e.type === type).length;
  function guardian(cfg) {
    const A = cfg.A;
    return function (G, f, tg, dt, P) {
      const R = f.road, ph2 = f.hp < f.maxhp * 0.5, { steer, stop, face, setSt, cdReady, lead, idle, dist, hurt, snd, players } = H;
      if (R.seq == null) { R.seq = 0; R.cd.act = 2; }
      if (!tg) { idle(G, f, dt); return; }
      const d = dist(f, tg); face(f, tg);
      const done = cd => { setSt(f, 'rec', 0); R.rt = 0.7; R.cd.act = cd * (ph2 ? 0.65 : 1); };
      if (ph2 && !R.ph2said) { R.ph2said = true; if (cfg.onPhase2) cfg.onPhase2(G, f); }
      if (R.st === 'idle') {
        if (d < cfg.keep - 60) { const a = Math.atan2(f.y - tg.y, f.x - tg.x) + R.bias * 0.7, q = G.world.nearFloor(f.x + Math.cos(a) * 180, f.y + Math.sin(a) * 180, 2); steer(G, f, q.x, q.y, dt, 10); }
        else if (d > cfg.keep + 140) steer(G, f, tg.x, tg.y, dt, 330);
        else { const a = Math.atan2(tg.y - f.y, tg.x - f.x) + R.bias * 1.4, q = G.world.nearFloor(f.x + Math.cos(a) * 140, f.y + Math.sin(a) * 140, 2); steer(G, f, q.x, q.y, dt, 10); }
        if (cdReady(f, 'act')) {
          const seq = ph2 ? cfg.seq2 : cfg.seq1; let k = cfg.pick ? cfg.pick(f, ph2, R) : seq[R.seq++ % seq.length];
          if (k === 'dash' && (d < 120 || !G.world.los(f.x, f.y, tg.x, tg.y))) k = cfg.alt;
          if (k === 'zone' && alive(G, 'blizz') >= 2) k = cfg.alt;
          R.atk = k; const a = A[k]; setSt(f, 'wind', a.wind); R.wt = a.wind; R.anim = 0; R.cdir = null;
          if (k === 'ring') G.road.ents.push({ type: 'flashRing', x: f.x, y: f.y, t: 0, life: a.wind, r: 200 });
          snd('el_hcharge', 0.6);
        }
        return;
      }
      if (R.st === 'wind') {
        stop(f); const a = A[R.atk]; R.wt -= dt; R.anim = 1 - R.wt / a.wind;
        if (R.atk === 'dash' && R.wt > 0.25) { const Ld = lead(tg, 0.3), dx = Ld.x - f.x, dy = Ld.y - f.y, l = Math.hypot(dx, dy) || 1; R.cdir = { x: dx / l, y: dy / l }; }
        if (R.wt > 0) return;
        const k = R.atk; G.shake(5);
        if (k === 'dash') { if (cfg.dashCombo) R.dashCount = 0; setSt(f, 'dash', 0); R.ct = a.t; R.chit = new Set(); R.cdir = R.cdir || { x: f.face.x, y: f.face.y }; snd('el_shock', 0.5); return; }
        if (k === 'spikes') {   // rangées de pointes : visée anticipée, impact resserré et zone de frappe élargie
          const Ld = lead(tg, 0.38), base = Math.atan2(Ld.y - f.y, Ld.x - f.x), lines = ph2 ? [-0.24, 0, 0.24] : [0];
          for (const off of lines) for (let i = 0; i < a.n; i++) { const q = G.world.nearFloor(f.x + Math.cos(base + off) * (70 + i * a.gap), f.y + Math.sin(base + off) * (70 + i * a.gap), 2); G.road.ents.push({ type: 'strike', x: q.x, y: q.y, t: -(i * 0.065), warn: a.warn || 0.42, life: (a.warn || 0.42) + 0.5, r: a.r, dmg: a.dmg, owner: f, done: false }); }
          done(1.8); return;
        }
        if (k === 'execution') { // exécution du roi-gelé : salve de lames géantes sur la trajectoire anticipée des joueurs
          const targets = players(G), count = ph2 ? 5 : 3;
          for (const p of targets) { const Lp = lead(p, 0.42); for (let i = 0; i < count; i++) { const spread = (i - (count - 1) / 2) * (ph2 ? 76 : 92), dx = Lp.x - f.x, dy = Lp.y - f.y, len = Math.hypot(dx, dy) || 1, px = -dy / len, py = dx / len, q = G.world.nearFloor(Lp.x + px * spread, Lp.y + py * spread, 3); G.road.ents.push({ type: 'strike', x: q.x, y: q.y, t: -(i * 0.07), warn: 0.58, life: 1.12, r: a.r, dmg: a.dmg, owner: f, done: false }); } }
          G.shake(8); snd('el_reson', 0.85); done(2.6); return;
        }
        if (k === 'ring') {
          G.shake(10); snd('boom', 0.8); snd('el_shock', 0.8); R.hitT = 0.4;
          G.road.ents.push({ type: 'wave', x: f.x, y: f.y + 14, r: 20, maxR: a.R, spd: 540, hit: new Set(), dmg: a.dmg, owner: f, t: 0 });
          if (ph2) G.later(0.45, function () { if (f.alive) G.road.ents.push({ type: 'wave', x: f.x, y: f.y + 14, r: 20, maxR: a.R, spd: 540, hit: new Set(), dmg: a.dmg, owner: f, t: 0 }); });
          G.fx('burst', f.x, f.y + 20, { col: '#e4f6ff', n: 26, life: 0.8 }); done(2.0); return;
        }
        if (k === 'rain') {   // pluie de pointes : cercles d'avertissement répartis autour de la cible
          const n = a.n + (ph2 ? 3 : 0);
          for (let i = 0; i < n; i++) { const an = Math.random() * PI2, rr = i === 0 ? 0 : 60 + Math.random() * 230, q = G.world.nearFloor(tg.x + Math.cos(an) * rr, tg.y + Math.sin(an) * rr, 2); G.road.ents.push({ type: 'strike', x: q.x, y: q.y, t: -(i * 0.13), warn: 0.95, life: 1.3, r: a.r, dmg: a.dmg, owner: f, done: false }); }
          done(2.4); return;
        }
        if (k === 'zone') {   // champ de froid : zone de neige à l'endroit où se tient la cible (deux zones en phase 2)
          const Ld = lead(tg, 0.3), q = G.world.nearFloor(Ld.x, Ld.y, 2); G.road.ents.push({ type: 'blizz', x: q.x, y: q.y, t: 0, warn: 1.1, life: 4.6, r: 270, tick: 0, owner: f });
          if (ph2) { const an = Math.random() * PI2, q2 = G.world.nearFloor(q.x + Math.cos(an) * 330, q.y + Math.sin(an) * 330, 3); G.road.ents.push({ type: 'blizz', x: q2.x, y: q2.y, t: 0, warn: 1.4, life: 4.6, r: 220, tick: 0, owner: f }); }
          snd('el_reson', 0.6); done(2.4); return;
        }
        if (cfg.extra && cfg.extra[k]) { cfg.extra[k](G, f, tg, a, ph2, done); return; }
        done(2); return;
      }
      if (R.st === 'dash') {
        const a = A.dash; R.ct -= dt; const dir = R.cdir, sp = a.sp * (ph2 ? 1.1 : 1); f.vx = dir.x * sp; f.vy = dir.y * sp; f.want.x = dir.x; f.want.y = dir.y; f.face.x = dir.x; f.face.y = dir.y;
        if (Math.random() < dt * 40) G.road.ents.push({ type: 'gust', x: f.x, y: f.y, t: 0, life: 0.5, dx: dir.x, dy: dir.y });
        let stopIt = false;
        for (const p of players(G)) if (!R.chit.has(p.id) && dist(f, p) < f.r + p.r + 6) { R.chit.add(p.id); hurt(G, p, a.dmg, f, { kb: { x: dir.x, y: dir.y, f: 560 }, stun: 0.3 }); G.shake(6); snd('el_shock', 0.6); }
        if (G.world.solidAt(f.x + dir.x * (f.r + 14), f.y + dir.y * (f.r + 14))) { stopIt = true; G.shake(7); G.fx('burst', f.x + dir.x * f.r, f.y + dir.y * f.r, { col: '#e9fff2', n: 16, life: 0.5 }); snd('boom', 0.5); }
        if (stopIt || R.ct <= 0) { f.vx = f.vy = 0; stop(f); if (cfg.dashCombo) { R.dashCount = (R.dashCount || 0) + 1; if (R.dashCount < 5) { R.cdir = { x: -dir.x, y: -dir.y }; R.ct = a.t; R.chit = new Set(); setSt(f, 'dash', 0); G.shake(3); snd('el_shock', 0.38); } else { R.dashCount = 0; done(2.8); } } else done(1.9); }
        return;
      }
      if (R.st === 'rec') { stop(f); R.rt -= dt; R.anim = 1; if (R.rt <= 0) setSt(f, 'idle'); return; }
      setSt(f, 'idle');
    };
  }
  WB.roadGuardian = guardian; WB.roadWrapSprite = wrapSprite;
  AIt.givre = guardian({
    keep: 300, alt: 'ring', seq1: ['spikes', 'dash', 'spikes', 'ring'], seq2: ['dash', 'spikes', 'ring', 'dash', 'spikes'],
    A: { dash: { wind: 0.8, t: 0.45, sp: 940, dmg: 32 }, spikes: { wind: 0.85, n: 6, gap: 70, r: 44, dmg: 26 }, ring: { wind: 0.95, R: 430, dmg: 26 } }
  });
  AIt.froid = guardian({
    keep: 340, alt: 'rain', seq1: ['ring', 'rain', 'zone', 'spikes'], seq2: ['rain', 'ring', 'zone', 'rain', 'spikes'],
    A: { spikes: { wind: 0.9, n: 5, gap: 80, r: 50, dmg: 28 }, ring: { wind: 1.05, R: 520, dmg: 30 }, rain: { wind: 0.9, n: 6, r: 62, dmg: 24 }, zone: { wind: 0.95 } }
  });

  // ================= glace fragile : craque si on y reste, se brise, revient après quelques secondes =================
  const eu0 = WB.roadEntsUpdate;
  WB.roadEntsUpdate = function (G, dt) {
    eu0.apply(this, arguments);
    const W = G.world, list = W && W.thin; if (!list) return;
    const ps = H.players(G);
    for (const th of list) {
      const x0 = th.tx * TS, y0 = th.ty * TS, x1 = (th.tx + th.w) * TS, y1 = (th.ty + th.h) * TS;
      const inside = ps.filter(p => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1 && !(p.st && p.st.jump));
      if (th.s === 'ok') { th.load = inside.length ? th.load + dt : Math.max(0, th.load - dt * 1.5); if (th.load > 0.9) { th.s = 'crack'; th.t = 0; G.sfx('el_shock', 0.4); } }
      else if (th.s === 'crack') {
        th.t += dt; if (Math.random() < dt * 14) G.fx('burst', x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0), { col: '#e4f6ff', n: 3, life: 0.3 });
        if (th.t > 1.0) {
          th.s = 'broken'; th.t = 0; G.shake(5); G.sfx('boom', 0.5);
          for (let j = 0; j < th.h; j++) for (let i = 0; i < th.w; i++) W.g[(th.ty + j) * GW + th.tx + i] = 2;
          G.fx('burst', (x0 + x1) / 2, (y0 + y1) / 2, { col: '#bfe9ff', n: 26, life: 0.8 });
          for (const p of inside) { H.hurt(G, p, 18, null, { noShield: false }); const q = W.nearFloor(p.x, p.y, 5); p.x = q.x; p.y = q.y; G.text(p.x, p.y - 40, 'La glace cède', '#bfe9ff', 15); }
        }
      } else if (th.s === 'broken') {
        th.t += dt; if (th.t > 5 && !inside.length) { th.s = 'ok'; th.load = 0; for (let j = 0; j < th.h; j++) for (let i = 0; i < th.w; i++) W.g[(th.ty + j) * GW + th.tx + i] = 0; G.fx('ring', (x0 + x1) / 2, (y0 + y1) / 2, { r: 90, col: '#bfe9ff', life: 0.5, w: 5 }); }
      }
    }
  };

  // ================= rendu des objets : miroirs, graines de gel, glace fragile, plaques glissantes =================
  const io0 = WB.roadIceObjDraw;
  WB.roadIceObjDraw = function (ctx, o, time) {
    if (o.type === 'mirror' || o.type === 'seed') {
      ctx.save(); ctx.translate(o.x, o.y); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 24, 28, 8, 0, 0, PI2); ctx.fill();
      const lit = o.done ? 1 : o.p;
      if (o.type === 'mirror') {
        ctx.fillStyle = '#7a8aa0'; ctx.strokeStyle = '#26323f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -8, 24, 32, 0, 0, PI2); ctx.fill(); ctx.stroke();
        const g = ctx.createLinearGradient(-16, -30, 16, 14); g.addColorStop(0, o.done ? '#e9fff2' : '#bfe9ff'); g.addColorStop(0.5, o.done ? '#9dffb0' : '#6aa9d6'); g.addColorStop(1, '#e8f6ff'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -8, 18, 26, 0, 0, PI2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -22); ctx.lineTo(-3, -34); ctx.moveTo(4, 6); ctx.lineTo(10, -4); ctx.stroke();
      } else {
        for (const [x, h, w, col] of [[-12, 40, 9, '#9fd3f2'], [0, 58, 11, '#e4f6ff'], [13, 34, 8, '#86bfe6']]) { ctx.fillStyle = o.done ? '#bfffd0' : col; ctx.strokeStyle = '#356b94'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - w, 20); ctx.lineTo(x - w * 0.5, 20 - h * 0.8); ctx.lineTo(x, 20 - h); ctx.lineTo(x + w * 0.5, 20 - h * 0.8); ctx.lineTo(x + w, 20); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      }
      ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(0, -8, 2, 0, -8, 50 + lit * 30); gr.addColorStop(0, 'rgba(150,230,255,' + (0.2 + lit * 0.5) + ')'); gr.addColorStop(1, 'rgba(100,200,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, -8, 80, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      if (!o.done && o.locked) { ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -4, 38, 0, PI2); ctx.stroke(); }
      if (o.p > 0 && !o.done) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -4, 44, -Math.PI / 2, -Math.PI / 2 + PI2 * o.p); ctx.stroke(); }
      ctx.restore(); return true;
    }
    return io0 ? io0(ctx, o, time) : false;
  };
  const dt0 = WB.drawTrails;
  WB.drawTrails = function (ctx, G, time) {
    if (dt0) dt0(ctx, G, time);
    const list = G.world && G.world.thin; if (!list) return;
    for (const th of list) {   // plaque de glace fragile : claire quand elle tient, fissurée puis rouge à l'approche de la rupture
      if (th.s === 'broken') continue;
      const x = th.tx * TS, y = th.ty * TS, w = th.w * TS, h = th.h * TS, c = th.s === 'crack', a = c ? 0.45 + 0.3 * Math.sin(time * 30) : 0.28;
      ctx.save(); ctx.fillStyle = c ? 'rgba(255,170,150,' + a + ')' : 'rgba(235,250,255,' + a + ')'; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      ctx.strokeStyle = c ? 'rgba(255,120,100,.9)' : 'rgba(120,180,225,.8)'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.strokeRect(x + 3, y + 3, w - 6, h - 6); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(80,130,190,.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); const n = c ? 6 : 3; for (let k = 0; k < n; k++) { const sx = x + 14 + k * (w - 28) / n, sy = y + 12 + (k % 2) * (h - 24); ctx.moveTo(sx, sy); ctx.lineTo(sx + 14, sy + 16 - (k % 3) * 8); ctx.lineTo(sx + 4, sy + 30); } ctx.stroke();
      ctx.restore();
    }
  };

  // ================= carte du lac =================
  WB.ROAD_MAPS.lac = function (W, B) {
    B.rect(1, 1, GW - 2, GH - 2, 1);
    B.rect(12, 3, 38, 38, 2);                                   // le lac
    B.rect(2, 16, 9, 12, 0); B.rect(11, 21, 3, 2, 0);           // rive de départ et pont d'entrée
    B.rect(14, 18, 8, 8, 0);                                    // île 1 : les serpents
    B.rect(28, 6, 8, 8, 0); B.rect(28, 30, 8, 8, 0); B.rect(38, 18, 8, 8, 0);   // îles des trois miroirs
    B.rect(17, 10, 2, 8, 0); B.rect(17, 9, 11, 2, 0);           // île 1 vers le nord
    B.rect(17, 26, 2, 9, 0); B.rect(17, 34, 11, 2, 0);          // île 1 vers le sud
    B.rect(22, 21, 16, 2, 0);                                   // île 1 vers le centre
    B.rect(46, 21, 5, 2, 0);                                    // couloir vers la porte
    B.rect(52, 10, 18, 24, 0);                                  // clairière du Gardien
    for (const [x, y] of [[16, 19], [20, 24], [30, 8], [34, 12], [30, 36], [34, 32], [40, 20], [44, 24], [58, 14], [64, 14], [58, 30], [64, 30]]) B.set(x, y, 5);
    const px = B.px;
    const pts = W.pts = { start: px(5, 22), shore: px(8, 22), isle: px(17, 22), mirrors: [px(32, 10), px(32, 34), px(42, 22)], gateAt: px(51, 21), arenaIn: px(53, 22), arena: px(60, 22), exit: px(60, 22), caches: [px(20, 6), px(20, 38)], crates: [], ambush: [], elite: [] };
    W.thin = [[22, 9], [26, 9], [22, 34], [26, 34], [27, 21], [32, 21]].map(t => ({ tx: t[0], ty: t[1], w: 2, h: 2, s: 'ok', t: 0, load: 0 }));
    W.gate = []; for (let y = 21; y <= 22; y++) { B.set(51, y, 6); W.gate.push([51, y]); }
    W.spawns = [pts.start, px(4, 19), px(4, 25), px(7, 22)];
  };
  // ================= carte des jardins =================
  WB.ROAD_MAPS.jardin = function (W, B) {
    B.rect(1, 1, GW - 2, GH - 2, 1);
    B.rect(2, 18, 8, 8, 0); B.rect(10, 21, 4, 2, 0);            // arrivée et couloir
    B.rect(14, 10, 14, 24, 0);                                  // grande place
    B.rect(28, 13, 5, 2, 0); B.rect(33, 4, 14, 14, 0);          // jardin nord
    B.rect(28, 29, 5, 2, 0); B.rect(33, 26, 14, 14, 0);         // jardin sud
    B.rect(28, 21, 20, 2, 0);                                   // couloir vers la porte
    B.rect(49, 10, 21, 24, 0);                                  // clairière du Gardien
    for (const [x, y, w, h] of [[17, 13, 1, 5], [17, 26, 1, 5], [22, 17, 4, 1], [22, 26, 4, 1], [36, 7, 1, 5], [42, 10, 1, 5], [36, 30, 1, 5], [42, 29, 1, 5], [56, 14, 1, 5], [56, 25, 1, 5], [63, 14, 1, 5], [63, 25, 1, 5]]) B.rect(x, y, w, h, 5);
    const px = B.px;
    const pts = W.pts = { start: px(5, 22), plaza: px(20, 22), seeds: [px(20, 12), px(40, 9), px(40, 34)], gateAt: px(48, 21), arenaIn: px(50, 22), arena: px(60, 22), exit: px(60, 22), caches: [px(44, 5), px(44, 38)], crates: [], ambush: [], elite: [] };
    W.thin = [];
    W.gate = []; for (let y = 21; y <= 22; y++) { B.set(48, y, 6); W.gate.push([48, y]); }
    W.spawns = [pts.start, px(4, 19), px(4, 24), px(7, 22)];
  };

  // ================= missions =================
  // Fabrique commune : trois points à activer (miroirs ou graines), gardés par des groupes d'ennemis qui apparaissent à l'approche.
  function actFactory(cfg) {
    return function (G, R, W) {
      const P = W.pts, K = WB.roadKit; let done = 0, bossF = null, ph2said = false;
      const say = (w, t, d) => K.say(R, w, t, d), sv = () => WB.roadSave();
      const sp = (list, group, alert) => { for (const e of list) { const p = W.nearFloor(e[1] * TS + TS / 2, e[2] * TS + TS / 2, 3); WB.roadSpawn(G, e[0], p.x, p.y, { group: group, alert: alert !== false }); } };
      const pts = P[cfg.pointsKey];
      pts.forEach((s, i) => R.objs.push({ type: cfg.objType, id: i, x: s.x, y: s.y, p: 0, done: false, spawned: false, locked: false }));
      return [
        { txt: cfg.s1.txt, marks: () => [P[cfg.s1.at]], init() { R.stormTo = cfg.storm; K.banner(R, cfg.zoneTag, cfg.zoneName); say('Narrateur', cfg.intro, 5.5); }, upd(G, R, dt) { return K.hold(G, R, 'z1', P[cfg.s1.at], 200, 0.7, dt); } },
        { txt: cfg.s2.txt, marks: () => K.foesOf(G, 'pack').slice(0, 3), sub: () => 'Ennemis restants : ' + K.foesOf(G, 'pack').length,
          init() { const e = K.extra(G); sp(cfg.s2.list.concat(e ? [cfg.s2.extra] : []), 'pack', true); G.sfx('el_hcharge2', 0.6); say('Narrateur', cfg.s2.say, 4.5); },
          upd() { return K.foesOf(G, 'pack').length === 0; } },
        { txt: cfg.s3.txt, marks: () => R.objs.filter(o => o.type === cfg.objType && !o.done), sub: () => cfg.s3.sub + ' : ' + done + '/3',
          init() { R.stormTo = cfg.storm; say('Narrateur', cfg.s3.say, 5.5); },
          upd(G, R, dt) {
            for (const o of R.objs) {
              if (o.type !== cfg.objType || o.done) continue; const gd = cfg.guards[o.id], pl = K.party(G);
              if (!o.spawned && pl.some(p => Math.hypot(p.x - o.x, p.y - o.y) < 640)) { o.spawned = true; sp(gd.list, 'g' + o.id, true); K.banner(R, 'GARDES', gd.msg); G.sfx('el_hcharge2', 0.6); }
              o.locked = o.spawned && K.foesOf(G, 'g' + o.id).length > 0;
              const key = 'o' + o.id, h = R.hold[key] || 0, ok = o.spawned && !o.locked ? K.nearPt(G, o, 100) : false;
              R.hold[key] = ok ? Math.min(2, h + dt) : Math.max(0, h - dt * 1.5); o.p = R.hold[key] / 2;
              if (o.p >= 1) { o.done = true; done++; R.xp += 10; G.sfx('levelup', 0.7); G.shake(4); G.fx('ring', o.x, o.y, { r: 140, col: '#bfe9ff', life: 0.6, w: 7 }); G.fx('burst', o.x, o.y, { col: '#e4f6ff', n: 24, life: 0.8 }); G.text(o.x, o.y - 60, cfg.s3.done + ' (' + done + '/3)', '#9dffb0', 17); }
            }
            return done >= 3;
          } },
        { txt: 'Franchis la porte vers la clairière du Gardien', marks: () => [P.arenaIn],
          init() { R.stormTo = cfg.storm; for (const [x, y] of W.gate) W.g[y * GW + x] = 0; G.sfx('el_tp', 0.7); G.shake(5); G.fx('ring', P.gateAt.x, P.gateAt.y, { r: 150, col: '#bfe9ff', life: 0.7, w: 8 }); K.banner(R, 'LA VOIE S\'OUVRE', cfg.boss.name + ' attend'); say(cfg.speaker, cfg.gateSay, 5); },
          upd(G, R, dt) { return K.hold(G, R, 'ar', P.arenaIn, 150, 0.8, dt); } },
        { txt: 'Terrasse ' + cfg.boss.name, marks: () => bossF && bossF.alive ? [bossF] : [], sub: () => bossF && bossF.alive ? 'Gardien : ' + Math.max(0, Math.round(bossF.hp / bossF.maxhp * 100)) + ' %' : '',
          init() {
            R.stormTo = 1; K.banner(R, 'BOSS', cfg.boss.name); G.sfx('el_reson', 0.9); G.shake(8);
            bossF = WB.roadSpawn(G, cfg.boss.cls, P.arena.x + 130, P.arena.y, { alert: true, group: 'boss' }); R.boss = bossF; R.bossName = cfg.boss.name;
            for (const p of K.party(G)) p.st.invuln = Math.max(p.st.invuln || 0, 2);
            K.sayS(R, cfg.boss.name, cfg.boss.open, 4.5);
          },
          upd() {
            if (bossF && bossF.alive && !ph2said && bossF.hp < bossF.maxhp * 0.5) { ph2said = true; K.banner(R, cfg.boss.p2t, cfg.boss.p2s); G.shake(8); G.sfx('el_reson', 0.8); say(cfg.boss.name, cfg.boss.p2, 4); }
            return !!bossF && !bossF.alive;
          } },
        { txt: 'Libère le Gardien et prends la clé', marks: () => R.objs.filter(o => o.type === 'key' && !o.taken),
          init() {
            const x = bossF.x, y = bossF.y; R.boss = null; R.stormTo = 0.2; R.objs.push({ type: 'key', x: x, y: y, p: 0, taken: false });
            K.banner(R, 'LE GARDIEN EST LIBÉRÉ', 'La corruption quitte la glace'); G.sfx('levelup', 0.9); G.fx('ring', x, y, { r: 220, col: '#bfe9ff', life: 1, w: 9 });
            K.sayS(R, cfg.boss.name, cfg.boss.free, 6);
          },
          upd(G, R, dt) {
            const k = R.objs.find(o => o.type === 'key'); if (!k) return false;
            const h = R.hold.key || 0, ok = K.nearPt(G, k, 90); R.hold.key = ok ? Math.min(1.6, h + dt) : Math.max(0, h - dt); k.p = R.hold.key / 1.6;
            if (k.p >= 1 && !k.taken) {
              k.taken = true; const r = sv(); r.keys = r.keys || {}; r.keys[cfg.keyId] = 1; r.guardians = r.guardians || {}; r.guardians[cfg.keyId] = 'freed';
              R.stats.keys = (R.stats.keys || 0) + 1; R.newUnlock.push(cfg.keyName); G.sfx('levelup', 0.9); G.text(k.x, k.y - 60, cfg.keyName + ' obtenue', '#9dffb0', 18); if (WB.ui && WB.ui.commit) WB.ui.commit(); return true;
            }
            return false;
          } }
      ].map((s, i, a) => { if (i === a.length - 1) s.last = true; return s; });
    };
  }
  WB.ROAD_ACTS.lac = actFactory({
    objType: 'mirror', pointsKey: 'mirrors', storm: 0.3, zoneTag: 'ZONE 4', zoneName: 'Le Lac des Mille Reflets',
    intro: 'Un lac gelé, lisse comme un miroir. Des plaques de glace fragile mènent aux îles : ne t\'attarde pas dessus, elles cèdent.',
    s1: { txt: 'Rejoins la rive du lac', at: 'shore' },
    s2: { txt: 'Repousse les serpents de glace', list: [['serpent', 15, 19], ['serpent', 20, 19], ['serpent', 15, 24], ['serpent', 20, 24], ['reflet', 18, 22]], extra: ['serpent', 17, 21], say: 'Des serpents de glace jaillissent de l\'eau noire. Ils attaquent vite et en groupe.' },
    s3: { txt: 'Éveille les trois miroirs du lac', sub: 'Miroirs éveillés', done: 'Miroir éveillé !', say: 'Trois miroirs dressés sur les îles gardent la porte : au nord, au sud et au centre. Chacun est veillé. Franchis vite les plaques fragiles.' },
    guards: [
      { msg: 'Des reflets et des serpents veillent le miroir du nord', list: [['reflet', 30, 8], ['serpent', 33, 8], ['serpent', 33, 12]] },
      { msg: 'Des gardiens de cristal tiennent le miroir du sud', list: [['cristalin', 30, 33], ['serpent', 34, 33], ['reflet', 33, 36]] },
      { msg: 'Le miroir central est défendu par toute la garnison', list: [['cristalin', 40, 20], ['reflet', 43, 20], ['serpent', 40, 24], ['serpent', 44, 24], ['reflet', 42, 22]] }
    ],
    gateSay: 'Les miroirs brillent, la glace s\'ouvre. À l\'est, une silhouette immobile tient une lance : le Gardien du Givre.', speaker: 'Narrateur',
    boss: { cls: 'givre', name: 'Le Gardien du Givre', open: 'Le froid... tient ma lance... Fuis, ou brise-moi !', p2t: 'LA LANCE SE DÉCHAÎNE', p2s: 'Les lances de glace se multiplient', p2: 'Le Zéro me pousse... Frappe encore !', free: 'Merci... Je suis libre. Prends la clé du Givre : elle ouvre la route du Dieu du Zéro Éternel.' },
    keyId: 'givre', specialId: 'guerrierg', keyName: 'Clé du Givre'
  });
  WB.ROAD_ACTS.jardin = actFactory({
    objType: 'seed', pointsKey: 'seeds', storm: 0.3, zoneTag: 'ZONE 5', zoneName: 'Les Jardins de Cristal',
    intro: 'Des jardins de cristal d\'une beauté cruelle. Les fleurs retiennent ceux qui s\'approchent, et des sentinelles de verre veillent chaque allée.',
    s1: { txt: 'Entre sur la grande place', at: 'plaza' },
    s2: { txt: 'Détruis la garde de la place', list: [['golem', 22, 20], ['sentinelle', 24, 14], ['sentinelle', 24, 30], ['fleur', 19, 17], ['fleur', 19, 27]], extra: ['givreur', 22, 22], say: 'Un golem de cristal bloque la place, des sentinelles tirent depuis les allées et des fleurs guettent les imprudents.' },
    s3: { txt: 'Purifie les trois graines de gel', sub: 'Graines purifiées', done: 'Graine purifiée !', say: 'Trois graines de gel nourrissent les jardins : une sur la place, une au nord et une au sud. Chacune est gardée.' },
    guards: [
      { msg: 'Des fleurs et un givreur protègent la graine de la place', list: [['fleur', 18, 11], ['fleur', 23, 11], ['givreur', 20, 14], ['cristalin', 25, 12]] },
      { msg: 'Des sentinelles et des fleurs gardent la graine du nord', list: [['sentinelle', 36, 6], ['sentinelle', 44, 6], ['fleur', 38, 10], ['fleur', 43, 10], ['golem', 40, 13]] },
      { msg: 'Toute la garde du jardin sud défend la dernière graine', list: [['golem', 40, 31], ['cristalin', 36, 33], ['givreur', 44, 33], ['fleur', 38, 36], ['fleur', 43, 36], ['sentinelle', 40, 38]] }
    ],
    gateSay: 'Les graines se taisent, les fleurs se ferment. Au bout du couloir, un colosse de cristal : le Gardien du Froid Absolu.', speaker: 'Narrateur',
    boss: { cls: 'froid', name: 'Le Gardien du Froid Absolu', open: 'Le froid... est tout... Fuis, ou brise-moi !', p2t: 'LE FROID S\'ABAT', p2s: 'Les attaques s\'enchaînent plus vite', p2: 'Le Zéro... me pousse... Frappe plus fort !', free: 'Merci... Je suis libre. Prends la clé du Froid Absolu : il ne reste que la citadelle.' },
    keyId: 'froid', specialId: 'colosse', keyName: 'Clé du Froid Absolu'
  });
  // le compagnon suit aussi dans ces deux zones
  for (const m of ['lac', 'jardin']) { const a0 = WB.ROAD_ACTS[m]; WB.ROAD_ACTS[m] = function (G, R, W) { const steps = a0.apply(this, arguments); if (WB.roadCompSpawn) WB.roadCompSpawn(G, R, W); return steps; }; }
})(window.WB);
