'use strict';
// Évolutions des pouvoirs : ce qui s'ajoute à chaque niveau (2 à 5) en plus du pouvoir de base.
(function (WB) {
  const A = WB.ABIL, G = () => WB.G;
  function wrap(id, fn) { const d = A[id], base = d.cast; d.cast = function (f, ab, aim) { const pre = fn.pre ? fn.pre(f, ab, aim) : null; const r = base.call(this, f, ab, aim); if (r !== false) fn.post(f, ab, aim, r, pre); return r; }; }
  function wrapPost(id, post, pre) { wrap(id, { pre: pre, post: post }); }

  // habillage visuel commun : plus le niveau est haut, plus le lancer est spectaculaire
  WB.evoFx = function (f, ab) {
    const g = G(), L = ab.lvl, d = A[ab.id]; if (!g || !d || L < 2) return;
    g.fx('ring', f.x, f.y, { r: 30 + 9 * L, col: d.col, life: 0.4, w: 2 + L });
    if (L >= 3) g.fx('burst', f.x, f.y, { col: d.col, n: 5 * L, life: 0.5 });
    if (L >= 4) g.later(0.12, function () { g.fx('ring', f.x, f.y, { r: 60 + 12 * L, col: '#ffffff', life: 0.35, w: 5 }); });
    if (L >= 5) { g.fx('ring', f.x, f.y, { r: 150, col: '#ffe27a', life: 0.6, w: 9 }); g.text(f.x, f.y - 56, 'MAX', '#ffe27a', 17); if (f === g.player) g.shake(3); }
  };

  // glace : niv.2 ralentit après le gel, niv.3 et 4 ajoutent des ondes, niv.5 blizzard de 6 pulsations
  function icePulse(f, r, dmg, frz) { const g = G(); if (!f.alive) return; g.fx('ring', f.x, f.y, { r: r, col: '#bff0ff', life: 0.5, w: 6 }); g.fx('snow', f.x, f.y, { r: r, life: 0.6 }); for (const t of g.enemiesIn(f, f.x, f.y, r)) { g.damage(t, dmg, f, 'ice'); g.status(t, 'frozen', frz); } }
  wrapPost('ice', function (f, ab) {
    const g = G(), L = ab.lvl, r = A.ice.range(L);
    if (L >= 2) for (const t of g.enemiesIn(f, f.x, f.y, r)) { t.st.slowT = 1.2 + 0.35 * L + 2; t.st.slowMax = t.st.slowT; t.st.slowAmt = 0.5; }
    if (L >= 3) g.later(0.6, function () { icePulse(f, r + 40, 8 + 3 * L, 0.8); });
    if (L >= 4) g.later(1.2, function () { icePulse(f, r + 80, 10 + 3 * L, 0.8); });
    if (L >= 5) for (let k = 0; k < 4; k++) g.later(1.8 + 0.4 * k, function () { icePulse(f, r + 60, 9, 0.6); });
  });
  A.ice.desc = 'Gèle les ennemis proches. Niv.2 : ils restent ralentis. Niv.3 et 4 : une, puis deux ondes de glace de plus. Niv.5 : blizzard de 6 ondes.';

  // trou noir : niv.3 dure plus, niv.4 deux trous, niv.5 trois trous
  wrapPost('hole', function (f, ab) {
    const g = G(), L = ab.lvl, h = g.holes[g.holes.length - 1]; if (!h) return;
    if (L >= 3) { h.life += 0.6; h.r += 20; }
    const extra = L >= 5 ? 2 : L >= 4 ? 1 : 0;
    for (let i = 0; i < extra; i++) { const a = (i === 0 ? 1 : -1) * Math.PI / 2, nx = Math.cos(Math.atan2(h.y - f.y, h.x - f.x) + a), ny = Math.sin(Math.atan2(h.y - f.y, h.x - f.x) + a), x = h.x + nx * 150, y = h.y + ny * 150; if (!g.world.solidAt(x, y)) g.addHole({ x: x, y: y, r: h.r * 0.85, life: h.life, owner: f, L: L, hit: new Set() }); }
  });
  A.hole.desc = 'Aspire les ennemis et tue ceux qui touchent le centre. Niv.3 : plus grand et plus long. Niv.4 : deux trous. Niv.5 : trois trous.';

  // mur : niv.3 mur double, niv.4 en U, niv.5 forteresse autour de toi
  wrapPost('wall', function (f, ab) {
    const g = G(), L = ab.lvl, w = g.walls[g.walls.length - 1]; if (!w || w.owner !== f) return;
    const okAt = function (x, y) { return !g.world.solidAt(x, y); }, vert = w.h > w.w, hp = w.maxhp;
    const add = function (x, y, ww, hh) { if (okAt(x, y)) g.addWall({ x: x, y: y, w: ww, h: hh, hp: hp, maxhp: hp, life: 14, owner: f }); };
    if (L >= 3 && L < 4) { vert ? add(w.x + 40, w.y, w.w, w.h) : add(w.x, w.y + 40, w.w, w.h); }
    if (L >= 4) { const sd = Math.max(w.w, w.h) / 2; if (vert) { add(w.x - 90, w.y - sd, 180, 28); add(w.x - 90, w.y + sd, 180, 28); } else { add(w.x - sd, w.y - 90, 28, 180); add(w.x + sd, w.y - 90, 28, 180); } }
    if (L >= 5) { const R = 80; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; add(f.x + Math.cos(a) * R, f.y + Math.sin(a) * R, k % 2 ? 28 : 70, k % 2 ? 70 : 28); } g.fx('ring', f.x, f.y, { r: R + 20, col: '#d8c8a8', life: 0.6, w: 8 }); }
  });
  A.wall.desc = 'Crée un mur qui bloque tout. Niv.3 : mur double. Niv.4 : mur en U. Niv.5 : en plus, une forteresse autour de toi.';

  // bouclier : niv.3 onde de choc à la fin, niv.4 elle étourdit, niv.5 elle soigne aussi
  wrapPost('shield', function (f, ab) {
    const g = G(), L = ab.lvl; if (L < 3) return; const T = 2.6 + 0.5 * L;
    g.later(T, function () { if (!f.alive) return; const R = 130 + 15 * L; g.fx('ring', f.x, f.y, { r: R, col: '#9ad8ff', life: 0.5, w: 10 }); g.splash(f, f.x, f.y, R, 12 + 6 * L, 'shield', { knock: 520, stun: L >= 4 ? 0.9 : 0 }); if (L >= 5) g.heal(f, f.maxhp * 0.15); g.shake(4); });
  });
  A.shield.desc = 'Aucun dégât pendant la durée. Niv.3 : onde de choc à la fin. Niv.4 : elle étourdit. Niv.5 : elle te soigne de 15 %.';

  // téléportation : niv.2 explosion à l\'arrivée, niv.3 aussi au départ, niv.4 invulnérable 1 s
  wrap('tp', { pre: function (f) { return { x: f.x, y: f.y, had: !!f.beacon }; }, post: function (f, ab, aim, r, pre) {
    const g = G(), L = ab.lvl; if (!pre.had || f.beacon) return;
    if (L >= 2) g.splash(f, f.x, f.y, 90 + 8 * L, 10 + 8 * L, 'tp', { knock: 300 });
    if (L >= 3) g.splash(f, pre.x, pre.y, 90 + 8 * L, 10 + 6 * L, 'tp', { knock: 300 });
    if (L >= 4) f.st.invuln = 1.0;
  } });
  A.tp.desc = 'Pose une balise, puis reviens-y. Niv.2 : explosion à l\'arrivée. Niv.3 : aussi au départ. Niv.4 : 1 s d\'invulnérabilité. Téléporter un ennemi lui fait perdre un fruit (2 au niv.5) et l\'étourdit dès le niv.3.';

  // vitesse : niv.3 traînée qui blesse, niv.4 elle ralentit, niv.5 onde de choc à la fin
  wrapPost('dash', function (f, ab) {
    const g = G(), L = ab.lvl; if (L < 3) return;
    for (let k = 1; k <= 5; k++) g.later(k * 0.04, function () { if (!f.alive) return; g.fx('burst', f.x, f.y, { col: '#ffd24a', n: 4, life: 0.4 }); for (const t of g.splash(f, f.x, f.y, 52, 6 + 3 * L, 'dash', {})) { if (L >= 4) { t.st.slowT = 2; t.st.slowMax = 2; t.st.slowAmt = 0.5; } } });
    if (L >= 5) g.later(0.24, function () { if (!f.alive) return; g.fx('ring', f.x, f.y, { r: 140, col: '#ffe27a', life: 0.45, w: 9 }); g.splash(f, f.x, f.y, 140, 30, 'dash', { knock: 620 }); g.shake(5); });
  });
  A.dash.desc = 'Fonce en ligne droite. Niv.3 : traînée qui blesse. Niv.4 : elle ralentit. Niv.5 : onde de choc à l\'arrivée.';

  // invisibilité : réécrite en fin de fichier (spécification officielle)


  // Guide des pouvoirs affiché dans les réglages : fruit, et ce que fait chaque niveau (écrit d'après le code des capacités)
  WB.GUIDE = {
    ice: ['Myrtilles givrées', 'Gèle tous les ennemis dans un rayon autour de toi.', ['Onde de glace : dégâts et gel d\'environ 1,5 s.', 'Rayon et durée du gel plus grands, les ennemis restent ralentis ensuite.', 'Une deuxième onde de glace, 0,6 s plus tard.', 'Une troisième onde, encore plus large.', 'Blizzard : 6 ondes de plus pendant 3 secondes.']],
    fire: ['Piment', 'Brûle ce qu\'il touche. Vise automatiquement l\'ennemi le plus proche.', ['Une boule de feu qui enflamme la cible.', 'Deux boules de feu en éventail.', 'Un rayon de feu qui brûle 0,7 s et s\'arrête sur les murs.', 'Deux rayons de feu en éventail.', 'Tourbillon de flammes à 360° qui te suit pendant 2,4 s.']],
    hole: ['Prune noire', 'Aspire les ennemis. Ceux qui touchent le centre sont tués (35 % de vie pour un boss).', ['Un trou noir de taille moyenne.', 'Trou plus grand, recharge plus courte.', 'Plus grand et 0,6 s plus long.', 'Deux trous côte à côte.', 'Trois trous : zone d\'aspiration immense.']],
    wall: ['Noix de coco', 'Un mur qui bloque tout, ennemis, projectiles et bombes. Il se casse sous les coups.', ['Un mur de 14 s.', 'Mur plus long et plus résistant.', 'Mur double.', 'Mur en U qui piège devant toi.', 'Mur en U et forteresse de 4 murs autour de toi.']],
    shield: ['Pomme verte', 'Aucun dégât subi. Les ennemis que tu touches sont blessés. En équipe, il protège aussi les alliés proches.', ['Protection de 3,1 s.', 'Protection de 3,6 s.', 'Onde de choc à la fin : elle blesse et repousse.', 'L\'onde de choc étourdit aussi 0,9 s.', 'L\'onde de choc te soigne de 15 % de ta vie.']],
    tp: ['Fruit du dragon', 'Pose une balise puis reviens-y. Sur un ennemi, il est téléporté ailleurs et perd un fruit.', ['Balise puis retour à la balise.', 'Explosion à l\'arrivée.', 'Explosion aussi au départ. L\'ennemi téléporté est étourdi.', '1 s d\'invulnérabilité après le retour.', 'L\'ennemi téléporté perd 2 fruits.']],
    dash: ['Banane', 'Fonce en ligne droite et blesse ce que tu heurtes.', ['Un élan qui blesse ce qu\'il heurte.', 'Dégâts de l\'élan augmentés.', 'Laisse une traînée qui blesse.', 'La traînée ralentit les ennemis.', 'Onde de choc à l\'arrivée qui repousse.']],
    water: ['Pastèque', 'Repousse et réduit au silence : les ennemis ne peuvent plus utiliser de capacités. Dans l\'eau, ils meurent.', ['Un cône d\'eau.', 'Dégâts et silence plus longs.', 'Deux vagues.', 'Cône très large, trois vagues.', 'Tempête à 360° autour de toi.']],
    wind: ['Poire', 'Repousse et étourdit, mais les ennemis gardent leurs capacités.', ['Un cône de vent.', 'Dégâts et étourdissement plus longs.', 'Deux vagues.', 'Cône très large, trois vagues.', 'Tornade à 360° autour de toi.']],
    scythe: ['Ananas', 'Fourche du diable noire et violette.', ['Une fourche balaie 120° devant toi.', 'Deux fourches qui se croisent.', 'Grande fourche : dégâts reçus divisés par 2, poison dégressif.', 'Deux grandes fourches toxiques.', 'Fourche à tête de mort : devant puis derrière, poison constant jusqu\'au soin.']],
    invis: ['Raisin fantôme', 'Bombes spéciales illimitées, séparées de tes 10 bombes normales. Les niveaux 1 à 4 sont des actions ponctuelles, le niveau 5 crée un domaine de ténèbres.', ['Frappe invisible : tu apparais derrière l\'ennemi le plus proche et collas une bombe piégée. Elle explose quand il utilise une capacité ou quand un autre ennemi l\'attaque.', 'Attaque furtive multiple : une bombe sur chaque ennemi de la zone, toutes explosent ensemble à la fin.', 'Bombe géante lancée sur le plus gros regroupement d\'ennemis, dégâts selon la distance au centre.', 'Bombe géante et double vie : une copie encaisse les coups à ta place, une seule fois par activation.', 'Domaine des ténèbres : 10 s, recharge 3 s. Les ennemis dans la bulle ne peuvent plus te viser, bombes spéciales renforcées.']],
    spider: ['Aubergine', 'Chaque activation lance ta toile et invoque trois petites araignées rouges qui attaquent comme toi. Au niveau 5, tu montes sur une araignée géante.', ['Toile empoisonnée : poison progressif et léger ralentissement.', 'Grosse toile qui enveloppe, immobilise et se resserre.', 'Plusieurs toiles successives sur des adversaires différents.', 'Immense toile de zone qui emprisonne, se resserre puis se déchire.', 'Roi des araignées : araignée géante qui te porte et encaisse les coups. Appuie pour enchaîner toiles, morsures et toile géante.']],
    clown: ['Orange', 'Des clowns explosifs poursuivent les ennemis.', ['Un clown.', 'Deux clowns, explosion plus grande.', 'Trois clowns, l\'explosion étourdit.', 'Quatre clowns, plus rapides.', 'Cinq clowns, confettis géants.']],
    necro: ['Durian piquant', 'Une lance qui traverse les murs. L\'ennemi touché devient ton esclave et prend les coups à ta place.', ['Une lance, un esclave.', 'Jusqu\'à 2 esclaves, portée plus grande.', 'Deux lances.', 'Jusqu\'à 4 esclaves.', 'Trois lances en éventail, jusqu\'à 5 esclaves.']],
    turret: ['Cerises', 'Pose des tourelles qui tirent sur les ennemis proches.', ['Une tourelle.', 'Deux tourelles, tir plus rapide.', 'Trois tourelles.', 'Quatre tourelles, très rapides.', 'Cinq tourelles à tir quasi continu.']],
    jump: ['Pêche', 'Bondis : dégâts et étourdissement à l\'atterrissage.', ['Un bond et une onde d\'étourdissement.', 'Zone et étourdissement plus grands.', 'Une deuxième onde 0,35 s plus tard.', 'Zone encore plus grande.', 'Impact de météore : les ennemis proches brûlent.']],
    bolt: ['Carambole étoilée', 'Maître de la foudre : fouet, éclair, orbe magnétique, marteau.', ['Fouet électrique : dégâts, paralysie courte, ralentissement.', 'Tu te transformes en éclair et fonces sur l\'ennemi le plus proche : explosion à l\'arrivée.', 'Orbe magnétique qui absorbe les attaques ennemies, se charge et explose à ta demande.', 'Marteau de Thor : frappe au sol et foudre céleste sur tous les ennemis proches.', 'Marteau du jugement : frappe plus grande et empreinte magnétique qui attire et électrocute.']],
    glut: ['Figue rose', 'Passif : le voleur lance des dagues en rafale sur les ennemis proches, de plus en plus fortes sur la même cible. Il vole les capacités de ceux qu\'il élimine.', ['Rafale de dagues sur 1 cible, dégâts croissants.', 'Plusieurs cibles, verrouillage d\'une cible (touche-la), jauge puis tourbillon de dagues.', 'Vole la capacité principale de l\'éliminé.', 'Cible unique automatique ; vole toutes ses capacités et ses PV.', 'Choisis la capacité à voler, utilisable au niveau 5.']],
    summon: ['Grenade', 'Choisis une forme : requin (surgit d\'une flaque), golem (créature de pierre) ou dragon (tête qui sort du sol, jusqu\'à 5 en même temps).', ['Une attaque de la forme choisie.', 'Plus grand, plus de dégâts.', 'Attaques multiples ou en zone.', 'Grande zone, effets spéciaux.', 'Version ultime : plusieurs attaques combinées.']],
    cancel: ['Kiwi', 'Coupe les capacités des ennemis. Tes bombes reviennent 1 s après la dernière.', ['1 ennemi réduit au silence.', '2 ennemis.', '3 ennemis.', '4 ennemis.', 'Tous les ennemis dans 300 px.']]
  };

  // tourbillon, clown, araignée, nécromancien, tourelle, rebond : l\'évolution est dans leur code
  // araignée : réécrite en fin de fichier (spécification officielle)
  A.clown.desc = 'Clowns explosifs (autant que le niveau) qui poursuivent les ennemis. Niv.3 : l\'explosion étourdit. Niv.5 : confettis géants.';
  A.necro.desc = 'Lance de mort qui rend esclave. Niv.3 : 2 lances. Niv.5 : 3 lances en éventail.';
  A.turret.desc = 'Tourelles (autant que le niveau) qui tirent sur les ennemis. Plus le niveau est haut, plus elles tirent vite.';
  A.jump.desc = 'Bondis : dégâts et étourdissement. Niv.3 : deuxième onde. Niv.5 : impact de météore qui enflamme.';
  A.water.desc = 'Repousse et réduit au silence. Niv.3 : 2 vagues. Niv.4 : cône large, 3 vagues. Niv.5 : tempête à 360°.';
  A.wind.desc = 'Repousse et étourdit. Niv.3 : 2 vagues. Niv.4 : cône large, 3 vagues. Niv.5 : tornade à 360°.';
})(window.WB);

// ===================== EAU : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2;
  const W = A.water;
  const R4 = 340, R5 = 260;
  W.type = 'aim'; W.col = '#3fa4ff';
  W.range = function (L) { return L >= 5 ? R5 : L >= 4 ? R4 : 300; };
  W.desc = 'Niv.1 : une vague. Niv.2 : deux vagues successives. Niv.3 : trois vagues. Niv.4 : une main d\'eau sort du sol, attrape un adversaire et le projette. Niv.5 : plusieurs mains d\'eau dans un rayon autour de toi.';
  W.ai = { max: function (L) { return L >= 5 ? R5 : L >= 4 ? R4 : 300; }, min: 0 };

  // ---- niveaux 1 à 3 : vagues successives (la suivante part quand la précédente a fini) ----
  const WAVE_T = 0.45, GAP = 0.06;
  function sendWave(f, dir, k, L, total) {
    const g = G(); if (!f.alive) return;
    const D = 290 + 45 * k, w = 42 + 9 * k, dmg = 14 + 3 * L, force = (520 + 130 * k) * (k === total - 1 && total > 1 ? 1.25 : 1);
    const x0 = f.x, y0 = f.y, hit = new Set(), ang = Math.atan2(dir.y, dir.x); let blocked = false;
    g.fx('tide', x0, y0, { ang: ang, D: D, T: WAVE_T, w: w, k: k, life: WAVE_T + 0.3, col: '#3fa4ff' }); g.sfx('water');
    const STEPS = 12;
    for (let s = 1; s <= STEPS; s++) g.later(WAVE_T * s / STEPS, function () {
      if (blocked) return; const e = 1 - (1 - s / STEPS) * (1 - s / STEPS), d = D * e, px = x0 + dir.x * d, py = y0 + dir.y * d;
      if (g.world.solidAt(px, py)) { blocked = true; g.fx('burst', px - dir.x * 10, py - dir.y * 10, { col: '#bfe9ff', n: 10, life: 0.4 }); return; }
      for (const t of g.enemiesIn(f, px, py, w)) { if (hit.has(t)) continue; hit.add(t); g.damage(t, dmg, f, 'water'); g.knock(t, dir.x, dir.y, force); g.fx('burst', t.x, t.y, { col: '#bfe9ff', n: 8, life: 0.4 }); }
    });
  }

  // ---- niveaux 4 et 5 : mains d'eau ----
  const HAND = { grab: 0.32, lift: 0.78, release: 0.95, life: 1.5 };
  function summonHand(f, v, L) {
    const g = G(), h = { owner: f, v: v, x: v.x, y: v.y, t: 0, L: L, grabbed: false, thrown: false, dmg: L >= 5 ? 55 : 80, lift: 0 };
    g.hands.push(h); g.sfx('water'); g.fx('ring', v.x, v.y + 14, { r: 46, col: '#9ad8ff', life: 0.35, w: 4 }); return h;
  }
  WB.updateHands = function (dt) {
    const g = G(); if (!g) return;
    for (let i = g.hands.length - 1; i >= 0; i--) {
      const h = g.hands[i], v = h.v, f = h.owner; h.t += dt;
      if (!h.grabbed && h.t < HAND.grab) { if (v.alive) { h.x = v.x; h.y = v.y; } }
      if (!h.grabbed && h.t >= HAND.grab) { h.grabbed = true; if (v.alive && !(v.st.jump || v.ghost)) { h.got = true; g.status(v, 'stun', 1.1); v.vx = v.vy = 0; v.kx = v.ky = 0; g.fx('burst', h.x, h.y, { col: '#bfe9ff', n: 14, life: 0.5 }); g.shake(3); } }
      if (h.got && v.alive && !h.thrown) {
        v.x = h.x; v.y = h.y; v.vx = v.vy = 0;
        const u = Math.min(1, Math.max(0, (h.t - HAND.grab) / (HAND.lift - HAND.grab))); h.lift = 58 * (1 - (1 - u) * (1 - u)); v.jumpH = h.lift;
        if (h.t >= HAND.lift) {
          h.thrown = true; v.jumpH = 0; h.lift = 0;
          let dx = v.x - f.x, dy = v.y - f.y, d = Math.hypot(dx, dy); if (d < 8) { const a = Math.random() * PI2; dx = Math.cos(a); dy = Math.sin(a); d = 1; }
          g.damage(v, h.dmg, f, 'water'); g.knock(v, dx / d, dy / d, 2600); g.fx('ring', h.x, h.y, { r: 90, col: '#bfe9ff', life: 0.45, w: 8 }); g.fx('burst', h.x, h.y, { col: '#9ad8ff', n: 22, life: 0.6 }); g.shake(5); g.sfx('boom');
        }
      }
      if ((!v.alive || h.thrown) && v.jumpH && !v.st.jump) v.jumpH = 0;
      if (h.t >= HAND.life) { if (v.jumpH && !v.st.jump) v.jumpH = 0; g.hands.splice(i, 1); }
    }
  };

  W.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl;
    if (L <= 3) { const n = L; const d = Math.hypot(aim.x, aim.y) || 1, dir = { x: aim.x / d, y: aim.y / d }; for (let k = 0; k < n; k++) g.later(k * (WAVE_T + GAP), function () { sendWave(f, k === 0 ? dir : dir, k, L, n); }); return; }
    if (L === 4) {
      const cand = g.enemiesIn(f, f.x, f.y, R4).filter(function (t) { return g.visibleTo ? g.visibleTo(f, t) : true; }); if (!cand.length) return false;
      const d0 = Math.hypot(aim.x, aim.y) || 1, ux = aim.x / d0, uy = aim.y / d0; let best = null, bs = 1e9;
      for (const t of cand) { const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy) || 1, cos = (dx * ux + dy * uy) / d, score = d + (cos < 0.5 ? 600 : (1 - cos) * 300); if (score < bs) { bs = score; best = t; } }
      summonHand(f, best, L); return;
    }
    const cand = g.enemiesIn(f, f.x, f.y, R5).sort(function (a, b) { return Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y); }).slice(0, 10);
    if (!cand.length) return false; cand.forEach(function (t) { summonHand(f, t, L); }); g.shake(3);
  };

  // ---- dessin de la vague ----
  WB.drawTide = function (ctx, e, time) {
    const s = Math.min(1, e.t / e.T), ease = 1 - (1 - s) * (1 - s), d = e.D * ease, a = e.t < e.T ? 1 : Math.max(0, 1 - (e.t - e.T) / 0.3), w = e.w;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang); ctx.globalAlpha = a;
    const back = Math.max(0, d - 130), grd = ctx.createLinearGradient(back, 0, d + 30, 0); grd.addColorStop(0, 'rgba(63,164,255,0)'); grd.addColorStop(0.55, 'rgba(63,164,255,.55)'); grd.addColorStop(1, 'rgba(150,215,255,.95)');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(back, -w * 0.55); ctx.quadraticCurveTo(d - 20, -w * 1.05, d + 22, 0); ctx.quadraticCurveTo(d - 20, w * 1.05, back, w * 0.55); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,252,255,.95)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(d - 26, -w * 0.95); ctx.quadraticCurveTo(d + 16, -w * 0.45, d + 22, 0); ctx.quadraticCurveTo(d + 16, w * 0.45, d - 26, w * 0.95); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; for (let i = 1; i <= 3; i++) { const o = i * 26; ctx.globalAlpha = a * (0.55 - i * 0.12); ctx.beginPath(); ctx.moveTo(d - o - 6, -w * (0.75 - i * 0.1)); ctx.quadraticCurveTo(d - o + 10, 0, d - o - 6, w * (0.75 - i * 0.1)); ctx.stroke(); }
    ctx.globalAlpha = a; ctx.fillStyle = '#eaf9ff'; for (let i = 0; i < 9; i++) { const q = (i * 0.618 + e.k * 0.3) % 1, bx = d - 8 - q * 90, by = Math.sin(i * 2.3 + time * 9) * w * 0.8 * (0.4 + 0.6 * q); ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, PI2); ctx.fill(); }
    ctx.restore();
  };

  // ---- dessin de la main d'eau ----
  function finger(ctx, bx, by, ang, len, wd) { const ex = bx + Math.sin(ang) * len, ey = by - Math.cos(ang) * len; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke(); }
  WB.drawHands = function (ctx, G, time) {
    for (const h of G.hands) {
      const t = h.t, rise = t < HAND.grab ? Math.min(1, t / (HAND.grab * 0.8)) : 1, grip = t < HAND.grab ? 0 : t < HAND.grab + 0.14 ? (t - HAND.grab) / 0.14 : t < HAND.lift ? 1 : Math.max(0, 1 - (t - HAND.lift) / 0.16);
      const fade = t < HAND.release ? 1 : Math.max(0, 1 - (t - HAND.release) / (HAND.life - HAND.release)), sink = t < HAND.release ? 0 : (t - HAND.release) / (HAND.life - HAND.release);
      const bx = h.x, by = h.y + 22;                 // sol sous l'adversaire
      const H = 74 * (h.got && h.grabbed ? 1 : rise) + h.lift * 0.9 - sink * 60, px = bx, py = by - Math.max(6, H);
      ctx.save(); ctx.globalAlpha = 0.9 * fade;
      // flaque et ondes au sol
      ctx.strokeStyle = 'rgba(190,235,255,.85)'; ctx.lineWidth = 3; for (let k = 0; k < 2; k++) { const r = 22 + ((time * 40 + k * 22) % 44) * (rise > 0.1 ? 1 : 0.3); ctx.globalAlpha = (0.9 - r / 80) * fade; ctx.beginPath(); ctx.ellipse(bx, by, r, r * 0.42, 0, 0, PI2); ctx.stroke(); }
      ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = 'rgba(63,164,255,.55)'; ctx.beginPath(); ctx.ellipse(bx, by, 26, 10, 0, 0, PI2); ctx.fill();
      // bras d'eau
      const gr = ctx.createLinearGradient(bx - 14, 0, bx + 14, 0); gr.addColorStop(0, '#2c7fe0'); gr.addColorStop(0.5, '#8fd3ff'); gr.addColorStop(1, '#2c7fe0');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx - 17, by); ctx.quadraticCurveTo(bx - 12 + Math.sin(time * 6) * 2, (by + py) / 2, px - 12, py + 4); ctx.lineTo(px + 12, py + 4); ctx.quadraticCurveTo(bx + 12 + Math.sin(time * 6 + 1) * 2, (by + py) / 2, bx + 17, by); ctx.closePath(); ctx.fill();
      // paume
      const pg = ctx.createRadialGradient(px - 6, py - 8, 3, px, py, 30); pg.addColorStop(0, '#d8f2ff'); pg.addColorStop(0.6, '#6cbcff'); pg.addColorStop(1, '#2c7fe0');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(px, py, 27, 23, 0, 0, PI2); ctx.fill();
      // doigts : écartés au début, qui se referment sur l'adversaire
      const open = 1 - grip, base = [-0.62, -0.22, 0.2, 0.6], lens = [30, 38, 38, 30];
      ctx.lineCap = 'round'; ctx.strokeStyle = '#7ec8ff';
      for (let i = 0; i < 4; i++) { const ang = base[i] * (0.25 + 0.75 * open) , len = lens[i] * (1 - 0.38 * grip), fx0 = px + (i - 1.5) * 12, fy0 = py - 12; finger(ctx, fx0, fy0, ang, len, 13); }
      // pouce
      finger(ctx, px - 22, py + 2, -1.05 + 0.7 * grip, 24 * (1 - 0.25 * grip), 12); 
      // reflets
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 4; i++) { const ang = base[i] * (0.25 + 0.75 * open), len = lens[i] * (1 - 0.38 * grip), fx0 = px + (i - 1.5) * 12 - 3, fy0 = py - 14; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx0, fy0); ctx.lineTo(fx0 + Math.sin(ang) * len * 0.8, fy0 - Math.cos(ang) * len * 0.8); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(230,248,255,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(px, py, 27, 23, 0, 0.3, 2.6); ctx.stroke();
      // gouttes
      ctx.fillStyle = '#eaf9ff'; for (let i = 0; i < 6; i++) { const q = (time * 1.3 + i * 0.37) % 1; ctx.globalAlpha = (1 - q) * 0.8 * fade; ctx.beginPath(); ctx.arc(px + Math.sin(i * 2.1) * 30, py - 20 - q * 30, 3 - q * 2 + 1, 0, PI2); ctx.fill(); }
      ctx.restore();
    }
  };

  WB.GUIDE.water = ['Pastèque', 'Une vague d\'eau, puis, au niveau 4, une main d\'eau qui sort du sol.', ['Une seule vague qui part dans la direction du stick, blesse et repousse.', 'Deux vagues successives : la seconde repousse l\'adversaire encore plus loin.', 'Trois vagues successives, la troisième projette le plus fort. Dégâts totaux plus élevés.', 'Une grande main d\'eau sort du sol sous un seul adversaire, l\'attrape et le projette violemment.', 'Rayon d\'action visible autour de toi : une main d\'eau attrape chaque adversaire dans la zone, en même temps.']];
})(window.WB);

