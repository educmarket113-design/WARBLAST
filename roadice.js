'use strict';
// Road Game, niveau 2 : LE ROYAUME DES GLACES (chapitre « Les Terres du Zéro Éternel »).
// Phase 1 : cadre du chapitre, thème de glace (décor, ambiance, couleurs des ennemis), Zone 1 « Les Marches du Givre » jouable.
// Tout est dessiné en 2D par le code. Les zones 2 à 6 et la zone 7 (verrouillée) sont décrites dans CHAPITRE_GLACES_ETAT.md.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, GW = 72, GH = 44, PI2 = Math.PI * 2;
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; };
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

  // ================= niveau et zones =================
  WB.ROAD_LEVELS[1] = {
    n: 2, name: 'La Corruption Glacée', realm: 'Royaume des Glaces', boss: 'Le Dieu du Zéro Éternel', bossId: 'glace', mini: 'Le Commandant des armées glacées', ready: true, last: 'z6', theme: 'Glace',
    story: 'Une civilisation gelée. Son roi a brisé un sceau et libéré un dieu du froid absolu qui l\'a dévoré. La résistance se terre sous la glace : il faut reprendre trois clés, puis affronter le dieu.',
    acts: [
      { id: 'z1', name: 'Zone 1', sub: 'Les Marches du Givre', map: 'marches' },
      { id: 'z2', name: 'Zone 2', sub: 'La Forêt des Murmures', playable: false },
      { id: 'z3', name: 'Zone 3', sub: 'Iskarya, la cité souterraine', playable: false },
      { id: 'z4', name: 'Zone 4', sub: 'Le Lac des Mille Reflets', playable: false },
      { id: 'z5', name: 'Zone 5', sub: 'Les Jardins de Cristal', playable: false },
      { id: 'z6', name: 'Zone 6', sub: 'La Citadelle du Roi Dévoré', playable: false }
    ]
  };
  WB.ROAD_MAP_THEME.marches = 'ice';

  // ================= décor de glace =================
  WB.ROAD_THEMES.ice = function () {
    const S = { floors: [], wall: null, wall2: null, water: null, rock: null, trees: [], houses: [], grass: [], arena: 'ice', storm: false };
    const R = rng(311);
    const flecks = (c, n, cols, rmin, rmax) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.beginPath(); c.arc(R() * TS, R() * TS, rmin + R() * (rmax - rmin), 0, PI2); c.fill(); } };
    for (let v = 0; v < 5; v++) S.floors.push(mk(TS, TS, c => {
      c.fillStyle = ['#d9e7f3', '#d2e2f0', '#dcebf6', '#cddff0', '#c4d8ec'][v]; c.fillRect(0, 0, TS, TS);
      flecks(c, 16, ['rgba(255,255,255,.55)', 'rgba(150,185,220,.22)'], 1, 5);
      c.strokeStyle = 'rgba(120,160,205,.35)'; c.lineWidth = 1; c.strokeRect(0.5, 0.5, TS - 1, TS - 1);
      if (v === 1 || v === 3) { c.strokeStyle = 'rgba(110,170,225,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(10, 40); c.lineTo(24, 30); c.lineTo(34, 36); c.lineTo(50, 22); c.stroke(); }   // fissure de glace
      if (v === 2) { c.fillStyle = 'rgba(80,110,150,.18)'; for (const [x, y] of [[18, 20], [24, 26], [34, 34], [40, 40]]) { c.beginPath(); c.ellipse(x, y, 3.2, 1.8, 0.6, 0, PI2); c.fill(); } }   // traces de pas
      if (v === 4) { c.fillStyle = 'rgba(130,190,240,.3)'; c.beginPath(); c.ellipse(34, 36, 19, 9, 0.2, 0, PI2); c.fill(); }   // plaque de glace vive
    }));
    S.wall = mk(TS, TS, c => {   // falaise de glace
      c.fillStyle = '#5f84a8'; c.fillRect(0, 0, TS, TS);
      const g = c.createLinearGradient(0, 0, TS, TS); g.addColorStop(0, '#a9d3f0'); g.addColorStop(1, '#4a6f93'); c.fillStyle = g; c.fillRect(0, 0, TS, TS - 12);
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(0, 8); c.lineTo(22, 0); c.lineTo(36, 10); c.lineTo(0, 28); c.fill();
      c.fillStyle = 'rgba(40,70,105,.45)'; c.beginPath(); c.moveTo(TS, 18); c.lineTo(44, 34); c.lineTo(TS, 52); c.fill();
      c.strokeStyle = 'rgba(235,248,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(10, TS - 12); c.lineTo(18, 36); c.lineTo(14, 22); c.lineTo(28, 10); c.stroke();
      c.fillStyle = 'rgba(15,30,55,.55)'; c.fillRect(0, TS - 12, TS, 12);
    });
    S.wall2 = mk(TS, TS, c => {   // barrière de glace
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(2, 44, TS - 4, 10);
      for (const x of [8, 22, 36, 50]) { c.fillStyle = 'rgba(190,230,255,.85)'; c.strokeStyle = '#6aa4cc'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 6, 50); c.lineTo(x - 2, 12 + (x % 3) * 4); c.lineTo(x + 2, 8); c.lineTo(x + 6, 50); c.closePath(); c.fill(); c.stroke(); }
    });
    S.water = mk(TS, TS, c => { c.fillStyle = '#0e2744'; c.fillRect(0, 0, TS, TS); flecks(c, 9, ['rgba(120,190,255,.18)', 'rgba(255,255,255,.1)'], 3, 10); });   // crevasse
    S.rock = mk(TS, TS, c => {   // grappe de cristaux
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(34, 54, 24, 8, 0, 0, PI2); c.fill();
      for (const [x, h, w, col] of [[22, 34, 9, '#9fd3f2'], [34, 48, 11, '#c9ecff'], [46, 30, 8, '#86bfe6'], [30, 24, 7, '#e4f6ff']]) { c.fillStyle = col; c.strokeStyle = '#356b94'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - w, 54); c.lineTo(x - w * 0.5, 54 - h * 0.8); c.lineTo(x, 54 - h); c.lineTo(x + w * 0.5, 54 - h * 0.8); c.lineTo(x + w, 54); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 2, 54 - h + 6, 2, h * 0.5); }
    });
    for (let v = 0; v < 3; v++) S.trees.push(mk(128, 128, c => {   // arbre mort sous le givre
      const cx = 64, by = 100, h = 62 + v * 10;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx + 8, by + 2, 24, 8, 0, 0, PI2); c.fill();
      c.strokeStyle = '#4a4f63'; c.lineCap = 'round'; c.lineWidth = 7; c.beginPath(); c.moveTo(cx, by); c.lineTo(cx - 3, by - h); c.stroke();
      c.lineWidth = 4; for (const [dx, dy, ex, ey] of [[0, 0.45, -28, -0.6], [0, 0.6, 26, -0.78], [0, 0.78, -18, -1.1], [0, 0.3, 30, -0.45]]) { c.beginPath(); c.moveTo(cx - 2, by - h * dy); c.lineTo(cx + ex, by - h * (-ey) * 0.95); c.stroke(); }
      c.fillStyle = 'rgba(245,252,255,.95)'; for (const [x, y, r] of [[cx - 28, by - h * 0.6, 7], [cx + 26, by - h * 0.74, 7], [cx - 3, by - h, 9], [cx - 16, by - h * 1.05, 6]]) { c.beginPath(); c.ellipse(x, y, r, r * 0.55, 0, 0, PI2); c.fill(); }
    }));
    const roofs = [['#8e9fb6', '#6f819b', '#4a5a75', '#2a3447'], ['#9aa8bb', '#798aa3', '#566782', '#2d374a'], ['#86a0b0', '#6b8596', '#4a6272', '#27363f']];
    for (const rf of roofs) S.houses.push(mk(TS * 6 + 24, TS * 4 + 30, (c, w, h) => {   // ruines de pierre sous la neige
      const X = 12, Y = 8, PW = TS * 6, PH = TS * 4;
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + 10, Y + 16, PW, PH);
      c.fillStyle = '#26303f'; c.fillRect(X - 6, Y - 6, PW + 12, PH + 12);
      const g = c.createLinearGradient(0, Y, 0, Y + PH); g.addColorStop(0, rf[0]); g.addColorStop(1, rf[2]); c.fillStyle = g; c.fillRect(X, Y, PW, PH);
      c.strokeStyle = rf[3]; c.globalAlpha = 0.45; c.lineWidth = 1.6; for (let yy = 12; yy < PH; yy += 14) { c.beginPath(); c.moveTo(X + 3, Y + yy); c.lineTo(X + PW - 3, Y + yy); c.stroke(); } c.globalAlpha = 1;
      c.fillStyle = 'rgba(245,252,255,.92)'; for (const [hx, hy, hw, hh] of [[20, 4, 150, 34], [200, 24, 120, 30], [90, 120, 140, 28]]) { c.beginPath(); c.ellipse(X + hx + hw / 2, Y + hy + hh / 2, hw / 2, hh / 2, 0, 0, PI2); c.fill(); }
      c.strokeStyle = '#0f1722'; c.lineWidth = 3; c.strokeRect(X - 6, Y - 6, PW + 12, PH + 12);
    }));
    S.hwall = mk(TS, TS, c => { c.fillStyle = '#2b3546'; c.fillRect(0, 0, TS, TS); c.fillStyle = '#6a7d98'; c.fillRect(0, 0, TS, TS - 14); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.6; for (let y = 10; y < TS - 14; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(TS, y); c.stroke(); } c.fillStyle = 'rgba(245,252,255,.6)'; c.fillRect(0, 0, TS, 6); });
    S.hfloor = [0, 1].map(v => mk(TS, TS, c => { c.fillStyle = v ? '#566176' : '#5d6a80'; c.fillRect(0, 0, TS, TS); c.strokeStyle = '#38424f'; c.lineWidth = 2; c.strokeRect(1, 1, TS - 2, TS - 2); }));
    S.hdoor = mk(TS, TS, c => { c.fillStyle = '#26303f'; c.fillRect(0, 0, 10, TS); c.fillRect(TS - 10, 0, 10, TS); c.fillRect(0, 0, TS, 12); c.fillStyle = '#5d6a80'; c.fillRect(10, 12, TS - 20, TS - 12); });
    return S;
  };

  // ================= carte de la Zone 1 : les Marches du Givre =================
  WB.ROAD_MAPS.marches = function (W, B) {
    B.rect(1, 1, GW - 2, GH - 2, 1);
    B.rect(3, 16, 10, 12, 0);                           // camp d'arrivée, à l'ouest
    B.rect(13, 14, 14, 16, 0);                          // première ligne de défense effondrée
    B.rect(27, 20, 6, 4, 0);                            // brèche dans le mur
    B.rect(33, 10, 18, 24, 0);                          // fort en ruines
    B.rect(14, 7, 2, 8, 0); B.rect(14, 6, 21, 3, 0);    // chemin du nord : contourne la ligne et mène à la tour nord
    B.rect(34, 2, 10, 6, 0); B.rect(38, 8, 2, 3, 0);    // tour nord (survivant)
    B.rect(34, 36, 10, 6, 0); B.rect(38, 34, 2, 3, 0);  // bunker sud (survivant)
    B.rect(51, 18, 9, 8, 0); B.rect(60, 19, 9, 6, 0);   // sortie vers la porte du Givre
    B.rect(52, 28, 9, 6, 0); B.rect(55, 26, 2, 2, 0);   // cave est (survivant, accès par le fort)
    B.rect(14, 33, 11, 8, 0); B.rect(18, 30, 2, 3, 0);  // cache de matériel au sud-ouest
    B.rect(20, 4, 5, 6, 2); B.rect(44, 12, 3, 4, 2);   // crevasses
    for (let x = 33; x <= 49; x++) if (x !== 41 && x !== 42) { B.set(x, 16, 1); B.set(x, 28, 1); }   // murs intérieurs du fort, avec deux brèches
    B.set(33, 22, 1); B.set(33, 23, 1);
    for (const [x, y] of [[16, 18], [16, 26], [22, 18], [22, 26], [20, 22], [37, 20], [45, 20], [37, 24], [45, 24], [55, 21], [55, 22]]) B.set(x, y, 5);   // cristaux, couverts
    const pts = W.pts = { start: B.px(5, 22), patrolA: B.px(19, 22), breach: B.px(30, 22), fort: B.px(41, 22), core: B.px(46, 22), exit: B.px(65, 22),
      cages: [B.px(39, 4), B.px(39, 39), B.px(56, 31)], gateAt: B.px(60, 22) };
    W.gate = []; for (let y = 19; y <= 24; y++) { B.set(60, y, 6); W.gate.push([60, y]); }
    Object.assign(pts, {
      crates: [[18, 24], [19, 24], [37, 31], [38, 31], [17, 36], [18, 36]], caches: [B.px(19, 38), B.px(41, 5)],
      ambush: [{ x: B.px(24, 8).x, y: B.px(24, 8).y, r: 150, from: [[32, 7], [16, 7], [28, 8]], list: ['soldier', 'lancier', 'archer'], txt: 'Des soldats de glace sortent de la neige !' }],
      elite: [{ x: B.px(41, 22).x, y: B.px(41, 22).y, r: 260, at: [[47, 19], [47, 25], [45, 22]], list: ['brute', 'lancier', 'archer'], txt: 'Un combattant lourd garde le fort.' }]
    });
    for (const [x, y] of [[8, 18], [12, 26], [24, 15], [24, 29], [50, 12], [50, 31], [64, 20], [64, 24], [36, 12], [47, 32]]) if (B.get(x, y) === 0) B.set(x, y, 3);
    W.spawns = [pts.start, B.px(6, 18), B.px(6, 26), B.px(8, 22)];
  };

  // ================= ennemis de glace =================
  const FP = WB.FOE;
  FP.lancier = { name: 'Lancier de givre', hp: 130, r: 19, speed: 196, aggro: 620, dmg: 19, wind: 0.46, reach: 96, rec: 0.55, cd: 0.5 };
  FP.pisteur = { name: 'Pisteur de blizzard', hp: 95, r: 17, speed: 262, aggro: 900, dmg: 13, wind: 0.28, reach: 54, rec: 0.4, cd: 0.28 };
  WB.ROAD_AI.lancier = WB.ROAD_AI.soldier; WB.ROAD_AI.pisteur = WB.ROAD_AI.soldier;
  const B_ = WB.ROAD_BODY;
  B_.lancier = function (ctx, o) {   // soldat rond avec une lance de glace plus longue que son bras
    B_.soldier(ctx, Object.assign({}, o, { anim: 0, act: 0 }));
    const d = o.dir, thrust = o.act > 0 ? 14 : -(o.anim || 0) * 8; ctx.save(); ctx.translate(d * (18 + thrust), -4);
    ctx.strokeStyle = '#8fb3d4'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-d * 26, 0); ctx.lineTo(d * 34, 0); ctx.stroke();
    ctx.fillStyle = '#eafaff'; ctx.strokeStyle = '#5f9cc4'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(d * 32, -6); ctx.lineTo(d * 52, 0); ctx.lineTo(d * 32, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, PI2); ctx.fill(); ctx.strokeStyle = '#2b4a66'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();   // main ronde sur la hampe
  };
  B_.pisteur = function (ctx, o) {   // petit, vif, avec une écharpe de neige qui flotte
    ctx.save(); ctx.scale(0.86, 0.86); B_.soldier(ctx, o); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(235,248,255,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-o.dir * 8, -3); ctx.quadraticCurveTo(-o.dir * (18 + Math.sin(o.t * 9) * 3), -6, -o.dir * (26 + Math.sin(o.t * 7) * 4), 0); ctx.stroke(); ctx.restore();
  };
  const ICE_NAME = { soldier: 'Soldat de glace', archer: 'Archer de cristal', brute: 'Combattant lourd', mage: 'Sentinelle corrompue', guard: 'Garde de givre', gen: 'Cristal de corruption' };
  const spawn0 = WB.roadSpawn;
  WB.roadSpawn = function (G, cls) { const f = spawn0.apply(this, arguments); if (G.world && G.world.theme === 'ice' && ICE_NAME[cls]) f.name = ICE_NAME[cls]; return f; };

  // ================= ambiance : neige, rafales, froid =================
  WB.iceOverlay = function (ctx, G, time) {
    const R = G.road, v = G.view, storm = R.storm || 0.35;
    ctx.save();
    ctx.fillStyle = 'rgba(140,190,240,' + (0.05 + storm * 0.09) + ')'; ctx.fillRect(v.x0, v.y0, v.w, v.h);   // voile froid
    // rafales : longues bandes diagonales qui traversent l'écran
    ctx.globalAlpha = 0.07 + storm * 0.12; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) { const sp = 260 + i * 70, x = ((time * sp + i * 311) % (v.w + 500)) - 250, y = hash(i + 3) * v.h; ctx.beginPath(); ctx.moveTo(v.x0 + x, v.y0 + y); ctx.lineTo(v.x0 + x + 280, v.y0 + y - 40); ctx.lineTo(v.x0 + x + 290, v.y0 + y - 30); ctx.lineTo(v.x0 + x + 10, v.y0 + y + 12); ctx.fill(); }
    // neige : deux couches (loin, près)
    ctx.globalAlpha = 1; const n = Math.min(120, Math.floor(v.w * v.h / 9000));
    for (let k = 0; k < 2; k++) { ctx.fillStyle = k ? 'rgba(255,255,255,.9)' : 'rgba(225,240,255,.55)'; const sz = k ? 2.6 : 1.7, fall = k ? 90 : 55, drift = 40 + storm * 90;
      for (let i = 0; i < n; i++) { const id = i + k * 400, sx = (hash(id) * v.w + time * drift * (0.6 + hash(id + 7))) % v.w, sy = (hash(id + 50) * v.h + time * fall * (0.7 + hash(id + 9))) % v.h; ctx.fillRect(v.x0 + sx + Math.sin(time * 1.3 + id) * 6, v.y0 + sy, sz, sz); } }
    if (G.world.pts && G.world.pts.cave) { ctx.fillStyle = 'rgba(4,8,26,.34)'; ctx.fillRect(v.x0, v.y0, v.w, v.h); }   // cité souterraine : lumière faible
    // vignette glacée
    const g = ctx.createRadialGradient(v.x0 + v.w / 2, v.y0 + v.h / 2, Math.min(v.w, v.h) * 0.4, v.x0 + v.w / 2, v.y0 + v.h / 2, Math.max(v.w, v.h) * 0.75); g.addColorStop(0, 'rgba(10,30,70,0)'); g.addColorStop(1, 'rgba(10,30,70,.38)'); ctx.fillStyle = g; ctx.fillRect(v.x0, v.y0, v.w, v.h);
    ctx.restore();
    if (WB.roadObjDraw) WB.roadObjDraw(ctx, G, time, 'overlay');
  };

  // ================= Zone 1 : mission =================
  WB.ROAD_ACTS.marches = function (G, R, W) {
    const P = W.pts, K = WB.roadKit, TSZ = K.TS; let rescued = 0;
    P.cages.forEach((c, i) => R.objs.push({ type: 'cage', x: c.x, y: c.y, id: i, freed: false, p: 0 }));
    R.stats.rescued = 0;
    const say = (w, t, d) => K.say(R, w, t, d);
    const cageStep = () => ({
      txt: 'Secours les 3 survivants prisonniers de la glace', marks: () => R.objs.filter(o => o.type === 'cage' && !o.freed), sub: () => 'Survivants libérés : ' + rescued + '/3',
      init() { say('Narrateur', 'Des cages de glace retiennent les survivants de la frontière. Reste près d\'une cage pour briser le givre.', 4.5); },
      upd(G, R, dt) {
        for (const o of R.objs) {
          if (o.type !== 'cage' || o.freed) continue;
          const key = 'cage' + o.id, h = R.hold[key] || 0, ok = K.nearPt(G, o, 90);
          R.hold[key] = ok ? Math.min(2.2, h + dt) : Math.max(0, h - dt * 1.5); o.p = R.hold[key] / 2.2;
          if (o.p >= 1) {
            o.freed = true; rescued++; R.stats.rescued = rescued; { const sv = WB.roadSave(); sv.survivors = Math.max(sv.survivors || 0, rescued); } R.xp += 8; G.sfx('levelup', 0.7); G.shake(4);
            G.fx('burst', o.x, o.y, { col: '#cfeeff', n: 26, life: 0.8 }); G.fx('ring', o.x, o.y, { r: 90, col: '#bfe9ff', life: 0.5, w: 6 });
            G.text(o.x, o.y - 50, 'Survivant libéré ! (' + rescued + '/3)', '#9dffb0', 17);
            const lines = ['Merci... Les soldats corrompus ont pris la route de l\'est.', 'Le fort est tenu par un combattant lourd. Méfie-toi de ses charges.', 'La corruption vient d\'un cristal, au cœur du fort. Brise-le.'];
            K.sayS(R, 'Survivant', lines[rescued - 1] || lines[0], 4);
            if (rescued === 2) { const a = P.cages[1]; for (const t of [[-3, 0], [3, 0], [0, 3]]) { const q = W.nearFloor(a.x + t[0] * TSZ, a.y + t[1] * TSZ, 2); WB.roadSpawn(G, 'pisteur', q.x, q.y, { group: 'trk', alert: true }); } K.banner(R, 'PISTEURS', 'Des pisteurs de blizzard te traquent'); G.sfx('el_hcharge2', 0.6); }
          }
        }
        return rescued >= 3;
      }
    });
    return [
      { txt: 'Rejoins la ligne de défense effondrée', marks: () => [P.patrolA], init() { R.stormTo = 0.45; K.banner(R, 'ZONE 1', 'Les Marches du Givre'); say('Narrateur', 'Une frontière militaire en ruines. Les murs sont brisés, le givre a tout recouvert. Plus personne ne garde la ligne.', 5); }, upd(G, R, dt) { return K.hold(G, R, 'ln', P.patrolA, 190, 0.7, dt); } },
      { txt: 'Brise la première ligne', marks: () => K.foesOf(G, 'l1').slice(0, 3), sub: () => 'Ennemis restants : ' + K.foesOf(G, 'l1').length,
        init() { R.stormTo = 0.55; const e = K.extra(G); K.spawn(G, [['soldier', 21, 19], ['lancier', 21, 25], ['archer', 25, 22], ['soldier', 23, 22]].concat(e ? [['lancier', 24, 20]] : []), 'l1', { alert: false }); say('Narrateur', 'Des soldats de glace tiennent la brèche. Ils chargent en groupe : garde ton dos.', 4); },
        upd() { return K.foesOf(G, 'l1').length === 0; } },
      { txt: 'Franchis la brèche et entre dans le fort', marks: () => [P.fort], init() { R.stormTo = 0.4; say('Narrateur', 'Au-delà de la brèche, un fort en ruines. Les murs ont encore deux passages.', 3.5); }, upd(G, R, dt) { return K.hold(G, R, 'ft', P.fort, 170, 0.7, dt); } },
      cageStep(),
      { txt: 'Détruis le cristal de corruption', marks: () => { const g = R.objs.find(o => o.type === 'core'); return g && g.f && g.f.alive ? [g.f] : []; }, sub: () => 'Garnison restante : ' + K.foesOf(G, 'core').length,
        init() {
          R.stormTo = 0.8; K.banner(R, 'CORRUPTION', 'Le cristal alimente les soldats de glace'); G.sfx('el_reson', 0.7); G.shake(6);
          const c = WB.roadSpawn(G, 'gen', P.core.x, P.core.y, { group: 'core', noSpawn: false }); R.objs.push({ type: 'core', f: c });
          const e = K.extra(G); K.spawn(G, [['brute', 44, 19], ['archer', 47, 25], ['soldier', 42, 22]].concat(e ? [['lancier', 48, 22]] : []), 'core', { alert: true });
          say('Narrateur', 'Un cristal noir pulse au cœur du fort. Tant qu\'il vit, les soldats de glace reviennent.', 4.5);
        },
        upd() { const c = R.objs.find(o => o.type === 'core'); return !!c && !c.f.alive; } },
      { txt: 'Franchis la porte du Givre', marks: () => [P.exit], init() {
          R.stormTo = 0.3; for (const [x, y] of W.gate) W.g[y * GW + x] = 0; G.sfx('el_tp', 0.7); G.shake(5); G.fx('ring', P.gateAt.x, P.gateAt.y, { r: 150, col: '#bfe9ff', life: 0.7, w: 8 });
          K.banner(R, 'LA PORTE S\'OUVRE', 'La voie vers la Forêt des Murmures'); say('Narrateur', 'La corruption recule. La porte de glace se fend, la route s\'ouvre vers la Forêt des Murmures.', 5);
        }, upd(G, R, dt) { return K.hold(G, R, 'ex', P.exit, 150, 1.2, dt); } }
    ].map((s, i, a) => { if (i === a.length - 1) s.last = true; return s; });
  };

  // ================= cage de survivant (rendu) =================
  WB.roadIceObjDraw = function (ctx, o, time) {
    if (o.type === 'core') return true;
    if (o.type !== 'cage' || o.freed) return o.type === 'cage';
    ctx.save(); ctx.translate(o.x, o.y);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 22, 30, 9, 0, 0, PI2); ctx.fill();
    // survivant : petit corps rond, mains et pieds rattachés, écharpe
    const b = Math.sin(time * 3 + o.id) * 1.5; ctx.translate(0, b);
    ctx.fillStyle = '#d9a37a'; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 2, 15, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c24a4a'; ctx.beginPath(); ctx.ellipse(0, 10, 13, 4, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(-5, 0, 2, 0, PI2); ctx.arc(5, 0, 2, 0, PI2); ctx.fill();
    ctx.fillStyle = '#d9a37a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 17, 6 - Math.max(0, Math.sin(time * 4 + o.id)) * 5, 5, 0, PI2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(s * 7, 18, 5.5, 3.6, 0, 0, PI2); ctx.fill(); ctx.stroke(); }
    ctx.translate(0, -b);
    // barreaux de glace
    ctx.fillStyle = 'rgba(190,235,255,.5)'; ctx.strokeStyle = '#8fd0f0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 4, 28, 30, 0, 0, PI2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(235,250,255,.9)'; ctx.lineWidth = 3; for (const x of [-18, -9, 0, 9, 18]) { ctx.beginPath(); ctx.moveTo(x, -26); ctx.lineTo(x * 1.08, 30); ctx.stroke(); }
    if (o.p > 0) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 4, 38, -Math.PI / 2, -Math.PI / 2 + PI2 * o.p); ctx.stroke(); }
    ctx.restore(); return true;
  };
})(window.WB);
