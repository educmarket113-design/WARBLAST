// Road Game, niveau 3 : moteur de scénario du Royaume des Abysses.
// - répartition aléatoire (puis fixe) des 3 fragments du trident entre 3 des 5 monstres
// - lecteur de scènes (bandes noires, sous-titres, caméra, bouton Passer) ; les scènes sont vues une fois par sauvegarde
// - scènes d'arrivée, d'introduction de chaque monstre, de révélations et de fin de collecte
// Tout est enregistré dans la sauvegarde existante (WB.roadSave().abyss.story), pas de second système.
(function (WB) {
  'use strict';
  const K = WB.roadKit, H = WB.ROAD_H, dist = H.dist;
  const MON = { a2: { map: 'abysse_serpent', cls: 'ab_serpent', name: 'Serpent des Profondeurs' }, a3: { map: 'abysse_devoreur', cls: 'ab_devoreur', name: 'Dévoreur' },
    a4: { map: 'abysse_crabe', cls: 'ab_crabe', name: 'Crabe Colosse' }, a5: { map: 'abysse_raie', cls: 'ab_raie', name: 'Raie Fantôme' }, a6: { map: 'abysse_croco', cls: 'ab_croco', name: 'Crocodile des Fosses' } };
  const PIECE = { head: ['TÊTE DU TRIDENT', 'la tête'], mid: ['MILIEU DU TRIDENT', 'le milieu'], low: ['BAS DU TRIDENT', 'le bas'] };
  const COL = { 'Roi des Abysses': '#7fe3ff', 'Narrateur': '#ffe9a8', 'Voix': '#c9b3ff', 'Artisan': '#ffb86a' };

  // ---------- état de l'histoire ----------
  function st() {
    const S = WB.roadSave(); S.abyss = S.abyss || { dead: {}, cine: false };
    const T = S.abyss.trident = S.abyss.trident || { head: false, mid: false, low: false };
    let s = S.abyss.story;
    if (!s) {
      s = S.abyss.story = { seen: {}, map: {}, killed: {}, order: [], allPieces: false };
      // anciennes sauvegardes : on respecte les fragments déjà détenus (ancienne règle : Serpent=tête, Crabe=milieu, Croco=bas)
      const fixed = { a2: 'head', a4: 'mid', a6: 'low' }, held = {}; for (const a in fixed) if (T[fixed[a]]) { s.map[a] = fixed[a]; held[fixed[a]] = 1; }
      const freeP = ['head', 'mid', 'low'].filter(p => !held[p]).sort(() => Math.random() - 0.5);
      const freeA = Object.keys(MON).filter(a => !s.map[a]).sort(() => Math.random() - 0.5);
      for (const p of freeP) s.map[freeA.pop()] = p;
      for (const a in MON) if (!s.map[a]) s.map[a] = null;
    }
    return s;
  }
  function commit() { try { WB.ui.commit(); } catch (e) {} try { WB.save && WB.save(true); } catch (e) {} }
  function pieces() { const T = st() && WB.roadSave().abyss.trident; return (T.head ? 1 : 0) + (T.mid ? 1 : 0) + (T.low ? 1 : 0); }
  // récapitulatif affiché sur l'écran de choix des actes du niveau 3
  function recap() { const s = st(), T = WB.roadSave().abyss.trident; return 'Monstres vaincus : ' + Object.keys(s.killed).length + '/5   Fragments du trident : ' + pieces() + '/3   Trident : ' + (s.restored ? 'restauré' : 'brisé'); }
  WB.abyssStory = { recap: recap, state: st, pieces: pieces, MON: MON, COL: COL, commit: commit };

  // ---------- textes ----------
  const SC_REF = {}; const SC = SC_REF; Object.assign(SC, {
    arrivee: [
      ['Narrateur', 'Le portail se referme derrière vous. Autour de vous, l\'eau ne coule pas : elle est suspendue, immobile, comme retenue par une main.'],
      ['Roi des Abysses', 'Étrangers... je vous attendais. Ne craignez pas la pression, c\'est ma magie qui vous garde en vie.'],
      ['Roi des Abysses', 'Je suis le Roi des Abysses. Ce royaume était le plus paisible de l\'océan. Aujourd\'hui, cinq monstres en ont pris les clés.'],
      ['Roi des Abysses', 'Le trident de Poséidon, qui protégeait mon peuple, a été brisé en trois morceaux. Chaque morceau est tombé aux mains d\'une bête.'],
      ['Roi des Abysses', 'Sans le trident, je suis faible. Vous devez affronter ces monstres vous-mêmes. Dans l\'ordre que vous voudrez.'],
      ['Roi des Abysses', 'Prenez garde : ils ne se laisseront pas faire, et la cité engloutie n\'est que le début. Commencez par elle.']
    ],
    m_a2: [['Narrateur', 'Des îlots flottent sur une eau noire. Quelque chose de très long s\'y glisse sans faire de vagues.'], ['Roi des Abysses', 'Le Serpent des Profondeurs. Il frappe vite et il frappe de loin. Ne restez jamais en ligne droite devant lui.']],
    m_a3: [['Narrateur', 'Une immense place, vide. Des lueurs tournent lentement au-dessus, comme des yeux qui cherchent.'], ['Roi des Abysses', 'Le Dévoreur. Il aspire tout ce qui bouge. Quand il appelle ses yeux, restez groupés et détruisez-les.']],
    m_a4: [['Narrateur', 'Des épaves s\'empilent sur le fond. Une carapace géante en émerge, un crâne gravé sur le dos.'], ['Roi des Abysses', 'Le Crabe Colosse. Lent à tourner, terrible quand il charge. Laissez-le se jeter sur un mur.']],
    m_a5: [['Narrateur', 'Au bord d\'un gouffre, une ombre plate glisse sans bruit. Une lueur pend devant elle, comme un appât.'], ['Roi des Abysses', 'La Raie Fantôme. Ne regardez pas la lueur : elle aveugle. Gardez vos distances et frappez quand elle plonge.']],
    m_a6: [['Narrateur', 'Dans une fosse hérissée de piliers, un souffle lourd fait trembler l\'eau. Les écailles d\'un dos immense affleurent.'], ['Roi des Abysses', 'Le Crocodile des Fosses. Sa gueule est mortelle, mais ses pointes sortent du sol : surveillez les anneaux.']],
    a1_fin: [['Narrateur', 'La cité engloutie est sauvée. Des couloirs de corail s\'ouvrent maintenant vers cinq territoires, chacun gardé par un monstre.'],
      ['Roi des Abysses', 'Cinq monstres, trois morceaux de trident : les bêtes les ont dispersés. Je ne sais pas lesquelles les portent.'],
      ['Roi des Abysses', 'L\'ordre est à vous. Abattez-les tous : c\'est la condition pour que les portes de mon Sanctuaire s\'ouvrent.']],
    ko1: [['Roi des Abysses', 'Une bête de moins. Elle ne s\'est pas levée seule : quelqu\'un a ouvert sa cage. Mon frère, le Roi des Invocations, en sait plus qu\'il ne le dit.']],
    ko2: [['Roi des Abysses', 'Je dois vous avouer une chose : la pieuvre géante qui hantait ces eaux n\'a jamais été à moi.'], ['Roi des Abysses', 'Elle a été volée, il y a longtemps, par le Roi des Invocations. Je ne la possède pas, et je ne peux pas l\'appeler.']],
    ko3: [['Roi des Abysses', 'Trois sont tombées. Mon frère ne se contente pas de voler : il lâche ces bêtes sur mon royaume pour m\'affaiblir.'], ['Roi des Abysses', 'Ce qu\'il cherche, je l\'ignore. Mais il n\'agit jamais sans raison.']],
    ko4: [['Roi des Abysses', 'Plus qu\'une. Je sens déjà le Sanctuaire répondre à votre approche.']],
    p1: [['Roi des Abysses', 'Un premier morceau du trident. Je le sens répondre, même d\'ici.']],
    p2: [['Roi des Abysses', 'Deux morceaux. Le trident vibre, mais il reste incomplet : il en manque un.']],
    p3: [['Narrateur', 'Les trois morceaux vibrent ensemble, mais ne tiennent pas l\'un à l\'autre. Le métal refuse de se souder.'], ['Roi des Abysses', 'Il faut un artisan-magicien pour les réunir. Je ne puis plus quitter mon sanctuaire. Quand les cinq monstres seront tombés, venez à moi.']],
    k5: [['Narrateur', 'Le cinquième monstre s\'effondre. Au loin, quelque chose de lourd s\'ouvre dans la roche.'], ['Roi des Abysses', 'Il ne reste plus que moi. Venez au Sanctuaire du Roi.']]
  });

  // ---------- lecteur de scènes ----------
  function play(R, id, onEnd, cam) {
    const s = st(); if (s.seen[id] || !SC[id]) { if (onEnd) onEnd(); return false; }
    R.scn = { id: id, lines: SC[id], i: 0, t: 0, ph: 0, onEnd: onEnd, cam: cam || null, cin: 0 }; R.freeze = true; return true;
  }
  function endScene(R) {
    const sc = R.scn; if (!sc) return; st().seen[sc.id] = true; R.scn = null; R.freeze = false; R.camT = null; commit(); if (sc.onEnd) sc.onEnd();
  }
  function tick(G, R, dt) {
    const sc = R.scn; if (!sc) return false;
    sc.cin += dt; sc.t += dt; R.freeze = true;
    for (const p of G.F) if (p.team === 0 && (p.kind === 'player' || p.kind === 'bot')) { p.st.invuln = Math.max(p.st.invuln || 0, 3); p.st.stun = 0.2; if (p.want) p.want.x = p.want.y = 0; }
    if (sc.cam) { const me = K.party(G)[0] || G.player; if (!R.camT) R.camT = { x: me.x, y: me.y }; R.camT.x += (sc.cam.x - R.camT.x) * Math.min(1, dt * 1.6); R.camT.y += (sc.cam.y - R.camT.y) * Math.min(1, dt * 1.6); }
    const ln = sc.lines[sc.i]; const need = 2.4 + ln[1].length * 0.045;
    if (sc.skip || sc.next || sc.t > need) {
      if (sc.skip) { sc.i = sc.lines.length; } else if (sc.next && sc.t < 0.35) { sc.next = false; return true; } else sc.i++; sc.next = false; sc.t = 0;
      if (sc.i >= sc.lines.length) { endScene(R); return false; }
    }
    return true;
  }
  const inp = e => { const G = WB.G, R = G && G.road, sc = R && R.scn; if (!sc) return; if (e.type === 'keydown') { if (e.key === 'Escape') sc.skip = true; else if (e.key === 'Enter' || e.key === ' ') sc.next = true; return; }
    const r = e.target && e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null; if (!r || !r.width) { sc.next = true; return; }
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    if (fx > 0.82 && fy < 0.18) sc.skip = true; else sc.next = true; };
  window.addEventListener('pointerdown', inp); window.addEventListener('keydown', inp);

  WB.abyssStory.play = play; WB.abyssStory.tick = tick; WB.abyssStory.SC = SC;
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road, sc = R && R.scn; if (!sc) return;
    const U = WB.ui, T = U.text, k = Math.min(1, sc.cin * 2) * H2 * 0.11; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, k); ctx.fillRect(0, H2 - k, W, k);
    const ln = sc.lines[sc.i]; if (!ln) return;
    if ((ln[0] === 'Roi des Abysses' || ln[0] === 'Narrateur') && WB.roadSayBubble) {
      // bulle de bande dessinée : le Roi apparaît en projection flottante, sa bulle au-dessus de sa tête ; le narrateur parle en bas
      const fake = { view: { x0: 0, y0: 0, w: W, h: H2 }, player: null, F: [], road: null, t: 0 }, ex = ln[0] === 'Narrateur';
      const u = Math.min(1, sc.cin / 1.6), e = 1 - Math.pow(1 - u, 3), mv = u < 1, kx = W * (1.05 - 0.31 * e), ky = H2 * 0.5 + (mv ? 0 : Math.sin(sc.cin * 2) * 6);
      if (!ex && WB.abyssDrawBody) {
        ctx.save(); ctx.globalAlpha = 0.8 * Math.min(1, sc.t * 3); ctx.shadowColor = '#7fe3ff'; ctx.shadowBlur = 18;
        try { WB.abyssDrawBody(ctx, 'ab_roi', kx, ky, { dir: -1, walk: sc.cin * 9, moving: mv, t: sc.cin }, Math.min(0.55, W / 1800)); } catch (e) {}
        ctx.restore(); fake.player = { x: kx, y: ky, r: 30, scale: 1.2 };
      }
      WB.roadSayBubble(ctx, fake, W, H2, { who: ln[0], txt: ln[1], t: Math.max(0.3, sc.t), dur: 1e3 });
    } else {
    const col = COL[ln[0]] || '#fff', bw = Math.min(W - 80, 760), bx = (W - bw) / 2, by = H2 - k - 108;
    U.panel(bx, by, bw, 92, { r: 14, fill: 'rgba(6,10,28,.9)', stroke: col });
    T(ln[0], bx + 16, by + 20, 17, col, 'left', 4);
    const words = ln[1].split(' '); let line = '', y = by + 44; ctx.font = 'bold 15px sans-serif';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > bw - 32 && line) { T(line, bx + 16, y, 15, '#fff', 'left', 3); y += 20; line = w; } else line = t; }
    if (line) T(line, bx + 16, y, 15, '#fff', 'left', 3);
    T('Toucher : suite', bx + bw - 12, by + 82, 11, '#9ab', 'right', 2);
    }
    U.panel(W - 112, 14, 98, 30, { r: 10, fill: 'rgba(0,0,0,.6)', stroke: '#fff' }); T('Passer ▸▸', W - 63, 34, 14, '#fff', 'center', 3);
  };

  // ---------- fragments : pièce attribuée au monstre, ramassage ----------
  function fragStep(act, A, G, R, W) {
    const s = st(), pc = s.map[act], mon = MON[act];
    return { txt: 'Récupère ' + PIECE[pc][1] + ' du trident de Poséidon', last: true, marks: () => R.fragS && !R.fragS.taken ? [R.fragS] : [],
      init() {
        const at = A.pos || W.pts.lair;
        R.fragS = { x: at.x, y: at.y, taken: !!WB.roadSave().abyss.trident[pc], piece: pc };
        if (R.fragS.taken) K.banner(R, 'FRAGMENT DÉJÀ POSSÉDÉ', 'Tu détiens déjà ' + PIECE[pc][1] + ' du trident'); else G.sfx('levelup');
      },
      upd(G, R, dt) {
        if (tick(G, R, dt)) return false; const F = R.fragS; if (F.taken) return true;
        for (const p of K.party(G)) if (dist(p, F) < 60) {
          F.taken = true; WB.roadSave().abyss.trident[pc] = true; commit(); G.sfx('heal'); G.fx('ring', F.x, F.y, { r: 90, col: '#ffe08a', life: 0.6, w: 6 });
          const n = pieces(); K.banner(R, PIECE[pc][0] + ' OBTENU', 'Fragment ' + n + ' sur 3 : ' + mon.name);
          if (n === 3) s.allPieces = true; commit();
          return !play(R, 'p' + n, null, null) || false;   // la scène se joue, l'étape se ferme ensuite
        }
        return false;
      } };
  }
  WB.abyssDrawFrag = function (ctx, G, time) {
    const R = G.road, F = R && R.fragS; if (!F || F.taken) return;
    if (F.piece === 'head' && WB.abyssDrawTrident) WB.abyssDrawTrident(ctx, F.x, F.y, time, 1.15);
    else if (F.piece === 'mid' && WB.abyssDrawMid) WB.abyssDrawMid(ctx, F.x, F.y, time, 1.15);
    else if (F.piece === 'low' && WB.abyssDrawLow) WB.abyssDrawLow(ctx, F.x, F.y, time, 1.15);
  };
  const prevTop = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) { if (prevTop) prevTop(ctx, G, time); WB.abyssDrawFrag(ctx, G, time); };

  // mémoire mobile : à l'entrée d'un acte, on libère toutes les planches de monstres déjà chargées (elles se rechargent à la demande)
  WB.abyssFreeSheets = function (keep) { const S = WB.abyssSheets || {}; for (const k in S) if (!keep || keep.indexOf(k) < 0) { try { S[k](); } catch (e) {} } };
  // ---------- branchement sur les actes ----------

  // ---------- habitants des territoires : fuient, se cachent ou attaquent ; chacun laisse un cœur ----------
  const HAB_N = { flee: 3, hide: 2, fight: 2 }, HPAL = [['#f0d9a8', '#c4a060'], ['#c8e6f0', '#6aa0b8'], ['#e8c8d8', '#b87890']];
  function habBuild(G, R, W) {
    const out = [], c = [], lair = W.pts.lair, st0 = W.pts.start; R.habs = out;
    for (let y = 4; y < W.gh - 4; y += 2) for (let x = 4; x < W.gw - 4; x += 2) { const px = x * TS0 + TS0 / 2, py = y * TS0 + TS0 / 2; if (W.codeAt(px, py) === 0 && dist({ x: px, y: py }, lair) > 1300 && dist({ x: px, y: py }, st0) > 500) c.push([px, py]); }
    if (!c.length) return;
    const pick = () => c.splice(Math.floor(Math.random() * c.length), 1)[0] || c[0];
    for (const m in HAB_N) for (let i = 0; i < HAB_N[m]; i++) { const p = pick(); if (!p) continue;
      if (m === 'fight') { const f = WB.roadSpawn(G, FIGHT_CLS[i % FIGHT_CLS.length], p[0], p[1], { group: 'hab', alert: false }); if (f) { f.road.hab = 1; f.road.oneHeart = false; } }
      else out.push({ x: p[0], y: p[1], hx: p[0], hy: p[1], mode: m, dir: 1, walk: 0, moving: false, pal: HPAL[i % 3], panic: 0, gone: false }); }
  }
  const TS0 = 64, FIGHT_CLS = ['ab_guerrier', 'ab_eclaireur'];
  function habUpdate(G, R, dt) {
    const W = G.world, ps = K.party(G); if (!R.habs) return;
    for (const h of R.habs) {
      if (h.gone) continue; let near = null, nd = 1e9; for (const p of ps) { const d = dist(h, p); if (d < nd) { nd = d; near = p; } }
      if (near && nd < 48) { h.gone = true; G.addPickup({ kind: 'heart', x: h.x, y: h.y, noPick: G.t + 0.4 }); G.fx('ring', h.x, h.y, { r: 40, col: '#ff6a8a', life: 0.4, w: 4 }); continue; }
      if (h.mode === 'hide' && near && nd < 200) { h.mode = 'flee'; h.panic = 3; }
      if (h.mode === 'flee' && near && nd < 420) h.panic = Math.max(h.panic, 1.2);
      h.panic = Math.max(0, h.panic - dt); h.moving = false;
      if (h.panic > 0 && near) { const d = nd || 1, sp = 250, nx = h.x + (h.x - near.x) / d * sp * dt, ny = h.y + (h.y - near.y) / d * sp * dt;
        if (W.codeAt(nx, ny) === 0) { h.dir = nx >= h.x ? 1 : -1; h.x = nx; h.y = ny; h.moving = true; }
        else { const ax = h.x - (h.y - near.y) / d * sp * dt, ay = h.y + (h.x - near.x) / d * sp * dt; if (W.codeAt(ax, ay) === 0) { h.x = ax; h.y = ay; h.moving = true; } } }
      if (h.moving) h.walk += dt * 12;
    }
  }
  const prevTop2 = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) {
    if (prevTop2) prevTop2(ctx, G, time); const R = G.road, v = G.view; if (!R || !R.habs || !v) return;
    for (const h of R.habs) { if (h.gone || h.x < v.x0 - 60 || h.x > v.x0 + v.w + 60 || h.y < v.y0 - 60 || h.y > v.y0 + v.h + 60) continue;
      WB.abyssDrawBody(ctx, 'ab_civil', h.x, h.y, { dir: h.dir, walk: h.walk, moving: h.moving, t: time, pal: h.pal }, h.mode === 'hide' ? 0.8 : 0.95); }
  };
  for (const act in MON) {
    const M = MON[act], orig = WB.ROAD_ACTS[M.map]; if (!orig) continue;
    WB.ROAD_ACTS[M.map] = function (G, R, W) {
      const steps = orig(G, R, W), s = st(), pc = s.map[act], A = { pos: null, done: false };
      R.fragS = null; WB.abyssFreeSheets([M.cls]); habBuild(G, R, W);
      { const pd = R.onFoeDeath; R.onFoeDeath = function (t, k) { const n0 = G.pickups.length; if (pd) pd.call(this, t, k); if (t.road && t.road.hab && !t.road.habDone && !G.pickups.slice(n0).some(p => p.kind === 'heart')) { t.road.habDone = 1; G.addPickup({ kind: 'heart', x: t.x, y: t.y, noPick: G.t + 0.4 }); } }; }
      steps.forEach(x => { const u = x.upd; if (u) x.upd = function (G2, R2, dt) { if (!A.brief) { A.brief = true; play(R2, 'a1_fin', null, null); } if (tick(G2, R2, dt || 1 / 60)) return false; habUpdate(G2, R2, dt || 1 / 60); return u.apply(this, arguments); }; });
      // l'étape de fragment d'origine (pièce codée en dur) est retirée ; la nôtre dépend de la répartition aléatoire
      const fi = steps.findIndex(x => /^Récupère/.test(x.txt)); if (fi >= 0) steps.splice(fi, 1);
      const bi = steps.findIndex(x => /^Affronte/.test(x.txt)), B = steps[bi], bu = B.upd;
      B.last = false; B.upd = function (G2, R2, dt) {
        habUpdate(G2, R2, dt);
        if (tick(G2, R2, dt)) return false;
        const boss = R2.foes.find(o => o.road.cls === M.cls); if (boss && boss.alive) A.pos = { x: boss.x, y: boss.y };
        if (!boss && !A.intro && K.party(G2).some(p => dist(p, W.pts.lair) < 1000)) { A.intro = true; if (play(R2, 'm_' + act, null, { x: W.pts.lair.x, y: W.pts.lair.y })) return false; }
        const r = bu.call(this, G2, R2, dt);
        if (r && !A.done) { A.done = true; if (!s.killed[act]) { s.killed[act] = true; s.order.push(act); commit(); }
          const nk = Object.keys(s.killed).length; play(R2, nk >= 5 ? 'k5' : 'ko' + nk, null, null); }
        return r && !R2.scn;
      };
      if (pc) steps.push(fragStep(act, A, G, R, W)); else B.last = true;
      return steps;
    };
  }
  // acte 1 : cinématique d'arrivée au tout début
  const o1 = WB.ROAD_ACTS.abysse;
  WB.ROAD_ACTS.abysse = function (G, R, W) {
    const steps = o1(G, R, W); st(); const a = steps[0], i0 = a.init, u0 = a.upd; let started = false;
    a.init = function () { if (i0) i0.apply(this, arguments); if (!started) { started = true; play(R, 'arrivee', null, null); } };
    if (u0) a.upd = function (G2, R2, dt) { if (tick(G2, R2, dt)) return false; return u0.call(this, G2, R2, dt); };
    else a.upd = function (G2, R2, dt) { tick(G2, R2, dt); return false; };
    return steps;
  };
})(window.WB);