// ===================== FEU : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, F = A.fire;
  F.type = 'aim'; F.col = '#ff7a1c';
  F.range = function (L) { return L >= 5 ? 400 : L >= 3 ? 340 : 420; };
  F.ai = { max: function (L) { return L >= 5 ? 380 : L >= 3 ? 330 : 400; }, min: 30 };
  F.desc = 'Niv.1 : boule de feu. Niv.2 : deux boules. Niv.3 : rayon de feu continu. Niv.4 : deux rayons. Niv.5 : lance-flammes avec traces de feu au sol.';
  const FL = { range: 390, half: 0.46, dur: 2.4, tick: 0.12, dmg: 6, patchLife: 3.6 };

  function state(g) { if (!g.fireCh) { g.fireCh = []; g.flameP = []; g.flames = []; g.smoke = []; g.smokeT = 0; } return g; }

  F.cast = function (f, ab, aim) {
    const g = state(G()), L = ab.lvl, base = Math.atan2(aim.y, aim.x);
    if (g.fireCh.some(function (c) { return c.f === f; })) return false;     // un seul jet à la fois par lanceur
    g.fx('cn_firecast', f.x, f.y, { dx: aim.x, dy: aim.y, life: 0.42 });   // charge puis lancement
    if (L <= 2) {
      for (let i = 0; i < L; i++) {
        const a = base + (i - (L - 1) / 2) * 0.22;
        g.proj({ x: f.x, y: f.y, dx: Math.cos(a), dy: Math.sin(a), speed: 560, life: 0.78, r: 13, owner: f, ab: 'fire', lvl: L, kind: 'fire',
          onHit: function (p, t) { g.damage(t, 10 + 3 * L, f, 'fire'); g.burn(t, 16 + 7 * L, 4, f, 'fire'); g.fx('burst', p.x, p.y, { col: '#ff9a3c', n: 10, life: 0.4 }); g.fx('cn_firehit', p.x, p.y, { life: 1.15 }); return true; } });
      }
    } else if (L <= 4) {
      const nb = L - 2, dirs = []; for (let i = 0; i < nb; i++) dirs.push(base + (i - (nb - 1) / 2) * 0.3);
      g.fireCh.push({ f: f, ab: ab, L: L, kind: 'ray', dirs: dirs, t: 0, dur: L === 3 ? 1.1 : 1.3, acc: 0, burnAt: new Map() }); g.shake(2);
    } else {
      g.fireCh.push({ f: f, ab: ab, L: 5, kind: 'flame', ang: base, t: 0, dur: FL.dur, acc: 0, pAcc: 0, dropAcc: 0, burnAt: new Map() }); g.shake(3);
    }
    g.sfx('fire');
  };

  function inCone(f, t, ang, half, range) {
    const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy); if (d > range + t.r) return false;
    let da = Math.atan2(dy, dx) - ang; while (da > Math.PI) da -= PI2; while (da < -Math.PI) da += PI2;
    return Math.abs(da) <= half + Math.atan2(t.r, Math.max(d, 1)) && G().world.los(f.x, f.y, t.x, t.y);
  }
  function ignite(g, c, t) { const now = c.t, last = c.burnAt.get(t); if ((last == null || now - last > 0.7) && !t.dots.some(function (d) { return d.ab === 'fire' && d.left > 0.8; })) { c.burnAt.set(t, now); g.burn(t, 10 + 6 * c.L, 3, c.f, 'fire'); g.fx('burst', t.x, t.y, { col: '#ff9a3c', n: 4, life: 0.3 }); } }

  WB.updateFire = function (dt) {
    const g = G(); if (!g) return; state(g);
    for (let i = g.fireCh.length - 1; i >= 0; i--) {
      const c = g.fireCh[i], f = c.f; c.t += dt;
      if (!f.alive || c.t >= c.dur || f.st.frozen > 0 || f.st.stun > 0 || f.swallowed) { g.fireCh.splice(i, 1); continue; }
      if (c.kind === 'ray') {
        c.acc += dt; while (c.acc >= 0.1) {
          c.acc -= 0.1;
          for (const a of c.dirs) {
            const dx = Math.cos(a), dy = Math.sin(a), LEN = 330; let len = LEN; for (let d = 20; d <= LEN; d += 12) { if (g.world.solidAt(f.x + dx * d, f.y + dy * d)) { len = d; break; } }
            g.fx('beam', f.x, f.y, { x2: f.x + dx * len, y2: f.y + dy * len, life: 0.16, col: '#ff7a1c', w: 20 });
            for (const t of g.enemiesIn(f, f.x + dx * len / 2, f.y + dy * len / 2, len / 2 + 30)) {
              const px = t.x - f.x, py = t.y - f.y, along = px * dx + py * dy, side = Math.abs(px * dy - py * dx);
              if (along > 0 && along < len + t.r && side < 26 + t.r * 0.6) { g.damage(t, 5, f, 'fire', { dot: true }); ignite(g, c, t); }
            }
          }
        }
      } else {
        // lance-flammes : suit doucement l'ennemi le plus proche
        const au = g.autoAim(f, c.ab);
        if (au && au.target) { let da = Math.atan2(au.y, au.x) - c.ang; while (da > Math.PI) da -= PI2; while (da < -Math.PI) da += PI2; if (Math.abs(da) < 1.1) c.ang += Math.max(-2.2 * dt, Math.min(2.2 * dt, da)); }
        const dx = Math.cos(c.ang), dy = Math.sin(c.ang);
        c.pAcc += dt * 140; while (c.pAcc >= 1) { c.pAcc -= 1; const sp = 330 + Math.random() * 260, ja = c.ang + (Math.random() - 0.5) * FL.half * 1.7; g.flameP.push({ x: f.x + dx * 24, y: f.y + dy * 24, vx: Math.cos(ja) * sp, vy: Math.sin(ja) * sp, t: 0, life: 0.45 + Math.random() * 0.2, r: 7 + Math.random() * 8 }); }
        c.acc += dt; while (c.acc >= FL.tick) {
          c.acc -= FL.tick;
          for (const t of g.enemiesIn(f, f.x, f.y, FL.range)) if (inCone(f, t, c.ang, FL.half, FL.range)) { g.damage(t, FL.dmg, f, 'fire', { dot: true }); ignite(g, c, t); }
        }
        c.dropAcc += dt; while (c.dropAcc >= 0.1) {
          c.dropAcc -= 0.1; const d = 70 + Math.random() * (FL.range - 90), a = c.ang + (Math.random() - 0.5) * FL.half * 1.3, px = f.x + Math.cos(a) * d, py = f.y + Math.sin(a) * d;
          if (!g.world.solidAt(px, py) && g.world.codeAt(px, py) !== 2 && g.world.los(f.x, f.y, px, py) && g.flames.length < 90) g.flames.push({ x: px, y: py, t: 0, life: FL.patchLife, owner: f, acc: Math.random() * 0.3, r: 13 + Math.random() * 7, ph: Math.random() * 6 });
        }
      }
    }
    for (let i = g.flameP.length - 1; i >= 0; i--) { const p = g.flameP[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-1.6 * dt); p.vy *= Math.exp(-1.6 * dt); if (p.t >= p.life || g.world.solidAt(p.x, p.y)) g.flameP.splice(i, 1); }
    // traces de feu au sol : petits dégâts de brûlure pour qui les traverse
    for (let i = g.flames.length - 1; i >= 0; i--) {
      const p = g.flames[i]; p.t += dt; if (p.t >= p.life) { g.flames.splice(i, 1); continue; }
      p.acc += dt; if (p.acc >= 0.3) { p.acc -= 0.3; for (const t of g.enemiesIn(p.owner, p.x, p.y, p.r + 6)) { g.damage(t, 2, p.owner, 'fire', { dot: true }); g.burn(t, 5, 1.5, p.owner, 'fire'); } }
    }
    // fumée noire sur tout personnage en train de brûler
    g.smokeT -= dt;
    if (g.smokeT <= 0) { g.smokeT = 0.07; for (const t of g.F) if (t.alive && t.dots && t.dots.some(function (d) { return d.ab !== 'scythe'; }) && g.smoke.length < 140) g.smoke.push({ x: t.x + (Math.random() - 0.5) * 14, y: t.y - 14, vx: (Math.random() - 0.5) * 20, vy: -(40 + Math.random() * 25), t: 0, life: 0.9 + Math.random() * 0.4, r: 6 + Math.random() * 4 }); }
    for (let i = g.smoke.length - 1; i >= 0; i--) { const s = g.smoke[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.t >= s.life) g.smoke.splice(i, 1); }
  };

  WB.drawFire = function (ctx, g, time) {
    if (!g.flames) return;
    for (const p of g.flames) {
      const a = Math.min(1, (p.life - p.t) / 0.8), fl = 0.75 + 0.25 * Math.sin(time * 14 + p.ph);
      ctx.save(); ctx.globalAlpha = 0.9 * a; const gr = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * fl + 4); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(0.45, '#ff9a2c'); gr.addColorStop(1, 'rgba(210,50,10,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y - 3, p.r * fl + 4, 0, PI2); ctx.fill();
      ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(p.x - 5, p.y + 2); ctx.quadraticCurveTo(p.x - 3, p.y - p.r * fl, p.x, p.y - p.r * fl - 6); ctx.quadraticCurveTo(p.x + 3, p.y - p.r * fl, p.x + 5, p.y + 2); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of g.flameP) { const u = p.t / p.life, r = p.r * (0.6 + u * 1.1); ctx.globalAlpha = Math.max(0, 0.85 * (1 - u)); ctx.fillStyle = u < 0.25 ? '#fff0a0' : u < 0.55 ? '#ffa030' : '#e04810'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI2); ctx.fill(); }
    ctx.restore();
    for (const s of g.smoke) { const u = s.t / s.life; ctx.globalAlpha = 0.55 * (1 - u); ctx.fillStyle = '#1c1c20'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1 + u * 1.2), 0, PI2); ctx.fill(); }
    ctx.globalAlpha = 1;
  };

  // branchement sur les rappels existants (mise à jour et dessin)
  const upd = WB.updateHands, drw = WB.drawHands;
  WB.updateHands = function (dt) { upd(dt); WB.updateFire(dt); };
  WB.drawHands = function (ctx, g, time) { drw(ctx, g, time); WB.drawFire(ctx, g, time); };
})(window.WB);
WB.GUIDE.fire = ['Piment', 'Boules de feu, rayons, puis lance-flammes. La brûlure fait de la fumée noire et des dégâts jusqu\'à l\'extinction.', ['Une boule de feu qui enflamme la cible.', 'Deux boules de feu lancées ensemble.', 'Un rayon de feu continu qui brûle tout sur sa trajectoire.', 'Deux rayons de feu simultanés.', 'Lance-flammes de 2,4 s : large, longue portée, touche plusieurs ennemis et laisse des flammes au sol qui brûlent légèrement.']];

// ===================== FUSION DES CAPACITÉS (niveau 7 et plus) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2;
  const STEP = 0.6;                                  // délai entre deux attaques enchaînées
  function members(f) { const lo = f.loadout || [], out = []; for (const i of lo) { const ab = i != null ? f.slots[i] : null; if (ab && !(ab.id === 'summon' && !ab.form)) out.push(ab); } return out; }
  WB.fusionMembers = members;
  WB.canFuse = function (f) { return (f.level || 1) >= 7 && !f.fusion && members(f).length >= 2; };
  WB.fusionLevel = function (f) { const fu = f.fusion; if (!fu) return 1; let s = 0; fu.abs.forEach(function (a) { s += a.lvl; }); return Math.max(1, Math.min(5, Math.ceil(s / fu.abs.length))); };
  WB.fuse = function (f) {
    if (!WB.canFuse(f)) return false; const abs = members(f);
    f.fusion = { abs: abs, ids: abs.map(function (a) { return a.id; }) }; if (f.fusionCd == null) f.fusionCd = 0;
    const g = G(); g.fx('ring', f.x, f.y, { r: 70, col: '#ffe27a', life: 0.5, w: 8 }); g.fx('burst', f.x, f.y, { col: '#fff3b0', n: 22, life: 0.6 }); g.sfx('pickup'); return true;
  };
  WB.unfuse = function (f) { if (!f.fusion) return false; f.fusion = null; G().fx('ring', f.x, f.y, { r: 50, col: '#bfc8e8', life: 0.4, w: 5 }); return true; };
  // recharge de la fusion = moyenne des temps de recharge des capacités fusionnées (niveau de chacune et bonus de recharge compris)
  WB.fusionCooldown = function (f) {
    const abs = f.fusion ? f.fusion.abs : []; if (!abs.length) return 10;
    let s = 0; abs.forEach(function (a) { s += A[a.id].cd(a.lvl) * (WB.cdMul ? WB.cdMul(a.id) : 1); });
    return s / abs.length;
  };
  WB.fusionCharges = function (f) { let m = 5; if (f.fusion) f.fusion.abs.forEach(function (a) { m = Math.min(m, a.n == null ? 5 : a.n); }); return m; };
  WB.fusionReady = function (f) {
    const g = G(); if (!f.fusion || !g.canCast(f) || (f.fusionCd || 0) > 0 || f.fusion.busy) return false;
    return f.fusion.abs.every(function (a) { return f.slots.indexOf(a) >= 0 && a.cd <= 0 && (a.n == null || a.n > 0); });
  };

  // attaque fusionnée : chaque capacité part à son tour sur l'adversaire le plus proche encore disponible, puis une attaque combinée termine la série
  WB.castFusion = function (f) {
    const g = G(), fu = f.fusion; if (!WB.fusionReady(f)) return false;
    const fl = WB.fusionLevel(f), abs = fu.abs.slice(), n = abs.length;
    const first = g.nearest(f, 520); if (!first) return false;
    fu.busy = true; f.fusionCd = WB.fusionCooldown(f);
    abs.forEach(function (ab) { WB.spendCharge(f, ab); });
    let used = [], lastT = first;
    abs.forEach(function (ab, k) {
      g.later(k * STEP, function () {
        if (!f.alive || !f.fusion || f.st.frozen > 0 || f.swallowed) { if (f.fusion) f.fusion.busy = false; return; }
        const def = A[ab.id], R = def.range(fl); let best = null, bd = 1e9;
        for (const t of g.F) { if (!t.alive || t.team === f.team || t.st.jump || t.ghost) continue; const d = Math.hypot(t.x - f.x, t.y - f.y); if (d > R * 1.2) continue; const pen = used.indexOf(t) >= 0 ? 400 : 0; if (d + pen < bd) { bd = d + pen; best = t; } }
        if (!best) best = lastT && lastT.alive ? lastT : null;
        if (best) { used.push(best); lastT = best; const d = Math.hypot(best.x - f.x, best.y - f.y) || 1, aim = { x: (best.x - f.x) / d, y: (best.y - f.y) / d, m: Math.max(0.25, Math.min(1, d / R)), target: best }, tmp = Object.assign({}, ab, { lvl: fl });
          g.muteSfx = true; try { def.cast(f, tmp, aim); } finally { g.muteSfx = false; } f.castT = 0.4; f.aimLast = { x: aim.x, y: aim.y }; g.fx('ring', f.x, f.y, { r: 34, col: def.col, life: 0.3, w: 5 }); try { WB.snd.play('ab_' + ab.id, 0.8); } catch (e) {} }
        if (k === n - 1) g.later(0.45, function () {
          if (f.fusion) f.fusion.busy = false; if (!f.alive) return; const T = lastT && lastT.alive ? lastT : null; if (!T) return;
          const R = 120 + 12 * n, dmg = 14 + 9 * n; g.fx('ring', T.x, T.y, { r: R, col: '#ffe27a', life: 0.55, w: 10 }); g.fx('ring', T.x, T.y, { r: R * 0.65, col: '#ff7a7a', life: 0.45, w: 7 });
          abs.forEach(function (a, i) { g.fx('burst', T.x, T.y, { col: A[a.id].col, n: 14, life: 0.7 }); }); g.splash(f, T.x, T.y, R, dmg, 'fusion', { knock: 420 }); g.shake(7); g.sfx('boom');
        });
      });
    });
    g.shake(3); return true;
  };

  const upd = WB.updateHands;
  WB.updateHands = function (dt) {
    upd(dt); const g = G(); if (!g) return;
    for (const f of g.F) {
      if (f.fusionCd > 0) f.fusionCd = Math.max(0, f.fusionCd - dt);
      if (f.fusion && (!f.alive || f.fusion.abs.some(function (a) { return f.slots.indexOf(a) < 0; }))) f.fusion = null;
    }
  };
})(window.WB);

