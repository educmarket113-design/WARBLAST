'use strict';
// Capacités exclusives (épisode de l'électricité) : Destructeur de Foudre (3) et Souverain de l'Orage (5).
// Chaque capacité a 5 charges, sa recharge propre, et un cycle de 5 utilisations :
//  - après chaque utilisation la charge se recharge pendant une pause, individuellement ;
//  - si les 5 charges sont dépensées, la capacité reste bloquée jusqu'à la recharge des 5 ;
//  - les effets déjà posés restent tant qu'ils durent, même si la capacité est réutilisée dans le cycle ;
//  - à la première utilisation d'un nouveau cycle, les effets du cycle précédent disparaissent.
window.WB = window.WB || {};
(function (WB) {
  const PI2 = Math.PI * 2, MAXC = 5;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // paramètres modifiables : rech = secondes par charge, dmg = dégâts de base (avant dmgMul du personnage)
  const DEF = {
    griffes: { name: 'Griffes électriques', col: '#9fe8ff', rech: 2.4, tier: 'mini', dmg: 20 },
    prison: { name: 'Prison de foudre', col: '#c9a8ff', rech: 6.5, tier: 'mini', dmg: 12 },
    charge: { name: 'Charge du tonnerre', col: '#ffe27a', rech: 5.2, tier: 'mini', dmg: 34 },
    jugement: { name: 'Jugement céleste', col: '#fff3a0', rech: 6.5, tier: 'boss', dmg: 52 },
    fouet: { name: 'Fouet électrique', col: '#8ad0ff', rech: 3.6, tier: 'boss', dmg: 40 },
    orbes: { name: 'Orbes de tempête', col: '#b9a0ff', rech: 6.5, tier: 'boss', dmg: 36 },
    absorption: { name: "Absorption de l'énergie", col: '#7affc8', rech: 8, tier: 'boss', dmg: 0 },
    cataclysme: { name: 'Cataclysme électrique', col: '#ffffff', rech: 16, tier: 'boss', dmg: 48 }
  };
  WB.EXCL = DEF; WB.EXK = {}; WB.EXGLYPH = {}; WB.EXUP = []; WB.EXDRAW = [];
  WB.exName = id => DEF[id] ? DEF[id].name : id;

  function snd(n, v) { try { if (WB.snd && WB.snd.play) WB.snd.play(n, v == null ? 0.6 : v); } catch (e) { /* audio absent */ } }
  function foes(f) { const R = f && f.special ? Math.max(900, f.specialAuraRange || 520) : Infinity; return WB.G.F.filter(t => t.alive && t.team !== f.team && !(t.st.jump || t.ghost) && (!f.special || Math.hypot(t.x - f.x, t.y - f.y) <= R + t.r)); }
  function nearestFoe(f, maxD) { let b = null, bd = maxD || 1e9; for (const t of foes(f)) { if (t.noAim) continue; const d = dist(f, t); if (d < bd) { bd = d; b = t; } } return b; }
  function hit(f, t, amt, fx, knock, dx, dy) {
    if (!t.alive) return false; const G = WB.G;
    G.damage(t, amt * (fx && fx.mul || 1), f, (fx && (fx.ab || fx.id)) || 'bolt');
    if (knock && t.alive) G.knock(t, dx, dy, knock);
    G.fx('burst', t.x, t.y, { col: '#bfeaff', n: 7, life: 0.35 }); return true;
  }

  // ---------- état d'un combattant ----------
  WB.exInit = function (f, ids) {
    f.excl = { abs: ids.map(id => ({ id: id, n: id === 'armure' ? 1 : MAXC, rech: [], lock: false, gap: 0, uses: 0, cycle: 1, fresh: false })), busy: 0, boost: 0 };
  };
  WB.exRestore = function (f) { if (!f.excl) return; for (const a of f.excl.abs) { a.n = a.id === 'armure' ? 1 : MAXC; a.rech = []; a.lock = false; a.gap = 0; a.uses = 0; a.waitArmorBreak = false; } f.excl.busy = 0; f.excl.boost = 0; };
  function clearFx(f, id) { const G = WB.G; if (!G.exfx) return; G.exfx = G.exfx.filter(e => !(e.owner === f && e.ab === id && e.keep)); }

  WB.exCanCast = function (f, i) {
    const G = WB.G, ex = f.excl; if (!ex || !f.alive || !G.started || G.over) return false;
    const a = ex.abs[i]; if (!a) return false;
    if (a.id === 'armure' && f.exArmor) return false;
    if (f.st.frozen > 0 || f.st.silence > 0 || f.st.stun > 0 || f.st.jump || f.ghost || f.swallowed) return false;
    return !(a.lock || a.n <= 0 || a.gap > 0 || ex.busy > 0);
  };
  WB.exCast = function (f, i, aim) {
    if (!WB.exCanCast(f, i)) { if (f === WB.G.player) snd('hit', 0.3); return false; }
    const ex = f.excl, a = ex.abs[i], G = WB.G; G.exfx = G.exfx || [];
    if (a.id !== 'armure' && (a.fresh || a.uses >= MAXC)) { clearFx(f, a.id); a.uses = 0; a.cycle++; a.fresh = false; }   // nouveau cycle : les anciens effets disparaissent
    const mul = 1 + ex.boost; ex.boost = 0;
    const ctx = { mul: mul, cyc: a.cycle, use: a.uses };
    aim = f.special ? WB.exAim(f) : (aim || WB.exAim(f));
    DEFS_CAST[a.id](f, aim, ctx);
    a.uses++; a.n--; a.gap = 0.35;
    if (a.id === 'armure') { a.lock = true; a.waitArmorBreak = true; a.rech = []; }
    else { const T = DEF[a.id].rech * (f.kind === 'boss' ? 1.7 : 1) * (WB.specLevelRech ? WB.specLevelRech(f.level) : 1); a.rech.push({ t: T, T: T }); if (a.n <= 0) a.lock = true; }
    f.castT = 0.4; f.aimLast = { x: aim.x, y: aim.y }; return true;
  };
  WB.exAim = function (f, range) {
    const I = WB.input, autoRange = range || (f.special ? Math.max(900, f.specialAuraRange || 520) : 520);
    const t = nearestFoe(f, autoRange);
    // Un personnage particulier verrouille automatiquement la cible la plus proche dans son grand rayon.
    if (f.special && t) { const d = dist(f, t) || 1; return { x: (t.x - f.x) / d, y: (t.y - f.y) / d, tx: t.x, ty: t.y, target: t, auto: true }; }
    if (I && I.aim && I.aim.active && I.aim.m > 0.08) return { x: I.aim.x, y: I.aim.y, tx: f.x + I.aim.x * 320, ty: f.y + I.aim.y * 320, target: t };
    if (t) { const d = dist(f, t) || 1; return { x: (t.x - f.x) / d, y: (t.y - f.y) / d, tx: t.x, ty: t.y, target: t }; }
    const d0 = f.aimLast || f.face || { x: 1, y: 0 }; return { x: d0.x, y: d0.y, tx: f.x + d0.x * 260, ty: f.y + d0.y * 260, target: null };
  };

  // ---------- effets ----------
  function add(e) { const G = WB.G; G.exfx = G.exfx || []; if (G.exfx.length > 160) G.exfx.shift(); e.t = 0; e.hit = e.hit || {}; G.exfx.push(e); return e; }
  function strike(f, x, y, r, dmg, fx, ab) { // éclair du ciel : dégâts de zone à l'impact
    const G = WB.G;
    for (const t of foes(f)) if (Math.hypot(t.x - x, t.y - y) < r + t.r) hit(f, t, dmg, Object.assign({}, fx || {}, { ab: ab || (fx && fx.ab) || 'bolt' }), 260, (t.x - x) / (Math.hypot(t.x - x, t.y - y) || 1), (t.y - y) / (Math.hypot(t.x - x, t.y - y) || 1));
    add({ k: 'bolt', x: x, y: y, life: 0.45, r: r, owner: f, ab: ab, seed: Math.random() * 99 });
    G.shake(4); G.fx('ring', x, y, { r: r, col: '#fff6b0', life: 0.45, w: 6 }); snd('ab_bolt', 0.5);
  }
  function marker(f, x, y, r, delay, then, ab, col) { add({ k: 'mark', x: x, y: y, r: r, delay: delay, life: delay, owner: f, ab: ab, col: col || '#fff3a0', then: then }); }

  WB.exRegister = function (id, def, cast) { DEF[id] = def; DEFS_CAST[id] = cast; };
  const DEFS_CAST = {
    griffes(f, aim, c) {
      const ang = Math.atan2(aim.y, aim.x), R = 160, half = 1.05;
      add({ k: 'claws', x: f.x, y: f.y, ang: ang, R: R, half: half, wind: 0.14, life: 0.46, owner: f, ab: 'griffes', mul: c.mul, step: 0, hit: {} });
      f.excl.busy = 0.3; snd('ab_dash', 0.5);
    },
    prison(f, aim, c) {
      const tg = aim.target, px = tg ? tg.x : aim.tx, py = tg ? tg.y : aim.ty, R = 116;
      marker(f, px, py, R, 0.55, function () {
        const captured = {};
        for (const t of foes(f)) if (Math.hypot(t.x - px, t.y - py) <= R - 8) captured[t.id] = true;
        add({ k: 'cage', x: px, y: py, r: R, life: 5.5, owner: f, ab: 'prison', keep: true, mul: c.mul, captured: captured, tick: {}, ps: Array.from({ length: 6 }, (_, i) => ({ x: px + Math.cos(i * PI2 / 6) * R, y: py + Math.sin(i * PI2 / 6) * R })) });
        WB.G.fx('ring', px, py, { r: R, col: '#c9a8ff', life: 0.55, w: 7 });
        WB.G.fx('burst', px, py, { col: '#e6d4ff', n: 24, life: 0.65 }); snd('ab_bolt', 0.65);
      }, 'prison', '#c9a8ff');
      add({ k: 'strikeLine', x: f.x, y: f.y, x2: px, y2: py, life: 0.3, owner: f, ab: 'prison' });
      f.excl.busy = 0.35;
    },
    charge(f, aim, c) {
      const L = 460; add({ k: 'chargeWind', x: f.x, y: f.y, dx: aim.x, dy: aim.y, L: L, wind: 0.5, life: 0.5, owner: f, ab: 'charge', mul: c.mul });
      f.excl.busy = 0.5 + 0.28; f.st.slowT = 0.5; f.st.slowMax = 0.5; f.st.slowAmt = 0.6;
    },
    jugement(f, aim, c) {
      const tg = aim.target, N = 6, pts = [];
      const bx = tg ? tg.x : aim.tx, by = tg ? tg.y : aim.ty;
      for (const t of foes(f).slice(0, 3)) pts.push({ x: t.x, y: t.y });
      while (pts.length < N) { const a = Math.random() * PI2, d = 40 + Math.random() * 230; pts.push({ x: bx + Math.cos(a) * d, y: by + Math.sin(a) * d }); }
      pts.forEach((p, k) => marker(f, p.x, p.y, 74, 1.0 + k * 0.12, function () { strike(f, p.x, p.y, 74, DEF.jugement.dmg, c, 'jugement'); }, 'jugement', '#fff3a0'));
      f.excl.busy = 0.4; snd('ab_bolt', 0.4);
    },
    fouet(f, aim, c) {
      const circ = c.use % 2 === 1, ang = Math.atan2(aim.y, aim.x);
      add({ k: 'whip', x: f.x, y: f.y, ang: ang, circ: circ, R: circ ? 270 : 340, half: 0.8, wind: 0.5, dur: 0.32, life: 0.82, owner: f, ab: 'fouet', mul: c.mul, hit: {} });
      f.excl.busy = 0.8; snd('ab_dash', 0.6);
    },
    orbes(f, aim, c) {
      const N = 4, a0 = Math.atan2(aim.y, aim.x);
      for (let k = 0; k < N; k++) { const a = a0 + (k - (N - 1) / 2) * 0.9; add({ k: 'orb', x: f.x + Math.cos(a) * 40, y: f.y + Math.sin(a) * 40, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, r: 17, life: 4.2, fuse: 4.2, owner: f, ab: 'orbes', mul: c.mul, keep: true, rising: 0.6 }); }
      f.excl.busy = 0.35; snd('ab_bolt', 0.5);
    },
    absorption(f, aim, c) {
      add({ k: 'absorb', x: f.x, y: f.y, R: 270, life: 3.2, owner: f, ab: 'absorption', keep: true, got: 0 });
      f.excl.busy = 0.25; snd('ab_shield', 0.5);
    },
    cataclysme(f, aim, c) {
      add({ k: 'cata', x: f.x, y: f.y, life: 6.2, owner: f, ab: 'cataclysme', mul: c.mul, ph: 0, sectors: 0, strikes: 0, keep: true });
      f.excl.busy = 6.2; snd('ab_bolt', 0.7);
    }
  };

  function inArc(t, x, y, ang, R, half, circ) {
    const dx = t.x - x, dy = t.y - y, d = Math.hypot(dx, dy); if (d > R + t.r) return false; if (circ) return true;
    let da = Math.atan2(dy, dx) - ang; while (da > Math.PI) da -= PI2; while (da < -Math.PI) da += PI2; return Math.abs(da) <= half || d < 40;
  }
  function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, u = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1); return Math.hypot(px - (ax + u * dx), py - (ay + u * dy)); }

  WB.exUpdate = function (G, dt) {
    // recharge des capacités de chaque combattant exclusif
    for (const f of G.F) {
      const ex = f.excl; if (!ex) continue;
      if (ex.busy > 0) ex.busy -= dt;
      if (!f.alive && G.exfx) G.exfx = G.exfx.filter(e => !(e.owner === f && !e.keep));   // effets en préparation interrompus à la mort
      for (const a of ex.abs) {
        if (a.gap > 0) a.gap -= dt;
        if (a.id === 'armure' && a.waitArmorBreak && !f.exArmor) { const T = DEF.armure.rech * (f.kind === 'boss' ? 1.7 : 1) * (WB.specLevelRech ? WB.specLevelRech(f.level) : 1); a.waitArmorBreak = false; a.rech.push({ t: T, T: T }); }
        if (a.rech.length) {
          let k = 0; for (const r of a.rech) r.t -= dt;
          a.rech = a.rech.filter(r => { if (r.t <= 0) { k++; return false; } return true; });
          if (k) a.n = Math.min(a.id === 'armure' ? 1 : MAXC, a.n + k);
        }
        if (a.n >= (a.id === 'armure' ? 1 : MAXC)) { if (a.lock || a.uses > 0) a.fresh = true; a.lock = false; }   // les 5 charges sont revenues : nouveau cycle
      }
    }
    for (const fn of WB.EXUP) fn(G, dt);
    const L = G.exfx; if (!L || !L.length) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i], f = e.owner; e.t += dt; let dead = false;
      switch (e.k) {
        case 'mark': e.life -= dt; if (e.life <= 0) { try { e.then(); } catch (er) { console.error(er); } dead = true; } break;
        case 'bolt': e.life -= dt; dead = e.life <= 0; break;
        case 'strikeLine': e.life -= dt; dead = e.life <= 0; break;
        case 'claws': {
          e.life -= dt; e.x = f.x; e.y = f.y;
          const sl = e.t >= e.wind + 0.0 ? (e.t >= e.wind + 0.16 ? 2 : 1) : 0;
          if (sl > e.step) {
            e.step = sl; e.ang = Math.atan2(f.aimLast ? f.aimLast.y : Math.sin(e.ang), f.aimLast ? f.aimLast.x : Math.cos(e.ang));
            e.hit = {}; e.flash = 0.16; snd('ab_bolt', 0.35);
            for (const t of foes(f)) if (inArc(t, f.x, f.y, e.ang, e.R, e.half, false) && !e.hit[t.id]) { e.hit[t.id] = 1; hit(f, t, DEF.griffes.dmg, e, 230, Math.cos(e.ang), Math.sin(e.ang)); }
          }
          if (e.flash > 0) e.flash -= dt; dead = e.life <= 0; break;
        }
        case 'chargeWind': {
          e.life -= dt; e.x = f.x; e.y = f.y;
          if (e.life <= 0 && !f.dash && f.alive) {
            f.dash = { dx: e.dx, dy: e.dy, t: 0.27, hit: new Set(), dmg: DEF.charge.dmg * e.mul }; f.exTrail = 0.45; f.exTrailMul = e.mul; f.st.slowT = 0; snd('ab_dash', 0.7);
          }
          dead = e.life <= 0; break;
        }
        case 'trail': {
          e.life -= dt;
          for (const t of foes(f)) if (Math.hypot(t.x - e.x, t.y - e.y) < e.r + t.r && (e.hit[t.id] || 0) <= G.t) { e.hit[t.id] = G.t + 0.5; hit(f, t, 8, e); }
          dead = e.life <= 0; break;
        }
        case 'cage': {
          e.life -= dt;
          for (const t of foes(f)) {
            if (!e.captured[t.id]) continue;
            const dx = t.x - e.x, dy = t.y - e.y, d = Math.hypot(dx, dy) || 0.001;
            // Paroi circulaire dure : on replace l'ennemi juste à l'intérieur et on annule
            // vitesse, poussée et intention de déplacement à chaque frame.
            const limit = Math.max(10, e.r - t.r - 8);
            if (d >= limit) { t.x = e.x + dx / d * limit; t.y = e.y + dy / d * limit; }
            t.vx = 0; t.vy = 0; t.kx = 0; t.ky = 0; t.want.x = 0; t.want.y = 0;
            if (t.dash) t.dash = null;
            G.status(t, 'root', 0.24);
            if ((e.tick[t.id] || 0) <= G.t) {
              e.tick[t.id] = G.t + 0.36;
              G.damage(t, DEF.prison.dmg * 1.5 * (e.mul || 1), f, 'bolt');
              G.fx('burst', t.x + rnd(-t.r * .35, t.r * .35), t.y + rnd(-t.r * .35, t.r * .35), { col: '#d9c8ff', n: 7, life: 0.32 });
              G.fx('ring', t.x, t.y, { r: Math.max(18, t.r * .8), col: '#f4edff', life: 0.25, w: 3 });
              snd('ab_bolt', 0.18);
            }
          }
          dead = e.life <= 0; break;
        }
        case 'whip': {
          e.life -= dt; e.x = f.x; e.y = f.y;
          if (e.t >= e.wind && e.t < e.wind + e.dur) {
            const u = (e.t - e.wind) / e.dur; e.u = u;
            if (!e.circ) { e.cur = e.ang - e.half + u * e.half * 2; for (const t of foes(f)) if (!e.hit[t.id] && inArc(t, f.x, f.y, e.cur, e.R, 0.28, false)) { e.hit[t.id] = 1; hit(f, t, DEF.fouet.dmg, e, 320, Math.cos(e.cur), Math.sin(e.cur)); } }
            else { for (const t of foes(f)) { const d = dist(f, t); if (!e.hit[t.id] && d < e.R * u + t.r && d > e.R * u - 60) { e.hit[t.id] = 1; hit(f, t, DEF.fouet.dmg, e, 300, (t.x - f.x) / (d || 1), (t.y - f.y) / (d || 1)); } } }
          } else if (e.t >= e.wind + e.dur) e.u = 1;
          dead = e.life <= 0; break;
        }
        case 'orb': {
          e.life -= dt; if (e.rising > 0) e.rising -= dt;
          const tg = nearestFoe(f, 900) || null;
          if (tg && e.rising <= 0) { const dx = tg.x - e.x, dy = tg.y - e.y, d = Math.hypot(dx, dy) || 1, sp = 148, tx = dx / d * sp, ty = dy / d * sp; e.vx += (tx - e.vx) * Math.min(1, 1.4 * dt); e.vy += (ty - e.vy) * Math.min(1, 1.4 * dt); }
          e.x += e.vx * dt; e.y += e.vy * dt;
          let boom = e.life <= 0;
          if (!boom) for (const t of foes(f)) if (Math.hypot(t.x - e.x, t.y - e.y) < e.r + t.r) { boom = true; break; }
          if (boom) { strike(f, e.x, e.y, 92, DEF.orbes.dmg, e, 'orbes'); dead = true; }
          break;
        }
        case 'absorb': {
          e.life -= dt; e.x = f.x; e.y = f.y;
          for (let k = G.projs.length - 1; k >= 0; k--) {
            const p = G.projs[k]; if (!p.owner || p.owner.team === f.team || p.kind === 'bomb') continue;
            const d = Math.hypot(p.x - f.x, p.y - f.y); if (d > e.R) continue;
            if (p.exAbs == null) p.exAbs = ((p.id || k) % 2 === 0 || Math.random() < 0.5) ? 1 : 0;   // une partie seulement est attirée
            if (!p.exAbs) continue;
            p.x += (f.x - p.x) * Math.min(1, 6 * dt); p.y += (f.y - p.y) * Math.min(1, 6 * dt);
            if (d < f.r + 26) { G.projs.splice(k, 1); e.got++; f.excl.boost = Math.min(0.6, f.excl.boost + 0.12); G.fx('burst', f.x, f.y, { col: '#7affc8', n: 8, life: 0.4 }); snd('ab_shield', 0.3); }
          }
          dead = e.life <= 0; break;
        }
        case 'cata': {
          e.life -= dt; e.x = f.x; e.y = f.y; const t0 = e.t;
          f.exLift = t0 < 1 ? t0 : t0 < 5.0 ? 1 : Math.max(0, 1 - (t0 - 5.0) / 0.6);
          if (t0 >= 1 && e.sectors < 8 && t0 >= 1 + e.sectors * 0.38) {   // les zones deviennent dangereuses une à une
            e.sectors++;
            const sx = e.x, sy = e.y, aa = (e.sectors - 1) / 8 * PI2;
            marker(f, sx + Math.cos(aa) * 230, sy + Math.sin(aa) * 230, 120, 0.7, function () { strike(f, sx + Math.cos(aa) * 230, sy + Math.sin(aa) * 230, 120, DEF.cataclysme.dmg, e, 'cataclysme'); }, 'cataclysme', '#ffe27a');
          }
          if (t0 >= 3.8 && e.strikes < 5 && t0 >= 3.8 + e.strikes * 0.22) {
            e.strikes++; const tt = foes(f); const T = tt.length ? tt[(e.strikes - 1) % tt.length] : null; const sx = T ? T.x : f.x + (Math.random() - 0.5) * 400, sy = T ? T.y : f.y + (Math.random() - 0.5) * 400;
            marker(f, sx, sy, 70, 0.6, function () { strike(f, sx, sy, 70, DEF.cataclysme.dmg, e, 'cataclysme'); }, 'cataclysme', '#fff3a0');
          }
          if (t0 >= 4.9 && !e.disch) { e.disch = 1; const cx = f.x, cy = f.y; add({ k: 'dischWarn', x: cx, y: cy, R: 400, life: 0.8, owner: f, ab: 'cataclysme' }); }
          if (t0 >= 5.7 && !e.boom) {
            e.boom = 1; G.shake(10); G.fx('ring', f.x, f.y, { r: 400, col: '#ffffff', life: 0.7, w: 10 }); snd('ab_bolt', 0.8);
            for (const t of foes(f)) { const d = dist(f, t); if (d < 400 + t.r) { hit(f, t, DEF.cataclysme.dmg * 1.2, e, 760, (t.x - f.x) / (d || 1), (t.y - f.y) / (d || 1)); } }
          }
          if (e.life <= 0 || !f.alive) { f.exLift = 0; dead = true; if (f.excl) f.excl.busy = Math.min(f.excl.busy, 0.2); }
          break;
        }
        case 'dischWarn': e.life -= dt; dead = e.life <= 0; break;
        default: { const K = WB.EXK[e.k]; dead = K && K.upd ? !!K.upd(e, dt, f, G) : true; }
      }
      if (dead) L.splice(i, 1);
    }
    // traînée laissée par la charge
    for (const f of G.F) {
      if (f.excl && f.dash && f.exTrail > 0) { f.exTrail -= dt; if (!f.exLastT || Math.hypot(f.x - f.exLastT.x, f.y - f.exLastT.y) > 26) { f.exLastT = { x: f.x, y: f.y }; add({ k: 'trail', x: f.x, y: f.y, r: 30, life: 4, owner: f, ab: 'charge', keep: true, mul: f.exTrailMul || 1 }); } }
      else if (f.exLastT && !f.dash) f.exLastT = null;
    }
  };
  WB.exReset = function (G) { G.exfx = []; };

  // ---------- dessin ----------
  function zig(c, x1, y1, x2, y2, seed, amp, n) {
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; n = n || Math.max(4, Math.round(d / 28));
    c.beginPath(); c.moveTo(x1, y1);
    for (let k = 1; k < n; k++) { const u = k / n, o = Math.sin(seed * 12.9 + k * 7.3) * amp; c.lineTo(x1 + dx * u + nx * o, y1 + dy * u + ny * o); }
    c.lineTo(x2, y2); c.stroke();
  }
  function glowLine(c, x1, y1, x2, y2, seed, col, w, amp) {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = 14;
    c.strokeStyle = col; c.lineWidth = w; zig(c, x1, y1, x2, y2, seed, amp); c.shadowBlur = 0; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1, w * 0.4); zig(c, x1, y1, x2, y2, seed, amp); c.restore();
  }
  WB.exDraw = function (c, G, time) {
    const L = G.exfx || [];
    const cv = c.canvas;   // pas de culling poussé : peu d'effets, bornés à 160
    // couche sol : télégraphes, zones, piliers, traînées
    for (const e of L) {
      c.save();
      const K0 = WB.EXK[e.k]; if (K0 && K0.ground) K0.ground(c, e, time, G);
      switch (e.k) {
        case 'mark': {
          const u = clamp(1 - e.life / e.delay, 0, 1);
          c.strokeStyle = e.col; c.lineWidth = 3; c.globalAlpha = 0.5 + 0.4 * Math.sin(time * 22); c.setLineDash([10, 8]); c.beginPath(); c.arc(e.x, e.y, e.r, 0, PI2); c.stroke(); c.setLineDash([]);
          c.globalAlpha = 0.18 + 0.3 * u; c.fillStyle = e.col; c.beginPath(); c.arc(e.x, e.y, e.r * u, 0, PI2); c.fill(); break;
        }
        case 'trail': {
          const a = clamp(e.life / 1.2, 0, 1); c.globalAlpha = 0.5 * a; const g = c.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.r); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, 'rgba(255,200,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(e.x, e.y, e.r, 0, PI2); c.fill();
          if (Math.sin(time * 14 + e.x) > 0.3) { c.globalAlpha = a; c.strokeStyle = '#fff6b0'; c.lineWidth = 2; zig(c, e.x - 14, e.y - 8, e.x + 14, e.y + 8, time * 3 + e.x, 6, 4); } break;
        }
        case 'claws': if (e.t < e.wind + 0.16) { c.globalAlpha = 0.25 + 0.2 * Math.sin(time * 30); c.fillStyle = '#9fe8ff'; c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, e.R, e.ang - e.half, e.ang + e.half); c.closePath(); c.fill(); } break;
        case 'chargeWind': { const w = 40; c.globalAlpha = 0.3 + 0.3 * Math.sin(time * 26); c.fillStyle = '#ffe27a'; c.translate(e.x, e.y); c.rotate(Math.atan2(e.dy, e.dx)); c.fillRect(0, -w / 2, e.L, w); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(0, -w / 2, e.L, w); break; }
        case 'whip': if (e.t < e.wind) { c.globalAlpha = 0.22 + 0.2 * Math.sin(time * 26); c.fillStyle = '#8ad0ff'; c.beginPath(); if (e.circ) { c.arc(e.x, e.y, e.R, 0, PI2); } else { c.moveTo(e.x, e.y); c.arc(e.x, e.y, e.R, e.ang - e.half, e.ang + e.half); c.closePath(); } c.fill(); c.globalAlpha = 0.8; c.strokeStyle = '#d6f0ff'; c.lineWidth = 3; c.setLineDash([12, 8]); c.stroke(); } break;
        case 'absorb': { c.globalAlpha = 0.18 + 0.1 * Math.sin(time * 8); c.fillStyle = '#7affc8'; c.beginPath(); c.arc(e.x, e.y, e.R, 0, PI2); c.fill(); c.globalAlpha = 0.8; c.strokeStyle = '#7affc8'; c.lineWidth = 3; for (let k = 0; k < 3; k++) { const r = e.R * (1 - ((time * 0.8 + k / 3) % 1)); c.beginPath(); c.arc(e.x, e.y, r, 0, PI2); c.stroke(); } break; }
        case 'dischWarn': { const u = 1 - e.life / 0.8; c.globalAlpha = 0.3 + 0.4 * Math.sin(time * 30); c.strokeStyle = '#ff6a6a'; c.lineWidth = 6; c.beginPath(); c.arc(e.x, e.y, e.R, 0, PI2); c.stroke(); c.globalAlpha = 0.12 + 0.2 * u; c.fillStyle = '#fff'; c.beginPath(); c.arc(e.x, e.y, e.R * u, 0, PI2); c.fill(); break; }
      }
      c.restore();
    }
    // couche haute : éclairs, piliers, orbes, lames
    for (const e of L) {
      c.save();
      const K1 = WB.EXK[e.k]; if (K1 && K1.top) K1.top(c, e, time, G);
      switch (e.k) {
        case 'bolt': { const a = clamp(e.life / 0.45, 0, 1); c.globalAlpha = a; glowLine(c, e.x + Math.sin(e.seed) * 40, e.y - 520, e.x, e.y, e.seed + Math.floor(time * 20), '#fff3a0', 7, 34); c.globalAlpha = a * 0.5; c.fillStyle = '#fffbd0'; c.beginPath(); c.arc(e.x, e.y, e.r * (1.2 - a * 0.5), 0, PI2); c.fill(); break; }
        case 'strikeLine': { c.globalAlpha = clamp(e.life / 0.3, 0, 1); glowLine(c, e.x, e.y, e.x2, e.y2, time * 9, '#c9a8ff', 4, 14); break; }
        case 'claws': if (e.flash > 0) { const a = e.flash / 0.16; c.globalAlpha = a; for (let k = -1; k <= 1; k++) { const an = e.ang + k * 0.45; glowLine(c, e.x + Math.cos(an) * 30, e.y + Math.sin(an) * 30, e.x + Math.cos(an + 0.5 * (e.step === 1 ? 1 : -1)) * e.R, e.y + Math.sin(an + 0.5 * (e.step === 1 ? 1 : -1)) * e.R, time * 40 + k, '#9fe8ff', 5, 12); } } break;
        case 'cage': {
          const a = clamp(e.life / 0.5, 0, 1), pulse = 0.82 + 0.18 * Math.sin(time * 18); c.globalAlpha = a;
          c.fillStyle = 'rgba(151,105,255,.09)'; c.beginPath(); c.arc(e.x, e.y, e.r, 0, PI2); c.fill();
          c.strokeStyle = '#c9a8ff'; c.lineWidth = 4; c.shadowColor = '#b98cff'; c.shadowBlur = 18; c.beginPath(); c.arc(e.x, e.y, e.r, 0, PI2); c.stroke(); c.shadowBlur = 0;
          c.strokeStyle = 'rgba(238,224,255,.8)'; c.lineWidth = 2; c.setLineDash([8, 7]); c.beginPath(); c.arc(e.x, e.y, e.r - 9, 0, PI2); c.stroke(); c.setLineDash([]);
          for (let i = 0; i < 6; i++) { const p = e.ps[i], q = e.ps[(i + 1) % 6]; glowLine(c, p.x, p.y, q.x, q.y, time * 8 + i, '#c9a8ff', 2.4 * pulse, 5); }
          for (const id in e.captured) { const target = G.F.find(v => v.id == id && v.alive); if (target && Math.sin(time * 22 + target.id) > -0.25) { const a0 = time * 9 + target.id, x1 = e.x + Math.cos(a0) * e.r * .72, y1 = e.y + Math.sin(a0) * e.r * .72; glowLine(c, x1, y1, target.x, target.y, time * 30 + target.id, '#d8c0ff', 4, 12); } }
          break;
        }
      }
      c.restore();
    }
  };

  WB.exDrawPost = function (c, G, time) { for (const fn of WB.EXDRAW) fn(c, G, time); };
  WB.exScreen = function (c, G, W, H, time) { const L = G.exfx; if (!L) return; for (const e of L) { const K = WB.EXK[e.k]; if (K && K.screen) K.screen(c, e, W, H, time, G); } if (WB.exScreenPost) WB.exScreenPost(c, G, W, H, time); };
  // ---------- interface : une seule rangée horizontale, en bas à droite, aucun stick ----------
  function drawIconGlyph(c, id, x, y, s, col) {
    c.save(); c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(2, s * 0.09); c.lineCap = 'round'; c.lineJoin = 'round'; c.shadowColor = col; c.shadowBlur = 6;
    const h = s / 2;
    switch (id) {
      case 'griffes': for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(k * h * 0.5 - h * 0.3, -h * 0.8); c.quadraticCurveTo(k * h * 0.5 + h * 0.2, 0, k * h * 0.5 - h * 0.1, h * 0.8); c.stroke(); } break;
      case 'prison': for (let k = 0; k < 6; k++) { const a = k / 6 * PI2; c.beginPath(); c.arc(Math.cos(a) * h * 0.65, Math.sin(a) * h * 0.65, h * 0.14, 0, PI2); c.fill(); } c.beginPath(); c.arc(0, 0, h * 0.65, 0, PI2); c.stroke(); break;
      case 'charge': c.beginPath(); c.moveTo(-h * 0.8, 0); c.lineTo(h * 0.7, 0); c.moveTo(h * 0.25, -h * 0.45); c.lineTo(h * 0.75, 0); c.lineTo(h * 0.25, h * 0.45); c.stroke(); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(-h * 0.8, -h * 0.4); c.lineTo(-h * 0.1, -h * 0.4); c.moveTo(-h * 0.8, h * 0.4); c.lineTo(-h * 0.1, h * 0.4); c.stroke(); break;
      case 'jugement': c.beginPath(); c.moveTo(h * 0.15, -h * 0.85); c.lineTo(-h * 0.35, h * 0.1); c.lineTo(h * 0.05, h * 0.1); c.lineTo(-h * 0.2, h * 0.85); c.stroke(); c.beginPath(); c.arc(h * 0.45, h * 0.65, h * 0.18, 0, PI2); c.stroke(); break;
      case 'fouet': c.beginPath(); c.moveTo(-h * 0.8, h * 0.6); c.bezierCurveTo(-h * 0.3, -h * 0.9, h * 0.2, h * 0.9, h * 0.8, -h * 0.5); c.stroke(); break;
      case 'orbes': for (const p of [[-0.4, -0.3, 0.3], [0.45, -0.1, 0.24], [0, 0.5, 0.27]]) { c.beginPath(); c.arc(p[0] * h, p[1] * h, p[2] * h, 0, PI2); c.fill(); } break;
      case 'absorption': for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(0, 0, h * (0.3 + k * 0.25), k * 2, k * 2 + 4); c.stroke(); } c.beginPath(); c.arc(0, 0, h * 0.1, 0, PI2); c.fill(); break;
      default: if (WB.EXGLYPH[id]) WB.EXGLYPH[id](c, h, col, PI2); break;
      case 'cataclysme': c.beginPath(); c.moveTo(0, -h * 0.9); c.lineTo(-h * 0.3, -h * 0.05); c.lineTo(h * 0.15, -h * 0.05); c.lineTo(-h * 0.1, h * 0.9); c.stroke(); c.globalAlpha = 0.6; c.beginPath(); c.arc(0, h * 0.2, h * 0.75, 0, PI2); c.stroke(); break;
    }
    c.restore();
  }
  function lead(tg, t) { return { x: tg.x + (tg.vx || 0) * t, y: tg.y + (tg.vy || 0) * t }; }   // position anticipée d'une cible (utilisée par l'épée du Commandant)
  WB.exH = { lead: lead, add: add, hit: hit, foes: foes, nearestFoe: nearestFoe, marker: marker, snd: snd, clamp: clamp, zig: zig, glowLine: glowLine, dist: dist, inArc: inArc, segDist: segDist };
  WB.exLayout = function (f, W, H) {
    const n = f.excl.abs.length, sw = n <= 3 ? 74 : 62, gap = 12, M = 14, tot = n * sw + (n - 1) * gap, x0 = W - M - tot, y = H - M - sw - 16, out = [];
    for (let i = 0; i < n; i++) out.push({ x: x0 + i * (sw + gap), y: y, w: sw, h: sw, i: i });
    return out;
  };
  WB.exHud = function (c, G, f, W, H, time, text) {
    const L = WB.exLayout(f, W, H); WB.ui.exBtns = L;
    for (const b of L) {
      const a = f.excl.abs[b.i], d = DEF[a.id], cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = b.w / 2, ready = !a.lock && a.n > 0 && a.gap <= 0 && f.excl.busy <= 0;
      c.save();
      c.fillStyle = 'rgba(8,12,34,.78)'; c.strokeStyle = ready ? d.col : 'rgba(255,255,255,.28)'; c.lineWidth = ready ? 4 : 2.5; if (ready) { c.shadowColor = d.col; c.shadowBlur = 10 + 4 * Math.sin(time * 8); }
      c.beginPath(); c.arc(cx, cy, r, 0, PI2); c.fill(); c.stroke(); c.shadowBlur = 0;
      drawIconGlyph(c, a.id, cx, cy - 2, b.w * 0.62, ready ? d.col : 'rgba(180,190,210,.55)');
      // recharge : secteur sombre selon la prochaine charge, grand compteur quand les 5 sont à attendre
      const nx = a.rech.length ? a.rech.reduce((m, q) => q.t < m.t ? q : m) : null;
      if (nx && !a.lock) { c.fillStyle = 'rgba(5,8,24,.55)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r - 2, -Math.PI / 2, -Math.PI / 2 + PI2 * clamp(nx.t / nx.T, 0, 1)); c.closePath(); c.fill(); }
      if (a.lock && a.id === 'armure' && a.waitArmorBreak) { c.fillStyle = 'rgba(5,8,24,.55)'; c.beginPath(); c.arc(cx, cy, r - 2, 0, PI2); c.fill(); text('BRISER', cx, cy + 4, Math.round(b.w * 0.27), '#bcecff', 'center', 3); }
      if (a.lock && !(a.id === 'armure' && a.waitArmorBreak)) {
        const tl = a.rech.reduce((m, q) => Math.max(m, q.t), 0);
        c.fillStyle = 'rgba(5,8,24,.7)'; c.beginPath(); c.arc(cx, cy, r - 2, 0, PI2); c.fill();
        text(String(Math.ceil(tl)), cx, cy + 8, Math.round(b.w * 0.5), '#ffd0a0', 'center', 4);
      }
      // charges restantes (5 points)
      for (let k = 0; k < (a.id === 'armure' ? 1 : MAXC); k++) { c.fillStyle = k < a.n ? d.col : 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(cx + (k - 2) * 9, b.y + b.h + 9, 3.4, 0, PI2); c.fill(); }
      text(String(a.n), b.x + b.w - 8, b.y + 10, 15, '#fff', 'center', 3);
      if (G.player === f) text(String(b.i + 1), b.x + 9, b.y + 10, 12, 'rgba(255,255,255,.6)', 'center', 3);
      c.restore();
    }
  };
  // clic ou toucher sur une icône : activation immédiate
  WB.exPointer = function (x, y) {
    const G = WB.G, f = G && G.player; if (!f || !f.excl || !WB.ui.exBtns) return false;
    for (const b of WB.ui.exBtns) if (x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) {
      const sent = WB.ui.netAction ? WB.ui.netAction('excl', { index: b.i }) : false;
      if (!sent) WB.exCast(f, b.i);
      return true;
    }
    return false;
  };
})(window.WB);
