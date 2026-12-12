'use strict';
// Carte de progression de la campagne : un chemin qui serpente à travers les royaumes, du niveau 1 aux niveaux à venir.
// Règle stricte : un niveau ne s'ouvre que si le précédent est terminé ; dans un niveau, chaque zone exige la précédente.
window.WB = window.WB || {};
(function (WB) {
  const U = WB.ui, PI2 = Math.PI * 2;
  const lastOf = L => L.last || (L.acts && L.acts.length ? L.acts[L.acts.length - 1].id : 'a3');
  WB.roadLevelDone = n => { const L = WB.ROAD_LEVELS[n - 1]; return !!(L && WB.roadSave().done[n + '.' + lastOf(L)]); };
  WB.roadLevelOpen = n => { const L = WB.ROAD_LEVELS[n - 1]; if (!L || !L.ready) return false; return n === 1 || WB.roadLevelDone(n - 1); };
  WB.roadActOpen = function (n, id) {
    const L = WB.ROAD_LEVELS[n - 1], d = WB.roadSave(); if (!WB.roadLevelOpen(n) || !L.acts) return false;
    const i = L.acts.findIndex(a => a.id === id); if (i < 0 || L.acts[i].playable === false) return false; const A = L.acts[i]; if (A.needs) return A.needs.every(k => !!d.done[n + '.' + k]); return i === 0 || !!d.done[n + '.' + L.acts[i - 1].id];
  };
  const REGION = {   // décor de chaque royaume
    1: { name: 'Royaume de la Foudre', c0: '#3b2a7a', c1: '#7b5be0', deco: 'storm' },
    2: { name: 'Royaume des Glaces', c0: '#1d4f86', c1: '#8fd2ff', deco: 'ice' },
    3: { name: 'Royaume des Abysses', c0: '#07506b', c1: '#42c4b8', deco: 'water' },
    4: { name: 'Royaume du Feu', c0: '#6a1a0a', c1: '#ff7a2a', deco: 'fire' }
  };
  const FOG = { name: 'Terres inconnues', c0: '#20243c', c1: '#3a4066', deco: 'fog' };
  let nodes = null, scroll = 0, target = 0, drag = null, lastScreenT = -1;
  function build() {
    nodes = []; WB.ROAD_LEVELS.forEach(function (L) {
      if (L.acts) L.acts.forEach(function (a, i) { nodes.push({ lvl: L.n, act: a.id, name: a.sub, big: i === L.acts.length - 1, bossId: i === L.acts.length - 1 ? L.bossId : null, L: L }); });
      else nodes.push({ lvl: L.n, act: null, name: L.name, big: true, bossId: L.bossId || null, L: L });
    });
    layout();
  }
  function state(n) {
    const d = WB.roadSave(), L = n.L;
    if (n.act) { const done = !!d.done[n.lvl + '.' + n.act]; return done ? 'done' : WB.roadActOpen(n.lvl, n.act) ? 'open' : 'locked'; }
    return WB.roadLevelDone(n.lvl) ? 'done' : 'locked';
  }
  U.screenPointer = function (kind, x, y, e) {
    if (U.screen !== 'road' || !U.mapRect) return false; const r = U.mapRect;
    if (kind === 'down' && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { drag = { x: x, sc: target, moved: false }; return false; }
    if (kind === 'move' && drag) { const dx = x - drag.x; if (Math.abs(dx) > 8) { drag.moved = true; U.setPressed(null); } if (drag.moved) { target = scroll = drag.sc - dx; } return drag.moved; }
    if (kind === 'up') { const m = drag && drag.moved; drag = null; if (m) { U.setPressed(null); return true; } }
    return false;
  };

  // ---- Carte pixel art (img/worldmap.png, 640x360, générée par tools/worldmap_gen.py) ----
  const MW = 640, MH = 360;
  const ring = (a0, a1, n) => { const o = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); o.push([335 + Math.cos(a) * 112, 165 + Math.sin(a) * 85]); } return o; };
  // Tracé de chaque royaume sur la carte (coordonnées de l'image). Un royaume ajouté plus tard n'a qu'à recevoir son tracé ici.
  const ANCH = {
    1: [[92, 222], [118, 255], [150, 236], [172, 214]],
    2: [[176, 150], [205, 126], [238, 136], [270, 113], [302, 129], [335, 113]],
    3: [[335, 140], [285, 143]].concat(ring(3.4, -0.12, 9)),
    4: [[470, 182], [496, 205], [518, 188], [530, 168], [545, 150]]
  };
  const REG = {
    1: { name: 'La Zone Électrique', lx: 110, ly: 288, col: '#ffe566' },
    2: { name: 'La Corruption Glacée', lx: 255, ly: 38, col: '#bfe9ff' },
    3: { name: 'Les Terres des Abysses', lx: 340, ly: 190, col: '#7fe6d8' },
    4: { name: 'La Poursuite de Braise', lx: 505, ly: 225, col: '#ffb347' }
  };
  let route = null, mapImg = null;
  function sample(pts) {   // points denses (1 px) le long d'une courbe de Catmull-Rom
    const out = [], P = [pts[0]].concat(pts, [pts[pts.length - 1]]);
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2], len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(2, Math.ceil(len));
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  function layout() {
    // Chemin complet : on relie les tracés des royaumes dans l'ordre, puis on place chaque zone à égale distance le long de son royaume.
    const all = []; const lv = {}; nodes.forEach(n => { (lv[n.lvl] = lv[n.lvl] || []).push(n); });
    const keys = Object.keys(lv).map(Number).sort((a, b) => a - b), seg = {};
    keys.forEach(k => { const pts = ANCH[k] || ANCH[4]; const d = sample(pts); seg[k] = [all.length, all.length + d.length - 1]; d.forEach(p => all.push(p)); });
    route = { pts: all, cum: [0] };
    for (let i = 1; i < all.length; i++) route.cum.push(route.cum[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
    keys.forEach(k => {
      const ns = lv[k], a = seg[k][0], b = seg[k][1], L0 = route.cum[a], L1 = route.cum[b];
      ns.forEach((n, i) => {
        const dist = ns.length === 1 ? (L0 + L1) / 2 : L0 + (L1 - L0) * i / (ns.length - 1);
        let j = a; while (j < b && route.cum[j] < dist) j++;
        n.x = all[j][0]; n.y = all[j][1]; n.ri = j;
      });
    });
  }
  function loadImg() { if (mapImg) return; mapImg = new Image(); mapImg.onload = function () { mapImg.ok = true; }; mapImg.src = 'img/worldmap.png?v=20261210a'; }
  // nuages d'inexploré : bouffées carrées sombres qui cachent les royaumes pas encore créés
  const FOGC = []; (function () { const hs = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177 | 0; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };
    for (let gy = 10; gy < 90; gy++) for (let gx = 108; gx < 160; gx++) { const x = gx * 4, y = gy * 4, dd = Math.hypot((x - 590) / 80, (y - 205) / 125) + (hs(gx >> 1, gy >> 1) - .5) * .55 + (hs(gx, gy) - .5) * .18; if (dd < 1) FOGC.push([x, y, dd < .55 ? 0 : dd < .8 ? 1 : 2]); } })();
  U.screenPointer = function () { return false; };
  WB.drawWorldMap = function (T, time, x0, y0, w, h, d) {
    const c = U.ctx; if (!nodes) build(); loadImg(); U.mapRect = null;
    const cur = nodes.find(n => state(n) === 'open') || nodes.slice().reverse().find(n => state(n) === 'done') || nodes[0];
    const s = Math.min(w / MW, h / MH), ox = x0 + (w - MW * s) / 2, oy = y0 + (h - MH * s) / 2;
    const X = n => ox + n.x * s, Y = n => oy + n.y * s;
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    c.fillStyle = '#1b4e8c'; c.fillRect(x0, y0, w, h);
    c.imageSmoothingEnabled = false;
    if (mapImg && mapImg.ok) c.drawImage(mapImg, ox, oy, MW * s, MH * s); else T('Chargement de la carte...', x0 + w / 2, y0 + h / 2, 14, '#fff', 'center', 3);
    // terres inconnues (futurs royaumes) sous un brouillard
    c.save(); FOGC.forEach(function (p) { c.globalAlpha = p[2] === 0 ? .94 : p[2] === 1 ? .82 : .6; c.fillStyle = p[2] === 0 ? '#2b3354' : p[2] === 1 ? '#3a4466' : '#56608a'; const q = Math.ceil(4 * s); c.fillRect(Math.round(ox + p[0] * s), Math.round(oy + p[1] * s), q, q); }); c.restore();
    T('?', ox + 540 * s, oy + 190 * s, Math.round(40 * s), '#aab4de', 'center', 4);
    T('Terres inconnues', ox + 545 * s, oy + 250 * s, Math.max(10, Math.round(11 * s)), '#c9d0ee', 'center', 3);
    // noms des royaumes
    Object.keys(REG).forEach(function (k) { const r = REG[k]; if (!WB.ROAD_LEVELS[k - 1]) return; T(r.name, ox + r.lx * s, oy + r.ly * s, Math.max(11, Math.round(12 * s)), r.col, 'center', 4); });
    // chemin : points carrés, dorés jusqu'à la zone atteinte
    const ci = cur.ri, step = 3;
    for (let i = 0; i < route.pts.length; i += step) {
      const p = route.pts[i], done = i <= ci, q = Math.max(2, Math.round(2.2 * s));
      c.fillStyle = 'rgba(30,20,10,.6)'; c.fillRect(Math.round(ox + p[0] * s - q / 2 + 1), Math.round(oy + p[1] * s - q / 2 + 1), q, q);
      c.fillStyle = done ? '#ffd84a' : '#f3ead0'; c.fillRect(Math.round(ox + p[0] * s - q / 2), Math.round(oy + p[1] * s - q / 2), q, q);
    }
    // jalons
    nodes.forEach(function (n) {
      const px = X(n), py = Y(n), st = state(n), r = Math.max(n.big ? 10 : 7, (n.big ? 6.5 : 4.5) * s), isCur = n === cur;
      const fill = st === 'done' ? '#ffd24a' : st === 'open' ? '#7be07b' : '#8c8f9e';
      if (isCur && st === 'open') { c.save(); c.globalAlpha = .45 + .35 * Math.sin(time * 5); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(Math.round(px - r - 4), Math.round(py - r - 4), Math.round(2 * r + 8), Math.round(2 * r + 8)); c.restore(); }
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(Math.round(px - r + 2), Math.round(py - r + 3), Math.round(2 * r), Math.round(2 * r));
      c.fillStyle = '#2a1d10'; c.fillRect(Math.round(px - r - 2), Math.round(py - r - 2), Math.round(2 * r + 4), Math.round(2 * r + 4));
      c.fillStyle = fill; c.fillRect(Math.round(px - r), Math.round(py - r), Math.round(2 * r), Math.round(2 * r));
      c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(Math.round(px - r), Math.round(py - r), Math.round(2 * r), 2);
      if (n.big) { c.fillStyle = '#2a1d10'; for (let q = -1; q <= 1; q++) c.fillRect(Math.round(px + q * r * .7 - 1.5), Math.round(py - r - 6), 3, 4); }
      if (st === 'locked') { c.fillStyle = '#2a1d10'; c.fillRect(Math.round(px - 3), Math.round(py - 1), 6, 5); c.fillRect(Math.round(px - 2), Math.round(py - 4), 1, 3); c.fillRect(Math.round(px + 1), Math.round(py - 4), 1, 3); c.fillRect(Math.round(px - 2), Math.round(py - 4), 4, 1); }
      else if (st === 'done') { c.fillStyle = '#3a2a10'; c.fillRect(Math.round(px - 4), Math.round(py), 2, 2); c.fillRect(Math.round(px - 2), Math.round(py + 2), 2, 2); c.fillRect(Math.round(px), Math.round(py), 2, 2); c.fillRect(Math.round(px + 2), Math.round(py - 2), 2, 2); c.fillRect(Math.round(px + 4), Math.round(py - 4), 2, 2); }
      else T(n.act ? n.act.replace(/^[az]/, '') : String(n.lvl), px, py + 4, n.big ? 13 : 11, '#1d3a1d', 'center', 0);
      U.button(px - Math.max(16, r + 6), py - Math.max(16, r + 6), Math.max(32, 2 * r + 12), Math.max(32, 2 * r + 12), { hidden: true, fn: function () {
        if (!n.L.ready) { U.showToast('Niveau ' + n.lvl + ' : pas encore disponible', '#8b342b'); return; }
        if (!WB.roadLevelOpen(n.lvl)) { U.showToast('Termine d\'abord le niveau ' + (n.lvl - 1), '#8b342b'); return; }
        if (st === 'locked') { U.showToast(n.L.acts && n.L.acts.find(a => a.id === n.act).playable === false ? 'Cette zone arrive bientôt' : 'Termine d\'abord la zone précédente', '#8b342b'); return; }
        U.roadLevel = n.lvl; U.go('roadlvl');
      } });
    });
    // flèche volante au-dessus de la zone atteinte
    { const px = X(cur), py = Y(cur), bob = Math.sin(time * 4) * 4, ay = py - 34 + bob, u = Math.max(3, Math.round(3.4 * s));
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(Math.round(px - 6 + Math.sin(time * 4) * 1), Math.round(py + 12), 12, 3);
      const rows = [[-1, 1], [-1, 1], [-1, 1], [-1, 1], [-3, 3], [-2, 2], [-1, 1]];   // hampe puis pointe vers le bas
      rows.forEach(function (rw, i) { const yy = Math.round(ay + (i - 7) * u * .8 + 8); c.fillStyle = '#2a1d10'; c.fillRect(Math.round(px + (rw[0] - 1) * u), yy - 1, Math.round((rw[1] - rw[0] + 3) * u), Math.round(u * .8) + 2); });
      rows.forEach(function (rw, i) { const yy = Math.round(ay + (i - 7) * u * .8 + 8); c.fillStyle = i < 4 ? '#ff9a2e' : '#ffd24a'; c.fillRect(Math.round(px + rw[0] * u), yy, Math.round((rw[1] - rw[0] + 1) * u), Math.round(u * .8)); });
      T(cur.name || '', px, py - 54 + bob, 11, '#fff7d0', 'center', 4); }
    c.restore();
    c.strokeStyle = '#3b2a15'; c.lineWidth = 3; c.strokeRect(x0 + 1.5, y0 + 1.5, w - 3, h - 3);
  };
})(window.WB);