// ===================== VENT : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, W = A.wind;
  const R1 = 270, CARRY = 0.9, THROW = 2000;
  W.range = function (L) { return L === 1 ? R1 : L === 2 ? 2 * R1 : L === 3 ? 340 : L === 4 ? 260 : 2 * R1; };
  W.desc = 'Niv.1 : repousse un ennemi. Niv.2 : onde à 360° (portée x2). Niv.3 : un tourbillon. Niv.4 : deux tourbillons. Niv.5 : onde 360° puis quatre tourbillons.';
  W.ai = { max: function (L) { return L <= 2 ? 250 : 220; }, min: 0 };
  const dmgOf = function (L) { return 14 + 4 * L; }, stunOf = function (L) { return 1 + 0.15 * L; };   // valeurs d'origine conservées

  function hitOne(f, t, L, a, force) { const g = G(); g.damage(t, dmgOf(L), f, 'wind'); g.knock(t, Math.cos(a), Math.sin(a), force); g.status(t, 'stun', stunOf(L)); }

  function target1(f, aim, R) {
    const g = G(); let t = aim.target && aim.target.alive ? aim.target : null; if (t && Math.hypot(t.x - f.x, t.y - f.y) > R * 1.15) t = null;
    if (!t) { const base = Math.atan2(aim.y, aim.x); let bs = 1e9; for (const e of g.enemiesIn(f, f.x, f.y, R)) { const a = Math.atan2(e.y - f.y, e.x - f.x); let da = Math.abs(a - base); if (da > Math.PI) da = PI2 - da; if (da > 0.6) continue; const s = da * 400 + Math.hypot(e.x - f.x, e.y - f.y); if (s < bs) { bs = s; t = e; } } }
    return t;
  }
  function wave360(f, L, R) {
    const g = G(); g.fx('wave', f.x, f.y, { ang: 0, r: R, half: Math.PI, col: '#d6f4ee', life: 0.5 }); g.fx('ring', f.x, f.y, { r: R, col: '#ffffff', life: 0.5, w: 6 });
    for (const t of g.enemiesIn(f, f.x, f.y, R)) hitOne(f, t, L, Math.atan2(t.y - f.y, t.x - f.x), 700);
    g.sfx('wind'); if (f === g.player) g.shake(3);
  }
  function spawn(f, L, o) { const g = G(); g.whirls = g.whirls || []; const w = Object.assign({ f: f, L: L, x: f.x, y: f.y, t: 0, ang: 0, caps: [], taken: 0, max: 2, dead: false, vx: 0, vy: 0 }, o); g.whirls.push(w); g.fx('burst', f.x, f.y, { col: '#d6f4ee', n: 10, life: 0.4 }); return w; }

  W.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl;
    if (L === 1) {
      const t = target1(f, aim, R1), a = t ? Math.atan2(t.y - f.y, t.x - f.x) : Math.atan2(aim.y, aim.x), d = t ? Math.hypot(t.x - f.x, t.y - f.y) : 160;
      g.fx('wave', f.x, f.y, { ang: a, r: Math.min(R1, d + 40), half: 0.22, col: '#d6f4ee', life: 0.4 }); g.sfx('wind');
      if (t) hitOne(f, t, L, a, 700);
    } else if (L === 2) { wave360(f, L, 2 * R1); }
    else if (L === 3) { spawn(f, L, { mode: 'spiral', life: 3.6, ang: Math.atan2(aim.y, aim.x) }); g.sfx('wind'); }
    else if (L === 4) { for (let i = 0; i < 2; i++) spawn(f, L, { mode: 'orbit', rad: 85, spd: 4.5, life: 6, ang: i * Math.PI }); g.sfx('wind'); }
    else {
      wave360(f, L, 2 * R1);
      g.later(0.35, function () { if (!f.alive) return; for (let i = 0; i < 2; i++) spawn(f, L, { mode: 'orbit', rad: 75, spd: 4.2, life: 8, ang: i * Math.PI, role: 'def' }); for (let i = 0; i < 2; i++) spawn(f, L, { mode: 'hunt', life: 7, ang: i * Math.PI + 1, role: 'off' }); g.sfx('wind'); });
    }
  };

  function release(w, t, throwIt) {
    const g = G(), f = w.f; t.whirl = null; t.jumpH = 0; t.windImm = 1.4;
    if (!throwIt || !t.alive) return;
    let dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy); if (d < 20) { dx = w.vx || 1; dy = w.vy || 0; d = Math.hypot(dx, dy) || 1; } dx /= d; dy /= d;
    g.damage(t, dmgOf(w.L), f, 'wind'); g.knock(t, dx, dy, THROW); g.fx('burst', t.x, t.y, { col: '#e8fffb', n: 12, life: 0.5 }); g.fx('ring', t.x, t.y, { r: 50, col: '#ffffff', life: 0.35, w: 4 });
  }

  WB.updateWhirls = function (dt) {
    const g = G(); if (!g || !g.whirls) return;
    for (let i = g.whirls.length - 1; i >= 0; i--) {
      const w = g.whirls[i], f = w.f; w.t += dt; w.rot = (w.rot || 0) + dt * 11;
      if (!f.alive) { w.caps.forEach(function (c) { release(w, c.t, false); }); w.caps = []; g.whirls.splice(i, 1); continue; }
      // déplacement
      if (w.mode === 'spiral') { w.ang += 6 * dt; const u = Math.min(1, w.t / 3.4), rad = 45 + 295 * Math.pow(u, 1.2); w.x = f.x + Math.cos(w.ang) * rad; w.y = f.y + Math.sin(w.ang) * rad; }
      else if (w.mode === 'orbit') { w.ang += w.spd * dt; const nx = f.x + Math.cos(w.ang) * w.rad, ny = f.y + Math.sin(w.ang) * w.rad; w.vx = nx - w.x; w.vy = ny - w.y; w.x = nx; w.y = ny; }
      else if (w.mode === 'away') { w.x += w.dx * 190 * dt; w.y += w.dy * 190 * dt; if (g.world.solidAt(w.x, w.y)) { w.x -= w.dx * 190 * dt; w.y -= w.dy * 190 * dt; const ox = w.dx; w.dx = -w.dy; w.dy = ox; } if (Math.hypot(w.x - f.x, w.y - f.y) > 260 && !w.caps.length) w.life = Math.min(w.life, w.t + 0.3); }
      else if (w.mode === 'hunt') {
        let best = null, bd = 1e9; for (const t of g.F) { if (!t.alive || t.team === f.team || t.whirl || t.ghost || t.st.jump || (t.windImm || 0) > 0) continue; const d = Math.hypot(t.x - w.x, t.y - w.y); if (d < bd) { bd = d; best = t; } }
        let tx, ty; if (best) { tx = best.x - w.x; ty = best.y - w.y; } else { tx = Math.cos(w.t * 1.3 + w.ang) * 40; ty = Math.sin(w.t * 1.7 + w.ang) * 40; }
        const d = Math.hypot(tx, ty) || 1, sp = w.caps.length ? 150 : 235; w.vx += ((tx / d) * sp - w.vx) * Math.min(1, 4 * dt); w.vy += ((ty / d) * sp - w.vy) * Math.min(1, 4 * dt);
        if (w.caps.length) { const ax = w.x - f.x, ay = w.y - f.y, ad = Math.hypot(ax, ay) || 1; w.vx = ax / ad * sp; w.vy = ay / ad * sp; }   // il emporte sa prise loin du lanceur
        const nx = w.x + w.vx * dt, ny = w.y + w.vy * dt; if (!g.world.solidAt(nx, ny)) { w.x = nx; w.y = ny; } else { w.vx = -w.vx; w.vy = -w.vy; }
      }
      // captures
      if (w.taken < w.max) for (const t of g.F) {
        if (w.taken >= w.max) break; if (!t.alive || t.team === f.team || t.whirl || t.ghost || t.st.jump || (t.windImm || 0) > 0 || t.swallowed) continue;
        if (Math.hypot(t.x - w.x, t.y - w.y) < 34 + t.r) {
          w.taken++; w.caps.push({ t: t, age: 0 }); t.whirl = w; t.kx = t.ky = 0; g.status(t, 'stun', CARRY + stunOf(w.L)); g.fx('ring', t.x, t.y, { r: 44, col: '#ffffff', life: 0.35, w: 4 }); g.sfx('wind');
          if (w.mode === 'orbit') { let dx = w.x - f.x, dy = w.y - f.y; const d = Math.hypot(dx, dy) || 1; w.mode = 'away'; w.dx = dx / d; w.dy = dy / d; w.life = Math.max(w.life, w.t + 2.5); }
        }
      }
      // captifs emportés puis lancés
      for (let k = w.caps.length - 1; k >= 0; k--) {
        const c = w.caps[k], t = c.t; c.age += dt;
        if (!t.alive) { release(w, t, false); w.caps.splice(k, 1); continue; }
        const a = c.age * 9 + k * Math.PI, nx = w.x + Math.cos(a) * 22, ny = w.y + Math.sin(a) * 22; if (!g.world.solidAt(nx, ny)) { t.x = nx; t.y = ny; } t.vx = t.vy = 0; t.jumpH = 22 + 8 * Math.sin(c.age * 12);
        if (c.age >= CARRY) { release(w, t, true); w.caps.splice(k, 1); }
      }
      if (w.t >= w.life || (w.taken >= w.max && !w.caps.length && w.t > 0.2)) { w.caps.forEach(function (c) { release(w, c.t, false); }); g.fx('burst', w.x, w.y, { col: '#d6f4ee', n: 8, life: 0.4 }); g.whirls.splice(i, 1); }
    }
    for (const t of g.F) if ((t.windImm || 0) > 0) t.windImm -= dt;
  };

  function drawTornado(ctx, w, time) {
    const fade = Math.min(1, (w.life - w.t) / 0.4, w.t / 0.2 + 0.2), H = 70;
    ctx.save(); ctx.globalAlpha = 0.22 * fade; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 6, 22, 8, 0, 0, PI2); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const u = i / 8, y = w.y + 4 - u * H, rx = 9 + u * 26, ry = rx * 0.32, ph = w.rot * (1.2 - u * 0.5) + i * 0.9, sx = Math.sin(time * 3 + i) * 3 * u;
      ctx.globalAlpha = (0.9 - u * 0.25) * fade; ctx.strokeStyle = i % 2 ? '#ffffff' : '#8fd8cc'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(w.x + sx, y, rx, ry, 0, ph, ph + 4.2); ctx.stroke();
      ctx.globalAlpha = 0.18 * fade; ctx.fillStyle = '#d6f4ee'; ctx.beginPath(); ctx.ellipse(w.x + sx, y, rx, ry, 0, 0, PI2); ctx.fill();
    }
    ctx.globalAlpha = 0.7 * fade; ctx.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { const a = w.rot * 1.6 + k * 1.05, u = (k * 0.17 + time * 0.8) % 1; ctx.beginPath(); ctx.arc(w.x + Math.cos(a) * (12 + 22 * u), w.y - u * H + 4, 2, 0, PI2); ctx.fill(); }
    ctx.restore();
  }
  const upd = WB.updateHands, drw = WB.drawHands;
  WB.updateHands = function (dt) { upd(dt); WB.updateWhirls(dt); };
  WB.drawHands = function (ctx, g, time) { drw(ctx, g, time); if (g.whirls) for (const w of g.whirls) (WB.cineTornado || drawTornado)(ctx, w, time); };
})(window.WB);
WB.GUIDE.wind = ['Poire', 'Repousse et étourdit, mais les ennemis gardent leurs capacités.', ['Un souffle qui repousse un seul ennemi.', 'Onde à 360° : tous les ennemis dans un rayon deux fois plus grand.', 'Un tourbillon visible qui tourne autour de toi puis s\'éloigne ; il capture 2 ennemis au plus et les projette.', 'Deux tourbillons qui t\'accompagnent ; celui qui capture s\'éloigne avec sa prise.', 'Onde 360°, puis 4 tourbillons : 2 gardes autour de toi, 2 chasseurs qui poursuivent les ennemis.']];

// ===================== FOURCHE DU DIABLE (ancienne Faux) : spécification officielle =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, S = A.scythe, D60 = Math.PI / 3, D90 = Math.PI / 2;
  const POISON = { 3: [60, 5], 4: [100, 5.5] }, PERM_DPS = 4;   // total/durée (dégressif) pour N3-N4 ; points de vie par seconde (constant) pour N5
  const norm = function (a) { while (a > Math.PI) a -= PI2; while (a < -Math.PI) a += PI2; return a; };

  // ---------- dessin de l'arme : manche noir, tête à trois dents, lueur violette, tête de mort au niveau 5 ----------
  WB.drawFork = function (c, x, y, ang, len, sc, time, skull) {
    c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = 'round'; c.lineJoin = 'round';
    const hl = 30 * sc, sp = 13 * sc, bx = Math.max(8, len - hl), glow = 0.6 + 0.4 * Math.sin(time * 7);
    c.shadowColor = '#9b5cff'; c.shadowBlur = 9 + 5 * glow;
    c.strokeStyle = '#8a4ae0'; c.lineWidth = 5.5 * Math.sqrt(sc) + 2; c.beginPath(); c.moveTo(-8, 0); c.lineTo(bx, 0); c.stroke();
    c.strokeStyle = '#160a20'; c.lineWidth = 4 * Math.sqrt(sc); c.beginPath(); c.moveTo(-8, 0); c.lineTo(bx, 0); c.stroke();
    // anneaux violets sur le manche
    c.strokeStyle = '#b98cff'; c.lineWidth = 1.6; for (let k = 1; k <= 3; k++) { const px = bx * k / 4; c.beginPath(); c.moveTo(px, -3 * sc); c.lineTo(px, 3 * sc); c.stroke(); }
    // tête : traverse courbe + trois dents
    const head = function () { c.beginPath(); c.moveTo(bx, -sp); c.quadraticCurveTo(bx + hl * 0.12, -sp * 0.1, bx, 0); c.quadraticCurveTo(bx + hl * 0.12, sp * 0.1, bx, sp); c.moveTo(bx, -sp); c.lineTo(bx + hl, -sp * 0.8); c.moveTo(bx, sp); c.lineTo(bx + hl, sp * 0.8); c.moveTo(bx, 0); c.lineTo(bx + hl * 1.12, 0); };
    c.strokeStyle = '#8a4ae0'; c.lineWidth = 5 * Math.sqrt(sc) + 2; head(); c.stroke();
    c.strokeStyle = '#120818'; c.lineWidth = 3.6 * Math.sqrt(sc); head(); c.stroke();
    c.fillStyle = '#c9a0ff'; for (const o of [[bx + hl, -sp * 0.8], [bx + hl, sp * 0.8], [bx + hl * 1.12, 0]]) { c.beginPath(); c.arc(o[0], o[1], 1.8 * Math.sqrt(sc), 0, PI2); c.fill(); }
    c.shadowBlur = 0;
    if (skull) { // petite tête de mort sur la tête de la fourche
      const sx = bx - 2, r = 8.5 * Math.min(1.5, sc * 0.8); c.rotate(Math.PI / 2); c.fillStyle = '#efe4ff'; c.strokeStyle = '#2a0a40'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(0 - 0, -sx, r, 0, PI2); c.fill(); c.stroke(); c.fillRect(-r * 0.55, -sx + r * 0.6, r * 1.1, r * 0.9); c.strokeRect(-r * 0.55, -sx + r * 0.6, r * 1.1, r * 0.9);
      c.fillStyle = '#1a0830'; c.beginPath(); c.ellipse(-r * 0.38, -sx - r * 0.1, r * 0.26, r * 0.32, 0, 0, PI2); c.ellipse(r * 0.38, -sx - r * 0.1, r * 0.26, r * 0.32, 0, 0, PI2); c.fill();
      c.beginPath(); c.moveTo(0, -sx + r * 0.25); c.lineTo(-r * 0.12, -sx + r * 0.5); c.lineTo(r * 0.12, -sx + r * 0.5); c.closePath(); c.fill();
      c.strokeStyle = '#2a0a40'; c.lineWidth = 1; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(k * r * 0.3, -sx + r * 0.75); c.lineTo(k * r * 0.3, -sx + r * 1.4); c.stroke(); }
    }
    c.restore();
  };

  // ---------- déroulement : liste de segments par fourche ----------
  function plan(L, base) {
    const T = 0.2, R = 0.2, forks = [];
    if (L >= 5) {
      forks.push({ sc: 1.9, skull: true, segs: [
        { t0: 0, t1: 0.3, a0: base - D90, a1: base + D90, e0: 0.4, e1: 1, hit: true, kdir: base },
        { t0: 0.36, t1: 0.66, a0: base + D90, a1: base + 3 * D90, e0: 1, e1: 1, hit: true, kdir: base + Math.PI },
        { t0: 0.66, t1: 0.86, a0: base + 3 * D90, a1: base + 3 * D90, e0: 1, e1: 0.2, hit: false }] });
    } else {
      const big = L >= 3, two = L === 2 || L === 4, sc = big ? 1.55 : 1;
      const mk = function (dir) { const a0 = base - dir * D60, a1 = base + dir * D60; return { sc: sc, skull: false, segs: [{ t0: 0, t1: T, a0: a0, a1: a1, e0: 0.35, e1: 1, hit: true, kdir: base }, { t0: T, t1: T + R, a0: a1, a1: base, e0: 1, e1: 0.2, hit: false }] }; };
      forks.push(mk(1)); if (two) forks.push(mk(-1));
    }
    return forks;
  }
  function pose(fk, t) {
    const segs = fk.segs, first = segs[0], last = segs[segs.length - 1]; if (t < first.t0 || t > last.t1) return null;
    for (const s of segs) if (t >= s.t0 && t <= s.t1) { const u = s.t1 > s.t0 ? (t - s.t0) / (s.t1 - s.t0) : 1; return { ang: s.a0 + (s.a1 - s.a0) * u, ext: s.e0 + (s.e1 - s.e0) * Math.min(1, s === first && s.e0 < 1 && segs.length === 2 ? u * 3.5 : u), seg: s }; }
    for (let i = 1; i < segs.length; i++) if (t > segs[i - 1].t1 && t < segs[i].t0) return { ang: segs[i - 1].a1, ext: segs[i - 1].e1, seg: null };
    return null;
  }

  S.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl, base = Math.atan2(aim.y, aim.x); g.forks = g.forks || []; g.forkP = g.forkP || [];
    if (g.forks.some(function (a) { return a.f === f; })) return false;       // une seule attaque à la fois : pas de charge perdue
    const R = S.range(L); f.aimLast = { x: aim.x, y: aim.y };
    g.forks.push({ f: f, L: L, base: base, R: R, t: 0, forks: plan(L, base), dmg: 24 + 5 * L, poisoned: new Set(), done: false });
    g.sfx('swing'); if (f === g.player) g.shake(L >= 5 ? 4 : 2);
  };

  function applyPoison(g, a, t) {
    const f = a.f; if (a.poisoned.has(t)) return; a.poisoned.add(t);
    if (a.L === 3 || a.L === 4) g.burn(t, POISON[a.L][0], POISON[a.L][1], f, 'scythe');
    else if (a.L >= 5 && !t.dots.some(function (d) { return d.perm; })) {
      const dur = 100000; g.dotFlat(t, PERM_DPS * dur, dur, f, 'scythe'); t.dots[t.dots.length - 1].perm = true; t.dots[t.dots.length - 1].poisonSrc = f;
    }
    if (a.L >= 3) g.fx('burst', t.x, t.y, { col: '#9b5cff', n: 12, life: 0.6 });
  }

  WB.updateForks = function (dt) {
    const g = G(); if (!g) return; g.forks = g.forks || []; g.forkP = g.forkP || [];
    // protection du niveau 3 : la grande fourche divise par deux les dégâts reçus ; soin = fin du poison permanent
    if (!g.__forkHooks) {
      g.__forkHooks = 1; const od = g.damage, oh = g.heal;
      g.damage = function (t, amt) { if (t && t.slots && t.slots.some(function (s) { return s && s.id === 'scythe' && s.lvl === 3; })) { const a = Array.prototype.slice.call(arguments); a[1] = amt * 0.5; return od.apply(g, a); } return od.apply(g, arguments); };
      g.heal = function (f, amt) { oh.apply(g, arguments); if (amt > 0 && f.dots) f.dots = f.dots.filter(function (d) { return !d.perm; }); };
    }
    for (const f of g.F) {   // gain de vie par une autre source : le poison permanent s'arrête aussi
      if (f.dots && f.dots.length) { if (f._hp0 != null && f.hp > f._hp0 + 0.5 && f.dots.some(function (d) { return d.perm; })) f.dots = f.dots.filter(function (d) { return !d.perm; }); }
      f._hp0 = f.hp;
      if (f.alive && f.dots && f.dots.some(function (d) { return d.ab === 'scythe'; }) && Math.random() < dt * 14 && g.forkP.length < 200) g.forkP.push({ x: f.x + (Math.random() - 0.5) * 22, y: f.y + 8, vx: (Math.random() - 0.5) * 24, vy: -(25 + Math.random() * 35), t: 0, life: 0.8 + Math.random() * 0.5, r: 2 + Math.random() * 3, soul: 1 });
    }
    for (let i = g.forks.length - 1; i >= 0; i--) {
      const a = g.forks[i], f = a.f; a.t += dt;
      if (!f.alive || f.st.frozen > 0 || f.swallowed) { g.forks.splice(i, 1); continue; }
      let anyLive = false;
      for (const fk of a.forks) {
        const ps = pose(fk, a.t); fk.cur = ps; if (!ps) { if (a.t < fk.segs[fk.segs.length - 1].t1) anyLive = true; continue; } anyLive = true;
        const reach = a.R * ps.ext;
        if (g.forkP.length < 200) for (let k = 0; k < 2; k++) { const d = reach * (0.5 + Math.random() * 0.5); g.forkP.push({ x: f.x + Math.cos(ps.ang) * d, y: f.y + Math.sin(ps.ang) * d, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30 - 10, t: 0, life: 0.35 + Math.random() * 0.3, r: 2.5 + Math.random() * 3 }); }
        if (!ps.seg || !ps.seg.hit) continue;
        fk.hit = fk.hit || new Map(); const hs = fk.hit.get(ps.seg) || new Set(); fk.hit.set(ps.seg, hs);
        for (const t of g.F) {
          if (!t.alive || t.team === f.team || t.st.jump || t.ghost || hs.has(t)) continue;
          const d = Math.hypot(t.x - f.x, t.y - f.y); if (d > reach + t.r) continue;
          const rel = norm(Math.atan2(t.y - f.y, t.x - f.x) - ps.seg.a0), cov = ps.ang - ps.seg.a0, up = ps.seg.a1 >= ps.seg.a0;
          const inside = up ? (rel >= -0.14 && rel <= cov + 0.14) : (rel <= 0.14 && rel >= cov - 0.14); if (!inside && d > 36) continue;
          hs.add(t); g.damage(t, a.dmg, f, 'scythe'); g.knock(t, Math.cos(ps.seg.kdir), Math.sin(ps.seg.kdir), 200); applyPoison(g, a, t);
        }
        for (const s of (g.spiders || [])) if (s.alive && Math.hypot(s.x - f.x, s.y - f.y) < reach && !(fk.sp && fk.sp.has(s))) { fk.sp = fk.sp || new Set(); fk.sp.add(s); g.hitSpider(s, a.dmg, f); }
        if (WB.sumHit && !(fk.sm && fk.sm > g.t - 0.3)) { fk.sm = g.t; WB.sumHit(g, f.x, f.y, reach, a.dmg, f); }
      }
      if (!anyLive) g.forks.splice(i, 1);
    }
    for (let i = g.forkP.length - 1; i >= 0; i--) { const p = g.forkP[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t >= p.life) g.forkP.splice(i, 1); }
  };

  const upd = WB.updateHands, drw = WB.drawHands;
  WB.updateHands = function (dt) { upd(dt); WB.updateForks(dt); };
  WB.drawHands = function (ctx, g, time) {
    drw(ctx, g, time);
    if (g.forkP) for (const p of g.forkP) { const u = p.t / p.life; ctx.globalAlpha = Math.max(0, 0.8 * (1 - u)); ctx.fillStyle = p.soul ? (u < 0.5 ? '#c9a0ff' : '#5a2a90') : (u < 0.5 ? '#9b5cff' : '#2a0a40'); ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + u * 0.6), 0, PI2); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (g.forks) for (const a of g.forks) for (const fk of a.forks) if (fk.cur) { const ps = fk.cur, len = a.R * ps.ext; WB.drawFork(ctx, a.f.x, a.f.y - 4, ps.ang, len, fk.sc, time, fk.skull); }
  };
})(window.WB);

// ===================== GLACE : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, I = A.ice;
  // valeurs d'équilibrage : [dégâts, durée de gel]
  const V = { 1: [20, 1.4], 2: [24, 1.7], 3: [34, 1.7], 4: [14, 0], 5: [60, 1.8] };
  const TRAP = { r: 120, life: 10, fill: 1.6, place: 300 };       // piège niveau 5 : rayon, attente max, secondes dans la zone avant le gel complet
  I.type = 'zone';
  I.cd = function (L) { return [7, 7, 7, 8, 10][L - 1]; };
  I.range = function (L) { return [170, 190, 210, 260, TRAP.place][L - 1]; };
  I.ai = { max: function (L) { return L >= 5 ? 230 : I.range(L) - 20; }, min: 0 };
  I.desc = 'Niv.1 : gèle le plus proche. Niv.2 : gèle tous les ennemis de la zone. Niv.3 : piques qui poursuivent. Niv.4 : cercles de piques (ralentit). Niv.5 : piège de glace avec explosion de piques.';

  function foes(g, f, x, y, r) { const out = []; for (const t of g.F) { if (!t.alive || t.team === f.team || t.st.jump || t.ghost || t.swallowed) continue; if (Math.hypot(t.x - x, t.y - y) <= r + t.r * 0.5) out.push(t); } return out; }
  function freeze(g, f, t, dmg, dur) { g.damage(t, dmg, f, 'ice'); if (dur > 0) g.status(t, 'frozen', dur); g.fx('burst', t.x, t.y, { col: '#d8f6ff', n: 12, life: 0.5 }); g.fx('ring', t.x, t.y, { r: 46, col: '#bff0ff', life: 0.4, w: 5 }); }

  I.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl; g.iceZ = g.iceZ || [];
    const z = { f: f, L: L, t: 0, done: new Set(), seed: Math.random() * 6 };
    if (L <= 3) Object.assign(z, { kind: L === 3 ? 'seek' : 'aura', r: I.range(L), life: 3.2 });
    else if (L === 4) Object.assign(z, { kind: 'rings', x: f.x, y: f.y, radii: [70, 130, 190, 250], life: 2.4, hits: [new Set(), new Set(), new Set(), new Set()] });
    else {
      let d = 60 + (aim.m == null ? 0.5 : Math.min(1, aim.m)) * 200, ax = aim.x, ay = aim.y;
      if (aim.target) { const dx = aim.target.x - f.x, dy = aim.target.y - f.y, dd = Math.hypot(dx, dy) || 1; d = Math.min(dd, TRAP.place); ax = dx / dd; ay = dy / dd; }
      let px = f.x + ax * d, py = f.y + ay * d; for (let k = 0; k < 8 && g.world.solidAt(px, py); k++) { d *= 0.85; px = f.x + ax * d; py = f.y + ay * d; }
      Object.assign(z, { kind: 'trap', x: px, y: py, r: TRAP.r, life: TRAP.life, prog: new Map(), exploded: false });
      g.fx('ring', px, py, { r: TRAP.r, col: '#bff0ff', life: 0.5, w: 6 });
    }
    g.iceZ.push(z); g.fx('cn_flake', f.x, f.y, { r: z.kind === 'trap' ? 90 : Math.min(z.r || 130, 150), life: 0.85 }); g.sfx('ice');
  };

  WB.updateIce = function (dt) {
    const g = G(); if (!g || !g.iceZ) return;
    for (let i = g.iceZ.length - 1; i >= 0; i--) {
      const z = g.iceZ[i], f = z.f, L = z.L; z.t += dt;
      if (z.kind === 'aura' || z.kind === 'seek') {
        if (!f.alive) { g.iceZ.splice(i, 1); continue; }
        const [dmg, dur] = V[L], inside = foes(g, f, f.x, f.y, z.r).filter(function (t) { return !z.done.has(t); });
        if (z.kind === 'aura' && L === 1) {                    // un seul ennemi à la fois : le plus proche
          if (!(z.cur && z.cur.alive && z.cur.st.frozen > 0) && z.t < z.life - 0.4 && inside.length) { inside.sort(function (a, b) { return Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y); }); z.cur = inside[0]; z.done.add(z.cur); freeze(g, f, z.cur, dmg, dur); }
        } else if (z.kind === 'aura') { for (const t of inside) { z.done.add(t); freeze(g, f, t, dmg, dur); } }
        else if (!z.train && !z.fired && inside.length) {      // niveau 3 : piques qui poursuivent la cible
          inside.sort(function (a, b) { return Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y); }); z.fired = true; z.train = { x: f.x, y: f.y, tg: inside[0], path: [{ x: f.x, y: f.y, t: z.t }], t0: z.t, hit: false };
        }
        const tr = z.train;
        if (tr && !tr.hit) {
          const t = tr.tg; if (!t.alive || z.t - tr.t0 > 2.2) tr.hit = true; else {
            const dx = t.x - tr.x, dy = t.y - tr.y, d = Math.hypot(dx, dy) || 1, st = Math.min(d, 520 * dt);
            tr.x += dx / d * st; tr.y += dy / d * st; const lp = tr.path[tr.path.length - 1]; if (Math.hypot(tr.x - lp.x, tr.y - lp.y) > 15) tr.path.push({ x: tr.x, y: tr.y, t: z.t });
            if (d < 22 + t.r) { tr.hit = true; tr.hitT = z.t; freeze(g, f, t, dmg, dur); g.fx('ring', t.x, t.y, { r: 60, col: '#ffffff', life: 0.35, w: 6 }); }
          }
        }
        if (z.t >= z.life && (!tr || tr.hit)) g.iceZ.splice(i, 1);
      } else if (z.kind === 'rings') {
        z.radii.forEach(function (r, k) {
          const t0 = 0.15 + 0.4 * k, u = z.t - t0; if (u < 0 || u > 0.9) return; if (u > 0.2 && u < 0.65 || u <= 0.2) {   // active pendant la sortie et le maintien
            for (const t of g.F) { if (!t.alive || t.team === f.team || t.st.jump || t.ghost || z.hits[k].has(t)) continue; const d = Math.hypot(t.x - z.x, t.y - z.y); if (Math.abs(d - r) > 32 + t.r * 0.4) continue;
              z.hits[k].add(t); g.damage(t, V[4][0], f, 'ice'); t.st.slowT = 2.2; t.st.slowMax = 2.2; t.st.slowAmt = 0.55; g.fx('burst', t.x, t.y, { col: '#d8f6ff', n: 8, life: 0.4 }); }
          }
        });
        if (z.t >= z.life) g.iceZ.splice(i, 1);
      } else {   // piège
        if (z.exploded) { if (z.t >= z.exT + 0.6) g.iceZ.splice(i, 1); continue; }
        const inside = foes(g, f, z.x, z.y, z.r), now = new Set(inside);
        for (const t of inside) {
          let p = (z.prog.get(t) || 0) + dt; z.prog.set(t, p);
          if (!(t.st.frozen > 0)) { if (p >= TRAP.fill && !z.done.has(t)) { z.done.add(t); g.status(t, 'frozen', V[5][1]); g.fx('burst', t.x, t.y, { col: '#d8f6ff', n: 14, life: 0.6 }); if (!z.exAt) z.exAt = z.t + V[5][1] - 0.12; } else if (!z.done.has(t)) { t.st.slowT = 0.25; t.st.slowMax = 0.25; t.st.slowAmt = Math.min(0.95, p / TRAP.fill); } }
        }
        z.prog.forEach(function (p, t) { if (!now.has(t)) z.prog.set(t, Math.max(0, p - dt * 1.5)); });
        if (z.exAt && z.t >= z.exAt) {
          z.exploded = true; z.exT = z.t; const hit = []; for (const t of inside) if (t.st.frozen > 0) { hit.push(t); g.damage(t, V[5][0], f, 'ice'); t.st.frozen = 0; g.fx('burst', t.x, t.y, { col: '#ffffff', n: 16, life: 0.6 }); }
          g.fx('ring', z.x, z.y, { r: z.r, col: '#ffffff', life: 0.4, w: 8 }); g.sfx('boom'); g.shake(4);
        } else if (z.t >= z.life) g.iceZ.splice(i, 1);
      }
    }
  };

  // ---------- dessin ----------
  function spike(c, x, y, h, w, a) { if (h < 1) return; if (WB.cineCrystal) { c.save(); WB.cineCrystal(c, x, y, h, w * 0.5, ((x * 7 + y * 3) % 5 - 2) * 0.03, a, (x | 0) & 1); c.restore(); return; } c.globalAlpha = a; c.fillStyle = '#bfefff'; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w * 0.08, y - h); c.lineTo(x + w / 2, y); c.closePath(); c.fill(); }
  function flake(c, x, y, r, rot) { c.strokeStyle = 'rgba(235,250,255,.95)'; c.lineWidth = 1.3; for (let k = 0; k < 3; k++) { const a = rot + k * Math.PI / 3; c.beginPath(); c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } }
  WB.drawIce = function (c, g, time) {
    if (!g.iceZ) return;
    for (const z of g.iceZ) {
      c.save(); const f = z.f;
      if (z.kind === 'aura' || z.kind === 'seek') {
        const a = Math.min(1, z.t / 0.2, (z.life - z.t) / 0.5 + 0.0), r = z.r * (0.9 + 0.1 * Math.min(1, z.t / 0.25)); c.globalAlpha = Math.max(0, 0.2 * a); c.fillStyle = '#bfefff'; c.beginPath(); c.arc(f.x, f.y, r, 0, PI2); c.fill();
        c.globalAlpha = Math.max(0, 0.8 * a); c.strokeStyle = '#d8f6ff'; c.lineWidth = 3; c.setLineDash([12, 8]); c.lineDashOffset = -time * 30; c.beginPath(); c.arc(f.x, f.y, r, 0, PI2); c.stroke(); c.setLineDash([]);
        for (let k = 0; k < 14; k++) { const an = z.seed + k * 0.9 + time * (0.4 + (k % 3) * 0.15), rr = r * (0.25 + ((k * 0.37 + time * 0.1) % 0.7)); c.globalAlpha = Math.max(0, a * 0.9); flake(c, f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr, 4 + (k % 3), time + k); }
        const tr = z.train; if (tr) {   // trajectoire de piques, du personnage à la cible
          const age = tr.hit ? Math.max(0, 1 - (z.t - (tr.hitT || z.t)) / 0.5) : 1; if (age > 0) { c.globalAlpha = 0.5 * age; c.strokeStyle = '#d8f6ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(f.x, f.y); const p0 = tr.path[0]; c.lineTo(p0.x, p0.y); c.stroke(); c.beginPath(); c.moveTo(p0.x, p0.y); for (const p of tr.path) c.lineTo(p.x, p.y); c.stroke();
            tr.path.forEach(function (p, k) { const grow = Math.min(1, (z.t - p.t) / 0.15); spike(c, p.x + (k % 2 ? 4 : -4), p.y + 4, (14 + (k % 3) * 5) * grow, 11, age); }); if (!tr.hit) spike(c, tr.x, tr.y + 4, 30, 16, 1); }
        }
      } else if (z.kind === 'rings') {
        z.radii.forEach(function (r, k) {
          const t0 = 0.15 + 0.4 * k, u = z.t - t0; if (u < 0 || u > 0.9) return; const h = u < 0.2 ? u / 0.2 : u < 0.65 ? 1 : Math.max(0, 1 - (u - 0.65) / 0.25), n = Math.round(PI2 * r / 30);
          for (let j = 0; j < n; j++) { const an = j * PI2 / n + k * 0.3; spike(c, z.x + Math.cos(an) * r, z.y + Math.sin(an) * r, (26 + (j % 3) * 6) * h, 14, 0.95); }
        });
      } else {
        const exp = z.exploded, a = exp ? Math.max(0, 1 - (z.t - z.exT) / 0.6) : Math.min(1, z.t / 0.4) * Math.min(1, (z.life - z.t) / 0.8 + 0.2);
        const gr = c.createRadialGradient(z.x, z.y, z.r * 0.2, z.x, z.y, z.r); gr.addColorStop(0, 'rgba(200,240,255,.12)'); gr.addColorStop(0.85, 'rgba(170,225,255,.3)'); gr.addColorStop(1, 'rgba(235,252,255,.65)');
        c.globalAlpha = a; c.fillStyle = gr; c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * 0.92, 0, 0, PI2); c.fill();
        c.strokeStyle = '#eaffff'; c.lineWidth = 3; c.globalAlpha = a * 0.9; c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * 0.92, 0, 0, PI2); c.stroke();
        c.globalAlpha = a * 0.35; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(z.x - z.r * 0.35, z.y - z.r * 0.4, z.r * 0.5, 3.6, 4.6); c.stroke();
        for (let k = 0; k < 22; k++) { const an = z.seed + k * 2.4 + time * 0.35, rr = z.r * (0.12 + ((k * 0.171 + time * 0.07) % 0.82)); c.globalAlpha = a; flake(c, z.x + Math.cos(an) * rr, z.y + Math.sin(an) * rr * 0.9, 4 + (k % 3), time * 0.8 + k); }
        if (exp) { const u = Math.min(1, (z.t - z.exT) / 0.2); for (let k = 0; k < 40; k++) { const an = k * 2.399, rr = z.r * Math.sqrt((k + 0.5) / 40); spike(c, z.x + Math.cos(an) * rr, z.y + Math.sin(an) * rr * 0.9, 34 * u * (0.7 + (k % 3) * 0.2), 14, a); } }
      }
      c.restore();
    }
  };
  const upd = WB.updateHands, drw = WB.drawHands;
  WB.updateHands = function (dt) { upd(dt); WB.updateIce(dt); };
  WB.drawHands = function (ctx, g, time) { drw(ctx, g, time); WB.drawIce(ctx, g, time); };
})(window.WB);
WB.GUIDE.ice = ['Myrtilles givrées', 'Gel, piques de glace et piège.', ['Une zone autour de toi gèle le plus proche ennemi qui y entre.', 'La zone gèle tous les ennemis qui y entrent, un peu plus fort.', 'Des piques jaillissent du sol, poursuivent la cible, la transpercent et la gèlent.', 'Cercles de piques en expansion à 360° : dégâts répétés et ralentissement, sans gel.', 'Piège de glace posé où tu veux : ralentit puis gèle, et finit par une explosion de piques.']];

