'use strict';
// Personnages « particuliers » : mini-boss, gardiens et boss suprêmes débloqués dans le Road Game.
// Ils se jouent dans tous les modes (mêmes règles de jeu), avec leurs propres capacités fixes :
// 3 pour un mini-boss ou un gardien, 5 pour un boss suprême. Ils ne ramassent pas de capacités sur la carte.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2;
  WB.SPECIALS = [
    { id: 'gardien', name: 'Le Gardien des Tempêtes', tier: 'mini', level: 1, hint: 'Vaincre le mini-boss du niveau 1', caps: [['dash', 3], ['bolt', 3], ['shield', 2]] },
    { id: 'seigneur', name: 'Le Seigneur de la Foudre', tier: 'boss', level: 1, hint: 'Vaincre le boss du niveau 1', caps: [['bolt', 4], ['tp', 3], ['dash', 3], ['shield', 3], ['wall', 3]] },
    { id: 'blizzard', name: 'Le Gardien du Blizzard', tier: 'mini', level: 2, hint: 'Niveau 2, zone 2 : libérer le Gardien', caps: [['ice', 3], ['tp', 2], ['jump', 3]] },
    { id: 'zero', name: 'Le Dieu du Zéro Éternel', tier: 'boss', level: 2, hint: 'Niveau 2 : boss suprême (pas encore jouable)', caps: [['ice', 5], ['wall', 3], ['shield', 3], ['cancel', 3], ['dash', 3]], later: true }
  ];
  WB.TIER_NAME = { mini: 'Mini-boss / gardien : 3 capacités', boss: 'Boss suprême : 5 capacités' };
  WB.specialDef = id => WB.SPECIALS.find(s => s.id === id) || null;
  WB.specialOwned = function (id) { try { const r = WB.roadSave(); return !!(r && r.unlocked && r.unlocked[id]); } catch (e) { return false; } };
  // donne au combattant ses capacités propres : cases fixes, jamais remplacées par des ramassages
  WB.applySpecial = function (f, id) {
    const d = WB.specialDef(id); if (!d) return;
    f.special = id; f.fixed = d.caps.map(c => c.slice()); f.slots = new Array(d.caps.length).fill(null);
    f.fixed.forEach((s, i) => { f.slots[i] = WB.newAbility(s[0], s[1]); });
  };
  // dessin : le corps du boss (même modèle que dans le Road Game) à la taille d'un joueur
  WB.drawSpecial = function (c, spec, x, y, s, o) {
    const B = WB.ROAD_BODY && WB.ROAD_BODY[spec.special]; if (!B) return false;
    o = o || {}; const fx = o.fx || 0, dir = fx >= 0 ? 1 : -1, t = o.t || 0;
    c.save(); c.translate(x, y - 2 * s); if (o.alpha != null) c.globalAlpha = o.alpha; const k = 0.62 * s; c.scale(k, k);
    B(c, { dir: dir, st: o.cast ? 'a1' : 'idle', anim: o.cast ? 0.8 : 0, walk: o.walk || 0, t: t, hurt: !!o.hurt, dead: !!o.dead, moving: !!o.moving, act: o.cast ? 0.5 : 0, glow: o.cast ? 0.6 : 0, charging: false, stunned: false, cwind: false, hpr: 1 });
    c.restore(); return true;
  };
})(window.WB);
