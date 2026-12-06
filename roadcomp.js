'use strict';
// Road Game niveau 2 : COMPAGNONS (un seul à la fois). Le Commandant masqué (lance), le Gardien du savoir (cristaux à distance),
// la Représentante des survivants (soin). Un compagnon K.-O. se réanime en restant près de lui sur mobile ou en maintenant E sur PC pendant 2 s.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, H = WB.ROAD_H, FP = WB.FOE, AIt = WB.ROAD_AI, BD = WB.ROAD_BODY, D = WB.ROAD_DRAW;
  const { ball, mitt, foot, glow } = D;
  WB.COMPS = {
    c_cmd: { id: 'c_cmd', name: 'Le Commandant masqué', role: 'Mêlée : lance de glace', cond: 'Réussir son épreuve à Iskarya : duel, vagues, protection de survivants' },
    c_sage: { id: 'c_sage', name: 'Le Gardien du savoir', role: 'Distance : cristaux', cond: 'Trouver les 7 archives des sept zones' },
    c_heal: { id: 'c_heal', name: 'La Représentante des survivants', role: 'Soutien : soin', cond: 'Sauver au moins 3 survivants' }
  };
  FP.c_cmd = { name: 'Le Commandant masqué', hp: 520, r: 21, speed: 236, dmg: 0 };
  FP.c_sage = { name: 'Le Gardien du savoir', hp: 300, r: 18, speed: 214, dmg: 0 };
  FP.c_heal = { name: 'La Représentante', hp: 340, r: 19, speed: 220, dmg: 0 };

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
    if (role === 'c_cmd') {
      if (t && dl < 520) { H.face(f, t); const d = H.steer(G, f, t.x, t.y, dt, 62); if (d < 86 && H.cdReady(f, 'atk')) { R.cd.atk = 0.62; R.hitT = 0.25; G.damage(t, 26, f, 'road'); G.knock(t, (t.x - f.x) / (d || 1), (t.y - f.y) / (d || 1), 220); G.fx('burst', t.x, t.y, { col: '#cfeaff', n: 8, life: 0.35 }); H.snd('el_metal', 0.3); } }
      else if (dl > 170) H.steer(G, f, L.x, L.y, dt, 120); else H.stop(f);
    } else if (role === 'c_sage') {
      if (t && dl < 560) {
        H.face(f, t); const d = H.dist(f, t);
        if (d < 230) { const a = Math.atan2(f.y - t.y, f.x - t.x), q = G.world.nearFloor(f.x + Math.cos(a) * 140, f.y + Math.sin(a) * 140, 2); H.steer(G, f, q.x, q.y, dt, 6); }
        else if (d > 400) H.steer(G, f, t.x, t.y, dt, 330); else H.stop(f);
        if (H.cdReady(f, 'atk')) { R.cd.atk = 0.95; R.hitT = 0.2; const l = H.lead(t, 0.25), dx = l.x - f.x, dy = l.y - f.y, m = Math.hypot(dx, dy) || 1; G.road.ents.push({ type: 'cbolt', x: f.x, y: f.y, vx: dx / m * 640, vy: dy / m * 640, t: 0, life: 1.1, dmg: 19, owner: f, trail: [] }); H.snd('el_zap', 0.25); }
      } else if (dl > 190) H.steer(G, f, L.x, L.y, dt, 140); else H.stop(f);
    } else {   // soigneuse : reste derrière le joueur, soigne puis frappe de loin si personne n'est blessé
      if (H.cdReady(f, 'heal')) {
        const hurtOnes = party(G).filter(p => p.hp < p.maxhp * 0.78 && H.dist(f, p) < 300); if (hurtOnes.length) { R.cd.heal = 3.6; R.hitT = 0.4; R.anim = 1; for (const p of hurtOnes) { p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.24); G.fx('burst', p.x, p.y, { col: '#9dffb0', n: 14, life: 0.7 }); G.text(p.x, p.y - 48, '+' + Math.round(p.maxhp * 0.24), '#9dffb0', 15); } G.fx('ring', f.x, f.y, { r: 160, col: '#9dffb0', life: 0.6, w: 5 }); H.snd('levelup', 0.3); }
      }
      if (t && dl < 380 && H.cdReady(f, 'atk')) { R.cd.atk = 1.5; const dx = t.x - f.x, dy = t.y - f.y, m = Math.hypot(dx, dy) || 1; G.road.ents.push({ type: 'cbolt', x: f.x, y: f.y, vx: dx / m * 560, vy: dy / m * 560, t: 0, life: 1, dmg: 9, owner: f, trail: [], heal: true }); }
      if (dl > 150) H.steer(G, f, L.x, L.y, dt, 110); else H.stop(f);
    }
    if (f.want.x || f.want.y) { if (!t) { f.face.x = f.want.x; f.face.y = f.want.y; } }
  }
  AIt.c_cmd = AIt.c_sage = AIt.c_heal = compAI;

  // ---------- apparition, K.-O., réanimation ----------
  WB.roadCompSpawn = function (G, R, W) {
    const r = WB.roadSave(), id = r.companion; if (!id || !r.recruited || !r.recruited[id] || !FP[id]) return;
    const q = W.nearFloor(W.pts.start.x + 40, W.pts.start.y + 30, 3), f = WB.roadSpawn(G, id, q.x, q.y, { ally: true, noSpawn: true, alert: true });
    f.road.comp = true; f.road.ko = false; f.road.rev = 0; f.name = FP[id].name; R.comp = f;
    if (!G.__compWrap) { G.__compWrap = true; const d0 = G.damage; G.damage = function (t, amt, src, ab, opt) { if (t.road && t.road.comp) { if (t.road.ko) return; if (t.hp - amt <= 1) { t.hp = 1; WB.roadCompKO(G, t); return; } } return d0.apply(this, arguments); }; }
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
    const E = R.ents;
    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i]; if (e.type !== 'cbolt') continue; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.trail.push({ x: e.x, y: e.y }); if (e.trail.length > 8) e.trail.shift();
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
    for (const e of R.ents) if (e.type === 'cbolt') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 1; i < e.trail.length; i++) { ctx.strokeStyle = 'rgba(' + (e.heal ? '140,255,190' : '140,220,255') + ',' + (i / e.trail.length) * 0.7 + ')'; ctx.lineWidth = 2 + i * 0.6; ctx.beginPath(); ctx.moveTo(e.trail[i - 1].x, e.trail[i - 1].y); ctx.lineTo(e.trail[i].x, e.trail[i].y); ctx.stroke(); } glow(ctx, e.x, e.y, 16, e.heal ? 'rgba(140,255,190,A)' : 'rgba(140,220,255,A)', 0.8); ctx.restore(); }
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
