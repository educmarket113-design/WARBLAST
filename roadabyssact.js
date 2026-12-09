'use strict';
// Road Game, niveau 3, Acte 1 : LA CITÉ ENGLOUTIE. Effectif des 70 hostiles (ids stables, sauvegarde), chargement progressif,
// civils, cœurs de récupération, objectif d'élimination, cinématique de fin dans le moteur, bulles de dialogue.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, PI2 = Math.PI * 2, K = WB.roadKit, H = WB.ROAD_H, BD = WB.ROAD_BODY, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const ACT_R = 1500, LEAVE_R = 2700, MAX_LIVE = 24;
  // répartition cible : zone x classe (somme par zone 5/12/25/16/12, somme par classe 25/14/12/9/10 = 70)
  const MATRIX = { 1: [3, 1, 1, 0, 0], 2: [4, 2, 3, 0, 3], 3: [9, 5, 4, 3, 4], 4: [5, 3, 2, 4, 2], 5: [4, 3, 2, 2, 1] };
  const CIV_N = { 1: 3, 2: 6, 3: 14, 4: 4, 5: 8 };
  const PALS = [['#f0d9a8', '#c4a060'], ['#a8e0d0', '#4a9a8a'], ['#e8b8d0', '#a8607a'], ['#c8d0f0', '#6a78b8']];
  function rngf(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ---------- effectif : positions déterministes, identifiants stables ----------
  WB.abyssRoster = function (W) {
    const R = rngf(20261206), GW = W.gw, recs = [], cand = {};
    for (let z = 1; z <= 5; z++) cand[z] = [];
    for (let y = 4; y < W.gh - 4; y++) for (let x = 4; x < GW - 4; x++) { const i = y * GW + x, z = W.zone[i]; if (z >= 1 && z <= 5 && W.g[i] === 0) cand[z].push([x, y, W.room[i] ? 1 : 0]); }
    const st = W.pts.start, sx = st.x / TS, sy = st.y / TS; let cl = 0;
    for (let z = 1; z <= 5; z++) {
      const list = []; MATRIX[z].forEach((n, c) => { for (let k = 0; k < n; k++) list.push(WB.ABYSS_CLS[c]); });
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      const placed = []; let anchor = null, csize = 0;
      list.forEach((cls, n) => {
        let pos = null;
        for (let t = 0; t < 400 && !pos; t++) {
          let c;
          if (anchor && csize < 3 && R() < 0.5) { const a = R() * PI2, r = 2.5 + R() * 2; c = [Math.round(anchor[0] + Math.cos(a) * r), Math.round(anchor[1] + Math.sin(a) * r), 0]; if (W.g[c[1] * GW + c[0]] !== 0 || W.zone[c[1] * GW + c[0]] !== z || W.room[c[1] * GW + c[0]]) continue; pos = c; csize++; break; }
          c = cand[z][Math.floor(R() * cand[z].length)];
          if (z === 1 && Math.hypot(c[0] - sx, c[1] - sy) < 11) continue;
          if (c[2] && R() < 0.75) continue;
          if (placed.some(p => Math.hypot(p[0] - c[0], p[1] - c[1]) < 7)) continue;
          pos = c; anchor = c; csize = 1; cl++; placed.push(c);
        }
        if (!pos) { pos = cand[z][Math.floor(R() * cand[z].length)]; }
        recs.push({ id: 'Z' + z + '-' + (n + 1), cls: cls, zone: z, x: pos[0] * TS + TS / 2, y: pos[1] * TS + TS / 2, cluster: cl, f: null, hpr: 1 });
      });
    }
    return recs;
  };

  // ---------- sauvegarde ----------
  function ab() { const r = WB.roadSave(); r.abyss = r.abyss || { dead: {}, cine: false }; return r.abyss; }
  let saveT = 0;
  function save(now) { if (now || saveT <= 0) { saveT = 2; try { WB.ui.commit(); } catch (e) {} } }

  // ---------- civils non-combattants ----------
  function buildCivs(G, W, R) {
    const rg = rngf(555), out = [], cand = {}; for (let z = 1; z <= 5; z++) cand[z] = [];
    for (let y = 4; y < W.gh - 4; y++) for (let x = 4; x < W.gw - 4; x++) { const i = y * W.gw + x, z = W.zone[i]; if (z >= 1 && z <= 5 && W.g[i] === 0 && !W.room[i]) cand[z].push([x, y]); }
    for (let z = 1; z <= 5; z++) for (let k = 0; k < CIV_N[z]; k++) { const c = cand[z][Math.floor(rg() * cand[z].length)]; out.push({ id: out.length, x: c[0] * TS + TS / 2, y: c[1] * TS + TS / 2, hx: c[0] * TS + TS / 2, hy: c[1] * TS + TS / 2, st: 'idle', dir: rg() < 0.5 ? 1 : -1, walk: 0, moving: false, pal: PALS[k % PALS.length], t: rg() * 9, path: null, pi: 0, pt: 0, wait: rg() * 3, tx: null, ty: null, hide: 0, door: null, vis: true, z: z }); }
    return out;
  }
  function civStep(W, c, dt, tx, ty, sp) {
    const d = Math.hypot(tx - c.x, ty - c.y); if (d < 3) return 0; const nx = c.x + (tx - c.x) / d * sp * dt, ny = c.y + (ty - c.y) / d * sp * dt;
    if (W.codeAt(nx, ny) === 2) return 0; c.dir = tx >= c.x ? 1 : -1; c.x = nx; c.y = ny; const e = { x: c.x, y: c.y, r: 13 }; W.collide(e, null); c.x = e.x; c.y = e.y; return d;
  }
  function civUpdate(G, R, dt) {
    const W = G.world, ps = K.party(G), A = R.ab;
    for (const c of A.civs) {
      let near = 1e9; for (const p of ps) near = Math.min(near, dist(p, c));
      if (near > 1800 && c.st !== 'hide') continue;
      c.t += dt; c.moving = false;
      if (c.st === 'hide') { c.hide -= dt; if (c.hide <= 0 && near > 520) { c.st = 'idle'; c.vis = true; c.x = c.door.x; c.y = c.door.y + TS * 0.7; c.hx = c.x; c.hy = c.y; c.wait = 1; } continue; }
      if (c.st === 'idle') {
        if (near < 380) {   // il aperçoit le joueur : fuite vers l'abri le plus proche
          let b = null, bd = 1e9; for (const d of W.pts.shelters) { const q = dist(d, c); if (q < bd && q < 1300) { bd = q; b = d; } }
          if (b) { c.st = 'flee'; c.door = b; c.pt = 0; c.path = null; if (!c.shout || R.t - c.shout > 8) { c.shout = R.t; G.fx('ring', c.x, c.y - 24, { r: 20, col: '#fff', life: 0.3, w: 2 }); } }
          else { const a = Math.atan2(c.y - ps[0].y, c.x - ps[0].x); civStep(W, c, dt, c.x + Math.cos(a) * 60, c.y + Math.sin(a) * 60, 160); c.moving = true; }
        } else {
          c.wait -= dt; if (c.tx == null && c.wait <= 0) { const a = Math.random() * PI2, r = 40 + Math.random() * 70; c.tx = c.hx + Math.cos(a) * r; c.ty = c.hy + Math.sin(a) * r; }
          if (c.tx != null) { const d = civStep(W, c, dt, c.tx, c.ty, 52); c.moving = d > 3; if (d <= 3) { c.tx = null; c.wait = 2 + Math.random() * 4; } }
        }
      } else if (c.st === 'flee') {
        c.pt -= dt; if (!c.path || c.pt <= 0) { c.path = W.path(c.x, c.y, c.door.x, c.door.y); c.pi = 0; c.pt = 0.7; }
        while (c.pi < c.path.length - 1 && Math.hypot(c.path[c.pi].x - c.x, c.path[c.pi].y - c.y) < 30) c.pi++;
        const q = c.path[c.pi] || c.door; civStep(W, c, dt, q.x, q.y, 205); c.moving = true;
        if (dist(c, c.door) < 46) { c.st = 'hide'; c.hide = 7 + Math.random() * 5; c.vis = false; }
      }
      if (c.moving) c.walk += dt * 11;
    }
  }
  function civDraw(ctx, G, time) {
    const v = G.view, A = G.road.ab; if (!A || !v) return;
    for (const c of A.civs) { if (!c.vis || c.x < v.x0 - 60 || c.x > v.x0 + v.w + 60 || c.y < v.y0 - 60 || c.y > v.y0 + v.h + 60) continue; WB.abyssDrawBody(ctx, 'ab_civil', c.x, c.y, { dir: c.dir, walk: c.walk, moving: c.moving, t: c.t, pal: c.pal }, 0.95); }
  }

  // ---------- bulles de dialogue (bande dessinée, au-dessus de la tête de celui qui parle) ----------
  WB.roadBubble = function (R, who, actor, txt, dur) { (R.bub = R.bub || []).push({ who: who, a: actor, txt: txt, t: 0, dur: dur || 2.6 + txt.length * 0.05, lines: null }); };
  function wrapLines(ctx, s, w) { const words = s.split(' '), out = []; let line = ''; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; } if (line) out.push(line); return out; }
  function drawBubble(ctx, G) {
    const R = G.road, b = R.bub && R.bub[0], v = G.view; if (!b || !v) return;
    const a = b.a, fs = 15; ctx.save(); ctx.font = 'bold ' + fs + 'px sans-serif'; ctx.textBaseline = 'middle';
    if (!b.lines) b.lines = wrapLines(ctx, b.txt, 250);
    let tw = ctx.measureText(b.who).width * 0.8; for (const l of b.lines) tw = Math.max(tw, ctx.measureText(l).width);
    const bw = tw + 24, lh = fs + 4, bh = b.lines.length * lh + 30, al = Math.min(1, b.t * 5, (b.dur - b.t) * 4);
    let bx = a.x - bw / 2; bx = Math.max(v.x0 + 8, Math.min(v.x0 + v.w - bw - 8, bx)); const by = Math.max(v.y0 + 70, a.y - a.hy - 18 - bh);   // posée au-dessus de la tête, la pointe vise le personnage
    ctx.globalAlpha = Math.max(0, al); ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#10141e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 12) : ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.stroke();
    const tx = Math.max(bx + 16, Math.min(bx + bw - 16, a.x)); ctx.beginPath(); ctx.moveTo(tx - 9, by + bh - 1); ctx.lineTo(a.x, a.y - a.hy - 2); ctx.lineTo(tx + 9, by + bh - 1); ctx.closePath(); ctx.fillStyle = '#fffdf2'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffdf2'; ctx.fillRect(tx - 8, by + bh - 4, 16, 6);
    ctx.fillStyle = '#a02a3a'; ctx.font = 'bold ' + (fs - 3) + 'px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(b.who.toUpperCase(), bx + 12, by + 14);
    ctx.fillStyle = '#10141e'; ctx.font = 'bold ' + fs + 'px sans-serif'; b.lines.forEach((l, i) => ctx.fillText(l, bx + 12, by + 30 + i * lh));
    ctx.restore();
  }
  WB.abyssOverlayExtra = function (ctx, G, time) { drawBubble(ctx, G); };
  WB.abyssDrawTop = function (ctx, G, time) {
    civDraw(ctx, G, time); const R = G.road;
    if (R.ca) for (const k in R.ca) { const c = R.ca[k]; WB.abyssDrawBody(ctx, c.cls, c.x, c.y, { dir: c.dir, walk: c.walk, moving: c.moving, t: time }, c.sc); }
  };

  // ---------- HUD : compteurs par zone, bandes de cinématique ----------
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || !R.ab) return; const U = WB.ui, T = U.text;
    if (R.step && R.step.zones && !R.cin) {
      const y0 = R.step.sub ? 142 : 124, pw = 190; U.panel(60, y0, pw, 6 + 5 * 17, { r: 10, fill: 'rgba(0,0,0,.55)' });
      for (let z = 1; z <= 5; z++) { const Z = WB.ABYSS_ZONES[z], n = R.ab.zk[z], tot = Z.hostiles, y = y0 + 14 + (z - 1) * 17; ctx.fillStyle = Z.col; ctx.beginPath(); ctx.arc(72, y, 4, 0, PI2); ctx.fill(); T(Z.short, 82, y, 10, n >= tot ? '#9dffb0' : '#fff', 'left', 2); T(n + '/' + tot, 60 + pw - 8, y, 10, n >= tot ? '#9dffb0' : '#ffe9a8', 'right', 2); }
    }
    if (R.cin) { ctx.fillStyle = '#000'; const k = Math.min(1, R.cin.t * 2, Math.max(0, (R.cin.end || 99) - R.cin.t) * 2) * H2 * 0.1; ctx.fillRect(0, 0, W, k); ctx.fillRect(0, H2 - k, W, k); }
    if (R.zoneLbl && R.zoneLbl.t < 3 && !R.cin) { const q = R.zoneLbl, a = Math.min(1, q.t * 2, (3 - q.t) * 2); ctx.globalAlpha = Math.max(0, a); T(q.txt, W / 2, H2 * 0.4, 22, q.col, 'center', 6); ctx.globalAlpha = 1; }
    const A = R.ab;
    if (A && A.choiceOpen && !R.cin) {
      const zone = A.choiceZone, Z = WB.ABYSS_ZONES[zone], U = WB.ui;
      const classes = WB.ABYSS_CLS.filter(cls => A.recs.some(r => r.zone === zone && r.cls === cls && !r.dead));
      const names = { ab_guerrier: 'Guerrier des profondeurs', ab_lanceur: 'Lanceur des marées', ab_eclaireur: 'Éclaireur abyssal', ab_cuirasse: 'Gardien cuirassé', ab_chasseur: 'Chasseur des abysses' };
      const pw = Math.min(560, W - 24), ph = 184, px = (W - pw) / 2, py = Math.max(78, (H2 - ph) / 2);
      U.panel(px, py, pw, ph, { r: 18, fill: 'rgba(5,15,30,.96)', stroke: 'rgba(110,225,235,.9)' });
      T('CHOISIS TON ADVERSAIRE', W / 2, py + 27, 19, '#e8ffff', 'center', 4);
      T('Zone ' + zone + ' : ' + (Z ? Z.name : 'Abysses') + ' • Aucun choix imposé', W / 2, py + 51, 12, '#b9e9ef', 'center', 3);
      const bw = Math.min(164, (pw - 44) / 3), bh = 54, gap = 8;
      classes.forEach((cls, i) => {
        const row = Math.floor(i / 3), col = i % 3, rowCount = Math.min(3, classes.length - row * 3);
        const rowW = rowCount * bw + (rowCount - 1) * gap;
        const x = (W - rowW) / 2 + col * (bw + gap), y = py + 68 + row * (bh + 8);
        const count = A.recs.filter(r => r.zone === zone && r.cls === cls && !r.dead).length;
        U.button(x, y, bw, bh, { label: names[cls], sub: count + ' à affronter', style: 'blue', size: 12, fn: function () {
          A.selected[zone] = cls; A.choiceOpen = false; A.choiceZone = zone;
          if (U.showToast) U.showToast('Adversaire choisi : ' + names[cls], '#b9f4ff');
        } });
      });
    }
  };

  // ---------- mission ----------
  WB.ROAD_ACTS.abysse = function (G, R, W) {
    const S = ab(), done = !!WB.roadSave().done['3.a1']; if (done) S.dead = {};   // rejouer : la cité est à nouveau peuplée ; la cinématique ne se rejoue pas
    const A = R.ab = { recs: WB.abyssRoster(W), civs: buildCivs(G, W, R), zk: [0, 0, 0, 0, 0, 0], dead: 0, total: 0, selected: {}, choiceOpen: false, choiceZone: 0 };
    A.byId = {}; for (const r of A.recs) { A.byId[r.id] = r; if (S.dead[r.id]) { r.dead = true; A.zk[r.zone]++; A.dead++; } } A.total = A.recs.length;
    W.walkLos = function (x0, y0, x1, y1) { if (!W.los(x0, y0, x1, y1)) return false; const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 24); for (let i = 1; i < n; i++) { const t = i / n; if (W.codeAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) === 2) return false; } return true; };
    // chaîne de mort : un habitant ne compte qu'une fois ; un cœur exactement là où il est tombé
    const prevDeath = R.onFoeDeath;
    R.onFoeDeath = function (t, killer) {
      if (prevDeath) prevDeath(t, killer); const rid = t.road && t.road.rid; if (!rid) return;
      const rec = A.byId[rid]; if (!rec || rec.dead) return; rec.dead = true; rec.f = null; S.dead[rid] = 1; A.zk[rec.zone]++; A.dead++;
      let hx = t.x, hy = t.y; if (W.codeAt(hx, hy) === 2 || W.solidAt(hx, hy)) { const q = W.nearFloor(hx, hy, 8); hx = q.x; hy = q.y; }
      G.addPickup({ kind: 'heart', x: hx, y: hy, noPick: G.t + 0.4 }); G.fx('ring', hx, hy, { r: 40, col: '#ff6a8a', life: 0.4, w: 4 });
      save(false);
    };
    const wake = rec => {
      const f = WB.roadSpawn(G, rec.cls, rec.x, rec.y, { group: 'c' + rec.cluster, alert: false, noSpawn: true }); f.road.rid = rec.id; f.road.oneHeart = true; f.road.zone = rec.zone; f.road.cl = rec.cluster;
      if (rec.hpr < 1) f.hp = Math.max(1, f.maxhp * rec.hpr); rec.f = f; return f;
    };
    let zoneLast = 1, zoneT = -99, banner0 = false;
    const lastSafe = {};
    const steps = [{
      txt: 'Élimine tous les habitants hostiles de la cité', zones: true,
      marks: () => { const ps = K.party(G), me = ps[0]; if (!me) return []; const z = W.zone[Math.floor(me.y / TS) * W.gw + Math.floor(me.x / TS)] || 0, cls = A.selected[z]; if (!cls) return []; return A.recs.filter(r => !r.dead && r.zone === z && r.cls === cls).sort((a, b) => dist(a, me) - dist(b, me)).slice(0, 3); },
      sub: () => 'Hostiles éliminés : ' + A.dead + '/' + A.total,
      init() { K.banner(R, 'LA CITÉ ENGLOUTIE', 'Chapitre 1 : élimine les habitants hostiles'); R.stormTo = 0.3; G.sfx('el_tp', 0.6); },
      upd(G, R, dt) {
        saveT -= dt; const ps = K.party(G);
        const playerZoneActor = ps[0], zx = playerZoneActor ? Math.floor(playerZoneActor.x / TS) : -1, zy = playerZoneActor ? Math.floor(playerZoneActor.y / TS) : -1;
        const currentZone = playerZoneActor && zx >= 0 && zy >= 0 && zx < W.gw && zy < W.gh ? (W.zone[zy * W.gw + zx] || 0) : 0;
        A.currentZone = currentZone;
        if (currentZone >= 1 && currentZone <= 5) {
          const chosen = A.selected[currentZone];
          if (chosen && !A.recs.some(r => r.zone === currentZone && r.cls === chosen && !r.dead)) delete A.selected[currentZone];
          const available = WB.ABYSS_CLS.some(cls => A.recs.some(r => r.zone === currentZone && r.cls === cls && !r.dead));
          A.choiceOpen = !A.selected[currentZone] && available; A.choiceZone = currentZone;
        } else A.choiceOpen = false;
        // Seuls les monstres choisis dans la zone courante peuvent apparaître.
        let live = 0;
        // Nettoie les ennemis des autres zones pour éviter qu'ils suivent le joueur et bloquent la limite de chargement.
        for (const r of A.recs) {
          if (r.dead || !r.f || !r.f.alive) continue;
          if (r.zone !== currentZone) {
            r.hpr = r.f.hp / r.f.maxhp;
            const oldFoe = r.f, i = G.F.indexOf(oldFoe); if (i >= 0) G.F.splice(i, 1);
            R.foes = R.foes.filter(x => x !== oldFoe); oldFoe.alive = false; r.f = null;
          } else live++;
        }
        // Seul le type choisi peut être chargé dans la zone courante.
        for (const r of A.recs) {
          if (r.dead || r.zone !== currentZone || r.cls !== A.selected[currentZone]) continue;
          let near = 1e9; for (const p of ps) near = Math.min(near, dist(p, r.f && r.f.alive ? r.f : r));
          if (r.f && r.f.alive) {
            if (near > LEAVE_R && !r.f.road.alert) { r.hpr = r.f.hp / r.f.maxhp; const oldFoe = r.f, i = G.F.indexOf(oldFoe); if (i >= 0) G.F.splice(i, 1); R.foes = R.foes.filter(x => x !== oldFoe); oldFoe.alive = false; r.f = null; live--; }
          } else if (near < ACT_R && live < MAX_LIVE) { wake(r); live++; }
        }
        // alerte collective : un habitant qui repère le joueur prévient jusqu'à deux voisins d'autres groupes
        for (const r of A.recs) { const f = r.f; if (!f || !f.alive || !f.road.alert || f.road.prop) continue; f.road.prop = true; let n = 0; for (const o of A.recs) { const g = o.f; if (n >= 2) break; if (g && g.alive && o.zone === currentZone && o.cls === A.selected[currentZone] && !g.road.alert && g.road.cl !== f.road.cl && dist(f, g) < 650) { g.road.alert = true; n++; } } }
        // chute dans l'abysse : sol sûr mémorisé, corps ramené sur le sol
        for (const p of G.F) if (p.team === 0 && (p.kind === 'player' || p.kind === 'bot')) {
          const c = W.codeAt(p.x, p.y), c2 = W.codeAt(p.x + 36, p.y) === 2 || W.codeAt(p.x - 36, p.y) === 2 || W.codeAt(p.x, p.y + 36) === 2 || W.codeAt(p.x, p.y - 36) === 2;
          if (p.alive && c === 0 && !c2) lastSafe[p.id] = { x: p.x, y: p.y }; else if (!p.alive && c === 2 && lastSafe[p.id]) { p.x = lastSafe[p.id].x; p.y = lastSafe[p.id].y; }
        }
        // nom de la zone traversée
        const me = ps[0]; if (me) { const z = W.zone[Math.floor(me.y / TS) * W.gw + Math.floor(me.x / TS)]; if (z >= 1 && z <= 5 && z !== zoneLast && R.t - zoneT > 3) { zoneLast = z; zoneT = R.t; const Z = WB.ABYSS_ZONES[z]; R.zoneLbl = { txt: 'ZONE ' + z + ' : ' + Z.name.toUpperCase(), col: Z.col, t: 0 }; } else if (z >= 1 && z <= 5) zoneLast = z; }
        if (R.zoneLbl) R.zoneLbl.t += dt;
        civUpdate(G, R, dt);
        if (A.dead >= A.total) { save(true); return true; }
        return false;
      }
    }, { txt: 'La cité est tombée', zones: false, marks: () => [], last: true, init() { R.cin = { t: 0, ph: 0, ps: null }; }, upd(G, R, dt) { return cinematic(G, R, W, dt, S); } }];
    return steps;
  };

  // ---------- cinématique de fin (dans le moteur, une seule fois) ----------
  function cinematic(G, R, W, dt, S) {
    const c = R.cin, P = W.pts, me = K.party(G)[0] || G.player; c.t += dt; R.freeze = true;
    for (const p of G.F) if (p.team === 0 && (p.kind === 'player' || p.kind === 'bot')) { p.st.invuln = Math.max(p.st.invuln || 0, 3); p.st.stun = 0.2; p.want.x = p.want.y = 0; }
    if (S.cine) { R.cin = null; R.freeze = false; R.camT = null; return true; }   // déjà vue : on conclut directement
    const sm = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
    const hx = P.hall.x, hy = P.hall.y - 20;
    if (!c.init) { c.init = 1; c.p0 = { x: me.x, y: me.y }; R.camT = { x: me.x, y: me.y }; R.ca = { cmd: { cls: 'ab_commandant', x: P.hall.x + 40, y: P.hall.y - 90, dir: -1, walk: 0, moving: false, sc: 1.05, hy: 70 }, guer: { cls: 'ab_guerrier', x: P.hallDoor.x + 20, y: P.hall.y + 40, dir: 1, walk: 0, moving: false, sc: 1, hy: 42 } }; G.sfx('el_reson', 0.5); }
    const g = R.ca.guer, cm = R.ca.cmd;
    if (c.ph === 0) {   // la caméra quitte le joueur et glisse vers une autre partie du royaume
      const u = Math.min(1, c.t / 3.6), e = sm(u); R.camT.x = lerp(c.p0.x, hx, e); R.camT.y = lerp(c.p0.y, hy, e);
      if (u >= 1) { c.ph = 1; c.t1 = 0; }
    } else if (c.ph === 1) {   // le guerrier court vers son commandant
      c.t1 += dt; const tx = cm.x - 70, ty = cm.y + 24, d = Math.hypot(tx - g.x, ty - g.y);
      if (d > 8) { g.x += (tx - g.x) / d * 270 * dt; g.y += (ty - g.y) / d * 270 * dt; g.dir = tx > g.x ? 1 : -1; g.moving = true; g.walk += dt * 12; } else { g.moving = false; g.dir = 1; c.ph = 2; c.t2 = 0; WB.roadBubble(R, 'Guerrier', g, 'Seigneur ! La cité est tombée ! Un intrus vient d\'éliminer tous nos habitants !'); }
    } else if (c.ph === 2) {
      c.t2 += dt; if (!R.bub.length && !c.say2) { c.say2 = 1; WB.roadBubble(R, 'Commandant', cm, 'Comment est-ce possible ? Prévenez les gardiens. Le Roi des Abysses doit être informé immédiatement.'); }
      if (c.say2 && !R.bub.length) { c.ph = 3; c.t3 = 0; }
    } else if (c.ph === 3) {   // retour au joueur
      c.t3 += dt; const u = Math.min(1, c.t3 / 2.4), e = sm(u); R.camT.x = lerp(hx, me.x, e); R.camT.y = lerp(hy, me.y, e); if (c.t3 > 1.6) c.end = c.t;
      if (u >= 1) { S.cine = true; save(true); R.cin = null; R.ca = null; R.camT = null; R.freeze = false; return true; }
    }
    if (R.bub && R.bub.length) { const b = R.bub[0]; b.t += dt; if (b.t > b.dur) R.bub.shift(); }
    return false;
  }
})(window.WB);
