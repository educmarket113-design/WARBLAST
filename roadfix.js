'use strict';
// Correctifs transversaux du Road Game.
// Ce module est chargé après toutes les définitions de missions afin que chaque zone
// puisse recevoir le compagnon recruté, quel que soit l'ordre historique des scripts.
window.WB = window.WB || {};
(function (WB) {
  const maps = ['marches', 'foret', 'iskarya', 'lac', 'jardin', 'citadelle', 'abysses'];
  for (const map of maps) {
    const original = WB.ROAD_ACTS[map];
    if (typeof original !== 'function') continue;
    WB.ROAD_ACTS[map] = function (G, R, W) {
      const steps = original.apply(this, arguments);
      if (WB.roadCompSpawn && !(R.comp && R.comp.alive)) WB.roadCompSpawn(G, R, W);
      return steps;
    };
  }
})(window.WB);
