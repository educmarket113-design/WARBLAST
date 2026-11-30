'use strict';
// Événements d'arène du Road Game : barricades destructibles, caches secrètes, embuscades, rencontres d'élite, pylônes électriques.
// Tout est lié à la carte (W.pts) ; rien n'est obligatoire pour terminer un acte (aucun risque de blocage).
window.WB = window.WB || {};
(function (WB) {
  const TS = WB.TS, rnd = (a, b) => a + Math.random() * (b - a);
  const party = G => G.F.filter(f => f.team === 0 && f.alive && (f.kind === 'player' || f.kind === 'bot'));
  const near = (G, pt, r) => party(G).some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < r);

  WB.roadEvents = function (G, R, W) {
    const P = W.pts, evts = R.evts = [];
    for (const c of (P.crates || [])) WB.roadSpawn(G, 'crate', c[0] * TS + TS / 2, c[1] * TS + TS / 2, { noSpawn: true, group: 'crate' });
    for (const c of (P.caches || [])) R.objs.push({ type: 'chest', x: c.x, y: c.y, open: false, secret: true });
    (P.hazards || []).forEach((h, i) => R.objs.push({ type: 'hazard', x: h.x, y: h.y, r: h.r, ph: i * 1.9, tick: 0 }));
    const wave = (a, elite) => ({
      done: false,
      upd(G, R) {
        if (this.done || !near(G, a, a.r)) return;
        this.done = true; const extra = R.party > 2 ? 1 : 0, list = a.list.concat(extra ? [a.list[0]] : []);
        (elite ? a.at : a.from).forEach((t, i) => { if (i >= list.length) return; const p = W.nearFloor(t[0] * TS + TS / 2, t[1] * TS + TS / 2, 2); WB.roadSpawn(G, list[i], p.x, p.y, { group: elite ? 'elite' : 'amb', alert: true, elite: elite && i === 0 }); });
        if (extra) { const t = (elite ? a.at : a.from)[0], p = W.nearFloor(t[0] * TS + TS / 2 + 40, t[1] * TS + TS / 2, 2); WB.roadSpawn(G, list[list.length - 1], p.x, p.y, { group: elite ? 'elite' : 'amb', alert: true }); }
        R.banner = { txt: elite ? 'ÉLITE' : 'EMBUSCADE', sub: a.txt, t: 0, dur: 3 }; G.sfx('el_hcharge2', 0.7); G.shake(5);
      }
    });
    for (const a of (P.ambush || [])) evts.push(wave(a, false));
    for (const a of (P.elite || [])) evts.push(wave(a, true));
  };
  // chaque image : pylônes électriques (cycle 4,6 s : calme, avertissement, décharge de 1,2 s qui blesse l'équipe uniquement)
  WB.roadEvtUpdate = function (G, R, dt) {
    if (!R.evts) return;
    for (const e of R.evts) e.upd(G, R, dt);
    for (const o of R.objs) {
      if (o.type !== 'hazard') continue;
      const ph = (R.t + o.ph) % 4.6; o.tick -= dt;
      if (ph > 3.4 && o.tick <= 0) {
        o.tick = 0.4;
        for (const p of party(G)) if (Math.hypot(p.x - o.x, p.y - o.y) < o.r + p.r * 0.4 && !(p.st.invuln > 0)) { G.damage(p, 9, null, 'hazard'); G.status(p, 'slow', 0.5); G.fx('burst', p.x, p.y, { col: '#bfe9ff', n: 8, life: 0.4 }); G.sfx('el_zap', 0.3); }
      }
    }
  };
})(window.WB);
