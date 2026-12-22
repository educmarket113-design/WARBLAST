'use strict';
// Road Game : campagne, missions, coopération et progression des royaumes. Les niveaux 1 à 3 sont jouables.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const tp = (x, y) => ({ x: x * TS + TS / 2, y: y * TS + TS / 2 });

  // ---------- architecture des sagas ----------
  WB.SAGAS = [
    { id: 'main', name: 'Campagne principale', desc: '20 niveaux', open: true },
    { id: 'sins', name: 'Les Sept Péchés', desc: 'Saga indépendante', open: false, req: 'Terminer le niveau 5 de la campagne', chars: 'Personnages exclusifs, hors boutique' },
    { id: 'monkey', name: 'Le Roi Singe', desc: 'Saga jouable', open: false, req: 'Terminer le niveau 10 de la campagne', chars: 'Le Roi Singe est jouable' },
    { id: 'zodiac', name: 'Les 12 Zodiaques', desc: 'Saga indépendante', open: false, req: 'Terminer le niveau 15 de la campagne', chars: 'Un 13e dieu payant s\'y ajoute' },
    { id: 'future', name: 'Sagas à venir', desc: 'Réservé', open: false, req: 'Pas encore annoncé' }
  ];
  WB.ROAD_LEVELS = [{ n: 1, name: 'La Zone Électrique', realm: 'Royaume de la Foudre', boss: 'Le Seigneur de la Foudre', bossId: 'foudre', mini: 'Le Gardien des Tempêtes', ready: true,
    story: 'Des montagnes frappées par la foudre, des villages abandonnés, des tours de métal. Au sommet, un seigneur tire sa puissance d\'un cœur ancien.',
    acts: [{ id: 'a1', name: 'Acte 1', sub: 'Le village disparu', map: 'village' }, { id: 'a2', name: 'Acte 2', sub: 'Le prisonnier aux secrets', map: 'prison' }, { id: 'a3', name: 'Acte 3', sub: 'Le cœur électrique', map: 'palace' }] }];
  // Les niveaux 2 et 3 sont ajoutés par roadice.js et roadwater.js.
  // Ne pas créer de faux niveaux verrouillés : la carte n'affiche que les royaumes réellement définis.
  WB.ROAD_PRICE = { seigneur: 800, zero: 1000, roi_abysses: 1200 };   // zero et roi_abysses : prix provisoires
  WB.roadSave = function () { const s = WB.ui.save; s.road = s.road || {}; const r = s.road; r.done = r.done || {}; r.unlocked = r.unlocked || {}; r.arenas = r.arenas || {}; r.best = r.best || {}; r.recruited = r.recruited || {}; r.purchasedBosses = r.purchasedBosses || {}; if (!r.zeroRuleV2) { r.zeroRuleV2 = 1; if (r.godChoice === 'accepted' && r.unlocked.zero) r.zeroLegacy = 1; } if (r.companion === undefined) r.companion = null; if (r.freeUsed && r.unlocked.seigneur && !r.freeBossChoice) r.freeBossChoice = 'seigneur'; if (r.done['1.a3']) r.arenas.storm_hall = 1; if (r.done['2.z6']) { r.arenas.frozen_sanctum = 1; r.recruited.c_cmd = 1; r.recruited.c_sage = 1; r.recruited.c_heal = 1; } if (r.done['1.a3']) { r.arenas.storm_hall = 1; r.arenas.storm_isles = 1; } if (r.done['2.z6']) { r.arenas.frozen_sanctum = 1; r.arenas.ice_maze = 1; } if (r.done['3.a9']) { r.arenas.abyss_throne = 1; r.arenas.abyss_reef = 1; } r.cine = r.cine || {}; r.pending = (!r.freeUsed && !r.freeBossChoice && WB.roadBossCands(r).length) ? 'free' : null; return r; };
  // boss suprêmes vaincus et pas encore possédés : candidats au choix gratuit (un seul à vie), les autres sont payants
  WB.roadBossCands = function (r) { const own = id => { const q = { freeUsed: r.freeUsed, freeBossChoice: r.freeBossChoice, purchasedBosses: r.purchasedBosses }; return (r.freeUsed && r.freeBossChoice === id) || !!r.purchasedBosses[id] || (id === 'zero' && r.zeroLegacy); }; const out = []; if (r.done['1.a3'] && !own('seigneur')) out.push('seigneur'); if (r.godChoice === 'accepted' && r.unlocked.zero && !own('zero')) out.push('zero'); if (r.done['3.a9'] && !own('roi_abysses')) out.push('roi_abysses'); return out; };
  WB.roadUnlockedSaga = function (id) { const r = WB.roadSave(), lv = n => { let k = 0; for (let i = 1; i <= n; i++) if (r.done[i + '.a3']) k++; return k >= n; }; return id === 'main' ? true : id === 'sins' ? !!r.done['5.a3'] : id === 'monkey' ? !!r.done['10.a3'] : id === 'zodiac' ? !!r.done['15.a3'] : false; };

  // ---------- aides de mission ----------
  const party = G => G.F.filter(f => f.team === 0 && f.alive && (f.kind === 'player' || f.kind === 'bot'));
  const nearPt = (G, pt, r) => party(G).some(p => dist(p, pt) < r);
  function hold(G, R, key, pt, r, secs, dt) { const ok = nearPt(G, pt, r), h = R.hold[key] || 0; R.hold[key] = ok ? Math.min(secs, h + dt) : Math.max(0, h - dt * 1.5); R.rings.push({ x: pt.x, y: pt.y, r: Math.min(r, 70), p: R.hold[key] / secs }); return R.hold[key] >= secs; }
  function spawn(G, list, group, o) {
    const W = G.world; o = o || {};
    // vagues triplées (soldats, archers, mages) ou doublées (brutes, gardes) : chaque groupe arrive en nombre, répartis autour du point d'origine, répartis autour du point d'origine
    for (const e of list) { const n = (e[0] === 'gen' || e[0] === 'npc' || WB.isBoss(e[0]) || e[0] === 'crate') ? 1 : (e[0] === 'brute' || e[0] === 'guard') ? 2 : 3;
      for (let k = 0; k < n; k++) { const jx = k ? (k % 2 ? -1 : 1) * (1 + k) : 0, jy = k ? (Math.random() * 3 - 1.5) | 0 : 0; const p = W.nearFloor((e[1] + jx) * TS + TS / 2, (e[2] + jy) * TS + TS / 2, 3); WB.roadSpawn(G, e[0], p.x, p.y, Object.assign({ group: group, alert: !!o.alert }, e[3] || {})); } }
  }
  const foesOf = (G, grp) => G.road.foes.filter(f => f.alive && f.road.cls !== 'gen' && f.road.cls !== 'crate' && (grp == null || f.road.group === grp));
  const extra = G => (G.road.party > 2 ? 1 : 0);
  function say(R, who, txt, dur) { R.dlg.push({ who: who, txt: txt, t: 0, dur: dur || (2.6 + txt.length * 0.045) }); }
  function banner(R, txt, sub) { R.banner = { txt: txt, sub: sub || '', t: 0, dur: 3.4 }; }
  function retreat(G, g, lines) {
    const R = G.road; if (!g.alive) return true;
    const id = 'ret_' + (R.stats.retreats || 0), mine = R.scene && R.scene.id === id;
    if (!mine && (R.scene || g.hp > g.maxhp * 0.35)) return false;
    g.st.invuln = 9;
    const go = () => {
      R.ents.push({ type: 'blink', x0: g.x, y0: g.y, x1: g.x, y1: g.y - 700, t: 0, life: 0.6 }); G.sfx('el_tp', 0.7); G.shake(6); G.fx('burst', g.x, g.y, { col: '#7fd0ff', n: 24, life: 0.7 });
      const i = G.F.indexOf(g); if (i >= 0) G.F.splice(i, 1); R.foes = R.foes.filter(x => x !== g); g.alive = false; if (R.boss === g) R.boss = null; R.stats.retreats++;
    };
    if (!WB.roadScene) { go(); for (const l of lines) say(R, 'Gardien des Tempêtes', l); return true; }
    // scène : le Gardien, blessé, se tourne vers le joueur et parle (bulle), puis disparaît dans un éclair
    const done = WB.roadScene.run(G, R, id, () => { const a = [{ cam: [G.player, g], snap: true }, { face: g, to: G.player }, { face: G.player, to: g }]; for (const l of lines) a.push({ say: ['Gardien des Tempêtes', l], dur: 3.8 }); a.push({ fn: go }, { wait: 0.5 }, { cam: G.player, snap: true }); a.hold = [g]; return a; }, R.sdt || 0.016);
    return done;
  }
  function spawnMini(G, tx, ty, tier) { const R = G.road, p = G.world.nearFloor(tx * TS + TS / 2, ty * TS + TS / 2, 2), g = WB.roadSpawn(G, 'gardien', p.x, p.y, { tier: tier, alert: true, group: 'mini' }); R.boss = g; R.bossName = 'Le Gardien des Tempêtes'; R.bossTier = tier; banner(R, 'MINI-BOSS', 'Le Gardien des Tempêtes' + (tier > 1 ? ' (rang ' + tier + ')' : '')); G.sfx('el_reson', 0.7); return g; }

  // ---------- ACTE 1 : le village disparu ----------
  function actVillage(G, R, W) {
    const P = W.pts; let fr = 0, g = null, wv = 0, wvOn = false, tw = false;
    for (const h of [P.hB, P.hC, P.hD]) R.objs.push({ type: 'chest', x: h.inside.x, y: h.inside.y, open: false });
    const fragStep = (id, txt, pt, marks) => ({ txt: txt, marks: () => (R.objs.find(o => o.type === 'frag' && o.id === id && !o.taken) ? [pt] : []), init() { }, upd(G, R, dt) { const o = R.objs.find(o => o.type === 'frag' && o.id === id); if (!o) return false; if (hold(G, R, 'f' + id, o, 60, 0.7, dt)) { o.taken = true; fr++; R.frags = fr; G.sfx('el_absorb', 0.9); G.fx('burst', o.x, o.y, { col: '#ffd24a', n: 20, life: 0.8 }); G.fx('ring', o.x, o.y, { r: 90, col: '#ffe27a', life: 0.6, w: 5 }); say(R, 'Fragment ' + id, 'Fragment de clé récupéré (' + fr + '/3).', 2.4); return true; } return false; }, sub: () => 'Fragments : ' + fr + '/3' });
    return [
      { txt: 'Explore le village : rejoins la place centrale', marks: () => [P.patrolA], init() { R.stormTo = 0.4; banner(R, 'ACTE 1', 'Le village disparu'); say(R, 'Narrateur', 'Le royaume de la Foudre dort sous l\'orage. Plus personne ne vit ici.', 4); say(R, 'Narrateur', 'Une clé en trois fragments ouvre la prison du palais. Trouve-les.', 4); R.objs.push({ type: 'frag', id: 1, x: P.frag1.x, y: P.frag1.y, taken: false, hidden: true }); }, upd() { return nearPt(G, P.patrolA, 150); } },
      { txt: 'Élimine les patrouilles', marks: () => foesOf(G, 'pat').slice(0, 3), sub: () => 'Ennemis restants : ' + foesOf(G, 'pat').length,
        init() { const e = extra(G); spawn(G, [['soldier', 26, 21], ['soldier', 26, 24], ['archer', 30, 22], ['soldier', 42, 21], ['soldier', 43, 24], ['archer', 46, 20]].concat(e ? [['soldier', 28, 23]] : []), 'pat'); const f = foesOf(G, 'pat'); f.forEach((o, i) => { o.road.patrol = [{ x: o.x, y: o.y }, { x: o.x + (i % 2 ? -140 : 140), y: o.y + 60 }]; }); }, upd() { return foesOf(G, 'pat').length === 0; } },
      { txt: 'Fragment 1 : fouille la maison en ruines', marks: () => [P.frag1], init() { const o = R.objs.find(o => o.type === 'frag' && o.id === 1); if (o) o.hidden = false; say(R, 'Narrateur', 'Un éclat bleu brille dans la maison au nord de la rue.', 3.4); const q = P.hA.inside; WB.roadSpawn(G, 'soldier', q.x + 60, q.y + 40, { group: 'h1' }); WB.roadSpawn(G, 'soldier', q.x - 60, q.y + 70, { group: 'h1' }); }, upd: fragStep(1, '', P.frag1).upd, sub: () => 'Fragments : ' + fr + '/3' },
      { txt: 'Fragment 2 : monte à la tour, gardée par des archers', marks: () => fr >= 2 ? [] : [P.tower], sub: () => 'Archers de la tour : ' + foesOf(G, 'tw').length,
        init() { R.objs.push({ type: 'frag', id: 2, x: P.tower.x, y: P.tower.y, taken: false }); say(R, 'Narrateur', 'La tour domine le gouffre. Traverse le pont, les archers te verront.', 4); const e = extra(G); spawn(G, [['archer', 57, 6], ['archer', 65, 6], ['archer', 57, 11], ['soldier', 62, 10]].concat(e ? [['archer', 65, 11]] : []), 'tw'); },
        upd(G, R, dt) { const o = R.objs.find(o => o.type === 'frag' && o.id === 2); if (!o) return false; if (hold(G, R, 'f2', o, 60, 0.7, dt)) { o.taken = true; fr++; R.frags = fr; G.sfx('el_absorb', 0.9); G.fx('burst', o.x, o.y, { col: '#ffd24a', n: 20, life: 0.8 }); G.fx('ring', o.x, o.y, { r: 90, col: '#ffe27a', life: 0.6, w: 5 }); say(R, 'Fragment 2', 'Fragment de clé récupéré (' + fr + '/3).', 2.4); return true; } return false; } },
      { txt: 'Fragment 3 : repousse la vague sur la place sud-ouest', marks: () => wvOn ? [] : [P.wave], sub: () => wvOn ? 'Vague ' + Math.min(3, wv + 1) + '/3 : ' + foesOf(G, 'wv').length + ' ennemis' : 'Rejoins la place',
        init() { say(R, 'Narrateur', 'Le dernier fragment est scellé. Il se libérera quand la place sera nettoyée.', 4); },
        upd() {
          const w = (k) => { const e = extra(G); const L = [[['soldier', 10, 33], ['soldier', 18, 33], ['archer', 14, 30]].concat(e ? [['soldier', 14, 39]] : []), [['soldier', 9, 36], ['soldier', 19, 36], ['archer', 13, 30], ['mage', 16, 40]], [['guard', 10, 35], ['soldier', 18, 35], ['soldier', 14, 30], ['brute', 14, 40], ['archer', 20, 32]]][k]; spawn(G, L, 'wv', { alert: true }); G.sfx('el_hcharge2', 0.6); R.stormTo = 0.6 + k * 0.15; banner(R, 'VAGUE ' + (k + 1) + '/3', ''); };
          if (!wvOn) { if (nearPt(G, P.wave, 260)) { wvOn = true; w(0); } return false; }
          if (foesOf(G, 'wv').length === 0) { wv++; if (wv < 3) { w(wv); return false; } R.objs.push({ type: 'frag', id: 3, x: P.wave.x, y: P.wave.y, taken: false }); return true; } return false; } },
      { txt: 'Ramasse le fragment 3', marks: () => [P.wave], sub: () => 'Fragments : ' + fr + '/3', upd(G, R, dt) { const o = R.objs.find(o => o.type === 'frag' && o.id === 3); if (hold(G, R, 'f3', o, 60, 0.7, dt)) { o.taken = true; fr++; R.frags = fr; G.sfx('el_absorb', 0.9); G.fx('ring', o.x, o.y, { r: 90, col: '#ffe27a', life: 0.6, w: 5 }); return true; } return false; } },
      { txt: 'La clé se reforme', marks: () => [], init(G, R, s) { R.keyAnim = 0; R.stormTo = 0.5; G.sfx('el_hcharge', 0.9); }, upd(G, R, dt) { R.keyAnim += dt; if (R.keyAnim > 2.6) { say(R, 'Narrateur', 'La clé est complète. Mais quelqu\'un garde l\'entrée de la prison.', 4); return true; } return false; } },
      { txt: 'Affronte le Gardien des Tempêtes', marks: () => g && g.alive ? [g] : [], sub: () => 'Fais-le reculer', init() { g = spawnMini(G, 52, 22, 1); }, upd(G, R, dt) { if (!R.intro1) { R.intro1 = WB.roadScene.run(G, R, 'a1_gardien', () => { const a = [{ cam: [G.player, g], snap: true }, { face: g, to: G.player }, { say: ['Gardien des Tempêtes', 'Cette clé n\'ouvrira rien. Je suis le dernier rempart du Seigneur.'], dur: 4 }, { cam: G.player, snap: true }]; a.hold = [g]; return a; }, dt); return false; } return retreat(G, g, ['Tu me tiens tête... Je reviendrai plus fort.']); } },
      { txt: 'Entre dans la prison', marks: () => [P.prison], init() { R.stormTo = 0.4; }, upd(G, R, dt) { return hold(G, R, 'pri', P.prison, 90, 1.6, dt); } }
    ];
  }

  // ---------- ACTE 2 : le prisonnier aux secrets ----------
  function actPrison(G, R, W) {
    const P = W.pts; let npc = null, tr = 0, d0 = 1, safe = false, g = null;
    const wall = (arr) => { for (const t of arr) W.g[t[1] * WB.GW + t[0]] = 0; };
    return [
      { txt: 'Élimine les gardes du hall', marks: () => foesOf(G, 'g1').slice(0, 3), sub: () => 'Gardes : ' + foesOf(G, 'g1').length,
        init() { banner(R, 'ACTE 2', 'Le prisonnier aux secrets'); R.stormTo = 0.25; say(R, 'Narrateur', 'La prison est un labyrinthe de pierre noire. Des gardes patrouillent dans le grand hall.', 4.4); const e = extra(G); spawn(G, [['soldier', 20, 18], ['soldier', 24, 26], ['soldier', 28, 20], ['guard', 22, 22], ['archer', 30, 16], ['archer', 30, 28]].concat(e ? [['soldier', 18, 24]] : []), 'g1'); }, upd() { return foesOf(G, 'g1').length === 0; } },
      { txt: 'Détruis les 3 générateurs', marks: () => G.road.foes.filter(f => f.alive && f.road.cls === 'gen'), sub: () => 'Générateurs : ' + R.stats.gens + '/3',
        init() { say(R, 'Narrateur', 'Trois générateurs alimentent les verrous. Détruis-les.', 3.6); const e = extra(G); for (const q of P.gens) WB.roadSpawn(G, 'gen', q.x, q.y, { group: 'gen' }); spawn(G, [['soldier', 14, 8], ['archer', 17, 9], ['soldier', 29, 8], ['mage', 32, 9], ['soldier', 27, 36], ['archer', 31, 35]].concat(e ? [['guard', 29, 34]] : []), 'gx'); }, upd() { return R.stats.gens >= 3; } },
      { txt: 'Trouve le mécanisme', marks: () => [P.mech], init() { R.stats.gens = 3; say(R, 'Narrateur', 'Les verrous cèdent. Le mécanisme de la porte principale est dans la salle à l\'est.', 4); spawn(G, [['soldier', 48, 20], ['soldier', 48, 24], ['mage', 53, 22], ['brute', 54, 20]], 'mc'); }, upd(G, R, dt) { if (foesOf(G, 'mc').length > 0 && !nearPt(G, P.mech, 70)) return false; if (hold(G, R, 'mech', P.mech, 70, 1.6, dt)) { wall(W.gate); R.gateOpen = true; G.shake(8); G.sfx('el_metal', 0.8); G.sfx('boom', 0.5); G.fx('burst', P.gate.x, P.gate.y, { col: '#7fd0ff', n: 30, life: 1 }); say(R, 'Narrateur', 'La grande barrière s\'éteint.', 3); return true; } return false; }, sub: () => foesOf(G, 'mc').length ? 'Élimine les gardes du mécanisme' : 'Reste près du levier' },
      { txt: 'Libère le prisonnier', marks: () => [P.cell], init() { R.objs.push({ type: 'cell', x: P.cell.x, y: P.cell.y, open: false }); }, upd(G, R, dt) { if (!npc) { if (hold(G, R, 'cell', P.cell, 80, 1.8, dt)) { R.objs.find(o => o.type === 'cell').open = true; npc = WB.roadSpawn(G, 'npc', P.cell.x - 30, P.cell.y, { ally: true, noSpawn: true }); R.npc = npc; G.sfx('el_metal', 0.7); d0 = dist(P.cell, P.safe); } return false; }
          // scène : le prisonnier sort de la cellule, vient vers le joueur et le remercie
          return WB.roadScene.run(G, R, 'a2_merci', () => [{ cam: [G.player, npc], snap: true }, { walk: npc, to: G.player, stop: 90, speed: 110, face: G.player }, { face: G.player, to: npc }, { say: ['Prisonnier', 'Merci... Il faut partir d\'ici. Je connais le secret du Seigneur.'], dur: 4.2 }, { cam: G.player, snap: true }], dt); } },
      { txt: 'Escorte le prisonnier jusqu\'à la zone sûre', marks: () => [P.safe], sub: () => npc && npc.alive ? 'Prisonnier : ' + Math.ceil(npc.hp) + ' PV' : '',
        init() { R.escort = true; R.objs.push({ type: 'zone', x: P.safe.x, y: P.safe.y, r: 230 }); banner(R, 'ESCORTE', 'Garde-le en vie'); say(R, 'Prisonnier', 'Reste près de moi. Ils vont tout faire pour m\'arrêter.', 3.4); },
        upd(G, R, dt) {
          if (!npc || !npc.alive) { R.fail = 'Le prisonnier est tombé.'; return false; }
          const pr = clamp(1 - dist(npc, P.safe) / d0, 0, 1);
          const amb = (k, list, txt) => { if (tr === k) { tr++; const dx = P.safe.x - npc.x, dy = P.safe.y - npc.y, l = Math.hypot(dx, dy) || 1, ax = npc.x + dx / l * 380, ay = npc.y + dy / l * 380; const W2 = G.world; for (const e of list) { const p = W2.nearFloor(ax + rnd(-110, 110), ay + rnd(-110, 110), 2); WB.roadSpawn(G, e, p.x, p.y, { group: 'amb', alert: true }); } if (txt) say(R, 'Prisonnier', txt, 3); G.sfx('el_hcharge2', 0.6); } };
          const e = extra(G);
          amb(0, ['soldier', 'soldier', 'archer', 'mage'].concat(e ? ['soldier'] : [])); if (pr > 0.3) amb(1, ['soldier', 'archer', 'archer', 'brute'], 'Encore ! Ils sont partout.');
          if (tr === 2 && pr > 0.55) { tr++; const dx = P.safe.x - npc.x, dy = P.safe.y - npc.y, l = Math.hypot(dx, dy) || 1, p = G.world.nearFloor(npc.x + dx / l * 420, npc.y + dy / l * 420, 3); g = WB.roadSpawn(G, 'gardien', p.x, p.y, { tier: 2, alert: true, group: 'mini' }); R.boss = g; R.bossName = 'Le Gardien des Tempêtes'; R.bossTier = 2; banner(R, 'MINI-BOSS', 'Le Gardien des Tempêtes (rang 2)'); say(R, 'Gardien des Tempêtes', 'Je t\'avais dit que je reviendrais. Le prisonnier ne parlera pas.', 4); G.sfx('el_reson', 0.7); }
          if (g) retreat(G, g, ['Pas encore... mon heure viendra.']);
          if (tr >= 4 || pr > 0.75) { if (tr === 3 && pr > 0.72) { tr++; const dx = P.safe.x - npc.x, dy = P.safe.y - npc.y, l = Math.hypot(dx, dy) || 1; for (const c of ['guard', 'soldier', 'archer', 'archer']) { const p = G.world.nearFloor(npc.x + dx / l * 360 + rnd(-90, 90), npc.y + dy / l * 360 + rnd(-90, 90), 2); WB.roadSpawn(G, c, p.x, p.y, { group: 'amb', alert: true }); } } }
          if (dist(npc, P.safe) < 230) { npc.road.hold = true; R.escort = false; if (tr < 4) tr = 4; return foesOf(G, null).length === 0 || safe; }
          return false;
        } },
      { txt: 'Écoute le prisonnier', marks: () => [], init() { R.escort = false; R.stormTo = 0.3; },
        // scène : le prisonnier s'approche du joueur, la caméra les cadre, puis il parle (bulle au-dessus de sa tête)
        upd(G, R, dt) {
          return WB.roadScene.run(G, R, 'a2_prisonnier', () => [
          { cam: [G.player, npc], snap: true },
          { walk: npc, to: G.player, stop: 90, speed: 120, face: G.player },
          { face: G.player, to: npc },
          { say: ['Prisonnier', 'Le Seigneur de la Foudre n\'est pas si puissant. Sa force ne lui appartient pas.'], dur: 4.6 },
          { say: ['Prisonnier', 'Dans son palais bat un ancien CŒUR ÉLECTRIQUE. Il lui donne son pouvoir.'], dur: 4.6 },
          { say: ['Prisonnier', 'Mais une partie de cette énergie est instable. Si tu atteins le cœur, tu peux le faire céder.'], dur: 4.6 },
          { say: ['Prisonnier', 'Détruis ses défenses, coupe les barrières, puis affronte-le dans la salle du cœur.'], dur: 4.6 },
          { cam: G.player, snap: true }
        ], dt);
        } }
    ];
  }

  // ---------- ACTE 3 : le cœur électrique ----------
  function actPalace(G, R, W) {
    const P = W.pts; let wv = 0, wvOn = false, cons = 0, g = null;
    return [
      { txt: 'Franchis les défenses extérieures', marks: () => foesOf(G, 'out').slice(0, 3), sub: () => 'Défenseurs : ' + foesOf(G, 'out').length, init() { banner(R, 'ACTE 3', 'Le cœur électrique'); R.stormTo = 0.7; say(R, 'Narrateur', 'Le palais se dresse dans l\'orage. Ses défenses extérieures te barrent la route.', 4.2); const e = extra(G); spawn(G, [['soldier', 20, 19], ['soldier', 20, 25], ['soldier', 26, 20], ['archer', 28, 17], ['archer', 28, 27], ['guard', 26, 23], ['mage', 31, 22], ['brute', 30, 24]].concat(e ? [['soldier', 24, 22], ['archer', 32, 19]] : []), 'out'); }, upd() { return foesOf(G, 'out').length === 0; } },
      { txt: 'Détruis les 3 générateurs d\'énergie', marks: () => G.road.foes.filter(f => f.alive && f.road.cls === 'gen'), sub: () => 'Générateurs : ' + R.stats.gens + '/3', init() { say(R, 'Narrateur', 'Ces générateurs nourrissent les barrières du cœur.', 3.4); R.stats.gens = 0; for (const q of P.gens) WB.roadSpawn(G, 'gen', q.x, q.y, { group: 'gen' }); const e = extra(G); spawn(G, [['soldier', 42, 10], ['archer', 46, 13], ['soldier', 42, 34], ['archer', 46, 31], ['guard', 54, 20], ['soldier', 54, 24], ['mage', 58, 22]].concat(e ? [['brute', 50, 22]] : []), 'gx'); }, upd() { return R.stats.gens >= 3; } },
      { txt: 'Survis aux vagues', marks: () => wvOn ? [] : [P.waveC], sub: () => wvOn ? 'Vague ' + Math.min(3, wv + 1) + '/3 : ' + foesOf(G, 'wv').length + ' ennemis' : 'Rejoins la cour centrale', init() { }, upd() {
          const w = k => { const e = extra(G); const L = [[['soldier', 42, 18], ['soldier', 42, 26], ['archer', 52, 17], ['archer', 52, 27]], [['brute', 44, 22], ['guard', 42, 20], ['mage', 53, 22], ['soldier', 50, 18], ['soldier', 50, 26]], [['brute', 44, 18], ['brute', 44, 26], ['guard', 42, 22], ['mage', 52, 20], ['mage', 52, 24], ['archer', 50, 22]].concat(e ? [['soldier', 48, 22]] : [])][k]; spawn(G, L, 'wv', { alert: true }); G.sfx('el_hcharge2', 0.6); R.stormTo = 0.7 + k * 0.1; banner(R, 'VAGUE ' + (k + 1) + '/3', ''); };
          if (!wvOn) { if (nearPt(G, P.waveC, 240)) { wvOn = true; w(0); } return false; }
          if (foesOf(G, 'wv').length === 0) { wv++; if (wv < 3) { w(wv); return false; } say(R, 'Narrateur', 'La cour est silencieuse. Il reste les barrières.', 3.4); return true; } return false; } },
      { txt: 'Désactive les 3 barrières d\'énergie', marks: () => R.objs.filter(o => o.type === 'console' && !o.on), sub: () => 'Barrières : ' + cons + '/3', init() { P.consoles.forEach((c, i) => R.objs.push({ type: 'console', x: c.x, y: c.y, on: false, i: i })); say(R, 'Narrateur', 'Trois consoles contrôlent les barrières. Approche-toi de chacune.', 3.8); }, upd(G, R, dt) { for (const o of R.objs) if (o.type === 'console' && !o.on && hold(G, R, 'c' + o.i, o, 70, 1.5, dt)) { o.on = true; cons++; const x = [60, 62, 64][o.i]; for (let y = 19; y <= 24; y++) W.g[y * WB.GW + x] = 0; G.shake(6); G.sfx('el_metal', 0.8); G.sfx('boom', 0.4); G.fx('burst', x * TS + 32, 22 * TS, { col: '#7fd0ff', n: 30, life: 1 }); G.fx('ring', x * TS + 32, 22 * TS, { r: 160, col: '#bfe9ff', life: 0.6, w: 6 }); } return cons >= 3; } },
      { txt: 'Terrasse le Gardien des Tempêtes', marks: () => g && g.alive ? [g] : [], sub: () => 'Il garde la salle du cœur', init() { g = spawnMini(G, 53, 20, 3); }, upd(G, R, dt) { if (!R.intro3) { R.intro3 = WB.roadScene.run(G, R, 'a3_gardien', () => { const a = [{ cam: [G.player, g], snap: true }, { face: g, to: G.player }, { say: ['Gardien des Tempêtes', 'Dernier combat. Je ne reculerai plus.'], dur: 3.6 }, { cam: G.player, snap: true }]; a.hold = [g]; return a; }, dt); return false; } return R.miniDead; } },
      { txt: 'Rejoins la salle du cœur', marks: () => [P.heart], init() { say(R, 'Narrateur', 'Le Gardien est tombé. La salle du cœur t\'attend.', 3.4); }, upd(G, R, dt) { return hold(G, R, 'heart', P.heart, 90, 1.4, dt); }, last: true }
    ];
  }

  // ---------- Salle du cœur : le Seigneur ----------
  function actHall(G, R, W) {
    const P = W.pts; let s = null;
    R.heart = 1;
    return [
      { txt: 'Le Seigneur de la Foudre se dresse', marks: () => [], init() { R.stormTo = 0.9; banner(R, 'BOSS', 'Le Seigneur de la Foudre'); for (const p of party(G)) p.st.invuln = Math.max(p.st.invuln || 0, 4.5); const p0 = P.boss; s = WB.roadSpawn(G, 'seigneur', p0.x, p0.y, { alert: true, group: 'boss' }); s.road.spawnT = 3.4; s.st.invuln = 3.6; R.boss = s; R.bossName = 'Le Seigneur de la Foudre'; R.bossTier = 0; G.sfx('el_reson', 1); R.ents.push({ type: 'flashRing', x: p0.x, y: p0.y, r: 260, t: 0, life: 1.2 }); }, upd(G, R, dt) { if (!R.introS) { R.introS = WB.roadScene.run(G, R, 'a3_seigneur', () => { const a = [{ cam: [G.player, s], snap: true }, { wait: 1.2 }, { say: ['Seigneur de la Foudre', 'Ainsi, tu as traversé mon royaume. Personne n\'est jamais venu jusqu\'ici.'], dur: 4.6 }, { say: ['Seigneur de la Foudre', 'Le cœur est à moi. La foudre m\'obéit. Approche.'], dur: 3.8 }, { cam: G.player, snap: true }]; a.hold = [s]; return a; }, dt); if (R.introS) s.st.invuln = Math.max(s.st.invuln || 0, 1.2); return false; } return s.road.spawnT <= 0; } },
      { txt: 'Vaincs le Seigneur de la Foudre', marks: () => s && s.alive ? [s] : [], sub: () => 'Esquive les zones marquées', init() { R.stormTo = 0.9; }, upd() { return R.bossDead; }, last: true }
    ];
  }

  const ACTS = { village: actVillage, prison: actPrison, palace: actPalace, hall: actHall };
  WB.ROAD_ACTS = ACTS;   // les autres royaumes (roadice.js) y ajoutent leurs actes
  WB.roadKit = { spawn: spawn, say: say, sayS: function (R, who, txt, dur) { (R.pendQ = R.pendQ || []).push({ n: (R.pqn = (R.pqn || 0) + 1), who: who, txt: txt, dur: dur }); }, banner: banner, hold: hold, foesOf: foesOf, extra: extra, party: party, nearPt: nearPt, TS: TS };

  // ---------- démarrage ----------
  WB.roadStart = function (G) {
    const cfg = G.cfg, W = G.world, pts = W.pts;
    if (WB.roadIceLook) WB.roadIceLook(W.theme === 'ice');
    const R = G.road = { foes: [], allies: [], ents: [], corpses: [], stats: { kills: 0, gens: 0, secrets: 0, retreats: 0 }, storm: 0.35, stormTo: 0.35, sky: 0, flash: 0, party: cfg.party || 1, freeze: false, objs: [], dlg: [], t: 0, si: -1, steps: [], rings: [], marks: [], hold: {}, xp: 0, banner: null, rev: {}, boss: null, newUnlock: [], frags: 0, zoom: 1 };
    if (cfg.carry) { R.stats = Object.assign(R.stats, cfg.carry.stats); R.newUnlock = (cfg.carry.unlock || []).slice(); R.xp = cfg.carry.xp || 0; G.coinsGot = cfg.carry.coins || 0; R.stats.gens = 0; }
    const f0 = G.player; G.F.forEach(f => { if (f.kind === 'bot') { f.level = f0.level; f.maxhp = f0.maxhp; f.hp = f0.maxhp; f.name = f.name; } });
    const starts = W.spawns; G.F.forEach((f, i) => { const s = starts[i % starts.length], p = W.nearFloor(s.x + (i % 2 ? 36 : -36), s.y + (i > 1 ? 40 : -10), 3); f.x = p.x; f.y = p.y; f.st.invuln = 3.2; });
    if (cfg.carry && cfg.carry.slots) G.F.filter(f => f.team === 0 && !f.fixed && (f.kind === 'player' || f.kind === 'bot')).forEach((f, i) => { const c = cfg.carry.slots[i % cfg.carry.slots.length] || []; f.slots = f.slots.map((_, k) => c[k] ? WB.newAbility(c[k].id, c[k].lvl) : null); if (cfg.carry.hp != null) f.hp = Math.max(f.maxhp * 0.5, f.maxhp * cfg.carry.hp); });
    R.onFoeDeath = function (t, killer) {
      const c = t.road.cls;
      if (c === 'gen') { R.stats.gens++; G.text(t.x, t.y - 50, 'Générateur détruit (' + R.stats.gens + '/3)', '#7fd0ff', 16); }
      else if (c === 'gardien') { R.miniDead = true; R.stats.mini = (R.stats.mini || 0) + 1; if (R.boss === t) R.boss = null; const r = WB.roadSave(); if (!r.unlocked.gardien) { r.unlocked.gardien = 1; R.newUnlock.push('Le Gardien des Tempêtes'); banner(R, 'PERSONNAGE DÉBLOQUÉ', 'Le Gardien des Tempêtes'); G.sfx('levelup'); WB.ui.commit(); } }
      else if (c === 'seigneur') { R.bossDead = true; R.stats.boss = 1; R.cine = { t: 0 }; R.freeze = true; R.camT = { x: W.pts.center.x, y: W.pts.center.y }; R.boss = null; for (const p of party(G)) p.st.invuln = 60; }
      else if (c === 'npc') { R.npcDead = true; R.npcObj = t; R.fail = 'Le prisonnier est tombé.'; }
    };
    const mk = ACTS[cfg.map]; R.steps = mk(G, R, W); R.actDef = cfg.map;
    if (WB.roadEvents && cfg.act !== 'mini') WB.roadEvents(G, R, W);
    G.finish = function () { roadFinish(G); };
    if (cfg.act === 'mini') { R.steps = [{ txt: 'Terrasse le Gardien des Tempêtes', marks: () => R.boss ? [R.boss] : [], init() { spawnMini(G, 52, 22, cfg.tier || 3); }, upd() { return R.miniDead; } }]; R.steps.forEach(s => { s.last = true; }); }
    G.cam.x = G.player.x; G.cam.y = G.player.y; R.nextStep = () => nextStep(G);
    nextStep(G);
  };
  function nextStep(G) {
    const R = G.road; R.si++; const s = R.steps[R.si]; R.xp += 4; if (R.si > 0) { R.stats.steps = (R.stats.steps || 0) + 1; G.sfx('coin'); }
    if (!s) { completeAct(G); return; }
    R.step = s; if (s.init) s.init(G, R, s); if (R.si > 0 || R.steps.length > 1) { R.objFlash = 1.2; }
  }
  function completeAct(G) {
    const R = G.road; if (R.done) return; const cfg = G.cfg;
    const last = R.step && R.step.last;
    if (cfg.map === 'palace' && cfg.act === 'a3') { R.trans = { t: 0, target: 'stormHall' }; R.step = null; G.sfx('el_tp', 0.9); return; }
    if (cfg.map === 'citadelle' && cfg.act === 'z6' && cfg.level === 2 && R.trans && R.trans.targetLevel === 3) { R.step = null; return; }
    R.done = true; R.win = true; R.step = null; G.finish();
  }
  function roadFinish(G) {
    const R = G.road; G.over = true; WB.sdk.msg('gameplay_stopped');
    const ps = G.F.filter(f => f.team === 0 && (f.kind === 'player' || f.kind === 'bot'));
    const win = !!R.win, st = R.stats;
    const xp = (st.kills || 0) * 3 + (st.gens || 0) * 8 + (st.secrets || 0) * 12 + (st.retreats || 0) * 25 + (st.mini || 0) * 60 + (st.boss ? 250 : 0) + (st.steps || 0) * 6 + (win ? 60 : 0) + R.xp;
    G.players = ps; G.results = { road: true, rows: ps, rank: 1, win: win, kills: G.player.kills, deaths: G.player.deaths, mk: 0, coins: G.coinsGot, teams: false, xp: win ? xp : Math.round(xp * 0.4), fail: R.fail || null, unlocks: R.newUnlock, stats: st, boss: !!st.boss, mini: !!st.mini };
    G.sfx(win ? 'win' : 'lose');
  }

  // ---------- boucle ----------
  const prevUpd = WB.updateHands;
  WB.updateHands = function (dt) {
    if (prevUpd) prevUpd(dt); const G = WB.G; if (!G || !G.road || G.over) return;
    roadUpdate(G, dt);
  };
  function roadUpdate(G, dt) {
    const R = G.road; R.t += dt; R.rings.length = 0; WB.roadEntsUpdate(G, dt); R.zoom += (((R.boss && R.boss.road.cls === 'seigneur') || R.cine ? 0.72 : 1) - R.zoom) * Math.min(1, dt * 2);
    if (!G.started) return;
    R.banner && (R.banner.t += dt) > R.banner.dur && (R.banner = null);
    R.objFlash = Math.max(0, (R.objFlash || 0) - dt);
    if (R.dlg.length) { const d = R.dlg[0]; d.t += dt; if (d.t > d.dur) R.dlg.shift(); }
    if (WB.roadEvtUpdate) WB.roadEvtUpdate(G, R, dt);
    // musique : thème tendu pour le mini-boss, lourd pour le boss, frénétique à partir de sa phase 2 ; retour au thème de combat ensuite
    { const bf = R.boss && R.boss.alive ? R.boss : null, c = bf && bf.road.cls;
      const th = !bf ? (G.world.theme === 'ice' ? 'frost' : 'battle') : (c === 'gardien' || c === 'blizzard' || c === 'givre' || c === 'froid' || c === 'commandant') ? 'mini' : (c === 'seigneur' || c === 'zero') ? ((bf.road.phase || 1) >= 2 ? 'boss2' : 'boss') : 'battle';
      if (WB.snd && R.musicTh !== th) { R.musicTh = th; try { WB.snd.music(th); } catch (e) {} } }
    // coffres secrets
    for (const o of R.objs) if (o.type === 'chest' && !o.open && nearPt(G, o, 55)) { o.open = true; R.stats.secrets++; G.sfx('chest'); G.fx('burst', o.x, o.y, { col: '#ffd24a', n: 22, life: 0.7 }); for (let i = 0; i < 6; i++) G.addPickup({ kind: 'coin', x: o.x + rnd(-30, 30), y: o.y + rnd(-30, 30), noPick: G.t + 0.3 }); G.addPickup({ kind: 'heart', x: o.x, y: o.y + 26, noPick: G.t + 0.4 }); banner(R, 'SECRET TROUVÉ', R.stats.secrets + ' secret(s)'); }
    // réanimation
    const down = G.F.filter(f => f.team === 0 && !f.alive && (f.kind === 'player' || f.kind === 'bot')), up = party(G).concat(R.comp && R.comp.alive && !R.comp.road.ko ? [R.comp] : []);
    for (const d of down) { const h = up.filter(p => dist(p, d) < 90).length; R.rev[d.id] = h ? Math.min(1, (R.rev[d.id] || 0) + dt / 2.6) : Math.max(0, (R.rev[d.id] || 0) - dt * 0.5); R.rings.push({ x: d.x, y: d.y, r: 56, p: R.rev[d.id], rev: true });
      if (R.rev[d.id] >= 1) { R.rev[d.id] = 0; d.alive = true; d.hp = d.maxhp * 0.5; d.st = { invuln: 2.5 }; d.dots = []; d.respawnT = 0; d.vx = d.vy = d.kx = d.ky = 0; G.fx('ring', d.x, d.y, { r: 90, col: '#7dff9a', life: 0.6, w: 6 }); G.fx('burst', d.x, d.y, { col: '#7dff9a', n: 18, life: 0.7 }); G.sfx('heal'); G.text(d.x, d.y - 40, 'Relevé !', '#7dff9a', 18); } }
    if (!R.done && !R.trans && !up.length) { R.fail = R.fail || 'Tout le groupe est à terre.'; R.win = false; R.done = true; G.finish(); return; }
    if (R.fail && !R.done) { R.done = true; R.win = false; G.finish(); return; }
    // cinématique de défaite du Seigneur
    if (R.cine) { const c = R.cine; c.t += dt; R.heart = Math.max(0, 1 - c.t / 4.5); R.stormTo = Math.max(0, 0.9 - c.t * 0.2); if (c.t < 0.1) { say(R, 'Seigneur de la Foudre', 'Le cœur... il s\'éteint... Impossible.', 3.4); G.shake(10); R.flash = 1; } if (c.t > 2.2 && !c.b) { c.b = 1; G.sfx('boom', 0.8); G.shake(8); R.ents.push({ type: 'flashRing', x: R.camT.x, y: R.camT.y, r: 400, t: 0, life: 1.4 }); } if (c.t > 3.6 && !c.n) { c.n = 1; say(R, 'Narrateur', 'L\'orage se calme sur le royaume de la Foudre.', 4); } if (c.t > 8) { R.camT = null; R.freeze = false; R.cine = null; R.done = true; R.win = true; G.finish(); } return; }
    if (R.trans) {
      R.trans.t += dt; for (const p of party(G)) p.st.invuln = 3; R.freeze = true;
      if (R.trans.t > 1.4 && !R.trans.go) {
        R.trans.go = 1;
        if (R.trans.targetLevel === 3) {
          const ps = G.F.filter(f => f.team === 0 && (f.kind === 'player' || f.kind === 'bot'));
          const carry = { slots: ps.map(p => p.slots.map(s => s ? { id: s.id, lvl: s.lvl } : null)), hp: ps[0] ? ps[0].hp / ps[0].maxhp : 1, stats: R.stats, xp: R.xp, coins: G.coinsGot, unlock: R.newUnlock };
          const save = WB.roadSave(); save.done['2.z6'] = 1; save.arenas = save.arenas || {}; save.arenas.frozen_sanctum = 1; save.recruited = save.recruited || {}; save.recruited.c_cmd = 1; save.recruited.c_sage = 1; save.recruited.c_heal = 1;
          const z = save.z6 || (save.z6 = {}); z.stage = 'refuge'; z.godBeaten = true;
          if (WB.ui && WB.ui.commit) WB.ui.commit();
          WB.ui.roadLaunch({ map: 'abysse', act: 'a1', level: 3, party: R.party, carry: carry });
        } else WB.ui.roadTransition(G);
      }
      return;
    }
    // alliés : réponse du leader et mission
    R.sdt = dt; const s = R.step; if (R.pendQ && R.pendQ.length) { const p = R.pendQ[0]; if (WB.roadScene.run(G, R, 'pq' + p.n, () => { const e = WB.roadSpeaker ? WB.roadSpeaker(G, p.who) : null; const a = []; if (e && e !== G.player) a.push({ cam: [G.player, e], snap: true }, { face: e, to: G.player }); a.push({ say: [p.who, p.txt], dur: p.dur }); a.hold = e ? [e] : []; return a; }, dt)) R.pendQ.shift(); } else if (s && s.upd) { R.marks = s.marks ? s.marks().filter(Boolean) : []; if (s.upd(G, R, dt, s)) nextStep(G); }
    R.stormTo = R.stormTo == null ? 0.35 : R.stormTo;
  }

  // ---------- IA des alliés : relever, suivre ----------
  WB.roadAllyAI = function (f, dt) {
    const G = WB.G, R = G.road; if (!R || R.freeze || !G.started || !f.alive) return false;
    const foe = R.foes.some(o => o.alive && o.road.cls !== 'gen' && o.road.cls !== 'crate' && dist(o, f) < 330);
    const dn = G.F.filter(p => p.team === 0 && !p.alive && (p.kind === 'player' || p.kind === 'bot'));
    let tgt = null;
    if (dn.length && !foe) { let b = 1e9; for (const d of dn) { const q = dist(d, f); if (q < b) { b = q; tgt = d; } } if (b < 60) { f.want.x = f.want.y = 0; return true; } }
    else if (!foe && G.player.alive) { if (dist(G.player, f) > 260) tgt = G.player; }
    if (!tgt) return false;
    const W = G.world; let gx = tgt.x, gy = tgt.y;
    if (!W.los(f.x, f.y, tgt.x, tgt.y)) { f.ai.pathT -= dt; if (!f.ai.path || f.ai.pathT <= 0) { f.ai.path = W.path(f.x, f.y, tgt.x, tgt.y); f.ai.pathI = 0; f.ai.pathT = 0.6; } const pa = f.ai.path; while (pa && f.ai.pathI < pa.length - 1 && Math.hypot(pa[f.ai.pathI].x - f.x, pa[f.ai.pathI].y - f.y) < 40) f.ai.pathI++; if (pa && pa[f.ai.pathI]) { gx = pa[f.ai.pathI].x; gy = pa[f.ai.pathI].y; } }
    const vx = gx - f.x, vy = gy - f.y, l = Math.hypot(vx, vy) || 1; f.want.x = vx / l; f.want.y = vy / l; return true;
  };
})(window.WB);