// ===================== TROU NOIR : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, H = A.hole;
  // niveaux 1 à 4 : [rayon d'aspiration, rayon du centre, nombre d'ennemis à absorber] ; niveau 5 : suit le joueur
  const T = { 1: [100, 38, 1], 2: [130, 44, 2], 3: [145, 48, 3], 4: [160, 52, 4], 5: [150, 62, 99] };
  const LIFE = { 1: 8, 2: 20, 3: 20, 4: 20, 5: 4 };      // secondes d'attente (niveaux 1 à 4) ; durée d'activation (niveau 5)
  H.cd = function (L) { return 5; };        // recharge de chaque charge : 5 s (modifié le 27/11, avant 18 s niveaux 1-4 et 26 s niveau 5)
  H.range = function (L) { return L >= 5 ? T[5][0] : 280; };
  H.desc = 'Niv.1 : absorbe 1 ennemi puis se referme. Niv.2 à 4 : reste ouvert jusqu\'à 2, 3 ou 4 ennemis absorbés. Niv.5 : suit le joueur 4 s et absorbe tout ce qui entre. 2 utilisations avant recharge.';
  H.ai = { max: function (L) { return L >= 5 ? 160 : 300; }, min: 0 };

  H.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl; g.bh = g.bh || [];
    if (L >= 5 && g.bh.some(function (h) { return h.f === f && h.follow && !h.closing; })) return false;
    let x = f.x, y = f.y;
    if (L < 5) { const d = Math.max(60, H.range(L) * Math.max(0.25, Math.min(1, aim.m == null ? 0.6 : aim.m))); x = f.x + aim.x * d; y = f.y + aim.y * d; if (g.world.solidAt(x, y)) { x = f.x + aim.x * 70; y = f.y + aim.y * 70; } }
    g.bh.push({ f: f, L: L, x: x, y: y, pull: T[L][0], core: T[L][1], cap: T[L][2], got: 0, age: 0, life: LIFE[L], follow: L >= 5, closing: 0 });
    g.fx('ring', x, y, { r: T[L][0], col: '#b080ff', life: 0.5, w: 6 }); g.sfx('hole');
  };

  function absorb(g, h, t) {
    g.fx('burst', t.x, t.y, { col: '#b080ff', n: 16, life: 0.6 }); g.fx('ring', t.x, t.y, { r: 36, col: '#e8d8ff', life: 0.35, w: 4 });
    if (h.L === 1 && t.kind === 'boss') g.damage(t, t.maxhp * 0.35, h.f, 'hole');          // niveau 1 : comportement d'origine contre les boss
    else { t.st.shield = 0; t.st.invuln = 0; g.damage(t, 99999, h.f, 'hole'); }
    h.got++;
  }

  WB.updateBlackHoles = function (dt) {
    const g = G(); if (!g || !g.bh) return;
    for (let i = g.bh.length - 1; i >= 0; i--) {
      const h = g.bh[i], f = h.f; h.age += dt;
      if (h.closing > 0) { h.closing -= dt; if (h.closing <= 0) g.bh.splice(i, 1); continue; }
      if (h.follow) { if (!f.alive) { h.closing = 0.2; continue; } h.x = f.x; h.y = f.y + 4; }
      const inCore = [];
      for (const t of g.F) {
        if (!t.alive || t.team === f.team || t.st.jump || t.ghost || t.swallowed) continue;
        const dx = h.x - t.x, dy = h.y - t.y, d = Math.hypot(dx, dy); if (d > h.pull + t.r) continue;
        if (t.res && WB.resHole) { WB.resHole(g, h, t, dx, dy, d, dt); continue; }              // boss et mini-boss : attirés et absorbés à l'écran, dégâts minimes, puis ils résistent et ressortent
        if (h.L >= 5) { inCore.push([d, t]); continue; }                                        // niveau 5 : tout ennemi qui entre est absorbé
        const pull = (t.kind === 'boss' ? 160 : 420) * dt; t.x += dx / (d || 1) * Math.min(pull, d); t.y += dy / (d || 1) * Math.min(pull, d); g.world.collide(t, g.walls);
        if (d < h.core && !(t.st.invuln > 0 && !t.st.shield)) inCore.push([d, t]);
      }
      inCore.sort(function (a, b) { return a[0] - b[0]; });
      for (const [d, t] of inCore) { if (h.got >= h.cap) break; absorb(g, h, t); }
      if (h.got >= h.cap) h.closing = 0.35;
      else if (h.age >= h.life) h.closing = 0.4;
    }
  };

  WB.drawBlackHoles = function (c, g, time) {
    if (!g.bh) return;
    for (const h of g.bh) {
      const open = Math.min(1, h.age / 0.4), shut = h.closing > 0 ? Math.max(0, h.closing / (h.got >= h.cap ? 0.35 : 0.4)) : 1, u = open * shut, r = (h.L >= 5 ? h.pull : h.pull * 0.92) * u;
      if (r < 2) continue; c.save(); c.translate(h.x, h.y);
      const gr = c.createRadialGradient(0, 0, 4, 0, 0, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.4, 'rgba(24,6,50,.92)'); gr.addColorStop(1, 'rgba(140,80,240,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, PI2); c.fill();
      c.strokeStyle = 'rgba(210,170,255,.75)'; c.lineWidth = 2.5; c.rotate(time * 5); for (let k = 0; k < 3; k++) { c.rotate(PI2 / 3); c.beginPath(); for (let a = 0; a < 4.2; a += 0.15) { const rr = 6 + a * r * 0.2; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); }
      c.rotate(-time * 5); c.strokeStyle = 'rgba(190,140,255,.55)'; c.lineWidth = 2; c.setLineDash([8, 8]); c.beginPath(); c.arc(0, 0, h.core * u, 0, PI2); c.stroke(); c.setLineDash([]);
      if (h.L >= 5) { const left = Math.max(0, h.life - h.age) / h.life; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + PI2 * left); c.stroke(); }
      else if (h.cap > 1) { for (let k = 0; k < h.cap; k++) { c.fillStyle = k < h.got ? '#ffffff' : 'rgba(20,0,40,.8)'; c.strokeStyle = '#c8a8ff'; c.lineWidth = 1.5; c.beginPath(); c.arc((k - (h.cap - 1) / 2) * 14, -r - 8, 4.5, 0, PI2); c.fill(); c.stroke(); } }
      c.restore();
    }
  };
  const upd = WB.updateHands, drw = WB.drawHands;
  WB.updateHands = function (dt) { upd(dt); WB.updateBlackHoles(dt); };
  WB.drawHands = function (ctx, g, time) { drw(ctx, g, time); WB.drawBlackHoles(ctx, g, time); };
})(window.WB);
WB.GUIDE.hole = ['Prune noire', 'Aspire et élimine les ennemis. 2 utilisations seulement avant recharge.', ['Un petit trou noir absorbe 1 ennemi puis se referme.', 'Plus grand : reste ouvert jusqu\'à avoir absorbé 2 ennemis.', 'Même principe, 3 ennemis à absorber.', 'Même principe, 4 ennemis à absorber.', 'Le trou noir se colle sous toi 4 s et absorbe tout ennemi qui entre dans sa zone.']];

// ===================== MUR (TERRE) : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, M = A.wall;
  WB.fr = 0;
  // niveaux 1 à 3 : murs faits de blocs de terre (le moteur gère les murs comme des rectangles)
  //   [nombre de blocs, taille d'un bloc, rayon de l'arc, vie du mur, vie d'une épine, durée, dégâts de choc, étourdissement]
  const P = {
    1: { n: 8, s: 30, R: 0, hp: 90, spike: 0, life: 14, ram: 16, stun: 0 },
    2: { n: 9, s: 44, R: 115, hp: 280, spike: 0, life: 16, ram: 20, stun: 0.9 },
    3: { n: 11, s: 48, R: 135, hp: 420, spike: 50, life: 18, ram: 20, stun: 0.9 }
  };
  const SPIKE_HIT = 24, GNAW = 8;
  const MET = { main: { r: 105, dmg: 75, knock: 420, stun: 0.9, T: 1.05 }, small: { r: 62, dmg: 28, knock: 240, stun: 0.3 } };
  const E5 = { det: 190, R: 235, dmg: 95, knock: 700, stun: 0.6, close: 0.7, seal: 1.15, end: 1.9 };
  M.cd = function (L) { return L >= 5 ? 16 : L >= 4 ? 10 : 8; };
  M.range = function (L) { return L >= 5 ? E5.R : L >= 4 ? 340 : 180; };
  M.type = 'aim';
  M.desc = 'Niv.1 : un mur droit entre toi et l\'ennemi. Niv.2 : mur en demi-cercle qui étourdit. Niv.3 : demi-cercle à épines (épines d\'abord, mur ensuite). Niv.4 : pluie de météorites. Niv.5 : boule de terre qui se déclenche seule puis hérisse des épines.';
  M.ai = { max: function (L) { return L >= 4 ? 340 : 260; }, min: 0, cond: function (f, ab) { return ab.lvl < 5; } };

  function enemies(g, f) { return g.F.filter(function (t) { return t.alive && t.team !== f.team && !(t.st.jump || t.ghost) && t.respawnT <= 0 && !t.swallowed; }); }
  function dirTo(g, f, aim) {
    const t = g.nearest(f, 520);
    if (t) { const d = Math.hypot(t.x - f.x, t.y - f.y) || 1; return { x: (t.x - f.x) / d, y: (t.y - f.y) / d, d: d, t: t }; }
    const a = aim && (aim.x || aim.y) ? aim : (f.aimLast || f.face || { x: 1, y: 0 }); const d = Math.hypot(a.x, a.y) || 1; return { x: a.x / d, y: a.y / d, d: 9999, t: null };
  }
  function freeBlock(g, x, y, s) { const w = g.world, h = s / 2 - 2; return !(w.solidAt(x - h, y - h) || w.solidAt(x + h, y - h) || w.solidAt(x - h, y + h) || w.solidAt(x + h, y + h) || w.solidAt(x, y)); }

  function makeWall(g, f, L, aim) {
    const p = P[L], D = dirTo(g, f, aim), grp = { f: f, L: L, hp: p.hp, maxhp: p.hp, spikes: 0, blocks: [], dead: false, fr: -1, frd: 0, ram: p.ram, stun: p.stun, born: 0 };
    const pts = [];
    if (L === 1) {
      const dd = Math.max(f.r + 26, Math.min(72, D.d / 2)), cx = f.x + D.x * dd, cy = f.y + D.y * dd, px = -D.y, py = D.x;       // ligne perpendiculaire à la direction de l'ennemi
      for (let k = 0; k < p.n; k++) { const o = (k - (p.n - 1) / 2) * (p.s - 4); pts.push({ x: cx + px * o, y: cy + py * o, ang: Math.atan2(D.y, D.x) }); }
    } else {
      const a0 = Math.atan2(D.y, D.x);
      for (let k = 0; k < p.n; k++) { const a = a0 + (k / (p.n - 1) - 0.5) * Math.PI; pts.push({ x: f.x + Math.cos(a) * p.R, y: f.y + Math.sin(a) * p.R, ang: a }); }      // vrai demi-cercle côté ennemi
    }
    for (const q of pts) {
      if (!freeBlock(g, q.x, q.y, p.s)) continue;
      const b = { x: q.x, y: q.y, w: p.s, h: p.s, hp: 1e9, maxhp: 1e9, life: p.life, owner: f, grp: grp, ang: q.ang, spike: p.spike, spikeMax: p.spike, idx: grp.blocks.length };
      if (p.spike) grp.spikes++; grp.blocks.push(b); g.addWall(b);
    }
    if (!grp.blocks.length) return false;
    grp.mid = grp.blocks[Math.floor(grp.blocks.length / 2)];
    g.mwalls = g.mwalls || []; g.mwalls.push(grp);
    for (const b of grp.blocks) { g.fx('burst', b.x, b.y, { col: '#8a6a44', n: 4, life: 0.5 }); }
    g.fx('ring', grp.mid.x, grp.mid.y, { r: 50, col: '#b89868', life: 0.4, w: 5 }); g.sfx('wall'); if (f === g.player) g.shake(2);
    return true;
  }

  WB.hitWallBlock = function (w, dmg) {
    const g = G(), grp = w.grp; if (!grp || grp.dead) return;
    w.flash = 0.1;
    if (w.spike > 0) {                                       // étape 1 : les épines ont leur propre résistance
      w.spike -= dmg; g.fx('burst', w.x, w.y, { col: '#d8c090', n: 3, life: 0.3 });
      if (w.spike <= 0) { w.spike = 0; grp.spikes--; g.fx('burst', w.x, w.y, { col: '#c8a870', n: 8, life: 0.5 }); g.sfx('wall'); }
      return;
    }
    if (grp.spikes > 0) { g.fx('burst', w.x, w.y, { col: '#999', n: 2, life: 0.2 }); return; }   // le mur est protégé tant qu'il reste une épine
    if (grp.fr === WB.fr && grp.frd === dmg) return;        // une même explosion qui touche plusieurs blocs ne compte qu'une fois
    grp.fr = WB.fr; grp.frd = dmg; grp.hp -= dmg;
    for (const b of grp.blocks) b.flash = 0.1;
    if (grp.hp <= 0) { grp.dead = true; for (const b of grp.blocks) { b.life = 0; g.fx('burst', b.x, b.y, { col: '#a88a5c', n: 8, life: 0.6 }); } g.sfx('wall'); }
  };

  // niveau 4 : pluie de météorites sur l'ennemi le plus proche
  function meteors(g, f, ab) {
    const t = g.nearest(f, 400); if (!t) return false;
    g.met = g.met || [];
    const lx = t.x + (t.vx || 0) * 0.35, ly = t.y + (t.vy || 0) * 0.35;
    g.met.push({ f: f, x: lx, y: ly, T: MET.main.T, t: 0, big: true, r: MET.main.r });
    const offs = [[-95, -40, 0.55], [100, -25, 0.7], [-40, 90, 0.85], [70, 85, 1.2]];
    for (const o of offs) g.met.push({ f: f, x: lx + o[0], y: ly + o[1], T: o[2], t: 0, big: false, r: MET.small.r });
    g.sfx('wall'); return true;
  }
  function impact(g, m) {
    const c = m.big ? MET.main : MET.small;
    g.splash(m.f, m.x, m.y, c.r, c.dmg, 'wall', { knock: c.knock, stun: c.stun });
    g.fx('ring', m.x, m.y, { r: c.r, col: '#ff9a3a', life: 0.5, w: m.big ? 9 : 5 }); g.fx('burst', m.x, m.y, { col: '#7a5a38', n: m.big ? 26 : 12, life: 0.8 }); g.fx('burst', m.x, m.y, { col: '#ffb040', n: m.big ? 14 : 6, life: 0.5 });
    g.craters = g.craters || []; g.craters.push({ x: m.x, y: m.y, r: c.r * 0.55, t: 0, life: 3.2 });
    g.earthP = g.earthP || []; for (let k = 0; k < (m.big ? 14 : 6); k++) { const a = Math.random() * PI2, v = 120 + Math.random() * 260; g.earthP.push({ x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, z: 0, t: 0, life: 0.7 + Math.random() * 0.4, s: 3 + Math.random() * 5 }); }
    g.shake(m.big ? 7 : 3); g.sfx('boom');
  }

  // niveau 5 : bouclier de terre épineux
  function earthShield(g, f) {
    if (f.earth) return false;
    f.earth = { t: 0, burst: false, ang: Math.random() * PI2 }; f.st.invuln = Math.max(f.st.invuln || 0, E5.end); f.st.root = Math.max(f.st.root || 0, E5.seal);
    g.fx('ring', f.x, f.y, { r: 80, col: '#b89868', life: 0.5, w: 6 }); g.sfx('wall'); return true;
  }

  M.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl;
    if (L <= 3) return makeWall(g, f, L, aim);
    if (L === 4) return meteors(g, f, ab);
    return earthShield(g, f);
  };

  WB.updateEarth = function (dt) {
    const g = G(); if (!g) return; WB.fr++;
    for (const t of g.F) if (t.__wh > 0) t.__wh -= dt;
    // murs : collision violente, épines, grignotage
    if (g.mwalls && g.mwalls.length) {
      g.mwalls = g.mwalls.filter(function (grp) { return !grp.dead && grp.blocks.some(function (b) { return b.life > 0; }); });
      for (const grp of g.mwalls) {
        const foes = enemies(g, grp.f);
        for (const b of grp.blocks) {
          if (b.life <= 0) continue;
          for (const t of foes) {
            const dx = Math.max(Math.abs(t.x - b.x) - b.w / 2, 0), dy = Math.max(Math.abs(t.y - b.y) - b.h / 2, 0), d = Math.hypot(dx, dy); if (d > t.r + 5) continue;
            const vx = (t.vx || 0) + (t.kx || 0), vy = (t.vy || 0) + (t.ky || 0), nx = b.x - t.x, ny = b.y - t.y, nl = Math.hypot(nx, ny) || 1, vin = (vx * nx + vy * ny) / nl;
            if (vin > 70 && !(t.__wh > 0)) {
              t.__wh = 0.9; g.damage(t, grp.ram + (b.spike > 0 ? SPIKE_HIT : 0), grp.f, 'wall'); if (grp.stun) g.status(t, 'stun', grp.stun);
              g.knock(t, -nx / nl, -ny / nl, b.spike > 0 ? 260 : 120); g.fx('burst', t.x, t.y, { col: b.spike > 0 ? '#e0d0a0' : '#b89868', n: 8, life: 0.4 }); g.text(t.x, t.y - 34, b.spike > 0 ? 'Épines !' : 'Choc !', '#ffd8a0', 14); g.sfx('wall');
            } else if (b.spike > 0 && !(t.__wh > 0)) { t.__wh = 0.5; g.damage(t, SPIKE_HIT * 0.6, grp.f, 'wall'); g.knock(t, -nx / nl, -ny / nl, 160); }
            if (vin > 20) WB.hitWallBlock(b, GNAW * dt);                 // l'ennemi qui pousse use le mur
          }
        }
      }
    }
    // météorites
    if (g.met) { for (const m of g.met) { m.t += dt; if (m.t >= m.T && !m.done) { m.done = true; impact(g, m); } } g.met = g.met.filter(function (m) { return !m.done; }); }
    if (g.craters) { for (const c of g.craters) c.t += dt; g.craters = g.craters.filter(function (c) { return c.t < c.life; }); }
    // boule de terre : déclenchement automatique quand un ennemi entre dans le rayon de détection
    for (const f of g.F) {
      if (!f.alive || !f.slots) continue;
      if (f.earth) {
        const e = f.earth; e.t += dt;
        if (!e.burst && e.t >= E5.seal) {
          e.burst = true; const hit = g.enemiesIn(f, f.x, f.y, E5.R);
          e.spikes = []; const N = 26; for (let k = 0; k < N; k++) e.spikes.push({ a: e.ang + k / N * PI2 + (Math.random() - 0.5) * 0.12, len: E5.R * (0.72 + Math.random() * 0.28), w: 13 + Math.random() * 8 });
          for (const t of hit) { g.damage(t, E5.dmg, f, 'wall'); g.knock(t, (t.x - f.x) / (Math.hypot(t.x - f.x, t.y - f.y) || 1), (t.y - f.y) / (Math.hypot(t.x - f.x, t.y - f.y) || 1), E5.knock); g.status(t, 'stun', E5.stun); g.fx('burst', t.x, t.y, { col: '#e8d8a8', n: 10, life: 0.5 }); }
          g.fx('ring', f.x, f.y, { r: E5.R, col: '#d8b878', life: 0.6, w: 10 }); g.fx('burst', f.x, f.y, { col: '#7a5a38', n: 30, life: 0.9 }); g.shake(9); g.sfx('boom'); g.text(f.x, f.y - 70, 'ÉPINES !', '#ffe0a0', 20);
          g.earthP = g.earthP || []; for (let k = 0; k < 22; k++) { const a = Math.random() * PI2, v = 160 + Math.random() * 300; g.earthP.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 100, t: 0, life: 0.6 + Math.random() * 0.5, s: 3 + Math.random() * 6 }); }
        }
        if (e.t >= E5.end || !f.alive) { f.earth = null; f.earthLock = 6; }
        continue;
      }
      if (f.earthLock > 0) f.earthLock -= dt;
      if (f.thrall || f.swallowed || !g.started || g.over || f.earthLock > 0) continue;
      for (let i = 0; i < f.slots.length; i++) {
        const ab = f.slots[i]; if (!ab || ab.id !== 'wall' || ab.lvl < 5 || ab.cd > 0 || ab.gap > 0 || (ab.n != null && ab.n <= 0)) continue;
        if (!g.canCast(f)) break;
        if (enemies(g, f).some(function (t) { return Math.hypot(t.x - f.x, t.y - f.y) < E5.det + t.r; })) g.useSlot(f, i, { x: f.face ? f.face.x : 1, y: f.face ? f.face.y : 0, m: 1 });
        break;
      }
    }
    if (g.earthP) { for (const p of g.earthP) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; } g.earthP = g.earthP.filter(function (p) { return p.t < p.life; }); }
  };

  // ---------- dessin ----------
  WB.drawWallBlock = function (c, w) {
    const grp = w.grp, L = grp.L, x = w.x, y = w.y, h = w.w / 2, flash = w.flash > 0;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - h + 5, y - h + 7, w.w, w.h);
    const base = L === 1 ? ['#a89478', '#7c6a52'] : L === 2 ? ['#9a7448', '#6a4a28'] : ['#7a5a3a', '#4a3220'];
    const gr = c.createLinearGradient(x - h, y - h, x + h, y + h); gr.addColorStop(0, flash ? '#fff' : base[0]); gr.addColorStop(1, flash ? '#ddd' : base[1]);
    c.fillStyle = gr; c.strokeStyle = '#33261a'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x - h, y - h, w.w, w.h, 6); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(40,28,16,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - h + 5, y - 2); c.lineTo(x + 2, y - h + 6); c.moveTo(x + h - 6, y + 3); c.lineTo(x - 3, y + h - 5); c.stroke();
    if (w.spike > 0) {                                      // épines tournées vers l'extérieur de l'arc
      const k = 0.35 + 0.65 * w.spike / w.spikeMax, ca = Math.cos(w.ang), sa = Math.sin(w.ang);
      c.fillStyle = flash ? '#fff' : '#d8c8a0'; c.strokeStyle = '#33261a'; c.lineWidth = 1.5;
      for (const o of [-0.55, 0, 0.55]) { const bx = x + ca * h * 0.7 - sa * o * h, by = y + sa * h * 0.7 + ca * o * h, len = 22 * k; c.beginPath(); c.moveTo(bx - sa * 7, by + ca * 7); c.lineTo(bx + ca * len, by + sa * len); c.lineTo(bx + sa * 7, by - ca * 7); c.closePath(); c.fill(); c.stroke(); }
    }
    if (w === grp.mid) {
      const p = Math.max(0, grp.hp / grp.maxhp), bw = 46, by = y - h - 16 - (grp.L >= 3 ? 20 : 0);
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - bw / 2, by, bw, 6); c.fillStyle = '#ffd24a'; c.fillRect(x - bw / 2 + 1, by + 1, (bw - 2) * p, 4);
      if (grp.L >= 3) { let sp = 0, sm = 0; for (const b of grp.blocks) { sp += b.spike; sm += b.spikeMax; } c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - bw / 2, by + 8, bw, 6); c.fillStyle = '#e8e0c0'; c.fillRect(x - bw / 2 + 1, by + 9, (bw - 2) * (sm ? sp / sm : 0), 4); }
    }
  };

  WB.drawEarth = function (c, g, time) {
    if (g.craters) for (const k of g.craters) { const a = Math.min(1, (k.life - k.t) / 1.2); c.fillStyle = 'rgba(30,18,10,' + (0.5 * a) + ')'; c.beginPath(); c.ellipse(k.x, k.y, k.r * 1.1, k.r * 0.75, 0, 0, PI2); c.fill(); c.strokeStyle = 'rgba(255,120,30,' + (0.5 * a) + ')'; c.lineWidth = 3; c.stroke(); }
    if (g.met) for (const m of g.met) {
      const u = Math.min(1, m.t / m.T), pulse = 0.5 + 0.5 * Math.sin(time * 20);
      c.save(); c.fillStyle = 'rgba(255,60,20,' + (0.12 + 0.22 * u) + ')'; c.beginPath(); c.arc(m.x, m.y, m.r, 0, PI2); c.fill(); c.strokeStyle = 'rgba(255,140,40,' + (0.5 + 0.4 * pulse) + ')'; c.lineWidth = 3; c.setLineDash([9, 7]); c.beginPath(); c.arc(m.x, m.y, m.r * (1 - 0.25 * u), 0, PI2); c.stroke(); c.setLineDash([]);
      const hh = (1 - u) * 430, mx = m.x + (1 - u) * 170, my = m.y - hh, rr = m.big ? 34 : 18;
      c.fillStyle = 'rgba(0,0,0,' + (0.15 + 0.25 * u) + ')'; c.beginPath(); c.ellipse(m.x, m.y, rr * (0.4 + 0.8 * u), rr * 0.3 * (0.4 + 0.8 * u), 0, 0, PI2); c.fill();
      for (let k = 6; k >= 1; k--) { const tu = k / 6; c.fillStyle = 'rgba(255,' + Math.round(150 - 90 * tu) + ',30,' + (0.5 * (1 - tu)) + ')'; c.beginPath(); c.arc(mx + 170 * 0.0 + tu * 36, my - tu * 86, rr * (1 - 0.5 * tu), 0, PI2); c.fill(); }
      const gr = c.createRadialGradient(mx - rr * 0.3, my - rr * 0.3, 2, mx, my, rr); gr.addColorStop(0, '#d8a060'); gr.addColorStop(0.55, '#7a4a28'); gr.addColorStop(1, '#2a1608'); c.fillStyle = gr; c.strokeStyle = '#ff8a2a'; c.lineWidth = 2.5; c.beginPath(); c.arc(mx, my, rr, 0, PI2); c.fill(); c.stroke();
      c.restore();
    }
    for (const f of g.F) {
      const e = f.earth; if (!e || !f.alive) continue;
      const open = Math.min(1, e.t / E5.close), R = 54, fade = e.t > E5.end - 0.3 ? Math.max(0, (E5.end - e.t) / 0.3) : 1;
      c.save(); c.translate(f.x, f.y - 4); c.globalAlpha = fade;
      if (e.burst && e.spikes) {                                    // épines de terre dans toutes les directions
        const gu = Math.min(1, (e.t - E5.seal) / 0.14);
        for (const s of e.spikes) { const L = s.len * gu, ca = Math.cos(s.a), sa = Math.sin(s.a), b0 = R * 0.8; c.fillStyle = '#a07a4a'; c.strokeStyle = '#2e2014'; c.lineWidth = 2; c.beginPath(); c.moveTo(ca * b0 - sa * s.w / 2, sa * b0 + ca * s.w / 2); c.lineTo(ca * L, sa * L); c.lineTo(ca * b0 + sa * s.w / 2, sa * b0 - ca * s.w / 2); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,230,170,.35)'; c.beginPath(); c.moveTo(ca * b0, sa * b0); c.lineTo(ca * L, sa * L); c.lineTo(ca * b0 + sa * s.w / 2, sa * b0 - ca * s.w / 2); c.closePath(); c.fill(); }
      }
      if (open < 1) {                                               // des blocs de terre sortent du sol et se referment sur le personnage
        for (let k = 0; k < 10; k++) { const a = e.ang + k / 10 * PI2, rr = (1 - open) * 96 + R * 0.55, bs = 22 + 8 * open; c.fillStyle = k % 2 ? '#8a6238' : '#6a4a2a'; c.strokeStyle = '#2e2014'; c.lineWidth = 2; c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.9, bs, 0, PI2); c.fill(); c.stroke(); }
      } else {
        const sh = e.burst ? 1 : 1 + 0.03 * Math.sin(time * 40), gr = c.createRadialGradient(-16, -18, 6, 0, 0, R * sh); gr.addColorStop(0, '#b88a56'); gr.addColorStop(0.6, '#7a5230'); gr.addColorStop(1, '#3a2514');
        c.fillStyle = gr; c.strokeStyle = '#25180e'; c.lineWidth = 3.5; c.beginPath(); c.arc(0, 0, R * sh, 0, PI2); c.fill(); c.stroke();
        c.strokeStyle = 'rgba(30,18,10,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R * 0.62, 0.4, 2.4); c.moveTo(-R * 0.7, R * 0.2); c.lineTo(-R * 0.1, R * 0.5); c.moveTo(R * 0.5, -R * 0.4); c.lineTo(R * 0.15, -R * 0.1); c.stroke();
        if (!e.burst) { c.strokeStyle = 'rgba(255,230,160,' + (0.3 + 0.4 * Math.sin(time * 30)) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R + 6, 0, PI2); c.stroke(); }
      }
      c.restore();
    }
    if (g.earthP) for (const p of g.earthP) { c.globalAlpha = Math.max(0, 1 - p.t / p.life); c.fillStyle = '#8a6238'; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); c.globalAlpha = 1; }
    // rayon de détection du niveau 5, visible seulement par son propriétaire (règle générale des portées)
  };
  const upd0 = WB.updateHands, drw0 = WB.drawHands;
  WB.updateHands = function (dt) { upd0(dt); WB.updateEarth(dt); };
  WB.drawHands = function (ctx, g, time) { drw0(ctx, g, time); WB.drawEarth(ctx, g, time); };
})(window.WB);
WB.GUIDE.wall = ['Fruit de terre', 'Mur ou terre qui protège et blesse.', ['Un mur droit entre toi et l\'ennemi le plus proche ; l\'ennemi qui fonce dessus est blessé.', 'Mur en demi-cercle plus épais : choc violent et étourdissement.', 'Demi-cercle à épines : détruis les épines, puis le mur.', 'Pluie de météorites sur l\'ennemi le plus proche.', 'Boule de terre automatique puis épines dans toutes les directions.']];

