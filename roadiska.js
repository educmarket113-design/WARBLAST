'use strict';
// Road Game niveau 2, zone 3 : ISKARYA, LA CITÉ SOUTERRAINE.
// Refuge de la résistance : portes, salle de commandement, quartiers, archives (avec passage secret), atelier, terrain d'entraînement, infirmerie.
// Trois dirigeants (compagnons) : le Guerrier (épreuve de la zone), le Gardien du savoir (3 archives), la Princesse (3 survivants sauvés).
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, GW = 72, PI2 = Math.PI * 2;
  WB.ROAD_LEVELS[1].acts[2] = { id: 'z3', name: 'Zone 3', sub: 'Iskarya, la cité souterraine', map: 'iskarya' };
  WB.ROAD_MAP_THEME.iskarya = 'ice';

  WB.ROAD_MAPS.iskarya = function (W, B) {
    B.rect(1, 1, GW - 2, 42, 1);
    const R = (x, y, w, h) => B.rect(x, y, w, h, 0);
    R(2, 19, 8, 6); R(10, 21, 6, 2); R(16, 16, 12, 12);      // entrée, couloir, hall des portes
    R(28, 21, 2, 2); R(30, 14, 16, 16);                       // salle de commandement
    R(21, 10, 2, 6); R(14, 3, 16, 8);                         // quartiers
    R(40, 10, 2, 4); R(40, 8, 10, 2); R(48, 3, 18, 9);        // archives
    R(62, 12, 2, 8);                                          // passage secret vers l'atelier
    R(46, 21, 6, 2); R(52, 20, 16, 10); R(68, 22, 3, 3);      // atelier et sortie
    R(21, 28, 2, 3); R(8, 31, 16, 9);                         // terrain d'entraînement
    R(38, 30, 2, 4); R(32, 34, 14, 8);                        // infirmerie
    for (const [x, y] of [[34, 24], [42, 24], [20, 20], [24, 24], [12, 34], [20, 37], [36, 38], [42, 38], [56, 25], [60, 23], [54, 7], [62, 6]]) B.set(x, y, 5);
    const px = B.px;
    W.pts = { cave: true, start: px(5, 22), gate: px(22, 22), hall: px(38, 22), train: px(16, 35), infirm: px(39, 38), archives: [px(52, 5), px(60, 9), px(62, 16)], exit: px(69, 23),
      leaders: { c_cmd: px(34, 18), c_sage: px(38, 17), c_heal: px(42, 18) }, caches: [px(18, 4), px(56, 26)], crates: [[16, 5], [17, 5], [58, 22], [59, 22]], ambush: [], elite: [] };
    W.spawns = [W.pts.start, px(6, 20), px(6, 24), px(8, 22)];
  };

  const io0 = WB.roadIceObjDraw;
  WB.roadIceObjDraw = function (ctx, o, time) {
    if (o.type === 'leader') {
      ctx.save(); ctx.translate(o.x, o.y); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 22, 26, 8, 0, 0, PI2); ctx.fill();
      ctx.scale(1.15, 1.15); WB.ROAD_BODY[o.id](ctx, { dir: o.dir || 1, t: time, anim: 0, act: 0, walk: 0, moving: false, hurt: false, st: 'idle' }); ctx.scale(1 / 1.15, 1 / 1.15);
      if (o.p > 0) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 44, -Math.PI / 2, -Math.PI / 2 + PI2 * o.p); ctx.stroke(); }
      if (o.chosen) { ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(8, -44); ctx.lineTo(-8, -44); ctx.closePath(); ctx.fill(); }
      ctx.restore(); return true;
    }
    if (o.type === 'archive') {
      if (o.done) return true; ctx.save(); ctx.translate(o.x, o.y + Math.sin(time * 2.4 + o.id) * 3); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 50); g.addColorStop(0, 'rgba(160,220,255,.7)'); g.addColorStop(1, 'rgba(90,160,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 50, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#e8d9a8'; ctx.strokeStyle = '#5a4520'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.rect(-14, -18, 28, 36); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-9, -10 + k * 8); ctx.lineTo(9, -10 + k * 8); ctx.stroke(); }
      if (o.p > 0) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 32, -Math.PI / 2, -Math.PI / 2 + PI2 * o.p); ctx.stroke(); }
      ctx.restore(); return true;
    }
    return io0 ? io0(ctx, o, time) : false;
  };

  WB.ROAD_ACTS.iskarya = function (G, R, W) {
    const P = W.pts, K = WB.roadKit, say = (w, t, d) => K.say(R, w, t, d), sayS = (w, t, d) => K.sayS(R, w, t, d), sv = () => WB.roadSave();
    const sp = (list, group, alert, o) => { for (const e of list) { const p = W.nearFloor(e[1] * TS + TS / 2, e[2] * TS + TS / 2, 3); const f = WB.roadSpawn(G, e[0], p.x, p.y, Object.assign({ group: group, alert: alert !== false }, o || {})); if (e[3]) f.name = e[3]; } };
    let waveN = 0, protT = 0, npcs = [], found = 0, sageUnlocked = false;
    const savedArchives = sv().archiveIds || {}; P.archives.forEach((a, i) => { const done = !!savedArchives['z3.' + i]; if (done) found++; R.objs.push({ type: 'archive', id: i, x: a.x, y: a.y, p: done ? 1 : 0, done: done }); });
    ['c_cmd', 'c_sage', 'c_heal'].forEach(id => { const q = P.leaders[id]; R.objs.push({ type: 'leader', id: id, x: q.x, y: q.y, p: 0, dir: id === 'c_cmd' ? 1 : id === 'c_sage' ? 1 : -1, chosen: false }); });
    const rec = () => { const r = sv(); r.recruited = r.recruited || {}; return r.recruited; };
    const holdObj = (o, key, secs, dt, rad) => { const h = R.hold[key] || 0, ok = K.nearPt(G, o, rad || 100); R.hold[key] = ok ? Math.min(secs, h + dt) : Math.max(0, h - dt * 1.5); o.p = R.hold[key] / secs; return o.p >= 1; };
    const leaders = () => R.objs.filter(o => o.type === 'leader');
    return [
      { txt: 'Avance vers les portes d\'Iskarya', marks: () => [P.gate], init() { R.stormTo = 0.15; K.banner(R, 'ZONE 3', 'Iskarya, la cité souterraine'); say('Narrateur', 'Sous la glace, une cité taillée dans la roche. Les derniers de la résistance y vivent à la lueur des cristaux.', 5); }, upd(G, R, dt) { return K.hold(G, R, 'g3', P.gate, 170, 0.7, dt); } },
      { txt: 'Repousse l\'assaut sur les portes', marks: () => K.foesOf(G, 'asl').slice(0, 3), sub: () => 'Ennemis restants : ' + K.foesOf(G, 'asl').length,
        init() { K.banner(R, 'ASSAUT', 'Des soldats corrompus attaquent les portes'); G.sfx('el_hcharge2', 0.7); const e = K.extra(G); sp([['soldier', 17, 18], ['lancier', 17, 26], ['lancier', 26, 18], ['soldier', 26, 26], ['pisteur', 22, 17], ['pisteur', 22, 27]].concat(e ? [['brute', 24, 22]] : []), 'asl', true); say('Garde d\'Iskarya', 'Tenez les portes ! Si le hall tombe, la cité est perdue.', 4); },
        upd() { return K.foesOf(G, 'asl').length === 0; } },
      { txt: 'Rejoins la salle de commandement', marks: () => [P.hall], init() { say('Narrateur', 'Les portes tiennent. Les trois dirigeants de la résistance t\'attendent dans la salle de commandement.', 4.5); }, upd(G, R, dt) { return K.hold(G, R, 'h3', P.hall, 180, 0.8, dt); } },
      { txt: 'Écoute les trois dirigeants', marks: () => leaders().filter(o => !o.heard), sub: () => 'Approche-toi de chacun',
        init() { sayS('Guerrier', 'Je rejoins ceux qui réussissent mon épreuve : un duel, des vagues de troupes, des survivants à protéger.', 5.5); },
        upd(G, R, dt) {
          let n = 0; for (const o of leaders()) { const k = 'ls' + o.id; if (holdObj(o, k, 1.0, dt, 90)) { if (!o.heard) { o.heard = true; const t = { c_cmd: ['Guerrier', 'Réussis mon épreuve au terrain d\'entraînement.'], c_sage: ['Gardien du savoir', 'Trouve les trois archives d’Iskarya. Elles renferment mon savoir.'], c_heal: ['Princesse', 'Sauve au moins trois survivants et je marcherai avec toi.'] }[o.id]; say(t[0], t[1], 4.5); } } if (o.heard) n++; }
          return n >= 3;
        } },
      { txt: 'Épreuve du Commandant : le duel', marks: () => K.foesOf(G, 'duel'), sub: () => K.foesOf(G, 'duel').length ? 'Chevalier corrompu : à terre ?' : '',
        init() { R.stormTo = 0.3; K.banner(R, 'DUEL', 'Épreuve du Guerrier'); G.sfx('el_reson', 0.8); sayS('Guerrier', 'Un chevalier corrompu a pris mon poignard. Reprends-le.', 4); sp([['brute', 16, 35, 'Chevalier corrompu']], 'duel', true, { elite: true, hpMul: 1.6 }); },
        upd() { return K.foesOf(G, 'duel').length === 0; } },
      { txt: 'Épreuve du Commandant : survis aux vagues', marks: () => K.foesOf(G, 'vague').slice(0, 3), sub: () => 'Vague ' + Math.min(3, waveN) + '/3',
        init() { waveN = 0; },
        upd(G, R, dt) {
          if (K.foesOf(G, 'vague').length === 0) { if (waveN >= 3) return true; waveN++; K.banner(R, 'VAGUE ' + waveN + '/3', 'Les troupes de glace avancent'); G.sfx('el_hcharge2', 0.6); const L = [[['soldier', 12, 33], ['lancier', 20, 33], ['archer', 16, 38]], [['pisteur', 10, 34], ['pisteur', 22, 34], ['lancier', 16, 32], ['archer', 12, 38]], [['brute', 16, 33], ['lancier', 10, 36], ['lancier', 22, 36], ['archer', 16, 38]]][waveN - 1]; sp(L, 'vague', true); }
          return false;
        } },
      { txt: 'Épreuve du Commandant : protège les survivants', marks: () => npcs.filter(n => n.alive), sub: () => 'Tiens ' + Math.max(0, Math.ceil(25 - protT)) + ' s',
        init() {
          protT = 0; for (const [x, y] of [[13, 35], [19, 35]]) { const q = W.nearFloor(x * TS + 32, y * TS + 32, 2); npcs.push(WB.roadSpawn(G, 'npc', q.x, q.y, { ally: true, noSpawn: true })); }
          sayS('Guerrier', 'Deux survivants sont pris au piège. Garde-les en vie pendant que les troupes arrivent.', 4.5);
          G.later(2, function () { sp([['lancier', 9, 33], ['pisteur', 22, 33], ['soldier', 16, 38], ['pisteur', 10, 38]], 'prot', true); });
        },
        upd(G, R, dt) { protT += dt; if (protT >= 25) { for (const n of npcs) { if (!n.alive) continue; const i = G.F.indexOf(n); if (i >= 0) G.F.splice(i, 1); R.allies = R.allies.filter(x => x !== n); G.fx('burst', n.x, n.y, { col: '#9dffb0', n: 16, life: 0.6 }); } for (const f of K.foesOf(G, 'prot')) { f.hp = 0; G.kill(f, null, null); } return true; } return false; } },
      { txt: 'Le Guerrier te rejoint', marks: () => leaders().filter(o => o.id === 'c_cmd'),
        init() { const fresh = !rec().c_cmd; rec().c_cmd = 1; const r = sv(); if (!r.companion) r.companion = 'c_cmd'; if (fresh) { R.newUnlock.push('Compagnon : Le Guerrier'); K.banner(R, 'RECRUTÉ', 'Le Guerrier'); G.sfx('levelup', 0.9); if (WB.ui && WB.ui.commit) WB.ui.commit(); } sayS('Guerrier', 'Épreuve réussie. Mon poignard est à toi quand tu me choisis comme compagnon.', 5); },
        upd(G, R, dt) { const o = leaders().find(x => x.id === 'c_cmd'); return holdObj(o, 'rc', 0.8, dt, 110); } },
      { txt: 'Explore les archives d\'Iskarya', marks: () => R.objs.filter(o => o.type === 'archive' && !o.done), sub: () => 'Archives d’Iskarya : ' + found + '/3',
        init() { sayS('Gardien du savoir', 'Les trois archives sont dispersées dans Iskarya. L’une est cachée dans un passage secret, vers l’atelier.', 5); },
        upd(G, R, dt) {
          for (const o of R.objs) { if (o.type !== 'archive' || o.done) continue; if (holdObj(o, 'ar' + o.id, 1.2, dt, 80)) { o.done = true; found++; const r = sv(); r.archiveIds = r.archiveIds || {}; r.archiveIds['z3.' + o.id] = 1; r.archives = Object.keys(r.archiveIds).length; R.xp += 6; G.sfx('levelup', 0.6); G.fx('burst', o.x, o.y, { col: '#cfeaff', n: 18, life: 0.7 }); G.text(o.x, o.y - 44, 'Archive trouvée (' + found + '/3)', '#9ad8ff', 16); } }
          if (found >= 3 && !sageUnlocked) { sageUnlocked = true; if (!rec().c_sage) { rec().c_sage = 1; R.newUnlock.push('Compagnon : Le Sage'); K.banner(R, 'RECRUTÉ', 'Le Sage rejoint le groupe'); G.sfx('levelup', 0.9); say('Gardien du savoir', 'Tu as retrouvé les trois archives. Mon savoir est désormais à tes côtés.', 4.5); if (WB.ui && WB.ui.commit) WB.ui.commit(); } }
          return found >= 3;
        } },
      { txt: 'Va voir la Princesse, à l\'infirmerie', marks: () => [P.infirm],
        init() { say('Narrateur', 'La Princesse soigne les blessés à l\'infirmerie, au sud de la salle de commandement.', 4); },
        upd(G, R, dt) {
          if (!K.hold(G, R, 'inf', P.infirm, 170, 0.9, dt)) return false;
          const r = sv(), n = r.survivors || 0;
          if (n >= 3) { const fresh = !rec().c_heal; rec().c_heal = 1; if (fresh) { R.newUnlock.push('Compagnon : La Princesse'); K.banner(R, 'RECRUTÉE', 'La Princesse'); G.sfx('levelup', 0.9); if (WB.ui && WB.ui.commit) WB.ui.commit(); } sayS('Princesse', 'Tu as sauvé ' + n + ' survivants. Je marche avec toi.', 4.5); }
          else sayS('Princesse', 'Il me faut au moins trois survivants sauvés. Retourne aux Marches du Givre.', 5);
          if (WB.ui && WB.ui.commit) WB.ui.commit(); return true;
        } },
      { txt: 'Choisis ton compagnon', marks: () => (sv().companion && rec()[sv().companion] ? [P.exit].concat(leaders().filter(o => rec()[o.id] && o.id !== sv().companion)) : leaders().filter(o => rec()[o.id])), sub: () => 'Un seul à la fois : ' + (sv().companion ? WB.COMPS[sv().companion].name : 'aucun'),
        init() { say('Narrateur', 'Un seul compagnon peut te suivre. Reste près d\'un dirigeant recruté pour le choisir, puis rejoins la sortie.', 5); },
        upd(G, R, dt) {
          const r = sv(); if (r.companion && !rec()[r.companion]) r.companion = null; for (const o of leaders()) { o.chosen = r.companion === o.id; if (!rec()[o.id]) continue; if (holdObj(o, 'ch' + o.id, 1.0, dt, 90) && r.companion !== o.id) { r.companion = o.id; R.hold['ch' + o.id] = 0; o.p = 0; G.sfx('levelup', 0.6); G.text(o.x, o.y - 70, 'Compagnon choisi', '#ffd24a', 16); if (WB.ui && WB.ui.commit) WB.ui.commit(); } }
          return !!r.companion && K.hold(G, R, 'ex3', P.exit, 130, 1.2, dt);
        } }
    ].map((s, i, a) => { if (i === a.length - 1) s.last = true; return s; });
  };
})(window.WB);
