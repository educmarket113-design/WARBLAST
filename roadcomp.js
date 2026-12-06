'use strict';
// Road Game niveau 2 : trois accompagnateurs au choix, un seul à la fois.
// Le Guerrier invoque des soldats de glace et poignarde au corps à corps ; la Princesse soigne et protège ; le Sage tire six projectiles de cristal en rafale.
// Un accompagnateur K.-O. se réanime en restant près de lui sur mobile ou en maintenant E sur PC pendant 2 s.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, H = WB.ROAD_H, FP = WB.FOE, AIt = WB.ROAD_AI, BD = WB.ROAD_BODY, D = WB.ROAD_DRAW;
  const { ball, mitt, foot, glow } = D;
  WB.COMPS = {
    c_cmd: { id: 'c_cmd', name: 'Le Guerrier', role: 'Invocation de soldats de glace + poignard au corps à corps', cond: 'Terminer le niveau 2 : Royaume des Glaces' },
    c_sage: { id: 'c_sage', name: 'Le Sage', role: 'Six rafales de trois projectiles de cristal', cond: 'Terminer le niveau 2 : Royaume des Glaces' },
    c_heal: { id: 'c_heal', name: 'La Princesse', role: 'Soin + robe de protection', cond: 'Terminer le niveau 2 : Royaume des Glaces' }
  };
  FP.c_cmd = { name: 'Le Guerrier', hp: 560, r: 21, speed: 236, dmg: 0 };
  FP.c_sage = { name: 'Le Sage', hp: 320, r: 18, speed: 214, dmg: 0 };
  FP.c_heal = { name: 'La Princesse', hp: 360, r: 19, speed: 220, dmg: 0 };
  FP.c_guard = { name: 'Soldat de glace invoqué', hp: 150, r: 16, speed: 210, dmg: 0 };

  // ---------- dessin ----------
  function body(ctx, o, fill, shade, outline) {
    const t = o.t, sw = o.moving ? Math.sin(o.walk * 0.9) : 0, d = o.dir;
    foot(ctx, -9, 20 + (sw > 0 ? -2 : 0), 8, 5.5, fill, outline, '#fff'); foot(ctx, 9, 20 + (sw > 0 ? 0 : -2), 8, 5.5, fill, outline, '#fff');
    ball(ctx, 21, 20, fill, shade, outline, 2.6);
  }
  BD.c_cmd = function (ctx, o) {   // chevalier masqué : grande cape, masque blanc fendu, lance de glace
    const d = o.dir, t = o.t, sw = o.moving ? Math.sin(o.walk * 0.9) : 0, a = o.act > 0 ? 1 : 0;
    ctx.save(); ctx.fillStyle = '#243a78'; ctx.strokeStyle = '#0b1230'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-d * 36 - 6, 8 + Math.sin(t * 5) * 3, -d * 34 + 4, 30); ctx.lineTo(-d * 6, 24); ctx.lineTo(12, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    body(ctx, o, '#5d7fd6', '#2c4796', '#0b1230');
    ctx.fillStyle = '#f2f6ff'; ctx.strokeStyle = '#0b1230'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(d * 2, -4, 13, 11, 0, 0, PI2); ctx.fill(); ctx.stroke();   // masque
    ctx.fillStyle = '#0b1230'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 2 + s * 8, -8); ctx.lineTo(d * 2 + s * 2, -4); ctx.lineTo(d * 2 + s * 8, -3); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = '#8fa6e8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d * 2, -15); ctx.lineTo(d * 2, 4); ctx.stroke();
    ctx.save(); ctx.translate(d * (20 + a * 12), 2); ctx.strokeStyle = '#8fb3d4'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-d * 24, 0); ctx.lineTo(d * 36, 0); ctx.stroke();
    ctx.fillStyle = '#eafaff'; ctx.strokeStyle = '#5f9cc4'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(d * 34, -6); ctx.lineTo(d * 56, 0); ctx.lineTo(d * 34, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    mitt(ctx, 0, 0, 7, '#dfe9ff', '#0b1230', d, '#fff'); ctx.restore(); mitt(ctx, -d * 22, 6 + sw, 7, '#dfe9ff', '#0b1230', -d, '#fff');
  };
  BD.c_sage = function (ctx, o) {   // petit mage : couronne de glace, runes, cristal qui flotte
    const d = o.dir, t = o.t, a = o.act > 0 ? 1 : 0;
    body(ctx, o, '#b8d4ff', '#7ea2e6', '#12306b');
    ctx.fillStyle = '#12306b'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 7 + d * 1, -3, 2.4, 3.6, 0, 0, PI2); ctx.fill(); }
    ctx.strokeStyle = '#7fdcff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(0, 12); ctx.lineTo(5, 8); ctx.moveTo(0, 12); ctx.lineTo(0, 17); ctx.stroke();   // rune
    ctx.fillStyle = '#e6f6ff'; ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 1.8; for (let i = -2; i <= 2; i++) { const h = 14 - Math.abs(i) * 3; ctx.beginPath(); ctx.moveTo(i * 5 - 3, -19); ctx.lineTo(i * 5, -19 - h); ctx.lineTo(i * 5 + 3, -19); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const fy = -30 + Math.sin(t * 3) * 3; ctx.save(); ctx.translate(d * 26, fy + 28); ctx.fillStyle = '#9fe4ff'; ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -11 - a * 4); ctx.lineTo(7, 0); ctx.lineTo(0, 11 + a * 4); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 20 + a * 10, 'rgba(120,220,255,A)', 0.4); ctx.restore();
    mitt(ctx, d * 19, 6, 6.5, '#e6f0ff', '#12306b', d, '#fff'); mitt(ctx, -d * 19, 8, 6.5, '#e6f0ff', '#12306b', -d, '#fff');
  };
  BD.c_heal = function (ctx, o) {   // ancienne princesse : couronne de glace, bâton à orbe lumineux
    const d = o.dir, t = o.t, a = o.act > 0 ? 1 : 0;
    ctx.save(); ctx.fillStyle = '#f4f9ff'; ctx.strokeStyle = '#4a5f8f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-15, 4); ctx.quadraticCurveTo(0, 36, 15, 4); ctx.lineTo(10, 24); ctx.lineTo(-10, 24); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    body(ctx, o, '#f1d4e4', '#d79bbd', '#4a2a48');
    ctx.fillStyle = '#4a2a48'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 7, -2, 2.4, 3.6, 0, 0, PI2); ctx.fill(); }
    ctx.fillStyle = '#e6f6ff'; ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 1.8; for (let i = -2; i <= 2; i++) { const h = 12 - Math.abs(i) * 3; ctx.beginPath(); ctx.moveTo(i * 5 - 3, -19); ctx.lineTo(i * 5, -19 - h); ctx.lineTo(i * 5 + 3, -19); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.save(); ctx.translate(d * 22, 6); ctx.strokeStyle = '#a9c4ee'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(0, -22); ctx.stroke();
    ctx.fillStyle = '#c8ffd9'; ctx.strokeStyle = '#2f9a62'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -26, 7 + a * 2, 0, PI2); ctx.fill(); ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -26, 22 + Math.sin(t * 4) * 3 + a * 12, 'rgba(120,255,185,A)', 0.4 + a * 0.3); ctx.restore();
    mitt(ctx, d * 22, 8, 6.5, '#f7e1ec', '#4a2a48', d, '#fff'); mitt(ctx, -d * 19, 8, 6.5, '#f7e1ec', '#4a2a48', -d, '#fff');
  };

  BD.c_guard = function (ctx, o) { // soldat de glace invoqué : armure de givre et lame courte
    const d = o.dir, t = o.t, sw = o.moving ? Math.sin(o.walk * 0.9) : 0, a = o.act > 0 ? 1 : 0;
    ctx.save(); ctx.fillStyle = '#7fb9e8'; ctx.strokeStyle = '#234d78'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-13, -5); ctx.lineTo(-10, -17); ctx.lineTo(0, -12); ctx.lineTo(10, -17); ctx.lineTo(14, -5); ctx.lineTo(12, 16); ctx.lineTo(-12, 16); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    body(ctx, o, '#9bd5f4', '#4e8fc4', '#183d67');
    ctx.fillStyle = '#17395e'; ctx.beginPath(); ctx.ellipse(d * 5, -4, 2.5, 3.5, 0, 0, PI2); ctx.fill();
    ctx.save(); ctx.translate(d * (17 + a * 8), 5 + sw); ctx.rotate(d * -0.25); ctx.strokeStyle = '#dff8ff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(17, -7); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5b9bc7'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(17, -7); ctx.lineTo(27, -17); ctx.lineTo(23, -3); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    mitt(ctx, -d * 18, 7 + sw, 6.5, '#d7efff', '#234d78', -d, '#fff');
  };

  // ---------- IA ----------
  const party = G => G.F.filter(f => f.team === 0 && f.alive && (f.kind === 'player' || f.kind === 'bot'));
  function leaderOf(G) { return G.player && G.player.alive ? G.player : party(G)[0] || null; }
  function danger(G, f) {   // zones dangereuses connues (tempêtes, tornades, frappes annoncées)
    for (const e of G.road.ents) if ((e.type === 'blizz' || e.type === 'twister' || e.type === 'zone' || e.type === 'judge' || e.type === 'strike') && Math.hypot(e.x - f.x, e.y - f.y) < (e.r || 120) + 50) return e;
    return null;
  }
  function pickFoe(G, f, rng) {
    let best = null, bd = rng; for (const o of G.road.foes) { if (!o.alive || o.road.cls === 'crate' || o.road.spawnT > 0) continue; const d = H.dist(f, o); if (d < bd && G.world.los(f.x, f.y, o.x, o.y)) { bd = d; best = o; } }
    return best;
  }
  function compAI(G, f, tg, dt, P) {
    const R = f.road; if (R.ko || !G.started) { H.stop(f); return; }
    const downed = G.F.filter(p => p.team === 0 && !p.alive && (p.kind === 'player' || p.kind === 'bot'));
    if (downed.length) {
      const nearestDown = downed.reduce((best, p) => !best || H.dist(f, p) < H.dist(f, best) ? p : best, null);
      const enemyNearby = pickFoe(G, f, 360);
      if (!enemyNearby && nearestDown) {
        const d = H.steer(G, f, nearestDown.x, nearestDown.y, dt, 42);
        if (d < 70) H.stop(f);
        return;
      }
    }
    const L = leaderOf(G); if (!L) { H.stop(f); return; }
    f.speed = P.speed; const dl = H.dist(f, L), dg = danger(G, f);
    if (dl > 700) { const q = G.world.nearFloor(L.x + 60, L.y + 40, 3); f.x = q.x; f.y = q.y; G.fx('burst', f.x, f.y, { col: '#bfe9ff', n: 10, life: 0.4 }); return; }
    if (dg) { const a = Math.atan2(f.y - dg.y, f.x - dg.x), q = G.world.nearFloor(f.x + Math.cos(a) * 160, f.y + Math.sin(a) * 160, 2); H.steer(G, f, q.x, q.y, dt, 6); return; }
    const role = R.cls, t = pickFoe(G, f, role === 'c_cmd' ? 520 : role === 'c_sage' ? 560 : 300);
    R.anim = Math.max(0, (R.anim || 0) - dt * 3);
    if (role === 'c_guard') {
      const target = pickFoe(G, f, 720);
      if (target) {
        H.face(f, target); const d = H.steer(G, f, target.x, target.y, dt, 54);
        if (d < 72 && H.cdReady(f, 'atk')) { R.cd.atk = 0.82; R.hitT = 0.28; G.damage(target, 17, f, 'road'); G.knock(target, (target.x - f.x) / (d || 1), (target.y - f.y) / (d || 1), 150); G.fx('burst', target.x, target.y, { col: '#bfeaff', n: 7, life: 0.32 }); H.snd('el_metal', 0.22); }
      } else if (dl > 125) H.steer(G, f, L.x, L.y, dt, 42); else H.stop(f);
    } else if (role === 'c_cmd') {
      if (t && dl < 560) {
        H.face(f, t); const d = H.steer(G, f, t.x, t.y, dt, 60);
        if (d < 92 && H.cdReady(f, 'atk')) { R.cd.atk = 0.68; R.hitT = 0.3; G.damage(t, 30, f, 'road'); G.knock(t, (t.x - f.x) / (d || 1), (t.y - f.y) / (d || 1), 260); G.fx('burst', t.x, t.y, { col: '#d8f5ff', n: 12, life: 0.38 }); G.fx('ring', t.x, t.y, { r: 36, col: '#9edfff', life: 0.22, w: 3 }); H.snd('el_metal', 0.34); }
      } else if (dl > 170) H.steer(G, f, L.x, L.y, dt, 120); else H.stop(f);
      // Trois soldats de glace autonomes, limités dans le temps, rejoignent le combat.
      if (H.cdReady(f, 'summon') && t) {
        R.cd.summon = 13.5; R.hitT = 0.45;
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * PI2 + Math.atan2(t.y - f.y, t.x - f.x);
          const q = G.world.nearFloor(f.x + Math.cos(a) * 54, f.y + Math.sin(a) * 54, 2);
          const ally = WB.roadSpawn(G, 'c_guard', q.x, q.y, { ally: true, noSpawn: true, hpMul: 0.9 });
          ally.road.comp = true; ally.road.summon = true; ally.road.summonLife = 10.5; ally.road.owner = f;
          G.fx('burst', q.x, q.y, { col: '#bcecff', n: 12, life: 0.48 });
        }
        G.fx('ring', f.x, f.y, { r: 105, col: '#a9e5ff', life: 0.55, w: 5 }); H.snd('el_reson', 0.42);
      }
    } else if (role === 'c_sage') {
      if (t && dl < 600) {
        H.face(f, t); const d = H.dist(f, t);
        if (d < 250) { const a = Math.atan2(f.y - t.y, f.x - t.x), q = G.world.nearFloor(f.x + Math.cos(a) * 155, f.y + Math.sin(a) * 155, 2); H.steer(G, f, q.x, q.y, dt, 8); }
        else if (d > 430) H.steer(G, f, t.x, t.y, dt, 330); else H.stop(f);
        // Six rafales successives de trois éclats : une vraie pluie de cristaux, espacée et contrôlable.
        if (H.cdReady(f, 'atk')) {
          R.cd.atk = 7.5; R.hitT = 0.42; R.anim = 1;
          const l = H.lead(t, 0.3), base = Math.atan2(l.y - f.y, l.x - f.x);
          for (let burst = 0; burst < 6; burst++) {
            for (let shard = 0; shard < 3; shard++) {
              const a = base + (shard - 1) * 0.11, speed = 660;
              G.road.ents.push({ type: 'cbolt', crystal: true, x: f.x + Math.cos(a) * 22, y: f.y + Math.sin(a) * 22, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, t: 0, delay: burst * 0.16 + shard * 0.025, life: 1.18, dmg: 8, owner: f, trail: [] });
            }
          }
          G.fx('burst', f.x + Math.cos(base) * 24, f.y + Math.sin(base) * 24, { col: '#b8edff', n: 18, life: 0.42 }); H.snd('el_zap', 0.48);
        }
      } else if (dl > 190) H.steer(G, f, L.x, L.y, dt, 140); else H.stop(f);
    } else { // Princesse : soin de zone et robe de protection absorbant les dégâts.
      if (H.cdReady(f, 'heal')) {
        const hurtOnes = party(G).filter(p => p.hp < p.maxhp * 0.86 && H.dist(f, p) < 360);
        if (hurtOnes.length) {
          R.cd.heal = 5.2; R.hitT = 0.42; R.anim = 1;
          for (const p of hurtOnes) { const amount = p.maxhp * 0.22; p.hp = Math.min(p.maxhp, p.hp + amount); G.fx('burst', p.x, p.y, { col: '#9dffb0', n: 16, life: 0.72 }); G.text(p.x, p.y - 48, '+' + Math.round(Math.min(amount, p.maxhp - p.hp + amount)), '#9dffb0', 15); }
          G.fx('ring', f.x, f.y, { r: 185, col: '#9dffb0', life: 0.7, w: 5 }); H.snd('levelup', 0.42);
        }
      }
      const threat = pickFoe(G, f, 570);
      if (threat && H.cdReady(f, 'robe')) {
        R.cd.robe = 10.5; R.hitT = 0.5;
        const protectedOnes = G.F.filter(p => p.alive && p.team === 0 && (p.kind === 'player' || p.kind === 'bot' || (p.road && p.road.comp && !p.road.summon && !p.road.ko)) && H.dist(f, p) < 430);
        for (const p of protectedOnes) {
          p.iceRobe = { hp: Math.round(p.maxhp * 0.28), t: 6.5 };
          G.fx('ring', p.x, p.y, { r: 62, col: '#d8f4ff', life: 0.72, w: 5 });
          G.fx('burst', p.x, p.y, { col: '#bcecff', n: 12, life: 0.5 });
        }
        G.fx('ring', f.x, f.y, { r: 210, col: '#d8f4ff', life: 0.8, w: 6 }); H.snd('el_reson', 0.38);
      }
      if (dl > 150) H.steer(G, f, L.x, L.y, dt, 110); else H.stop(f);
    }
    if (f.want.x || f.want.y) { if (!t) { f.face.x = f.want.x; f.face.y = f.want.y; } }
  }
  AIt.c_cmd = AIt.c_sage = AIt.c_heal = AIt.c_guard = compAI;

  // ---------- apparition, K.-O., réanimation ----------
  WB.roadCompSpawn = function (G, R, W) {
    const r = WB.roadSave(), id = r.companion, map = W && W.mapId; if (!['marches', 'foret', 'iskarya', 'lac', 'jardin', 'citadelle'].includes(map) || !id || !r.recruited || !r.recruited[id] || !FP[id] || (R.comp && R.comp.alive)) return;
    const q = W.nearFloor(W.pts.start.x + 40, W.pts.start.y + 30, 3), f = WB.roadSpawn(G, id, q.x, q.y, { ally: true, noSpawn: true, alert: true });
    f.road.comp = true; f.road.ko = false; f.road.rev = 0; f.name = FP[id].name; R.comp = f;
    if (!G.__compWrap) { G.__compWrap = true; const d0 = G.damage; G.damage = function (t, amt, src, ab, opt) {
      if (t && t.iceRobe && t.iceRobe.hp > 0 && t.team === 0 && (t.kind === 'player' || t.kind === 'bot' || (t.road && t.road.comp))) {
        const absorbed = Math.min(amt, t.iceRobe.hp); t.iceRobe.hp -= absorbed; amt -= absorbed;
        if (absorbed > 0) G.fx('burst', t.x, t.y, { col: '#d9f5ff', n: 4, life: 0.22 });
        if (amt <= 0) return;
      }
      if (t.road && t.road.comp && !t.road.summon) { if (t.road.ko) return; if (t.hp - amt <= 1) { t.hp = 1; WB.roadCompKO(G, t); return; } }
      return d0.call(this, t, amt, src, ab, opt);
    }; }
  };
  WB.roadCompKO = function (G, f) { f.road.ko = true; f.road.rev = 0; H.stop(f); f.vx = f.vy = 0; G.fx('burst', f.x, f.y, { col: '#cfeaff', n: 18, life: 0.6 }); G.text(f.x, f.y - 50, 'K.-O. !', '#ffb0b0', 17); G.sfx('hit', 0.5); };
  WB.roadCompNear = function (G) { const c = G.road && G.road.comp; return !!(c && c.alive && c.road.ko && G.player && G.player.alive && H.dist(c, G.player) < 100); };
  const eu0 = WB.roadEntsUpdate;
  WB.roadEntsUpdate = function (G, dt) {
    eu0.apply(this, arguments);
    const R = G.road, c = R.comp, I = WB.input;
    if (c && c.alive && c.road.ko) {
      const pl = G.player, near = pl && pl.alive && H.dist(c, pl) < 100, held = !!(I && (I.keys['e'] || (I.touch && near)));
      c.road.revT = (c.road.revT || 0);
      if (near && held && !G.paused) { c.road.rev += dt; if (G.status) G.status(pl, 'root', 0.15); if (c.road.rev >= 2) { c.road.ko = false; c.road.rev = 0; c.hp = c.maxhp * 0.6; c.st.invuln = 1.5; G.fx('ring', c.x, c.y, { r: 120, col: '#9dffb0', life: 0.6, w: 6 }); G.fx('burst', c.x, c.y, { col: '#9dffb0', n: 22, life: 0.8 }); G.text(c.x, c.y - 50, 'Compagnon réanimé', '#9dffb0', 16); G.sfx('levelup', 0.6); } }
      else c.road.rev = 0;
    }
    for (const p of G.F) {
      if (p.iceRobe) { p.iceRobe.t -= dt; if (p.iceRobe.t <= 0 || p.iceRobe.hp <= 0) p.iceRobe = null; }
      if (p.road && p.road.summon && p.alive) {
        p.road.summonLife -= dt;
        if (p.road.summonLife <= 0) { p.alive = false; const ix = G.F.indexOf(p); if (ix >= 0) G.F.splice(ix, 1); R.allies = R.allies.filter(a => a !== p); G.fx('burst', p.x, p.y, { col: '#bcecff', n: 9, life: 0.4 }); }
      }
    }
    const E = R.ents;
    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i]; if (e.type !== 'cbolt') continue; if (e.delay > 0) { e.delay -= dt; continue; } e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.trail.push({ x: e.x, y: e.y }); if (e.trail.length > 8) e.trail.shift();
      let dead = e.t > e.life || G.world.solidAt(e.x, e.y);
      if (!dead) for (const o of R.foes) if (o.alive && o.road.cls !== 'crate' && H.dist(e, o) < o.r * (o.scale || 1) * 0.9 + 8) { G.damage(o, e.dmg, e.owner, 'road'); G.fx('burst', e.x, e.y, { col: '#bfe9ff', n: 8, life: 0.3 }); dead = true; break; }
      if (dead) E.splice(i, 1);
    }
  };
  // rendu : projectiles, anneau de réanimation, marque K.-O.
  const hd0 = WB.drawHands;
  WB.drawHands = function (ctx, G, time) {
    if (hd0) hd0(ctx, G, time);
    const R = G.road; if (!R) return;
    for (const e of R.ents) if (e.type === 'cbolt') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 1; i < e.trail.length; i++) { ctx.strokeStyle = 'rgba(' + (e.heal ? '140,255,190' : '140,220,255') + ',' + (i / e.trail.length) * 0.72 + ')'; ctx.lineWidth = 2 + i * 0.6; ctx.beginPath(); ctx.moveTo(e.trail[i - 1].x, e.trail[i - 1].y); ctx.lineTo(e.trail[i].x, e.trail[i].y); ctx.stroke(); }
      if (e.crystal) {
        ctx.translate(e.x, e.y); ctx.rotate(Math.atan2(e.vy, e.vx)); ctx.fillStyle = '#d9f7ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(2, 5); ctx.lineTo(-10, 0); ctx.lineTo(2, -5); ctx.closePath(); ctx.fill(); ctx.stroke(); glow(ctx, 0, 0, 18, 'rgba(120,220,255,A)', 0.7);
      } else glow(ctx, e.x, e.y, 16, e.heal ? 'rgba(140,255,190,A)' : 'rgba(140,220,255,A)', 0.8);
      ctx.restore();
    }
    // La robe de protection reste visible tant que son bouclier absorbe des dégâts.
    for (const p of G.F) if (p.alive && p.iceRobe && p.iceRobe.hp > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rr = (p.r || 20) * 1.8 + Math.sin(time * 5 + p.x * 0.01 + p.y * 0.01) * 3;
      ctx.strokeStyle = 'rgba(205,245,255,.88)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y - 3, rr, rr * 0.78, 0, 0, PI2); ctx.stroke();
      // Silhouette évasée : la protection prend la forme d'une robe de givre autour du personnage.
      ctx.fillStyle = 'rgba(180,230,255,.2)'; ctx.strokeStyle = 'rgba(225,250,255,.9)'; ctx.lineWidth = 2.4; ctx.beginPath();
      ctx.moveTo(p.x - rr * 0.42, p.y - rr * 0.72); ctx.quadraticCurveTo(p.x, p.y - rr * 1.12, p.x + rr * 0.42, p.y - rr * 0.72);
      ctx.lineTo(p.x + rr * 1.08, p.y + rr * 1.02); ctx.quadraticCurveTo(p.x, p.y + rr * 1.34, p.x - rr * 1.08, p.y + rr * 1.02); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let k = 0; k < 4; k++) { const a = time * 1.5 + k * PI2 / 4; ctx.fillStyle = '#e9fbff'; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr * 0.78 - 5); ctx.lineTo(p.x + Math.cos(a + 0.12) * (rr + 7), p.y + Math.sin(a + 0.12) * (rr + 7) * 0.78 - 5); ctx.lineTo(p.x + Math.cos(a - 0.12) * (rr + 7), p.y + Math.sin(a - 0.12) * (rr + 7) * 0.78 - 5); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    const c = R.comp; if (c && c.alive && c.road.ko) {
      ctx.save(); ctx.fillStyle = 'rgba(8,12,30,.55)'; ctx.beginPath(); ctx.arc(c.x, c.y - 4, 30, 0, PI2); ctx.fill();
      ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffb0b0'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText('K.-O.', c.x, c.y - 52); ctx.fillText('K.-O.', c.x, c.y - 52);
      if (c.road.rev > 0) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c.x, c.y - 4, 38, -Math.PI / 2, -Math.PI / 2 + PI2 * Math.min(1, c.road.rev / 2)); ctx.stroke(); }
      else { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '12px sans-serif'; ctx.fillText('Reste près pour réanimer sur mobile, ou maintiens E (2 s)', c.x, c.y - 70); }
      ctx.restore();
    }
  };
  // compagnon automatique dans les zones du niveau 2
  for (const m of ['marches', 'foret', 'iskarya']) { const a0 = WB.ROAD_ACTS[m]; if (!a0) continue; WB.ROAD_ACTS[m] = function (G, R, W) { const steps = a0.apply(this, arguments); WB.roadCompSpawn(G, R, W); return steps; }; }
})(window.WB);