// ===================== BOUCLIER : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, S = A.shield;
  const DUR = 10, RECH = 5, ZONE = 150, PARRY = 0.4;
  //  arc : demi-angle du bouclier frontal ; panneaux : nombre, vie d'un panneau, demi-largeur, rayon d'orbite, vitesse
  const P = {
    1: { hp: 130, arc: 1.3, R: 46 },
    2: { panels: 4, php: 60, half: 0.55, R: 46, spin: 2.3 },
    3: { hp: 180, arc: 1.4, R: 48, mirror: true },
    4: { hp: 220, arc: 1.4, R: 48, emax: 100, boom: { R: 150, base: 25, k: 0.9, knock: 520, stun: 0 } },
    5: { panels: 6, php: 90, half: 0.55, R: 56, spin: 1.8, mirror: true, emax: 180, boom: { R: 240, base: 40, k: 1.0, knock: 820, stun: 0.6 } }
  };
  const NOBLOCK = { hole: 1, flamme: 1, drown: 1, summon_env: 1 };
  const REFLECT = { fire: 1, bullet: 1, stone: 1, web: 1 };       // seuls les projectiles de ce type sont renvoyables
  S.cd = function (L) { return (DUR + RECH) / WB.cdMul('shield'); };
  S.range = function (L) { const g = G(); return L >= 5 && g && g.mode && g.mode.teams ? ZONE : 60; };
  S.type = 'zone';
  S.desc = 'Bouclier de 10 s (recharge 5 s après sa disparition). Niv.1 : frontal. Niv.2 : panneaux rotatifs. Niv.3 : renvoie les projectiles. Niv.4 : absorbe l\'énergie puis explosion. Niv.5 : panneaux tout autour, renvoi, absorption et explosion géante.';
  S.ai = { max: function () { return 260; }, min: 0, cond: function (f, ab, t, d) { return (f.hp < f.maxhp * 0.75 || f.hurtT > 0) && !f.sh; } };

  const adiff = function (a, b) { let d = a - b; while (d > Math.PI) d -= PI2; while (d < -Math.PI) d += PI2; return d; };
  const faceAng = function (f) { return Math.atan2(f.face.y, f.face.x); };
  const panelAng = function (sh, i) { return sh.rot + i * PI2 / sh.panels.length; };

  S.cast = function (f, ab) {
    const g = G(), L = ab.lvl, p = P[L]; if (f.sh) return false;
    const sh = { L: L, ab: ab, age: 0, hp: p.hp || 0, maxhp: p.hp || 0, rot: 0, energy: 0, emax: p.emax || 0, panels: null, flash: 0, parry: 0 };
    if (p.panels) { sh.panels = []; for (let i = 0; i < p.panels; i++) sh.panels.push({ hp: p.php, maxhp: p.php, alive: true, flash: 0 }); }
    f.sh = sh; ab.cd = DUR + RECH;
    g.fx('ring', f.x, f.y, { r: 64, col: '#7fd0ff', life: 0.45, w: 6 }); g.fx('burst', f.x, f.y, { col: '#bfe8ff', n: 12, life: 0.5 }); g.sfx('shield');
  };

  function end(f, why) {
    const sh = f.sh; if (!sh) return; const g = G(); f.sh = null; if (sh.ab) { sh.ab.cd = RECH; sh.ab.n = 0; }
    if (why === 'break') { g.fx('burst', f.x, f.y, { col: '#9ad8ff', n: 22, life: 0.7 }); g.fx('ring', f.x, f.y, { r: 60, col: '#ffffff', life: 0.35, w: 4 }); g.text(f.x, f.y - 46, 'Bouclier brisé', '#bfe8ff', 15); g.sfx('impact'); }
    else if (why === 'time') g.fx('ring', f.x, f.y, { r: 50, col: '#9ad8ff', life: 0.3, w: 3 });
  }
  WB.shieldBreak = function (f) { if (f && f.sh) end(f, 'break'); };

  WB.shieldRelease = function (f) {
    const sh = f.sh; if (!sh || sh.L < 4 || sh.energy < 10) return false; const g = G(), b = P[sh.L].boom, e = sh.energy;
    const dmg = b.base + e * b.k;
    g.fx('ring', f.x, f.y, { r: b.R, col: '#ffe27a', life: 0.6, w: 10 }); g.fx('ring', f.x, f.y, { r: b.R * 0.6, col: '#ffffff', life: 0.4, w: 6 }); g.fx('burst', f.x, f.y, { col: '#ffd24a', n: 26, life: 0.8 });
    g.shw = g.shw || []; g.shw.push({ x: f.x, y: f.y, R: b.R, t: 0 });
    g.splash(f, f.x, f.y, b.R, dmg, 'shield', { knock: b.knock, stun: b.stun }); g.shake(sh.L >= 5 ? 10 : 6); g.sfx('boom'); g.text(f.x, f.y - 60, 'EXPLOSION !', '#ffe27a', 20);
    sh.energy = 0; end(f, 'release'); return true;
  };

  // qui est protégé par quel porteur : le porteur lui-même, et au niveau 5 en équipe ses coéquipiers dans la zone
  function guardOf(t) {
    if (t.sh) return t; const g = G(); if (!g || !g.mode || !g.mode.teams) return null;
    for (const s of g.F) if (s.sh && s.sh.L >= 5 && s.alive && s !== t && s.team === t.team && Math.hypot(s.x - t.x, s.y - t.y) < ZONE) return s;
    return null;
  }
  // un porteur couvre-t-il la direction th (angle depuis le porteur) ?
  function coverage(s, th) {
    const sh = s.sh, p = P[sh.L];
    if (sh.panels) { let best = null, bd = 9; sh.panels.forEach(function (pn, i) { if (!pn.alive) return; const d = Math.abs(adiff(th, panelAng(sh, i))); if (d < p.half && d < bd) { bd = d; best = pn; } }); return best; }
    return Math.abs(adiff(th, faceAng(s))) <= p.arc ? sh : null;
  }
  // encaisse un impact de amt dégâts : renvoie ce qui passe à travers le bouclier
  function absorb(s, part, amt, th) {
    const g = G(), sh = s.sh, p = P[sh.L]; let pass = 0, taken = amt;
    if (sh.panels) {
      if (sh.L === 2) { pass = Math.max(0, amt - part.hp); taken = Math.min(amt, part.hp); part.hp = 0; }       // niveau 2 : un panneau = un impact
      else { part.hp -= amt; if (part.hp < 0) { pass = -part.hp; taken = amt - pass; } }
      part.flash = 0.15; if (part.hp <= 0) { part.alive = false; part.hp = 0; g.fx('burst', s.x + Math.cos(th) * p.R, s.y + Math.sin(th) * p.R, { col: '#9ad8ff', n: 10, life: 0.5 }); }
    } else { sh.hp -= amt; if (sh.hp < 0) { pass = -sh.hp; taken = amt - pass; sh.hp = 0; } sh.flash = 0.15; }
    if (sh.emax) sh.energy = Math.min(sh.emax, sh.energy + taken);                                               // absorption limitée par la jauge maximale
    g.fx('burst', s.x + Math.cos(th) * (p.R + 4), s.y + Math.sin(th) * (p.R + 4), { col: sh.emax ? '#ffe27a' : '#bfe8ff', n: 6, life: 0.3 }); g.sfx('shield');
    if (sh.panels ? !sh.panels.some(function (q) { return q.alive; }) : sh.hp <= 0) end(s, 'break');
    return pass;
  }

  WB.shieldFilter = function (t, amt, src, ab, opt) {
    const s = guardOf(t); if (!s || !s.alive) return amt;
    if (opt && opt.dot) return amt;
    if (!src || src === t || src.team === t.team || NOBLOCK[ab]) return amt;
    const th = WB.__pa != null ? (WB.__pa) : Math.atan2(src.y - s.y, src.x - s.x);
    const part = coverage(s, th + (WB.__pa != null && s !== t ? 0 : 0)); if (!part) return amt;
    return absorb(s, part, amt, th);
  };
  WB.shieldCovers = function (t, src) {
    const s = guardOf(t); if (!s || !src || src === t || src.team === t.team) return false;
    return !!coverage(s, Math.atan2(src.y - s.y, src.x - s.x));
  };

  // projectiles : interceptés à l'approche du bouclier, renvoyés si le niveau le permet
  WB.shieldProj = function (p) {
    const g = G(); if (!p.owner) return 0;
    for (const s of g.F) {
      if (!s.alive || !s.sh) continue; const sh = s.sh, pr = P[sh.L];
      const prot = [s]; if (sh.L >= 5 && g.mode.teams) for (const a of g.F) if (a !== s && a.alive && a.team === s.team && Math.hypot(a.x - s.x, a.y - s.y) < ZONE) prot.push(a);
      for (const t of prot) {
        if (t.team === p.owner.team) continue;
        const near = t === s ? pr.R + 6 + p.r : t.r + 6 + p.r, d = Math.hypot(p.x - t.x, p.y - t.y); if (d > near) continue;
        if ((p.dx * (t.x - p.x) + p.dy * (t.y - p.y)) <= 0) continue;
        const th = Math.atan2(p.y - s.y, p.x - s.x), part = coverage(s, th); if (!part) continue;
        if (p.pierce) continue;                                                       // lances et attaques spéciales : non interceptées par ce test
        const old = p.owner;
        if (pr.mirror && REFLECT[p.kind] && !p.refl) {
          const par = sh.age < PARRY, mul = par ? 2 : 1;
          const tgt = old.alive ? old : null, dx = tgt ? tgt.x - p.x : -p.dx, dy = tgt ? tgt.y - p.y : -p.dy, dl = Math.hypot(dx, dy) || 1;
          p.dx = dx / dl; p.dy = dy / dl; p.owner = s; p.refl = { from: old, to: s, mul: mul }; p.life = Math.max(p.life, 1.0); p.speed *= 1.15;
          part.hp -= 22; part.flash = 0.15; sh.flash = 0.15; if (part.hp <= 0) { if (sh.panels) { part.alive = false; part.hp = 0; if (!sh.panels.some(function (q) { return q.alive; })) end(s, 'break'); } else end(s, 'break'); }
          g.fx('ring', p.x, p.y, { r: par ? 46 : 30, col: par ? '#ffe27a' : '#ffffff', life: 0.35, w: 5 }); g.fx('burst', p.x, p.y, { col: par ? '#ffe27a' : '#ffffff', n: par ? 14 : 8, life: 0.4 }); g.text(p.x, p.y - 20, par ? 'PARADE ×2' : 'Renvoyé', par ? '#ffe27a' : '#ffffff', par ? 17 : 14); g.sfx('shield');
          return 2;
        }
        const est = 14 + 6 * (p.lvl || 1), pass = absorb(s, part, est, th);
        if (pass > 0) g.damage(t, pass, old, p.ab, { noShield: true });
        return 1;
      }
    }
    return 0;
  };

  WB.updateShields = function (dt) {
    const g = G(); if (!g) return;
    for (const f of g.F) {
      const sh = f.sh; if (!sh) continue;
      if (!f.alive || f.respawnT > 0) { f.sh = null; continue; }
      sh.age += dt; sh.rot += (P[sh.L].spin || 0) * dt; sh.flash = Math.max(0, sh.flash - dt); if (sh.panels) for (const q of sh.panels) q.flash = Math.max(0, q.flash - dt);
      const rem = DUR - sh.age; if (sh.ab) sh.ab.cd = Math.max(0.01, rem + RECH);
      if (rem <= 0) { end(f, 'time'); continue; }
      if (f.kind !== 'player' && sh.L >= 4 && sh.energy >= sh.emax * 0.6 && g.enemiesIn(f, f.x, f.y, P[sh.L].boom.R * 0.8).length) WB.shieldRelease(f);      // les bots déclenchent l'explosion seuls
    }
    if (g.shw) { for (const w of g.shw) w.t += dt; g.shw = g.shw.filter(function (w) { return w.t < 0.6; }); }
  };

  WB.drawShields = function (c, g, time) {
    for (const f of g.F) {
      const sh = f.sh; if (!sh || !f.alive) continue; const p = P[sh.L], rem = Math.max(0, DUR - sh.age), low = rem < 2 ? (0.55 + 0.45 * Math.sin(time * 18)) : 1;
      c.save(); c.translate(f.x, f.y); c.globalAlpha = low;
      const mir = !!p.mirror, col = sh.emax ? ['#ffe27a', '#fff3b8'] : mir ? ['#e8f4ff', '#ffffff'] : ['#5ab4ff', '#bfe8ff'];
      if (sh.panels) {
        if (sh.L >= 5 && g.mode.teams) { c.strokeStyle = 'rgba(180,230,255,.5)'; c.lineWidth = 2; c.setLineDash([10, 8]); c.beginPath(); c.arc(0, 0, ZONE, 0, PI2); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(120,200,255,.07)'; c.beginPath(); c.arc(0, 0, ZONE, 0, PI2); c.fill(); }
        if (sh.L >= 5) { c.strokeStyle = 'rgba(190,235,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, p.R, 0, PI2); c.stroke(); }
        sh.panels.forEach(function (q, i) {
          if (!q.alive) return; const a = panelAng(sh, i), hw = sh.L >= 5 ? 0.5 : 0.4;
          c.strokeStyle = q.flash > 0 ? '#ffffff' : col[1]; c.lineWidth = sh.L >= 5 ? 9 : 7; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, p.R, a - hw, a + hw); c.stroke();
          c.strokeStyle = q.flash > 0 ? '#ffffff' : col[0]; c.lineWidth = sh.L >= 5 ? 5 : 3.5; c.beginPath(); c.arc(0, 0, p.R, a - hw, a + hw); c.stroke();
          const k = q.hp / q.maxhp; c.strokeStyle = 'rgba(255,255,255,' + (0.3 + 0.5 * k) + ')'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, p.R - 7, a - hw * k, a + hw * k); c.stroke();
        });
      } else {
        const a = faceAng(f), hw = p.arc, gr = c.createRadialGradient(0, 0, 10, 0, 0, p.R + 6); gr.addColorStop(0, 'rgba(160,220,255,0)'); gr.addColorStop(1, mir ? 'rgba(235,245,255,.45)' : sh.emax ? 'rgba(255,226,122,.4)' : 'rgba(110,190,255,.4)');
        c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, p.R + 6, a - hw, a + hw); c.closePath(); c.fill();
        c.lineCap = 'round'; c.strokeStyle = sh.flash > 0 ? '#ffffff' : col[1]; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, p.R, a - hw, a + hw); c.stroke();
        c.strokeStyle = sh.flash > 0 ? '#ffffff' : col[0]; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, p.R, a - hw, a + hw); c.stroke();
        if (mir) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { const aa = a - hw + ((time * 1.2 + k / 3) % 1) * 2 * hw; c.beginPath(); c.moveTo(Math.cos(aa) * (p.R - 5), Math.sin(aa) * (p.R - 5)); c.lineTo(Math.cos(aa + 0.18) * (p.R + 4), Math.sin(aa + 0.18) * (p.R + 4)); c.stroke(); } }
        const k = sh.hp / sh.maxhp; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, p.R - 9, a - hw * k, a + hw * k); c.stroke();
      }
      // jauge d'énergie (niveaux 4 et 5) et temps restant
      if (sh.emax) { const k = sh.energy / sh.emax; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 30, 0, PI2); c.stroke(); c.strokeStyle = k >= 1 ? '#ffffff' : '#ffd24a'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + PI2 * k); c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(-16, 34, 32, 5); c.fillStyle = rem < 2 ? '#ff8a6a' : '#9ad8ff'; c.fillRect(-15, 35, 30 * (rem / DUR), 3);
      c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.fillStyle = '#ffffff'; c.strokeText(rem.toFixed(1) + ' s', 0, 52); c.fillText(rem.toFixed(1) + ' s', 0, 52);
      c.restore();
    }
    if (g.shw) for (const w of g.shw) { const u = w.t / 0.6; c.strokeStyle = 'rgba(255,230,140,' + (1 - u) + ')'; c.lineWidth = 12 * (1 - u) + 2; c.beginPath(); c.arc(w.x, w.y, w.R * u, 0, PI2); c.stroke(); }
  };
  WB.SHV = { P: P, DUR: DUR, ZONE: ZONE, panelAng: panelAng, faceAng: faceAng };   // lu par cine2.js (dessin du bouclier)
  const u1 = WB.updateHands, d1 = WB.drawHands;
  WB.updateHands = function (dt) { u1(dt); WB.updateShields(dt); };
  WB.drawHands = function (ctx, g, time) { d1(ctx, g, time); WB.drawShields(ctx, g, time); };
})(window.WB);
WB.GUIDE.shield = ['Pomme verte', 'Bouclier de 10 s, jamais invincible. Recharge de 5 s après sa disparition.', ['Bouclier frontal : bloque ce qui vient de face, pas le dos ni les côtés.', 'Panneaux rotatifs : chacun bloque un impact.', 'Bouclier miroir : renvoie les projectiles à leur lanceur (parade ×2 dans les 0,4 premières secondes).', 'Absorbe les attaques dans une jauge, puis libère une explosion qui repousse et blesse.', 'Panneaux tout autour : blocage, renvoi, absorption et grande explosion. En équipe : couvre aussi les coéquipiers dans la zone.']];

