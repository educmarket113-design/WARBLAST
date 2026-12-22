'use strict';
// Vie propre des invocations : petites araignées rouges (l'araignée géante, les squelettes, golems, tourelles et clones ont déjà leurs PV).
// Dragon et requin de l'Invocation n'ont PAS de points de vie : ils font leur attaque puis repartent.
// Chacune devient une cible pour les adversaires (jamais pour son propre camp). Si elle meurt, ses attaques en cours s'annulent.
// Squelettes, chevalier, golems, tourelles, clones et araignée géante avaient déjà leurs points de vie : ils ne sont pas touchés ici.
// Valeurs de vie : PROVISOIRES, à valider par le propriétaire du jeu (voir SPECS_CAPACITES.md).
(function (WB) {
  const PI2 = Math.PI * 2;
  const HP = { mini: 45 };
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  // ---- proxy persistant par invocation : x, y, r, team, hp lus à la volée
  function proxy(kind, ent, hp, r, getPos, top) {
    return { kind: kind, ent: ent, hp: hp, maxhp: hp, r: r, flash: 0, slain: false, top: top, get x() { return getPos(ent)[0]; }, get y() { return getPos(ent)[1]; }, get team() { return ent.f ? ent.f.team : ent.team; }, get owner() { return ent.f || ent.owner; } };
  }
  const posMini = m => [m.x, m.y], posHead = e => [e.x, e.y - 10], posFin = e => e.fin ? [e.fin.x, e.fin.y] : [e.x, e.y], posC = e => [e.x, e.y];
  function miniOf(m) { return m._px || (m._px = proxy('mini', m, HP.mini, 15, posMini, 20)); }

  // liste des invocations touchables en ce moment
  WB.sumList = function (g) {
    const out = [];
    if (g.minis) for (const m of g.minis) if (m.life > 0 && !m._px_dead) out.push(miniOf(m));
    // dragon et requin : sans points de vie (décision du propriétaire, 21/12/2026) ; le golem est un combattant à part entière
    return out;
  };

  function slay(g, s, src) {
    if (s.slain) return; s.slain = true; const e = s.ent, x = s.x, y = s.y;
    if (s.kind === 'mini') { e.life = 0; e.queue = []; e._px_dead = true; g.fx('burst', x, y, { col: '#ff4a4a', n: 12, life: 0.5 }); g.fx('ring', x, y, { r: 26, col: '#ffb0b0', life: 0.35, w: 3 }); }
    else if (s.kind === 'dragon') {
      e.sink = true; e.sinkT = e.t; e.slain = true; if (g.inv) for (const c of g.inv) if (c.par === e) c.dead = true;                  // attaques de cette tête pas encore résolues : annulées
      g.fx('burst', x, y, { col: '#7a5a3a', n: 22, life: 0.8 }); g.fx('ring', x, y, { r: 70, col: '#d8c0a0', life: 0.45, w: 6 });
    } else { e.dead = true; g.fx('burst', x, y, { col: '#9fdcff', n: 18, life: 0.7 }); g.fx('ring', x, y, { r: 60, col: '#bfe9ff', life: 0.45, w: 5 }); }
    g.sfx('impact', 0.7); g.text(x, y - 30, 'Invocation détruite', '#ffe0b0', 13);
    if (src && src.kind === 'player') g.shake(2);
  }

  // un coup (zone, projectile, mêlée) : retourne vrai si une invocation ennemie a été touchée
  WB.sumHit = function (g, x, y, r, dmg, src) {
    if (!src) return false; let hit = false;
    for (const s of WB.sumList(g)) {
      if (s.slain || s.team === src.team) continue;
      if (dist(s.x, s.y, x, y) > r + s.r) continue;
      s.hp -= dmg; s.flash = 0.12; hit = true; g.fx('burst', s.x, s.y, { col: '#ffe0b0', n: 5, life: 0.3 });
      if (s.hp <= 0) slay(g, s, src);
    }
    return hit;
  };

  // les attaques créées par la tête d'un dragon portent un lien vers elle (pour les annuler si elle meurt)
  (function () {
    const INV = WB.INV; if (!INV || INV.__sum) return; INV.__sum = true; const add0 = INV.add; let cur = null;
    INV.add = function (g, e) {
      if (cur && !e.dr && !e.par) e.par = cur;
      if (e.dr && e.update) { const u = e.update; e.update = function (g2, e2, dt) { const prev = cur; cur = e2; try { return u(g2, e2, dt); } finally { cur = prev; } }; }
      return add0(g, e);
    };
  })();

  // barres de vie et éclat au coup, dessinés au-dessus de tout le reste
  const d0 = WB.drawHands, u0 = WB.updateHands;
  WB.updateHands = function (dt) { u0(dt); const g = WB.G; if (!g) return; for (const s of WB.sumList(g)) if (s.flash > 0) s.flash -= dt; };
  WB.drawHands = function (c, g, time) {
    d0(c, g, time);
    for (const s of WB.sumList(g)) {
      if (s.slain) continue; const k = Math.max(0, s.hp / s.maxhp); if (k >= 1 && !(s.flash > 0)) continue;
      const w = 30, x = s.x, y = s.y - s.top; c.save();
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - w / 2, y, w, 5); c.fillStyle = k > 0.5 ? '#7aff9a' : k > 0.25 ? '#ffd24a' : '#ff6a5a'; c.fillRect(x - w / 2 + 1, y + 1, (w - 2) * k, 3);
      if (s.flash > 0) { c.globalAlpha = s.flash / 0.12 * 0.7; c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(s.x, s.y, s.r, 0, PI2); c.stroke(); }
      c.restore();
    }
  };
})(window.WB);
