'use strict';
// Personnages « particuliers » : mini-boss, gardiens et boss suprêmes débloqués dans le Road Game.
// Ils se jouent dans tous les modes (mêmes règles de jeu), avec leurs propres capacités fixes :
// 3 pour un mini-boss ou un gardien, 5 pour un boss suprême. Ils ne ramassent pas de capacités sur la carte.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2;
  WB.SPECIALS = [
    { id: 'gardien', name: 'Le Destructeur de Foudre', tier: 'mini', level: 1, hint: 'Vaincre le mini-boss du niveau 1', excl: ['griffes', 'prison', 'charge'], caps: [], hpMul: 1.8, dmgMul: 1.25, size: 1.3 },
    { id: 'seigneur', name: "Le Souverain de l'Orage", tier: 'boss', level: 1, hint: 'Vaincre le boss du niveau 1', excl: ['jugement', 'fouet', 'orbes', 'absorption', 'cataclysme'], caps: [], hpMul: 3.0, dmgMul: 1.5, size: 1.45 },
    { id: 'colosse', name: 'Le Colosse des Glaciers', tier: 'mini', level: 2, hint: 'Gardien du niveau 2 (zone 5 pas encore jouable : débloqué en avant-première)', excl: ['armure', 'eruption', 'avalanche'], caps: [], hpMul: 2.5, dmgMul: 1.3, size: 1.5, sprite: 'colosse', preview: true },
    { id: 'guerrierg', name: 'Le Guerrier du Givre', tier: 'mini', level: 2, hint: 'Gardien du niveau 2 (zone 4 pas encore jouable : débloqué en avant-première)', excl: ['cryo', 'lances', 'blizzcharge'], caps: [], hpMul: 2.2, dmgMul: 1.25, size: 1.5, sprite: 'guerrier', preview: true },
    { id: 'blizzard', name: 'Le Maître des Tempêtes Polaires', tier: 'mini', level: 2, hint: 'Niveau 2, zone 2 : libérer le Gardien (débloqué en avant-première)', excl: ['orbes_p', 'prison_c', 'tempete'], caps: [], hpMul: 2.1, dmgMul: 1.3, size: 1.5, sprite: 'maitre', preview: true },
    { id: 'souverain', name: 'Le Souverain des Profondeurs Gelées', tier: 'mini', level: 2, hint: 'Mini-boss du niveau 2 (débloqué en avant-première)', excl: ['epee0', 'cercle0', 'glacier0'], caps: [], hpMul: 2.6, dmgMul: 1.4, size: 1.75, sprite: 'souverain', preview: true },
    { id: 'zero', name: 'Le Maître Absolu du Royaume des Glaces', tier: 'boss', level: 2, hint: 'Niveau 2 : boss suprême (débloqué en avant-première)', excl: ['rayon0', 'prisons0', 'meteores0', 'colere0', 'cata0'], caps: [], hpMul: 3.6, dmgMul: 1.6, size: 2.5, sprite: 'boss', preview: true }
  ];
  // progression : le niveau du profil renforce le particulier (valeurs provisoires, modifiables). La vie grandit déjà avec le niveau (base 300 + 30 par niveau).
  WB.SPEC_LEVEL = { dmgPerLevel: 0.04, rechPerLevel: 0.04, minRech: 0.6 };
  WB.specLevelDmg = lv => 1 + WB.SPEC_LEVEL.dmgPerLevel * ((lv || 1) - 1);
  WB.specLevelRech = lv => Math.max(WB.SPEC_LEVEL.minRech, 1 - WB.SPEC_LEVEL.rechPerLevel * ((lv || 1) - 1));
  WB.TIER_NAME = { mini: 'Mini-boss / gardien : 3 capacités', boss: 'Boss suprême : 5 capacités' };
  WB.specCapNames = d => d.excl ? d.excl.map(WB.exName) : d.caps.map(c => WB.ABIL[c[0]].name);
  WB.specCapCount = d => d.excl ? d.excl.length : d.caps.length;
  WB.specialDef = id => WB.SPECIALS.find(s => s.id === id) || null;
  WB.specialOwned = function (id) { try { const r = WB.roadSave(); const d = WB.SPECIALS.find(x => x.id === id); return !!(d && d.preview) || !!(r && r.unlocked && r.unlocked[id]); } catch (e) { return false; } };
  // donne au combattant ses capacités propres : cases fixes, jamais remplacées par des ramassages
  WB.applySpecial = function (f, id) {
    const d = WB.specialDef(id); if (!d) return;
    f.special = id; f.fixed = d.caps.map(c => c.slice()); f.slots = new Array(d.caps.length).fill(null);
    f.fixed.forEach((s, i) => { f.slots[i] = WB.newAbility(s[0], s[1]); });
    if (d.excl) WB.exInit(f, d.excl);   // capacités exclusives : rangée propre, recharge propre
    // plus résistants, plus puissants et visiblement plus grands qu'un personnage ordinaire (valeurs propres à chacun, à valider)
    f.maxhp = Math.round(f.maxhp * d.hpMul); f.hp = f.maxhp; f.dmgMul = d.dmgMul * WB.specLevelDmg(f.level); f.scale = d.size; f.r = Math.round(22 * (1 + (d.size - 1) * 0.6));
  };
  // dessin : le corps du boss (même modèle que dans le Road Game) à la taille d'un joueur
  WB.drawSpecial = function (c, spec, x, y, s, o) {
    const dd = WB.specialDef(spec.special); if (dd && dd.sprite === 'colosse') return WB.drawColosse(c, x, y, s, o || {}); if (dd && dd.sprite && WB.drawGarde) return WB.drawGarde(c, x, y, s, o || {}, dd.sprite);
    const B = WB.ROAD_BODY && WB.ROAD_BODY[spec.special]; if (!B) return false;
    o = o || {}; const fx = o.fx || 0, dir = fx >= 0 ? 1 : -1, t = o.t || 0;
    c.save(); c.translate(x, y - 2 * s); if (o.alpha != null) c.globalAlpha = o.alpha; const k = 0.62 * s; c.scale(k, k);   // s inclut déjà la taille distinctive du combattant
    B(c, { dir: dir, st: o.cast ? 'a1' : 'idle', anim: o.cast ? 0.8 : 0, walk: o.walk || 0, t: t, hurt: !!o.hurt, dead: !!o.dead, moving: !!o.moving, act: o.cast ? 0.5 : 0, glow: o.cast ? 0.6 : 0, charging: false, stunned: false, cwind: false, hpr: 1 });
    c.restore(); return true;
  };
})(window.WB);
