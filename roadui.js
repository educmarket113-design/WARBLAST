'use strict';
// Road Game : objets de mission, HUD, écrans, résultats
window.WB = window.WB || {};
(function (WB) {
  const U = WB.ui, TAU = Math.PI * 2, TS = 64;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function glow(ctx, x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  const GB = 'rgba(120,200,255,A)', GG = 'rgba(255,214,120,A)', GR = 'rgba(125,255,154,A)';

  // ---------- objets du monde ----------
  WB.roadObjDraw = function (ctx, G, time, layer) {
    const R = G.road, W = G.world; if (!R) return;
    if (layer === 'ground') {
      if (W.mapId === 'hall') hallGround(ctx, W, time, R);
      if (W.mapId === 'prison' && W.pts.mech) { const m = W.pts.mech; ctx.save(); ctx.fillStyle = '#2d3648'; ctx.fillRect(m.x - 22, m.y - 10, 44, 20); ctx.strokeStyle = '#05070b'; ctx.lineWidth = 2; ctx.strokeRect(m.x - 22, m.y - 10, 44, 20); ctx.strokeStyle = R.gateOpen ? '#7dff9a' : '#ff8a6a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(m.x, m.y + 4); ctx.lineTo(m.x + (R.gateOpen ? 16 : -16), m.y - 18); ctx.stroke(); glow(ctx, m.x, m.y, 40, R.gateOpen ? GR : 'rgba(255,120,80,A)', 0.4); ctx.restore(); }
      for (const o of R.objs) drawObj(ctx, o, time);
      for (const m of R.marks) { const a = 0.35 + 0.25 * Math.sin(time * 5); ctx.save(); ctx.strokeStyle = 'rgba(255,214,90,' + a + ')'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time * 20; ctx.beginPath(); ctx.arc(m.x, m.y, 44 + Math.sin(time * 4) * 4, 0, TAU); ctx.stroke(); ctx.restore(); }
      for (const r of R.rings) { ctx.save(); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke(); ctx.strokeStyle = r.rev ? '#7dff9a' : '#ffd24a'; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(r.p, 0, 1)); ctx.stroke(); ctx.restore(); }
    } else if (layer === 'top') {
      if (W.mapId === 'hall') heartDraw(ctx, W, time, R);
      for (const o of R.objs) if (o.type === 'frag' && !o.taken && !o.hidden) { const b = Math.sin(time * 3 + o.id) * 5; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, o.x, o.y - 18 + b, 34, GG, 0.5); ctx.restore(); }
    }
  };
  function drawObj(ctx, o, time) {
    if (WB.roadIceObjDraw && WB.roadIceObjDraw(ctx, o, time)) return;
    ctx.save(); ctx.translate(o.x, o.y);
    if (o.type === 'frag' && !o.taken && !o.hidden) {
      const b = Math.sin(time * 3 + o.id) * 5; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 12, 14, 5, 0, 0, TAU); ctx.fill(); ctx.translate(0, -18 + b); ctx.rotate(Math.sin(time * 2 + o.id) * 0.15);
      ctx.fillStyle = '#e7b94a'; ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(10, -2); ctx.lineTo(5, 14); ctx.lineTo(-6, 12); ctx.lineTo(-10, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6ec8ff'; ctx.beginPath(); ctx.arc(0, -2, 4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(0, -2); ctx.lineTo(4, 4); ctx.stroke();
    } else if (o.type === 'chest') {
      ctx.fillStyle = '#5a3a1a'; ctx.strokeStyle = '#1b1008'; ctx.lineWidth = 2.4; ctx.fillRect(-16, -6, 32, 18); ctx.strokeRect(-16, -6, 32, 18);
      ctx.fillStyle = '#7a5226'; if (o.open) { ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-14, -22); ctx.lineTo(14, -22); ctx.lineTo(16, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(0, -6, 16, Math.PI, 0); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#e7b94a'; ctx.fillRect(-3, -4, 6, 8); if (!o.open) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -6, 30, GG, 0.25 + 0.15 * Math.sin(time * 3)); }
    } else if (o.type === 'console') {
      ctx.fillStyle = '#2d3648'; ctx.strokeStyle = '#05070b'; ctx.lineWidth = 2.4; ctx.fillRect(-18, -4, 36, 22); ctx.strokeRect(-18, -4, 36, 22); ctx.fillStyle = '#47536e'; ctx.beginPath(); ctx.moveTo(-18, -4); ctx.lineTo(-12, -22); ctx.lineTo(12, -22); ctx.lineTo(18, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = o.on ? '#7dff9a' : '#ff8a6a'; ctx.fillRect(-8, -18, 16, 10); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -12, 34, o.on ? GR : 'rgba(255,120,80,A)', 0.45);
    } else if (o.type === 'hazard') {   // pylône électrique : calme, avertissement clignotant, puis décharge
      const ph = (time + o.ph) % 4.6, on = ph > 3.4, warn = ph > 2.6 && !on, a = on ? 0.55 + 0.2 * Math.sin(time * 40) : warn ? (Math.floor(time * 10) % 2 ? 0.5 : 0.12) : 0.14;
      ctx.fillStyle = 'rgba(110,200,255,' + a * 0.5 + ')'; ctx.beginPath(); ctx.arc(0, 0, o.r, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(190,235,255,' + (a + 0.2) + ')'; ctx.lineWidth = on ? 4 : 2.6; ctx.setLineDash(on ? [] : [10, 9]); ctx.beginPath(); ctx.arc(0, 0, o.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#2d3648'; ctx.strokeStyle = '#05070b'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = on ? '#fff' : '#6ec8ff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
      if (on) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { const an = time * 3 + i * 1.57; ctx.beginPath(); ctx.moveTo(0, 0); let x = 0, y = 0; for (let k = 1; k <= 4; k++) { x = Math.cos(an) * o.r * k / 4 + (Math.random() - 0.5) * 14; y = Math.sin(an) * o.r * k / 4 + (Math.random() - 0.5) * 14; ctx.lineTo(x, y); } ctx.stroke(); } }
    } else if (o.type === 'zone') {
      ctx.strokeStyle = 'rgba(125,255,154,' + (0.35 + 0.15 * Math.sin(time * 3)) + ')'; ctx.lineWidth = 4; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -time * 24; ctx.beginPath(); ctx.arc(0, 0, o.r, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(125,255,154,.07)'; ctx.fill();
    } else if (o.type === 'cell') {
      ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 4; if (!o.open) for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 14, -32); ctx.lineTo(i * 14, 32); ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(-28, -32); ctx.lineTo(-28, 32); ctx.stroke(); }
    }
    ctx.restore();
  }
  function hallGround(ctx, W, time, R) {
    const c = W.pts.center, p = R.heart == null ? 1 : R.heart; ctx.save(); ctx.translate(c.x, c.y);
    for (const [r, w, a] of [[17 * TS - 20, 4, 0.35], [11 * TS, 3, 0.25], [6.5 * TS, 3, 0.3], [4 * TS, 5, 0.4]]) { ctx.strokeStyle = 'rgba(100,190,255,' + a * (0.4 + 0.6 * p) + ')'; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,214,120,' + 0.35 * (0.4 + 0.6 * p) + ')'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + 0.2; ctx.save(); ctx.rotate(a); ctx.translate(8.8 * TS, 0); ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(0, 12); ctx.lineTo(14, -10); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke(); ctx.restore(); }
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.strokeStyle = 'rgba(110,200,255,' + 0.3 * p + ')'; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 4 * TS, Math.sin(a) * 4 * TS); ctx.lineTo(Math.cos(a) * 6.5 * TS, Math.sin(a) * 6.5 * TS); ctx.stroke(); }
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 4.5 * TS, GB, 0.18 * p); ctx.restore();
    // énergie bleue dans les murs
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 28; i++) { const a = i * TAU / 28, fl = 0.3 + 0.3 * Math.sin(time * 3 + i * 1.7); ctx.strokeStyle = 'rgba(90,170,255,' + fl * (0.3 + 0.7 * p) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, 17.4 * TS, a, a + 0.07); ctx.stroke(); } ctx.restore();
  }
  function heartDraw(ctx, W, time, R) {
    const c = W.pts.center, p = R.heart == null ? 1 : R.heart, beat = 1 + 0.08 * Math.sin(time * (2 + 5 * p)) * p; ctx.save(); ctx.translate(c.x, c.y - 10);
    ctx.fillStyle = '#10141f'; ctx.strokeStyle = '#05070b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 30, 74, 28, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 150 * beat, GB, 0.5 * p + 0.05); ctx.globalCompositeOperation = 'source-over';
    ctx.scale(beat, beat); const g = ctx.createRadialGradient(-10, -14, 4, 0, 0, 56); g.addColorStop(0, p > 0.05 ? '#ffffff' : '#555a68'); g.addColorStop(0.4, p > 0.05 ? '#7fd0ff' : '#2b3040'); g.addColorStop(1, p > 0.05 ? '#1b4fb0' : '#171a24');
    ctx.fillStyle = g; ctx.strokeStyle = '#0b2a66'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 46); ctx.bezierCurveTo(-74, 6, -52, -52, 0, -22); ctx.bezierCurveTo(52, -52, 74, 6, 0, 46); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + 0.7 * p + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(-12, 8); ctx.lineTo(-20, 24); ctx.moveTo(26, -10); ctx.lineTo(10, 4); ctx.lineTo(18, 22); ctx.stroke();
    if (p > 0.1) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = time * 2 + i * 2.1; WB.roadZig(ctx, Math.cos(a) * 30, Math.sin(a) * 20, Math.cos(a) * 110, Math.sin(a) * 80 - 10, time + i, 14, 1.8 * p + 0.4); } }
    ctx.restore();
  }

  // ---------- HUD de campagne ----------
  WB.roadHud = function (ctx, G, W, H, f) {
    const R = G.road, T = U.text, P = U.panel, v = G.view; if (!R) return;
    // objectif
    if (R.step) {
      const w = Math.min(330, W - 320); P(60, 70, w, R.step.sub ? 66 : 48, { r: 12, stroke: R.objFlash > 0 ? '#ffd24a' : 'rgba(140,170,255,.35)' });
      T('OBJECTIF', 72, 83, 10, '#9fb4ff', 'left', 2); T(R.step.txt, 72, 100, U.fit(R.step.txt, 14, w - 24, 9), '#fff', 'left', 3);
      if (R.step.sub) { const sb = R.step.sub(); T(sb, 72, 122, U.fit(sb, 12, w - 24, 8), '#ffe9a8', 'left', 3); }
    }
    // alliés (coop)
    const al = G.F.filter(p => p.team === 0 && p !== G.player && (p.kind === 'bot')); al.forEach((p, i) => { const y = 148 + i * 22; P(60, y - 9, 160, 20, { r: 8, fill: 'rgba(0,0,0,.5)' }); T(p.name.slice(0, 9), 66, y, 10, '#fff', 'left', 2); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(122, y - 4, 90, 8); ctx.fillStyle = p.alive ? '#46d160' : '#ff4a4a'; ctx.fillRect(122, y - 4, 90 * (p.alive ? clamp(p.hp / p.maxhp, 0, 1) : (R.rev[p.id] || 0)), 8); });
    // prisonnier
    if (R.npc && R.npc.alive && R.escort) { const y = 148 + al.length * 22; P(60, y - 9, 160, 20, { r: 8, fill: 'rgba(0,0,0,.5)' }); T('Prisonnier', 66, y, 10, '#ffd24a', 'left', 2); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(122, y - 4, 90, 8); ctx.fillStyle = '#ffd24a'; ctx.fillRect(122, y - 4, 90 * clamp(R.npc.hp / R.npc.maxhp, 0, 1), 8); }
    // fragments de clé
    if (R.actDef === 'village') for (let i = 0; i < 3; i++) { ctx.globalAlpha = i < R.frags ? 1 : 0.25; WB.drawIcon(ctx, 'trophy', W / 2 - 40 + i * 40, 80, 24); } ctx.globalAlpha = 1;
    // barre du boss
    const b = R.boss; if (b && b.alive) {
      const bw = Math.min(440, W - 400), x = W / 2 - bw / 2, y = 14, p = clamp(b.hp / b.maxhp, 0, 1);
      P(x - 8, y - 4, bw + 16, 44, { r: 12, fill: 'rgba(14,10,24,.88)', stroke: b.road.cls === 'seigneur' ? '#e7b94a' : '#6ec8ff' });
      T(R.bossName || b.name, W / 2, y + 8, U.fit(R.bossName || b.name, 15, bw, 9), b.road.cls === 'seigneur' ? '#ffe27a' : '#cfe9ff', 'center', 4);
      ctx.fillStyle = 'rgba(0,0,0,.65)'; U.rr(ctx, x, y + 20, bw, 12, 6); ctx.fill(); ctx.fillStyle = p > 0.66 ? '#ff5a4a' : p > 0.33 ? '#ff8a3a' : '#ffd24a'; if (p > 0) { U.rr(ctx, x, y + 20, Math.max(8, bw * p), 12, 6); ctx.fill(); }
      if (b.road.cls === 'seigneur') { ctx.fillStyle = '#05070b'; for (const q of [0.33, 0.66]) ctx.fillRect(x + bw * q - 1, y + 20, 2, 12); }
    }
    // flèche vers l'objectif
    if (v && R.marks.length && f.alive) { let m = null, bd = 1e9; for (const q of R.marks) { const d = dist(q, f); if (d < bd) { bd = d; m = q; } }
      if (m) { const sx = (m.x - v.x0) / v.w * W, sy = (m.y - v.y0) / v.h * H; if (sx < 20 || sx > W - 20 || sy < 20 || sy > H - 20) { const cx = W / 2, cy = H / 2, a = Math.atan2(sy - cy, sx - cx), r = Math.min(W, H) / 2 - 40, ax = cx + Math.cos(a) * r * (W / H > 1 ? 1.5 : 1), ay = cy + Math.sin(a) * r; const px = clamp(ax, 40, W - 40), py = clamp(ay, 90, H - 40); ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); T(Math.round(bd / TS) + ' m', px, py + 20, 11, '#ffe9a8', 'center', 3); } } }
    // bannière
    if (R.banner) { const bn = R.banner, a = Math.min(1, bn.t * 3, (bn.dur - bn.t) * 2); ctx.globalAlpha = clamp(a, 0, 1); T(bn.txt, W / 2, H * 0.25, U.fit(bn.txt, 40, W - 40, 18), '#ffd24a', 'center', 8); if (bn.sub) T(bn.sub, W / 2, H * 0.25 + 38, U.fit(bn.sub, 20, W - 40, 11), '#fff', 'center', 5); ctx.globalAlpha = 1; }
    // dialogue
    if (R.dlg.length && !(WB.roadSayBubble && WB.roadSayBubble(ctx, G, W, H, R.dlg[0]))) { const d = R.dlg[0], dw = Math.min(400, W * 0.5 - 70), dx = 66, a = Math.min(1, d.t * 4, (d.dur - d.t) * 3); ctx.globalAlpha = clamp(a, 0, 1); P(dx, H - 112, dw, 78, { r: 14, fill: 'rgba(8,10,26,.9)', stroke: 'rgba(255,214,120,.6)' }); T(d.who, dx + 14, H - 96, 12, '#ffd24a', 'left', 3); wrap(ctx, d.txt, dx + 14, H - 78, dw - 28, 16); ctx.globalAlpha = 1; }
    // à terre
    if (!f.alive && !G.over) { const al2 = G.F.some(p => p.team === 0 && p.alive && p !== f); P(W / 2 - 170, H * 0.3, 340, 70, { fill: 'rgba(40,6,10,.8)', stroke: '#ff6a6a' }); T('À terre', W / 2, H * 0.3 + 22, 26, '#ff8a8a', 'center', 5); T(al2 ? 'Un allié peut te relever (' + Math.round((R.rev[f.id] || 0) * 100) + ' %)' : 'Plus personne pour te relever', W / 2, H * 0.3 + 50, 15, '#fff', 'center', 4); }
    // cinéma
    if (R.cine) { ctx.fillStyle = '#000'; const k = Math.min(1, R.cine.t * 2) * H * 0.1; ctx.fillRect(0, 0, W, k); ctx.fillRect(0, H - k, W, k); }
    if (R.trans) { ctx.fillStyle = 'rgba(0,0,10,' + Math.min(1, R.trans.t / 1.2) + ')'; ctx.fillRect(0, 0, W, H); }
  };
  function wrap(ctx, s, x, y, w, lh) { ctx.font = 'bold 13px sans-serif'; const words = s.split(' '); let line = '', yy = y; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > w && line) { U.text(line, x, yy, 13, '#fff', 'left', 3); yy += lh; line = wd; } else line = t; } U.text(line, x, yy, 13, '#fff', 'left', 3); }
  WB.roadMini = function (ctx, G, mx, my, mp) {
    const R = G.road, kx = mp.w / WB.WW, ky = mp.h / WB.WH; if (!R) return;
    for (const m of R.marks) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(mx + m.x * kx, my + m.y * ky, 4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke(); }
  };

  // ---------- lancement ----------
  U.roadLaunch = function (o) {
    const s = U.save, sp = U.specOf(), cfg = Object.assign({ road: true, mode: 'road', arena: 'donjon', name: s.name, spec: sp, playerLevel: U.charLv(), ranked: false, friends: true, duration: 240, seed: 9, party: 1 }, o);
    WB.snd.unlock(); WB.input.reset(); WB.startMatch(cfg); U.matchCfg = { arena: 'donjon', mode: 'road' }; U.roadCfg = o;
    U.rewardDone = false; U.doubled = false; U.paused = false; U.chainMode = false; U.chainSel = []; U.buildMini(); U.go('game'); WB.sdk.hideBanner();
  };
  U.roadTransition = function (G) {
    const R = G.road, ps = G.F.filter(f => f.team === 0 && (f.kind === 'player' || f.kind === 'bot'));
    const carry = { slots: ps.map(p => p.slots.map(s => s ? { id: s.id, lvl: s.lvl } : null)), hp: ps[0] ? ps[0].hp / ps[0].maxhp : 1, stats: R.stats, xp: R.xp, coins: G.coinsGot, unlock: R.newUnlock };
    U.roadLaunch({ map: 'hall', act: 'a3', part: 2, party: R.party, carry: carry });
  };
  U.roadActStart = function (lvl, act, party) {
    const L = WB.ROAD_LEVELS[lvl - 1], d = WB.roadSave();
    if (!WB.roadLevelOpen(lvl)) { U.showToast('Niveau verrouillé : termine le niveau précédent', '#ffb0b0'); return; }
    if (act !== 'mini' && act !== 'boss' && !WB.roadActOpen(lvl, act)) { U.showToast('Zone verrouillée : termine la précédente', '#ffb0b0'); return; }
    if (act === 'boss') U.roadLaunch({ map: 'hall', act: 'a3', part: 2, party: party, replay: true });
    else if (act === 'mini') U.roadLaunch({ map: 'village', act: 'mini', party: party, tier: d.done['1.a3'] ? 3 : 1 });
    else U.roadLaunch({ map: L.acts.find(a => a.id === act).map, act: act, party: party, level: lvl });
  };

  // ---------- récompenses ----------
  WB.roadRewards = function (G) {
    const R = G.results, s = U.save, r = WB.roadSave(), cfg = G.cfg; if (U.rewardDone) return; U.rewardDone = true;
    G.rewSnap = { coins: s.coins, matches: s.stats.matches, kills: s.stats.kills, wins: s.stats.wins, lvKills: s.lvKills, level: s.level };   // permet de reprendre la partie sans garder la récompense de la défaite
    const coins = R.coins + (R.win ? 40 : 5); s.coins += coins; s.stats.matches++; s.stats.kills += R.kills; if (R.win) s.stats.wins++;
    if (R.win && cfg.level >= 2) r.done[cfg.level + '.' + cfg.act] = 1;
    const arBefore = Object.assign({}, r.arenas);
    if (R.win && cfg.level === 3 && cfg.act === 'a9' && !WB.specialOwned('roi_abysses') && !r.roiAnnounced) { r.roiAnnounced = true; R.unlocks = R.unlocks || []; R.unlocks.push('Boss : Roi des Abysses (choix gratuit ou achat, Collection)'); }
    if (R.win) { if (cfg.act === 'a1' || cfg.act === 'a2') r.done['1.' + cfg.act] = 1; if (cfg.act === 'a3' && (R.bossDead || (R.stats && R.stats.boss))) { r.done['1.a3'] = 1; r.arenas.storm_hall = true; } }
    if (R.win) { if (cfg.level === 3 && cfg.act === 'a9') r.done['3.a9'] = 1; WB.roadSave(); R.unlocks = R.unlocks || []; (WB.PREM_ORDER || []).forEach(function (id) { if (r.arenas[id] && !arBefore[id]) R.unlocks.push('Arène premium : ' + WB.PREMIUM[id].name); }); }
    s.lvKills = (s.lvKills || 0) + R.xp; let up = 0, unlock = [];
    while (s.level < WB.MAXLV && s.lvKills >= WB.xpNeed(s.level)) { s.lvKills -= WB.xpNeed(s.level); s.level++; up++; if (WB.slotCount(s.level) > WB.slotCount(s.level - 1)) unlock.push('case de capacité ' + WB.slotCount(s.level)); if (WB.chainMax(s.level) > WB.chainMax(s.level - 1)) unlock.push('enchaînement de ' + WB.chainMax(s.level)); }
    if (s.level >= WB.MAXLV) s.lvKills = 0;
    U.rew = { coins: coins, tro: 0, up: up, unlock: unlock }; if (up) { WB.snd.play('levelup'); U.showToast('Niveau ' + s.level + ' atteint !', '#ffe27a'); } U.commit();
  };
  // reprise après une défaite : la partie repart exactement où elle s'est arrêtée
  WB.roadContinue = function (G) {
    const R = G.road, s = U.save; if (!R || !G.over || R.win) return false;
    const q = G.rewSnap; if (q) { s.coins = q.coins; s.stats.matches = q.matches; s.stats.kills = q.kills; s.stats.wins = q.wins; s.lvKills = q.lvKills; s.level = q.level; G.rewSnap = null; U.commit(); }
    const back = f => { f.alive = true; f.hp = f.maxhp; f.st = { invuln: 3 }; f.dots = []; f.vx = f.vy = f.kx = f.ky = 0; f.respawnT = 0; f.dash = null; f.drown = 0; f.swallowed = null; f.ghost = false; if (f.road) { f.road.ko = false; f.road.rev = 0; } if (f.ai) { f.ai.target = null; f.ai.path = null; }
      G.fx('ring', f.x, f.y, { r: 100, col: '#7dff9a', life: 0.7, w: 7 }); G.fx('burst', f.x, f.y, { col: '#d6ffe0', n: 18, life: 0.7 }); };
    for (const f of G.F) { if (f.team === 0 && (f.kind === 'player' || f.kind === 'bot') && !f.alive) back(f); else if (f.road && (f.road.cls === 'npc') && !f.alive) { back(f); f.st.invuln = 3; } else if (f.road && f.road.comp && f.road.ko) back(f); }
    if (R.npcObj) { const n = R.npcObj; if (G.F.indexOf(n) < 0) G.F.push(n); const k = R.npcIn || {}; if (k.foes && R.foes.indexOf(n) < 0) R.foes.push(n); if (k.allies && R.allies.indexOf(n) < 0) R.allies.push(n); back(n); n.st.invuln = 3; R.npcObj = null; }
    G.timeLeft = 1e9; R.fail = null; R.npcDead = false; R.done = false; R.win = false; R.rev = {}; G.over = false; G.results = null; U.rewardDone = false; U.paused = false;
    WB.input.reset(); WB.sdk.msg('gameplay_started'); G.sfx('levelup'); U.showToast('Tu reprends là où tu es tombé', '#9dffb0'); U.go('game'); return true;
  };
  WB.roadResults = function (ctx, G, time) {
    const W = U.VW, H = U.VH, R = G.results, T = U.text, P = U.panel, B = U.button, rw = U.rew || { coins: 0, up: 0 };
    ctx.fillStyle = 'rgba(4,6,20,.82)'; ctx.fillRect(0, 0, W, H);
    T(R.win ? 'MISSION ACCOMPLIE' : 'MISSION ÉCHOUÉE', W / 2, 52, 44, R.win ? '#ffd24a' : '#ff8a8a', 'center', 8);
    if (R.fail) T(R.fail, W / 2, 92, 17, '#ffb0b0', 'center', 4);
    const pw = Math.min(560, W - 40), x0 = W / 2 - pw / 2; P(x0, 112, pw, 250, { r: 14 });
    const rows = [['Ennemis vaincus', R.stats.kills || 0], ['Générateurs détruits', R.stats.gens || 0], ['Secrets trouvés', R.stats.secrets || 0], ['Pièces gagnées', '+' + rw.coins], ['XP de compte (Road Game)', '+' + R.xp]];
    rows.forEach((q, i) => { T(q[0], x0 + 28, 142 + i * 34, 17, '#cfe0ff', 'left', 3); T(String(q[1]), x0 + pw - 28, 142 + i * 34, 19, '#ffe27a', 'right', 4); });
    if (rw.up) T('Niveau du compte : ' + U.save.level + ' atteint !', W / 2, 300, 17, '#9dffb0', 'center', 4);
    U.levelProgress(ctx, W / 2, 312, 300, false);
    if (R.unlocks && R.unlocks.length) { const ut = 'Débloqué : ' + R.unlocks.join(', '); T(ut, W / 2, 378, U.fit(ut, 16, W - 40, 10), '#ffd24a', 'center', 4); }
    const r = WB.roadSave(); const by = 394;
    const cf = U.roadCfg || {}, lv = cf.level || U.roadLevel || 1, LV = WB.ROAD_LEVELS[lv - 1];
    let nx = null;   // cible du bouton Suivant : acte suivant du niveau, sinon premier acte du niveau suivant
    if (R.win && LV && LV.acts) {
      const ai = LV.acts.findIndex(a => a.id === cf.act), na = ai >= 0 ? LV.acts[ai + 1] : null;
      if (na && na.playable !== false && WB.roadActOpen(lv, na.id)) nx = { l: lv, a: na.id };
      else if (ai >= 0 && !na) { const NL = WB.ROAD_LEVELS[lv]; if (NL && NL.acts && NL.acts[0] && NL.acts[0].playable !== false && WB.roadActOpen(lv + 1, NL.acts[0].id)) nx = { l: lv + 1, a: NL.acts[0].id }; }
    }
    const pend = R.win && WB.roadSave().pending;
    const second = pend ? { label: 'Boss gratuit', style: 'gold', fn: function () { U.afterWin(function () { U.go('roadfree'); }); } } : { label: 'Continuer', style: 'blue', fn: function () { U.afterWin(function () { U.go('roadlvl'); }); } };
    if (nx) {
      B(W / 2 - 150, by, 300, 56, { label: 'Suivant', style: 'green', size: 22, fn: function () { U.afterWin(function () { U.roadActStart(nx.l, nx.a, cf.party || 1); }); } });
      B(W / 2 - 150, by + 62, 146, 46, { label: second.label, style: second.style, size: 16, fn: second.fn });
      B(W / 2 + 4, by + 62, 146, 46, { label: 'Rejouer', style: 'blue', size: 16, fn: function () { U.roadLaunch(U.roadCfg); } });
      return;
    }
    if (pend) B(W / 2 - 150, by, 300, 56, { label: 'Choisir ton boss gratuit', style: 'gold', size: 20, fn: function () { U.afterWin(function () { U.go('roadfree'); }); } });
    else if (R.win) B(W / 2 - 150, by, 300, 56, { label: 'Continuer', style: 'green', size: 22, fn: function () { U.afterWin(function () { U.go('roadlvl'); }); } });
    else B(W / 2 - 150, by - 4, 300, 56, { label: 'Reprendre ici', style: 'green', size: 22, fn: function () { WB.roadContinue(G); } });
    if (R.win) B(W / 2 - 150, by + 66, 300, 50, { label: 'Rejouer', style: 'blue', size: 18, fn: function () { U.roadLaunch(U.roadCfg); } });
    else { B(W / 2 - 150, by + 62, 146, 46, { label: 'Recommencer', style: 'red', size: 16, fn: function () { U.roadLaunch(U.roadCfg); } }); B(W / 2 + 4, by + 62, 146, 46, { label: 'Retour', style: 'blue', size: 16, fn: function () { U.go('roadlvl'); } }); }
  };

  // ---------- écrans ----------
  const sc = U.screens, T = U.text, P = U.panel, B = U.button; let sagaSel = 'main', party = 1;
  const ctx = () => U.ctx;
  sc.road = function (time) {
    const W = U.VW, H = U.VH, c = ctx(); U.bg(time); U.topBar('Road Game', 'menu'); const d = WB.roadSave();
    WB.SAGAS.forEach(function (sg, i) { const y = 74 + i * 66; B(16, y, 230, 58, { style: sagaSel === sg.id ? 'green' : 'dark', sel: sagaSel === sg.id, fn: function () { sagaSel = sg.id; WB.snd.play('click'); }, draw: function (cx, cy) { T(sg.name, cx, cy - 9, 15, '#fff', 'center', 3); T(sg.open ? sg.desc : (WB.roadUnlockedSaga(sg.id) ? 'Disponible bientôt' : 'Verrouillée'), cx, cy + 14, 12, sg.open ? '#9dffb0' : '#ffb0b0', 'center', 3); } }); });
    B(16, H - 74, 230, 54, { label: 'COLLECTION', style: 'gold', size: 20, fn: function () { U.go('roadcoll'); } });
    const x0 = 262, w = W - x0 - 16; P(x0, 74, w, H - 94, { r: 14 });
    const sg = WB.SAGAS.find(s => s.id === sagaSel);
    T(sg.name, x0 + w / 2, 100, 24, '#fff', 'center', 5);
    if (sg.id === 'main') {
      WB.drawWorldMap(T, time, x0 + 10, 112, w - 20, H - 94 - 48, d);
    } else { T(sg.desc, x0 + w / 2, 140, 16, '#cfe0ff', 'center', 3); T('Condition d\'accès : ' + sg.req, x0 + w / 2, 190, 15, '#ffe9a8', 'center', 3); if (sg.chars) T(sg.chars, x0 + w / 2, 222, 14, '#9fb4ff', 'center', 3); T('Contenu en préparation : l\'architecture est en place, les niveaux arrivent plus tard.', x0 + w / 2, 270, 13, '#9aa0b8', 'center', 3); }
    U.drawToast();
  };
  sc.roadlvl = function (time) {
    const W = U.VW, H = U.VH, L = WB.ROAD_LEVELS[(U.roadLevel || 1) - 1], d = WB.roadSave(); U.bg(time); U.topBar('Niveau ' + L.n + ' : ' + L.name, 'road');
    P(16, 74, W - 32, 82, { r: 12 }); U.para(L.story, W / 2, 91, W - 72, 14, '#cfe0ff', 'center', 3, 2, 17); T((L.mini ? 'Mini-boss : ' + L.mini + '    ' : '') + 'Boss : ' + L.boss, W / 2, 128, 14, '#ffe9a8', 'center', 3);
    if (L.bossId && WB.BOSS_BY_ID && WB.BOSS_BY_ID[L.bossId]) { const bossArt=WB.BOSS_BY_ID[L.bossId]; T('Arme signature : ' + bossArt.weapon, W / 2, 144, 12, '#9fe7ff', 'center', 3); }
    T('Groupe', 90, 190, 16, '#fff', 'center', 4);
    for (let n = 1; n <= 4; n++) B(150 + (n - 1) * 70, 170, 62, 40, { style: party === n ? 'green' : 'dark', sel: party === n, label: n === 1 ? 'Solo' : String(n), size: 16, fn: function () { party = n; WB.snd.play('click'); } });
    T(party === 1 ? 'Solo' : 'Coop local : les ' + (party - 1) + ' allié(s) sont joués par l\'IA. Ennemis plus résistants selon la taille du groupe.', 450, 190, 12, '#9fb4ff', 'left', 3);
    if (L.n === 3 && WB.abyssStory) T(WB.abyssStory.recap(), W / 2, 212, 12, '#ffe9a8', 'center', 3);
    const items = L.acts.map((a, i) => ({ id: a.id, t: a.name + ' : ' + a.sub, ok: WB.roadActOpen(L.n, a.id), done: d.done[L.n + '.' + a.id], soon: a.playable === false, free: !!a.free, sub: a.sub, chap: a.name }));
    if (L.n === 1) { items.push({ id: 'mini', t: 'Mini-boss : ' + L.mini, ok: !!d.done['1.a1'], done: !!d.unlocked.gardien }); items.push({ id: 'boss', t: 'Boss : ' + L.boss, ok: !!d.done['1.a3'], done: !!d.unlocked.seigneur || !!d.arenas.storm_hall }); }
    const status = it => it.soon ? 'Bientôt' : it.ok ? (it.done ? 'Terminé : rejouable' : 'Prêt') : 'Verrouillé';
    if (items.some(it => it.free)) {
      // chapitres à ordre libre : deux colonnes (la liste à une colonne dépassait de l'écran)
      const colW = Math.min(420, (W - 56) / 2), gx = 16, x0 = W / 2 - colW - gx / 2, x1 = W / 2 + gx / 2, y0 = 232;
      const row = (it, x, y, w, h, label) => B(x, y, w, h, { style: it.ok ? (it.done ? 'gold' : 'blue') : 'gray', off: !it.ok, fn: function () { if (it.ok) U.roadActStart(L.n, it.id, party); }, draw: function (cx, cy) { T(label, x + 14, cy, 14, '#fff', 'left', 3); T(status(it), x + w - 12, cy, 11, '#ffe9a8', 'right', 3); } });
      let y = y0;
      const free = items.filter(it => it.free), first = items[0], rest = items.filter(it => !it.free && it !== first);
      row(first, x0, y, colW, 40, first.chap + ' : ' + first.sub); y += 46;
      T('Chapitre 2 : les cinq territoires, dans l\'ordre de ton choix', x0 + 4, y + 10, 12, '#9fe7ff', 'left', 3); y += 24;
      free.forEach(it => { row(it, x0 + 12, y, colW - 12, 34, it.sub); y += 38; });
      y = y0;
      rest.forEach(it => { row(it, x1, y, colW, 40, it.chap + ' : ' + it.sub); y += 46; });
      T('Le chapitre 3 s\'ouvre quand les cinq territoires sont vaincus.', x1 + 4, y + 8, 11, '#9fb4ff', 'left', 3);
    } else items.forEach(function (it, i) { const y = 224 + i * 54, w = Math.min(640, W - 60), x = W / 2 - w / 2; B(x, y, w, 46, { style: it.ok ? (it.done ? 'gold' : 'blue') : 'gray', off: !it.ok, fn: function () { if (it.ok) U.roadActStart(L.n, it.id, party); }, draw: function (cx, cy) { T(it.t, x + 20, cy - 6, 16, '#fff', 'left', 3); T(status(it), x + 20, cy + 13, 11, '#ffe9a8', 'left', 3); } }); });
    U.drawToast();
  };
  let roadCollTab = 'personnages', collPage = 0;
  sc.roadcoll = function (time) {
    const W = U.VW, H = U.VH, d = WB.roadSave(), T = U.text, P = U.panel, B = U.button;
    U.bg(time); U.topBar('Collection Road Game', 'road');
    const tabs = [['personnages', 'PERSONNAGES'], ['accompagnateurs', 'ACCOMPAGNATEURS'], ['arenes', 'ARÈNES'], ['progression', 'PROGRESSION']];
    const gap = 8, tw = Math.min(194, (W - 48 - gap * 3) / 4), tx = (W - (tw * 4 + gap * 3)) / 2;
    tabs.forEach(function (q, i) { B(tx + i * (tw + gap), 66, tw, 42, { label: q[1], style: roadCollTab === q[0] ? 'green' : 'dark', size: 13, fn: function () { roadCollTab = q[0]; collPage = 0; WB.snd.play('click'); } }); });
    const unlockedSpecials = WB.SPECIALS.filter(x => WB.specialOwned(x.id));
    const companions = WB.COMPS ? Object.keys(WB.COMPS).map(k => WB.COMPS[k]).filter(x => d.recruited && d.recruited[x.id]) : [];
    const arenaDefs = (WB.PREM_ORDER || []).map(function (id) { const P = WB.PREMIUM[id]; return { key: id, name: P.name, desc: P.desc, level: P.level }; });
    const arenas = arenaDefs.filter(x => d.arenas && d.arenas[x.key]);
    const levelDone = WB.ROAD_LEVELS.filter(L => WB.roadLevelDone(L.n));
    const cards = [];
    if (roadCollTab === 'personnages') {
      unlockedSpecials.forEach(x => cards.push({ title: x.name, subtitle: WB.TIER_NAME[x.tier] || 'Particulier', detail: x.hint || 'Personnage obtenu dans le Road Game', status: 'DÉBLOQUÉ' }));
      const BOSSC = { seigneur: ['Le Seigneur de la Foudre', 'Boss suprême du niveau 1'], zero: ['Le Dieu du Zéro Éternel', 'Boss suprême du niveau 2'], roi_abysses: ['Le Roi des Abysses', 'Boss suprême du niveau 3'] };
      WB.roadBossCands(d).forEach(id => cards.push({ title: BOSSC[id][0], subtitle: BOSSC[id][1], detail: d.freeUsed || d.freeBossChoice ? 'Boss gratuit déjà attribué. Déblocage payant.' : 'Au choix gratuit (un seul pour toute la vie du compte) ou payant.', status: d.freeUsed || d.freeBossChoice ? 'À ACHETER' : 'CHOIX GRATUIT OU ACHAT', buy: id, pending: !(d.freeUsed || d.freeBossChoice) }));
    } else if (roadCollTab === 'accompagnateurs') {
      companions.forEach(x => cards.push({ title: x.name, subtitle: 'Accompagnateur du Road Game', detail: x.role || 'Allié recruté dans le royaume', status: 'RECRUTÉ' }));
    } else if (roadCollTab === 'arenes') {
      arenaDefs.forEach(function (x) { const on = !!(d.arenas && d.arenas[x.key]); cards.push({ title: x.name, subtitle: 'Arène premium, niveau ' + x.level, detail: on ? x.desc + '. Disponible dans les combats personnalisés.' : 'Termine le niveau ' + x.level + ' pour la débloquer.', status: on ? 'DÉBLOQUÉE' : 'VERROUILLÉE', pending: !on }); });
    } else {
      levelDone.forEach(x => cards.push({ title: 'Niveau ' + x.n + ' : ' + x.name, subtitle: 'Royaume terminé', detail: 'Progression finale enregistrée. Les récompenses du royaume sont conservées.', status: 'TERMINÉ' }));
      if (d.freeUsed) cards.push({ title: 'Choix du boss gratuit', subtitle: 'Droit à vie utilisé', detail: 'Boss choisi : ' + ((WB.SPECIALS.find(x => x.id === d.freeBossChoice) || {}).name || d.freeBossChoice || 'choix enregistré'), status: 'DÉFINITIF' });
      else cards.push({ title: 'Choix du boss gratuit', subtitle: 'Droit à vie', detail: d.pending ? 'Un choix est disponible. Tu peux le faire maintenant ou le conserver pour un boss ultérieur.' : 'Le droit sera proposé après la victoire sur un boss suprême.', status: d.pending ? 'DISPONIBLE' : 'EN ATTENTE' });
    }
    T('Objets obtenus : ' + cards.filter(x => !x.pending).length, W / 2, 126, 13, '#cfe0ff', 'center', 3);
    const cols = 3, cw = Math.min(258, (W - 56) / 3), ch = 116, gx = 12, gy = 12, totalW = cols * cw + (cols - 1) * gx, x0 = (W - totalW) / 2;
    if (!cards.length) { P(W / 2 - 290, 174, 580, 142, { r: 14 }); T(roadCollTab === 'personnages' ? 'Aucun personnage du Road Game débloqué pour le moment.' : roadCollTab === 'accompagnateurs' ? 'Aucun accompagnateur recruté pour le moment.' : roadCollTab === 'arenes' ? 'Aucune arène de royaume débloquée pour le moment.' : 'Aucun royaume terminé pour le moment.', W / 2, 230, 16, '#cfe0ff', 'center', 4); }
    const perPage = 6, pages = Math.max(1, Math.ceil(cards.length / perPage)); collPage = Math.max(0, Math.min(pages - 1, collPage));
    cards.slice(collPage * perPage, collPage * perPage + perPage).forEach(function (q, i) {
      const col = i % cols, row = (i / cols) | 0, x = x0 + col * (cw + gx), y = 150 + row * (ch + gy);
      P(x, y, cw, ch, { r: 12, stroke: q.pending ? '#e7b94a' : 'rgba(125,180,255,.35)' });
      T(q.title, x + 12, y + 20, U.fit(q.title, 14, cw - 24, 10), '#fff', 'left', 3); T(q.subtitle, x + 12, y + 40, U.fit(q.subtitle, 12, cw - 24, 9), '#ffd24a', 'left', 2); U.para(q.detail, x + 12, y + 60, cw - 24, 11, '#cfe0ff', 'left', 2, q.buy ? 2 : 3, 14); T(q.status, q.buy ? x + 12 : x + cw - 12, y + ch - 12, q.buy ? U.fit(q.status, 11, cw - 140, 8) : 11, q.pending || q.buy ? '#ffd24a' : '#9dffb0', q.buy ? 'left' : 'right', 2);
      if (q.buy) { const bid = q.buy === true ? 'seigneur' : q.buy, price = WB.ROAD_PRICE[bid]; B(x + cw - 116, y + ch - 34, 104, 26, { label: 'Acheter ' + price, style: 'gold', size: 10, off: U.save.coins < price, fn: function () { if (U.save.coins < price) { U.showToast('Pièces insuffisantes', '#ffb0b0'); return; } d.purchasedBosses = d.purchasedBosses || {}; d.purchasedBosses[bid] = 1; d.unlocked[bid] = 1; U.save.coins -= price; U.commit(); WB.snd.play('coin'); U.showToast(q.title + ' est débloqué définitivement.', '#9dffb0'); } }); }
    });
    if (roadCollTab === 'personnages' && d.pending) B(W / 2 - 130, H - 84, 260, 40, { label: 'Examiner mon choix gratuit', style: 'gold', size: 13, fn: function () { U.go('roadfree'); } });
    if (pages > 1) { B(W - 190, H - 84, 50, 36, { label: '‹', style: 'blue', size: 22, off: collPage === 0, fn: function () { collPage--; WB.snd.play('click'); } }); T((collPage + 1) + ' / ' + pages, W - 105, H - 66, 14, '#fff', 'center', 3); B(W - 70, H - 84, 50, 36, { label: '›', style: 'blue', size: 22, off: collPage >= pages - 1, fn: function () { collPage++; WB.snd.play('click'); } }); }
    T('La Collection ne rend jamais un personnage jouable : seul un déblocage confirmé le permet.', W / 2, H - 22, U.fit('La Collection ne rend jamais un personnage jouable : seul un déblocage confirmé le permet.', 12, W - 40, 9), '#9aaacb', 'center', 2);
    U.drawToast();
  };
  let freeSel = null;
  sc.roadfree = function (time) {
    const W = U.VW, H = U.VH, d = WB.roadSave(), cands = WB.roadBossCands(d), NAMES = { seigneur: 'Le Seigneur de la Foudre', zero: 'Le Dieu du Zéro Éternel', roi_abysses: 'Le Roi des Abysses' };
    U.bg(time); U.topBar('Boss suprême gratuit', 'roadcoll');
    if (!cands.length || d.freeUsed || d.freeBossChoice) { U.go('roadcoll'); return; }
    if (cands.indexOf(freeSel) < 0) freeSel = null;
    const ph = 214 + cands.length * 60; P(W / 2 - 320, 80, 640, ph, { r: 16 });
    T('Choisis le boss que tu gardes gratuitement', W / 2, 114, U.fit('Choisis le boss que tu gardes gratuitement', 22, 600, 14), '#ffd24a', 'center', 5);
    U.para('Un seul boss suprême est gratuit pour toute la vie du compte. Tous les autres sont payants. Tu peux aussi attendre un boss que tu préfères.', W / 2, 150, 580, 14, '#fff', 'center', 3, 2, 18);
    cands.forEach(function (id, i) { const y = 190 + i * 60, on = freeSel === id; B(W / 2 - 250, y, 500, 50, { label: NAMES[id], style: on ? 'green' : 'blue', size: 20, fn: function () { freeSel = id; WB.snd.play('click'); } }); });
    const by = 200 + cands.length * 60;
    B(W / 2 - 270, by, 260, 56, { label: freeSel ? 'Confirmer : ' + NAMES[freeSel].replace(/^L[ea] /, '') : 'Choisis un boss', sub: 'gratuit, définitif', style: 'gold', size: 15, off: !freeSel, fn: function () { if (!freeSel) return; d.unlocked[freeSel] = 1; d.freeUsed = true; d.freeBossChoice = freeSel; d.pending = null; U.commit(); WB.snd.play('levelup'); U.showToast(NAMES[freeSel] + ' est à toi', '#ffe27a'); freeSel = null; U.go('roadcoll'); } });
    B(W / 2 + 10, by, 260, 56, { label: 'Plus tard', sub: 'garder mon choix', style: 'blue', size: 20, fn: function () { U.go('roadlvl'); } }); U.drawToast();
  };
})(window.WB);
