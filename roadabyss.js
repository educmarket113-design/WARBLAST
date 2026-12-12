'use strict';
// Road Game, niveau 3 : LE ROYAUME DES ABYSSES (cahier des charges « Royaume des Abysses », Acte 1 : La Cité engloutie).
// Ce fichier : définition du niveau, décor sous-marin, tuile d'abysse mortelle, carte unique de la cité (5 zones reliées) et ambiance.
// Les habitants sont dans roadabyssfoe.js, la mission et la cinématique dans roadabyssact.js. Tout est dessiné en 2D par le code.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, GWm = 176, GHm = 112, PI2 = Math.PI * 2;
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; };
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const hxy = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

  // ================= niveau et actes =================
  WB.ROAD_LEVELS[2] = {
    n: 3, name: 'Les Terres des Abysses', realm: 'Royaume des Abysses', boss: 'Le Roi des Abysses', bossId: null, mini: null, ready: true, theme: 'Abysses',
    story: 'Sous la glace s\'étend un monde englouti : cités noyées, monstres réveillés et un roi à vaincre.',
    acts: [
      { id: 'a1', name: 'Chapitre 1', sub: 'La Cité engloutie', map: 'abysse' },
      { id: 'a2', name: 'Chapitre 2', free: true, sub: 'Territoire du Serpent des Profondeurs', needs: ['a1'], map: 'abysse_serpent' },
      { id: 'a3', name: 'Chapitre 2', free: true, sub: 'Territoire du Dévoreur', needs: ['a1'], map: 'abysse_devoreur' },
      { id: 'a4', name: 'Chapitre 2', free: true, sub: 'Territoire du Crabe Colosse', needs: ['a1'], map: 'abysse_crabe' },
      { id: 'a5', name: 'Chapitre 2', free: true, sub: 'Territoire de la Raie Fantôme', needs: ['a1'], map: 'abysse_raie' },
      { id: 'a6', name: 'Chapitre 2', free: true, sub: 'Territoire du Crocodile des Fosses', needs: ['a1'], map: 'abysse_croco' },
      { id: 'a7', name: 'Chapitre 3', sub: 'Sanctuaire du Roi des Abysses', map: 'abysse_sanctuaire', needs: ['a2', 'a3', 'a4', 'a5', 'a6'] },
      { id: 'a8', name: 'Chapitre 4', sub: 'Le Forgeron et la reconstruction', map: 'abysse_atelier', needs: ['a7'] },
      { id: 'a9', name: 'Chapitre 5', sub: 'Le combat final', map: 'abysse_trone', needs: ['a8'] }
    ]
  };
  // Niveau 4 : seulement le titre et sa carte pour l'instant (ready: false, pas d'actes) ; le contenu sera ajouté plus tard
  WB.ROAD_LEVELS[3] = { n: 4, name: 'La Poursuite de Braise', realm: 'Royaume du Feu', boss: null, bossId: null, mini: null, ready: false, theme: 'Feu',
    story: 'Le cœur doré est volé. Le seigneur du royaume du feu lance ses généraux dorés à tes trousses.' };
  WB.ROAD_MAP_THEME.abysse = 'abyss';
  WB.ROAD_MAP_DIMS.abysse = { w: GWm, h: GHm };

  // zones : 1 Portail des profondeurs, 2 Jardins engloutis, 3 Quartier des habitants, 4 Ruines du sanctuaire, 5 Place centrale, 6 Salle du Commandant (cinématique, inaccessible)
  WB.ABYSS_ZONES = [null,
    { id: 1, name: 'Portail des profondeurs', short: 'Portail', hostiles: 5, col: '#58e0d0' },
    { id: 2, name: 'Jardins engloutis', short: 'Jardins', hostiles: 12, col: '#6fdc7a' },
    { id: 3, name: 'Quartier des habitants', short: 'Quartier', hostiles: 25, col: '#e8b86a' },
    { id: 4, name: 'Ruines du sanctuaire', short: 'Sanctuaire', hostiles: 16, col: '#b99cf0' },
    { id: 5, name: 'Place centrale', short: 'Place', hostiles: 12, col: '#6ab6ff' },
    { id: 6, name: 'Salle du Commandant', short: 'Salle', hostiles: 0, col: '#ff8a8a' }];

  // ================= décor =================
  // styles de sol : 0 portail, 1 jardins, 2 quartier, 3 sanctuaire, 4 place, 5 pont, 6 salle ; 4 variantes chacun (index = style * 4 + variante)
  const FLOOR_PAL = [['#2f5566', '#3a6477', '#d9d1a8'], ['#2d5a50', '#386a5d', '#7ee0a0'], ['#3d526a', '#47607a', '#a8b8cc'], ['#4c5470', '#58617f', '#c9c4e0'], ['#42607e', '#4d7090', '#bcd8f0'], ['#6d5438', '#7b6144', '#2c1f12'], ['#1c2340', '#252d52', '#b9d8ff']];
  const ROOF_PAL = {
    stone: ['#8a9096', '#6a7078', '#454b55', '#242a33'], shell: ['#f0c9c0', '#d99c9c', '#a96b78', '#5e3140'], coral: ['#f08a6a', '#d9605a', '#a23a4a', '#561d2c'],
    rock: ['#4d6b73', '#38525c', '#23383f', '#10202a'], kelp: ['#4f8a52', '#3a6a40', '#27472f', '#142a1b'], temple: ['#cfd3e6', '#a4aac6', '#737a9a', '#3a3f58']
  };
  const roofCache = {};
  WB.abyssRoof = function (kind, w, h) {   // toit d'un bâtiment de w x h cases : (w*64+24) x ((h-1)*64+30)
    const key = kind + w + 'x' + h; if (roofCache[key]) return roofCache[key];
    const PW = w * TS, PH = (h - 1) * TS, pal = ROOF_PAL[kind], R = rng(w * 131 + h * 17 + kind.length * 7);
    return roofCache[key] = mk(PW + 24, PH + 30, (c) => {
      const X = 12, Y = 8;
      c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(X + 10, Y + 16, PW, PH);
      c.fillStyle = pal[3]; c.fillRect(X - 6, Y - 6, PW + 12, PH + 12);
      const g = c.createLinearGradient(0, Y, 0, Y + PH); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[2]); c.fillStyle = g; c.fillRect(X, Y, PW, PH);
      c.save(); c.beginPath(); c.rect(X, Y, PW, PH); c.clip();
      if (kind === 'stone' || kind === 'temple') {   // dalles de pierre, mousse et algues
        c.strokeStyle = pal[3]; c.globalAlpha = 0.4; c.lineWidth = 1.6; for (let yy = 14; yy < PH; yy += 18) { c.beginPath(); c.moveTo(X, Y + yy); c.lineTo(X + PW, Y + yy); c.stroke(); for (let xx = (yy / 18 & 1) * 20 + 10; xx < PW; xx += 40) { c.beginPath(); c.moveTo(X + xx, Y + yy); c.lineTo(X + xx, Y + yy + 18); c.stroke(); } } c.globalAlpha = 1;
        c.fillStyle = 'rgba(70,160,110,.55)'; for (let i = 0; i < w * 2; i++) { c.beginPath(); c.ellipse(X + R() * PW, Y + R() * PH, 10 + R() * 22, 5 + R() * 9, R(), 0, PI2); c.fill(); }
        if (kind === 'temple') { c.fillStyle = pal[1]; for (let xx = 18; xx < PW - 10; xx += 46) { c.fillRect(X + xx, Y + 6, 14, PH - 12); c.strokeStyle = pal[3]; c.lineWidth = 2; c.strokeRect(X + xx, Y + 6, 14, PH - 12); } c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(X, Y, PW, 5); }
      } else if (kind === 'shell') {   // coquille géante : stries qui rayonnent depuis le bas
        const cx = X + PW / 2, cy = Y + PH + 10, n = Math.max(7, w * 2);
        for (let i = 0; i < n; i++) { const a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI; c.fillStyle = i % 2 ? pal[0] : pal[1]; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, PW, a0, a1); c.closePath(); c.fill(); c.strokeStyle = pal[2]; c.lineWidth = 2.4; c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(cx - PW * 0.2, Y + PH * 0.25, PW * 0.18, PH * 0.1, -0.4, 0, PI2); c.fill();
      } else if (kind === 'coral') {   // tubes et branches de corail
        for (let i = 0; i < w * 5; i++) { const x = X + R() * PW, y = Y + R() * PH, r = 8 + R() * 14; c.fillStyle = [pal[0], pal[1], pal[2]][i % 3]; c.strokeStyle = pal[3]; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); c.stroke(); c.fillStyle = pal[3]; c.beginPath(); c.arc(x, y, r * 0.38, 0, PI2); c.fill(); }
      } else if (kind === 'rock') {   // roche brute et anatifes lumineux
        for (let i = 0; i < w * 4; i++) { c.fillStyle = [pal[0], pal[1], pal[3]][i % 3]; c.beginPath(); c.ellipse(X + R() * PW, Y + R() * PH, 20 + R() * 40, 12 + R() * 22, R() * 3, 0, PI2); c.fill(); }
        c.fillStyle = 'rgba(120,255,230,.8)'; for (let i = 0; i < w * 3; i++) { c.beginPath(); c.arc(X + R() * PW, Y + R() * PH, 2 + R() * 3, 0, PI2); c.fill(); }
      } else {   // kelp : toit tressé d'algues
        c.strokeStyle = pal[3]; c.lineWidth = 3; for (let xx = 0; xx < PW; xx += 16) { c.beginPath(); c.moveTo(X + xx, Y); c.bezierCurveTo(X + xx + 12, Y + PH * 0.3, X + xx - 12, Y + PH * 0.7, X + xx + 4, Y + PH); c.stroke(); }
        c.strokeStyle = pal[0]; c.lineWidth = 2; for (let xx = 8; xx < PW; xx += 16) { c.beginPath(); c.moveTo(X + xx, Y); c.bezierCurveTo(X + xx - 10, Y + PH * 0.4, X + xx + 10, Y + PH * 0.6, X + xx - 2, Y + PH); c.stroke(); }
      }
      c.restore();
      c.strokeStyle = pal[3]; c.lineWidth = 3; c.strokeRect(X - 6, Y - 6, PW + 12, PH + 12);
      if (kind === 'coral') { c.fillStyle = pal[1]; for (let i = 0; i < w * 2; i++) { const x = X + 6 + R() * (PW - 12); c.beginPath(); c.arc(x, Y - 6, 6 + R() * 7, Math.PI, 0); c.fill(); } }
    });
  };

  WB.ROAD_THEMES.abyss = function () {
    const S = { floors: [], wall: null, wall2: null, water: null, rock: null, trees: [], houses: [], grass: [], arena: 'abyss', storm: false, abyss: true };
    const R = rng(4242);
    const spec = (c, n, cols, rmin, rmax) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[(R() * cols.length) | 0]; c.beginPath(); c.arc(R() * TS, R() * TS, rmin + R() * (rmax - rmin), 0, PI2); c.fill(); } };
    FLOOR_PAL.forEach((pal, st) => { for (let v = 0; v < 4; v++) S.floors.push(mk(TS, TS, c => {
      c.fillStyle = pal[v & 1]; c.fillRect(0, 0, TS, TS);
      if (st === 0) { spec(c, 14, ['rgba(220,210,160,.28)', 'rgba(0,0,0,.12)'], 1, 4); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1; c.strokeRect(0.5, 0.5, TS - 1, TS - 1); }
      else if (st === 1) { spec(c, 10, ['rgba(120,230,160,.22)', 'rgba(0,0,0,.14)'], 1, 4); c.strokeStyle = 'rgba(110,230,150,.55)'; c.lineWidth = 1.6; for (let i = 0; i < 2 + (v & 1); i++) { const x = 8 + R() * 48; c.beginPath(); c.moveTo(x, TS); c.quadraticCurveTo(x + 8, TS - 14, x - 2, TS - 26); c.stroke(); } }
      else if (st === 2) { c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.beginPath(); c.roundRect ? c.roundRect(2 + i * 31, 2 + j * 31, 29, 29, 8) : c.rect(2 + i * 31, 2 + j * 31, 29, 29); c.stroke(); } spec(c, 5, ['rgba(255,255,255,.07)'], 2, 6); }
      else if (st === 3) { c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.strokeRect(1, 1, TS - 2, TS - 2); if (v > 1) { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(10, 50); c.lineTo(26, 34); c.lineTo(22, 20); c.lineTo(38, 8); c.stroke(); } spec(c, 5, ['rgba(120,200,160,.2)'], 3, 8); }
      else if (st === 4) { c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; c.strokeRect(1, 1, TS - 2, TS - 2); c.strokeStyle = 'rgba(190,225,255,.18)'; c.lineWidth = 1.4; c.strokeRect(8, 8, TS - 16, TS - 16); if (v === 3) { c.fillStyle = 'rgba(190,225,255,.12)'; c.beginPath(); c.arc(32, 32, 14, 0, PI2); c.fill(); } }
      else if (st === 5) { c.fillStyle = pal[2]; for (let k = 0; k < 4; k++) c.fillRect(0, k * 16 + 14, TS, 2); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.4; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, k * 16); c.lineTo(TS, k * 16); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, 0, TS, 3); }
      else { c.strokeStyle = 'rgba(160,200,255,.2)'; c.lineWidth = 1.4; c.strokeRect(1, 1, TS - 2, TS - 2); c.fillStyle = 'rgba(190,225,255,.55)'; for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(8 + R() * 48, 8 + R() * 48, 1.4 + R() * 1.6, 0, PI2); c.fill(); } }
    })); });
    S.wall = mk(TS, TS, c => {   // falaise de roche sous-marine
      c.fillStyle = '#16303a'; c.fillRect(0, 0, TS, TS); spec(c, 18, ['#1d3f4b', '#0f2128', '#25505e'], 6, 15);
      c.fillStyle = 'rgba(255,255,255,.09)'; c.beginPath(); c.moveTo(0, 10); c.lineTo(22, 0); c.lineTo(36, 8); c.lineTo(0, 26); c.fill();
      c.strokeStyle = 'rgba(110,235,215,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(8, TS); c.lineTo(16, 40); c.lineTo(12, 26); c.lineTo(26, 12); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, TS - 12, TS, 12);
    });
    S.wall2 = mk(TS, TS, c => { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(2, 42, TS - 4, 12); c.strokeStyle = '#cfe8ff'; c.lineWidth = 3; for (const x of [10, 26, 42, 58]) { c.beginPath(); c.moveTo(x, 50); c.lineTo(x, 12); c.stroke(); } c.fillStyle = 'rgba(120,220,255,.35)'; c.fillRect(6, 14, TS - 12, 34); });
    S.water = mk(TS, TS, c => { c.fillStyle = '#02040a'; c.fillRect(0, 0, TS, TS); });
    S.rock = mk(TS, TS, c => {   // formation rocheuse et coquillage
      c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(34, 54, 24, 8, 0, 0, PI2); c.fill();
      c.fillStyle = '#4a6a74'; c.strokeStyle = '#0d1d22'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(12, 54); c.lineTo(16, 28); c.lineTo(28, 14); c.lineTo(38, 20); c.lineTo(50, 10); c.lineTo(54, 34); c.lineTo(52, 54); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(20, 30); c.lineTo(30, 18); c.lineTo(34, 30); c.closePath(); c.fill();
      c.fillStyle = '#e9b9b0'; c.strokeStyle = '#7a4a52'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(38, 54); c.arc(38, 54, 11, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(38, 54); c.lineTo(38 + Math.sin(a) * 11, 54 - Math.cos(a) * 11); c.stroke(); }
    });
    for (let v = 0; v < 4; v++) S.trees.push(mk(128, 128, c => {   // grands coraux et algues
      const cx = 64, by = 100, h = 56 + v * 12, cols = [['#e0645a', '#a8323f'], ['#e8a64c', '#b0682a'], ['#c76ad8', '#7f3a98'], ['#56d29a', '#2a8a62']][v];
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(cx + 6, by + 2, 26, 8, 0, 0, PI2); c.fill();
      c.lineCap = 'round'; const branch = (x, y, a, len, w, d) => { if (d > 3 || len < 8) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; c.strokeStyle = d % 2 ? cols[0] : cols[1]; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); c.fillStyle = cols[0]; c.beginPath(); c.arc(x2, y2, w * 0.8, 0, PI2); c.fill(); branch(x2, y2, a - 0.55 - R() * 0.2, len * 0.72, w * 0.7, d + 1); branch(x2, y2, a + 0.5 + R() * 0.2, len * 0.7, w * 0.7, d + 1); };
      if (v === 3) { for (let k = -2; k <= 2; k++) { c.strokeStyle = k & 1 ? cols[0] : cols[1]; c.lineWidth = 7; c.beginPath(); c.moveTo(cx + k * 8, by); c.bezierCurveTo(cx + k * 14 + 16, by - h * 0.4, cx + k * 6 - 16, by - h * 0.7, cx + k * 10, by - h - Math.abs(k) * 4); c.stroke(); } }
      else { branch(cx, by, -Math.PI / 2, h * 0.5, 11, 0); branch(cx - 14, by, -Math.PI / 2 - 0.4, h * 0.34, 8, 1); branch(cx + 14, by, -Math.PI / 2 + 0.4, h * 0.34, 8, 1); }
    }));
    S.hwall = mk(TS, TS, c => { c.fillStyle = '#1a242c'; c.fillRect(0, 0, TS, TS); c.fillStyle = '#5b717c'; c.fillRect(0, 0, TS, TS - 14); c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = 1.8; for (let y = 10; y < TS - 14; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(TS, y); c.stroke(); } c.fillStyle = 'rgba(120,230,200,.35)'; c.fillRect(0, 0, TS, 4); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, TS - 14, TS, 14); });
    S.hfloor = [0, 1].map(v => mk(TS, TS, c => { c.fillStyle = v ? '#463a30' : '#4d4036'; c.fillRect(0, 0, TS, TS); c.strokeStyle = '#241c16'; c.lineWidth = 2; c.strokeRect(1, 1, TS - 2, TS - 2); spec(c, 5, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.14)'], 1, 4); }));
    S.hdoor = mk(TS, TS, c => { c.fillStyle = '#10181d'; c.fillRect(0, 0, 10, TS); c.fillRect(TS - 10, 0, 10, TS); c.fillRect(0, 0, TS, 12); c.fillStyle = 'rgba(120,230,210,.55)'; c.fillRect(10, 12, TS - 20, 3); });
    for (const k of ['stone', 'shell', 'coral']) S.houses.push(WB.abyssRoof(k, 6, 5));
    return S;
  };

  // tuile d'abysse : vide noir, falaise visible quand une tuile praticable est au-dessus, bords lumineux, points de lumière lointains
  WB.roadAbyssTile = function (ctx, X, Y, time, tx, ty, W) {
    ctx.fillStyle = '#02040b'; ctx.fillRect(X, Y, TS, TS);
    const ph = time * 0.5 + tx * 0.7 + ty * 1.1;
    ctx.fillStyle = 'rgba(30,70,130,' + (0.05 + 0.04 * Math.sin(ph)) + ')'; ctx.beginPath(); ctx.ellipse(X + 32 + Math.sin(ph) * 8, Y + 32 + Math.cos(ph * 1.2) * 6, 24, 15, ph * 0.2, 0, PI2); ctx.fill();
    const up = W.code(tx, ty - 1), lf = W.code(tx - 1, ty), rt = W.code(tx + 1, ty), dn = W.code(tx, ty + 1);
    if (up !== 2) { const g = ctx.createLinearGradient(0, Y, 0, Y + 26); g.addColorStop(0, '#2a3f4a'); g.addColorStop(1, 'rgba(8,16,24,0)'); ctx.fillStyle = g; ctx.fillRect(X, Y, TS, 26); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; for (let i = 6; i < TS; i += 12) { ctx.beginPath(); ctx.moveTo(X + i, Y); ctx.lineTo(X + i + 3, Y + 18); ctx.stroke(); } }
    if (lf !== 2) { ctx.fillStyle = 'rgba(80,200,230,.22)'; ctx.fillRect(X, Y, 3, TS); }
    if (rt !== 2) { ctx.fillStyle = 'rgba(80,200,230,.22)'; ctx.fillRect(X + TS - 3, Y, 3, TS); }
    if (dn !== 2) { ctx.fillStyle = 'rgba(100,225,255,' + (0.35 + 0.15 * Math.sin(time * 2 + tx)) + ')'; ctx.fillRect(X, Y + TS - 4, TS, 4); }
    if (up === 2 && dn === 2 && ((tx * 31 + ty * 17) % 11 === 0)) { ctx.fillStyle = 'rgba(120,230,255,' + (0.25 + 0.25 * Math.sin(time * 1.5 + tx * 3)) + ')'; ctx.beginPath(); ctx.arc(X + 14 + (tx * 7 % 36), Y + 12 + (ty * 5 % 38), 1.8, 0, PI2); ctx.fill(); }
  };

  // ================= carte de la Cité engloutie =================
  WB.ROAD_MAPS.abysse = function (W, B) {
    const GW = W.gw, GH = W.gh, g = W.g, R = B.R, set = B.set, get = B.get;
    g.fill(2);   // tout est abysse tant que rien n'est creusé : le monde continue au-delà du terrain praticable
    const zone = W.zone = new Uint8Array(GW * GH), fv = W.fvar = new Uint8Array(GW * GH), rm = W.roadMask = new Uint8Array(GW * GH), style = [0, 0, 1, 2, 3, 4, 6];
    W.abyss = true;
    const inb = (x, y) => x >= 3 && y >= 3 && x < GW - 3 && y < GH - 3;
    const floor = (x, y, z, st, road) => { if (!inb(x, y)) return; const i = y * GW + x; g[i] = 0; zone[i] = z; const s = st == null ? style[z] : st; fv[i] = s * 4 + ((hxy(x, y) & 1) + (road ? 2 : 0)) + 1; if (road) rm[i] = 1; };
    const disc = (cx, cy, r, z, st, road) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) floor(x, y, z, st, road); };
    // forme organique : rayon modulé par des harmoniques, donc jamais un rectangle ni une ellipse parfaite
    const blob = (cx, cy, rx, ry, z, seed, st) => { const a1 = seed * 1.7, a2 = seed * 2.3; for (let y = Math.floor(cy - ry * 1.3); y <= Math.ceil(cy + ry * 1.3); y++) for (let x = Math.floor(cx - rx * 1.3); x <= Math.ceil(cx + rx * 1.3); x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry, th = Math.atan2(dy, dx), k = 1 + 0.16 * Math.sin(3 * th + a1) + 0.1 * Math.sin(5 * th + a2) + 0.06 * Math.sin(8 * th + seed); if (dx * dx + dy * dy <= k * k) floor(x, y, z, st); } };
    const road = (pts, w, z, st, wob) => { for (let s = 0; s < pts.length - 1; s++) { const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) { const t = i / n, o = (wob || 0) * Math.sin(t * 6 + s * 2); const ang = Math.atan2(y1 - y0, x1 - x0); disc(x0 + (x1 - x0) * t - Math.sin(ang) * o, y0 + (y1 - y0) * t + Math.cos(ang) * o, w / 2, z, st, true); } } };
    const rect = (x, y, w, h, z, st, rd) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) floor(x + i, y + j, z, st, rd); };
    const wallRect = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inb(x + i, y + j)) set(x + i, y + j, 1); };
    const bridge = (x0, y0, x1, y1, w, z) => road([[x0, y0], [x1, y1]], w, z, 5, 0);
    const tunnel = (x0, y0, x1, y1, w) => {   // couloir encadré de roche : traverse l'abysse ou la roche
      const horiz = Math.abs(x1 - x0) > Math.abs(y1 - y0), a = w / 2 + 1.5;
      if (horiz) { wallRect(Math.min(x0, x1), Math.round(y0 - a), Math.abs(x1 - x0) + 1, Math.ceil(w + 3)); } else wallRect(Math.round(x0 - a), Math.min(y0, y1), Math.ceil(w + 3), Math.abs(y1 - y0) + 1);
      road([[x0, y0], [x1, y1]], w, 0, 5, 0);
    };
    const pts = W.pts = {};

    // ---------- ZONE 6 (salle de la cinématique) : fermée, jamais accessible ----------
    wallRect(143, 8, 28, 20); rect(145, 10, 24, 16, 6, 6); for (const [x, y] of [[148, 12], [148, 23], [165, 12], [165, 23], [156, 12], [156, 23]]) set(x, y, 5); rect(155, 14, 6, 4, 6, 6);
    pts.hall = { x: 157 * TS, y: 18 * TS }; pts.hallDoor = { x: 146 * TS, y: 18 * TS }; pts.keepSeeds = [[157, 18]];

    // ---------- ZONE 1 : PORTAIL DES PROFONDEURS (sud-ouest) ----------
    blob(30, 92, 24, 15, 1, 1.3); blob(14, 100, 8, 6, 1, 2.1); blob(40, 104, 7, 4.5, 1, 3.4); blob(13, 80, 7, 6, 1, 4.2); blob(48, 84, 8, 7, 1, 5.5);
    road([[14, 100], [24, 96]], 4, 1); road([[13, 80], [20, 86]], 3, 1); road([[40, 104], [36, 96]], 3, 1);
    rect(18, 85, 16, 12, 1, 0); for (let a = 0; a < 10; a++) { const an = a * PI2 / 10, x = Math.round(26 + Math.cos(an) * 8), y = Math.round(91 + Math.sin(an) * 5.5); if (a !== 5) set(x, y, 5); }   // cercle de colonnes autour du portail
    pts.portal = { x: 26 * TS + TS / 2, y: 91 * TS + TS / 2 }; pts.start = B.px(23, 95);
    W.spawns = [pts.start, B.px(22, 96), B.px(24, 97), B.px(21, 94)];

    // ---------- ZONE 2 : JARDINS ENGLOUTIS (ouest-nord) : forêt de coraux dans laquelle on creuse des chemins ----------
    blob(34, 52, 26, 20, 2, 7.1); blob(12, 66, 7, 6, 2, 8.4); blob(58, 36, 7, 5, 2, 9.2);
    for (let y = 30; y < 76; y++) for (let x = 6; x < 66; x++) if (g[y * GW + x] === 0 && zone[y * GW + x] === 2 && R() < 0.5) set(x, y, R() < 0.8 ? 3 : 5);
    road([[30, 76], [31, 68], [27, 60], [33, 53], [41, 47], [50, 50], [58, 52]], 5, 2, 1, 1.4);          // grand chemin : portail -> quartier
    road([[13, 80], [11, 70], [16, 62], [22, 56], [29, 54]], 3, 2, 1, 1.1);                                // chemin étroit de l'ouest
    road([[33, 53], [36, 44], [43, 38], [56, 35]], 3, 2, 1, 1.5);                                          // chemin nord vers le sanctuaire (passage secret)
    road([[41, 47], [47, 60], [55, 66]], 3, 2, 1, 1.2);
    for (const [x, y, r] of [[20, 52, 4], [46, 42, 3.5], [50, 62, 4], [30, 40, 3.5], [38, 60, 3]]) disc(x, y, r, 2, 1);   // clairières
    disc(58, 36, 4, 2, 1);

    // ---------- ZONE 3 : QUARTIER DES HABITANTS (centre) : avenues ordonnées à l'est, ruelles organiques à l'ouest ----------
    blob(88, 66, 27, 31, 3, 11.3); blob(70, 90, 8, 5, 3, 12.1); blob(107, 90, 7, 5, 3, 13.7);
    rect(60, 38, 8, 1, 3, 2); // préparation
    for (let y = 36; y <= 96; y++) for (let x = 62; x <= 114; x++) { const i = y * GW + x; if (g[i] === 0 && R() < 0.0) set(x, y, 1); }
    road([[66, 66], [112, 66]], 6, 3, 2); road([[88, 38], [88, 94]], 6, 3, 2);                                   // grandes avenues
    road([[72, 56], [80, 50], [78, 42]], 3, 3, 2, 1.2); road([[68, 78], [76, 84], [84, 90]], 3, 3, 2, 1.2); road([[94, 52], [104, 48], [110, 56]], 3, 3, 2, 1);
    road([[94, 80], [102, 86], [108, 80]], 3, 3, 2, 1); road([[66, 66], [64, 76], [70, 90]], 3, 3, 2, 1.3);
    for (const [x, y, r] of [[88, 66, 6], [74, 52, 4], [102, 52, 4], [76, 80, 4], [102, 80, 4]]) disc(x, y, r, 3, 2, true);   // places
    // canal d'abysse est-ouest avec trois ponts (le quartier est coupé en deux parties reliées)
    for (let x = 64; x <= 112; x++) for (let y = 55; y <= 57; y++) if (g[y * GW + x] === 0) { g[y * GW + x] = 2; zone[y * GW + x] = 0; fv[y * GW + x] = 0; rm[y * GW + x] = 0; }
    for (const bx of [74, 88, 102]) for (let y = 54; y <= 58; y++) for (let dx = -2; dx <= 2; dx++) floor(bx + dx, y, 3, 5, true);

    // ---------- ZONE 4 : RUINES DU SANCTUAIRE (nord) ----------
    blob(104, 20, 33, 13, 4, 21.4); blob(76, 12, 7, 5, 4, 22.2); blob(128, 12, 7, 5, 4, 23.5);
    rect(92, 10, 24, 14, 4, 3);   // parvis
    for (let x = 93; x <= 115; x += 4) { set(x, 11, 5); set(x, 22, 5); }   // colonnes
    for (const x of [96, 102, 108, 114]) for (let y = 14; y <= 18; y++) if (R() < 0.45) set(x, y, 5);   // colonnes effondrées
    rect(98, 3, 12, 7, 4, 3); wallRect(97, 3, 1, 7); wallRect(110, 3, 1, 7); wallRect(97, 2, 14, 1);          // sanctuaire (nef)
    rect(103, 7, 2, 3, 4, 3, true);
    road([[92, 38], [92, 30], [96, 24]], 8, 4, 3);                                                              // grand escalier depuis le quartier
    road([[56, 35], [66, 28], [78, 22], [90, 18]], 3, 4, 3, 1.2);                                                // passage secret depuis les jardins
    for (const [x, y] of [[62, 31], [64, 30], [66, 31], [60, 32], [68, 29]]) { if (get(x, y) === 0) set(x, y, 3); }   // coraux qui masquent l'entrée du passage
    road([[116, 22], [128, 30], [140, 44]], 6, 4, 3);                                                           // vers la place centrale
    for (const [x, y, w, h] of [[120, 12, 6, 4], [78, 20, 5, 3], [126, 22, 4, 3]]) { rect(x, y, w, h, 4, 3); }
    // plateformes isolées dans l'abysse, accessibles par de petites passerelles
    disc(78, 8, 3, 4, 3); bridge(80, 10, 88, 16, 2, 4); disc(130, 6, 3, 4, 3); bridge(128, 8, 122, 14, 2, 4);

    // ---------- ZONE 5 : PLACE CENTRALE (est) : grande arène circulaire ----------
    disc(146, 68, 24, 5); disc(146, 68, 9, 5, 4, true);
    for (let a = 0; a < 16; a++) { const an = a * PI2 / 16, x = Math.round(146 + Math.cos(an) * 20), y = Math.round(68 + Math.sin(an) * 20); if (a % 4 !== 0) set(x, y, 5); }   // statues et colonnes marines
    blob(168, 52, 6, 6, 5, 31.2); blob(166, 88, 6, 6, 5, 32.1); blob(124, 94, 7, 5, 5, 33.3);
    road([[122, 66], [136, 66]], 5, 5, 4); road([[146, 44], [146, 60]], 6, 5, 4); road([[146, 76], [146, 92]], 5, 5, 4); road([[160, 68], [170, 52]], 3, 5, 4, 1); road([[160, 72], [166, 88]], 3, 5, 4, 1);
    road([[138, 82], [124, 94]], 3, 5, 4, 1);

    // ---------- liaisons entre zones : ponts, tunnels, raccourcis, boucles ----------
    road([[30, 78], [30, 70]], 6, 0, 1, 0);               // Z1 -> Z2 (large)
    road([[13, 80], [13, 72]], 3, 0, 1, 0);                // Z1 -> Z2 (étroit, côté ouest)
    bridge(56, 52, 66, 60, 5, 0);                           // Z2 -> Z3 (pont principal)
    bridge(58, 38, 66, 46, 3, 0);                           // Z2 -> Z3 (pont secondaire nord)
    tunnel(50, 88, 66, 88, 3);                              // Z1 -> Z3 : tunnel raccourci
    road([[92, 40], [92, 34]], 8, 0, 3, 0);                // Z3 -> Z4 : escalier
    bridge(114, 66, 124, 66, 5, 0);                         // Z3 -> Z5 : grand pont
    road([[100, 96], [100, 102], [120, 102], [138, 96]], 3, 0, 1, 0);   // boucle sud (Z3 -> Z5), longue route de bord de falaise
    bridge(112, 96, 118, 102, 3, 0);
    road([[128, 36], [134, 40], [140, 44]], 6, 0, 3, 0);   // Z4 -> Z5

    // ---------- bâtiments ----------
    let hid = 0; const doors = pts.shelters = [];
    const freeRect = (x, y, w, h) => {   // empreinte libre (sol ou corail, hors route) et rangée devant la porte praticable (route permise)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const xx = x + i, yy = y + j; if (!inb(xx, yy)) return false; const k = yy * GW + xx; if ((g[k] !== 0 && g[k] !== 3) || rm[k] || W.room[k]) return false; }
      for (let i = 0; i < w; i++) { const k = (y + h) * GW + x + i; if (g[k] !== 0) return false; }
      return true;
    };
    const bld = (x, y, w, h, kind, ruin) => {   // bâtiment w x h avec intérieur accessible (porte en bas). ruin : mur effondré, rien d'intérieur
      const id = ++hid, dx = 1 + Math.floor(R() * Math.max(1, w - 2));
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { set(x + i, y + j, 4); zone[(y + j) * GW + x + i] = zone[(y + h) * GW + x] || zone[(y + h + 1) * GW + x]; }
      for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { set(x + i, y + j, 0); W.room[(y + j) * GW + x + i] = id; }
      set(x + dx, y + h - 1, 0); W.room[(y + h - 1) * GW + x + dx] = id;
      if (w >= 5 && h >= 4) { set(x + Math.floor(w / 2), y + 1, 4); W.room[(y + 1) * GW + x + Math.floor(w / 2)] = 0; }   // cloison intérieure
      const hs = { tx: x, ty: y, w: w, h: h, id: id, style: 0, dx: dx, kind: kind, spr: WB.abyssRoof(kind, w, h) }; W.houses.push(hs);
      doors.push({ x: (x + dx) * TS + TS / 2, y: (y + h - 1) * TS + TS / 2, inx: (x + dx) * TS + TS / 2, iny: (y + h - 2) * TS + TS / 2, id: id, z: zone[(y + h + 1) * GW + x + dx] });
      return hs;
    };
    const ruinB = (x, y, w, h) => { for (let i = 0; i < w; i++) { set(x + i, y + h - 1, 4); if (R() < 0.8) set(x + i, y, 4); } for (let j = 0; j < h; j++) { if (R() < 0.8) set(x, y + j, 4); if (R() < 0.8) set(x + w - 1, y + j, 4); } for (let k = 0; k < 4; k++) { const rx = x + Math.floor(R() * w), ry = y + Math.floor(R() * h); if (get(rx, ry) === 0) set(rx, ry, 5); } };
    const place = (z, cnt, sizes, kinds, ruinP, bounds) => {
      let done = 0;
      for (let t = 0; t < 1600 && done < cnt; t++) {
        const [w, h] = sizes[(R() * sizes.length) | 0], bx = bounds[0] + Math.floor(R() * (bounds[2] - bounds[0] - w)), by = bounds[1] + Math.floor(R() * (bounds[3] - bounds[1] - h));
        if (zone[(by + h) * GW + bx] !== z && zone[(by + h + 1) * GW + bx] !== z) continue;
        if (!freeRect(bx, by, w, h)) continue;
        if (R() < ruinP) ruinB(bx, by, w, h); else bld(bx, by, w, h, kinds[(R() * kinds.length) | 0]);
        done++;
      }
      return done;
    };
    place(1, 4, [[4, 4], [5, 4], [6, 5]], ['stone', 'rock', 'shell'], 0.35, [14, 78, 54, 106]);
    place(2, 9, [[4, 4], [5, 5], [6, 5]], ['coral', 'kelp', 'shell', 'rock'], 0.15, [8, 32, 64, 76]);
    place(3, 20, [[4, 4], [5, 4], [6, 5], [6, 5], [8, 6], [7, 5], [10, 7]], ['stone', 'shell', 'coral', 'rock', 'kelp'], 0.22, [62, 36, 114, 98]);
    place(4, 6, [[6, 5], [8, 6], [12, 8]], ['temple', 'stone'], 0.4, [68, 5, 138, 34]);
    place(5, 9, [[8, 6], [10, 7], [6, 5], [12, 8]], ['temple', 'stone', 'shell'], 0.1, [120, 42, 172, 96]);

    // ---------- décor : coraux, rochers, colonnes éparses, en respectant les routes ----------
    const sparse = (z, n, codes, margin) => { for (let t = 0, k = 0; t < n * 12 && k < n; t++) { const x = 4 + Math.floor(R() * (GW - 8)), y = 4 + Math.floor(R() * (GH - 8)), i = y * GW + x; if (g[i] !== 0 || zone[i] !== z || rm[i] || W.room[i]) continue; let bad = false; for (let j = -margin; j <= margin && !bad; j++) for (let q = -margin; q <= margin; q++) { const k2 = (y + j) * GW + x + q; if (rm[k2] || W.room[k2]) { bad = true; break; } } if (bad) continue; set(x, y, codes[(R() * codes.length) | 0]); k++; } };
    sparse(1, 34, [3, 5, 5], 2); sparse(3, 46, [3, 5], 1); sparse(4, 40, [5, 5, 3], 1); sparse(5, 34, [3, 5], 2); sparse(2, 20, [3], 1);
    // corniche de roche : une partie du bord des zones est protégée par de la roche, le reste ouvre sur l'abysse
    const isBr = k => fv[k] >= 21 && fv[k] <= 24;   // sol de pont : le bord d'un pont reste ouvert sur le vide
    for (let y = 4; y < GH - 4; y++) for (let x = 4; x < GW - 4; x++) {
      const i = y * GW + x; if (g[i] !== 2) continue; let adj = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + dy) * GW + x + dx; if (g[k] === 0 && !isBr(k)) adj = true; else if (g[k] === 0 && isBr(k)) { adj = false; break; } }
      if (adj && hash((x >> 2) * 9 + (y >> 2) * 5) < 0.5 && hash(x * 3 + y * 7 + 5) < 0.6) { g[i] = 1; zone[i] = 0; }
    }

    // ---------- points utiles ----------
    pts.zoneCenter = [null, B.px(30, 92), B.px(34, 52), B.px(88, 66), B.px(104, 20), B.px(146, 68), pts.hall];
    pts.cave = false;
  };

  // ================= ambiance : lumière filtrée, bulles, particules, nom de zone =================
  const prevOverlay = WB.ui && WB.ui.drawWorldOverlay;
  if (WB.ui) WB.ui.drawWorldOverlay = function (ctx, G, time) {
    if (!(G.world && G.world.theme === 'abyss' && G.road && G.view)) { if (prevOverlay) prevOverlay(ctx, G, time); return; }
    const v = G.view, R = G.road;
    ctx.save();
    ctx.fillStyle = 'rgba(6,36,70,0.2)'; ctx.fillRect(v.x0, v.y0, v.w, v.h);   // teinte sous-marine
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.07;   // rayons de lumière lointains
    for (let i = 0; i < 4; i++) { const x = v.x0 + ((hash(i + 7) * v.w * 1.4 + time * (6 + i * 3)) % (v.w * 1.4)) - v.w * 0.2; const g = ctx.createLinearGradient(x, v.y0, x + 160, v.y0 + v.h); g.addColorStop(0, 'rgba(160,230,255,1)'); g.addColorStop(1, 'rgba(160,230,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, v.y0); ctx.lineTo(x + 70, v.y0); ctx.lineTo(x + 240, v.y0 + v.h); ctx.lineTo(x + 120, v.y0 + v.h); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const n = Math.min(70, Math.floor(v.w * v.h / 14000));   // bulles qui montent
    ctx.strokeStyle = 'rgba(190,235,255,.5)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < n; i++) { const sx = (hash(i) * v.w + Math.sin(time * 0.8 + i) * 14) % v.w, sy = v.h - ((hash(i + 40) * v.h + time * (30 + hash(i + 9) * 40)) % v.h), r = 1.5 + hash(i + 3) * 3.5; ctx.beginPath(); ctx.arc(v.x0 + sx, v.y0 + sy, r, 0, PI2); ctx.stroke(); }
    const gr = ctx.createRadialGradient(v.cx, v.cy, Math.min(v.w, v.h) * 0.4, v.cx, v.cy, Math.max(v.w, v.h) * 0.75); gr.addColorStop(0, 'rgba(0,10,30,0)'); gr.addColorStop(1, 'rgba(0,6,22,.5)'); ctx.fillStyle = gr; ctx.fillRect(v.x0, v.y0, v.w, v.h);
    ctx.restore();
    if (WB.roadObjDraw) WB.roadObjDraw(ctx, G, time, 'overlay');
    if (WB.abyssOverlayExtra) WB.abyssOverlayExtra(ctx, G, time);
  };
})(window.WB);
