'use strict';
// Road Game, niveau 2, zone 6 : LA CITADELLE DU ROI DEVORE.
// Contient : carte de la citadelle, mini-boss Commandant des armées glacées (3 formes, trois gardiens alliés), scène de trahison,
// combat contre le Dieu du Zéro Éternel (5 capacités), libération partielle, retour auprès des villageois et passage vers le niveau 3 sous-marin.
// Valeurs de vie, dégâts et durées : provisoires, à régler après essais.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, GW = 72, GH = 44, PI2 = Math.PI * 2;
  const L2 = WB.ROAD_LEVELS[1], FP = WB.FOE, AIt = WB.ROAD_AI, BD = WB.ROAD_BODY, H = WB.ROAD_H, guardian = WB.roadGuardian, wrapSprite = WB.roadWrapSprite;
  L2.acts[5] = { id: 'z6', name: 'Zone 6', sub: 'La Citadelle du Roi Dévoré', map: 'citadelle' };
  WB.ROAD_MAP_THEME.citadelle = 'ice';
  const z6 = () => { const r = WB.roadSave(); r.z6 = r.z6 || { stage: 'citadel', tries: 0, rev: 0, penalized: false, half: false }; return r.z6; };
  const ARENA = { x: 51, y: 10, w: 19, h: 24 };

  // ================= ennemis =================
  FP.chevalier = Object.assign({}, FP.soldier, { name: 'Chevalier corrompu', hp: 200, dmg: 20 });
  FP.bourreau = Object.assign({}, FP.brute, { name: 'Bourreau du roi', hp: 600, dmg: 42 });
  FP.garde = Object.assign({}, FP.guard, { name: 'Garde déformé' });
  AIt.chevalier = AIt.soldier; AIt.bourreau = AIt.brute; AIt.garde = AIt.guard;
  BD.chevalier = BD.soldier; BD.bourreau = BD.brute; BD.garde = BD.guard;
  FP.commandant = { name: 'Le Commandant des armées glacées', hp: 11000, r: 40, speed: 182, dmg: 30, scale: 1, aggro: 1400, mini: true };
  FP.zero = { name: 'Le Dieu du Zéro Éternel', hp: 9000, r: 46, speed: 170, dmg: 34, scale: 1, aggro: 1600 };
  WB.BOSS_CLS.commandant = 1;

  // dessin : sprite souverain avec aura de forme, sprite boss avec aura de phase
  const baseCmd = wrapSprite('souverain', 0.82, 'sword'), baseZero = wrapSprite('boss', 0.8, 'ray');
  const AURA = [['120,200,255', 1], ['190,140,255', 1.1], ['255,120,150', 1.22]];
  BD.commandant = function (ctx, o) {
    const form = o.hpr > 0.66 ? 0 : o.hpr > 0.33 ? 1 : 2, a = AURA[form], t = o.t || 0;
    ctx.save(); ctx.scale(a[1], a[1]);
    if (form > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, -8, 8, 0, -8, 96); g.addColorStop(0, 'rgba(' + a[0] + ',' + (0.3 + 0.12 * Math.sin(t * 6)) + ')'); g.addColorStop(1, 'rgba(' + a[0] + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -8, 96, 0, PI2); ctx.fill(); ctx.restore(); }
    baseCmd(ctx, o);
    if (form === 2) { ctx.fillStyle = 'rgba(235,250,255,.92)'; ctx.strokeStyle = '#7fc4e8'; ctx.lineWidth = 1.4; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * 11 - 4, -72 + Math.abs(k) * 4); ctx.lineTo(k * 11, -92 + Math.abs(k) * 7); ctx.lineTo(k * 11 + 4, -72 + Math.abs(k) * 4); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
    ctx.restore();
  };
  BD.zero = function (ctx, o) {
    const ph = o.hpr > 0.66 ? 0 : o.hpr > 0.33 ? 1 : 2, t = o.t || 0;
    ctx.save();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const R0 = 110 + ph * 22, g = ctx.createRadialGradient(0, -20, 10, 0, -20, R0); g.addColorStop(0, 'rgba(' + (ph === 2 ? '255,140,200' : '150,210,255') + ',' + (0.3 + 0.1 * Math.sin(t * 5)) + ')'); g.addColorStop(1, 'rgba(120,180,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -20, R0, 0, PI2); ctx.fill(); ctx.restore();
    baseZero(ctx, o);
    ctx.restore();
  };
  AIt.commandant = null; AIt.zero = null;

  // ================= IA du Commandant : trois formes, attaque dévastatrice interrompue par les gardiens =================
  const FORM_AI = [
    guardian({ keep: 300, alt: 'execution', dashCombo: true, seq1: ['spikes', 'dash', 'execution'], seq2: ['spikes', 'dash', 'execution'], A: { dash: { wind: 0.12, t: 0.22, sp: 1480, dmg: 38 }, spikes: { wind: 0.28, n: 7, gap: 66, r: 62, dmg: 38, warn: 0.42 }, execution: { wind: 0.9, r: 82, dmg: 48 } } }),
    guardian({ keep: 320, alt: 'execution', dashCombo: true, seq1: ['execution', 'dash', 'spikes'], seq2: ['execution', 'dash', 'spikes'], A: { dash: { wind: 0.1, t: 0.22, sp: 1540, dmg: 42 }, spikes: { wind: 0.25, n: 8, gap: 64, r: 66, dmg: 42, warn: 0.4 }, execution: { wind: 0.82, r: 88, dmg: 54 } } }),
    guardian({ keep: 340, alt: 'execution', dashCombo: true, seq1: ['dash', 'spikes', 'execution'], seq2: ['dash', 'spikes', 'execution'], A: { dash: { wind: 0.08, t: 0.23, sp: 1600, dmg: 46 }, spikes: { wind: 0.22, n: 9, gap: 62, r: 70, dmg: 46, warn: 0.38 }, execution: { wind: 0.75, r: 94, dmg: 60 } } })
  ];
  AIt.commandant = function (G, f, tg, dt, P) {
    const R = f.road, { stop, setSt, snd } = H, hr = f.hp / f.maxhp, form = hr > 0.66 ? 0 : hr > 0.33 ? 1 : 2;
    if (R.form == null) { R.form = 0; R.ultT = 11; }
    if (form > R.form && R.st !== 'dash') {   // changement de forme : cri, onde, courte pause
      R.form = form; R.seq = 0; stop(f); setSt(f, 'rec', 0); R.rt = 1.6; R.anim = 1; R.cd.act = 1.2; f.st.invuln = Math.max(f.st.invuln || 0, 1.4);
      G.shake(10); snd('el_reson', 0.9); G.fx('ring', f.x, f.y, { r: 260, col: '#e4f6ff', life: 0.8, w: 9 }); G.fx('burst', f.x, f.y, { col: '#e4f6ff', n: 30, life: 0.9 });
      WB.roadKit.banner(G.road, form === 1 ? 'DEUXIÈME FORME' : 'DERNIÈRE FORME', form === 1 ? 'Le froid le recouvre' : 'Il n\'est plus qu\'une armure de givre'); return;
    }
    if (R.st === 'ult') {   // attaque dévastatrice : les trois gardiens libérés l'interrompent
      stop(f); R.ut += dt; R.anim = Math.min(1, R.ut / 1.8);
      if (!R.ulted && R.ut > 1.8) {
        R.ulted = true; G.road.hbeam = { t: 0, life: 0.7 }; G.shake(8); snd('el_shock', 0.9); G.fx('ring', f.x, f.y, { r: 300, col: '#9dffb0', life: 0.7, w: 9 });
        G.text(f.x, f.y - 90, 'Interrompu par les gardiens !', '#9dffb0', 18);
      }
      if (R.ut > 2.0 && R.ulted) { setSt(f, 'rec', 0); R.rt = 2.6; R.ultT = 12 - form * 1.5; }
      return;
    }
    if (R.st === 'idle' && tg) {
      R.ultT -= dt;
      const activeHelpers = (G.road.helpers || []).filter(h => h && h.alive && h.road && h.road.guardianAlly);
      const activeGuardianPlayers = H.players(G).filter(p => ['blizzard', 'guerrierg', 'colosse'].includes(p.special || (p.road && p.road.cls)));
      if (R.ultT <= 0 && (activeHelpers.length > 0 || activeGuardianPlayers.length > 0)) {
        setSt(f, 'ult', 0); R.ut = 0; R.ulted = false; stop(f); G.road.ents.push({ type: 'flashRing', x: f.x, y: f.y, t: 0, life: 1.8, r: 330 });
        WB.roadKit.banner(G.road, 'ATTAQUE DÉVASTATRICE', 'Les gardiens vont l\'arrêter : frappe-le'); snd('el_hcharge', 0.8); return;
      }
    }
    FORM_AI[form](G, f, tg, dt, P);
  };

  // ================= IA du Dieu du Zéro Éternel =================
  // ================= IA du Dieu du Zéro Éternel : cinq mécaniques exclusives =================
  const ABIL = ['zeroBeam', 'zeroLances', 'zeroVortex', 'zeroCage', 'zeroCataclysm'];
  const ABIL_NAME = {
    zeroBeam: 'Souffle du Zéro',
    zeroLances: 'Lances du Zéro',
    zeroVortex: 'Tempête éternelle',
    zeroCage: 'Cage de givre',
    zeroCataclysm: 'Cataclysme'
  };
  function flood(G, width) {
    const W = G.world; W.flooded = W.flooded || [];
    for (let y = ARENA.y; y < ARENA.y + ARENA.h; y++) for (let x = ARENA.x; x < ARENA.x + ARENA.w; x++) {
      const d = Math.min(x - ARENA.x, ARENA.x + ARENA.w - 1 - x, y - ARENA.y, ARENA.y + ARENA.h - 1 - y), i = y * GW + x;
      if (d < width && W.g[i] === 0) { W.g[i] = 2; W.flooded.push(i); }
    }
    for (const p of H.players(G)) if (W.codeAt(p.x, p.y) === 2) { const q = W.nearFloor(p.x, p.y, 6); p.x = q.x; p.y = q.y; }
    G.shake(9); G.sfx('boom', 0.8);
  }
  function addZeroEntity(G, e) { G.road.ents.push(e); }
  const GOD = guardian({
    keep: 390, alt: 'zeroBeam', seq1: [], seq2: [],
    A: {
      zeroBeam: { wind: 1.05 },
      zeroLances: { wind: 0.9 },
      zeroVortex: { wind: 1.0 },
      zeroCage: { wind: 1.05 },
      zeroCataclysm: { wind: 2.0 }
    },
    pick(f, ph2, R) {
      const G = WB.G, ps = G ? H.players(G) : [];
      let p = null, d = 99999;
      for (const q of ps) { const z = H.dist(f, q); if (z < d) { d = z; p = q; } }
      const n = Math.min(5, (R.base || 2) + ((R.phase || 1) - 1));
      const unlocked = ABIL.slice(0, n);
      const speed = p ? Math.hypot(p.vx || 0, p.vy || 0) : 0;
      let wanted;
      if (!p) wanted = 'zeroLances';
      else if (d < 225) wanted = 'zeroBeam';
      else if (d > 510) wanted = 'zeroLances';
      else if (speed > 205) wanted = 'zeroVortex';
      else if (d < 410) wanted = 'zeroCage';
      else wanted = ph2 ? 'zeroCataclysm' : 'zeroVortex';
      if (unlocked.indexOf(wanted) < 0) wanted = unlocked[(R.seq || 0) % unlocked.length];
      R.seq = (R.seq || 0) + 1;
      R.history = R.history || [];
      if (R.history[R.history.length - 1] === wanted && unlocked.length > 1) {
        const alternatives = unlocked.filter(k => k !== wanted);
        wanted = alternatives[(R.seq + (ph2 ? 1 : 0)) % alternatives.length];
      }
      R.history.push(wanted); if (R.history.length > 3) R.history.shift();
      if (!R.shown) R.shown = {};
      if (!R.shown[wanted]) {
        R.shown[wanted] = 1;
        const i = ABIL.indexOf(wanted) + 1, z = z6();
        if (i > z.rev) z.rev = i;
        WB.roadKit.banner(WB.G.road, 'CAPACITÉ RÉVÉLÉE ' + i + '/5', ABIL_NAME[wanted]);
      }
      return wanted;
    },
    extra: {
      // Rayon balayé : le faisceau traverse réellement l'espace et peut toucher chaque joueur une fois.
      zeroBeam(G, f, tg, a, ph2, done) {
        const aim = H.lead(tg, 0.28), base = Math.atan2(aim.y - f.y, aim.x - f.x);
        const sweep = ph2 ? 1.18 : 0.92;
        addZeroEntity(G, {
          type: 'zeroBeam', x: f.x, y: f.y - 22,
          angle0: base - sweep * 0.5, angle1: base + sweep * 0.5,
          t: 0, life: 1.28, width: ph2 ? 86 : 72, length: 760,
          dmg: ph2 ? 62 : 52, owner: f, hit: new Set(), phase2: ph2
        });
        G.shake(8); G.sfx('el_reson', 0.85); done(2.9);
      },
      // Les lances tournent en orbite. Elles ne s'activent que si un joueur pénètre dans le rayon.
      zeroLances(G, f, tg, a, ph2, done) {
        const count = ph2 ? 6 : 5;
        addZeroEntity(G, {
          type: 'zeroLances', owner: f, x: f.x, y: f.y - 28,
          t: 0, life: 6.0, phase: 'orbit', radius: 112,
          triggerRadius: ph2 ? 470 : 420, count, phase2: ph2, launched: 0,
          nextLaunch: 0, target: null, lances: Array.from({length:count}, (_,i) => ({ index:i, angle:i * PI2 / count, launched:false, hit:false, age:0 }))
        });
        G.sfx('el_hcharge', 0.8); G.shake(4); done(4.0);
      },
      // Vortex mobile : aspiration, débris glacés et dégâts périodiques.
      zeroVortex(G, f, tg, a, ph2, done) {
        const p = H.lead(tg, 0.45), q = G.world.nearFloor(p.x, p.y, 3);
        addZeroEntity(G, {
          type: 'zeroVortex', x:q.x, y:q.y, t:0, life:5.6,
          warn:0.72, r:ph2?300:265, owner:f, phase2:ph2,
          tick:0, hit:new Set(), seed:Math.random()*PI2
        });
        G.sfx('el_reson',0.9); G.shake(5); done(3.4);
      },
      // Prison de murs de glace : une ouverture est toujours visible, mais elle se referme.
      zeroCage(G, f, tg, a, ph2, done) {
        const p = H.lead(tg,0.32), q = G.world.nearFloor(p.x,p.y,3);
        addZeroEntity(G,{
          type:'zeroCage',x:q.x,y:q.y,t:0,life:3.5,
          warn:1.28,radius:ph2?164:150,
          gap:ph2?0.46:0.68,gapAngle:Math.atan2(tg.y-q.y,tg.x-q.x)+Math.PI,
          owner:f,phase2:ph2,target:tg,trapped:false,burst:false
        });
        G.sfx('el_hcharge',0.85); done(3.2);
      },
      // Singularité glaciale : aspiration soutenue, puis implosion massive.
      zeroCataclysm(G, f, tg, a, ph2, done) {
        const p=H.lead(tg,0.5),q=G.world.nearFloor(p.x,p.y,3);
        addZeroEntity(G,{
          type:'zeroCataclysm',x:q.x,y:q.y,t:0,life:3.75,
          warn:2.25,r:ph2?340:300,dmg:ph2?94:82,
          owner:f,phase2:ph2,tick:0,burst:false,hit:new Set(),seed:Math.random()*PI2
        });
        G.sfx('el_reson',1); G.shake(7); done(5.2);
      }
    }
  });
  AIt.zero = function (G, f, tg, dt, P) {
    const R = f.road, hr = f.hp / f.maxhp, ph = hr > 0.66 ? 1 : hr > 0.33 ? 2 : 3;
    if (R.script) { H.stop(f); f.vx = f.vy = 0; return; }
    if (R.phase == null) R.phase = 1;
    if (ph > R.phase) {
      R.phase = ph; R.seq = 0; H.stop(f); H.setSt(f, 'rec', 0); R.rt = 1.5; R.cd.act = 1.0; f.st.invuln = Math.max(f.st.invuln || 0, 1.5); G.road.stormTo = 1;
      if (ph === 2) { flood(G, 2); WB.roadKit.banner(G.road, 'LE LAC SE REFERME', 'L\'arène rétrécit'); WB.roadKit.say(G.road, 'Dieu du Zéro Éternel', 'Plus rien ne tient debout ici.', 3.6); }
      else { flood(G, 4); const W = G.world; W.thin = W.thin || []; for (const t of [[57, 20], [61, 20], [57, 24], [61, 24]]) { let ok = true; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (W.g[(t[1] + j) * GW + t[0] + i] !== 0) ok = false; if (ok) W.thin.push({ tx: t[0], ty: t[1], w: 2, h: 2, s: 'ok', t: 0, load: 0 }); } WB.roadKit.banner(G.road, 'LA GLACE SE FISSURE', 'Le sol cède sous tes pas'); WB.roadKit.say(G.road, 'Dieu du Zéro Éternel', 'Je suis l\'hiver sans fin.', 3.6); }
      return;
    }
    GOD(G, f, tg, dt, P);
  };

  // ================= rendu : gardiens aidants, faisceaux, objets =================
  function drawSprite(ctx, key, x, y, kk, t, flip) {
    if (!WB.imgReady || !WB.imgReady(key)) return; const D = WB.SHEETS[key], FW = D.fw, col = D.FR.idle + (Math.floor(t * 5) % 4);
    ctx.save(); ctx.translate(x, y + 24); if (flip) ctx.scale(-1, 1); ctx.scale(kk, kk); ctx.imageSmoothingEnabled = false; ctx.drawImage(WB.IMG[key], col * FW, 0, FW, FW, -FW / 2, -(FW - 8), FW, FW); ctx.restore();
  }
  const hd0 = WB.drawHands;
  WB.drawHands = function (ctx, G, time) {
    if (hd0) hd0(ctx, G, time);
    const R = G.road; if (!R) return;
    const boss = R.boss && R.boss.alive ? R.boss : null, god = R.godF && R.godF.alive ? R.godF : null;
    const helpers = (R.helpers || []).filter(h => h && h.alive);
    if (R.hbeam && boss) {
      const u = R.hbeam.t / R.hbeam.life;
      for (const h of helpers) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(157,255,176,' + (1 - u) + ')'; ctx.lineWidth = 8 * (1 - u) + 2;
        ctx.beginPath(); ctx.moveTo(h.x, h.y - 20); ctx.lineTo(boss.x, boss.y - 20); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - u) + ')'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      }
    }
    if (R.guardianCombo && !R.guardianCombo.hit) for (const h of helpers) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(190,235,255,.85)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(h.x, h.y - 18); ctx.lineTo(R.cmdF ? R.cmdF.x : h.x, R.cmdF ? R.cmdF.y - 24 : h.y); ctx.stroke(); ctx.restore();
    }
    if (R.executeBeam && god) {
      const b = R.executeBeam, a = Math.max(0, 1 - b.t / b.life);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(220,245,255,' + a + ')'; ctx.lineWidth = 12 * a + 2;
      ctx.beginPath(); ctx.moveTo(god.x, god.y - 30); ctx.lineTo(b.x, b.y - 20); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
    if (R.drain && god) for (const p of H.players(G)) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,230,150,' + (0.5 + 0.4 * Math.sin(time * 20)) + ')'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 10); ctx.lineTo(god.x, god.y - 30); ctx.stroke(); ctx.restore();
    }
    drawZeroFX(ctx, G, time);
  };

  // ================= effets dessinés sur mesure pour les cinq pouvoirs du Dieu =================
  function drawIceSpear(ctx,x,y,angle,scale,alpha) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle); ctx.scale(scale,scale); ctx.globalAlpha=alpha==null?1:alpha;
    ctx.globalCompositeOperation='lighter';
    const halo=ctx.createRadialGradient(0,0,2,0,0,54); halo.addColorStop(0,'rgba(190,240,255,.48)'); halo.addColorStop(1,'rgba(80,160,255,0)');
    ctx.fillStyle=halo; ctx.beginPath(); ctx.arc(0,0,54,0,PI2); ctx.fill();
    ctx.globalCompositeOperation='source-over';
    // hampe métallique, renforts et pointe à facettes
    let g=ctx.createLinearGradient(-7,0,7,0); g.addColorStop(0,'#315d86'); g.addColorStop(.32,'#e7fbff'); g.addColorStop(.58,'#72b9e8'); g.addColorStop(1,'#24496e');
    ctx.fillStyle=g; ctx.strokeStyle='#15314e'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-4,-36); ctx.lineTo(4,-36); ctx.lineTo(3,34); ctx.lineTo(0,47); ctx.lineTo(-3,34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#d9f5ff'; ctx.strokeStyle='#477da8'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,-62); ctx.lineTo(13,-35); ctx.lineTo(8,-23); ctx.lineTo(0,-29); ctx.lineTo(-8,-23); ctx.lineTo(-13,-35); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.92)'; ctx.beginPath(); ctx.moveTo(0,-57); ctx.lineTo(2,-34); ctx.lineTo(0,-29); ctx.lineTo(-3,-35); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#8ddcff'; ctx.strokeStyle='#234c70'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-4,-28); ctx.lineTo(-17,-15); ctx.lineTo(-5,-12); ctx.lineTo(0,-20); ctx.lineTo(5,-12); ctx.lineTo(17,-15); ctx.lineTo(4,-28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.8)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-2,-7); ctx.lineTo(2,25); ctx.stroke();
    ctx.fillStyle='#d9f7ff'; ctx.beginPath(); ctx.arc(0,36,4,0,PI2); ctx.fill();
    ctx.restore();
  }
  function drawIceWall(ctx,cx,cy,angle,radius,thickness,alpha) {
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(angle); ctx.globalAlpha=alpha;
    const x0=-radius,x1=radius,y0=-thickness/2,y1=thickness/2;
    const g=ctx.createLinearGradient(0,y0,0,y1); g.addColorStop(0,'rgba(230,251,255,.96)'); g.addColorStop(.28,'rgba(105,180,225,.94)'); g.addColorStop(.72,'rgba(48,104,157,.96)'); g.addColorStop(1,'rgba(190,235,255,.98)');
    ctx.fillStyle=g; ctx.strokeStyle='#dff8ff'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y0); ctx.lineTo(x1+12,y0-22); ctx.lineTo(x1+8,y1-3); ctx.lineTo(x0,y1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x0+12,y0+3); ctx.lineTo(x1-8,y0+3); ctx.lineTo(x1-20,y0+10); ctx.lineTo(x0+8,y0+10); ctx.closePath(); ctx.fill();
    for(let i=0;i<5;i++){const xx=x0+24+i*(radius*2-48)/4;ctx.fillStyle=i%2?'#9ddcff':'#e9fbff';ctx.beginPath();ctx.moveTo(xx-8,y0);ctx.lineTo(xx,y0-28-(i%2)*10);ctx.lineTo(xx+9,y0);ctx.closePath();ctx.fill();ctx.stroke();}
    ctx.restore();
  }
  function drawZeroFX(ctx,G,time) {
    const R=G.road;if(!R)return;
    const boss=R.godF&&R.godF.alive?R.godF:null;
    for(const e of R.ents) {
      if(e.type==='zeroBeam') {
        const u=Math.max(0,Math.min(1,e.t/e.life)),ang=e.angle0+(e.angle1-e.angle0)*u;
        ctx.save();ctx.translate(e.x,e.y);ctx.rotate(ang);ctx.globalCompositeOperation='lighter';
        const flick=.88+.12*Math.sin(time*48);
        let grad=ctx.createLinearGradient(35,0,e.length,0);grad.addColorStop(0,'rgba(255,255,255,.98)');grad.addColorStop(.12,'rgba(190,245,255,.95)');grad.addColorStop(.55,'rgba(90,185,255,.72)');grad.addColorStop(1,'rgba(90,150,255,0)');
        ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(38,-e.width*.22);ctx.lineTo(e.length*.82,-e.width*.12);ctx.lineTo(e.length,0);ctx.lineTo(e.length*.82,e.width*.12);ctx.lineTo(38,e.width*.22);ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(245,255,255,'+flick+')';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(44,0);ctx.lineTo(e.length*.94,0);ctx.stroke();
        ctx.strokeStyle='rgba(105,205,255,.8)';ctx.lineWidth=e.width*.62;ctx.beginPath();ctx.moveTo(60,0);ctx.lineTo(e.length*.78,0);ctx.stroke();
        for(let i=0;i<13;i++){const x=80+i*48,yy=Math.sin(time*17+i*2.4)*e.width*.32;ctx.fillStyle=i%2?'rgba(255,255,255,.9)':'rgba(125,220,255,.95)';ctx.beginPath();ctx.moveTo(x-9,yy);ctx.lineTo(x,yy-7-(i%3)*3);ctx.lineTo(x+15,yy+2);ctx.lineTo(x+2,yy+8);ctx.closePath();ctx.fill();}
        ctx.restore();
      } else if(e.type==='zeroLances') {
        const owner=e.owner;if(!owner||!owner.alive)continue;
        const cx=owner.x,cy=owner.y-30;
        if(e.phase==='orbit') {
          ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(135,220,255,.28)';ctx.lineWidth=2;ctx.setLineDash([8,10]);ctx.beginPath();ctx.arc(cx,cy,e.triggerRadius,0,PI2);ctx.stroke();ctx.setLineDash([]);
          for(let i=0;i<e.count;i++){const L=e.lances[i];if(L.launched)continue;const a=L.angle+e.t*2.15;const x=cx+Math.cos(a)*e.radius,y=cy+Math.sin(a)*e.radius*.62;drawIceSpear(ctx,x,y,a+Math.PI/2,.82,1);}
          ctx.restore();
        }
        for(const L of e.lances)if(L.launched&&!L.done)drawIceSpear(ctx,L.x,L.y,L.angle,1.05,1);
      } else if(e.type==='zeroVortex') {
        const u=e.t/e.life,active=e.t>e.warn,rot=e.t*2.8+e.seed,r=e.r;
        ctx.save();ctx.translate(e.x,e.y);ctx.globalCompositeOperation='lighter';
        const haze=ctx.createRadialGradient(0,0,12,0,0,r);haze.addColorStop(0,'rgba(12,40,82,.92)');haze.addColorStop(.38,'rgba(45,126,190,.42)');haze.addColorStop(.76,'rgba(130,215,255,.2)');haze.addColorStop(1,'rgba(130,220,255,0)');
        ctx.fillStyle=haze;ctx.beginPath();ctx.arc(0,0,r,0,PI2);ctx.fill();
        for(let ring=0;ring<4;ring++){ctx.save();ctx.rotate(rot*(ring%2?-.72:1));ctx.strokeStyle=ring%2?'rgba(230,250,255,.68)':'rgba(95,190,255,.7)';ctx.lineWidth=ring===0?15:7;ctx.beginPath();ctx.ellipse(0,0,r*(.38+ring*.13),r*(.2+ring*.075),0,Math.PI*.1,Math.PI*1.86);ctx.stroke();ctx.restore();}
        for(let i=0;i<26;i++){const a=rot*1.3+i*PI2/26,rr=r*(.3+.58*((i*17%23)/23)),sz=7+(i%5)*2,x=Math.cos(a)*rr,y=Math.sin(a)*rr*.68;ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);ctx.fillStyle=i%3?'rgba(210,245,255,.9)':'rgba(90,180,245,.95)';ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-sz*1.8);ctx.lineTo(sz*.7,-sz*.25);ctx.lineTo(sz*.45,sz);ctx.lineTo(-sz*.55,sz*.5);ctx.lineTo(-sz*.8,-sz*.3);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
        ctx.fillStyle=active?'rgba(5,18,42,.92)':'rgba(75,150,205,.55)';ctx.beginPath();ctx.arc(0,0,r*(active?.34:.2),0,PI2);ctx.fill();
        ctx.strokeStyle='rgba(235,250,255,.85)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,r*(.25+.025*Math.sin(time*8)),0,PI2);ctx.stroke();
        if(!active){ctx.strokeStyle='rgba(255,235,165,.9)';ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(0,0,r,0,PI2);ctx.stroke();ctx.setLineDash([]);}
        ctx.restore();
      } else if(e.type==='zeroCage') {
        const r=e.radius,alpha=e.t<e.warn?.45:1, gap=e.gapAngle, sides=[0,Math.PI/2,Math.PI,Math.PI*1.5];
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(const a of sides){let diff=Math.abs(Math.atan2(Math.sin(a-gap),Math.cos(a-gap)));if(diff<1.0)continue;drawIceWall(ctx,e.x,e.y,a,r,30,alpha);}
        ctx.strokeStyle='rgba(180,235,255,.5)';ctx.lineWidth=3;ctx.setLineDash([7,8]);ctx.beginPath();ctx.arc(e.x,e.y,r,0,PI2);ctx.stroke();ctx.setLineDash([]);
        const gx=e.x+Math.cos(gap)*r,gy=e.y+Math.sin(gap)*r;ctx.strokeStyle='rgba(255,235,160,.95)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(gx-Math.cos(gap+.5)*36,gy-Math.sin(gap+.5)*36);ctx.lineTo(gx,gy);ctx.lineTo(gx-Math.cos(gap-.5)*36,gy-Math.sin(gap-.5)*36);ctx.stroke();
        ctx.restore();
      } else if(e.type==='zeroCataclysm') {
        const u=Math.min(1,e.t/e.warn),rot=e.t*2.2+e.seed,r=e.r;
        ctx.save();ctx.translate(e.x,e.y);ctx.globalCompositeOperation='lighter';
        const outer=ctx.createRadialGradient(0,0,8,0,0,r);outer.addColorStop(0,'rgba(4,10,28,.98)');outer.addColorStop(.28,'rgba(20,65,120,.86)');outer.addColorStop(.6,'rgba(65,155,220,.38)');outer.addColorStop(1,'rgba(100,200,255,0)');
        ctx.fillStyle=outer;ctx.beginPath();ctx.arc(0,0,r,0,PI2);ctx.fill();
        for(let k=0;k<5;k++){ctx.save();ctx.rotate(rot*(k%2?-.6:1)+k*1.1);ctx.strokeStyle=k%2?'rgba(235,250,255,.85)':'rgba(100,205,255,.75)';ctx.lineWidth=13-k*1.5;ctx.beginPath();ctx.ellipse(0,0,r*(.24+k*.12),r*(.16+k*.08),0,Math.PI*.15,Math.PI*1.8);ctx.stroke();ctx.restore();}
        for(let i=0;i<34;i++){const a=rot*1.4+i*PI2/34,rr=r*(.38+.52*((i*11%31)/31)),sz=6+(i%5)*2;ctx.save();ctx.translate(Math.cos(a)*rr,Math.sin(a)*rr*.72);ctx.rotate(a+rot);ctx.fillStyle=i%2?'#dff7ff':'#6ebbe9';ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-sz*1.8);ctx.lineTo(sz,-sz*.2);ctx.lineTo(sz*.45,sz*1.2);ctx.lineTo(-sz*.8,sz*.5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
        const core=ctx.createRadialGradient(0,0,1,0,0,r*.25);core.addColorStop(0,'#020714');core.addColorStop(.7,'rgba(5,20,48,.98)');core.addColorStop(1,'rgba(120,220,255,.2)');ctx.fillStyle=core;ctx.beginPath();ctx.arc(0,0,r*(.18+.05*u),0,PI2);ctx.fill();
        ctx.strokeStyle='rgba(255,255,255,'+(.35+.55*u)+')';ctx.lineWidth=4+u*5;ctx.beginPath();ctx.arc(0,0,r*(.42+.2*u),rot,rot+Math.PI*1.55);ctx.stroke();
        if(!e.burst){ctx.strokeStyle='rgba(255,225,155,.95)';ctx.lineWidth=3;ctx.setLineDash([12,8]);ctx.beginPath();ctx.arc(0,0,r,0,PI2);ctx.stroke();ctx.setLineDash([]);}
        ctx.restore();
      }
    }
    if(boss&&boss.road&&boss.road.atk==='zeroLances') {
      ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(boss.x,boss.y,10,boss.x,boss.y,160);g.addColorStop(0,'rgba(130,215,255,.28)');g.addColorStop(1,'rgba(130,215,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(boss.x,boss.y,160,0,PI2);ctx.fill();ctx.restore();
    }
  }
  function updateZeroFX(G,dt) {
    const R=G.road;if(!R)return;const ps=H.players(G);
    for(let i=R.ents.length-1;i>=0;i--){
      const e=R.ents[i];if(!e.type||e.type.indexOf('zero')!==0)continue;
      if(e.type==='zeroBeam'){
        const u=Math.max(0,Math.min(1,e.t/e.life));e.angle=e.angle0+(e.angle1-e.angle0)*u;
        for(const p of ps){if(e.hit.has(p.id)||p.st&&p.st.jump)continue;const dx=p.x-e.x,dy=p.y-e.y,along=dx*Math.cos(e.angle)+dy*Math.sin(e.angle),side=Math.abs(-dx*Math.sin(e.angle)+dy*Math.cos(e.angle));if(along>25&&along<e.length&&side<e.width*.5+p.r){e.hit.add(p.id);H.hurt(G,p,e.dmg,e.owner,{kb:{x:Math.cos(e.angle),y:Math.sin(e.angle),f:620},stun:.65,noShield:true});G.fx('burst',p.x,p.y,{col:'#e8fbff',n:24,life:.7});G.shake(8);}}
        if(e.t>=e.life)R.ents.splice(i,1);
      } else if(e.type==='zeroLances'){
        const owner=e.owner;if(!owner||!owner.alive||e.t>=e.life){R.ents.splice(i,1);continue;}e.x=owner.x;e.y=owner.y-28;
        if(e.phase==='orbit'){
          let target=null,bd=e.triggerRadius;
          for(const p of ps){const d=H.dist(owner,p);if(d<bd){bd=d;target=p;}}
          if(target){e.phase='launch';e.target=target;e.nextLaunch=e.t+.08;G.sfx('el_reson',.65);G.shake(5);}
        }
        if(e.phase==='launch'){
          if(e.launched<e.count&&e.t>=e.nextLaunch){
            const L=e.lances[e.launched],ang=L.angle+e.t*2.15;
            L.x=owner.x+Math.cos(ang)*e.radius;L.y=owner.y-28+Math.sin(ang)*e.radius*.62;
            const target=e.target&&e.target.alive?e.target:ps[0];if(target){const tx=target.x+(target.vx||0)*.24,ty=target.y+(target.vy||0)*.24,dx=tx-L.x,dy=ty-L.y,len=Math.hypot(dx,dy)||1;L.vx=dx/len*900;L.vy=dy/len*900;L.angle=Math.atan2(L.vy,L.vx);}else{L.angle=ang;L.vx=Math.cos(ang)*900;L.vy=Math.sin(ang)*900;}L.launched=true;L.age=0;e.launched++;e.nextLaunch=e.t+(e.phase2?.34:.42);G.sfx('el_zap',.42);
          }
          for(const L of e.lances)if(L.launched&&!L.done){
            L.age+=dt;let target=e.target&&e.target.alive?e.target:null;
            if(target){const dx=target.x-L.x,dy=target.y-L.y,len=Math.hypot(dx,dy)||1,desired=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(desired-L.angle),Math.cos(desired-L.angle));L.angle+=Math.max(-1.7*dt,Math.min(1.7*dt,delta));L.vx=Math.cos(L.angle)*900;L.vy=Math.sin(L.angle)*900;}
            L.x+=L.vx*dt;L.y+=L.vy*dt;
            for(const p of ps)if(!L.hit&&H.dist(L,p)<p.r+18){L.hit=true;H.hurt(G,p,e.phase2?58:50,owner,{kb:{x:Math.cos(L.angle),y:Math.sin(L.angle),f:460},stun:.32});G.fx('burst',p.x,p.y,{col:'#c9f0ff',n:18,life:.5});G.shake(4);}
            if(L.age>1.55||G.world.solidAt(L.x,L.y))L.done=true;
          }
          if(e.launched>=e.count&&e.lances.every(L=>!L.launched||L.done)&&e.t>e.nextLaunch+.3)R.ents.splice(i,1);
        }
      } else if(e.type==='zeroVortex'){
        if(e.t>=e.life){R.ents.splice(i,1);continue;}
        if(e.t>e.warn){const target=ps.reduce((best,p)=>!best||H.dist(e,p)<H.dist(e,best)?p:best,null);if(target){const dx=target.x-e.x,dy=target.y-e.y,len=Math.hypot(dx,dy)||1;e.x+=dx/len*92*dt;e.y+=dy/len*92*dt;}}
        if(e.t>e.warn){e.tickById=e.tickById||{};for(const p of ps){const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;if(d<e.r&&!(p.st&&p.st.jump)){const force=(1-d/e.r)*430;p.kx+=(dx/d)*force*dt;p.ky+=(dy/d)*force*dt;e.tickById[p.id]=(e.tickById[p.id]||0)-dt;if(e.tickById[p.id]<=0){e.tickById[p.id]=.72;H.hurt(G,p,e.phase2?10:8,e.owner,{kb:{x:dx/d,y:dy/d,f:90}});}}}}
      } else if(e.type==='zeroCage'){
        if(e.t>=e.life){R.ents.splice(i,1);continue;}
        if(!e.trapped&&e.t>=e.warn){const p=e.target&&e.target.alive?e.target:ps.reduce((best,q)=>!best||H.dist(e,q)<H.dist(e,best)?q:best,null);if(p){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),gapDiff=Math.abs(Math.atan2(Math.sin(a-e.gapAngle),Math.cos(a-e.gapAngle)));if(d<e.radius-18&&gapDiff>e.gap){e.trapped=true;e.trappedAt=e.t;e.victim=p;H.hurt(G,p,14,e.owner,{stun:.7});G.text(p.x,p.y-55,'PRISON DE GIVRE','#bfefff',16);G.shake(7);}}}
        if(e.trapped&&!e.burst&&e.t-e.trappedAt>=.82){e.burst=true;const p=e.victim;if(p&&p.alive&&H.dist(e,p)<e.radius+85){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;H.hurt(G,p,e.phase2?72:62,e.owner,{kb:{x:dx/d,y:dy/d,f:680},stun:.85,noShield:true});}G.shake(13);G.sfx('boom',1);G.fx('burst',e.x,e.y,{col:'#dff8ff',n:54,life:1});G.fx('ring',e.x,e.y,{r:e.radius*2,col:'#bcecff',life:.9,w:14});}
      } else if(e.type==='zeroCataclysm'){
        if(e.t>=e.life){R.ents.splice(i,1);continue;}
        if(e.t<e.warn){e.tickById=e.tickById||{};for(const p of ps){const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;if(d<e.r&&!(p.st&&p.st.jump)){const force=(1-d/e.r)*610;p.kx+=(dx/d)*force*dt;p.ky+=(dy/d)*force*dt;e.tickById[p.id]=(e.tickById[p.id]||0)-dt;if(e.tickById[p.id]<=0){e.tickById[p.id]=.78;H.hurt(G,p,6,e.owner,{kb:{x:dx/d,y:dy/d,f:110}});}}}}
        else if(!e.burst){e.burst=true;G.shake(18);G.sfx('boom',1);G.sfx('el_shock',1);R.flash=1;G.fx('burst',e.x,e.y,{col:'#f2fcff',n:72,life:1.1});G.fx('ring',e.x,e.y,{r:e.r*1.8,col:'#d8f5ff',life:1,w:16});for(const p of ps){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<e.r+35&&!e.hit.has(p.id)){e.hit.add(p.id);H.hurt(G,p,e.dmg,e.owner,{kb:{x:dx/d,y:dy/d,f:820},stun:1.05,noShield:true});}}}
      }
    }
  }
  const io0 = WB.roadIceObjDraw;
  WB.roadIceObjDraw = function (ctx, o, time) {
    if (o.type === 'hint' || o.type === 'portal' || o.type === 'choice' || o.type === 'villager' || o.type === 'door') {
      ctx.save(); ctx.translate(o.x, o.y);
      if (o.type === 'hint') {
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 22, 20, 7, 0, 0, PI2); ctx.fill(); ctx.fillStyle = o.done ? '#cfeadf' : '#e8d9a8'; ctx.strokeStyle = '#5a4520'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.rect(-15, -22, 30, 40); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-9, -13 + k * 8); ctx.lineTo(9, -13 + k * 8); ctx.stroke(); }
      } else if (o.type === 'portal') {
        ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { ctx.strokeStyle = 'rgba(' + (120 + k * 30) + ',' + (200 + k * 10) + ',255,' + (0.8 - k * 0.15) + ')'; ctx.lineWidth = 5 - k; ctx.beginPath(); ctx.ellipse(0, -6, 30 - k * 5 + Math.sin(time * 3 + k) * 2, 44 - k * 7, 0, time * (k % 2 ? -1 : 1) + k, time * (k % 2 ? -1 : 1) + k + 4.4); ctx.stroke(); }
        const g = ctx.createRadialGradient(0, -6, 2, 0, -6, 60); g.addColorStop(0, 'rgba(200,235,255,.7)'); g.addColorStop(1, 'rgba(120,180,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -6, 60, 0, PI2); ctx.fill();
      } else if (o.type === 'villager') {
        const bob = Math.sin(time * 2.5 + o.id) * 1.5, coats = ['#b87945', '#5d8b78', '#8b6caa'];
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 22, 18, 6, 0, 0, PI2); ctx.fill();
        ctx.translate(0, bob); ctx.fillStyle = coats[o.id % coats.length]; ctx.strokeStyle = '#263044'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(-9, -8); ctx.lineTo(-6, -13); ctx.lineTo(6, -13); ctx.lineTo(10, -7); ctx.lineTo(13, 8); ctx.lineTo(9, 18); ctx.lineTo(-9, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d5a17d'; ctx.beginPath(); ctx.arc(0, -20, 10, 0, PI2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#44352d'; ctx.beginPath(); ctx.arc(0, -24, 10, Math.PI, PI2); ctx.lineTo(9, -19); ctx.lineTo(-9, -19); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#20232c'; ctx.beginPath(); ctx.arc(-3, -20, 1.4, 0, PI2); ctx.arc(3, -20, 1.4, 0, PI2); ctx.fill();
        if (o.done) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -20, 18, 0, PI2); ctx.stroke(); }
      } else if (o.type === 'door') {
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 24, 38, 10, 0, 0, PI2); ctx.fill();
        ctx.fillStyle = '#263c51'; ctx.strokeStyle = '#0a1c2c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-31, 24); ctx.lineTo(-31, -31); ctx.quadraticCurveTo(0, -75, 31, -31); ctx.lineTo(31, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, -20, 2, 0, -20, 48); g.addColorStop(0, 'rgba(255,125,55,.9)'); g.addColorStop(.55, 'rgba(65,190,230,.55)'); g.addColorStop(1, 'rgba(25,90,150,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -20, 25 + Math.sin(time * 3) * 2, 42, 0, 0, PI2); ctx.fill(); ctx.restore();
        ctx.strokeStyle = '#f4c17a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -20, 34, -1.1, 1.1); ctx.stroke();
        ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#10243b'; ctx.lineWidth = 3; ctx.strokeText('MONDE SOUS-MARIN', 0, -82); ctx.fillText('MONDE SOUS-MARIN', 0, -82);
      } else {
        const acc = o.id === 'accept', col = acc ? '157,255,176' : '255,160,150';
        ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 62); g.addColorStop(0, 'rgba(' + col + ',.8)'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 62, 0, PI2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(' + col + ',.95)'; ctx.strokeStyle = '#13243a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 22, 0, PI2); ctx.fill(); ctx.stroke();
        ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeText(acc ? 'Accepter son pouvoir' : 'Plus tard', 0, -48); ctx.fillText(acc ? 'Accepter son pouvoir' : 'Refuser', 0, -48);
      }
      if (o.p > 0 && !o.done) { ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -4, 44, -Math.PI / 2, -Math.PI / 2 + PI2 * o.p); ctx.stroke(); }
      ctx.restore(); return true;
    }
    return io0 ? io0(ctx, o, time) : false;
  };
  const eu0 = WB.roadEntsUpdate;
  WB.roadEntsUpdate = function (G, dt) {
    eu0.apply(this, arguments); const R = G.road; if (!R) return; updateZeroFX(G, dt);
    if (R.hbeam) { R.hbeam.t += dt; if (R.hbeam.t > R.hbeam.life) R.hbeam = null; }
    if (R.executeBeam) { R.executeBeam.t += dt; if (R.executeBeam.t > R.executeBeam.life) R.executeBeam = null; }
  };

  // Rendu d'identification des trois gardiens alliés : leur présence reste lisible au milieu du combat.
  const drawRoadFoeBase = WB.roadDrawFoe;
  WB.roadDrawFoe = function (ctx, f, G, time) {
    if (drawRoadFoeBase) drawRoadFoeBase(ctx, f, G, time);
    const r = f && f.road;
    if (!r || !r.guardianAlly || !f.alive) return;
    const info = {
      blizzard: { label: 'GARDIEN DU BLIZZARD', color: '#8fe8ff' },
      givre: { label: 'GARDIEN DU GIVRE', color: '#c5efff' },
      froid: { label: 'GARDIEN DU FROID ABSOLU', color: '#e8f8ff' }
    }[r.guardianRole] || { label: 'GARDIEN ALLIÉ', color: '#c5efff' };
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 20, 42, 13, 0, 0, PI2);
    ctx.stroke();
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(4,12,28,.9)';
    ctx.strokeText(info.label, f.x, f.y - 78);
    ctx.fillStyle = info.color;
    ctx.fillText(info.label, f.x, f.y - 78);
    ctx.restore();
  };

  // Les gardiens alliés utilisent leurs trois capacités exclusives réelles.
  const GUARDIAN_ABILITIES = {
    blizzard: ['orbes_p', 'prison_c', 'tempete'],
    givre: ['cryo', 'prison_glacier', 'miroirs_givre'],
    froid: ['armure', 'eruption', 'avalanche']
  };
  function guardianAllyAI(f, dt) {
    const G = WB.G, R = G && G.road, r = f.road, H = WB.ROAD_H, target = R && R.cmdF;
    if (!G || !R || !f.alive || R.freeze || !target || !target.alive || !G.started) { if (H) H.stop(f); return; }
    if (f.res && WB.resTick) WB.resTick(f, dt);
    r.t = (r.t || 0) + dt; r.anim = Math.max(0, (r.anim || 0) - dt * 3);
    const d = H.dist(f, target); H.face(f, target);
    const liveHelpers = (R.helpers || []).filter(h => h && h.alive);
    if (R._guardianComboFrame !== G.t) {
      R._guardianComboFrame = G.t;
      R.guardianComboAt = R.guardianComboAt || (G.t + 8);
      if (R.guardianCombo && !R.guardianCombo.hit) {
        R.guardianCombo.t += dt;
        if (R.guardianCombo.t >= 0.72) {
          R.guardianCombo.hit = true;
          for (const ally of liveHelpers) {
            H.hurt(G, target, 34, ally, {});
            G.fx('burst', target.x + (Math.random() - 0.5) * 55, target.y + (Math.random() - 0.5) * 45, { col: '#c9efff', n: 12, life: 0.5 });
          }
          G.shake(7); G.sfx('el_shock', 0.75); R.hbeam = { t: 0, life: 0.55 };
        }
        if (R.guardianCombo.t >= 1.25) R.guardianCombo = null;
      } else if (!R.guardianCombo && G.t >= R.guardianComboAt && liveHelpers.length >= 2) {
        R.guardianCombo = { t: 0, hit: false }; R.guardianComboAt = G.t + 12;
        G.sfx('el_reson', 0.65); G.fx('ring', target.x, target.y, { r: 190, col: '#d9f4ff', life: 0.7, w: 6 });
      }
    }
    if (R.guardianCombo) { H.stop(f); r.hitT = 0.2; r.anim = 1; return; }

    const role = r.guardianRole, ids = GUARDIAN_ABILITIES[role] || [];
    if (role === 'blizzard') {
      f.speed = 188;
      if (d > 350) H.steer(G, f, target.x, target.y, dt, 280);
      else if (d < 190) { const a = Math.atan2(f.y - target.y, f.x - target.x); H.steer(G, f, f.x + Math.cos(a) * 190, f.y + Math.sin(a) * 190, dt, 10); }
      else H.stop(f);
    } else if (role === 'givre') {
      f.speed = 205;
      if (d > 170) H.steer(G, f, target.x, target.y, dt, 115); else H.stop(f);
    } else if (role === 'froid') {
      f.speed = 168;
      if (d > 210) H.steer(G, f, target.x, target.y, dt, 150); else H.stop(f);
    }

    // Rotation des trois pouvoirs : un gardien ne reste pas bloqué sur une seule attaque.
    if (!f.excl || !WB.exCanCast || !WB.exCast) return;
    let cursor = r.abilityCursor || 0;
    for (let n = 0; n < ids.length; n++) {
      const i = (cursor + n) % ids.length, id = ids[i];
      if (!WB.exCanCast(f, i)) continue;
      if (role === 'blizzard' && ((id === 'orbes_p' && d > 850) || (id === 'prison_c' && d > 760) || (id === 'tempete' && d > 540))) continue;
      if (role === 'givre' && ((id === 'cryo' && d > 430) || (id === 'prison_glacier' && d > 760))) continue;
      if (role === 'froid' && ((id === 'eruption' && d > 520) || (id === 'avalanche' && (d > 820 || d < 90)) || (id === 'armure' && (f.exArmor || (f.hp > f.maxhp * 0.82 && d > 260))))) continue;
      if (WB.exCast(f, i)) {
        r.abilityCursor = (i + 1) % ids.length;
        r.hitT = 0.3; r.anim = 1;
        return;
      }
    }
  }
  const roadAI0 = WB.roadAI;
  WB.roadAI = function (f, dt) {
    if (f && f.road && f.road.guardianAlly) return guardianAllyAI(f, dt);
    return roadAI0 ? roadAI0(f, dt) : undefined;
  };

  function killGuardianInCutscene(G, R, h) {
    if (!h || !h.alive) return;
    const x = h.x, y = h.y, cls = h.road.cls;
    h.alive = false; h.hp = 0; h.vx = h.vy = h.kx = h.ky = 0;
    const i = G.F.indexOf(h); if (i >= 0) G.F.splice(i, 1);
    R.allies = R.allies.filter(a => a !== h);
    R.corpses.push({ x, y, cls, face: { x: h.face.x, y: h.face.y }, t: 0, life: 2.8, scale: h.scale, big: h.road.big || 1 });
    R.executeBeam = { x, y, t: 0, life: 0.42 };
    G.fx('burst', x, y, { col: '#d8f4ff', n: 34, life: 0.9 });
    G.fx('ring', x, y, { r: 150, col: '#a9e4ff', life: 0.75, w: 8 });
    G.shake(8); G.sfx('gl_shatter', 0.85);
  }

  // ================= carte =================
  WB.ROAD_MAPS.citadelle = function (W, B) {
    const savedRoad = WB.roadSave(), stage = z6().stage, replayCitadel = !!savedRoad.done['2.z6'] && stage === 'refuge';
    B.rect(1, 1, GW - 2, GH - 2, 1);
    B.rect(2, 16, 9, 12, 0); B.rect(11, 21, 4, 2, 0);            // cour
    B.rect(15, 10, 14, 24, 0); B.rect(29, 21, 4, 2, 0);          // hall des chevaliers
    B.rect(33, 12, 14, 20, 0); B.rect(47, 21, 3, 2, 0);          // hall des bourreaux
    B.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 0);               // arène du Commandant et du Dieu
    B.rect(2, 2, 12, 9, 0); B.rect(7, 11, 2, 5, 0);              // refuge, fermé tant que la citadelle n'est pas perdue
    for (const [x, y] of [[20, 15], [20, 28], [25, 15], [25, 28], [22, 18], [22, 25], [37, 15], [42, 15], [37, 28], [42, 28], [56, 15], [56, 28], [64, 15], [64, 28]]) B.set(x, y, 5);
    const px = B.px;
    const pts = W.pts = { start: px(5, 22), hall1: px(21, 22), hall2: px(39, 22), gateAt: px(50, 21), arenaIn: px(52, 22), arena: px(60, 22), exit: px(60, 22), refuge: px(7, 5), hints: [px(4, 4), px(11, 4), px(7, 8)], portalR: px(12, 8), portalA: px(60, 16), choice: [px(4, 9), px(10, 9)], caches: [px(22, 12), px(44, 30)], crates: [], ambush: [], elite: [] };
    W.thin = []; W.gate = []; for (let y = 21; y <= 22; y++) { B.set(50, y, 6); W.gate.push([50, y]); }
    W.gateR = []; for (let x = 7; x <= 8; x++) { B.set(x, 11, 6); W.gateR.push([x, 11]); }
    W.spawns = stage === 'refuge' && !replayCitadel ? [px(6, 5), px(8, 5), px(6, 7), px(8, 7)] : [pts.start, px(4, 19), px(4, 25), px(7, 22)];
    if (stage === 'refuge' && !replayCitadel) for (const [x, y] of W.gateR) W.g[y * GW + x] = 0;
  };

  // ================= pénalité de la trahison =================
  function applyPenalty(G, R) {
    const U = WB.ui, s = U.save, z = z6(); if (z.penalized) { G.text(G.player.x, G.player.y - 60, 'Son pouvoir te traverse', '#ffd24a', 18); return; }
    z.penalized = true; const hpFor = lv => 300 + 30 * (lv - 1);
    if (s.level > 1) { s.level -= 1; s.lvKills = 0; for (const f of G.F) if (f.team === 0 && (f.kind === 'player' || f.kind === 'bot')) { f.level = s.level; f.maxhp = hpFor(s.level); f.hp = Math.min(f.hp, f.maxhp); } R.newUnlock.push('Pénalité : 1 niveau perdu'); G.text(G.player.x, G.player.y - 70, 'Tu perds 1 niveau', '#ff6a5a', 20); }
    else { z.half = true; for (const f of G.F) if (f.team === 0 && (f.kind === 'player' || f.kind === 'bot')) { f.maxhp = Math.ceil(f.maxhp / 2); f.hp = Math.min(f.hp, f.maxhp); } R.newUnlock.push('Pénalité : vie maximale divisée par deux'); G.text(G.player.x, G.player.y - 70, 'Ta vie maximale est divisée par deux', '#ff6a5a', 20); }
    if (U.commit) U.commit();
  }

  // ================= missions =================
  WB.ROAD_ACTS.citadelle = function (G, R, W) {
    const P = W.pts, K = WB.roadKit, say = (w, t, d) => K.say(R, w, t, d), sv = () => WB.roadSave(), z = z6();
    if (sv().done['2.z6'] && z.stage === 'refuge' && !R.__fresh) { z.stage = 'citadel'; z.tries = 0; z.rev = 0; }   // rejouer la zone terminée repart du début
    const sp = (list, group, alert, o) => { const out = []; for (const e of list) { const p = W.nearFloor(e[1] * TS + TS / 2, e[2] * TS + TS / 2, 3); out.push(WB.roadSpawn(G, e[0], p.x, p.y, Object.assign({ group: group, alert: alert !== false }, o || {}))); } return out; };
    const holdObj = (o, key, secs, dt, rad) => { const h = R.hold[key] || 0, ok = K.nearPt(G, o, rad || 100); R.hold[key] = ok ? Math.min(secs, h + dt) : Math.max(0, h - dt * 1.5); o.p = R.hold[key] / secs; return o.p >= 1; };
    if (z.half) for (const f of G.F) if (f.team === 0 && (f.kind === 'player' || f.kind === 'bot')) { f.maxhp = Math.ceil(f.maxhp / 2); f.hp = Math.min(f.hp, f.maxhp); }
    let cmdF = null, bt = 0, godF = null, ph2said = false, waveN = 0, trialT = 0;
    const arenaC = P.arena;
    const helpers = () => {
      if (R._guardiansSpawned) return;
      R._guardiansSpawned = true;
      const selected = new Set(party().map(p => p.special || (p.road && p.road.cls)).filter(Boolean));
      const roster = [
        { cls: 'blizzard', role: 'blizzard', x: arenaC.x - 210, y: arenaC.y - 170 },
        { cls: 'givre', role: 'givre', x: arenaC.x - 220, y: arenaC.y + 170 },
        { cls: 'froid', role: 'froid', x: arenaC.x + 260, y: arenaC.y - 20 }
      ].filter(a => !selected.has(a.cls) && !selected.has(a.role === 'givre' ? 'guerrierg' : a.role === 'froid' ? 'colosse' : a.role));
      R.helpers = roster.map(a => {
        const p = W.nearFloor(a.x, a.y, 0);
        const h = WB.roadSpawn(G, a.cls, p.x, p.y, { ally: true, noSpawn: true, alert: true, group: 'guardian-allies' });
        h.road.guardianAlly = true; h.road.guardianRole = a.role; h.road.st = 'idle'; h.road.cd = {};
        h.road.spawnT = 0; h.st.invuln = 0;
        h.special = a.role === 'givre' ? 'guerrierg' : a.role === 'froid' ? 'colosse' : 'blizzard'; h.specialElement = 'ice'; h.specialWeakness = 'fire'; h.specialAuraRange = 900;
        const guardianDef = WB.specialDef && WB.specialDef(h.special); h.dmgMul = guardianDef ? guardianDef.dmgMul * (WB.specLevelDmg ? WB.specLevelDmg(h.level) : 1) : 1;
        const powers = GUARDIAN_ABILITIES[a.role];
        if (powers && WB.exInit) WB.exInit(h, powers);
        return h;
      });
    };
    const party = () => K.party(G);
    const stunAll = () => { for (const p of party()) { G.status(p, 'stun', 0.3); p.st.invuln = Math.max(p.st.invuln || 0, 1); } };
    const full = {
      s0: { txt: 'Avance vers les portes de la citadelle', marks: () => [P.hall1], init() { R.stormTo = 0.45; K.banner(R, 'ZONE 6', 'La Citadelle du Roi Dévoré'); say('Narrateur', 'La citadelle du roi, noire sous la glace. Il y règne un silence de mort : même le vent s\'est tu.', 5.5); }, upd(G, R, dt) { return K.hold(G, R, 'c0', P.hall1, 220, 0.8, dt); } },
      s1: { txt: 'Repousse les chevaliers corrompus', marks: () => K.foesOf(G, 'h1').slice(0, 3), sub: () => 'Ennemis restants : ' + K.foesOf(G, 'h1').length,
        init() { const e = K.extra(G); sp([['chevalier', 18, 14], ['chevalier', 18, 30], ['chevalier', 26, 14], ['chevalier', 26, 30], ['garde', 22, 21], ['chevalier', 23, 12], ['chevalier', 23, 32]].concat(e ? [['garde', 24, 22]] : []), 'h1', true); G.sfx('el_hcharge2', 0.7); say('Narrateur', 'Les chevaliers du roi, déformés par le froid, se lèvent à ton approche.', 4.5); },
        upd() { return K.foesOf(G, 'h1').length === 0; } },
      s2: { txt: 'Traverse le hall des bourreaux', marks: () => K.foesOf(G, 'h2').slice(0, 3), sub: () => 'Ennemis restants : ' + K.foesOf(G, 'h2').length,
        init() { sp([['bourreau', 38, 16], ['bourreau', 38, 28], ['golem', 42, 22], ['chevalier', 36, 21], ['chevalier', 44, 18], ['chevalier', 44, 26], ['garde', 40, 14]], 'h2', true); sp([['chevalier', 41, 30]], 'h2', true, { elite: true }); G.sfx('el_hcharge2', 0.7); K.banner(R, 'HALL DES BOURREAUX', 'Une élite garde le passage'); },
        upd() { return K.foesOf(G, 'h2').length === 0; } },
      s3: { txt: 'Franchis la porte de l\'arène', marks: () => [P.arenaIn],
        init() { for (const [x, y] of W.gate) W.g[y * GW + x] = 0; helpers(); G.sfx('el_tp', 0.7); G.shake(5); G.fx('ring', P.gateAt.x, P.gateAt.y, { r: 150, col: '#bfe9ff', life: 0.7, w: 8 }); const n = (R.helpers || []).length; K.banner(R, n ? 'LES GARDIENS REJOIGNENT LE COMBAT' : 'LES GARDIENS SONT À TES CÔTÉS', n + ' accompagnant(s), sans doublon avec les personnages choisis'); say('Narrateur', n ? 'La porte s\'ouvre sur une salle immense. Les gardiens que tu n\'incarnes pas rejoignent le combat. Au centre, le Commandant des armées glacées attend, la lance plantée dans le sol.' : 'La porte s\'ouvre sur une salle immense. Les gardiens sont déjà représentés par les combattants de ton équipe : aucun double ne sera créé. Au centre, le Commandant des armées glacées attend.', 6.5); },
        upd(G, R, dt) { return K.hold(G, R, 'c3', P.arenaIn, 150, 0.8, dt); } },
      s4: { txt: 'Terrasse le Commandant des armées glacées', marks: () => cmdF && cmdF.alive ? [cmdF] : [], sub: () => cmdF && cmdF.alive ? 'Commandant : ' + Math.max(0, Math.round(cmdF.hp / cmdF.maxhp * 100)) + ' %' : '',
        init() {
          R.stormTo = 1; helpers(); K.banner(R, 'MINI-BOSS', 'Le Commandant des armées glacées'); G.sfx('el_reson', 0.9); G.shake(8);
          cmdF = WB.roadSpawn(G, 'commandant', arenaC.x + 150, arenaC.y, { alert: true, group: 'cmd' }); R.boss = cmdF; R.bossName = 'Le Commandant des armées glacées'; R.cmdF = cmdF;
          for (const p of party()) p.st.invuln = Math.max(p.st.invuln || 0, 2);
          say('Narrateur', 'Les gardiens présents vont employer leurs pouvoirs élémentaires pour t’aider à vaincre le Commandant.', 4.5); G.later(5, function () { say('Commandant des armées glacées', 'Le roi ne vous pardonnera pas. Le Zéro ne pardonne rien.', 4); });
        },
        upd() { return !!cmdF && !cmdF.alive; } },
      s5: { txt: '...', marks: () => [], sub: () => '',
        init() {
          bt = 0; R.boss = null; R.freeze = true; R.stormTo = 0.6; R.guardianCombo = null; R.hbeam = null;
          const commandantRemains = R.corpses.find(x => x.cls === 'commandant'); if (commandantRemains) commandantRemains.life = 10;
          R.stats.mini = (R.stats.mini || 0) + 1;
          { const save = WB.roadSave(); save.unlocked.souverain = 1; if (WB.ui && WB.ui.commit) WB.ui.commit(); }
          K.banner(R, 'LE COMMANDANT TOMBE', 'Le Dieu du Zéro approche'); G.sfx('levelup', 0.8);
          say('Narrateur', 'Le silence retombe. Une présence bien plus puissante s’éveille dans la citadelle.', 3.6);
        },
        upd(G, R, dt) {
          const prev = bt; bt += dt; stunAll(); const at = t => prev < t && bt >= t;
          if (at(2.2)) { R.stormTo = 1; R.flash = 1; G.shake(14); G.sfx('boom', 1); const q = W.nearFloor(arenaC.x + 40, arenaC.y, 3); godF = WB.roadSpawn(G, 'zero', q.x, q.y - 140, { alert: false, noSpawn: false, group: 'god' }); godF.road.script = true; godF.st.invuln = 1e7; R.godF = godF; K.banner(R, 'UNE PRÉSENCE', 'Le froid vient de se refermer sur la salle'); say('Dieu du Zéro Éternel', 'Merci. Vous avez abattu mon dernier serviteur.', 4.2); }
          if (at(5.4)) { say('Narrateur', 'Le Dieu du Zéro absorbe l’énergie des gardiens qui t’accompagnaient.', 3.4); G.sfx('el_reson', 0.9); K.banner(R, 'LE DIEU FRAPPE', 'Il absorbe les gardiens présents dans l’arène'); }
          if (at(6.2)) { const h = (R.helpers || []).find(x => x.road.guardianRole === 'blizzard'); if (h) { say('Gardien du Blizzard', 'Le vent... se brise !'); killGuardianInCutscene(G, R, h); } }
          if (at(7.0)) { const h = (R.helpers || []).find(x => x.road.guardianRole === 'givre'); if (h) { say('Gardien du Givre', 'La glace... cède !'); killGuardianInCutscene(G, R, h); } }
          if (at(7.8)) { const h = (R.helpers || []).find(x => x.road.guardianRole === 'froid'); if (h) { say('Gardien du Froid Absolu', 'Non... !'); killGuardianInCutscene(G, R, h); } }
          if (at(8.6)) {
            R.helpers = [];
            const remains = R.corpses.find(x => x.cls === 'commandant');
            const rx = remains ? remains.x : arenaC.x + 150, ry = remains ? remains.y : arenaC.y;
            R.corpses = R.corpses.filter(x => x.cls !== 'commandant');
            G.shake(12); G.fx('burst', rx, ry, { col: '#fff', n: 44, life: 1 });
            G.fx('ring', rx, ry, { r: 210, col: '#c9efff', life: 0.8, w: 9 });
            R.ents.push({ type: 'flashRing', x: rx, y: ry, t: 0, life: 1, r: 260 });
            R.cmdF = null; say('Dieu du Zéro Éternel', 'Le Commandant est déjà tombé. Ses restes ne me serviront pas.', 4.2);
          }
          if (at(10.6)) { R.drain = true; G.sfx('el_absorb', 1); G.shake(12); }
          if (at(12.4)) { R.drain = false; applyPenalty(G, R); R.flash = 1; G.sfx('boom', 0.9); }
          if (at(13.4)) {
            G.sfx('el_tp', 0.8); z.stage = 'refuge'; for (const [x, y] of W.gateR || []) W.g[y * GW + x] = 0; if (godF) { godF.alive = false; const i = G.F.indexOf(godF); if (i >= 0) G.F.splice(i, 1); R.foes = R.foes.filter(x => x !== godF); } R.godF = null; R.freeze = false; R.stormTo = 0.15;
            for (const f of G.F) if (f.team === 0 && (f.kind === 'player' || f.kind === 'bot')) { f.alive = true; f.hp = Math.max(1, f.hp); const k = G.F.indexOf(f) % 4, q = W.nearFloor(P.refuge.x + (k % 2 ? 40 : -40), P.refuge.y + (k > 1 ? 40 : 0), 3); f.x = q.x; f.y = q.y; f.vx = f.vy = 0; f.st.invuln = 3; }
            G.cam.x = G.player.x; G.cam.y = G.player.y; R.hold = {}; R.objs = R.objs.filter(o => o.type !== 'key'); if (WB.ui && WB.ui.commit) WB.ui.commit(); return true;
          }
          return false;
        } }
    };
    // ---- refuge et suite ----
    const hintTxt = [
      ['Survivante', 'Il ne montre pas tous ses pouvoirs d\'un coup. Chaque rencontre t\'en révélera davantage : retiens ce que tu vois.'],
      ['Ancien du refuge', 'Quand son souffle part de lui, ne reste pas contre lui. Les pointes et les cages se lisent à leur cercle d\'avertissement.'],
      ['Gardien du savoir', 'Plus on l\'abîme, plus la salle change : l\'eau gagne les bords, la glace se fissure au centre. Reste en mouvement.']
    ];
    const refuge = {
      r0: { txt: 'Rejoins les villageois dans le quartier libéré', marks: () => [P.refuge],
        init() {
          R.stormTo = 0.08; z.hintsDone = false; R.objs = R.objs.filter(o => o.type === 'chest');
          K.banner(R, 'LE QUARTIER LIBÉRÉ', 'Les survivants attendent ton retour');
          say('Narrateur', 'Le Dieu du Zéro a reculé. Une partie de la ville est libérée, mais le quartier inférieur reste prisonnier sous la glace. Tu retournes auprès des villageois pour comprendre ce qui bloque encore la libération.', 7);
          P.hints.forEach((h, i) => R.objs.push({ type: 'villager', id: i, x: h.x, y: h.y, done: false, p: 0 }));
        },
        upd(G, R, dt) { return K.hold(G, R, 'villageReturn', P.refuge, 210, 0.8, dt) && R.dlg.length === 0; }
      },
      r1: { txt: 'Écoute les trois villageois', marks: () => R.objs.filter(o => o.type === 'villager' && !o.done), sub: () => 'Habitants interrogés : ' + R.objs.filter(o => o.type === 'villager' && o.done).length + '/3',
        upd(G, R, dt) {
          const lines = [
            ['Villageoise', 'Une partie de la ville est enfin libre. Les rues du quartier haut ne sont plus sous l’emprise du Dieu du Zéro.'],
            ['Ancien du village', 'Mais le quartier bas reste enfermé sous une épaisse couche de glace. Des familles sont encore prisonnières.'],
            ['Gardienne du port', 'Des créatures aquatiques maintiennent le sceau depuis les profondeurs. Le Cœur de feu se trouve au-delà de leur repaire. Récupère-le : sa chaleur peut briser la glace et libérer le reste de la ville.']
          ];
          let count = 0;
          for (const o of R.objs) {
            if (o.type !== 'villager') continue;
            if (!o.done && holdObj(o, 'villager' + o.id, 0.9, dt, 92)) { o.done = true; say(lines[o.id][0], lines[o.id][1], o.id === 2 ? 7.5 : 5.2); G.sfx('levelup', 0.45); }
            if (o.done) count++;
          }
          return count === 3 && R.dlg.length === 0;
        }
      },
      r2: { txt: 'Décide du sort du pouvoir du Dieu', marks: () => R.objs.filter(o => o.type === 'choice'), sub: () => sv().godChoice === 'accepted' ? 'Pouvoir accepté définitivement' : sv().godChoice === 'pending' ? 'Choix conservé pour plus tard' : 'Tu peux décider maintenant ou plus tard',
        init() {
          const r = sv();
          if (r.godChoice === 'accepted') { R.skipChoice = true; return; }
          for (const [i, id] of ['accept', 'refuse'].entries()) { const q = P.choice[i]; R.objs.push({ type: 'choice', id: id, x: q.x, y: q.y, p: 0 }); }
          say('Narrateur', 'Le dernier pouvoir du Dieu subsiste. Tu peux l’accepter pour le débloquer comme personnage, ou le conserver pour une prochaine visite. Tu ne perds pas ce choix en attendant.', 7);
        },
        upd(G, R, dt) {
          if (R.skipChoice) return true;
          const r = sv();
          for (const o of R.objs) {
            if (o.type !== 'choice') continue;
            if (holdObj(o, 'ch' + o.id, 1.6, dt, 90)) {
              r.godChoice = o.id === 'accept' ? 'accepted' : 'pending'; r.unlocked = r.unlocked || {};
              const chapterCharacters = [
                ['blizzard', 'Le Gardien du Blizzard'],
                ['guerrierg', 'Le Gardien du Givre'],
                ['colosse', 'Le Gardien du Froid Absolu'],
                ['souverain', 'Le Commandant des armées glacées']
              ];
              for (const entry of chapterCharacters) if (!r.unlocked[entry[0]]) { r.unlocked[entry[0]] = 1; R.newUnlock.push(entry[1] + ' (Particuliers)'); }
              if (o.id === 'accept') {
                r.unlocked.zero = 1; r.purchasedBosses = r.purchasedBosses || {};
                // règle unique : un seul boss gratuit à vie ; sinon le Dieu du Zéro se débloque en Collection contre des pièces
                if (!r.freeUsed && !r.freeBossChoice && !r.pending && !r.purchasedBosses.zero) { r.freeUsed = true; r.freeBossChoice = 'zero'; R.newUnlock.push('Le Dieu du Zéro Éternel (Particuliers, boss gratuit)'); K.banner(R, 'POUVOIR ACCEPTÉ', 'Le Dieu du Zéro Éternel est ton boss gratuit'); }
                else { R.newUnlock.push('Dieu du Zéro : déblocage payant (Collection)'); K.banner(R, 'POUVOIR ACCEPTÉ', 'Boss gratuit déjà attribué : achat en Collection'); }
              }
              else K.banner(R, 'CHOIX CONSERVÉ', 'Tu pourras accepter ce pouvoir plus tard');
              G.sfx('levelup', 0.9); if (WB.ui && WB.ui.commit) WB.ui.commit();
              R.objs = R.objs.filter(x => x.type !== 'choice'); return true;
            }
          }
          return false;
        }
      },
      r3: { txt: 'Franchis la porte vers le monde sous-marin', marks: () => R.objs.filter(o => o.type === 'door'),
        init() {
          const q = W.nearFloor(P.portalR.x, P.portalR.y, 2);
          R.objs.push({ type: 'door', id: 'underwater', x: q.x, y: q.y, p: 0 });
          K.banner(R, 'LE PASSAGE DES PROFONDEURS', 'Le Royaume englouti t’attend');
          say('Narrateur', 'La porte conduit sous la ville, vers un royaume englouti. Les créatures aquatiques y gardent le Cœur de feu.', 5.8);
        },
        upd(G, R, dt) {
          const o = R.objs.find(x => x.type === 'door');
          if (!o || !holdObj(o, 'underwaterDoor', 1.4, dt, 100)) return false;
          R.trans = { t: 0, targetLevel: 3 }; G.sfx('el_tp', 0.9); G.shake(8); R.flash = 1; return true;
        }
      }
    };
    const steps = z.stage === 'refuge' ? [refuge.r0, refuge.r1, refuge.r2, refuge.r3] : [full.s0, full.s1, full.s2, full.s3, full.s4, full.s5, refuge.r0, refuge.r1, refuge.r2, refuge.r3];
    return steps.map((s, i, a) => { if (i === a.length - 1) s.last = true; return s; });
  };
  // dans la zone du refuge au départ, la porte du refuge n'a pas besoin de s'ouvrir : on y arrive par la scène ou par le départ
  const a0 = WB.ROAD_ACTS.citadelle;
  WB.ROAD_ACTS.citadelle = function (G, R, W) { const steps = a0.apply(this, arguments); if (WB.roadCompSpawn) WB.roadCompSpawn(G, R, W); return steps; };
})(window.WB);