// ===================== TÉLÉPORTATION : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, T = A.tp;
  const DUR = 10, RECH = 5, GHOST_LIFE = 4.5, TR = 380;
  const DIST = { 1: 240, 3: 240, 4: 240, 5: 260 };           // distance d'une téléportation directionnelle
  const MAXTP = { 1: 1, 2: 1, 3: 3, 4: 3, 5: 5 };           // téléportations par activation
  const WAVE = { R: 210, dmg: 70, knock: 650, stun: 0.4 };
  T.cd = function () { return (DUR + RECH) / WB.cdMul('tp'); };
  T.range = function (L) { return L === 1 ? DIST[1] : TR; };
  T.type = 'aim';
  T.desc = 'Fenêtre de 10 s, recharge 5 s. Niv.1 : une téléportation courte. Niv.2 : derrière un adversaire. Niv.3 : 3 téléportations. Niv.4 : images fantômes. Niv.5 : 5 téléportations et onde finale.';
  T.ai = { max: function () { return TR; }, min: 0, cond: function (f, ab, t, d) { return !f.tp && (f.hurtT > 0 || d < 160); } };

  // ---- vérification d'une destination : jamais dans un mur, l'eau, hors carte ou sur quelqu'un ; jamais en traversant un mur
  function freeSpot(g, f, x, y) {
    const w = g.world, r = f.r, TS = WB.TS;
    if (x < TS + r || y < TS + r || x > WB.WW - TS - r || y > WB.WH - TS - r) return false;
    if (w.solidAt(x, y) || w.codeAt(x, y) === 2) return false;
    const o = { x: x, y: y, r: r }; if (w.collide(o, g.walls)) return false;
    for (const t of g.F) if (t !== f && t.alive && !t.ghost && !(t.st.jump) && Math.hypot(t.x - x, t.y - y) < r + t.r * (t.scale || 1) - 2) return false;
    return true;
  }
  function pathClear(g, f, x, y) {
    const d = Math.hypot(x - f.x, y - f.y), n = Math.max(1, Math.ceil(d / 12));
    for (let i = 1; i <= n; i++) {
      const px = f.x + (x - f.x) * i / n, py = f.y + (y - f.y) * i / n;
      if (g.world.solidAt(px, py)) return false;
      for (const w of g.walls) if (Math.abs(px - w.x) < w.w / 2 + 2 && Math.abs(py - w.y) < w.h / 2 + 2) return false;
    }
    return true;
  }
  function spotDirection(g, f, L, dx, dy, m) {
    const full = DIST[L] * (m == null ? 1 : Math.max(0.5, Math.min(1, m)));
    for (let d = full; d >= 50; d -= 16) { const x = f.x + dx * d, y = f.y + dy * d; if (freeSpot(g, f, x, y) && pathClear(g, f, x, y)) return { x: x, y: y }; }
    return null;
  }
  function spotBehind(g, f, t) {
    const dd = Math.hypot(t.x - f.x, t.y - f.y) || 1, ux = (t.x - f.x) / dd, uy = (t.y - f.y) / dd, rr = (t.r || 16) * (t.scale || 1) + f.r + 12;
    for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
      const c = Math.cos(off), s = Math.sin(off), vx = ux * c - uy * s, vy = ux * s + uy * c, x = t.x + vx * rr, y = t.y + vy * rr;
      if (freeSpot(g, f, x, y) && pathClear(g, f, x, y)) return { x: x, y: y };
    }
    return null;
  }

  // ---- fantômes (visuels, sans collision, sans dégâts) ; les bots peuvent les prendre pour cible
  function addGhost(g, f, x, y) {
    g.tpGhosts = g.tpGhosts || [];
    g.tpGhosts.push({ id: 'ghost' + Math.random(), x: x, y: y, r: f.r, scale: f.scale || 1, owner: f, team: f.team, spec: f.spec, fx: f.face.x, fy: f.face.y, life: GHOST_LIFE, T: GHOST_LIFE,
      alive: true, decoy: true, kind: 'decoy', st: {}, dots: [], thralls: [], hp: 1e9, maxhp: 1e9, vx: 0, vy: 0, kx: 0, ky: 0, want: { x: 0, y: 0 } });
  }
  WB.tpBait = function (f, best, sight) {
    const g = G(); if (!g.tpGhosts || !g.tpGhosts.length || f.kind === 'thrall' || f.kind === 'golem') return null;
    const bait = f.ai && f.ai.bait; if (bait && bait.alive && bait.life > 0.5 && bait.team !== f.team) return bait;
    if (f.ai) f.ai.bait = null;
    for (const gh of g.tpGhosts) { if (!gh.alive || gh.team === f.team || gh.life < 1.2) continue; if (Math.hypot(gh.x - f.x, gh.y - f.y) < sight && Math.random() < 0.5) { f.ai.bait = gh; return gh; } }
    return null;
  };

  function fxOut(g, x, y, col) { g.tpFx = g.tpFx || []; g.tpFx.push({ x: x, y: y, t: 0, T: 0.45, out: col }); }

  function endTp(f, why) {
    const tp = f.tp; if (!tp) return; const g = G(); f.tp = null; if (tp.ab) { tp.ab.cd = RECH; tp.ab.n = 0; }
    if (why === 'time') g.text(f.x, f.y - 46, 'Faille refermée', '#e0b0ff', 14);
  }

  function destination(g, f, L, aim) {
    const bot = f.kind !== 'player';
    if (L === 2 || (L >= 3 && aim.target)) {
      const t = aim.target && aim.target.alive ? aim.target : g.nearest(f, TR); if (!t || t.decoy || Math.hypot(t.x - f.x, t.y - f.y) > TR + 40) return null;
      const s = spotBehind(g, f, t); return s ? { x: s.x, y: s.y, face: t } : null;
    }
    let dx = aim.x, dy = aim.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    if (bot) { const e = g.nearest(f, 600); if (e) { const d = Math.hypot(e.x - f.x, e.y - f.y) || 1; if (L === 1 || f.hurtT > 0) { dx = (f.x - e.x) / d; dy = (f.y - e.y) / d; } } }
    const s = spotDirection(g, f, L, dx, dy, aim.target ? 1 : aim.m); return s;
  }

  // une téléportation : instantanée, depuis et vers des points vérifiés
  function doTp(g, f, L, aim) {
    const d = destination(g, f, L, aim); if (!d) return false;
    const ox = f.x, oy = f.y;
    fxOut(g, ox, oy, '#c874ff'); g.tpFx.push({ x: d.x, y: d.y, t: 0, T: 0.5, inn: '#e8c8ff' });
    g.fx('ring', ox, oy, { r: 46, col: '#c874ff', life: 0.4, w: 5 }); g.fx('burst', ox, oy, { col: '#e0b0ff', n: 14, life: 0.5 });
    if (L >= 4) addGhost(g, f, ox, oy);
    f.x = d.x; f.y = d.y; f.vx = f.vy = 0; f.kx = f.ky = 0;
    if (d.face) { const dd = Math.hypot(d.face.x - f.x, d.face.y - f.y) || 1; f.face.x = (d.face.x - f.x) / dd; f.face.y = (d.face.y - f.y) / dd; f.aimLast = { x: f.face.x, y: f.face.y }; }
    g.fx('ring', f.x, f.y, { r: 40, col: '#ffffff', life: 0.35, w: 4 }); g.fx('burst', f.x, f.y, { col: '#e0b0ff', n: 14, life: 0.5 }); g.sfx('tp');
    return true;
  }

  T.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl; if (f.tp) return false;
    if (!doTp(g, f, L, aim)) return false;
    const tp = { L: L, ab: ab, age: 0, max: MAXTP[L], used: 1, waveUsed: false };
    f.tp = tp; ab.cd = DUR + RECH;
    if (tp.used >= tp.max && L < 5) tp.finish = true;        // la recharge est posée à l'image suivante (le moteur applique la sienne juste après le lancement)
  };

  // téléportations suivantes dans la fenêtre (niveaux 3 à 5) et onde finale
  WB.tpNext = function (f, ab, aim) {
    const g = G(), tp = f.tp; if (!tp || !g.canCast(f) || ab.gap > 0) return false;
    if (tp.used >= tp.max) return tp.L >= 5 ? WB.tpWave(f) : false;
    if (!doTp(g, f, tp.L, aim)) { if (f === g.player && WB.ui && WB.ui.showToast) WB.ui.showToast('Destination impossible', '#ffd0a0'); return false; }   // un échec ne consomme rien
    tp.used++; ab.gap = 0.3;
    if (tp.used >= tp.max && tp.L < 5) tp.finish = true;
    return true;
  };

  WB.tpWave = function (f) {
    const tp = f.tp; if (!tp || tp.L < 5 || tp.used < 1 || tp.waveUsed) return false; const g = G(); tp.waveUsed = true;
    g.fx('ring', f.x, f.y, { r: WAVE.R, col: '#c874ff', life: 0.6, w: 10 }); g.fx('ring', f.x, f.y, { r: WAVE.R * 0.6, col: '#ffffff', life: 0.4, w: 6 }); g.fx('burst', f.x, f.y, { col: '#e0b0ff', n: 28, life: 0.8 });
    g.tpWaves = g.tpWaves || []; g.tpWaves.push({ x: f.x, y: f.y, t: 0 });
    g.splash(f, f.x, f.y, WAVE.R, WAVE.dmg, 'tp', { knock: WAVE.knock, stun: WAVE.stun }); g.shake(8); g.sfx('boom'); g.text(f.x, f.y - 60, 'ONDE !', '#e8c8ff', 20);
    endTp(f, 'wave'); return true;
  };

  WB.updateTp = function (dt) {
    const g = G(); if (!g) return;
    for (const f of g.F) {
      const tp = f.tp; if (!tp) continue;
      if (!f.alive || f.respawnT > 0) { f.tp = null; continue; }
      tp.age += dt; const rem = DUR - tp.age; if (tp.ab) tp.ab.cd = Math.max(0.01, rem + RECH);
      if (tp.finish) { endTp(f, 'done'); continue; }
      if (rem <= 0) endTp(f, 'time');
    }
    if (g.tpGhosts) { for (const gh of g.tpGhosts) { gh.life -= dt; if (gh.life <= 0) gh.alive = false; } g.tpGhosts = g.tpGhosts.filter(function (gh) { return gh.alive; }); }
    if (g.tpFx) { for (const e of g.tpFx) e.t += dt; g.tpFx = g.tpFx.filter(function (e) { return e.t < e.T; }); }
    if (g.tpWaves) { for (const w of g.tpWaves) w.t += dt; g.tpWaves = g.tpWaves.filter(function (w) { return w.t < 0.6; }); }
  };

  WB.drawTp = function (c, g, time) {
    if (g.tpGhosts) for (const gh of g.tpGhosts) {
      const a = Math.min(1, gh.life / 1.5) * 0.55; c.save();
      c.fillStyle = 'rgba(200,116,255,' + (0.18 * a / 0.55) + ')'; c.beginPath(); c.ellipse(gh.x, gh.y + 14, 22, 9, 0, 0, PI2); c.fill();
      if (WB.drawBlob && gh.spec) WB.drawBlob(c, gh.spec, gh.x, gh.y + Math.sin(time * 3 + gh.x) * 1.5, 1, { t: time, walk: 0, moving: false, fx: gh.fx, fy: gh.fy, alpha: a, flash: false, hurt: false, arm: false, cast: 0, jump: 0 });
      c.globalAlpha = a; c.strokeStyle = '#d8a8ff'; c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath(); c.arc(gh.x, gh.y, 28, 0, PI2); c.stroke(); c.setLineDash([]); c.restore();
    }
    if (g.tpFx) for (const e of g.tpFx) {
      const u = e.t / e.T, col = e.out || e.inn; c.save(); c.globalAlpha = 1 - u;
      const h = 90 * (e.out ? (1 - u) : u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7), gr = c.createLinearGradient(0, e.y - h, 0, e.y + 20); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, col);
      c.fillStyle = gr; c.fillRect(e.x - 14 * (e.out ? 1 - u : 1), e.y - h, 28 * (e.out ? 1 - u : 1), h + 20);
      c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.ellipse(e.x, e.y + 14, 14 + 34 * (e.out ? u : 1 - u), 6 + 14 * (e.out ? u : 1 - u), 0, 0, PI2); c.stroke(); c.restore();
    }
    if (g.tpWaves) for (const w of g.tpWaves) { const u = w.t / 0.6; c.strokeStyle = 'rgba(210,150,255,' + (1 - u) + ')'; c.lineWidth = 12 * (1 - u) + 2; c.beginPath(); c.arc(w.x, w.y, WAVE.R * u, 0, PI2); c.stroke(); }
    for (const f of g.F) {
      const tp = f.tp; if (!tp || !f.alive) continue; const rem = Math.max(0, DUR - tp.age), left = tp.max - tp.used;
      c.save(); c.translate(f.x, f.y); c.strokeStyle = 'rgba(200,116,255,.55)'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(0, 0, 34, time * 2, time * 2 + PI2 * Math.max(0.08, rem / DUR)); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(-16, 34, 32, 5); c.fillStyle = rem < 2 ? '#ff8a6a' : '#d8a8ff'; c.fillRect(-15, 35, 30 * (rem / DUR), 3);
      c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.fillStyle = '#ffffff';
      const lab = (left > 0 ? left + (left > 1 ? ' TP · ' : ' TP · ') : tp.L >= 5 ? 'ONDE · ' : '') + rem.toFixed(1) + ' s'; c.strokeText(lab, 0, 52); c.fillText(lab, 0, 52); c.restore();
    }
  };
  const u2 = WB.updateHands, d2 = WB.drawHands;
  WB.updateHands = function (dt) { u2(dt); WB.updateTp(dt); };
  WB.drawHands = function (ctx, g, time) { d2(ctx, g, time); WB.drawTp(ctx, g, time); };
})(window.WB);
WB.GUIDE.tp = ['Fruit du dragon', 'Téléportation instantanée, sans jamais traverser un mur. Fenêtre de 10 s, recharge 5 s.', ['Une téléportation courte dans la direction choisie.', 'Tu apparais derrière l\'adversaire visé, face à lui.', 'Trois téléportations successives, une par commande.', 'Chaque téléportation laisse une image fantôme qui trompe les ennemis.', 'Cinq téléportations avec fantômes, puis une onde qui blesse et repousse (à toi de la déclencher).']];

// ===================== VITESSE : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, D = A.dash;
  const RUSH = 1700;                                              // vitesse de charge : celle du moteur existant (f.dash)
  const V = {
    1: { dmg: 24, knock: 220 },
    2: { dmg: 42, knock: 640 },
    3: { dmg: 40, knock: 440, wave: { R: 135, dmg: 20, knock: 320 } },
    4: { dmg: 50, knock: 110, strikes: 5 },
    5: { dmg: 60, fist: 11, fistEvery: 0.07, fistTime: 2.0, targets: 2 }
  };
  D.range = function (L) { return L >= 4 ? 330 : 290; };
  D.ai = { max: function (L) { return L >= 4 ? 330 : 290; }, min: 50, cond: function () { return true; } };
  D.desc = 'Charge automatique sur un adversaire. Niv.2 : plus fort et repousse. Niv.3 : onde de choc. Niv.4 : 5 frappes en chaîne sur des cibles différentes. Niv.5 : rafale de poings sur deux adversaires.';

  const valid = function (t) { return t.alive && !t.st.jump && !t.ghost && !t.decoy; };
  function pick(g, f, v) {
    const R = D.range(v.L), list = g.enemiesIn(f, f.x, f.y, R).filter(valid); if (!list.length) return null;
    let pool;
    if (v.L === 5) pool = list.filter(function (t) { return !v.used[t.id]; });                  // deux adversaires différents
    else if (v.L === 4) { pool = list.filter(function (t) { return t !== v.last; }); if (!pool.length) pool = list; }   // un autre adversaire si possible, sinon le même
    else pool = list;
    if (!pool.length) return null;
    if (v.L === 4) { const m = Math.min.apply(null, pool.map(function (t) { return v.count[t.id] || 0; })); pool = pool.filter(function (t) { return (v.count[t.id] || 0) === m; }); }   // répartition entre les adversaires
    pool.sort(function (a, b) { return Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y); });
    return pool[0];
  }
  function startRush(g, f, v, t) {
    v.tgt = t; v.phase = 'rush'; v.tt = 0;
    const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy) || 1, hit = new Set(); for (const o of g.F) hit.add(o.id);     // la charge ne blesse que par l'impact géré ici
    f.dash = { t: 9, dx: dx / d, dy: dy / d, hit: hit, dmg: 0, L: v.L, vit: true };
    g.fx('ring', f.x, f.y, { r: 30, col: '#ffe27a', life: 0.3, w: 5 }); g.sfx('dash');
  }
  function finish(g, f) { const v = f.vit; f.vit = null; if (f.dash && f.dash.vit) { f.dash = null; f.vx = f.vy = 0; } }

  D.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl; if (f.vit) return false;
    const v = { L: L, ab: ab, phase: 'rush', tt: 0, wait: 0, fails: 0, strikes: 0, total: L === 4 ? 5 : L === 5 ? 2 : 1, last: null, used: {}, count: {}, fT: 0, fN: 0, tgt: null };
    const t = pick(g, f, v); if (!t) return false;                                                // pas d'adversaire à portée : rien ne part, pas de charge
    f.vit = v; startRush(g, f, v, t);
  };

  function impact(g, f, v, t) {
    const L = v.L, c = V[L], dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    f.dash = null; f.vx = f.vy = 0;
    v.strikes++; v.last = t; v.count[t.id] = (v.count[t.id] || 0) + 1; v.used[t.id] = true;
    g.damage(t, c.dmg, f, 'dash'); if (c.knock) g.knock(t, ux, uy, c.knock);
    g.vitFx = g.vitFx || []; g.vitFx.push({ x: t.x - ux * t.r * 0.6, y: t.y - uy * t.r * 0.6, t: 0, T: 0.35, L: L, a: Math.atan2(uy, ux) });
    g.fx('burst', t.x, t.y, { col: '#ffe27a', n: 10 + 2 * L, life: 0.45 }); g.fx('ring', t.x, t.y, { r: 30 + 8 * L, col: '#ffffff', life: 0.25, w: 4 }); g.sfx('impact');
    g.shake(L >= 2 ? 3 + L : 2);
    if (L === 3) {
      const w = c.wave; g.vitWaves = g.vitWaves || []; g.vitWaves.push({ x: t.x, y: t.y, t: 0, R: w.R });
      g.splash(f, t.x, t.y, w.R, w.dmg, 'dash', { knock: w.knock }); g.shake(7); g.fx('ring', t.x, t.y, { r: w.R, col: '#ffd24a', life: 0.5, w: 9 });
    }
    if (L === 5) { v.phase = 'fists'; v.fT = 0; v.fN = 0; v.fAcc = 0; g.status(t, 'stun', c.fistTime + 0.2); return; }
    if (v.strikes >= v.total) { finish(g, f); return; }
    v.phase = 'wait'; v.wait = 0.12;
  }

  WB.updateVit = function (dt) {
    const g = G(); if (!g) return;
    for (const f of g.F) {
      const v = f.vit; if (!v) continue;
      if (!f.alive || f.respawnT > 0 || f.st.stun > 0 || f.st.frozen > 0 || g.over) { f.vit = null; if (f.dash && f.dash.vit) f.dash = null; continue; }
      f.st.root = Math.max(f.st.root || 0, 0.1);
      if (v.phase === 'rush') {
        const t = v.tgt; v.tt += dt;
        if (!t || !valid(t)) { f.dash = null; const n = pick(g, f, v); if (!n || ++v.fails > 4) { finish(g, f); continue; } startRush(g, f, v, n); continue; }
        const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy) || 1;
        if (f.dash) { f.dash.dx = dx / d; f.dash.dy = dy / d; f.dash.t = 9; }
        if (d < f.r + t.r * (t.scale || 1) + 9) { impact(g, f, v, t); continue; }
        if (v.tt > 0.6) { f.dash = null; const n = pick(g, f, v); if (!n || ++v.fails > 4) { finish(g, f); continue; } startRush(g, f, v, n); }    // charge bloquée : on recible, jamais de boucle infinie
      } else if (v.phase === 'wait') {
        v.wait -= dt; if (v.wait <= 0) { const n = pick(g, f, v); if (!n) { finish(g, f); continue; } startRush(g, f, v, n); }
      } else if (v.phase === 'fists') {
        const t = v.tgt, c = V[5]; v.fT += dt;
        if (!t || !valid(t)) { v.fT = c.fistTime; }
        else {
          t.st.stun = Math.max(t.st.stun || 0, 0.3);                                                  // étourdi pendant toute la rafale
          v.fAcc = (v.fAcc || 0) + dt;
          while (v.fAcc >= c.fistEvery) { v.fAcc -= c.fistEvery; v.fN++; g.damage(t, c.fist, f, 'dash'); if (v.fN % 3 === 0) { g.fx('burst', t.x + (Math.random() - 0.5) * 20, t.y + (Math.random() - 0.5) * 20, { col: '#fff3a0', n: 4, life: 0.25 }); g.sfx('hit'); } }
        }
        if (v.fT >= c.fistTime) {
          if (t && t.st.stun > 0.3) t.st.stun = 0.3;
          if (v.strikes >= v.total) { finish(g, f); continue; }
          const n = pick(g, f, v); if (!n) { finish(g, f); continue; }                                   // pas de second adversaire : on termine normalement
          startRush(g, f, v, n);
        }
      }
    }
    if (g.vitFx) { for (const e of g.vitFx) e.t += dt; g.vitFx = g.vitFx.filter(function (e) { return e.t < e.T; }); }
    if (g.vitWaves) { for (const w of g.vitWaves) w.t += dt; g.vitWaves = g.vitWaves.filter(function (w) { return w.t < 0.55; }); }
  };

  WB.drawVit = function (c, g, time) {
    if (g.vitWaves) for (const w of g.vitWaves) {
      const u = w.t / 0.55, r = w.R * (0.15 + 0.85 * u), gr = c.createRadialGradient(w.x, w.y, r * 0.6, w.x, w.y, r); gr.addColorStop(0, 'rgba(255,226,122,0)'); gr.addColorStop(1, 'rgba(255,226,122,' + 0.35 * (1 - u) + ')');
      c.fillStyle = gr; c.beginPath(); c.arc(w.x, w.y, r, 0, PI2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,' + (1 - u) + ')'; c.lineWidth = 10 * (1 - u) + 2; c.beginPath(); c.arc(w.x, w.y, r, 0, PI2); c.stroke();
      c.strokeStyle = 'rgba(255,210,74,' + (0.8 * (1 - u)) + ')'; c.lineWidth = 5 * (1 - u) + 1; c.beginPath(); c.arc(w.x, w.y, r * 0.72, 0, PI2); c.stroke();
    }
    if (g.vitFx) for (const e of g.vitFx) {
      const u = e.t / e.T; c.save(); c.translate(e.x, e.y); c.globalAlpha = 1 - u; c.strokeStyle = '#fff3a0'; c.lineWidth = 3; c.lineCap = 'round';
      for (let k = 0; k < 8; k++) { const a = k / 8 * PI2 + e.a, r0 = 8 + 14 * u, r1 = 20 + 22 * u + 6 * e.L; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } c.restore();
    }
    for (const f of g.F) {
      const v = f.vit; if (!v || !f.alive) continue;
      if (f.dash && f.dash.vit) {                                    // traînées de vitesse en plus des effets déjà présents
        c.save(); c.strokeStyle = 'rgba(255,226,122,.7)'; c.lineWidth = 3; c.lineCap = 'round';
        for (let k = -2; k <= 2; k++) { const px = -f.dash.dy * k * 8, py = f.dash.dx * k * 8, len = 70 + 30 * (2 - Math.abs(k)); c.beginPath(); c.moveTo(f.x + px, f.y + py); c.lineTo(f.x + px - f.dash.dx * len, f.y + py - f.dash.dy * len); c.stroke(); } c.restore();
      }
      if (v.phase === 'fists' && v.tgt && v.tgt.alive) {
        const t = v.tgt, a0 = Math.atan2(t.y - f.y, t.x - f.x), dist = Math.hypot(t.x - f.x, t.y - f.y), n = 7;
        c.save();
        for (let k = 0; k < n; k++) {
          const p = (time * 8.5 + k / n) % 1, u = Math.sin(p * Math.PI), sp = (k / (n - 1) - 0.5) * 1.5, a = a0 + sp * 0.55, reach = Math.max(8, dist - t.r * 0.7 - f.r) , len = f.r + 4 + reach * u;
          const fx = f.x + Math.cos(a) * len, fy = f.y + Math.sin(a) * len + sp * 10;
          c.strokeStyle = 'rgba(255,240,200,' + (0.5 * u) + ')'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r + sp * 10); c.lineTo(fx, fy); c.stroke();
          c.fillStyle = k % 2 ? '#ff7a5a' : '#ffb04a'; c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath(); c.arc(fx, fy, 9 + 3 * u, 0, PI2); c.fill(); c.stroke();
          if (u > 0.85) { c.strokeStyle = '#fff3a0'; c.lineWidth = 2.5; for (let q = 0; q < 5; q++) { const aa = q / 5 * PI2 + time * 9; c.beginPath(); c.moveTo(fx + Math.cos(aa) * 10, fy + Math.sin(aa) * 10); c.lineTo(fx + Math.cos(aa) * 20, fy + Math.sin(aa) * 20); c.stroke(); } }
        }
        c.restore();
      }
    }
  };
  const u3 = WB.updateHands, d3 = WB.drawHands;
  WB.updateHands = function (dt) { u3(dt); WB.updateVit(dt); };
  WB.drawHands = function (ctx, g, time) { d3(ctx, g, time); WB.drawVit(ctx, g, time); };
})(window.WB);

