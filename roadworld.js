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
    const i = L.acts.findIndex(a => a.id === id); if (i < 0 || L.acts[i].playable === false) return false; return i === 0 || !!d.done[n + '.' + L.acts[i - 1].id];
  };
  const REGION = {   // décor de chaque royaume
    1: { name: 'Royaume de la Foudre', c0: '#3b2a7a', c1: '#7b5be0', deco: 'storm' },
    2: { name: 'Royaume des Glaces', c0: '#1d4f86', c1: '#8fd2ff', deco: 'ice' }
  };
  const FOG = { name: 'Terres inconnues', c0: '#20243c', c1: '#3a4066', deco: 'fog' };
  let nodes = null, scroll = 0, target = 0, drag = null, lastScreenT = -1;
  function build() {
    nodes = []; WB.ROAD_LEVELS.forEach(function (L) {
      if (L.acts) L.acts.forEach(function (a, i) { nodes.push({ lvl: L.n, act: a.id, name: a.sub, big: i === L.acts.length - 1, bossId: i === L.acts.length - 1 ? L.bossId : null, L: L }); });
      else nodes.push({ lvl: L.n, act: null, name: L.name, big: true, bossId: L.bossId || null, L: L });
    });
    nodes.forEach(function (n, i) { n.x = 80 + i * 118; n.y = 0.5 + 0.30 * Math.sin(i * 0.78 + 0.6) * (i % 2 ? 1 : 0.85); });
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
  WB.drawWorldMap = function (T, time, x0, y0, w, h, d) {
    const c = U.ctx; if (!nodes) build();
    const cur = nodes.find(n => state(n) === 'open') || nodes[nodes.length - 1], total = nodes.length * 118 + 120;
    if (U.t < 0.05 || lastScreenT > U.t) target = scroll = Math.max(0, Math.min(total - w, cur.x - w / 2)); lastScreenT = U.t;
    target = Math.max(0, Math.min(total - w, target)); if (!drag) scroll += (target - scroll) * 0.18; const sx = scroll;
    U.mapRect = { x: x0, y: y0, w: w, h: h };
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    const sky = c.createLinearGradient(0, y0, 0, y0 + h); sky.addColorStop(0, '#141a3a'); sky.addColorStop(1, '#0b0f26'); c.fillStyle = sky; c.fillRect(x0, y0, w, h);
    const px = n => x0 + n.x - sx, py = n => y0 + 46 + n.y * (h - 120);
    // royaumes : bandes de décor
    const lv = {}; nodes.forEach(n => { (lv[n.lvl] = lv[n.lvl] || []).push(n); });
    Object.keys(lv).forEach(function (k) {
      const ns = lv[k], a = ns[0].x - 70, b = ns[ns.length - 1].x + 70, rg = REGION[k] || FOG, xa = x0 + a - sx, xb = x0 + b - sx; if (xb < x0 || xa > x0 + w) return;
      const g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, rg.c0); g.addColorStop(1, rg.c1); c.globalAlpha = rg.deco === 'fog' ? 0.55 : 0.8; c.fillStyle = g; c.fillRect(xa, y0, xb - xa, h); c.globalAlpha = 1;
      for (let i = 0; i < Math.floor((xb - xa) / 44); i++) { const bx = xa + 20 + i * 44 + (i * 37 % 17), by = y0 + 18 + ((i * 53) % (h - 40));
        c.save(); c.globalAlpha = 0.5; if (rg.deco === 'storm') { c.fillStyle = '#c9b8ff'; c.beginPath(); c.arc(bx, by, 14, 0, PI2); c.arc(bx + 14, by + 2, 11, 0, PI2); c.arc(bx - 13, by + 3, 10, 0, PI2); c.fill(); if (i % 5 === 0) { c.strokeStyle = '#fff6a8'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx, by + 12); c.lineTo(bx - 6, by + 28); c.lineTo(bx + 3, by + 28); c.lineTo(bx - 4, by + 44); c.stroke(); } }
        else if (rg.deco === 'ice') { c.fillStyle = '#eafaff'; c.beginPath(); c.moveTo(bx, by - 14); c.lineTo(bx + 8, by + 8); c.lineTo(bx - 8, by + 8); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx - 20, by - 4); c.lineTo(bx - 12, by - 4); c.moveTo(bx - 16, by - 8); c.lineTo(bx - 16, by); c.stroke(); }
        else { c.fillStyle = '#6a72a8'; c.beginPath(); c.ellipse(bx, by, 30, 10, 0, 0, PI2); c.fill(); }
        c.restore(); }
      T(rg.name, (xa + xb) / 2, y0 + 16, 14, '#fff', 'center', 4);
    });
    // chemin
    const pts = nodes.map(n => ({ x: px(n), y: py(n) }));
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], done = state(nodes[i - 1]) === 'done'; if (b.x < x0 - 130 || a.x > x0 + w + 130) continue;
      c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 14; c.beginPath(); c.moveTo(a.x, a.y + 3); c.quadraticCurveTo((a.x + b.x) / 2, a.y + 40 * (i % 2 ? 1 : -1), b.x, b.y + 3); c.stroke();
      c.strokeStyle = done ? '#ffd24a' : '#8d94bd'; c.lineWidth = done ? 9 : 7; if (!done) c.setLineDash([2, 13]); c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + b.x) / 2, a.y + 40 * (i % 2 ? 1 : -1), b.x, b.y); c.stroke(); c.restore();
    }
    // étapes
    nodes.forEach(function (n, i) {
      const X = px(n), Y = py(n); if (X < x0 - 40 || X > x0 + w + 40) return; const st = state(n), r = n.big ? 30 : 21, isCur = n === cur && st === 'open';
      const col = st === 'done' ? ['#ffe27a', '#d89a1a'] : st === 'open' ? ['#7dffb0', '#1f9a58'] : ['#7a809c', '#3e4360'];
      if (isCur) { c.save(); c.globalAlpha = 0.5 + 0.4 * Math.sin(time * 5); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(X, Y, r + 8 + Math.sin(time * 5) * 3, 0, PI2); c.stroke(); c.restore(); }
      c.save(); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(X, Y + r * 0.9, r * 0.95, r * 0.4, 0, 0, PI2); c.fill();
      const g = c.createLinearGradient(0, Y - r, 0, Y + r); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); c.fillStyle = g; c.strokeStyle = '#10142c'; c.lineWidth = 3.4; c.beginPath(); c.arc(X, Y, r, 0, PI2); c.fill(); c.stroke();
      if (n.big) { c.fillStyle = st === 'locked' ? '#565b78' : '#fff3b0'; c.strokeStyle = '#10142c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X - 15, Y - r - 2); c.lineTo(X - 10, Y - r - 16); c.lineTo(X - 4, Y - r - 6); c.lineTo(X, Y - r - 18); c.lineTo(X + 4, Y - r - 6); c.lineTo(X + 10, Y - r - 16); c.lineTo(X + 15, Y - r - 2); c.closePath(); c.fill(); c.stroke(); }
      c.restore();
      if (n.bossId && WB.drawBossSprite) WB.drawBossSprite(c, n.bossId, X, Y, n.big ? 40 : 30, !WB.roadLevelDone(n.lvl));
      else if (st === 'locked') { c.save(); c.fillStyle = '#d9dcec'; c.strokeStyle = '#10142c'; c.lineWidth = 2; c.beginPath(); c.rect(X - 7, Y - 2, 14, 11); c.fill(); c.stroke(); c.beginPath(); c.arc(X, Y - 2, 5, Math.PI, 0); c.stroke(); c.restore(); }
      else if (st === 'done') { c.save(); c.strokeStyle = '#10142c'; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - 8, Y); c.lineTo(X - 2, Y + 7); c.lineTo(X + 9, Y - 7); c.stroke(); c.restore(); }
      else T(n.act ? n.act.toUpperCase() : String(n.lvl), X, Y + 1, n.big ? 18 : 14, '#10142c', 'center', 0);
      T(n.lvl <= 2 || n.big ? 'Niv. ' + n.lvl + (n.act && !n.big ? ' · ' + n.act : '') : '', X, Y + r + 14, 11, '#fff', 'center', 3);
      if (n.lvl <= 2) T(n.name.length > 22 ? n.name.slice(0, 21) + '…' : n.name, X, Y + r + 28, 10, '#cfe0ff', 'center', 3);
      U.button(X - r, Y - r, r * 2, r * 2, { hidden: true, fn: function () {
        if (!n.L.ready) { U.showToast('Niveau ' + n.lvl + ' : pas encore disponible', '#ffb0b0'); return; }
        if (!WB.roadLevelOpen(n.lvl)) { U.showToast('Termine d\'abord le niveau ' + (n.lvl - 1), '#ffb0b0'); return; }
        if (st === 'locked') { U.showToast(n.L.acts && n.L.acts.find(a => a.id === n.act).playable === false ? 'Cette zone arrive bientôt' : 'Termine d\'abord la zone précédente', '#ffb0b0'); return; }
        U.roadLevel = n.lvl; U.go('roadlvl'); } });
    });
    // héros sur l'étape en cours
    { const X = px(cur), Y = py(cur) - (cur.big ? 70 : 58) + Math.sin(time * 4) * 4; if (X > x0 - 30 && X < x0 + w + 30) { try { WB.drawBlob(c, U.save.spec, X, Y, 0.9, { t: time, moving: false, fx: 1, fy: 0 }); } catch (e) {} T('Ici', X, Y - 34, 12, '#ffe9a8', 'center', 3); } }
    c.restore();
    // flèches de défilement
    U.button(x0 + 6, y0 + h / 2 - 22, 36, 44, { label: '<', style: 'dark', size: 22, fn: function () { target -= w * 0.6; } });
    U.button(x0 + w - 42, y0 + h / 2 - 22, 36, 44, { label: '>', style: 'dark', size: 22, fn: function () { target += w * 0.6; } });
    T('Fais glisser la carte pour explorer', x0 + w / 2, y0 + h - 12, 11, '#9aa0b8', 'center', 2);
  };
})(window.WB);
