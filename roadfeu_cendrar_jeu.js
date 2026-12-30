'use strict';
// Niveau 4 (Royaume du Feu) : CENDRAR, général à la flamme blanche. Combat et effets ; le corps est dessiné par roadfeu_cendrar.js.
// Capacités : 1 Mur de cendres (grand éventail)   2 Tourbillon blanc (tornade)   3 Phalènes ardentes.
// Son âme est l'éventail : on ne peut le toucher que pendant la technique 1. Toutes les valeurs de combat sont PROVISOIRES.
window.WB = window.WB || {};
(function (WB) {
  const TAU = Math.PI * 2, FX = WB.fire, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY;
  const { dist, hurt, steer, stop, face, setSt, cdReady, players } = H, snd = H.snd;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  WB.BOSS_CLS.cendrar = 1;
  const P0 = FP.cendrar = { name: 'Cendrar', hp: 8500, r: 40, speed: 105, aggro: 1500, dmg: 32, scale: 0.72, mini: true, corpse: 2.2,
    w1Draw: 0.8, w1Open: 1.3, w1Sweep: 0.7, w1Hold: 1.6, w1Stow: 0.9, w1Cd: 14,
    wallW: 720, wallSpeed: 330, wallRange: 900, wallThick: 44, gapW: 150, wallMul: 2.2, wallBurn: 24,
    c2Cast: 0.45, c2Trace: 0.28, c2Hold: 0.6, c2Cd: 13, vR: 64, vDur: 4, vTick: 0.4, vTickMul: 0.3, vBot: 2.5, vTurns: 2.5,
    c3Spit: 1.1, c3Cd: 12, mN: 7, mDet: 300, mSpeed: 245, mTurn: 4.2, mChase: 5, mMul: 0.55, mFire: 4, mFireR: 34, mFireMul: 0.25,
    wRatio: 1.5, revT: 3.6, revHp: 0.4, revC1: 5 };

  // ---------- flammes : de vraies langues de feu blanc, calculées par roadfeu_cendrar_feu.js ----------
  const FEU = WB.cendrarFeu; let SCORCH = null;
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function bake() {
    if (SCORCH) return;
    SCORCH = cv(64, 64); const s = SCORCH.getContext('2d'), g = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(38,30,38,.78)'); g.addColorStop(0.6, 'rgba(48,38,46,.55)'); g.addColorStop(1, 'rgba(60,50,56,0)'); s.fillStyle = g; s.fillRect(0, 0, 64, 64);
  }
  // flamme posée en (x,y) : h hauteur, w largeur de base, ang inclinaison (0 = droite vers le haut) ; back = face cachée d'un tourbillon
  function flame(c, x, y, h, w, t, seed, a, ang, back) {
    if (a <= 0.02 || h < 2) return;
    const fr = FEU.flame(Math.abs(Math.floor(seed)) % 3, t * 1.4 + seed * 0.371, back), sx = w / 40, sy = h / 150;
    c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); if (ang) c.rotate(ang); c.drawImage(fr, -60 * sx, -205 * sy, 120 * sx, 240 * sy); c.restore();
  }
  const scorch = (c, x, y, rx, ry, a) => { bake(); c.save(); c.globalAlpha *= a; c.drawImage(SCORCH, x - rx, y - ry, rx * 2, ry * 2); c.restore(); };
  function halo(c, x, y, r, a) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,240,218,' + a + ')'); g.addColorStop(1, 'rgba(150,165,230,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); }

  // ---------- gestes ----------
  function go(f, st, dur) { setSt(f, st); const R = f.road; R.tm = dur; R.sd = dur; }
  const ACT = { c1d: 'draw', c1o: 'open', c1s: 'sweep', c1h: 'hold', c1r: 'stow', c2w: 'cast', c2r: 'loose', c3s: 'spit', fall: 'fall' };
  function actOf(R) {
    const st = R.st; if (!(R.sd > 0)) return null;
    if (st === 'c2h') { const x = R.sd - R.tm, t0 = P0.c2Trace; return x < t0 ? { n: 'cast', u: 1 } : { n: 'lift', u: clamp((x - t0) / (R.sd - t0), 0, 1) }; }
    if (st === 'c2k') return { n: 'grip', u: ((R.sd - R.tm) / 0.7) % 1 };       // posture tenue, en boucle
    return ACT[st] ? { n: ACT[st], u: clamp(1 - R.tm / R.sd, 0, 1) } : null;
  }
  function viewOf(R) { const fx = R.fx == null ? 0 : R.fx, fy = R.fy == null ? 1 : R.fy, view = fy < -0.55 ? 'b' : (Math.abs(fx) > 0.62 ? 's' : 'f'); return { view: view, mir: view === 's' && fx < 0 ? -1 : 1 }; }
  // point du repère du personnage (sol à y = 44) -> monde
  const toWorld = (f, v, px, py) => ({ x: f.x + px * v.mir * f.scale, y: f.y + (py - 24) * f.scale });

  BD.cendrar = function (c, o) {
    if (o.corpse != null) { c.save(); c.scale(1 / 0.62, 1 / 0.62); c.translate(0, -24); FX.cendrar(c, { view: 'f', t: o.t, act: { n: 'fall', u: 0.45 } }); c.restore(); return; }
    if (o.cnd) { halo(c, 0, -90, 120, 0.5); return; }                             // second passage du moteur (coup reçu) : un halo, pas un second dessin
    o.cnd = 1;
    const R = o.R || {}, v = viewOf(R), act = actOf(R);
    c.save(); c.translate(0, -24); if (v.mir < 0) c.scale(-1, 1);
    FX.cendrar(c, { view: v.view, t: o.t, moving: o.moving && !act, walk: R.wph || 0, act: act });
    c.restore();
  };

  // ---------- zones que les coups peuvent toucher : les points de l'âme (éventail) et les phalènes ----------
  FP.feu_moth = { name: '', aggro: 1 };
  AI.feu_moth = function (G, f) { stop(f); };
  function drop(G, p) { p.alive = false; const i = G.F.indexOf(p); if (i >= 0) G.F.splice(i, 1); }
  function proxy(G, cls, owner, r) {
    const p = G.mkFighter({ kind: 'minion', name: '', spec: null, team: 'S', level: 1, maxhp: 1e9, r: r, scale: 1, nslots: 0, x: owner.x, y: owner.y });
    p.road = { cls: cls, st: 'idle', t: 0, cd: {}, owner: owner }; p.noAim = cls !== 'feu_ame'; p.noPush = true; p.pinned = true; p.hover = true; p.speed = 0; p.x = owner.x; p.y = owner.y; G.F.push(p); return p;
  }
  const exposed = a => !!a && ((a.n === 'draw' && a.u > 0.4) || a.n === 'open' || a.n === 'sweep' || a.n === 'hold' || (a.n === 'stow' && a.u < 0.75));
  function weaponTargets(G, f) {
    const R = f.road, a = actOf(R), v = viewOf(R), pts = exposed(a) && !R.wBroken ? FX.cendrarWeapon(a, v.view) : null;
    R.wExp = !!pts; let L = R.prox || [];
    if (!pts) { for (const p of L) drop(G, p); R.prox = null; return; }
    while (L.length < pts.length) L.push(proxy(G, 'feu_ame', f, 20));
    while (L.length > pts.length) drop(G, L.pop());
    R.prox = L;
    for (let i = 0; i < pts.length; i++) {
      const p = L[i], w = toWorld(f, v, pts[i][0], pts[i][1]); let u = 1;
      for (;;) { p.x = f.x + (w.x - f.x) * u; p.y = f.y + (w.y - f.y) * u; if (u <= 0.2 || !G.world.solidAt(p.x, p.y)) break; u -= 0.1; }   // jamais enfoncée dans un mur
      p.r = pts[i][2] * f.scale; p.vx = p.vy = p.kx = p.ky = 0;
    }
  }
  function hitSoul(G, f, part, amt, src, ab) {
    const R = f.road; if (!f.alive || !R.wExp || R.wBroken) return;
    if (R.sT === G.t && R.sP !== part && R.sS === src && R.sA === ab) return;       // une explosion qui couvre plusieurs points ne compte qu'une fois
    R.sT = G.t; R.sP = part; R.sS = src; R.sA = ab;
    R.wHp -= f.res ? Math.min(amt * f.res.damageTaken, f.maxhp * f.res.hitCap) : amt;
    if (!(G.t - R.clang < 0.18)) { R.clang = G.t; snd('el_metal', 0.6); }          // bruit métallique quand l'âme est touchée
    if (R.wHp <= 0) { R.wHp = 0; R.wBroken = true; G.shake(14); G.fx('ring', part.x, part.y, { r: 150, col: '#ffffff', life: 0.6, w: 9 }); G.fx('burst', part.x, part.y, { col: '#fff1dc', n: 40, life: 1 }); snd('boom', 0.9); G.kill(f, src, ab); }
  }

  // ---------- effets en cours (un jeu par général) ----------
  const fresh = () => ({ walls: [], vortex: null, trace: null, moths: [], fires: [], rings: [], tel: null, tick: {} });
  function release(E) {
    const V = E.vortex; if (V && V.victim) { const v = V.victim; if (v.whirl === V) { v.whirl = null; v.st.stun = 0; v.st.silence = 0; } V.victim = null; }
  }
  function cleanup(G, f) {
    const R = f.road, E = R.E; if (!E) return;
    release(E); for (const m of E.moths) if (m.prox) drop(G, m.prox);
    for (const p of R.prox || []) drop(G, p); R.prox = null; R.wExp = false; R.E = fresh();
  }
  function fall(f) {
    const R = f.road, G = WB.G; cleanup(G, f); go(f, 'fall', P0.revT); stop(f); f.st.invuln = P0.revT + 1; G.shake(12); snd('boom', 0.8);
    G.fx('ring', f.x, f.y, { r: 160, col: '#fff6e8', life: 0.7, w: 8 }); G.fx('burst', f.x, f.y, { col: '#ffffff', n: 36, life: 0.9 });
  }

  // ---------- 1. mur de cendres ----------
  function wallGap() { const half = P0.wallW / 2 - P0.gapW; return (Math.random() * 2 - 1) * half; }
  function launchWall(G, f) {
    const R = f.road, E = R.E, dx = R.fx, dy = R.fy, N = 24, cols = [];
    for (let i = 0; i < N; i++) { const l = -P0.wallW / 2 + (i + 0.5) * P0.wallW / N; if (Math.abs(l - R.gap) > P0.gapW / 2) cols.push({ l: l, alive: true, end: P0.wallRange, seed: i * 7 + 1 }); }
    E.walls.push({ x: f.x + dx * 60, y: f.y + dy * 60, dx: dx, dy: dy, s: 0, gap: R.gap, cols: cols, hit: new Set(), fade: 0, t: 0 });
    E.rings.push({ x: f.x, y: f.y + 14, t: 0, life: 0.55, r: 150 });
    G.shake(9); snd('ab_fire', 0.9); snd('boom', 0.5);
  }
  function updWalls(G, f, dt) {
    const E = f.road.E;
    for (let i = E.walls.length - 1; i >= 0; i--) {
      const w = E.walls[i]; w.t += dt;
      if (w.s < P0.wallRange) w.s = Math.min(P0.wallRange, w.s + P0.wallSpeed * dt); else { w.fade += dt; if (w.fade > 0.5) { E.walls.splice(i, 1); continue; } }
      for (const k of w.cols) if (k.alive && G.world.solidAt(w.x + w.dx * w.s - w.dy * k.l, w.y + w.dy * w.s + w.dx * k.l)) { k.alive = false; k.end = w.s; }
      if (w.fade > 0.15) continue;
      for (const p of players(G)) {
        if (w.hit.has(p.id) || p.whirl) continue;
        const rx = p.x - w.x, ry = p.y - w.y, along = rx * w.dx + ry * w.dy, lat = -rx * w.dy + ry * w.dx;
        if (Math.abs(along - w.s) > P0.wallThick / 2 + p.r * 0.6 || Math.abs(lat) > P0.wallW / 2) continue;
        if (Math.abs(lat - w.gap) < P0.gapW / 2 - p.r * 0.4) continue;
        if (!w.cols.some(k => k.alive && Math.abs(k.l - lat) < P0.wallW / 40 + p.r)) continue;
        w.hit.add(p.id); hurt(G, p, P0.dmg * P0.wallMul, f, { kb: { x: w.dx, y: w.dy, f: 320 } }); if (p.alive) G.burn(p, P0.wallBurn, 3, f, 'road');
        G.fx('burst', p.x, p.y, { col: '#fff1dc', n: 16, life: 0.5 });
      }
    }
  }

  // ---------- 2. tourbillon blanc ----------
  function erupt(G, f) {
    const E = f.road.E, T = E.trace, V = E.vortex = { x: T.x, y: T.y, dir: T.dir, t: 0, spin: 0, prog: 0, tok: 0, tk: 0.2, victim: null, lw: null, lf: null };
    let best = null, bd = 1e9;
    for (const p of players(G)) { const d = Math.hypot(p.x - T.x, p.y - T.y); if (d < P0.vR + p.r * 0.5 && d < bd && !p.st.jump && !p.ghost && !(p.st.invuln > 0) && !(p.st.shield > 0)) { best = p; bd = d; } }
    if (best) { V.victim = best; best.whirl = V; best.dash = null; }
    E.trace = null; G.shake(8); snd('ab_fire', 1); snd('boom', 0.4);
  }
  function eject(G, f, V) {
    const v = V.victim; if (!v) return;
    v.whirl = null; v.st.stun = 0; v.st.silence = 0;
    let ax = v.x - f.x, ay = v.y - f.y; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l;
    const a = Math.atan2(ay, ax) + V.dir * 0.9; v.kx += Math.cos(a) * 650; v.ky += Math.sin(a) * 650; v.st.invuln = Math.max(v.st.invuln || 0, 0.6);
    G.fx('burst', v.x, v.y, { col: '#ffffff', n: 24, life: 0.6 }); G.fx('ring', v.x, v.y, { r: 90, col: '#fff6e8', life: 0.4, w: 5 }); snd('el_vanish', 0.7);
    V.victim = null; V.t = Math.max(V.t, P0.vDur - 0.4);
  }
  // progression de sortie : on fait tourner le stick (ou la visée) dans le sens de la tornade
  function spinInput(V, v, dt) {
    const turn = (vec, key, min) => {
      if (!vec || Math.hypot(vec.x, vec.y) <= min) { V[key] = null; return 0; }
      const a = Math.atan2(vec.y, vec.x), last = V[key]; V[key] = a; if (last == null) return 0;
      let d = a - last; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return Math.abs(d) > 2 ? 0 : d * V.dir;
    };
    const a = turn(v.want, 'lw', 0.5), b = turn(v.face, 'lf', 0.5);
    let best = Math.max(a, b); if (best <= 0) best = Math.min(a, b) * 0.5;
    V.tok = Math.min(3.2, V.tok + 16 * dt);
    if (best > 0) { const g = Math.min(best, V.tok); V.tok -= g; V.prog += g; } else if (best < 0) V.prog = Math.max(0, V.prog + best); else V.prog = Math.max(0, V.prog - dt);
  }
  function updVortex(G, f, dt) {
    const E = f.road.E, V = E.vortex; if (!V) return;
    V.t += dt; V.spin += dt * (5 + 14 * Math.min(1, V.prog / (P0.vTurns * TAU)));
    const v = V.victim;
    if (v) {
      if (!v.alive || v.whirl !== V) { if (v.whirl === V) v.whirl = null; V.victim = null; }
      else {
        v.x = V.x; v.y = V.y; v.vx = v.vy = v.kx = v.ky = 0; v.dash = null; v.st.stun = Math.max(v.st.stun || 0, 0.12); v.st.silence = Math.max(v.st.silence || 0, 0.12); v.bombCd = Math.max(v.bombCd || 0, 0.2);
        V.tk -= dt; if (V.tk <= 0) { V.tk = P0.vTick; hurt(G, v, P0.dmg * P0.vTickMul, f, {}); }
        if (v.alive) {
          if (v.kind === 'player' && !v.thrall) { spinInput(V, v, dt); if (V.prog >= P0.vTurns * TAU) eject(G, f, V); }
          else if (V.t > P0.vBot) eject(G, f, V);
        }
      }
    }
    const end = v || V.caught ? P0.vDur : 1.3; if (v) V.caught = true;
    if (V.t >= end) { release(E); E.vortex = null; }
  }

  // ---------- 3. phalènes ardentes ----------
  function spawnMoth(G, f, i) {
    const R = f.road, m = { x: f.x + R.fx * 36, y: f.y + R.fy * 36, z: 112, vx: R.fx * 60, vy: R.fy * 60, chase: null, t: 0, tc: 0, a: Math.atan2(R.fy, R.fx) + (i - 3) * 0.9, rad: 82 + (i * 37) % 52, hgt: 40 + (i * 23) % 46, seed: i * 2.3 + 0.7, sp: 1.15 + (i % 3) * 0.3, trail: [] };
    m.prox = proxy(G, 'feu_moth', f, 17); m.prox.road.moth = m; R.E.moths.push(m);
  }
  function killMoth(G, E, m, ground) {
    m.dead = true; if (m.prox) { drop(G, m.prox); m.prox = null; }
    G.fx('burst', m.x, m.y - m.z, { col: '#fff1dc', n: 14, life: 0.45 }); G.fx('ring', m.x, m.y - m.z, { r: 44, col: '#ffffff', life: 0.3, w: 4 }); snd('boom', 0.18);
    if (ground) E.fires.push({ x: m.x, y: m.y, t: 0, seed: Math.floor(m.seed * 9) });
  }
  function updMoths(G, f, dt) {
    const E = f.road.E, L = E.moths, ps = players(G);
    if (L.some(m => !m.chase && m.t > 0.5)) {                                      // un joueur entre dans le rayon : toutes les phalènes en orbite le chassent
      let tg = null, bd = P0.mDet; for (const p of ps) { const d = dist(f, p); if (d < bd && !(p.st.invis > 0 && d > 80) && !p.whirl) { tg = p; bd = d; } }
      if (tg) { for (const m of L) if (!m.chase) { m.chase = tg; m.tc = 0; m.ang = Math.atan2(tg.y - m.y, tg.x - m.x) + Math.sin(m.seed * 5) * 1.1; } snd('el_hcharge', 0.4); }
    }
    for (const m of L) {
      if (m.dead) continue; m.t += dt;
      const ox = m.x, oy = m.y;
      if (!m.chase) {
        m.a += dt * m.sp; const k = Math.min(1, dt * 3);
        m.x += (f.x + Math.cos(m.a) * m.rad - m.x) * k; m.y += (f.y + Math.sin(m.a) * m.rad * 0.7 - m.y) * k; m.z += (m.hgt + Math.sin(m.t * 3 + m.seed) * 10 - m.z) * k;
      } else {
        m.tc += dt; let p = m.chase;
        if (!p.alive || p.whirl) { p = null; let bd = 1e9; for (const q of ps) { const d = dist(m, q); if (q.alive && !q.whirl && d < bd) { p = q; bd = d; } } m.chase = p || m.chase; }
        if (p) { let d = Math.atan2(p.y - m.y, p.x - m.x) - m.ang; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; m.ang += clamp(d, -P0.mTurn * dt, P0.mTurn * dt); }
        m.x += Math.cos(m.ang) * P0.mSpeed * dt; m.y += Math.sin(m.ang) * P0.mSpeed * dt; m.z += (30 - m.z) * Math.min(1, dt * 2.5);
        if (p && !p.st.jump && dist(m, p) < p.r + 14) { hurt(G, p, P0.dmg * P0.mMul, f, { kb: { x: Math.cos(m.ang), y: Math.sin(m.ang), f: 160 } }); killMoth(G, E, m, false); continue; }
        if (m.tc > P0.mChase || G.world.solidAt(m.x, m.y)) { killMoth(G, E, m, true); continue; }
      }
      m.vx = (m.x - ox) / (dt || 1); m.vy = (m.y - oy) / (dt || 1);
      m.trail.unshift([m.x, m.y - m.z]); if (m.trail.length > 9) m.trail.pop();
      if (m.prox) { const p = m.prox; p.x = m.x; p.y = m.y - m.z; p.vx = p.vy = p.kx = p.ky = 0; }
    }
    E.moths = L.filter(m => !m.dead);
    for (let i = E.fires.length - 1; i >= 0; i--) {
      const q = E.fires[i]; q.t += dt; if (q.t > P0.mFire) { E.fires.splice(i, 1); continue; }
      for (const p of ps) if (dist(q, p) < P0.mFireR + p.r * 0.4 && !(G.t - E.tick[p.id] < 0.4)) { E.tick[p.id] = G.t; hurt(G, p, P0.dmg * P0.mFireMul, f, {}); }
    }
  }

  // ---------- intelligence ----------
  function choose(G, f, tg, d) {
    const R = f.road, E = R.E, los = G.world.los(f.x, f.y, tg.x, tg.y), busy = !!E.vortex, hunt = E.moths.some(m => m.chase);
    const two = R.hist.length > 1 && R.hist[0] === R.hist[1] ? R.hist[0] : null, ok = [];
    if (cdReady(f, 'c1') && d < 800 && los && !busy && !hunt) ok.push('c1');
    if (cdReady(f, 'c2') && d < 600 && los && !busy && !hunt && !tg.st.jump) ok.push('c2');
    if (cdReady(f, 'c3') && d < 700 && !busy && !E.moths.length) ok.push('c3');
    const list = ok.filter(k => k !== two); if (!list.length) return;
    const k = list.indexOf('c1') >= 0 ? 'c1' : list[(Math.random() * list.length) | 0];
    R.hist = [k, R.hist[0]]; stop(f);
    if (k === 'c1') { go(f, 'c1d', P0.w1Draw); R.gap = wallGap(); snd('el_metal', 0.35); }
    else if (k === 'c2') { go(f, 'c2w', P0.c2Cast); snd('el_hcharge', 0.4); }
    else { go(f, 'c3s', P0.c3Spit); R.mSpawned = 0; snd('el_hcharge', 0.3); }
  }
  AI.cendrar = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world; f.hover = true;
    if (!R.E) { bake(); R.E = fresh(); R.hist = []; R.cd.c3 = 1.5; R.cd.c2 = 5; R.cd.c1 = 9; R.gcd = 0; R.wph = 0; R.fx = 0; R.fy = 1; R.px = f.x; R.py = f.y; const L = G.road.cnd || (G.road.cnd = []); L.push(f); }
    if (R.wHp == null) R.wHp = R.wMax = f.maxhp * P.wRatio;
    const E = R.E; E.tel = null;
    FEU.bake(2);
    // la marche suit la distance réellement parcourue (les pieds ne glissent pas)
    const mx = f.x - R.px, my = f.y - R.py, md = Math.hypot(mx, my); R.px = f.x; R.py = f.y;
    if (md < 60) R.wph += md / (118 * f.scale) * ((mx * R.fx + my * R.fy) < -0.3 * md ? -1 : 1);
    updWalls(G, f, dt); updVortex(G, f, dt); updMoths(G, f, dt);
    for (let i = E.rings.length - 1; i >= 0; i--) { E.rings[i].t += dt; if (E.rings[i].t > E.rings[i].life) E.rings.splice(i, 1); }
    if (R.st === 'fall') {
      stop(f); R.tm -= dt; f.st.invuln = Math.max(f.st.invuln || 0, 0.3); weaponTargets(G, f);
      if (R.tm <= 0) { setSt(f, 'idle'); R.sd = 0; f.hp = Math.round(f.maxhp * P.revHp); f.st.invuln = 1.2; R.cd.c1 = P.revC1; R.gcd = 0.8; G.fx('ring', f.x, f.y, { r: 190, col: '#ffffff', life: 0.6, w: 9 }); snd('ab_fire', 0.8); }
      return;
    }
    R.gcd -= dt;
    const st = R.st, d = tg ? dist(f, tg) : 1e9, ux = tg ? (tg.x - f.x) / (d || 1) : R.fx, uy = tg ? (tg.y - f.y) / (d || 1) : R.fy;
    const u = R.sd > 0 ? 1 - R.tm / R.sd : 0;
    const aim = () => { if (tg) { face(f, tg); R.fx = ux; R.fy = uy; } };
    if (st !== 'idle') { stop(f); R.tm -= dt; }
    if (st === 'idle') {
      R.sd = 0; if (!tg) { stop(f); weaponTargets(G, f); return; }
      aim(); f.speed = P.speed; f.hover = false;
      if (d > 330) steer(G, f, tg.x, tg.y, dt, 300);
      else if (d < 140 && !W.solidAt(f.x - ux * 60, f.y - uy * 60) && !W.isWaterAt(f.x - ux * 60, f.y - uy * 60)) { f.want.x = -ux; f.want.y = -uy; }
      else stop(f);
      f.hover = true;
      if (R.gcd <= 0) choose(G, f, tg, d);
    }
    else if (st === 'c1d') { aim(); if (R.tm <= 0) { go(f, 'c1o', P.w1Open); R.clk = 0; snd('ab_wind', 0.5); } }
    else if (st === 'c1o') {
      if (u < 0.65) aim();
      const n = Math.floor(clamp((u - 0.42) / 0.54, 0, 1) * 8); if (n > R.clk) { R.clk = n; snd('el_metal', 0.22); G.shake(2); }
      E.tel = { x: f.x + R.fx * 60, y: f.y + R.fy * 60, dx: R.fx, dy: R.fy, gap: R.gap, a: clamp(u * 3, 0, 1) };
      if (R.tm <= 0) { go(f, 'c1s', P.w1Sweep); R.walled = false; }
    }
    else if (st === 'c1s') {
      if (!R.walled) E.tel = { x: f.x + R.fx * 60, y: f.y + R.fy * 60, dx: R.fx, dy: R.fy, gap: R.gap, a: 1 };
      if (!R.walled && u >= 0.55) { R.walled = true; launchWall(G, f); }
      if (R.tm <= 0) go(f, 'c1h', P.w1Hold);
    }
    else if (st === 'c1h') { if (R.tm <= 0) go(f, 'c1r', P.w1Stow); }
    else if (st === 'c1r') { if (R.tm <= 0) { setSt(f, 'idle'); R.sd = 0; R.cd.c1 = P.w1Cd; R.gcd = 0.8; } }
    else if (st === 'c2w') {
      aim(); if (R.tm <= 0) { if (tg) { E.trace = { x: tg.x, y: tg.y, u: 0, dir: Math.random() < 0.5 ? 1 : -1 }; snd('el_zap', 0.3); go(f, 'c2h', P.c2Trace + P.c2Hold); } else { setSt(f, 'idle'); R.sd = 0; } }
    }
    else if (st === 'c2h') {
      const x = R.sd - R.tm; if (E.trace) { E.trace.u = clamp(x / P.c2Trace, 0, 1); if (x >= P.c2Trace) erupt(G, f); }
      if (R.tm <= 0) go(f, 'c2k', P.vDur);
    }
    else if (st === 'c2k') {                                                    // il garde la posture, tourné vers la tornade, tant qu'elle dure
      const V = E.vortex; if (V) { const l = Math.hypot(V.x - f.x, V.y - f.y) || 1; R.fx = (V.x - f.x) / l; R.fy = (V.y - f.y) / l; }
      if (!V || R.tm <= 0) go(f, 'c2r', 0.35);
    }
    else if (st === 'c2r') { if (R.tm <= 0) { setSt(f, 'idle'); R.sd = 0; R.cd.c2 = P.c2Cd; R.gcd = 0.6; } }
    else if (st === 'c3s') {
      if (u < 0.45) aim();
      const want = clamp(Math.floor((R.sd - R.tm - R.sd * 0.45) / 0.07) + 1, 0, P.mN);
      while (R.mSpawned < want) { if (!R.mSpawned) { snd('ab_fire', 0.7); G.shake(4); } spawnMoth(G, f, R.mSpawned++); }
      if (R.tm <= 0) { setSt(f, 'idle'); R.sd = 0; R.cd.c3 = P.c3Cd; R.gcd = 0.8; }
    }
    weaponTargets(G, f);
  };

  // ---------- coups reçus ----------
  const prevSF = WB.shieldFilter;
  WB.shieldFilter = function (t, amt, src, ab, opt) {
    const G = WB.G, R = t && t.road;
    if (G && R && R.cls === 'feu_ame' && R.owner.road.cls === 'cendrar') { if (src && src.team === 0) hitSoul(G, R.owner, t, amt, src, ab); return 0; }
    if (G && R && R.cls === 'feu_moth') { const m = R.moth, E = R.owner.road.E; if (src && src.team === 0 && m && !m.dead && E) { killMoth(G, E, m, false); E.moths = E.moths.filter(x => !x.dead); } return 0; }
    if (G && R && R.cls === 'cendrar' && t.alive && !R.wBroken) {
      const real = t.res ? Math.min(amt * t.res.damageTaken, t.maxhp * t.res.hitCap) : amt;
      if (real >= t.hp) { t.hp = 1; fall(t); return 0; }                          // le général tombe, mais son âme le retient
    }
    return prevSF ? prevSF(t, amt, src, ab, opt) : amt;
  };
  const prevDraw = WB.roadDrawFoe;
  WB.roadDrawFoe = function (ctx, f, G, time) { if (f.road.cls !== 'feu_ame' && f.road.cls !== 'feu_moth') prevDraw(ctx, f, G, time); };

  // ---------- dessin au sol ----------
  const list = G => (G.road && G.road.cnd) || [];
  function drawTel(c, T, time) {
    const L = P0.wallRange, W = P0.wallW, g0 = T.gap - P0.gapW / 2, g1 = T.gap + P0.gapW / 2;
    c.save(); c.translate(T.x, T.y); c.rotate(Math.atan2(T.dy, T.dx)); c.globalAlpha *= T.a;
    for (const [a, b] of [[-W / 2, g0], [g1, W / 2]]) {
      if (b - a < 4) continue;
      c.fillStyle = 'rgba(48,36,46,.30)'; c.fillRect(0, a, L, b - a); c.fillStyle = 'rgba(255,244,230,.14)'; c.fillRect(0, a, L, b - a);
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.setLineDash([18, 12]); c.lineDashOffset = -time * 60; c.strokeRect(0, a, L, b - a); c.setLineDash([]);
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 4;
      for (let x = 60 + (time * 140) % 110; x < L - 20; x += 110) for (let y = a + 40; y < b - 10; y += 90) { c.beginPath(); c.moveTo(x - 14, y - 16); c.lineTo(x, y); c.lineTo(x - 14, y + 16); c.stroke(); }
    }
    c.restore();
  }
  function drawGround(c, G, f, time) {
    const E = f.road.E; if (!E) return;
    if (E.tel) drawTel(c, E.tel, time);
    for (const w of E.walls) {                                                    // trace de cendre derrière le mur
      const a = 1 - w.fade * 2, ang = Math.atan2(w.dy, w.dx);
      c.save(); c.translate(w.x, w.y); c.rotate(ang);
      for (const k of w.cols) { const end = Math.min(w.s, k.end); for (let s = Math.max(0, end - 260); s < end; s += 34) scorch(c, s, k.l + Math.sin(k.seed + s) * 8, 30, 20, 0.6 * a * (1 - (end - s) / 260)); }
      c.restore();
    }
    for (const q of E.fires) {
      const a = Math.min(1, (P0.mFire - q.t) * 1.5), R = P0.mFireR;
      scorch(c, q.x, q.y, R * 1.5, R, a);
      c.save(); c.globalAlpha = 0.6 * a; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, R, R * 0.62, 0, 0, TAU); c.stroke(); c.restore();
    }
    const T = E.trace;
    if (T) {                                                                      // le cercle part d'un point et se referme d'un coup
      const a0 = -Math.PI / 2, a1 = a0 + T.dir * TAU * T.u, R = P0.vR;
      c.save(); c.translate(T.x, T.y + 14); c.lineCap = 'round';
      for (const [w, col] of [[14, 'rgba(150,160,230,.4)'], [7, 'rgba(255,230,200,.85)'], [3.4, '#ffffff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, R, a0, a1, T.dir < 0); c.stroke(); }
      halo(c, Math.cos(a1) * R, Math.sin(a1) * R, 26, 0.95); c.restore();
    }
    const V = E.vortex;
    if (V) {
      const a = V.t > P0.vDur - 0.4 ? clamp((P0.vDur - V.t) / 0.4, 0, 1) : (!V.caught && V.t > 0.9 ? clamp((1.3 - V.t) / 0.4, 0, 1) : 1), R = P0.vR;
      c.save(); c.globalAlpha = a; c.translate(V.x, V.y + 14); scorch(c, 0, 0, R * 1.35, R * 0.9, 1);
      c.strokeStyle = '#ffffff'; c.lineWidth = 3.5; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
      // chevrons qui tournent : ils montrent le sens dans lequel tourner pour sortir
      for (let i = 0; i < 6; i++) {
        const an = V.dir * time * 4 + i * TAU / 6, rr = R + 16;
        c.save(); c.translate(Math.cos(an) * rr, Math.sin(an) * rr); c.rotate(an + V.dir * Math.PI / 2);
        c.strokeStyle = 'rgba(40,30,44,.8)'; c.lineWidth = 7; c.beginPath(); c.moveTo(-7, -8); c.lineTo(5, 0); c.lineTo(-7, 8); c.stroke();
        c.strokeStyle = '#ffffff'; c.lineWidth = 3.4; c.stroke(); c.restore();
      }
      if (V.victim && V.victim === G.player && V.prog > 0.05) {
        const k = Math.min(1, V.prog / (P0.vTurns * TAU)), a0 = -Math.PI / 2;
        c.strokeStyle = '#ffd86a'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, R + 30, a0, a0 + V.dir * TAU * k, V.dir < 0); c.stroke();
      }
      c.restore();
    }
    if (E.moths.some(m => !m.chase)) {                                            // rayon de détection des phalènes
      c.save(); c.translate(f.x, f.y); c.strokeStyle = 'rgba(40,28,40,.45)'; c.lineWidth = 5; c.setLineDash([10, 14]); c.lineDashOffset = -time * 26; c.beginPath(); c.arc(0, 0, P0.mDet, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,236,214,.9)'; c.lineWidth = 2.2; c.stroke(); c.restore();
    }
    for (const m of E.moths) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(m.x, m.y + 14, 10, 4, 0, 0, TAU); c.fill(); }
  }
  const prevTrails = WB.drawTrails;
  WB.drawTrails = function (ctx, G, time) {
    if (prevTrails) prevTrails(ctx, G, time);
    for (const f of list(G)) if (f.alive) drawGround(ctx, G, f, time);
  };

  // ---------- éléments debout : rangés par profondeur avec les combattants ----------
  function drawTornado(c, G, V, time) {
    const grow = ease(V.t / 0.22), fade = V.t > P0.vDur - 0.4 ? clamp((P0.vDur - V.t) / 0.4, 0, 1) : (!V.caught && V.t > 0.9 ? clamp((1.3 - V.t) / 0.4, 0, 1) : 1);
    if (fade <= 0 || grow <= 0) return;
    const x = V.x, y = V.y + 14, K = FEU.CS, fr = FEU.column(time * 1.5), sx = (0.55 + 0.45 * grow) * (1 + 0.025 * Math.sin(time * 11)), sy = (0.2 + 0.8 * grow) * (0.7 + 0.3 * fade);
    // la colonne est dessinée tournant dans le sens 1 ; on la retourne pour l'autre sens
    const col = k => { c.save(); c.translate(x, y + 26); c.scale(sx * V.dir, sy); c.drawImage(fr[k], -FEU.CW / 2 * K, -FEU.CB * K, FEU.CW * K, FEU.CH * K); c.restore(); };
    c.save(); c.globalAlpha = fade;
    col(0); col(1);
    halo(c, x, y - 110 * grow, 120 * grow, 0.2 * fade);
    if (V.victim) {                                                               // on ne voit plus le joueur : seule son ombre tourne
      const k = Math.cos(V.spin), wx = 0.4 + 0.6 * Math.abs(k), sx = x + Math.sin(V.spin) * 9, sy = y - 88 * grow - Math.sin(time * 5) * 7;
      const sh = c.createRadialGradient(sx, sy, 4, sx, sy, 46); sh.addColorStop(0, 'rgba(34,22,44,.82)'); sh.addColorStop(1, 'rgba(34,22,44,0)'); c.fillStyle = sh; c.beginPath(); c.arc(sx, sy, 46, 0, TAU); c.fill();
      c.save(); c.translate(sx, sy); c.scale(1.35, 1.35); c.rotate(Math.sin(V.spin * 0.5) * 0.3); c.fillStyle = '#0d0612';
      c.beginPath(); c.arc(0, -2, 13 + 6 * wx, 0, TAU); c.fill();
      for (const i of [-1, 1]) { const hx = i * 30 * k, hy = 1 + i * Math.sin(V.spin) * 11; c.beginPath(); c.arc(hx, hy, 8, 0, TAU); c.fill(); c.beginPath(); c.ellipse(i * 13 * k, 23 - i * Math.sin(V.spin) * 3, 10, 7, i * 0.3, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(255,240,225,.6)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -2, 15 + 6 * wx, 0, TAU); c.stroke();
      c.restore();
    }
    c.restore();
  }
  function drawMoth(c, m, time) {
    const open = ease(m.t / 0.4), flap = open * (0.62 + 0.38 * Math.cos(time * 24 + m.seed * 3)), x = m.x, y = m.y - m.z;
    const head = clamp((m.vx || 0) / 260, -1, 1) * 0.55 + Math.sin(time * 3 + m.seed) * 0.12;
    for (let i = 1; i < m.trail.length; i++) { const p = m.trail[i], k = 1 - i / m.trail.length; c.fillStyle = i % 2 ? 'rgba(70,58,72,' + 0.5 * k + ')' : 'rgba(255,236,210,' + 0.85 * k + ')'; c.beginPath(); c.arc(p[0] + Math.sin(i * 2 + m.seed) * 3, p[1] + i * 1.3, 1 + 2.2 * k, 0, TAU); c.fill(); }
    halo(c, x, y, 30, 0.35);
    flame(c, x, y + 4, 26, 9, time, Math.floor(m.seed), 0.85);
    c.save(); c.translate(x, y); c.rotate(head); c.lineJoin = 'round'; c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.save(); c.scale(s * (0.25 + 0.75 * flap), 1);
      const wing = (path, fill) => { c.beginPath(); path(); c.closePath(); c.strokeStyle = 'rgba(38,28,42,.85)'; c.lineWidth = 3.2; c.stroke(); c.fillStyle = fill; c.fill(); c.strokeStyle = '#e8cf98'; c.lineWidth = 1.3; c.stroke(); };
      wing(() => { c.moveTo(1, 1); c.bezierCurveTo(11, 1, 19, 9, 14, 16); c.bezierCurveTo(9, 21, 3, 13, 1, 6); }, 'rgba(226,218,234,.9)');
      wing(() => { c.moveTo(2, -4); c.bezierCurveTo(8, -21, 24, -24, 25, -13); c.bezierCurveTo(25, -3, 15, 1, 2, 0); }, 'rgba(255,250,242,.93)');
      c.strokeStyle = 'rgba(150,132,160,.7)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(2, -3); c.quadraticCurveTo(12, -12, 22, -16); c.moveTo(3, -2); c.quadraticCurveTo(13, -6, 23, -8); c.moveTo(2, 3); c.quadraticCurveTo(8, 8, 12, 14); c.stroke();
      c.fillStyle = '#8b8290'; c.beginPath(); c.arc(16, -12, 3.8, 0, TAU); c.fill(); c.fillStyle = '#231a28'; c.beginPath(); c.arc(16, -12, 1.7, 0, TAU); c.fill();
      c.restore();
    }
    c.fillStyle = '#4a3c4c'; c.strokeStyle = '#1d1420'; c.lineWidth = 0.8;
    for (const [cy, rx, ry] of [[9, 2.7, 3], [4.6, 3.1, 3.2], [-0.5, 3.4, 4.6], [-6.6, 3.2, 3.1]]) { c.beginPath(); c.ellipse(0, cy, rx, ry, 0, 0, TAU); c.fill(); c.stroke(); }
    c.fillStyle = '#fff1d8'; c.beginPath(); c.arc(0, 13.2, 2.6, 0, TAU); c.fill(); halo(c, 0, 13.2, 9, 0.9);
    c.fillStyle = '#120a14'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 2.2, -7.6, 1.5, 0, TAU); c.fill(); }
    c.strokeStyle = '#2a1f2e'; c.lineWidth = 1.1;
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 1.4, -9); c.quadraticCurveTo(s * 3, -21, s * 10, -23); c.stroke();
      for (const k of [0.35, 0.55, 0.75]) { const ax = s * (1.4 + k * k * 8.6), ay = -9 - 14 * k * (2 - k); c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + s * 3, ay + 1); c.stroke(); }
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(s * 10, -23, 1.5, 0, TAU); c.fill();
    }
    c.restore();
  }
  WB.roadYList = function (items, G, time) {
    for (const f of list(G)) {
      const R = f.road, E = f.alive && R.E; if (!E) continue;
      for (const w of E.walls) {
        const a = 1 - w.fade * 2, up = 0.4 + 0.6 * ease(w.s / 110), wd = 0.35 + 0.65 * ease(w.s / 110);   // il naît déjà dressé, jamais en bandes plates
        for (const k of w.cols) {
          if (!k.alive) continue;
          const x = w.x + w.dx * w.s - w.dy * k.l, y = w.y + w.dy * w.s + w.dx * k.l;
          items.push({ y: y + 6, draw: c => {
            const h = (118 + 36 * Math.sin(k.seed * 1.7 + time * 6)) * up;
            flame(c, x - w.dx * 16, y - w.dy * 16 + 12, h * 0.62, 40 * wd, time + 0.4, k.seed + 1, 0.8 * a);
            flame(c, x, y + 16, h, 50 * wd, time, k.seed, 0.97 * a, -w.dx * 0.28);
            flame(c, x + Math.sin(k.seed) * 14, y + 20, h * 0.42, 28 * wd, time, k.seed + 2, a);
            const q = (time * 1.3 + k.seed * 0.173) % 1; c.fillStyle = 'rgba(96,84,100,' + 0.7 * (1 - q) * a + ')'; c.beginPath(); c.arc(x + Math.sin(k.seed + time * 3) * 18, y - h * 0.7 - q * 56, 2 + 3 * q, 0, TAU); c.fill();
          } });
        }
      }
      for (const q of E.fires) items.push({ y: q.y + 8, draw: c => { const a = Math.min(1, (P0.mFire - q.t) * 1.5), up = ease(q.t * 5); for (let i = 0; i < 5; i++) { const an = i * TAU / 5 + q.seed; flame(c, q.x + Math.cos(an) * 20, q.y + Math.sin(an) * 11 + 8, (48 + 12 * Math.sin(time * 7 + i)) * up, 23, time, i + q.seed, 0.92 * a); } flame(c, q.x, q.y + 10, 84 * up, 36, time, q.seed, a); } });
      // flammes au sol autour de lui : elles tournent pendant le tour, jaillissent au grand coup et au crachat
      const act = actOf(R);
      if (act && act.n === 'open' && act.u < 0.5) {
        const a = clamp((0.5 - act.u) * 6, 0, 1) * clamp(act.u * 12, 0, 1);
        for (let i = 0; i < 9; i++) { const an = i * TAU / 9 + act.u * 18, x = f.x + Math.cos(an) * 56, y = f.y + 16 + Math.sin(an) * 24; items.push({ y: y - 6, draw: c => flame(c, x, y, 48 + 14 * Math.sin(i * 3 + time * 8), 20, time, i, a, -Math.sin(an) * 0.5) }); }
      }
      for (const r of E.rings) { const u = r.t / r.life, rad = 36 + r.r * ease(u); for (let i = 0; i < 14; i++) { const an = i * TAU / 14, x = r.x + Math.cos(an) * rad, y = r.y + Math.sin(an) * rad * 0.45; items.push({ y: y - 6, draw: c => flame(c, x, y, 62 * (1 - u), 24, time, i, 1 - u * u, Math.cos(an) * 0.5) }); } }
      if (act && act.n === 'spit' && act.u > 0.42 && act.u < 0.84) {
        const k = clamp((act.u - 0.42) * 8, 0, 1) * clamp((0.84 - act.u) * 6, 0, 1), mouth = { x: f.x + R.fx * 34, y: f.y - 100 + R.fy * 26 }, ang = Math.atan2(R.fy, R.fx) + Math.PI / 2;
        items.push({ y: f.y + (R.fy >= -0.2 ? 3 : -3), draw: c => { halo(c, mouth.x, mouth.y, 54 * k, 0.8); for (let i = 0; i < 5; i++) flame(c, mouth.x, mouth.y, (70 + 24 * (2 - Math.abs(i - 2))) * k, 26, time, i, k, ang + (i - 2) * 0.34); } });
      }
      // braises qui filent de sa main vers le cercle en train de se dessiner
      const T = E.trace;
      if (T) items.push({ y: 1e9, draw: c => { const hx = f.x + R.fx * 46, hy = f.y - 62; for (let i = 0; i < 18; i++) { const u = (i / 18 + time * 2.4) % 1; if (u > T.u * 1.6) continue; const x = lerp(hx, T.x, u), y = lerp(hy, T.y + 10, u) - Math.sin(u * Math.PI) * 34 + Math.sin(i * 5 + time * 12) * 6; halo(c, x, y, 10, 0.9); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); } } });
      const V = E.vortex; if (V) items.push({ y: V.y + 16, draw: c => drawTornado(c, G, V, time) });
      for (const m of E.moths) items.push({ y: m.y + 1, draw: c => drawMoth(c, m, time) });
    }
  };

  // ---------- ménage à chaque image ----------
  const prevHands = WB.drawHands;
  WB.drawHands = function (ctx, G, time) {
    if (prevHands) prevHands(ctx, G, time);
    const L = list(G);
    for (let i = L.length - 1; i >= 0; i--) {
      const f = L[i];
      if (!f.alive) { cleanup(G, f); L.splice(i, 1); }                            // il est mort : plus de mur, de tornade ni de phalènes
      else if (G.road.freeze && f.road.E) release(f.road.E);                       // une scène commence : le joueur pris est relâché
    }
  };

  // ---------- barres de vie ----------
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || R.cin || R.scn) return;
    const s = R.foes.find(o => o.alive && o.road.cls === 'cendrar' && o.road.st !== 'spawn'); if (!s) return; const T = WB.ui.text;
    const bw = Math.max(180, Math.min(420, W - 600)), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    // en haut sa vie (rouge pour tous les généraux), en dessous la vie de son âme à la couleur de sa flamme, sans libellé
    const soul = s.road.wMax ? Math.max(0, s.road.wHp / s.road.wMax) : 1, layer = (ly, h, v, c0, c1, back) => { ctx.fillStyle = back; ctx.fillRect(x, ly, bw, h); const g = ctx.createLinearGradient(0, ly, 0, ly + h); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fillRect(x, ly, bw * v, h); };
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(x - 3, y - 3, bw + 6, 30);
    layer(y, 14, r, '#ff5c4c', '#a80c10', '#2a0608'); layer(y + 16, 8, soul, '#ffffff', '#d8d0c4', '#2a2622');
    ctx.strokeStyle = '#ffe9d0'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 30); ctx.restore();
    T('CENDRAR', W / 2, y + 46, 13, '#fff1e2', 'center', 3);
  };
})(window.WB);
