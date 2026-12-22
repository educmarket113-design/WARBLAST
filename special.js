'use strict';
// Personnages « particuliers » : mini-boss, gardiens et boss suprêmes débloqués dans le Road Game.
// Ils se jouent dans tous les modes (mêmes règles de jeu), avec leurs propres capacités fixes :
// 3 pour un mini-boss ou un gardien, 5 pour un boss suprême. Ils ne ramassent pas de capacités sur la carte.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2;
  WB.SPECIALS = [
    // Les trois gardiens alliés du chapitre 2 sont regroupés sur la première page.
    // Statistiques exprimées sur une base de conception : 1 point de PV = 3 PV en jeu.
    // Les valeurs sont individuelles et progressent du niveau 1 au niveau 10.
    { id: 'blizzard', name: 'Le Gardien du Blizzard', tier: 'guardian', element: 'ice', weakness: 'fire', level: 2, hint: 'Terminer le niveau 2 pour débloquer le Gardien du Blizzard', excl: ['orbes_p', 'prison_c', 'tempete'], caps: [], hpBase: 280, resistance: 0.29, dmgMul: 2.35, size: 1.5, sprite: 'maitre', auraRange: 460 },
    { id: 'guerrierg', name: 'Le Gardien du Givre', tier: 'guardian', element: 'ice', weakness: 'fire', level: 2, hint: 'Terminer le niveau 2 pour débloquer le Gardien du Givre', excl: ['cryo', 'prison_glacier', 'miroirs_givre'], caps: [], hpBase: 275, resistance: 0.27, dmgMul: 2.30, size: 1.5, sprite: 'guerrier', auraRange: 440 },
    { id: 'colosse', name: 'Le Gardien du Froid Absolu', tier: 'guardian', element: 'ice', weakness: 'fire', level: 2, hint: 'Terminer le niveau 2 pour débloquer le Gardien du Froid Absolu', excl: ['armure', 'eruption', 'avalanche'], caps: [], hpBase: 280, resistance: 0.28, dmgMul: 2.35, size: 1.5, sprite: 'colosse', auraRange: 440 },
    { id: 'gardien', name: 'Le Gardien des Tempêtes', tier: 'mini', element: 'lightning', weakness: 'ice', level: 1, hint: 'Vaincre le mini-boss du niveau 1', excl: ['griffes', 'prison', 'charge'], caps: [], hpBase: 310, resistance: 0.32, dmgMul: 2.25, size: 1.75, auraRange: 420, sprite: 'gardien1', preview: true },
    { id: 'seigneur', name: "Le Seigneur de la Foudre", tier: 'boss', element: 'lightning', weakness: 'ice', level: 1, hint: 'Vaincre le boss du niveau 1', excl: ['jugement', 'fouet', 'orbes', 'absorption', 'cataclysme'], caps: [], hpBase: 450, resistance: 0.42, dmgMul: 2.8, size: 2.5, auraRange: 520, sprite: 'seigneur1', preview: true },
    { id: 'souverain', name: 'Le Commandant des armées glacées', tier: 'mini', element: 'ice', weakness: 'fire', level: 2, hint: 'Niveau 2, zone 6 : vaincre le Commandant des armées glacées', excl: ['epee0', 'cercle0', 'glacier0'], caps: [], hpBase: 330, resistance: 0.34, dmgMul: 2.5, size: 1.75, sprite: 'souverain', auraRange: 480 },
    { id: 'zero', name: 'Le Dieu du Zéro Éternel', tier: 'boss', element: 'ice', weakness: 'fire', level: 2, hint: 'Accepter le pouvoir du Dieu du Zéro après l’épreuve finale du chapitre 2', excl: ['rayon0', 'prisons0', 'meteores0', 'colere0', 'cata0'], caps: [], hpBase: 480, resistance: 0.44, dmgMul: 3.0, size: 2.5, sprite: 'boss', auraRange: 560 },
    { id: 'roi_abysses', name: 'Le Roi des Abysses', tier: 'boss', element: 'water', weakness: 'lightning', level: 3, hint: 'Terminer le niveau 3, puis acheter le Roi des Abysses dans la Collection', excl: ['cimeterre0', 'orbe0', 'colonnes0', 'spectres0', 'maree0'], caps: [], hpBase: 470, resistance: 0.43, dmgMul: 2.9, size: 2.5, sprite: 'roi_ab', auraRange: 560 }
  ];
  // progression : le niveau du profil renforce le particulier (valeurs provisoires, modifiables). La vie grandit déjà avec le niveau (base 300 + 30 par niveau).
  WB.SPEC_LEVEL = { dmgPerLevel: 0.04, rechPerLevel: 0.04, minRech: 0.6 };
  // niveau propre à chaque particulier (décision du propriétaire, 22/12/2026) : un gardien démarre au niveau 2, un mini-boss au 4, un boss (choisi ou acheté) au 5, puis tous évoluent jusqu'au niveau 10
  WB.SPEC_START = { guardian: 2, mini: 4, boss: 5 };
  WB.specProg = function (save, id) {
    save.specLv = save.specLv || {}; let r = save.specLv[id];
    if (!r) { const d = WB.specialDef(id); r = save.specLv[id] = { lv: (d && WB.SPEC_START[d.tier]) || 1, kills: 0 }; }
    return r;
  };
  WB.specLevelDmg = lv => 1 + WB.SPEC_LEVEL.dmgPerLevel * ((lv || 1) - 1);
  WB.specLevelRech = lv => Math.max(WB.SPEC_LEVEL.minRech, 1 - WB.SPEC_LEVEL.rechPerLevel * ((lv || 1) - 1));
  WB.TIER_NAME = { guardian: 'Gardien : 3 capacités', mini: 'Mini-boss : 3 capacités', boss: 'Boss suprême : 5 capacités' };
  WB.specCapNames = d => d.excl ? d.excl.map(WB.exName) : d.caps.map(c => WB.ABIL[c[0]].name);
  WB.specCapCount = d => d.excl ? d.excl.length : d.caps.length;
  WB.specialDef = id => WB.SPECIALS.find(s => s.id === id) || null;
  WB.specialOwned = function (id) {
    try {
      const r = WB.roadSave(), d = WB.SPECIALS.find(x => x.id === id);
      if (!d) return false;
      // Les trois gardiens alliés sont acquis à la fin du chapitre 2.
      // Répare aussi les anciennes sauvegardes où le chapitre est terminé mais où un
      // indicateur individuel de déblocage n'a pas été enregistré.
      const guardianAllies = ['blizzard', 'guerrierg', 'colosse'];
      const chapter2 = ['blizzard', 'guerrierg', 'colosse', 'souverain'];
      const chapter2Done = !!(r && r.done && r.done['2.z6']);
      if (guardianAllies.includes(id) && chapter2Done) {
        let repaired = false;
        for (const ally of guardianAllies) if (!r.unlocked[ally]) { r.unlocked[ally] = 1; repaired = true; }
        if (repaired && WB.ui && WB.ui.commit) WB.ui.commit();
        return true;
      }
      // Répare les sauvegardes où l'acte est gagné mais l'indicateur individuel manque (le Commandant est vaincu dans la zone 6)
      if (id === 'souverain' && chapter2Done) { if (!r.unlocked.souverain) { r.unlocked.souverain = 1; if (WB.ui && WB.ui.commit) WB.ui.commit(); } return true; }
      if (chapter2.includes(id)) return !!(chapter2Done && r.unlocked && r.unlocked[id]);
      // Le Dieu du Zéro n'est jouable que si le joueur accepte explicitement son pouvoir.
      if (id === 'zero') return !!(r && r.godChoice === 'accepted' && r.unlocked && r.unlocked.zero && ((r.freeBossChoice === 'zero' && r.freeUsed) || (r.purchasedBosses && r.purchasedBosses.zero) || r.zeroLegacy));
      if (id === 'roi_abysses') return !!(r && r.unlocked && r.unlocked.roi_abysses && ((r.freeBossChoice === 'roi_abysses' && r.freeUsed) || (r.purchasedBosses && r.purchasedBosses.roi_abysses)));
      if (id === 'seigneur') return !!(r && r.unlocked && r.unlocked.seigneur && ((r.freeBossChoice === 'seigneur' && r.freeUsed) || (r.purchasedBosses && r.purchasedBosses.seigneur)));
      return !!(r && r.unlocked && r.unlocked[id]);
    } catch (e) { return false; }
  };
  // donne au combattant ses capacités propres : cases fixes, jamais remplacées par des ramassages
  WB.applySpecial = function (f, id) {
    const d = WB.specialDef(id); if (!d) return;
    f.special = id; f.specialElement = d.element || null; f.specialWeakness = d.weakness || null;
    f.fixed = d.caps.map(c => c.slice()); f.slots = new Array(d.caps.length).fill(null);
    f.fixed.forEach((s, i) => { f.slots[i] = WB.newAbility(s[0], s[1]); });
    if (d.excl) WB.exInit(f, d.excl);
    // Niveau propre au particulier (f.level), base de puissance propre à la catégorie et à chaque personnage.
    // Conversion de la base de conception en PV du moteur : x3. Progression de +30 PV par niveau.
    f.maxhp = Math.round((d.hpBase || (d.tier === 'boss' ? 250 : d.tier === 'mini' ? 200 : 160)) * 3 + 30 * ((f.level || 1) - 1));
    f.hp = f.maxhp;
    f.dmgMul = d.dmgMul * WB.specLevelDmg(f.level);
    f.specialAuraRange = d.auraRange || (d.tier === 'boss' ? 520 : d.tier === 'mini' ? 460 : 420);
    f.scale = d.size; f.r = Math.round(22 * (1 + (d.size - 1) * 0.6));
    if (WB.resInit) WB.resInit(f, d.tier, d.element, d.weakness, d.resistance);
  };
  // Types élémentaires des capacités déjà présentes dans le moteur.
  // Les capacités non élémentaires ne reçoivent aucun bonus ou malus élémentaire.
  WB.ABILITY_ELEMENT = { ice: 'ice', fire: 'fire', bolt: 'lightning', hole: 'void', cryo: 'ice', prison_glacier: 'ice', miroirs_givre: 'ice', orbes_p: 'ice', prison_c: 'ice', tempete: 'ice', epee0: 'ice', cercle0: 'ice', glacier0: 'ice', rayon0: 'ice', prisons0: 'ice', meteores0: 'ice', colere0: 'ice', cata0: 'ice', armure: 'ice', eruption: 'ice', avalanche: 'ice' };
  WB.specialDefForFighter = function (f) {
    if (!f) return null;
    const id = f.special || (f.road && f.road.cls);
    // Les classes ennemies du Road Game correspondent aux mêmes particuliers jouables.
    const aliases = { givre: 'guerrierg', froid: 'colosse', commandant: 'souverain' };
    return WB.specialDef(aliases[id] || id) || null;
  };
  WB.specialDamageMultiplier = function (target, abilityId) {
    const d = WB.specialDefForFighter(target);
    if (!d) return 1;
    const el = WB.ABILITY_ELEMENT[abilityId] || (WB.ABIL && WB.ABIL[abilityId] && WB.ABIL[abilityId].element);
    if (!el) return 1;
    if (el === d.element) return 0.10;
    if (d.weakness && el === d.weakness) return d.tier === 'boss' ? 1.25 : d.tier === 'mini' ? 1.40 : 1.50;
    return 1;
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