// ===================== INVISIBILITÉ : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, I = A.invis;
  const R1 = 420, R2 = 520, R3 = 700;                 // portées de détection niveaux 1, 2, 3 et 4
  const D1 = { dir: 60, ind: 24 };                     // niveau 1 : dégâts directs / indirects (attaquant)
  const D2 = { dir: 55, ind: 20, rad: 150, cap: 0.8 }; // niveau 2 : l'indirect cumulé reste sous 80 % du direct
  const GB = { R: 200, max: 100, min: 30, wind: 0.45 }; // bombe géante : dégâts de 100 au centre à 30 au bord
  const DV_LIFE = 12;                                  // la copie disparaît d'elle-même après 12 s si elle n'a pas été détruite
  const DOME = { R: 250, dur: 10, rech: 3 };
  const SB = { R: 95, dmg: 58, knock: 420 };           // bombe spéciale du niveau 5 (bombe normale : rayon 74, 32 dégâts)
  const FUSE = 25;                                     // une bombe piégée jamais déclenchée se désamorce au bout de 25 s

  I.type = 'zone';
  I.cd = function (L) { return (L >= 5 ? DOME.dur + DOME.rech : 9) / WB.cdMul('invis'); };
  I.range = function (L) { return L >= 5 ? DOME.R : L >= 3 ? R3 : L === 2 ? R2 : R1; };
  I.desc = 'Niv.1 : bombe piégée derrière l\'ennemi le plus proche. Niv.2 : une bombe sur chaque ennemi de la zone. Niv.3 : bombe géante. Niv.4 : bombe géante et double vie. Niv.5 : domaine des ténèbres de 10 s.';
  I.ai = { max: function (L) { return L >= 5 ? 330 : L >= 3 ? 560 : L === 2 ? 480 : 380; }, min: 0, cond: function (f, ab, t, d) { return ab.lvl >= 5 ? (f.hurtT > 0 || d < 300) : true; } };

  function foe(f, t) { return t && t.alive && t.team !== f.team && !t.st.jump && !t.ghost && !t.decoy && !(t.respawnT > 0) && (t.kind === 'player' || t.kind === 'bot' || t.kind === 'boss' || t.kind === 'minion'); }
  function foes(g, f, x, y, r) { const o = []; for (const t of g.F) if (foe(f, t) && Math.hypot(t.x - x, t.y - y) <= r) o.push(t); return o; }
  function toast(f, m) { if (f === G().player && WB.ui && WB.ui.showToast) WB.ui.showToast(m, '#ffd0a0'); }
  function resolve(s) { if (s && (s.kind === 'thrall' || s.kind === 'golem') && s.owner) return s.owner; if (s && s.thrall && s.thrall.owner) return s.thrall.owner; return s; }

  // ---- destination vérifiée : jamais dans un mur, l'eau, hors carte ou sur quelqu'un
  function freeSpot(g, f, x, y) {
    const w = g.world, r = f.r, TS = WB.TS;
    if (x < TS + r || y < TS + r || x > WB.WW - TS - r || y > WB.WH - TS - r) return false;
    if (w.solidAt(x, y) || w.codeAt(x, y) === 2) return false;
    if (w.collide({ x: x, y: y, r: r }, g.walls)) return false;
    for (const t of g.F) if (t !== f && t.alive && !t.ghost && !t.st.jump && Math.hypot(t.x - x, t.y - y) < r + t.r * (t.scale || 1) - 2) return false;
    return true;
  }
  function spotBehind(g, f, t) {
    const dd = Math.hypot(t.x - f.x, t.y - f.y) || 1, ux = (t.x - f.x) / dd, uy = (t.y - f.y) / dd, rr = (t.r || 16) * (t.scale || 1) + f.r + 12;
    // "derrière" = côté opposé à celui d'où l'on vient ; on essaie d'abord l'arrière réel de la cible (sa direction de regard)
    const fx = t.face ? t.face.x : ux, fy = t.face ? t.face.y : uy, lst = [[-fx, -fy], [ux, uy]];
    for (const b of lst) for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.4]) {
      const c = Math.cos(off), s = Math.sin(off), vx = b[0] * c - b[1] * s, vy = b[0] * s + b[1] * c, x = t.x + vx * rr, y = t.y + vy * rr;
      if (freeSpot(g, f, x, y)) return { x: x, y: y };
    }
    return null;
  }
  function blink(g, f, x, y, face) {
    g.fx('ring', f.x, f.y, { r: 40, col: '#8a90d8', life: 0.35, w: 5 }); g.fx('burst', f.x, f.y, { col: '#cfd6ff', n: 12, life: 0.5 });
    f.x = x; f.y = y; f.vx = f.vy = 0; f.kx = f.ky = 0;
    if (face) { const dd = Math.hypot(face.x - x, face.y - y) || 1; f.face.x = (face.x - x) / dd; f.face.y = (face.y - y) / dd; f.aimLast = { x: f.face.x, y: f.face.y }; }
    g.fx('ring', x, y, { r: 36, col: '#ffffff', life: 0.3, w: 4 }); g.fx('burst', x, y, { col: '#aab4e8', n: 12, life: 0.5 }); g.sfx('tp'); f.armT = 0.4;
  }

  // ---- bombe piégée attachée à un adversaire (une seule par porteur, une seule explosion)
  function attach(g, owner, t, L, group) {
    t.sBomb = { owner: owner, L: L, age: 0, group: group || null, done: false };
    g.fx('ring', t.x, t.y, { r: 30, col: '#ff7a5a', life: 0.4, w: 4 }); g.text(t.x, t.y - 40, 'BOMBE', '#ff9a7a', 13);
  }
  function explodeBomb(c, trigger, attacker) {
    const b = c.sBomb; if (!b || b.done) return; b.done = true; c.sBomb = null; const g = G();
    g.fx('boom', c.x, c.y, { life: 0.5 }); g.fx('ring', c.x, c.y, { r: 70, col: '#ff8a5a', life: 0.4, w: 7 }); g.sfx('boom'); g.shake(6);
    WB.__inBomb = true;
    try {
      if (c.alive) g.damage(c, D1.dir, b.owner, 'invis', {});
      if (trigger === 'attack' && attacker && attacker.alive && attacker !== c) { g.fx('ring', attacker.x, attacker.y, { r: 36, col: '#ff8a5a', life: 0.35, w: 5 }); g.damage(attacker, D1.ind, b.owner, 'invis', {}); }
    } finally { WB.__inBomb = false; }
  }
  // explosion simultanée de plusieurs bombes (niveau 2) : un seul calcul, un seul appel de dégâts par victime
  function detonateGroup(owner, list) {
    const g = G(), cs = list.filter(function (c) { return c.alive && c.sBomb && !c.sBomb.done; }), dmg = new Map();
    for (const c of cs) dmg.set(c, D2.dir);
    for (const a of cs) for (const b of cs) if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) <= D2.rad) dmg.set(b, Math.min(D2.dir * (1 + D2.cap), dmg.get(b) + D2.ind));
    for (const c of cs) { c.sBomb.done = true; c.sBomb = null; g.fx('boom', c.x, c.y, { life: 0.5 }); g.fx('ring', c.x, c.y, { r: D2.rad, col: '#ff8a5a', life: 0.45, w: 7 }); }
    if (cs.length) { g.sfx('boom'); g.shake(9); }
    WB.__inBomb = true;
    try { for (const c of cs) if (c.alive) g.damage(c, dmg.get(c), owner, 'invis', {}); } finally { WB.__inBomb = false; }
  }

  // ---- niveau 1
  function castL1(f, ab, aim) {
    const g = G(); let t = aim && aim.target && foe(f, aim.target) && Math.hypot(aim.target.x - f.x, aim.target.y - f.y) <= R1 ? aim.target : g.nearest(f, R1);
    if (!t || !foe(f, t)) { toast(f, 'Aucun adversaire à portée'); return false; }
    const sp = spotBehind(g, f, t); if (!sp) { toast(f, 'Pas de place derrière la cible'); return false; }
    blink(g, f, sp.x, sp.y, t); f.st.invis = 0.6; f.st.invuln = Math.max(f.st.invuln || 0, 0.6);
    attach(g, f, t, 1, null); return true;
  }

  // ---- niveau 2 : séquence automatique de pose
  function castL2(f, ab) {
    const g = G(), tg = foes(g, f, f.x, f.y, R2); if (!tg.length) { toast(f, 'Aucun adversaire à portée'); return false; }
    const order = [], rest = tg.slice(); let cx = f.x, cy = f.y;
    while (rest.length) { let bi = 0, bd = 1e9; rest.forEach(function (t, i) { const d = Math.hypot(t.x - cx, t.y - cy); if (d < bd) { bd = d; bi = i; } }); const t = rest.splice(bi, 1)[0]; order.push(t); cx = t.x; cy = t.y; }
    g.invSeqs = g.invSeqs || []; g.invSeqs.push({ f: f, order: order, i: 0, t: 0, placed: [] });
    f.seqLock = true; f.st.invis = 0.3; f.st.invuln = Math.max(f.st.invuln || 0, 0.3); f.vx = f.vy = 0; return true;
  }
  function stepSeq(g, s, dt) {
    const f = s.f;
    if (!f.alive || f.respawnT > 0) { f.seqLock = false; detonateGroup(f, s.placed); return true; }
    f.st.invis = Math.max(f.st.invis, 0.3); f.st.invuln = Math.max(f.st.invuln || 0, 0.3); f.vx = f.vy = 0;
    s.t -= dt;
    while (s.t <= 0 && s.i < s.order.length) {
      const t = s.order[s.i++]; if (!foe(f, t)) continue;       // cible éliminée ou disparue : on passe à la suivante
      const sp = spotBehind(g, f, t); if (sp) blink(g, f, sp.x, sp.y, t);
      attach(g, f, t, 2, s); s.placed.push(t); s.t += 0.32;
    }
    if (s.i >= s.order.length && s.t <= 0) { f.seqLock = false; f.st.invis = 0; f.st.invuln = Math.max(f.st.invuln || 0, 0.2); g.fx('ring', f.x, f.y, { r: 44, col: '#ffffff', life: 0.35, w: 5 }); detonateGroup(f, s.placed); return true; }
    return false;
  }

  // ---- niveaux 3 et 4 : bombe géante vers le plus gros regroupement
  function bestCluster(g, f) {
    const c = foes(g, f, f.x, f.y, R3); if (!c.length) return null; let best = null;
    for (const a of c) {
      const mem = c.filter(function (b) { return Math.hypot(b.x - a.x, b.y - a.y) <= GB.R * 0.9; });
      const dd = Math.hypot(a.x - f.x, a.y - f.y), sc = mem.length * 10000 - dd;
      if (!best || sc > best.sc) best = { sc: sc, mem: mem, a: a };
    }
    let x = 0, y = 0; for (const m of best.mem) { x += m.x; y += m.y; } x /= best.mem.length; y /= best.mem.length;
    if (g.world.solidAt(x, y)) { x = best.a.x; y = best.a.y; }
    return { x: x, y: y, n: best.mem.length };
  }
  function castBig(f, ab) {
    const g = G(), cl = bestCluster(g, f); if (!cl) { toast(f, 'Aucun adversaire à portée'); return false; }
    g.gBombs = g.gBombs || []; g.gBombs.push({ f: f, L: ab.lvl, state: 'wind', t: 0, tx: cl.x, ty: cl.y, x: f.x, y: f.y, u: 0, T: 0.8, h: 0 });
    f.st.invis = GB.wind + 0.3; f.st.invuln = Math.max(f.st.invuln || 0, GB.wind + 0.3); f.armT = 0.5;
    g.fx('ring', f.x, f.y, { r: 50, col: '#8a90d8', life: 0.5, w: 6 });
    if (ab.lvl >= 4 && !f.dv) { f.dv = { hp: Math.max(60, f.hp), max: Math.max(60, f.hp), t: 0 }; g.fx('ring', f.x, f.y, { r: 60, col: '#7affe0', life: 0.5, w: 6 }); g.text(f.x, f.y - 50, 'DOUBLE VIE', '#7affe0', 16); }
    return true;
  }
  function stepBig(g, b, dt) {
    const f = b.f;
    if (b.state === 'wind') {
      if (!f.alive || f.respawnT > 0) return true;
      b.t += dt; b.x = f.x; b.y = f.y; b.h = Math.min(1, b.t / GB.wind);
      if (b.t >= GB.wind) {
        const cl = bestCluster(g, f); if (cl) { b.tx = cl.x; b.ty = cl.y; }
        b.x0 = f.x; b.y0 = f.y; b.T = Math.max(0.7, Math.hypot(b.tx - f.x, b.ty - f.y) / 360); b.u = 0; b.state = 'fly'; g.sfx('throw');
      }
      return false;
    }
    b.u += dt / b.T; const u = Math.min(1, b.u); b.x = b.x0 + (b.tx - b.x0) * u; b.y = b.y0 + (b.ty - b.y0) * u;
    if (b.u < 1) return false;
    g.fx('boom', b.tx, b.ty, { life: 0.8 }); g.fx('boom', b.tx + 40, b.ty - 20, { life: 0.7 }); g.fx('boom', b.tx - 40, b.ty + 20, { life: 0.7 });
    g.fx('ring', b.tx, b.ty, { r: GB.R, col: '#ff7a3a', life: 0.55, w: 14 }); g.fx('ring', b.tx, b.ty, { r: GB.R * 0.6, col: '#ffe27a', life: 0.4, w: 9 }); g.fx('burst', b.tx, b.ty, { col: '#ffb060', n: 40, life: 0.9 });
    g.invWaves = g.invWaves || []; g.invWaves.push({ x: b.tx, y: b.ty, t: 0 }); g.sfx('boom'); g.shake(14);
    for (const t of g.F) {
      if (!foe(f, t)) continue; const d = Math.hypot(t.x - b.tx, t.y - b.ty); if (d - t.r * (t.scale || 1) > GB.R) continue;
      const k = Math.max(0, Math.min(1, (d - t.r * 0.5) / GB.R)), dmg = GB.max - (GB.max - GB.min) * k;
      g.damage(t, dmg, f, 'invis', {}); const dd = d || 1; g.knock(t, (t.x - b.tx) / dd, (t.y - b.ty) / dd, 520 * (1 - 0.6 * k));
    }
    return true;
  }

  // ---- niveau 5 : domaine des ténèbres
  function castDome(f, ab) {
    const g = G(); if (f.dome) return false;
    f.dome = { t: 0, ab: ab }; ab.cd = DOME.dur + DOME.rech;
    g.fx('ring', f.x, f.y, { r: DOME.R, col: '#2a2e50', life: 0.7, w: 14 }); g.fx('burst', f.x, f.y, { col: '#6a6f9a', n: 24, life: 0.8 }); g.text(f.x, f.y - 56, 'DOMAINE DES TÉNÈBRES', '#b8bfff', 15); g.shake(4);
    return true;
  }
  function endDome(f, why) {
    const d = f.dome; if (!d) return; f.dome = null; if (d.ab) { d.ab.cd = DOME.rech; d.ab.n = 0; }
    if (why === 'time') G().text(f.x, f.y - 46, 'Ténèbres dissipées', '#b8bfff', 14);
  }
  // l'attaquant situé dans la bulle ne peut pas verrouiller le porteur : ses attaques passent à côté
  WB.domeMiss = function (src, t) {
    if (!t || !t.dome || !src) return false; const s = resolve(src); if (!s || s.team === t.team) return false;
    return Math.hypot(s.x - t.x, s.y - t.y) < DOME.R;
  };
  // bombe spéciale (niveau 5) : illimitée, ne touche jamais au stock de bombes normales
  function throwSpecial(f, aim) {
    const g = G(); if (!f.alive || f.bombCd > 0 || f.st.frozen > 0 || f.st.jump || f.dash || f.seqLock) return false;
    f.bombCd = 0.7; const d = Math.max(90, Math.min(400, (aim.m == null ? 0.6 : aim.m) * 400)), a = Math.atan2(aim.y, aim.x);
    let tx = f.x + Math.cos(a) * d, ty = f.y + Math.sin(a) * d, lx = f.x, ly = f.y; const n = Math.ceil(d / 20);
    for (let i = 1; i <= n; i++) { const x = f.x + Math.cos(a) * d * i / n, y = f.y + Math.sin(a) * d * i / n; if (g.world.solidAt(x, y)) { tx = lx; ty = ly; break; } lx = x; ly = y; }
    g.sBombs = g.sBombs || []; g.sBombs.push({ f: f, x0: f.x, y0: f.y, x: f.x, y: f.y, tx: tx, ty: ty, u: 0, T: Math.max(0.28, Math.hypot(tx - f.x, ty - f.y) / 420) });
    g.sfx('throw'); f.armT = 0.3; f.aimLast = { x: aim.x, y: aim.y }; return true;
  }

  I.cast = function (f, ab, aim) {
    const L = ab.lvl; if (f.seqLock) return false;
    if (L === 1) return castL1(f, ab, aim);
    if (L === 2) return castL2(f, ab);
    if (L <= 4) return castBig(f, ab);
    return castDome(f, ab);
  };

  // ---- branchements non intrusifs sur le moteur (posés une fois, à la première image)
  function install(g) {
    if (g.__invInstalled) return; g.__invInstalled = true;
    const dmg0 = g.damage, use0 = g.useSlot, spl0 = g.splash, vis0 = g.visibleTo, thr0 = g.throwBomb;
    g.damage = function (t, amt, src, ab, opt) {
      opt = opt || {};
      if (!t.alive || !(amt > 0)) return dmg0.call(g, t, amt, src, ab, opt);
      if (t.dome && src && !opt.dot && WB.domeMiss(src, t)) { g.text(t.x, t.y - 34, 'Raté', '#b8bfff', 13); g.fx('burst', t.x, t.y, { col: '#4a4f80', n: 4, life: 0.3 }); return; }
      const s = resolve(src), trig = t.sBomb && !t.sBomb.group && !WB.__inBomb && !opt.dot && s && s !== t && s.team !== t.team && s.team !== t.sBomb.owner.team;
      const dv = t.dv && t.dv.hp > 0 && !(t.st.shield > 0 || t.st.jump || t.st.invuln > 0) ? t.dv : null;
      if (dv) {
        const real = t.hp; t.hp = real + 1e6; dmg0.call(g, t, amt, src, ab, opt); const lost = real + 1e6 - t.hp; t.hp = real; dv.hp -= lost;
        if (dv.hp <= 0 && t.dv === dv) { t.dv = null; g.fx('burst', t.x, t.y, { col: '#7affe0', n: 24, life: 0.7 }); g.fx('ring', t.x, t.y, { r: 60, col: '#7affe0', life: 0.5, w: 8 }); g.text(t.x, t.y - 56, 'Copie détruite', '#7affe0', 15); t.st.invuln = Math.max(t.st.invuln || 0, 0.5); g.sfx('boom'); }
      } else dmg0.call(g, t, amt, src, ab, opt);
      if (trig && t.sBomb) explodeBomb(t, 'attack', s);
    };
    g.useSlot = function (f, i, aim) {
      if (f.seqLock) return false;
      const had = f.sBomb && !f.sBomb.group ? f.sBomb : null, r = use0.call(g, f, i, aim);
      if (r && had && f.sBomb === had) explodeBomb(f, 'ability', null);
      return r;
    };
    g.splash = function (f, x, y, r, d, ab, o) {
      const hid = []; for (const t of g.F) if (t.dome && !t.st.jump && t.alive && WB.domeMiss(f, t)) { t.st.jump = 1; hid.push(t); }
      try { return spl0.call(g, f, x, y, r, d, ab, o); } finally { for (const t of hid) t.st.jump = 0; }
    };
    g.visibleTo = function (f, t) { if (t.dome && f !== t && f.team !== t.team && Math.hypot(f.x - t.x, f.y - t.y) < DOME.R) return false; return vis0.call(g, f, t); };
    g.throwBomb = function (f, aim) { if (f.dome && f.alive) return throwSpecial(f, aim); return thr0.call(g, f, aim); };
  }

  WB.updateInvis = function (dt) {
    const g = G(); if (!g || !g.F) return; install(g);
    for (const f of g.F) {
      if (f.sBomb) { f.sBomb.age += dt; if (!f.alive || f.respawnT > 0 || (f.sBomb.age > FUSE && !f.sBomb.group)) f.sBomb = null; }
      if (f.dv) { f.dv.t += dt; if (!f.alive || f.respawnT > 0 || f.dv.t > DV_LIFE) { if (f.alive && f.dv.hp > 0) g.fx('burst', f.x, f.y, { col: '#7affe0', n: 10, life: 0.5 }); f.dv = null; } }
      if (f.seqLock && !(g.invSeqs && g.invSeqs.some(function (s) { return s.f === f; }))) f.seqLock = false;
      const d = f.dome; if (!d) continue;
      if (!f.alive || f.respawnT > 0) { f.dome = null; continue; }
      d.t += dt; if (d.ab) d.ab.cd = Math.max(0.01, DOME.dur - d.t + DOME.rech);
      if (d.t >= DOME.dur) endDome(f, 'time');
    }
    if (g.invSeqs) g.invSeqs = g.invSeqs.filter(function (s) { return !stepSeq(g, s, dt); });
    if (g.gBombs) g.gBombs = g.gBombs.filter(function (b) { return !stepBig(g, b, dt); });
    if (g.sBombs) g.sBombs = g.sBombs.filter(function (b) {
      b.u += dt / b.T; const u = Math.min(1, b.u); b.x = b.x0 + (b.tx - b.x0) * u; b.y = b.y0 + (b.ty - b.y0) * u; if (b.u < 1) return true;
      g.splash(b.f, b.tx, b.ty, SB.R, SB.dmg, 'invis', { knock: SB.knock }); g.fx('boom', b.tx, b.ty, { life: 0.55 }); g.fx('ring', b.tx, b.ty, { r: SB.R, col: '#8a90ff', life: 0.4, w: 7 }); g.sfx('boom'); g.shake(6); return false;
    });
    if (g.invWaves) { for (const w of g.invWaves) w.t += dt; g.invWaves = g.invWaves.filter(function (w) { return w.t < 0.7; }); }
  };

  WB.drawInvis = function (c, g, time) {
    for (const f of g.F) {
      const d = f.dome; if (!d || !f.alive) continue;
      const rem = Math.max(0, DOME.dur - d.t), fade = Math.min(1, d.t / 0.4, rem / 0.5 + 0.0), R = DOME.R * (0.6 + 0.4 * Math.min(1, d.t / 0.35));
      c.save(); const gr = c.createRadialGradient(f.x, f.y, R * 0.15, f.x, f.y, R); gr.addColorStop(0, 'rgba(8,8,24,' + 0.25 * fade + ')'); gr.addColorStop(0.75, 'rgba(6,6,20,' + 0.5 * fade + ')'); gr.addColorStop(1, 'rgba(2,2,12,' + 0.72 * fade + ')');
      c.fillStyle = gr; c.beginPath(); c.arc(f.x, f.y, R, 0, PI2); c.fill();
      c.strokeStyle = 'rgba(150,160,255,' + (0.45 + 0.2 * Math.sin(time * 4)) * fade + ')'; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -time * 20; c.beginPath(); c.arc(f.x, f.y, R, 0, PI2); c.stroke(); c.setLineDash([]);
      for (let i = 0; i < 14; i++) { const a = time * 0.4 + i * PI2 / 14, rr = R * (0.35 + 0.6 * ((i * 0.37 + time * 0.15) % 1)); c.fillStyle = 'rgba(160,170,255,' + 0.25 * fade + ')'; c.beginPath(); c.arc(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr, 2.5, 0, PI2); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(f.x - 18, f.y + 38, 36, 5); c.fillStyle = rem < 2 ? '#ff8a6a' : '#b8bfff'; c.fillRect(f.x - 17, f.y + 39, 34 * (rem / DOME.dur), 3);
      c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.fillStyle = '#fff'; const lab = rem.toFixed(1) + ' s'; c.strokeText(lab, f.x, f.y + 56); c.fillText(lab, f.x, f.y + 56); c.restore();
    }
    for (const f of g.F) {
      if (f.sBomb && f.alive) { const b = f.sBomb, h = f.r * (f.scale || 1) + 14, bl = Math.floor(time * (b.group ? 4 : 8)) % 2; c.save(); c.globalAlpha = b.group ? 0.8 : 1; WB.drawIcon(c, 'bomb', f.x, f.y - h, 20); c.strokeStyle = bl ? '#ff5a3a' : '#ffb08a'; c.lineWidth = 2; c.beginPath(); c.arc(f.x, f.y - h, 14, 0, PI2); c.stroke(); c.restore(); }
      if (f.dv && f.alive) {
        const dv = f.dv, R = f.r * (f.scale || 1) + 10, p = Math.max(0, dv.hp / dv.max); c.save(); c.strokeStyle = 'rgba(122,255,224,' + (0.55 + 0.25 * Math.sin(time * 6)) + ')'; c.lineWidth = 3; c.setLineDash([5, 4]); c.beginPath(); c.arc(f.x, f.y, R + 4, 0, PI2); c.stroke(); c.setLineDash([]);
        c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(f.x - 20, f.y - R - 22, 40, 5); c.fillStyle = '#7affe0'; c.fillRect(f.x - 19, f.y - R - 21, 38 * p, 3);
        c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.fillStyle = '#d8fff6'; c.strokeText('COPIE', f.x, f.y - R - 26); c.fillText('COPIE', f.x, f.y - R - 26); c.restore();
      }
    }
    if (g.gBombs) for (const b of g.gBombs) {
      c.save();
      if (b.state === 'wind') { const f = b.f, sz = 20 + 54 * b.h; c.globalAlpha = 0.5 + 0.5 * b.h; WB.drawIcon(c, 'bomb', f.x, f.y - 52 - 14 * b.h, sz); }
      else { const u = Math.min(1, b.u), h = Math.sin(u * Math.PI) * 120; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(b.x, b.y + 8, 26, 10, 0, 0, PI2); c.fill();
        c.strokeStyle = 'rgba(255,110,50,.6)'; c.lineWidth = 3; c.setLineDash([6, 8]); c.beginPath(); c.arc(b.tx, b.ty, GB.R, 0, PI2); c.stroke(); c.setLineDash([]);
        c.fillStyle = 'rgba(255,90,40,.08)'; c.beginPath(); c.arc(b.tx, b.ty, GB.R, 0, PI2); c.fill(); WB.drawIcon(c, 'bomb', b.x, b.y - h - 20, 74); }
      c.restore();
    }
    if (g.sBombs) for (const b of g.sBombs) { const u = Math.min(1, b.u), h = Math.sin(u * Math.PI) * 46; c.save(); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(b.x, b.y + 6, 10, 4, 0, 0, PI2); c.fill(); c.strokeStyle = 'rgba(140,150,255,.5)'; c.lineWidth = 2; c.setLineDash([3, 6]); c.beginPath(); c.arc(b.tx, b.ty, SB.R, 0, PI2); c.stroke(); c.setLineDash([]); c.shadowColor = '#8a90ff'; c.shadowBlur = 12; WB.drawIcon(c, 'bomb', b.x, b.y - h, 28); c.restore(); }
    if (g.invWaves) for (const w of g.invWaves) { const u = w.t / 0.7; c.strokeStyle = 'rgba(255,140,70,' + (1 - u) + ')'; c.lineWidth = 16 * (1 - u) + 2; c.beginPath(); c.arc(w.x, w.y, GB.R * Math.min(1, u * 1.4), 0, PI2); c.stroke(); }
  };
  const u3 = WB.updateHands, d3 = WB.drawHands;
  WB.updateHands = function (dt) { u3(dt); WB.updateInvis(dt); };
  WB.drawHands = function (ctx, g, time) { d3(ctx, g, time); WB.drawInvis(ctx, g, time); };
})(window.WB);

