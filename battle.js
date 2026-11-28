'use strict';
// Battle Royal : arène qui s'effondre depuis les extrémités, solo ou duo (âmes et résurrection).
window.WB = window.WB || {};
(function (WB) {
  const TS = WB.TS, WW = WB.WW, WH = WB.WH, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  // Paramètres réglables
  const BP = WB.BP = {
    grace: 20,        // secondes avant le premier avertissement
    stages: 6,        // nombre d'effondrements
    gap: 33,          // secondes entre deux avertissements
    warn: 10,         // durée de l'avertissement avant la chute
    shrink: 12,       // durée de la chute
    finalW: 700, finalH: 520,   // taille de la zone finale (pixels)
    dmg0: 0.05, dmgStep: 0.02,  // part des PV max perdue par seconde hors zone, +dmgStep par effondrement
    tick: 0.5,
    soulWin: 22,      // temps laissé au coéquipier pour atteindre l'âme
    reviveT: 6,       // temps pendant lequel il doit porter l'âme avant le retour de l'ami
    reviveHp: 0.5,    // part des PV rendue à l'ami
    pickR: 46,
    endDelayWin: 1.6, endDelayOut: 2.6
  };

  const isF = f => f.kind === 'player' || f.kind === 'bot';

  function rectAt(B, k) {
    const a = B.R0, b = B.Rf, u = k / BP.stages;
    return { x0: lerp(a.x0, b.x0, u), y0: lerp(a.y0, b.y0, u), x1: lerp(a.x1, b.x1, u), y1: lerp(a.y1, b.y1, u) };
  }
  function zoneAt(B, t) {
    const S = BP.stages;
    for (let i = 1; i <= S; i++) {
      const ws = BP.grace + BP.gap * (i - 1), ss = ws + BP.warn, se = ss + BP.shrink;
      if (t < ws) return { phase: 'wait', k: i - 1, cur: rectAt(B, i - 1), next: null, tl: ss - t };
      if (t < ss) return { phase: 'warn', k: i - 1, cur: rectAt(B, i - 1), next: rectAt(B, i), tl: ss - t };
      if (t < se) { const u = ease((t - ss) / BP.shrink), a = rectAt(B, i - 1), b = rectAt(B, i); return { phase: 'shrink', k: i, cur: { x0: lerp(a.x0, b.x0, u), y0: lerp(a.y0, b.y0, u), x1: lerp(a.x1, b.x1, u), y1: lerp(a.y1, b.y1, u) }, next: b, tl: se - t }; }
    }
    return { phase: 'final', k: S, cur: rectAt(B, S), next: null, tl: 0 };
  }
  WB.brOut = function (G, x, y) { const c = G.br && G.br.cur; return !!c && (x < c.x0 || x > c.x1 || y < c.y0 || y > c.y1); };
  const unitOf = f => f.team;

  // ---------- démarrage ----------
  WB.brStart = function (G) {
    const W = G.world, duo = G.mode.size === 2;
    const sp = W.spawns.slice(0, 14).sort(() => Math.random() - 0.5);
    const c = sp[(Math.random() * sp.length) | 0];
    const fw = BP.finalW, fh = BP.finalH, cx = clamp(c.x, fw / 2 + 10, WW - fw / 2 - 10), cy = clamp(c.y, fh / 2 + 10, WH - fh / 2 - 10);
    const B = G.br = {
      duo: duo, R0: { x0: 0, y0: 0, x1: WW, y1: WH }, Rf: { x0: cx - fw / 2, y0: cy - fh / 2, x1: cx + fw / 2, y1: cy + fh / 2 },
      cur: null, next: null, phase: 'wait', k: 0, tl: 0, souls: [], rank: {}, units: [], aliveN: 0, endT: 0, dmgT: 0, cleanT: 0, fxT: 0, lastPhase: '', msg: null
    };
    const z = zoneAt(B, 0); B.cur = z.cur;
    const units = new Set(); G.F.forEach(f => { if (isF(f)) units.add(unitOf(f)); }); B.units = Array.from(units); B.aliveN = B.units.length;
    // départs répartis, coéquipiers côte à côte
    const place = {}; let n = 0;
    G.F.forEach(f => {
      if (!isF(f)) return;
      const u = unitOf(f); if (!place[u]) place[u] = sp[n++ % sp.length];
      const p = W.nearFloor(place[u].x + (duo ? (f.id % 2 ? 34 : -34) : 0), place[u].y, 3); f.x = p.x; f.y = p.y; f.st.invuln = 3.2;
    });
    G.cam.x = G.player.x; G.cam.y = G.player.y;
    const fin = G.finish; G.finish = function () { finish(G, fin); };
  };

  // ---------- mort, âmes ----------
  WB.brOnDeath = function (t) {
    const G = WB.G, B = G.br; if (!B || G.over) return;
    t.respawnT = 1e9; t.out = false;
    if (!B.duo) { t.out = true; return; }
    const mate = G.F.find(f => isF(f) && f !== t && f.alive && f.team === t.team);
    if (!mate) { t.out = true; return; }
    B.souls.push({ o: t, team: t.team, x: t.x, y: t.y, win: BP.soulWin, carrier: null, rt: 0, t: 0 });
    if (t === G.player) WB.ui.showToast('Ton âme attend ton coéquipier', '#cfe8ff'); else if (mate === G.player) WB.ui.showToast('Va chercher l\'âme de ' + t.name + ' !', '#cfe8ff');
    G.fx('ring', t.x, t.y, { r: 70, col: '#bfe4ff', life: 0.8, w: 5 });
  };
  function revive(G, s, by) {
    const o = s.o, p = G.world.nearFloor(by.x + 34, by.y, 3);
    o.alive = true; o.hp = Math.round(o.maxhp * BP.reviveHp); o.st = { invuln: 2.6 }; o.dots = []; o.x = p.x; o.y = p.y; o.vx = o.vy = o.kx = o.ky = 0; o.beacon = null; o.dash = null; o.drown = 0; o.out = false; o.respawnT = 0;
    if (o.ai) { o.ai.target = null; o.ai.path = null; }
    G.fx('ring', o.x, o.y, { r: 110, col: '#bfe4ff', life: 0.7, w: 8 }); G.fx('burst', o.x, o.y, { col: '#e6f6ff', n: 22, life: 0.8 }); G.shake(5); G.sfx('levelup');
    G.text(o.x, o.y - 50, 'DE RETOUR !', '#bfe4ff', 20);
    if (o === G.player) WB.ui.showToast('Ton coéquipier t\'a ramené !', '#bfe4ff');
  }
  function updateSouls(G, dt) {
    const B = G.br;
    for (let i = B.souls.length - 1; i >= 0; i--) {
      const s = B.souls[i]; s.t += dt;
      if (s.o.alive) { B.souls.splice(i, 1); continue; }
      if (!s.carrier) {
        s.win -= dt;
        const mate = G.F.find(f => isF(f) && f !== s.o && f.alive && f.team === s.team && Math.hypot(f.x - s.x, f.y - s.y) < BP.pickR + f.r);
        if (mate) { s.carrier = mate; s.rt = BP.reviveT; G.fx('ring', s.x, s.y, { r: 60, col: '#bfe4ff', life: 0.5, w: 5 }); if (mate === G.player || s.o === G.player) WB.ui.showToast('Âme récupérée : tiens ' + BP.reviveT + ' s', '#bfe4ff'); continue; }
        if (s.win <= 0) { s.o.out = true; B.souls.splice(i, 1); G.fx('burst', s.x, s.y, { col: '#9fb4d8', n: 14, life: 0.7 }); if (s.o === G.player) WB.ui.showToast('Ton âme s\'est éteinte', '#ff9a9a'); }
      } else {
        const c = s.carrier;
        if (!c.alive) { s.o.out = true; B.souls.splice(i, 1); G.fx('burst', s.x, s.y, { col: '#9fb4d8', n: 14, life: 0.7 }); continue; }
        s.x += (c.x - s.x) * Math.min(1, dt * 9); s.y += (c.y - 26 - s.y) * Math.min(1, dt * 9);
        s.rt -= dt;
        if (s.rt <= 0) { B.souls.splice(i, 1); revive(G, s, c); }
      }
    }
  }
  WB.brCamTarget = function (G) {
    const p = G.player, B = G.br; if (!B) return null;
    const s = B.souls.find(q => q.o === p && q.carrier); if (s) return s.carrier;
    const m = G.F.find(f => isF(f) && f !== p && f.alive && f.team === p.team); if (m) return m;
    // éliminé : on suit le dernier adversaire visible
    return G.F.find(f => isF(f) && f.alive) || null;
  };

  // ---------- IA des bots ----------
  function pointIn(G, R, m) { const x = rndIn(R.x0 + m, R.x1 - m), y = rndIn(R.y0 + m, R.y1 - m); return G.world.nearFloor(x, y, 4); }
  function rndIn(a, b) { return b <= a ? (a + b) / 2 : a + Math.random() * (b - a); }
  WB.brDecide = function (f) {
    const G = WB.G, B = G.br; if (!B || !f.ai || !isF(f)) return false;
    const ai = f.ai, R = B.next || B.cur;
    // aller chercher l'âme du coéquipier
    const s = B.souls.find(q => q.team === f.team && !q.carrier && q.o !== f);
    if (s && f.alive) { ai.target = null; ai.mode = 'goto'; ai.goal = { x: s.x, y: s.y }; return true; }
    if (f.x < R.x0 + 60 || f.x > R.x1 - 60 || f.y < R.y0 + 60 || f.y > R.y1 - 60) {
      const gx = clamp(f.x, R.x0 + 140, R.x1 - 140), gy = clamp(f.y, R.y0 + 140, R.y1 - 140), p = G.world.nearFloor(gx, gy, 5);
      ai.target = null; ai.mode = 'goto'; ai.goal = { x: p.x, y: p.y }; return true;
    }
    if (ai.wg && (ai.wg.x < R.x0 + 60 || ai.wg.x > R.x1 - 60 || ai.wg.y < R.y0 + 60 || ai.wg.y > R.y1 - 60)) ai.wg = null;
    if (!ai.wg || ai.wanderT <= 0) { ai.wg = pointIn(G, R, 90); ai.wanderT = 5 + Math.random() * 4; }
    return false;
  };

  // ---------- mise à jour ----------
  function update(dt) {
    const G = WB.G; if (!G || !G.br || G.over || !G.started) return;
    const B = G.br, z = zoneAt(B, G.t);
    if (z.phase !== B.lastPhase) {
      if (z.phase === 'warn') { WB.ui.showToast('L\'arène va s\'effondrer !', '#ff9a5a'); G.sfx('count'); }
      if (z.phase === 'shrink') { G.sfx('boom', 0.7); G.shake(6); }
      if (z.phase === 'final' && B.lastPhase) WB.ui.showToast('Zone finale', '#ff7a7a');
      B.lastPhase = z.phase;
    }
    B.cur = z.cur; B.next = z.next; B.phase = z.phase; B.k = z.k; B.tl = z.tl;
    // dégâts hors zone
    B.dmgT += dt;
    if (B.dmgT >= BP.tick) {
      const step = B.dmgT; B.dmgT = 0; const rate = BP.dmg0 + BP.dmgStep * B.k;
      for (const f of G.F) {
        if (!f.alive || !isF(f) || !WB.brOut(G, f.x, f.y)) continue;
        const a = f.maxhp * rate * step; f.hp -= a; f.hurtT = 0.5; f.flash = 0.1;
        G.fx('burst', f.x, f.y + 6, { col: '#6a5aa8', n: 5, life: 0.5 });
        if (f === G.player) { G.text(f.x, f.y - 30, Math.round(a), '#c9a8ff', 15); G.shake(3); }
        if (f.hp <= 0) G.kill(f, null, 'zone');
      }
    }
    // objets tombés dans le vide
    B.cleanT += dt;
    if (B.cleanT > 1) { B.cleanT = 0; for (let i = G.pickups.length - 1; i >= 0; i--) if (WB.brOut(G, G.pickups[i].x, G.pickups[i].y)) G.pickups.splice(i, 1); }
    // débris sur les bords qui tombent
    B.fxT -= dt;
    if (B.fxT <= 0 && z.phase === 'shrink' && G.view) {
      B.fxT = 0.12; const v = G.view, c = B.cur;
      const pts = [[rndIn(Math.max(c.x0, v.x0), Math.min(c.x1, v.x0 + v.w)), c.y0], [rndIn(Math.max(c.x0, v.x0), Math.min(c.x1, v.x0 + v.w)), c.y1], [c.x0, rndIn(Math.max(c.y0, v.y0), Math.min(c.y1, v.y0 + v.h))], [c.x1, rndIn(Math.max(c.y0, v.y0), Math.min(c.y1, v.y0 + v.h))]];
      for (const p of pts) if (p[0] > v.x0 - 30 && p[0] < v.x0 + v.w + 30 && p[1] > v.y0 - 30 && p[1] < v.y0 + v.h + 30) G.fx('burst', p[0], p[1], { col: '#4a4660', n: 5, life: 0.6 });
    }
    updateSouls(G, dt);
    // classement des unités
    const alive = new Set(); for (const f of G.F) if (isF(f) && f.alive) alive.add(unitOf(f));
    for (const u of B.units) if (B.rank[u] == null && !alive.has(u)) B.rank[u] = B.aliveN;
    B.aliveN = alive.size;
    if (B.souls.length) B.souls = B.souls.filter(q => B.rank[q.team] == null);
    if (!B.endT) {
      if (B.aliveN <= 1) B.endT = BP.endDelayWin;
      else if (B.rank[unitOf(G.player)] != null) B.endT = BP.endDelayOut;
    }
    if (B.endT > 0) { B.endT -= dt; if (B.endT <= 0) G.finish(); }
  }

  function finish(G, orig) {
    const B = G.br; if (!B) return orig();
    G.over = true; G.timeLeft = Math.max(0, G.timeLeft); WB.sdk.msg('gameplay_stopped');
    const real = G.F.filter(isF), hpOf = {};
    real.forEach(f => { if (f.alive) hpOf[unitOf(f)] = (hpOf[unitOf(f)] || 0) + f.hp; });
    const alive = B.units.filter(u => B.rank[u] == null).sort((a, b) => (hpOf[b] || 0) - (hpOf[a] || 0));
    alive.forEach((u, i) => { B.rank[u] = i + 1; });
    real.forEach(f => { f.brRank = B.rank[unitOf(f)] || B.units.length; });
    const ps = real.slice().sort((a, b) => a.brRank - b.brRank || b.kills - a.kills || a.deaths - b.deaths);
    G.players = ps;
    const rank = G.player.brRank, total = B.units.length, win = rank === 1;
    const ord = rank === 1 ? '1er' : rank + 'e';
    G.results = { rows: ps, rank: rank, win: win, kills: G.player.kills, deaths: G.player.deaths, mk: G.player.mk, coins: G.coinsGot, teams: false, br: true, total: total,
      rankText: B.duo ? 'Ton duo termine ' + ord + ' sur ' + total : 'Tu termines ' + ord + ' sur ' + total };
    G.sfx(win ? 'win' : 'lose');
  }

  // ---------- rendu : sol effondré ----------
  WB.brVoidTile = function (ctx, G, tx, ty, time) {
    const X = tx * TS, Y = ty * TS, h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0, B = G.br;
    ctx.fillStyle = (h & 1) ? '#07070f' : '#0a0a15'; ctx.fillRect(X, Y, TS, TS);
    ctx.fillStyle = 'rgba(70,60,110,.18)'; ctx.fillRect(X + (h % 40), Y + ((h >> 6) % 40), 14, 3);
    // bord : lueur et fissures du côté de la zone encore debout
    const c = B.cur, cx = X + TS / 2, cy = Y + TS / 2, pulse = 0.65 + 0.35 * Math.sin(time * 5 + tx + ty);
    ctx.fillStyle = 'rgba(255,110,40,' + (0.55 * pulse) + ')';
    const inZ = (x, y) => x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1;
    if (inZ(cx + TS, cy)) ctx.fillRect(X + TS - 4, Y, 4, TS);
    if (inZ(cx - TS, cy)) ctx.fillRect(X, Y, 4, TS);
    if (inZ(cx, cy + TS)) ctx.fillRect(X, Y + TS - 4, TS, 4);
    if (inZ(cx, cy - TS)) ctx.fillRect(X, Y, TS, 4);
  };

  // ---------- rendu : couche haute (âmes, avertissement) ----------
  function drawSoul(ctx, G, s, time) {
    const o = s.o, bob = Math.sin(time * 3 + s.x) * 5, x = s.x, y = s.y - 6 + bob;
    ctx.save();
    const col = WB.TEAM_COLORS[s.team] || '#bfe4ff';
    const g = ctx.createRadialGradient(x, y, 4, x, y, 52); g.addColorStop(0, 'rgba(210,240,255,.55)'); g.addColorStop(1, 'rgba(210,240,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 52, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.6; try { WB.drawBlob(ctx, o.spec, x, y, 0.8, { t: time, moving: false, fx: 1, fy: 0 }); } catch (e) { ctx.fillStyle = '#e6f6ff'; ctx.beginPath(); ctx.arc(x, y, 18, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    // queue de fumée de l'âme
    ctx.fillStyle = 'rgba(220,240,255,.4)'; ctx.beginPath(); ctx.moveTo(x - 14, y + 8); ctx.quadraticCurveTo(x, y + 44 + Math.sin(time * 5) * 4, x + 14, y + 8); ctx.closePath(); ctx.fill();
    const full = s.carrier ? BP.reviveT : BP.soulWin, left = s.carrier ? s.rt : s.win, u = clamp(left / full, 0, 1);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.stroke();
    ctx.strokeStyle = s.carrier ? '#9affc0' : col; ctx.beginPath(); ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * (s.carrier ? 1 - u : u)); ctx.stroke();
    ctx.font = 'bold 12px "Trebuchet MS",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(o.name, x, y - 42); ctx.fillStyle = '#e6f6ff'; ctx.fillText(o.name, x, y - 42);
    ctx.restore();
  }
  const prevHands = WB.drawHands;
  WB.drawHands = function (ctx, G, time) {
    if (prevHands) prevHands(ctx, G, time);
    const B = G.br; if (!B) return;
    for (const s of B.souls) drawSoul(ctx, G, s, time);
    // flèche vers l'âme à rejoindre
    const p = G.player, s = p.alive && B.souls.find(q => q.team === p.team && !q.carrier);
    if (s) {
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d > 180) { const a = Math.atan2(s.y - p.y, s.x - p.x); ctx.save(); ctx.translate(p.x + Math.cos(a) * 70, p.y + Math.sin(a) * 70); ctx.rotate(a); ctx.fillStyle = 'rgba(190,230,255,.9)'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    }
  };
  const prevOverlay = WB.ui && WB.ui.drawWorldOverlay;
  if (WB.ui) WB.ui.drawWorldOverlay = function (ctx, G, time) {
    if (prevOverlay) prevOverlay(ctx, G, time);
    const B = G.br; if (!B || !B.next || !G.view) return;
    const v = G.view, c = B.cur, n = B.next, pulse = 0.5 + 0.5 * Math.sin(time * 7);
    // zone qui va tomber : bande rouge entre la zone actuelle et la suivante
    ctx.save(); ctx.beginPath(); ctx.rect(c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0); ctx.rect(n.x0, n.y0, n.x1 - n.x0, n.y1 - n.y0);
    ctx.fillStyle = 'rgba(255,50,30,' + (0.10 + 0.10 * pulse) + ')'; ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(255,120,60,' + (0.55 + 0.4 * pulse) + ')'; ctx.lineWidth = 4; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -time * 30; ctx.strokeRect(n.x0, n.y0, n.x1 - n.x0, n.y1 - n.y0); ctx.restore();
  };

  // ---------- interface ----------
  WB.brHud = function (ctx, G, W, H, f) {
    const U = WB.ui, B = G.br; if (!B) return;
    const alive = B.aliveN, label = B.duo ? 'Duos ' + alive : 'En vie ' + alive;
    U.panel(W / 2 - 70, 44, 140, 26, { r: 13 }); U.text(label + '   Éliminations ' + f.kills, W / 2, 58, 12, '#fff', 'center', 3);
    let msg = '', col = '#fff';
    const secs = Math.max(0, Math.ceil(B.tl));
    if (B.phase === 'wait') { msg = 'Effondrement dans ' + secs + ' s'; col = '#ffd9a0'; }
    else if (B.phase === 'warn') { msg = 'ATTENTION : effondrement dans ' + secs + ' s'; col = (Math.floor(G.t * 3) % 2) ? '#ff6a4a' : '#ffd24a'; }
    else if (B.phase === 'shrink') { msg = 'L\'arène s\'effondre !'; col = '#ff6a4a'; }
    else msg = 'Zone finale';
    U.panel(W / 2 - 120, 74, 240, 24, { r: 12, stroke: col }); U.text(msg, W / 2, 87, 13, col, 'center', 3);
    if (WB.brOut(G, f.x, f.y) && f.alive) U.text('Tu es hors de la zone !', W / 2, 118, 18, '#ff8a8a', 'center', 4);
    // état de l'âme
    const mine = B.souls.find(s => s.o === f), toFetch = B.souls.find(s => s.team === f.team && s.o !== f && !s.carrier), carry = B.souls.find(s => s.carrier === f);
    let line = '';
    if (!f.alive && mine) line = mine.carrier ? 'Ton coéquipier te ramène : ' + Math.ceil(mine.rt) + ' s' : 'Ton âme attend ton coéquipier : ' + Math.ceil(mine.win) + ' s';
    else if (toFetch) line = 'Rejoins l\'âme de ' + toFetch.o.name + ' : ' + Math.ceil(toFetch.win) + ' s';
    else if (carry) line = 'Tiens bon ! ' + carry.o.name + ' revient dans ' + Math.ceil(carry.rt) + ' s';
    if (line) { U.panel(W / 2 - 170, 104, 340, 26, { r: 13, stroke: '#bfe4ff' }); U.text(line, W / 2, 118, 14, '#e6f6ff', 'center', 3); }
    if (!f.alive && B.duo && !mine && B.rank[unitOf(f)] == null && !G.over) {
      U.text('Tu es éliminé, ton duo continue.', W / 2, H - 120, 18, '#fff', 'center', 4);
      U.button(W / 2 - 100, H - 100, 200, 48, { label: 'Voir le résultat', style: 'blue', size: 18, fn: function () { G.finish(); } });
    }
  };
  WB.brMini = function (ctx, G, mx, my, mp) {
    const B = G.br; if (!B) return;
    const kx = mp.w / WB.WW, ky = mp.h / WB.WH, c = B.cur;
    ctx.save(); ctx.beginPath(); ctx.rect(mx, my, mp.w, mp.h); ctx.rect(mx + c.x0 * kx, my + c.y0 * ky, (c.x1 - c.x0) * kx, (c.y1 - c.y0) * ky);
    ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fill('evenodd');
    ctx.strokeStyle = '#ff8a4a'; ctx.lineWidth = 1.5; ctx.strokeRect(mx + c.x0 * kx, my + c.y0 * ky, (c.x1 - c.x0) * kx, (c.y1 - c.y0) * ky);
    if (B.next) { const n = B.next; ctx.strokeStyle = '#ff4a3a'; ctx.setLineDash([4, 3]); ctx.strokeRect(mx + n.x0 * kx, my + n.y0 * ky, (n.x1 - n.x0) * kx, (n.y1 - n.y0) * ky); }
    ctx.restore();
  };

  // ---------- accroche à la boucle ----------
  const prevUpd = WB.updateHands;
  WB.updateHands = function (dt) { if (prevUpd) prevUpd(dt); update(dt); };
})(window.WB);
