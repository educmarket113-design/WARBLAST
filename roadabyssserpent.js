'use strict';
// Road Game, niveau 3, Acte 2 : territoire du SERPENT DES PROFONDEURS (monstre 1, gardien de la tête du trident de Poséidon).
// Apparence : planche de sprites img/serpent_sheet.png (33 images de 240 px, dessinées par script d'après les deux références fournies).
// Capacités (NOUVELLES PROPOSITIONS, aucune n'existait dans les anciennes spécifications) et toutes les valeurs sont PROVISOIRES.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, TS = 64, K = WB.roadKit, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY;
  const { dist, hurt, steer, stop, face, setSt, cdReady, idle, players, rnd } = H, snd = H.snd;
  const FW = 240, KS = 0.72;   // taille d'une image de la planche, échelle d'affichage (monstre d'environ 125 px de haut)
  // numéros d'images : repos 0-3, déplacement 4-9, apparition 10-13, coup de tête 14-16, étreinte 17-19, mâchoires 20-22, queue tombante 23-25, dégâts 26, coup puissant 27, mort 28-32
  const F = { idle: 0, move: 4, spawn: 10, atk: 14, c1: 17, c2: 20, c3: 23, hurt: 26, big: 27, death: 28 };

  FP.ab_serpent = { name: 'Serpent des Profondeurs', hp: 900, r: 40, speed: 150, aggro: 1500, dmg: 10, scale: 1, corpse: 1.7,
    atkReach: 200, atkWind: 0.55, atkCd: 1.6,
    c1Wind: 0.9, c1Dash: 1500, c1T: 0.24, c1Rec: 0.7, c1Cd: 7, c1Mul: 1.7, c1Min: 240, c1Max: 600, poison: 3, poisonTick: 0.5, poisonDmg: 3,
    c2Wind: 1.0, c2R: 250, c2Pull: 0.55, c2Squeeze: 150, c2Rec: 0.8, c2Cd: 9, c2Mul: 1.5, c2Slow: 2.2,
    c3Dive: 0.55, c3Sub: 1.5, c3Speed: 380, c3Freeze: 0.7, c3R: 170, c3Erupt: 0.35, c3Rec: 1.4, c3Cd: 12, c3Mul: 1.9,
    phase2: 0.5, phase2Cd: 0.7 };
  WB.ABYSS_CLS2 = ['ab_serpent'];

  const img = new Image(); let imgOk = false; img.onload = () => { imgOk = true; }; img.src = 'img/serpent_sheet.png?v=20261206a';

  // ---------- corps ----------
  BD.ab_serpent = function (ctx, o) {
    if (!imgOk) return;
    const R = (o.R) || {}, k = KS; let fr;
    if (o.corpse != null) fr = F.death + Math.min(4, Math.floor(o.corpse * 5));
    else if (R.st === 'spawn') fr = F.spawn + Math.min(3, Math.floor((1 - Math.max(0, R.tm || 0) / (R.sd || 1)) * 4));
    else if (R.pf != null) fr = R.pf;
    else if (R.bigT > 0) fr = F.big;
    else if (o.hurt) fr = F.hurt;
    else if (o.moving) fr = F.move + Math.floor(o.t * 9) % 6;
    else fr = F.idle + Math.floor(o.t * 4) % 4;
    ctx.save();
    if (R.st !== 'c3s' && R.st !== 'c3f') { ctx.fillStyle = 'rgba(0,10,26,.42)'; ctx.beginPath(); ctx.ellipse(0, 20, 62, 17, 0, 0, PI2); ctx.fill(); }
    ctx.imageSmoothingEnabled = false; ctx.scale(o.dir, 1);
    const bob = (R.st === 'idle' && !o.moving) ? Math.sin(o.t * 3) * 1.2 : 0;
    ctx.drawImage(img, fr * FW, 0, FW, FW, -120 * k, 20 - 216 * k + bob, FW * k, FW * k);
    ctx.restore();
  };

  // ---------- IA et trois capacités du Serpent ----------
  const go = (f, st, dur) => { setSt(f, st, dur); f.road.tm = dur; f.road.sd = dur; };
  const cm = f => f.road.ph2 ? FP.ab_serpent.phase2Cd : 1;
  const alivePlayers = G => players(G).filter(p => p.alive);
  function lockTarget(tg, lead) {
    return { x: tg.x + (tg.vx || 0) * (lead || 0), y: tg.y + (tg.vy || 0) * (lead || 0), id: tg.id };
  }
  function findLocked(G, lock) {
    return alivePlayers(G).find(p => p.id === lock.id) || null;
  }
  function hitAt(G, f, x, y, radius, amount, opts, sound) {
    let hit = false;
    for (const p of alivePlayers(G)) {
      if (Math.hypot(p.x - x, p.y - y) <= radius + p.r) {
        hurt(G, p, amount, f, opts || {});
        hit = true;
      }
    }
    if (hit && sound) snd(sound, 0.65);
    return hit;
  }
  function lockJaws(G, f, R) {
    const ps = alivePlayers(G);
    if (!ps.length) return null;
    let pick = ps.reduce((best, p) => !best || dist(f, p) < dist(f, best) ? p : best, null);
    if (ps.length > 1 && R.lastJawId != null) {
      const alt = ps.find(p => p.id !== R.lastJawId);
      if (alt && dist(f, alt) < dist(f, pick) * 1.35) pick = alt;
    }
    R.lastJawId = pick.id;
    return lockTarget(pick, 0.18);
  }

  FP.ab_serpent = Object.assign(FP.ab_serpent, {
    c1Warn: 0.72, c1Rise: 0.22, c1Hold: 0.78, c1Rec: 0.85, c1Cd: 8.5, c1R: 66,
    c1GrabMul: 1.9, c1SlamMul: 3.1,
    c2Warn: 0.52, c2WaveWarn: 0.32, c2Bite: 0.19, c2Gap: 0.17, c2Count: 4, c2R: 76, c2Cd: 10.5, c2Mul: 2.15,
    c3Warn: 0.62, c3Interval: 0.135, c3FinalGap: 0.18, c3R: 94, c3Cd: 11.5, c3TapMul: 0.52, c3FinalMul: 2.8
  });

  AI.ab_serpent = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world;
    R.bigT = Math.max(0, (R.bigT || 0) - dt);
    if (R.lastHp != null && R.lastHp - f.hp > f.maxhp * 0.06) R.bigT = 0.4;
    R.lastHp = f.hp;
    if (!R.ph2 && f.hp < f.maxhp * P.phase2) {
      R.ph2 = true;
      G.fx('ring', f.x, f.y, { r: 120, col: '#ff6a8a', life: 0.5, w: 6 });
      snd('el_reson', 0.65);
    }
    if (R.st === 'spawn') {
      if (R.tm == null) go(f, 'spawn', 1.3);
      stop(f); f.st.invuln = 0.3; R.tm -= dt; R.pf = null;
      if (R.tm <= 0) {
        setSt(f, 'idle'); R.pf = null;
        R.cd.c1 = 2; R.cd.c2 = 3; R.cd.c3 = 4; R.cd.atk = 1;
      }
      return;
    }
    R.tel = null;
    if (!tg && R.st === 'idle') { stop(f); R.pf = null; return; }
    if (tg) face(f, tg);
    const d = tg ? dist(f, tg) : 9999;
    const ux = tg ? (tg.x - f.x) / (d || 1) : 0, uy = tg ? (tg.y - f.y) / (d || 1) : 0;

    if (R.st === 'idle') {
      R.pf = null; f.speed = P.speed * (R.ph2 ? 1.15 : 1);
      if (d > 250) steer(G, f, tg.x, tg.y, dt, 210);
      else if (d < 145) { f.want.x = -ux; f.want.y = -uy; }
      else stop(f);

      // Priorité aux attaques signatures, puis au coup de tête normal.
      if (cdReady(f, 'c1') && d > 130 && d < 690) {
        R.lock = lockTarget(tg, 0); go(f, 'c1w', P.c1Warn); snd('el_hcharge', 0.55);
      } else if (cdReady(f, 'c2') && d < 760) {
        R.wave = 0; R.jawLock = lockJaws(G, f, R);
        go(f, 'c2w', P.c2Warn); snd('el_hcharge2', 0.55);
      } else if (cdReady(f, 'c3') && d < 780) {
        R.tailLock = lockTarget(tg, 0.28);
        go(f, 'c3w', P.c3Warn); snd('el_hcharge', 0.5);
      } else if (cdReady(f, 'atk') && d < P.atkReach - 20) {
        go(f, 'atkw', P.atkWind); snd('el_hcharge', 0.3);
      }
      return;
    }

    R.tm -= dt;
    // Attaque normale : coup de tête frontal.
    if (R.st === 'atkw') {
      stop(f); R.pf = F.atk;
      if (R.tm <= 0) { go(f, 'atk', 0.22); R.hit = false; }
    } else if (R.st === 'atk') {
      stop(f); R.pf = F.atk + 1;
      if (!R.hit) {
        R.hit = true; snd('el_hit', 0.5); G.shake(3);
        for (const p of alivePlayers(G)) {
          const q = dist(f, p);
          if (q < P.atkReach + p.r && Math.cos(Math.atan2(p.y - f.y, p.x - f.x) - Math.atan2(f.face.y, f.face.x)) > 0.45)
            hurt(G, p, P.dmg, f, { kb: { x: (p.x - f.x) / (q || 1), y: (p.y - f.y) / (q || 1), f: 260 } });
        }
        G.fx('ring', f.x + f.face.x * 110, f.y + f.face.y * 110 - 10, { r: 70, col: '#ffd0d8', life: 0.25, w: 4 });
      }
      if (R.tm <= 0) { go(f, 'atkr', 0.5); R.cd.atk = P.atkCd * cm(f); }
    } else if (R.st === 'atkr') {
      stop(f); R.pf = F.atk + 2; if (R.tm <= 0) setSt(f, 'idle');
    }

    // 1. ÉTREINTE MORTELLE : la queue surgit sous la position verrouillée,
    // capture, comprime puis projette le joueur au sol.
    else if (R.st === 'c1w') {
      stop(f); R.pf = F.c1;
      const grabTarget = findLocked(G, R.lock); if (grabTarget && R.tm > 0.18) { R.lock.x = grabTarget.x; R.lock.y = grabTarget.y; }
      R.tel = { kind: 'grabMark', x: R.lock.x, y: R.lock.y, r: P.c1R, a: 1 - R.tm / R.sd };
      if (R.tm <= 0) {
        go(f, 'c1rise', P.c1Rise); R.tel = { kind: 'grab', x: R.lock.x, y: R.lock.y, r: P.c1R, phase: 0 };
        snd('wtr', 0.65); G.shake(3);
      }
    } else if (R.st === 'c1rise') {
      stop(f); R.pf = F.c1 + 1;
      R.tel = { kind: 'grab', x: R.lock.x, y: R.lock.y, r: P.c1R, phase: 0.55 + (1 - R.tm / R.sd) * 0.45 };
      if (R.tm <= 0) {
        const p = findLocked(G, R.lock);
        if (p && dist(p, R.lock) < P.c1R + p.r) {
          R.grabbed = p; R.grabX = R.lock.x; R.grabY = R.lock.y;
          p.x = R.grabX; p.y = R.grabY; p.vx = p.vy = p.kx = p.ky = 0;
          G.status(p, 'root', P.c1Hold + 0.3);
          hurt(G, p, P.dmg * P.c1GrabMul, f, { stun: 0.18 });
          G.fx('ring', p.x, p.y, { r: 62, col: '#63d8d0', life: 0.35, w: 6 });
          snd('el_whip', 0.75);
          go(f, 'c1hold', P.c1Hold);
        } else {
          snd('el_hit', 0.25); go(f, 'c1rec', P.c1Rec); R.cd.c1 = P.c1Cd * cm(f);
        }
      }
    } else if (R.st === 'c1hold') {
      stop(f); R.pf = F.c1 + 1;
      R.tel = { kind: 'grab', x: R.grabX, y: R.grabY, r: P.c1R, phase: 1 };
      if (R.grabbed && R.grabbed.alive) {
        const p = R.grabbed; p.x = R.grabX; p.y = R.grabY; p.vx = p.vy = p.kx = p.ky = 0;
      }
      if (R.tm <= 0) {
        const p = R.grabbed; 
        if (p && p.alive) {
          const dx = p.x - f.x, dy = p.y - f.y, l = Math.hypot(dx, dy) || 1;
          hurt(G, p, P.dmg * P.c1SlamMul, f, { kb: { x: dx / l, y: dy / l, f: 620 }, stun: 0.42 });
          G.fx('burst', p.x, p.y, { col: '#9fe8ff', n: 24, life: 0.65 });
          G.fx('ring', p.x, p.y, { r: 118, col: '#e9fbff', life: 0.45, w: 8 });
          G.shake(10); snd('el_boom', 0.8);
        }
        R.grabbed = null; go(f, 'c1rec', P.c1Rec); R.cd.c1 = P.c1Cd * cm(f);
      }
    } else if (R.st === 'c1rec') {
      stop(f); R.pf = F.c1 + 2; if (R.tm <= 0) setSt(f, 'idle');
    }

    // 2. LES CROCS DU NÉANT : quatre mâchoires surgissent et mordent
    // successivement des positions ciblées, en alternant les joueurs en coop.
    else if (R.st === 'c2w') {
      stop(f); R.pf = F.c2;
      if (!R.jawLock) R.jawLock = lockJaws(G, f, R);
      if (R.jawLock) R.tel = { kind: 'jaw', x: R.jawLock.x, y: R.jawLock.y, r: P.c2R, active: false, a: 1 - R.tm / R.sd };
      if (R.tm <= 0) {
        R.wave = 0; R.jawStage = 'warn'; go(f, 'c2seq', P.c2WaveWarn);
        snd('wtr', 0.55);
      }
    } else if (R.st === 'c2seq') {
      stop(f); R.pf = R.jawStage === 'bite' ? F.c2 + 1 : F.c2;
      if (R.jawStage === 'warn' && R.tm > 0.12) { const jt = findLocked(G, R.jawLock); if (jt) { R.jawLock.x = jt.x; R.jawLock.y = jt.y; } }
      if (R.jawLock) R.tel = { kind: 'jaw', x: R.jawLock.x, y: R.jawLock.y, r: P.c2R, active: R.jawStage === 'bite', a: R.jawStage === 'warn' ? 1 - R.tm / R.sd : 1 };
      if (R.tm <= 0) {
        if (R.jawStage === 'warn') {
          hitAt(G, f, R.jawLock.x, R.jawLock.y, P.c2R, P.dmg * P.c2Mul, { stun: 0.22, kb: { x: (R.jawLock.x - f.x) / (dist(f, R.jawLock) || 1), y: (R.jawLock.y - f.y) / (dist(f, R.jawLock) || 1), f: 180 } });
          R.jawStage = 'bite'; go(f, 'c2seq', P.c2Bite); snd('el_crack', 0.72); G.shake(4);
          G.fx('burst', R.jawLock.x, R.jawLock.y, { col: '#a7f4ff', n: 16, life: 0.45 });
        } else if (R.jawStage === 'bite') {
          R.wave++;
          if (R.wave >= P.c2Count) {
            go(f, 'c2rec', 0.9); R.cd.c2 = P.c2Cd * cm(f);
          } else {
            R.jawLock = lockJaws(G, f, R); R.jawStage = 'gap'; go(f, 'c2seq', P.c2Gap);
          }
        } else {
          R.jawStage = 'warn'; go(f, 'c2seq', P.c2WaveWarn);
        }
      }
    } else if (R.st === 'c2rec') {
      stop(f); R.pf = F.c2 + 2; if (R.tm <= 0) { R.jawLock = null; setSt(f, 'idle'); }
    }

    // 3. LA QUEUE TOMBANTE : cinq coups rapides, puis un sixième coup
    // nettement plus lourd qui repousse violemment les joueurs touchés.
    else if (R.st === 'c3w') {
      stop(f); R.pf = F.c3;
      const tailTarget = findLocked(G, R.tailLock); if (tailTarget && R.tm > 0.18) { R.tailLock.x = tailTarget.x; R.tailLock.y = tailTarget.y; }
      R.tel = { kind: 'tailMark', x: R.tailLock.x, y: R.tailLock.y, r: P.c3R, a: 1 - R.tm / R.sd };
      if (R.tm <= 0) {
        R.hitNo = 0; go(f, 'c3seq', P.c3Interval); snd('wtr', 0.65); G.shake(3);
      }
    } else if (R.st === 'c3seq') {
      stop(f); R.pf = F.c3 + 1;
      R.tel = { kind: 'tail', x: R.tailLock.x, y: R.tailLock.y, r: P.c3R, hit: R.hitNo || 0 };
      if (R.tm <= 0) {
        if (R.hitNo < 5) {
          R.hitNo++;
          hitAt(G, f, R.tailLock.x, R.tailLock.y, P.c3R, P.dmg * P.c3TapMul, { kb: { x: (R.tailLock.x - f.x) / (dist(f, R.tailLock) || 1), y: (R.tailLock.y - f.y) / (dist(f, R.tailLock) || 1), f: 65 } });
          snd('el_whip', 0.46); G.shake(2);
          G.fx('burst', R.tailLock.x, R.tailLock.y, { col: '#78dce8', n: 7, life: 0.28 });
          go(f, 'c3seq', R.hitNo === 5 ? P.c3FinalGap : P.c3Interval);
        } else {
          hitAt(G, f, R.tailLock.x, R.tailLock.y, P.c3R + 12, P.dmg * P.c3FinalMul, { kb: { x: (R.tailLock.x - f.x) / (dist(f, R.tailLock) || 1), y: (R.tailLock.y - f.y) / (dist(f, R.tailLock) || 1), f: 760 }, stun: 0.38 });
          snd('el_boom', 0.85); G.shake(11);
          G.fx('ring', R.tailLock.x, R.tailLock.y, { r: P.c3R + 42, col: '#b8faff', life: 0.5, w: 9 });
          G.fx('burst', R.tailLock.x, R.tailLock.y, { col: '#78dce8', n: 28, life: 0.6 });
          go(f, 'c3rec', 0.95); R.cd.c3 = P.c3Cd * cm(f);
        }
      }
    } else if (R.st === 'c3rec') {
      stop(f); R.pf = F.c3 + 2; if (R.tm <= 0) setSt(f, 'idle');
    }
  };

  // ---------- rendu des télégraphes et des attaques physiques ----------
  function drawTel(ctx, f, time) {
    const T = f.road.tel; if (!T) return; ctx.save();
    if (T.kind === 'grabMark' || T.kind === 'tailMark') {
      const pulse = 0.88 + 0.12 * Math.sin(time * 24), col = T.kind === 'grabMark' ? '255,65,95' : '95,235,245';
      ctx.fillStyle = 'rgba(' + col + ',' + (0.16 + T.a * 0.16) + ')';
      ctx.strokeStyle = 'rgba(' + col + ',0.95)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(T.x, T.y + 12, T.r * pulse, T.r * 0.62 * pulse, 0, 0, PI2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 4; i++) { const a = time * 1.8 + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(T.x + Math.cos(a) * (T.r + 12), T.y + Math.sin(a) * (T.r * 0.62 + 12)); ctx.lineTo(T.x + Math.cos(a) * (T.r + 28), T.y + Math.sin(a) * (T.r * 0.62 + 28)); ctx.stroke(); }
    } else if (T.kind === 'grab') {
      const p = Math.max(0, Math.min(1, T.phase || 0)), x = T.x, y = T.y;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#103d50'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(x - 72, y + 92); ctx.bezierCurveTo(x - 118, y + 24, x - 54, y - 82, x + 8, y - 56); ctx.bezierCurveTo(x + 76, y - 30, x + 94, y + 56, x + 30, y + 74); ctx.stroke();
      ctx.strokeStyle = '#42bfc0'; ctx.lineWidth = 25; ctx.beginPath(); ctx.moveTo(x - 72, y + 92); ctx.bezierCurveTo(x - 118, y + 24, x - 54, y - 82, x + 8, y - 56); ctx.bezierCurveTo(x + 76, y - 30, x + 94, y + 56, x + 30, y + 74); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,255,250,' + (0.25 + p * 0.55) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y + 8, 54 - p * 10, 35 - p * 7, 0, 0, PI2); ctx.stroke();
      ctx.fillStyle = 'rgba(120,240,245,.35)'; ctx.beginPath(); ctx.arc(x, y, 20 + p * 12, 0, PI2); ctx.fill();
    } else if (T.kind === 'jaw') {
      const x = T.x, y = T.y, r = T.r, pulse = 0.9 + 0.1 * Math.sin(time * 28);
      if (!T.active) {
        ctx.fillStyle = 'rgba(255,65,85,.18)'; ctx.strokeStyle = 'rgba(255,95,110,.95)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(x, y + 12, r * pulse, r * 0.62 * pulse, 0, 0, PI2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 12, y - r * 0.55); ctx.lineTo(x, y - r * 0.9); ctx.lineTo(x + 12, y - r * 0.55); ctx.stroke();
      } else {
        ctx.fillStyle = '#123c4b'; ctx.strokeStyle = '#061b29'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(x, y + 8, r * 0.92, r * 0.56, 0, 0, PI2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#45cbd0'; ctx.strokeStyle = '#123b48'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x - r, y - 10); ctx.quadraticCurveTo(x, y - r * 1.05, x + r, y - 10); ctx.quadraticCurveTo(x, y + 4, x - r, y - 10); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - r, y + 12); ctx.quadraticCurveTo(x, y + r * 0.95, x + r, y + 12); ctx.quadraticCurveTo(x, y - 2, x - r, y + 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f4ffff';
        for (let i = -3; i <= 3; i++) { const tx = x + i * r * 0.22; ctx.beginPath(); ctx.moveTo(tx - 5, y - 12); ctx.lineTo(tx, y + 3); ctx.lineTo(tx + 5, y - 12); ctx.fill(); ctx.beginPath(); ctx.moveTo(tx - 5, y + 14); ctx.lineTo(tx, y + 1); ctx.lineTo(tx + 5, y + 14); ctx.fill(); }
      }
    } else if (T.kind === 'tail') {
      const x = T.x, y = T.y, h = T.hit || 0, sway = Math.sin(time * 22) * 9;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0b3445'; ctx.lineWidth = 58; ctx.beginPath(); ctx.moveTo(x - 22, y - 128); ctx.bezierCurveTo(x - 80 + sway, y - 72, x + 70, y - 40, x + 8, y + 8); ctx.stroke();
      ctx.strokeStyle = '#35aeb9'; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(x - 22, y - 128); ctx.bezierCurveTo(x - 80 + sway, y - 72, x + 70, y - 40, x + 8, y + 8); ctx.stroke();
      ctx.strokeStyle = 'rgba(185,255,255,.65)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 22, y - 128); ctx.bezierCurveTo(x - 80 + sway, y - 72, x + 70, y - 40, x + 8, y + 8); ctx.stroke();
      ctx.fillStyle = '#68dce1'; ctx.strokeStyle = '#0b3445'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(x + 8, y + 8, 54 + h * 2, 36 + h, -0.2, 0, PI2); ctx.fill(); ctx.stroke();
      if (h > 0) { ctx.fillStyle = 'rgba(220,255,255,.25)'; ctx.beginPath(); ctx.arc(x + 8, y + 8, 28 + h * 3, 0, PI2); ctx.fill(); }
    } else if (T.kind === 'line') {
      const a = Math.min(1, 0.55 + T.a * 0.45) * (T.lock ? (0.7 + 0.3 * Math.sin(time * 40)) : 0.8), nx = -T.dy, ny = T.dx, w = T.w / 2;
      ctx.fillStyle = 'rgba(' + (T.lock ? '255,70,70' : '255,150,90') + ',' + 0.4 * a + ')'; ctx.strokeStyle = 'rgba(255,230,200,' + 0.8 * a + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(T.x + nx * w, T.y + ny * w); ctx.lineTo(T.x + nx * w + T.dx * T.len, T.y + ny * w + T.dy * T.len); ctx.lineTo(T.x - nx * w + T.dx * T.len, T.y - ny * w + T.dy * T.len); ctx.lineTo(T.x - nx * w, T.y - ny * w); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      const a = Math.min(1, Math.max(0.45, T.a)), pr = 0.85 + 0.15 * Math.sin(time * 18);
      ctx.fillStyle = 'rgba(' + T.col + ',' + 0.24 * a + ')'; ctx.strokeStyle = 'rgba(' + T.col + ',' + (0.35 + 0.55 * a) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r, T.r * 0.62, 0, 0, PI2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(T.x, T.y + 14, T.r * a * pr, T.r * 0.62 * a * pr, 0, 0, PI2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawTrident(ctx, x, y, time, big) {
    const s = big || 1, bob = Math.sin(time * 3) * 5;
    ctx.save(); ctx.translate(x, y + bob - 20); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 56 * s); g.addColorStop(0, 'rgba(255,230,140,.7)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 56 * s, 0, PI2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.scale(s, s); ctx.rotate(Math.sin(time * 1.5) * 0.08);
    ctx.fillStyle = '#f2c44a'; ctx.strokeStyle = '#6a4a08'; ctx.lineWidth = 2.5;
    for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(dx - 4, 6); ctx.lineTo(dx, dx === 0 ? -34 : -26); ctx.lineTo(dx + 4, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-18, 6); ctx.quadraticCurveTo(0, 20, 18, 6); ctx.lineTo(18, 12); ctx.quadraticCurveTo(0, 28, -18, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(-3, 14, 6, 14); ctx.strokeRect(-3, 14, 6, 14);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-1, -28, 2, 16);
    ctx.restore();
  }
  WB.abyssDrawTrident = drawTrident;
  const prevTop = WB.abyssDrawTop;
  WB.abyssDrawTop = function (ctx, G, time) {
    if (prevTop) prevTop(ctx, G, time); const R = G.road; if (!R) return;
    for (const f of R.foes) if (f.alive && f.road.cls === 'ab_serpent') drawTel(ctx, f, time);
    if (R.frag && !R.frag.taken) drawTrident(ctx, R.frag.x, R.frag.y, time, 1.15);
  };

  // ---------- barre de vie du monstre ----------
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || R.cin) return;
    const s = R.foes.find(o => o.alive && o.road.cls === 'ab_serpent' && o.road.st !== 'spawn'); if (!s) return; const U = WB.ui, T = U.text;
    const bw = Math.min(440, W * 0.5), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 3, y - 3, bw + 6, 20); ctx.fillStyle = '#3a0a24'; ctx.fillRect(x, y, bw, 14);
    const g = ctx.createLinearGradient(0, y, 0, y + 14); g.addColorStop(0, '#ff7a8a'); g.addColorStop(1, '#a01c3c'); ctx.fillStyle = g; ctx.fillRect(x, y, bw * r, 14);
    ctx.strokeStyle = s.road.ph2 ? '#ffd27a' : '#cfd8ee'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 20); ctx.restore();
    T('SERPENT DES PROFONDEURS', W / 2, y + 36, 13, '#ffd6dc', 'center', 3);
  };

  // ---------- carte : la tanière ----------
  const hxy = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  WB.ROAD_MAP_THEME.abysse_serpent = 'abyss';
  WB.ROAD_MAP_DIMS.abysse_serpent = { w: 92, h: 64 };
  WB.ROAD_MAPS.abysse_serpent = function (W, B) {
    const GW = W.gw, GH = W.gh, g = W.g, set = B.set;
    g.fill(2); W.abyss = true;
    const zone = W.zone = new Uint8Array(GW * GH), fv = W.fvar = new Uint8Array(GW * GH);
    const floor = (x, y, z, st) => { if (x < 4 || y < 4 || x >= GW - 4 || y >= GH - 4) return; const i = y * GW + x; if (g[i] === 1 || g[i] === 5) return; g[i] = 0; zone[i] = z; fv[i] = st * 4 + (hxy(x, y) & 1) + 1; };
    const disc = (cx, cy, r, z, st) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const a = Math.atan2(y - cy, x - cx), k = 1 + 0.13 * Math.sin(a * 3 + cx) + 0.07 * Math.sin(a * 5 + cy); if (Math.hypot(x - cx, y - cy) <= r * k) floor(x, y, z, st); } };
    const road = (p, w, z, st) => { for (let s = 0; s < p.length - 1; s++) { const [x0, y0] = p[s], [x1, y1] = p[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w / 2, z, st); } };
    // 1 : rivage d'arrivée, 2 : îlots des gardes et chaussée, 3 : île de la tanière
    disc(13, 32, 8.5, 1, 0);
    road([[13, 32], [26, 36], [36, 28], [46, 34], [55, 30], [64, 32]], 4.2, 1, 0);
    disc(30, 46, 5.5, 2, 1); road([[26, 36], [30, 46]], 3, 2, 1);
    disc(38, 14, 6.5, 2, 1); road([[36, 28], [38, 14]], 3, 2, 1);
    disc(50, 50, 5, 2, 1); road([[46, 34], [50, 50]], 3, 2, 1);
    disc(24, 18, 4.5, 2, 1); road([[13, 32], [24, 18]], 3, 2, 1);
    const cx = 71, cy = 32;
    disc(cx, cy, 16, 3, 1); disc(cx + 3, cy, 5.5, 3, 4);
    // couronne de rochers autour de la tanière, avec une brèche à l'ouest
    for (let a = 0; a < 360; a += 5) { const r = 15.4, ang = a * Math.PI / 180; if (Math.abs(a - 180) < 24) continue; const x = Math.round(cx + Math.cos(ang) * r), y = Math.round(cy + Math.sin(ang) * r * 0.97); if (g[y * GW + x] === 0) set(x, y, 5); }
    for (let a = 0; a < 360; a += 40) { const ang = (a + 15) * Math.PI / 180, x = Math.round(cx + Math.cos(ang) * 10), y = Math.round(cy + Math.sin(ang) * 10); if (g[y * GW + x] === 0) set(x, y, 3); }
    // coraux épars sur les îlots
    const R = B.R; for (let t = 0, n = 0; t < 4000 && n < 46; t++) { const x = 6 + Math.floor(R() * (GW - 12)), y = 6 + Math.floor(R() * (GH - 12)); if (g[y * GW + x] !== 0 || zone[y * GW + x] === 3 && Math.hypot(x - cx, y - cy) < 8) continue; if (Math.hypot(x - 13, y - 32) < 5) continue; set(x, y, 3); n++; }
    W.pts = { start: B.px(10, 32), lair: B.px(cx + 2, cy), gate: B.px(cx - 14, cy), keepSeeds: [], shelters: [], cave: false, zoneCenter: [null, B.px(13, 32), B.px(38, 30), B.px(cx, cy)] };
    W.spawns = [W.pts.start, B.px(10, 34), B.px(12, 30), B.px(9, 31)];
    W.pts.guards = [[26, 36, 'ab_guerrier'], [29, 45, 'ab_lanceur'], [32, 46, 'ab_guerrier'], [38, 13, 'ab_chasseur'], [40, 16, 'ab_guerrier'], [36, 28, 'ab_cuirasse'], [46, 34, 'ab_eclaireur'], [50, 50, 'ab_lanceur'], [24, 18, 'ab_eclaireur'], [55, 30, 'ab_guerrier']];
  };

  // ---------- mission ----------
  WB.ROAD_ACTS.abysse_serpent = function (G, R, W) {
    const S = WB.roadSave(); S.abyss = S.abyss || { dead: {}, cine: false }; S.abyss.trident = S.abyss.trident || { head: false, mid: false, low: false };
    W.walkLos = function (x0, y0, x1, y1) { if (!W.los(x0, y0, x1, y1)) return false; const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 24); for (let i = 1; i < n; i++) { const t = i / n; if (W.codeAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) === 2) return false; } return true; };
    const A = R.sp = { guards: [], killed: 0, total: 0, boss: null, bossDead: false };
    const prevDeath = R.onFoeDeath;
    R.onFoeDeath = function (t, killer) {
      if (prevDeath) prevDeath(t, killer);
      if (t.road && t.road.sg) { A.killed++; const q = W.nearFloor(t.x, t.y, 8); G.addPickup({ kind: 'heart', x: q.x, y: q.y, noPick: G.t + 0.4 }); }
      if (t.road && t.road.cls === 'ab_serpent') {
        A.bossDead = true; const q = W.nearFloor(t.x, t.y, 6); A.at = q;
        for (let i = 0; i < 2; i++) G.addPickup({ kind: 'heart', x: q.x + (i ? 36 : -36), y: q.y + 24, noPick: G.t + 0.8 });
      }
    };
    return [
      { txt: 'Traverse le territoire et élimine ses gardes', marks: () => A.guards.filter(f => f.alive), sub: () => 'Gardes éliminés : ' + A.killed + '/' + A.total,
        init() {
          K.banner(R, 'TERRITOIRE DU SERPENT', 'Chapitre 2 : suis le grand sentier entre les pics jusqu\'au lac en croissant');
          for (const [tx, ty, cls] of W.pts.guards) { const f = WB.roadSpawn(G, cls, tx * TS + TS / 2, ty * TS + TS / 2, { group: 'sg' + tx, alert: false, noSpawn: true }); f.road.sg = 1; f.road.oneHeart = true; A.guards.push(f); }
          A.total = A.guards.length;
        },
        upd() { return A.killed >= A.total; } },
      { txt: 'Affronte le Serpent des Profondeurs', marks: () => A.boss && A.boss.alive ? [A.boss] : [W.pts.lair], sub: () => A.boss ? '' : 'Entre dans la tanière',
        init() { R.stormTo = 0.3; },
        upd() {
          if (!A.boss) { const ps = K.party(G); if (ps.some(p => dist(p, W.pts.lair) < 620)) {
            const f = WB.roadSpawn(G, 'ab_serpent', W.pts.lair.x, W.pts.lair.y, { group: 'serpent', alert: true, noSpawn: true }); f.road.st = 'spawn'; f.road.oneHeart = true; f.road.tm = 1.3; f.road.sd = 1.3; A.boss = f;
            G.fx('ring', f.x, f.y, { r: 160, col: '#9fe8ff', life: 0.7, w: 8 }); G.shake(8); snd('boom', 0.7); K.banner(R, 'SERPENT DES PROFONDEURS', 'Gardien de la tête du trident de Poséidon'); } }
          return A.bossDead;
        } },
      { txt: 'Récupère la tête du trident de Poséidon', last: true, marks: () => R.frag && !R.frag.taken ? [R.frag] : [],
        init() {
          const T = S.abyss.trident, at = A.at || W.pts.lair;
          if (T.head) { R.frag = { x: at.x, y: at.y, taken: true }; K.banner(R, 'FRAGMENT DÉJÀ POSSÉDÉ', 'Tu détiens déjà la tête du trident'); }
          else { R.frag = { x: at.x, y: at.y, taken: false }; G.sfx('levelup'); }
        },
        upd(G, R, dt) {
          const F2 = R.frag; if (F2.taken) return true;
          for (const p of K.party(G)) if (dist(p, F2) < 60) { F2.taken = true; S.abyss.trident.head = true; try { WB.ui.commit(); } catch (e) {} G.sfx('heal'); G.fx('ring', F2.x, F2.y, { r: 90, col: '#ffe08a', life: 0.6, w: 6 }); K.banner(R, 'TÊTE DU TRIDENT OBTENUE', 'Fragment 1 sur 3 : Serpent des Profondeurs'); return true; }
          return false;
        } }
    ];
  };
})(window.WB);