// ===================== ARAIGNÉE : spécification officielle (voir SPECS_CAPACITES.md) =====================
(function (WB) {
  'use strict';
  const A = WB.ABIL, G = () => WB.G, PI2 = Math.PI * 2, S = A.spider;
  const MOUNT = { dur: 15, rech: 5, scale: 1.45, gap: 1.0, hpMul: 1.6 };
  const MINI = { n: 3, life: 9, speed: 230, cap: 6, range: 270, k: 0.6 };
  const P1 = { hit: 4, total: 40, dur: 4, slow: 0.3 };                    // niveau 1 : toile empoisonnée
  const W2 = { dur: 3, total: 70 };                                       // niveau 2 : capture
  const P3 = { hit: 10, total: 26, dur: 3, slow: 0.45 };                  // niveau 3 : toiles multiples
  const Z4 = { r: 150, dur: 4, total: 90, tear: 50 };                     // niveau 4 : prison (zone du personnage)
  const Z4M = { r: 85, dur: 3.2, total: 90, tear: 50 };                   // niveau 4 : zone d'une petite araignée (k appliqué)
  const GW = { dur: 2.5, total: 45 }, BITE = 85, GZ = { r: 240, dur: 3.5, total: 90, tear: 40, root: false, slow: 0.55 };
  const RANGE = { 1: 380, 2: 380, 3: 380, 4: 380, 5: 420 };

  S.type = 'aim';
  S.range = function (L) { return RANGE[L] || 380; };
  S.cd = function (L) { return L >= 5 ? (MOUNT.dur + MOUNT.rech) / WB.cdMul('spider') : 6.5 - 0.25 * L; };
  S.desc = 'Chaque activation : ta toile et trois petites araignées rouges. Niv.1 poison. Niv.2 capture. Niv.3 toiles multiples. Niv.4 prison de toile. Niv.5 : araignée géante que tu montes.';
  S.ai = { max: function (L) { return L >= 5 ? 420 : 380; }, min: 0 };

  function foe(f, t) { return t && t.alive && t.team !== f.team && !t.st.jump && !t.ghost && !t.decoy && !(t.respawnT > 0) && (t.kind === 'player' || t.kind === 'bot' || t.kind === 'boss' || t.kind === 'minion'); }
  function foesNear(g, f, x, y, r) { const o = []; for (const t of g.F) if (foe(f, t) && Math.hypot(t.x - x, t.y - y) <= r) o.push(t); return o; }
  function toast(f, m) { if (f === G().player && WB.ui && WB.ui.showToast) WB.ui.showToast(m, '#ffd0a0'); }
  function protectedT(t) { return t.st.shield > 0 || t.st.invuln > 0; }

  // ---- toiles : un seul moteur pour poison, enveloppement et zones
  function addWeb(g, w) { g.webs = g.webs || []; w.T = w.dur; w.left = w.dur; w.acc = 0; g.webs.push(w); return w; }
  function slowT(t, dur, amt) { t.st.slowT = Math.max(t.st.slowT || 0, dur); t.st.slowMax = Math.max(t.st.slowMax || 0, dur); t.st.slowAmt = Math.max(t.st.slowAmt || 0, amt); }
  function poison(g, src, t, P, k, by) {
    if (!foe(src, t)) return false; k = k || 1;
    by = by || src; for (const w of g.webs || []) if (w.kind === 'poison' && w.t === t && w.by === by) w.left = 0;      // une seule toile empoisonnée par araignée et par cible
    g.damage(t, P.hit * k, src, 'spider'); if (!t.alive) return true;
    addWeb(g, { kind: 'poison', src: src, by: by, t: t, dur: P.dur, total: P.total * k, ramp: false }); slowT(t, P.dur, P.slow);
    g.fx('burst', t.x, t.y, { col: '#7aff9a', n: 8, life: 0.4 }); return true;
  }
  function wrap(g, src, t, W, k) {
    if (!foe(src, t) || (t.webWrap && t.webWrap.left > 0) || protectedT(t)) return false; k = k || 1;
    const w = addWeb(g, { kind: 'wrap', src: src, t: t, dur: W.dur, total: W.total * k, ramp: true }); t.webWrap = w; g.status(t, 'root', W.dur);
    g.fx('burst', t.x, t.y, { col: '#f4f0ff', n: 12, life: 0.5 }); g.sfx('web'); return true;
  }
  function zone(g, src, x, y, Z, k) {
    k = k || 1; const caps = []; if (Z.root !== false) for (const t of foesNear(g, src, x, y, Z.r)) if (!protectedT(t)) { caps.push(t); g.status(t, 'root', Z.dur); }
    g.fx('ring', x, y, { r: Z.r, col: '#f4f0ff', life: 0.5, w: 6 }); g.sfx('web');
    return addWeb(g, { kind: 'zone', src: src, x: x, y: y, r: Z.r, dur: Z.dur, total: Z.total * k, tear: Z.tear * k, ramp: true, root: Z.root !== false, slow: Z.slow, caps: caps });
  }
  function dps(w, el) { return w.ramp ? 2 * w.total / w.dur * Math.min(1, el / w.dur) : w.total / w.dur; }
  function flush(g, w, t) { if (w.acc >= 2) { g.damage(t, w.acc, w.src, 'spider', { dot: true, noRedirect: true }); w.acc = 0; } }
  function tickWebs(g, dt) {
    if (!g.webs) return;
    g.webs = g.webs.filter(function (w) {
      w.left -= dt; const el = w.T - w.left;
      if (w.kind === 'poison' || w.kind === 'wrap') {
        const t = w.t; if (!t.alive || t.respawnT > 0 || w.left <= 0) { if (w.kind === 'wrap' && t.webWrap === w) t.webWrap = null; if (t.alive && w.acc > 0) w.acc = 0; return false; }
        w.acc += dps(w, el) * dt; flush(g, w, t); return true;
      }
      const list = w.root ? w.caps : foesNear(g, w.src, w.x, w.y, w.r);
      for (const t of list) { if (!t.alive || t.respawnT > 0) continue; if (!w.root && w.slow) slowT(t, 0.25, w.slow); const a = w.accT = (w.accT || new Map()); a.set(t, (a.get(t) || 0) + dps(w, el) * dt); if (a.get(t) >= 2) { g.damage(t, a.get(t), w.src, 'spider', { dot: true, noRedirect: true }); a.set(t, 0); } }
      if (w.left <= 0) {                                                  // la toile se déchire : dernière vague
        g.fx('ring', w.x, w.y, { r: w.r, col: '#ffffff', life: 0.5, w: 10 }); g.fx('burst', w.x, w.y, { col: '#f4f0ff', n: 30, life: 0.8 }); g.sfx('boom'); g.shake(5);
        for (const t of foesNear(g, w.src, w.x, w.y, w.r)) { g.damage(t, w.tear, w.src, 'spider'); const d = Math.hypot(t.x - w.x, t.y - w.y) || 1; g.knock(t, (t.x - w.x) / d, (t.y - w.y) / d, 260); }
        return false;
      }
      return true;
    });
  }

  // ---- projectile de toile (celui du moteur), avec un effet à l'impact
  function shootWeb(g, f, from, tx, ty, big, onHit) {
    const dx = tx - from.x, dy = ty - from.y, d = Math.hypot(dx, dy) || 1;
    g.proj({ x: from.x, y: from.y, dx: dx / d, dy: dy / d, speed: 500, life: Math.max(0.35, d / 500 + 0.25), r: big ? 20 : 13, owner: f, ab: 'spider', lvl: f.slots && 1, kind: 'web', onHit: function (p, t) { onHit(t); return true; } });
  }
  function sortedFoes(g, f, x, y, r) { return foesNear(g, f, x, y, r).sort(function (a, b) { return Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y); }); }

  // ---- attaque du personnage (niveaux 1 à 4)
  function attackOf(g, f, L, aim) {
    const first = aim && aim.target && foe(f, aim.target) ? aim.target : g.nearest(f, S.range(L));
    if (L === 1 || L === 2) {
      if (!first) return false;
      shootWeb(g, f, f, first.x, first.y, L === 2, function (t) { if (L === 1) poison(g, f, t, P1, 1); else wrap(g, f, t, W2, 1); }); return true;
    }
    if (L === 3) {
      const tg = sortedFoes(g, f, f.x, f.y, S.range(L)); if (!tg.length) return false; const n = Math.max(3, Math.min(4, tg.length));
      for (let i = 0; i < n; i++) g.later(i * 0.18, function () { if (!f.alive) return; const t = tg[i % tg.length]; if (!foe(f, t)) return; f.armT = 0.25; shootWeb(g, f, f, t.x, t.y, false, function (h) { poison(g, f, h, P3, 1); }); });
      return true;
    }
    if (!first) return false; zone(g, f, first.x, first.y, Z4, 1); return true;
  }

  // ---- petites araignées rouges (niveaux 1 à 4) : vraies entités avec leur IA
  function mkMini(g, f, L, i, tot) {
    const a = i * PI2 / tot + Math.random() * 0.4; let x = f.x + Math.cos(a) * 42, y = f.y + Math.sin(a) * 42; if (g.world.solidAt(x, y)) { x = f.x; y = f.y; }
    const m = { owner: f, team: f.team, L: L, x: x, y: y, ang: a, life: MINI.life, age: 0, cd: 0.25 + i * 0.2, castT: 0, queue: [], target: null, zoneDone: 0, idx: i, born: 0 };
    g.minis.push(m); g.fx('burst', x, y, { col: '#ff4a4a', n: 8, life: 0.4 }); g.fx('ring', x, y, { r: 22, col: '#ff4a4a', life: 0.35, w: 3 }); return m;
  }
  function summon(g, f, L) {
    g.minis = g.minis || []; const mine = g.minis.filter(function (m) { return m.owner === f; });
    while (mine.length + MINI.n > MINI.cap) { const o = mine.shift(); g.minis.splice(g.minis.indexOf(o), 1); g.fx('burst', o.x, o.y, { col: '#ff4a4a', n: 6, life: 0.35 }); }            // pas de cumul au-delà de la limite
    for (let i = 0; i < MINI.n; i++) mkMini(g, f, L, i, MINI.n);
  }
  function pickMini(g, m) {
    const f = m.owner, L = m.L; let list = sortedFoes(g, f, m.x, m.y, 420);
    if (L === 2 || L === 4) { const free = list.filter(function (t) { return !(t.webWrap && t.webWrap.left > 0) && !(g.webs || []).some(function (w) { return w.kind === 'zone' && w.caps && w.caps.indexOf(t) >= 0; }); }); if (free.length) list = free; }
    return list;
  }
  function miniShoot(g, m, t) {
    const f = m.owner, L = m.L, k = MINI.k; m.castT = 0.3; m.ang = Math.atan2(t.y - m.y, t.x - m.x);
    shootWeb(g, f, m, t.x, t.y, L === 2, function (h) { if (L === 1) poison(g, f, h, P1, k, m); else if (L === 2) wrap(g, f, h, W2, k); else poison(g, f, h, P3, k, m); });
  }
  function updateMinis(g, dt) {
    if (!g.minis) return;
    g.minis = g.minis.filter(function (m) {
      const f = m.owner; m.age += dt; m.life -= dt; m.castT = Math.max(0, m.castT - dt); m.cd -= dt; m.born = Math.min(1, m.age / 0.3);
      if (m.life <= 0 || !f.alive || f.respawnT > 0) { g.fx('burst', m.x, m.y, { col: '#ff4a4a', n: 6, life: 0.35 }); return false; }
      for (const q of m.queue) q.t -= dt;
      while (m.queue.length && m.queue[0].t <= 0) { const q = m.queue.shift(); if (foe(f, q.target)) miniShoot(g, m, q.target); }
      const list = pickMini(g, m); const t = list[0]; m.target = t || null;
      let gx = f.x, gy = f.y, stop = 90;
      if (t) { gx = t.x; gy = t.y; stop = m.L === 4 ? 70 : 150; }
      const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy) || 1;
      if (d > stop) { const sp = MINI.speed * dt, nx = m.x + dx / d * sp, ny = m.y + dy / d * sp; if (!g.world.solidAt(nx, ny)) { m.x = nx; m.y = ny; } else if (!g.world.solidAt(nx, m.y)) m.x = nx; else if (!g.world.solidAt(m.x, ny)) m.y = ny; m.ang = Math.atan2(dy, dx); m.moving = true; } else m.moving = false;
      if (t && m.cd <= 0 && !m.queue.length) {
        if (m.L === 4) { if (d < 130 && m.zoneDone < 2) { zone(g, f, m.x, m.y, Z4M, MINI.k); m.zoneDone++; m.cd = 4; m.castT = 0.5; } }
        else if (d < MINI.range) {
          if (m.L === 3) { const tg = list.slice(0, 3); tg.forEach(function (h, i) { m.queue.push({ t: 0.22 * i, target: h }); }); m.cd = 3.2; }
          else { miniShoot(g, m, t); m.cd = m.L === 2 ? 3 : 1.6; }
        }
      }
      return true;
    });
  }

  // ---- niveau 5 : araignée géante montée
  function freeSpot(g, f, x, y) {
    const TS = WB.TS, r = f.r * (f.scale || 1); if (x < TS + r || y < TS + r || x > WB.WW - TS - r || y > WB.WH - TS - r) return false;
    if (g.world.solidAt(x, y) || g.world.codeAt(x, y) === 2) return false; if (g.world.collide({ x: x, y: y, r: r }, g.walls)) return false;
    for (const t of g.F) if (t !== f && t.alive && !t.ghost && !t.st.jump && Math.hypot(t.x - x, t.y - y) < r + t.r * (t.scale || 1) - 2) return false; return true;
  }
  function mountUp(g, f, ab) {
    if (f.mount) return false;
    f.mount = { hp: Math.round(f.maxhp * MOUNT.hpMul), max: Math.round(f.maxhp * MOUNT.hpMul), t: 0, ab: ab, next: 0, cd: 0.4, scale0: f.scale || 1, flash: 0 };
    f.scale = MOUNT.scale; g.fx('ring', f.x, f.y, { r: 90, col: '#ff4a4a', life: 0.6, w: 10 }); g.fx('burst', f.x, f.y, { col: '#7a2a3a', n: 26, life: 0.8 }); g.text(f.x, f.y - 70, 'ROI DES ARAIGNÉES', '#ff8a8a', 16); g.shake(6); g.sfx('boom'); return true;
  }
  function dismount(g, f, why) {
    const m = f.mount; if (!m) return; f.mount = null; f.scale = m.scale0;
    if (m.ab) { m.ab.cd = MOUNT.rech; m.ab.n = 0; }
    if (f.alive) { g.fx('burst', f.x, f.y, { col: '#7a2a3a', n: 24, life: 0.8 }); g.fx('ring', f.x, f.y, { r: 70, col: '#ff8a8a', life: 0.5, w: 8 }); g.text(f.x, f.y - 56, why === 'dead' ? 'Araignée détruite' : 'Araignée disparue', '#ff8a8a', 15); if (why === 'dead') f.st.invuln = Math.max(f.st.invuln || 0, 0.4); }
  }
  function trapped(g, f, t) { return (t.webWrap && t.webWrap.left > 0) || (g.webs || []).some(function (w) { return (w.kind === 'zone' && w.caps && w.caps.indexOf(t) >= 0 && w.left > 0) || (w.kind === 'poison' && w.t === t); }); }
  function doCmd(g, f, cmd) {
    const m = f.mount;
    if (cmd === 0) {                                                        // toiles multiples
      const tg = sortedFoes(g, f, f.x, f.y, S.range(5)).filter(function (t) { return !(t.webWrap && t.webWrap.left > 0); }).slice(0, 5); if (!tg.length) return false;
      tg.forEach(function (t, i) { g.later(i * 0.12, function () { if (!f.alive || !foe(f, t)) return; f.armT = 0.25; shootWeb(g, f, f, t.x, t.y, true, function (h) { wrap(g, f, h, GW, 1); }); }); });
    } else if (cmd === 1) {                                                 // morsures sur les emprisonnés
      let tg = sortedFoes(g, f, f.x, f.y, 520).filter(function (t) { return trapped(g, f, t); }).slice(0, 3);
      if (!tg.length) tg = sortedFoes(g, f, f.x, f.y, 400).slice(0, 1); if (!tg.length) return false;
      tg.forEach(function (t, i) { g.later(i * 0.32, function () {
        if (!f.alive || !f.mount || !foe(f, t)) return; const d = Math.hypot(t.x - f.x, t.y - f.y) || 1, ux = (t.x - f.x) / d, uy = (t.y - f.y) / d, rr = (t.r * (t.scale || 1)) + f.r * f.scale + 8;
        for (const off of [0, 0.5, -0.5, 1, -1]) { const c = Math.cos(off), s = Math.sin(off), x = t.x - (ux * c - uy * s) * rr, y = t.y - (ux * s + uy * c) * rr; if (freeSpot(g, f, x, y)) { g.fx('ring', f.x, f.y, { r: 40, col: '#ff4a4a', life: 0.3, w: 4 }); f.x = x; f.y = y; f.vx = f.vy = 0; break; } }
        f.face.x = ux; f.face.y = uy; f.armT = 0.4; m.bite = 0.35; g.fx('burst', t.x, t.y, { col: '#ff4a4a', n: 14, life: 0.5 }); g.fx('ring', t.x, t.y, { r: 34, col: '#ffffff', life: 0.25, w: 5 });
        g.damage(t, BITE * (trapped(g, f, t) ? 1.25 : 1), f, 'spider'); g.knock(t, ux, uy, 140); g.sfx('impact'); g.shake(4); }); });
    } else {                                                                // toile géante
      if (!foesNear(g, f, f.x, f.y, GZ.r + 60).length) return false;
      zone(g, f, f.x, f.y, GZ, 1); g.text(f.x, f.y - 66, 'TOILE GÉANTE', '#f4f0ff', 16); g.shake(5);
    }
    return true;
  }
  // les trois attaques s'enchaînent dans l'ordre ; si la prochaine est impossible (pas de cible utile), on passe à la suivante
  function mountAttack(g, f, ab, aim) {
    const m = f.mount; if (m.cd > 0) return false;
    for (let k = 0; k < 3; k++) { const cmd = (m.next + k) % 3; if (doCmd(g, f, cmd)) { m.next = (cmd + 1) % 3; m.cd = MOUNT.gap; m.label = ['TOILES', 'MORSURES', 'TOILE GÉANTE'][cmd]; m.labelT = 1.2; return true; } }
    toast(f, 'Aucun adversaire à portée'); return false;
  }

  S.cast = function (f, ab, aim) {
    const g = G(), L = ab.lvl;
    if (L >= 5) { if (f.mount) return mountAttack(g, f, ab, aim); return mountUp(g, f, ab); }
    if (!attackOf(g, f, L, aim)) { toast(f, 'Aucun adversaire à portée'); return false; }
    summon(g, f, L); f.armT = 0.35; return true;
  };

  function install(g) {
    if (g.__spInstalled) return; g.__spInstalled = true; const d1 = g.damage;
    g.damage = function (t, amt, src, ab, opt) {                            // protection : tout ce qui vise le monté va à l'araignée
      const m = t.mount;
      if (m && m.hp > 0 && t.alive && amt > 0 && !(t.st.shield > 0 || t.st.jump || t.st.invuln > 0)) {
        const dv = t.dv; t.dv = null; const real = t.hp; t.hp = real + 1e6;
        try { d1.call(g, t, amt, src, ab, opt); } finally { const lost = real + 1e6 - t.hp; t.hp = real; t.dv = dv; m.hp -= lost; m.flash = 0.12; }
        if (m.hp <= 0 && t.mount === m) dismount(g, t, 'dead'); return;
      }
      return d1.call(g, t, amt, src, ab, opt);
    };
  }

  WB.updateSpider = function (dt) {
    const g = G(); if (!g || !g.F) return; install(g);
    for (const f of g.F) {
      const m = f.mount; if (!m) continue;
      if (!f.alive || f.respawnT > 0) { f.mount = null; f.scale = m.scale0; continue; }
      m.t += dt; m.cd -= dt; m.flash = Math.max(0, (m.flash || 0) - dt); m.bite = Math.max(0, (m.bite || 0) - dt); m.labelT = Math.max(0, (m.labelT || 0) - dt);
      if (m.ab) { m.ab.cd = 0; m.ab.n = 5; }                              // les commandes de l'araignée restent disponibles pendant toute la montée
      if (m.t >= MOUNT.dur) dismount(g, f, 'time');
    }
    updateMinis(g, dt); tickWebs(g, dt);
  };

  // ---- dessin
  function leg(c, ang, len, ph, w) { const a = ang + Math.sin(ph) * 0.35, k1x = Math.cos(a) * len * 0.55, k1y = Math.sin(a) * len * 0.55 - 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(k1x, k1y); c.lineTo(Math.cos(a + 0.35) * len, Math.sin(a + 0.35) * len); c.lineWidth = w; c.stroke(); }
  WB.drawMount = function (c, f, time) {
    const m = f.mount; if (!m) return; const fx = f.face.x, fy = f.face.y, ang = Math.atan2(fy, fx), mv = Math.hypot(f.vx || 0, f.vy || 0) > 25, ph = time * (mv ? 16 : 3);
    c.save(); c.translate(f.x, f.y); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 12, 66, 26, 0, 0, PI2); c.fill();
    c.rotate(ang); c.strokeStyle = m.flash > 0 ? '#ffffff' : '#2a0e18'; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) leg(c, sd * (0.5 + i * 0.5) + (sd < 0 ? 0 : 0), 62, ph + i * 1.7 + (sd < 0 ? 0 : 3), 6);
    c.fillStyle = m.flash > 0 ? '#ffb0b0' : '#6a1426'; c.beginPath(); c.ellipse(-26, 0, 34, 28, 0, 0, PI2); c.fill(); c.fillStyle = 'rgba(255,60,60,.5)'; c.beginPath(); c.ellipse(-30, 0, 14, 10, 0, 0, PI2); c.fill();
    c.fillStyle = m.flash > 0 ? '#ffd0d0' : '#8a1e34'; c.beginPath(); c.ellipse(14, 0, 26, 22, 0, 0, PI2); c.fill();
    c.fillStyle = '#ffe27a'; for (const e of [-9, -3, 3, 9]) { c.beginPath(); c.arc(32, e, 2.6, 0, PI2); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(38, -4); c.lineTo(46, -1); c.lineTo(38, 0); c.moveTo(38, 4); c.lineTo(46, 1); c.lineTo(38, 0); c.fill(); c.restore();
    const p = Math.max(0, m.hp / m.max), rem = Math.max(0, MOUNT.dur - m.t); c.save(); c.translate(f.x, f.y - 74);
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(-34, 0, 68, 8); c.fillStyle = p > 0.5 ? '#ff6a5a' : p > 0.25 ? '#ffb04a' : '#ffe04a'; c.fillRect(-33, 1, 66 * p, 6);
    c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.fillStyle = '#fff'; const lab = 'ARAIGNÉE ' + Math.ceil(m.hp) + ' · ' + rem.toFixed(0) + ' s'; c.strokeText(lab, 0, -3); c.fillText(lab, 0, -3);
    if (m.labelT > 0) { c.font = 'bold 12px sans-serif'; c.strokeText(m.label, 0, -16); c.fillText(m.label, 0, -16); } c.restore();
  };
  function drawMini(c, m, time) {
    const s = 0.4 + 0.6 * m.born; c.save(); c.translate(m.x, m.y); c.scale(s, s); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 7, 12, 5, 0, 0, PI2); c.fill(); c.rotate(m.ang);
    c.strokeStyle = '#3a0a10'; c.lineCap = 'round'; const ph = time * (m.moving ? 22 : 4) + m.idx;
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) leg(c, sd * (0.6 + i * 0.5), 15, ph + i * 1.7 + (sd < 0 ? 0 : 3), 2);
    const pulse = m.castT > 0 ? 1 + 0.25 * Math.sin(m.castT * 40) : 1;
    c.fillStyle = '#d02a3a'; c.beginPath(); c.ellipse(-5, 0, 9 * pulse, 7 * pulse, 0, 0, PI2); c.fill(); c.fillStyle = '#a01426'; c.beginPath(); c.arc(6, 0, 5.5, 0, PI2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(9, -2.2, 1.6, 0, PI2); c.arc(9, 2.2, 1.6, 0, PI2); c.fill(); c.restore();
    if (m.castT > 0 && m.target) { c.strokeStyle = 'rgba(255,255,255,' + m.castT * 2 + ')'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x + (m.target.x - m.x) * 0.4, m.y + (m.target.y - m.y) * 0.4); c.stroke(); }
  }
  function web(c, x, y, r, spokes, rings, col, a, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = 1.6;
    for (let i = 0; i < spokes; i++) { const an = i * PI2 / spokes; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(an) * r, Math.sin(an) * r); c.stroke(); }
    for (let k = 1; k <= rings; k++) { const rr = r * k / rings; c.beginPath(); for (let i = 0; i <= spokes; i++) { const an = i * PI2 / spokes, rj = rr * (i % 2 ? 0.93 : 1); const px = Math.cos(an) * rj, py = Math.sin(an) * rj; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
    c.restore();
  }
  WB.drawSpider = function (c, g, time) {
    if (g.webs) for (const w of g.webs) {
      const u = 1 - w.left / w.T;
      if (w.kind === 'zone') { const r = w.r * (1 - 0.2 * u); c.save(); c.fillStyle = 'rgba(240,236,255,' + 0.12 + ')'; c.beginPath(); c.arc(w.x, w.y, r, 0, PI2); c.fill(); c.restore(); web(c, w.x, w.y, r, 14, 5, '#f4f0ff', 0.85, 0); }
      else if (w.t && w.t.alive) { const R = (w.t.r || 20) * (w.t.scale || 1); if (w.kind === 'wrap') { const r = R * (2.1 - 1.0 * u); c.save(); c.fillStyle = 'rgba(240,236,255,0.22)'; c.beginPath(); c.arc(w.t.x, w.t.y, r, 0, PI2); c.fill(); c.restore(); web(c, w.t.x, w.t.y, r, 10, 3, '#ffffff', 0.9, time * 0.3); } else web(c, w.t.x, w.t.y, R * 1.35, 8, 2, '#8aff9a', 0.7, -time * 0.6); }
    }
    if (g.minis) for (const m of g.minis) drawMini(c, m, time);
  };
  const u4 = WB.updateHands, d4 = WB.drawHands;
  WB.updateHands = function (dt) { u4(dt); WB.updateSpider(dt); };
  WB.drawHands = function (ctx, g, time) { d4(ctx, g, time); WB.drawSpider(ctx, g, time); };
})(window.WB);
