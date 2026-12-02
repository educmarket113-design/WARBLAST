'use strict';
// Cœurs et maxi-cœurs. Toutes les valeurs sont dans WB.HEARTS (modifiables) : ce sont des valeurs provisoires à valider.
//  - sbire tué : cœur (30 %, règle existante) et maxi-cœur (rare)
//  - boss / mini-boss / gardien : un cœur à chaque palier de vie perdue, un maxi-cœur tous les `maxiEvery` paliers
window.WB = window.WB || {};
(function (WB) {
  const H = WB.HEARTS = {
    heal: 100,                 // soin d'un cœur (valeur existante)
    maxiHealPct: 0.5,          // soin d'un maxi-cœur, en part de la vie maximale
    sbire: { heart: 0.3, maxi: 0.05 },
    tiers: {
      boss: { step: 0.2, maxiEvery: 2 },   // un cœur tous les 20 % de vie perdue, maxi-cœur tous les 2 paliers
      mini: { step: 0.25, maxiEvery: 2 }   // mini-boss et gardiens
    }
  };
  const BOSS_ROAD = { seigneur: 1, zero: 1 }, MINI_ROAD = { gardien: 1, blizzard: 1 };
  WB.heartTier = function (t) {
    if (!t) return null; if (t.kind === 'boss') return 'boss';
    const c = t.road && t.road.cls; if (c && BOSS_ROAD[c]) return 'boss'; if (c && MINI_ROAD[c]) return 'mini'; return null;
  };
  WB.heartsOnDamage = function (G, t) {
    const tier = WB.heartTier(t); if (!tier || !(t.maxhp > 0)) return;
    const cfg = H.tiers[tier], steps = Math.min(Math.floor(1 / cfg.step) - 1 + 1, Math.floor(Math.max(0, t.maxhp - t.hp) / t.maxhp / cfg.step + 1e-9));
    const h = t.hrt || (t.hrt = { n: 0 });
    if (steps < h.n) h.n = steps;                       // la cible s'est soignée : les paliers se réarment
    let k = 0;
    while (h.n < steps && k++ < 3) {
      h.n++; const maxi = h.n % cfg.maxiEvery === 0, a = Math.random() * Math.PI * 2;
      G.addPickup({ kind: maxi ? 'maxheart' : 'heart', x: t.x + Math.cos(a) * 70, y: t.y + Math.sin(a) * 70, noPick: G.t + 0.5 });
      G.fx('ring', t.x, t.y, { r: 60, col: maxi ? '#ffd24a' : '#ff6a8a', life: 0.4, w: 5 });
    }
  };
  WB.heartsOnKill = function (G, t) {
    if (t.kind === 'boss' || WB.heartTier(t)) return;
    if (t.kind === 'minion' || (t.team === 'S')) { if (Math.random() < H.sbire.maxi) G.addPickup({ kind: 'maxheart', x: t.x - 20, y: t.y + 12, noPick: G.t + 0.5 }); }
  };
  WB.heartHeal = (f, kind) => kind === 'maxheart' ? Math.round(f.maxhp * H.maxiHealPct) : H.heal;
})(window.WB);
