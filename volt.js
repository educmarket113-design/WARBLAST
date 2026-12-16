// ÉLECTRICITÉ : MAÎTRE DE LA FOUDRE (28/11). Niveaux : 1 fouet, 2 téléportation de foudre, 3 orbe magnétique absorbante, 4 marteau (frappe céleste), 5 marteau du jugement + empreinte magnétique.
// L'identifiant interne reste 'bolt'. Tous les paramètres d'équilibrage sont dans WB.VP (rayons indépendants : détection, impact, absorption, explosion, magnétique, piège).
(function (WB) {
  'use strict';
  const PI = Math.PI, PI2 = PI * 2, A = WB.ABIL;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = u => u * u * (3 - 2 * u);
  const G = () => WB.G;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------- paramètres d'équilibrage (PV d'un joueur : 300 au niveau 1) ----------
  const VP = WB.VP = {
    whip:   { detect: 340, dmg: 30, stun: 0.45, slowT: 2.0, slowAmt: 0.4, extend: 0.12, wrap: 0.45, cd: 3.0 },
    tp:     { detect: 420, dmg: 46, dmg2: 22, impact: 125, stop: 14, dur: 0.22, shield: 0.32, knock: 260, cd: 4.5 },
    orb:    { detect: 520, absorb: 175, dist: 54, life: 26, max: 150, boomR: 280, boomBase: 30, boomK: 0.8, boomStun: 0.6, boomKnock: 420, cd: 8,
              eProj: 10, eBullet: 6, eFire: 14, eBomb: 25, eMissile: 28, eCbomb: 15, eDagger: 3, eSelf: 6, eSelfPulse: 1.5, drainTick: 0.25, drainPct: 0.05, drainMin: 5, drainGain: 0.3, pull: 170 },
    hammer: {
      4: { detect: 380, impact: 190, ground: 44, sky: 42, stun: 0.5, knock: 300, bolts: 5, cd: 9 },
      5: { detect: 430, impact: 250, ground: 58, sky: 52, stun: 0.6, knock: 380, bolts: 8, cd: 11,
           print: { life: 10, detect: 200, magnet: 200, pull: 120, tick: 0.4, dmg: 9, max: 3, rise: 0.6 } },
      prep: 0.55, charge: 0.4, impactAt: 0.95, recover: 0.5
    }
  };

  // ---------- éclairs : tracé irrégulier, ramifié, qui change plusieurs fois par seconde ----------
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // points d'un éclair entre deux points ; amp = dérive latérale maximale
  function bolt(x1, y1, x2, y2, seed, amp, segs) {   // tracé fractal (déplacement du milieu) : beaucoup de petits décrochements, comme une vraie foudre
    const r = mulberry(seed | 0), dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const want = Math.min(64, Math.max(8, Math.round(len / 9))); let n = 2; while (n < want) n *= 2;
    const off = new Array(n + 1).fill(0); let step = n, am = amp;
    while (step > 1) { const h = step >> 1; for (let i = h; i < n; i += step) off[i] = (off[i - h] + off[i + h]) / 2 + (r() - 0.5) * 2 * am; step = h; am *= 0.56; }
    const pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([x1 + dx * u + nx * off[i], y1 + dy * u + ny * off[i]]); } return pts;
  }
  function strokePts(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
  // éclair complet : lueur large très légère, corps fin bleu, cœur blanc très fin, filaments fantômes qui frémissent, ramifications qui se subdivisent
  function drawBolt(c, x1, y1, x2, y2, seed, w, amp, branches, alpha) {
    const L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return; const a0 = alpha == null ? 1 : alpha, pts = bolt(x1, y1, x2, y2, seed, amp);
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.globalAlpha = a0 * 0.14; c.strokeStyle = '#3a78ff'; c.lineWidth = w * 2.8; strokePts(c, pts);
    c.globalAlpha = a0 * 0.55; c.strokeStyle = '#5db4ff'; c.lineWidth = Math.max(0.9, w * 0.62); strokePts(c, pts);
    c.globalAlpha = a0; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(0.6, w * 0.22); strokePts(c, pts);
    for (let k = 0; k < 2; k++) { const g2 = bolt(x1, y1, x2, y2, seed * 5 + k * 31 + 7, amp * 1.3); c.globalAlpha = a0 * 0.4; c.strokeStyle = '#cfe9ff'; c.lineWidth = 0.7; strokePts(c, g2); }   // frémissement
    const r = mulberry(seed * 7 + 3), nb = branches ? branches * 2 + 1 : 0, ang0 = Math.atan2(y2 - y1, x2 - x1);
    for (let k = 0; k < nb; k++) {
      const i = 1 + Math.floor(r() * (pts.length - 2)), p = pts[i], a = ang0 + (r() - 0.5) * 2.4, Lb = L * (0.1 + r() * 0.22), q = [p[0] + Math.cos(a) * Lb, p[1] + Math.sin(a) * Lb], bp = bolt(p[0], p[1], q[0], q[1], seed + k * 13, amp * 0.6);
      c.globalAlpha = a0 * 0.45; c.strokeStyle = '#5db4ff'; c.lineWidth = Math.max(0.8, w * 0.38); strokePts(c, bp); c.globalAlpha = a0 * 0.9; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(0.5, w * 0.14); strokePts(c, bp);
      if (r() < 0.55) { const m = bp[Math.floor(bp.length * 0.55)], a2 = a + (r() - 0.5) * 2, q2 = [m[0] + Math.cos(a2) * Lb * 0.5, m[1] + Math.sin(a2) * Lb * 0.5], sp = bolt(m[0], m[1], q2[0], q2[1], seed + k * 29, amp * 0.35); c.globalAlpha = a0 * 0.7; c.strokeStyle = '#bfe4ff'; c.lineWidth = Math.max(0.5, w * 0.12); strokePts(c, sp); }   // sous-branche
    }
    c.restore();
  }
  const SEED = time => Math.floor(time * 30);   // l'éclair « tremble » 30 fois par seconde

  // ---------- sons (distance au joueur) ----------
  function snd(f, n, v) { const g = G(), pl = g.player; if (!pl) return; const dd = dist(pl, f), vv = (f === pl ? 1 : Math.max(0, 1 - dd / 760) * 0.85) * (v == null ? 1 : v); if (vv > 0.04) WB.snd.play(n, vv); }
  const sndAt = (x, y, n, v) => snd({ x: x, y: y }, n, v);

  // ---------- entités d'effet (g.vt) ----------
  function add(g, e) { e.t = 0; (g.vt || (g.vt = [])).push(e); return e; }
  function foes(g, f, x, y, R) { return WB.INV ? WB.INV.foes(g, f, x, y, R) : g.enemiesIn(f, x, y, R); }
  function slow(t, dur, amt) { t.st.slowT = Math.max(t.st.slowT || 0, dur); t.st.slowMax = Math.max(t.st.slowMax || 0, dur); t.st.slowAmt = Math.max(t.st.slowAmt || 0, amt); }
  function spark(g, x, y, n, col) { g.fx('burst', x, y, { col: col || '#9fd4ff', n: n || 8, life: 0.35 }); }
  const vis = (g, f) => f.alive && !f.swallowed;

  // ---------- énergie : sources comptées une seule fois (id unique) ----------
  let EID = 0;
  function eventEnergy(g, f, x, y, E) {      // décharges du propriétaire (marteau, empreinte) absorbables par son orbe si elle est dans le rayon
    const o = f.orb; if (!o || o.dying) return;
    if (Math.hypot(o.x - x, o.y - y) > VP.orb.absorb) return;
    const id = ++EID; if (o.seen.has(id)) return; o.seen.add(id); if (o.seen.size > 60) o.seen.clear();
    gain(g, f, o, E, x, y, true);
  }
  function gain(g, f, o, E, sx, sy, quiet) {
    const was = o.energy; o.energy = Math.min(VP.orb.max, o.energy + E); o.flash = 0.2;
    if (sx != null) o.beams.push({ x: sx, y: sy, t: 0 });
    if (o.beams.length > 14) o.beams.shift();
    if (was < 100 && o.energy >= 100) { o.ready = true; snd(f, 'el_full'); g.text(o.x, o.y - 40, 'ORBE PLEINE', '#bfe6ff', 16); o.pulse = 1; }
    else if (!quiet && Math.floor(was / 25) < Math.floor(o.energy / 25)) snd(f, 'el_rise');
  }

  // =====================================================================================================
  // NIVEAU 1 : FOUET ÉLECTRIQUE
  // =====================================================================================================
  function castWhip(f, ab) {
    const g = G(), P = VP.whip, tg = g.nearest(f, P.detect); if (!tg) return false;
    snd(f, 'el_charge', 0.8);
    const e = add(g, { k: 'whip', f: f, tg: tg, hit: false, crack: 0, life: P.extend + P.wrap + 0.3, seed: (Math.random() * 1e6) | 0,
      update(g, e, dt) {
        if (!f.alive || !tg.alive) { if (e.t > P.extend) { e.dead = true; return; } if (!f.alive) { e.dead = true; return; } }
        if (e.t >= P.extend && !e.hit) {
          e.hit = true; snd(f, 'el_whip');
          if (tg.alive && !tg.ghost && !(tg.st && tg.st.jump)) {
            g.damage(tg, P.dmg + 4 * ((ab && ab.lvl) || 1), f, 'bolt', {}); if (tg.alive) { g.status(tg, 'stun', P.stun); slow(tg, P.slowT, P.slowAmt); }
            snd(tg, 'el_hit'); g.fx('ring', tg.x, tg.y, { r: 46, col: '#9fd4ff', life: 0.3, w: 5 }); spark(g, tg.x, tg.y, 14, '#cfe8ff'); g.shake(3);
          }
        }
        if (e.hit && e.t < P.extend + P.wrap) { e.crack -= dt; if (e.crack <= 0) { e.crack = 0.14; if (tg.alive) snd(tg, 'el_crack', 0.7); if (tg.alive && Math.random() < 0.5) g.fx('burst', tg.x + rnd(-10, 10), tg.y + rnd(-10, 10), { col: '#bfe6ff', n: 3, life: 0.25 }); } }
        if (e.t >= P.extend + P.wrap && !e.gone) { e.gone = true; for (let i = 0; i < 3; i++) g.fx('burst', (e.hx || f.x) + rnd(-20, 20), (e.hy || f.y) + rnd(-20, 20), { col: i % 2 ? '#ffffff' : '#5aaaff', n: 6, life: 0.5 }); }
        if (e.t >= e.life) e.dead = true;
      },
      top(c, g, e, time) {
        const hx = f.x + (f.face ? f.face.x : 1) * 14, hy = f.y - 2, tx = tg.x, ty = tg.y, u = e.t < P.extend ? ease(e.t / P.extend) : 1;
        const out = e.t - P.extend - P.wrap, fade = out > 0 ? clamp(1 - out / 0.3, 0, 1) : 1; if (fade <= 0) return;
        const ex = hx + (tx - hx) * u, ey = hy + (ty - hy) * u, len = Math.hypot(ex - hx, ey - hy) || 1, nx = -(ey - hy) / len, ny = (ex - hx) / len, sd = SEED(time) + e.seed;
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = fade;
        // trois arcs qui s'entrelacent (bleu profond, bleu, blanc) autour de l'axe du fouet
        const N = Math.max(6, Math.round(len / 14));
        for (let s = 0; s < 3; s++) {
          const ph = time * 22 + s * 2.1, amp = (7 + 3 * s) * (e.t < P.extend ? 1.2 : 0.8), pts = [];
          for (let i = 0; i <= N; i++) { const k = i / N, env = Math.sin(k * PI) ** 0.7, o = (Math.sin(k * 11 + ph) * amp + (mulberry(sd * 31 + i * 7 + s)() - 0.5) * 6) * env; pts.push([hx + (ex - hx) * k + nx * o, hy + (ey - hy) * k + ny * o]); }
          c.strokeStyle = s === 0 ? 'rgba(50,100,255,.4)' : s === 1 ? 'rgba(90,170,255,.8)' : 'rgba(255,255,255,.95)'; c.lineWidth = s === 0 ? 7 : s === 1 ? 3.4 : 1.8; strokePts(c, pts);
        }
        e.hx = ex; e.hy = ey;
        // enroulement autour de la cible
        if (e.t >= P.extend) { const R = (tg.r || 20) * (tg.scale || 1) + 8, rot = time * 9; for (let s = 0; s < 3; s++) { c.strokeStyle = s ? '#ffffff' : '#6fb6ff'; c.lineWidth = s ? 1.6 : 3.2; c.beginPath(); for (let i = 0; i <= 16; i++) { const a = rot + s * 2.1 + i * 0.37, rr = R + Math.sin(i * 2 + time * 25) * 3 + s * 2.5; const px = tx + Math.cos(a) * rr, py = ty + Math.sin(a) * rr * 0.95; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); } }
        // étincelles et pointe lumineuse
        const r = mulberry(sd * 5); for (let i = 0; i < 6; i++) { const k = r(), px = hx + (ex - hx) * k + (r() - 0.5) * 22, py = hy + (ey - hy) * k + (r() - 0.5) * 22; c.fillStyle = '#ffffff'; c.globalAlpha = fade * (0.5 + 0.5 * r()); c.fillRect(px - 1, py - 1, 2.2, 2.2); }
        c.globalAlpha = fade; const gr = c.createRadialGradient(ex, ey, 0, ex, ey, 18); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(60,120,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(ex, ey, 18, 0, PI2); c.fill();
        c.restore();
      }
    });
    return e;
  }

  // ---------- utilitaires communs ----------
  const slotOf = f => { let b = null; for (const ab of f.slots || []) if (ab && ab.id === 'bolt' && (!b || ab.lvl > b.lvl)) b = ab; return b; };
  const worldOf = () => G().world;
  function pick(g, f, R) {     // ennemi vivant le plus proche, visible, avec ligne de vue si le monde la fournit
    const w = g.world, t0 = g.nearest(f, R); if (!t0) return null;
    if (!w.los || w.los(f.x, f.y, t0.x, t0.y)) return t0;
    const l = foes(g, f, f.x, f.y, R).sort((a, b) => dist(a, f) - dist(b, f));
    for (const t of l) if (g.visibleTo(f, t) && w.los(f.x, f.y, t.x, t.y)) return t;
    return t0;
  }
  function hitOnce(g, f, e, t, key, dmg, o) {     // un seul coup par cible, par clé et par entité (pas de double compte)
    o = o || {}; const id = (t.id != null ? t.id : g.F.indexOf(t)) + ':' + key; if (e.hit.has(id)) return false; e.hit.add(id);
    g.damage(t, dmg, f, 'bolt', {}); if (!t.alive) return true;
    if (o.kb) { const a = Math.atan2(t.y - (o.y != null ? o.y : f.y), t.x - (o.x != null ? o.x : f.x)); g.knock(t, Math.cos(a), Math.sin(a), o.kb); }
    if (o.stun) g.status(t, 'stun', o.stun);
    if (o.slow) slow(t, o.slow[0], o.slow[1]);
    spark(g, t.x, t.y, 8, '#cfe8ff'); return true;
  }
  const addE = (g, e) => { e.hit = new Set(); return add(g, e); };

  // =====================================================================================================
  // NIVEAU 2 : TÉLÉPORTATION DE FOUDRE
  // =====================================================================================================
  function castTp(f, ab) {
    const g = G(), P = VP.tp, L = (ab && ab.lvl) || 2, tg = pick(g, f, P.detect); if (!tg) return false;
    const dx = tg.x - f.x, dy = tg.y - f.y, d = Math.hypot(dx, dy) || 1, stop = P.stop + (tg.r || 20) * (tg.scale || 1) + f.r * (f.scale || 1);
    let ex = tg.x - dx / d * stop, ey = tg.y - dy / d * stop; if (g.world.solidAt(ex, ey)) { const q = g.world.nearFloor(ex, ey, 3); ex = q.x; ey = q.y; }
    f.vtp = true; f.st.invuln = Math.max(f.st.invuln || 0, P.shield); f.st.root = Math.max(f.st.root || 0, P.dur + 0.04);
    snd(f, 'el_tp'); g.fx('burst', f.x, f.y, { col: '#bfe6ff', n: 14, life: 0.4 }); g.fx('ring', f.x, f.y, { r: 40, col: '#6fb6ff', life: 0.25, w: 4 });
    return addE(g, { k: 'tp', f: f, tg: tg, x0: f.x, y0: f.y, x1: ex, y1: ey, seed: (Math.random() * 1e6) | 0, life: P.dur + 0.55, done: false, mid: false, ix: ex, iy: ey,
      update(g, e, dt) {
        if (!f.alive) { f.vtp = false; e.dead = true; return; }
        if (!e.done) {
          const u = Math.min(1, e.t / P.dur); f.x = e.x0 + (e.x1 - e.x0) * ease(u); f.y = e.y0 + (e.y1 - e.y0) * ease(u); f.kx = f.ky = 0;
          if (!e.mid && u > 0.4) { e.mid = true; snd(f, 'el_zap', 0.8); }
          if (u >= 1) {
            e.done = true; f.vtp = false; e.ix = f.x; e.iy = f.y; snd(f, 'el_tpimp'); g.shake(7);
            g.fx('ring', f.x, f.y, { r: P.impact, col: '#9fd4ff', life: 0.35, w: 6 }); g.fx('burst', f.x, f.y, { col: '#ffffff', n: 22, life: 0.5 });
            const ang = t => Math.atan2(t.y - f.y, t.x - f.x);
            if (tg.alive && dist(tg, f) <= P.impact) hitOnce(g, f, e, tg, 'p', P.dmg + 8 * (L - 1), { kb: P.knock, x: f.x, y: f.y, stun: 0.3 });
            for (const t of foes(g, f, f.x, f.y, P.impact)) if (t !== tg) hitOnce(g, f, e, t, 's', P.dmg2 + 4 * (L - 1), { kb: P.knock * 0.7, x: f.x, y: f.y });
            eventEnergy(g, f, f.x, f.y, 6);
          }
        }
        if (e.t >= e.life) e.dead = true;
      },
      top(c, g, e, time) {
        const sd = SEED(time) + e.seed, cx = e.done ? e.ix : f.x, cy = e.done ? e.iy : f.y, fade = e.done ? clamp(1 - (e.t - P.dur) / 0.5, 0, 1) : 1; if (fade <= 0) return;
        c.save(); c.globalCompositeOperation = 'lighter';
        // trajectoire visible : éclairs en faisceau entre le départ et la position courante
        for (let k = 0; k < 3; k++) drawBolt(c, e.x0, e.y0, cx, cy, sd * 3 + k * 17, 3.2 - k * 0.6, 12 - k * 3, k === 0 ? 3 : 0, fade * (k === 0 ? 1 : 0.7));
        if (!e.done) { const gr = c.createRadialGradient(cx, cy, 0, cx, cy, 34); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(110,180,255,.8)'); gr.addColorStop(1, 'rgba(40,80,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 34, 0, PI2); c.fill(); }
        else {
          const u = (e.t - P.dur) / 0.5, R = P.impact;
          const gr = c.createRadialGradient(cx, cy, 0, cx, cy, R * (0.3 + 0.7 * u)); gr.addColorStop(0, 'rgba(255,255,255,' + (0.9 * (1 - u)) + ')'); gr.addColorStop(1, 'rgba(60,120,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, R * (0.3 + 0.7 * u), 0, PI2); c.fill();
          c.lineWidth = 3; for (let k = 0; k < 3; k++) { const rr = R * (0.35 + 0.6 * u) * (1 - k * 0.18), a0 = sd * 0.7 + k * 2; for (let s = 0; s < 4; s++) { c.strokeStyle = k ? '#7fc2ff' : '#ffffff'; c.globalAlpha = fade * 0.9; c.beginPath(); c.arc(cx, cy, rr, a0 + s * PI / 2, a0 + s * PI / 2 + 0.9); c.stroke(); } }
          c.globalAlpha = fade; const r = mulberry(sd); for (let k = 0; k < 10; k++) { const a = r() * PI2, d0 = R * (0.2 + 0.7 * u * r()); c.fillStyle = '#ffffff'; c.fillRect(cx + Math.cos(a) * d0 - 1.5, cy + Math.sin(a) * d0 - 1.5, 3, 3); }
          // brève distorsion : anneau clair décalé
          c.globalAlpha = fade * 0.35; c.strokeStyle = '#d8eaff'; c.lineWidth = 10 * (1 - u); c.beginPath(); c.ellipse(cx, cy, R * (0.5 + 0.55 * u), R * (0.42 + 0.46 * u), 0, 0, PI2); c.stroke();
        }
        c.restore();
      }
    });
  }

  // =====================================================================================================
  // NIVEAU 3 : ORBE MAGNÉTIQUE ABSORBANTE
  // =====================================================================================================
  function spawnOrb(g, f, L) {
    const side = (f.face ? f.face.x : 1) >= 0 ? 1 : -1, ox = f.x - (f.face ? f.face.y : 0) * VP.orb.dist, oy = f.y + (f.face ? f.face.x : 1) * VP.orb.dist;
    f.orb = { x: ox, y: oy, energy: 0, ready: false, seen: new Set(), beams: [], flash: 0, pulse: 0, dying: false, dieT: 0, t: 0, L: L, life: L >= 4 ? 1e9 : VP.orb.life, drain: new Map(), side: side, hum: 0, absSnd: 0 };
    snd(f, 'el_orb'); g.fx('ring', ox, oy, { r: 40, col: '#9fd4ff', life: 0.4, w: 5 }); g.fx('burst', ox, oy, { col: '#ffffff', n: 16, life: 0.5 });
    return f.orb;
  }
  function castOrb(f, ab) {
    const g = G();
    if (f.orb && !f.orb.dying) { if (f.orb.ready) { orbBoom(f); return false; } if (f === g.player && WB.ui && WB.ui.toast) WB.ui.toast('Orbe en charge : ' + Math.round(f.orb.energy) + ' %', '#bfe6ff'); return false; }
    spawnOrb(g, f, ab.lvl); return true;
  }
  const E_OF = p => p.kind === 'bomb' ? VP.orb.eBomb : (p.kind === 'bullet' || p.kind === 'tbullet') ? VP.orb.eBullet : (p.kind === 'fire' || p.kind === 'flame') ? VP.orb.eFire : VP.orb.eProj;
  function hostile(f, o) { return o && o.team !== f.team && o !== f; }
  function absorbFx(g, f, o, x, y, E, snk) {
    gain(g, f, o, E, x, y); if (o.absSnd <= 0) { o.absSnd = 0.12; snd(f, snk || 'el_absorb', 0.8); }
  }
  function orbUpdate(g, f, dt, L) {
    const o = f.orb, P = VP.orb; o.t += dt; o.flash = Math.max(0, o.flash - dt); o.pulse = Math.max(0, o.pulse - dt * 2); o.absSnd -= dt; o.hum -= dt;
    for (const b of o.beams) b.t += dt; o.beams = o.beams.filter(b => b.t < 0.22);
    if (o.dying) { o.dieT += dt; if (o.dieT >= 0.8) f.orb = null; return; }
    // suit le personnage à distance latérale constante
    const fx = f.face ? f.face.x : 1, fy = f.face ? f.face.y : 1, tx = f.x - fy * P.dist * o.side + Math.sin(o.t * 1.7) * 3, ty = f.y + fx * P.dist * o.side + Math.cos(o.t * 2.1) * 3;
    const k = Math.min(1, dt * 7); o.x += (tx - o.x) * k; o.y += (ty - o.y) * k;
    if (o.hum <= 0) { o.hum = 0.9 + Math.random() * 0.6; snd(f, 'el_hum', 0.5); }
    o.life -= dt; if (o.life <= 0) { endOrb(g, f, o); return; }
    const R = P.absorb;
    // projectiles hostiles
    const ps = g.projs; if (ps && ps.length) for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; if (!p.owner || !hostile(f, p.owner) || Math.hypot(p.x - o.x, p.y - o.y) > R) continue; ps.splice(i, 1); absorbFx(g, f, o, p.x, p.y, E_OF(p)); }
    const ms = g.missiles; if (ms) for (const m of ms) if (!m.dead && hostile(f, m.owner) && Math.hypot(m.x - o.x, m.y - o.y) <= R) { m.dead = true; absorbFx(g, f, o, m.x, m.y, P.eMissile); g.fx('burst', m.x, m.y, { col: '#bfe6ff', n: 8, life: 0.3 }); }
    const cb = g.cbombs; if (cb) for (const b of cb) if (!b.dead && hostile(f, b.owner) && Math.hypot(b.x - o.x, b.y - o.y) <= R) { b.dead = true; absorbFx(g, f, o, b.x, b.y, P.eCbomb); g.fx('burst', b.x, b.y, { col: '#cfa8ff', n: 8, life: 0.3 }); }
    const dg = g.dag; if (dg) for (const d of dg) if (!d.dead && hostile(f, d.f) && Math.hypot(d.x - o.x, d.y - o.y) <= R) { d.dead = true; absorbFx(g, f, o, d.x, d.y, P.eDagger); }
    // invocations et constructions adverses : attirées, désagrégées, énergie convertie en charge
    o.dTick = (o.dTick || 0) - dt; const tick = o.dTick <= 0; if (tick) o.dTick = P.drainTick;
    const w = g.world;
    for (const t of g.F) {
      if (!t.alive || t.kind !== 'golem' || t.cl || t.team === f.team) continue; const d = Math.hypot(t.x - o.x, t.y - o.y); if (d > R) continue;
      if (d > 36) { const nx = t.x + (o.x - t.x) / d * P.pull * dt, ny = t.y + (o.y - t.y) / d * P.pull * dt; if (!w.solidAt(nx, ny)) { t.x = nx; t.y = ny; } }
      if (!o.drain.has(t)) { o.drain.set(t, 1); snd(f, 'el_absorbs', 0.9); }
      if (tick) { const a = Math.max(P.drainMin, t.maxhp * P.drainPct); const before = t.hp; g.damage(t, a, f, 'bolt', {}); const lost = Math.max(0, before - Math.max(0, t.hp)); gain(g, f, o, Math.max(1, lost * P.drainGain), t.x, t.y, true); o.beams.push({ x: t.x, y: t.y, t: 0 }); if (!t.alive) g.fx('burst', t.x, t.y, { col: '#bfe6ff', n: 20, life: 0.6 }); }
    }
    for (const tu of g.turrets) {
      if (!tu.owner || tu.owner.team === f.team || tu.life <= 0) continue; const d = Math.hypot(tu.x - o.x, tu.y - o.y); if (d > R) continue;
      if (!o.drain.has(tu)) { o.drain.set(tu, 1); snd(f, 'el_absorbs', 0.9); }
      if (tick) { const a = Math.max(P.drainMin, (tu.maxhp || 100) * P.drainPct); tu.hp -= a; if (tu.hp <= 0) tu.life = 0; gain(g, f, o, Math.max(1, a * P.drainGain), tu.x, tu.y, true); o.beams.push({ x: tu.x, y: tu.y, t: 0 }); }
    }
    if (o.drain.size > 30) for (const k of o.drain.keys()) if (k.alive === false || k.life <= 0) o.drain.delete(k);
    if (L < 4 && !o.ready) { /* l'énergie propre à l'orbe provient seulement des absorptions */ }
  }
  function endOrb(g, f, o) { if (o.dying) return; o.dying = true; o.dieT = 0; o.ready = false; snd(f, 'el_vanish'); g.fx('burst', o.x, o.y, { col: '#9fd4ff', n: 22, life: 0.7 }); }
  function orbBoom(f) {
    const g = G(), o = f.orb; if (!o || o.dying || !o.ready || !f.alive) return false; const P = VP.orb;
    const E = o.energy, dmg = P.boomBase + P.boomK * E, e = addE(g, { k: 'boom', f: f, x: o.x, y: o.y, R: P.boomR, life: 1.0, seed: (Math.random() * 1e6) | 0, update(g, e, dt) { if (e.t >= e.life) e.dead = true; },
      ground(c, g, e, time) { const u = clamp(e.t / 0.7, 0, 1); if (u >= 1) return; c.save(); c.globalCompositeOperation = 'lighter'; const R = e.R * ease(u), gr = c.createRadialGradient(e.x, e.y, R * 0.6, e.x, e.y, R); gr.addColorStop(0, 'rgba(60,110,255,0)'); gr.addColorStop(0.85, 'rgba(110,190,255,' + 0.45 * (1 - u) + ')'); gr.addColorStop(1, 'rgba(255,255,255,' + 0.8 * (1 - u) + ')'); c.fillStyle = gr; c.beginPath(); c.arc(e.x, e.y, R, 0, PI2); c.fill(); c.strokeStyle = 'rgba(255,255,255,' + (1 - u) + ')'; c.lineWidth = 8 * (1 - u) + 2; c.beginPath(); c.arc(e.x, e.y, R, 0, PI2); c.stroke(); c.restore(); },
      top(c, g, e, time) { const u = clamp(e.t / 0.6, 0, 1); if (u >= 1) return; const sd = SEED(time) + e.seed; c.save(); c.globalCompositeOperation = 'lighter';
        const fl = Math.max(0, 1 - e.t / 0.14); if (fl > 0) { const gr = c.createRadialGradient(e.x, e.y, 0, e.x, e.y, 100); gr.addColorStop(0, 'rgba(255,255,255,' + fl * 0.8 + ')'); gr.addColorStop(1, 'rgba(80,140,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(e.x, e.y, 100, 0, PI2); c.fill(); }
        const N = 16; for (let i = 0; i < N; i++) { const a = i / N * PI2 + (sd % 7) * 0.1, R = e.R * (0.35 + 0.65 * ease(u)); drawBolt(c, e.x + Math.cos(a) * 20, e.y + Math.sin(a) * 20, e.x + Math.cos(a) * R, e.y + Math.sin(a) * R, sd * 5 + i, 3.2 * (1 - u) + 0.8, 22, 2, 1 - u); }
        c.restore(); } });
    snd(f, 'el_boom'); g.shake(12); for (const t of foes(g, f, o.x, o.y, P.boomR)) hitOnce(g, f, e, t, 'b', dmg, { kb: P.boomKnock, x: o.x, y: o.y, stun: P.boomStun });
    for (const m of g.missiles || []) if (!m.dead && hostile(f, m.owner) && Math.hypot(m.x - o.x, m.y - o.y) < P.boomR) m.dead = true;
    o.energy = 0; o.ready = false; endOrb(g, f, o); f.orbCd = f.orb && f.orb.L >= 4 ? P.cd : 0; if (o.L >= 4) f.orbCd = P.cd; return true;
  }
  WB.orbBoom = orbBoom;

  function drawOrb(c, f, o, time) {
    const cx = o.x, cy = o.y, ch = clamp(o.energy / 100, 0, 1.5), full = o.ready, dieU = o.dying ? clamp(o.dieT / 0.8, 0, 1) : 0, appear = clamp(o.t / 0.4, 0, 1), sc = (1 - dieU) * (0.4 + 0.6 * ease(appear));
    if (sc <= 0.02) return; const R = (17 + 6 * Math.min(1, ch)) * sc, pul = 1 + 0.06 * Math.sin(time * (8 + ch * 10)) + o.pulse * 0.25, sd = SEED(time) + (f.id || 0) * 17;
    c.save(); c.translate(cx, cy);
    // distorsion de l'air autour de l'orbe : anneaux ondulants clairs
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) { c.strokeStyle = 'rgba(180,220,255,' + (0.14 + 0.06 * ch) + ')'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * PI2, rr = R * (2 + 0.35 * k) + Math.sin(a * 5 + time * 3 + k * 2) * 3; i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.92) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.92); } c.stroke(); }
    // aura magnétique
    const aur = c.createRadialGradient(0, 0, R * 0.4, 0, 0, R * (2.4 + 1.2 * Math.min(1, ch))); aur.addColorStop(0, 'rgba(120,190,255,' + (0.3 + 0.3 * ch) + ')'); aur.addColorStop(0.6, 'rgba(110,80,255,' + (0.08 + 0.1 * ch) + ')'); aur.addColorStop(1, 'rgba(40,60,200,0)'); c.fillStyle = aur; c.beginPath(); c.arc(0, 0, R * (2.4 + 1.2 * Math.min(1, ch)), 0, PI2); c.fill();
    // enveloppe sphérique
    const sh = c.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R * pul); sh.addColorStop(0, 'rgba(210,235,255,.95)'); sh.addColorStop(0.5, 'rgba(70,140,255,.55)'); sh.addColorStop(1, 'rgba(30,60,200,.25)'); c.fillStyle = sh; c.beginPath(); c.arc(0, 0, R * pul, 0, PI2); c.fill();
    c.strokeStyle = 'rgba(190,225,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R * pul, 0, PI2); c.stroke();
    // noyau
    const kr = R * (0.38 + 0.3 * Math.min(1, ch)), kg = c.createRadialGradient(0, 0, 0, 0, 0, kr * 1.7); kg.addColorStop(0, 'rgba(255,255,255,1)'); kg.addColorStop(0.45, 'rgba(' + (200 + Math.round(55 * Math.min(1, ch))) + ',230,255,.95)'); kg.addColorStop(1, 'rgba(70,140,255,0)'); c.fillStyle = kg; c.beginPath(); c.arc(0, 0, kr * 1.7, 0, PI2); c.fill();
    // arcs qui tournent autour du noyau (plus nombreux avec la charge)
    const na = 3 + Math.round(6 * Math.min(1, ch)) + (full ? 3 : 0), r = mulberry(sd * 3 + 1); c.lineCap = 'round';
    for (let i = 0; i < na; i++) { const a0 = time * (1.6 + 1.2 * ch) * (i % 2 ? -1 : 1) + i * PI2 / na, a1 = a0 + 0.9 + r() * 0.8, rr = R * (0.55 + 0.4 * r()); c.strokeStyle = i % 3 ? '#9fd4ff' : '#ffffff'; c.lineWidth = 1.4 + ch; c.beginPath(); for (let s = 0; s <= 7; s++) { const aa = a0 + (a1 - a0) * s / 7, q = rr + (s % 2 ? 3 : -3) * (0.5 + r()); s ? c.lineTo(Math.cos(aa) * q, Math.sin(aa) * q) : c.moveTo(Math.cos(aa) * q, Math.sin(aa) * q); } c.stroke(); }
    // filaments qui apparaissent et disparaissent
    const nf = 2 + Math.round(4 * Math.min(1, ch)); for (let i = 0; i < nf; i++) { if (r() < 0.45) continue; const a = r() * PI2, L2 = R * (1.2 + 0.9 * r() + (full ? 0.8 : 0)); drawBolt(c, Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, Math.cos(a) * L2, Math.sin(a) * L2, sd * 11 + i, 1.4 + ch * 0.6, 7, 1, 0.85); }
    // particules qui gravitent
    const np = 6 + Math.round(12 * Math.min(1, ch)); for (let i = 0; i < np; i++) { const a = time * (2 + 2.5 * ch) * (i % 2 ? 1 : -1) + i * 2.4, rr = R * (1.35 + 0.6 * ((i * 7) % 5) / 5) + Math.sin(time * 4 + i) * 3; c.fillStyle = i % 3 ? '#9fd4ff' : '#ffffff'; c.globalAlpha = 0.9; c.fillRect(Math.cos(a) * rr - 1.4, Math.sin(a) * rr * 0.9 - 1.4, 2.8, 2.8); } c.globalAlpha = 1;
    // charge maximale : signal visuel net
    if (full) { const q = 0.5 + 0.5 * Math.sin(time * 9); c.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * q) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R * (2.1 + 0.25 * q), 0, PI2); c.stroke(); }
    c.restore();
    // faisceaux d'absorption
    c.save(); c.globalCompositeOperation = 'lighter'; for (const b of o.beams) drawBolt(c, b.x, b.y, cx, cy, sd + (b.x | 0), 2.2, 8, 1, 1 - b.t / 0.22); c.restore();
    // jauge sous l'orbe
    if (!o.dying) { const w = 40, x = cx - w / 2, y = cy + R * 2.5 + 6; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x - 1, y - 1, w + 2, 7); c.fillStyle = full ? '#ffffff' : '#6fb6ff'; c.fillRect(x, y, w * clamp(o.energy / 100, 0, 1), 5); if (full) { c.strokeStyle = '#ffe27a'; c.lineWidth = 1.5; c.strokeRect(x - 1, y - 1, w + 2, 7); } }
  }

  // =====================================================================================================
  // NIVEAUX 4 ET 5 : MARTEAU (même modèle aux deux niveaux, N5 plus intense)
  // =====================================================================================================
  // Modèle : manche le long de +x depuis la prise (0,0), tête massive de x=38 à x=82. L5 = mêmes formes, gravures et arcs plus nombreux, noyau plus intense.
  function drawHammer(c, x, y, ang, s, L, time, glow) {
    const l5 = L >= 5, g2 = clamp(glow, 0, 1.4), r = mulberry(SEED(time) * 7 + (l5 ? 5 : 1));
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
    // aura (plus forte au N5)
    c.save(); c.globalCompositeOperation = 'lighter'; const ar = 62 + (l5 ? 26 : 0), ag = c.createRadialGradient(60, 0, 8, 60, 0, ar); ag.addColorStop(0, 'rgba(120,190,255,' + (0.16 + 0.14 * g2 + (l5 ? 0.1 : 0)) + ')'); ag.addColorStop(0.7, 'rgba(100,80,255,' + (0.1 + 0.1 * g2) + ')'); ag.addColorStop(1, 'rgba(40,60,200,0)'); c.fillStyle = ag; c.beginPath(); c.arc(60, 0, ar, 0, PI2); c.fill(); c.restore();
    // manche : fût sombre, bagues de métal, lanières, pommeau annelé
    c.lineCap = 'butt'; const hg = c.createLinearGradient(0, -5, 0, 5); hg.addColorStop(0, '#6a4a32'); hg.addColorStop(0.5, '#3a2a20'); hg.addColorStop(1, '#241810'); c.fillStyle = hg; c.strokeStyle = '#120c08'; c.lineWidth = 1.4; c.beginPath(); c.rect(-2, -4.6, 44, 9.2); c.fill(); c.stroke();
    for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? '#2a1a12' : '#8a6a4a'; c.lineWidth = 2; c.beginPath(); c.moveTo(3 + i * 5.5, -4.5); c.lineTo(7 + i * 5.5, 4.5); c.stroke(); }
    for (const bx of [10, 31]) { c.fillStyle = '#4a5568'; c.strokeStyle = '#1a2030'; c.lineWidth = 1; c.beginPath(); c.rect(bx, -5.8, 4.4, 11.6); c.fill(); c.stroke(); c.fillStyle = '#9fd4ff'; c.fillRect(bx + 1.4, -1.2, 1.6, 2.4); }
    c.fillStyle = '#3a4252'; c.strokeStyle = '#141a28'; c.lineWidth = 1.4; c.beginPath(); c.arc(-4, 0, 6.4, 0, PI2); c.fill(); c.stroke(); c.fillStyle = '#2a82ff'; c.beginPath(); c.arc(-4, 0, 2.4, 0, PI2); c.fill();
    c.strokeStyle = '#2a3040'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-9, 2); c.quadraticCurveTo(-18, 10, -10, 14); c.stroke();
    // tête : bloc massif en métal ancien, biseaux, plaques d'extrémité
    const hx0 = 38, hx1 = 82, hy = 19;
    const mg = c.createLinearGradient(0, -hy, 0, hy); mg.addColorStop(0, '#5b6578'); mg.addColorStop(0.25, '#343c4c'); mg.addColorStop(0.7, '#1f2430'); mg.addColorStop(1, '#2c3342');
    c.fillStyle = mg; c.strokeStyle = '#0c1018'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx0 + 5, -hy); c.lineTo(hx1 - 5, -hy); c.lineTo(hx1 + 2, -hy + 7); c.lineTo(hx1 + 2, hy - 7); c.lineTo(hx1 - 5, hy); c.lineTo(hx0 + 5, hy); c.lineTo(hx0 - 2, hy - 7); c.lineTo(hx0 - 2, -hy + 7); c.closePath(); c.fill(); c.stroke();
    // ailerons de foudre sur les flancs de la tête
    c.fillStyle = '#2a3040'; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(hx0 + 12, sg * hy); c.lineTo(hx0 + 22, sg * (hy + 9)); c.lineTo(hx1 - 22, sg * (hy + 9)); c.lineTo(hx1 - 12, sg * hy); c.closePath(); c.fill(); c.stroke(); }
    // plaques de frappe aux deux extrémités
    for (const px of [hx0 - 2, hx1 - 8]) { const pg = c.createLinearGradient(px, 0, px + 10, 0); pg.addColorStop(0, '#7c879c'); pg.addColorStop(1, '#3d4658'); c.fillStyle = pg; c.beginPath(); c.rect(px, -hy + 4, 10, 2 * hy - 8); c.fill(); c.stroke(); for (const ry of [-9, 9]) { c.fillStyle = '#c8d6f0'; c.beginPath(); c.arc(px + 5, ry, 1.5, 0, PI2); c.fill(); } }
    // biseau lumineux
    c.strokeStyle = 'rgba(170,205,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx0 + 6, -hy + 2.5); c.lineTo(hx1 - 6, -hy + 2.5); c.stroke();
    // gravures runiques lumineuses + motifs de foudre
    const cy0 = (hx0 + hx1) / 2; c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(120,200,255,' + (0.55 + 0.4 * g2) + ')'; c.lineWidth = 1.6; c.lineCap = 'round';
    const rn = l5 ? 9 : 5; for (let i = 0; i < rn; i++) { const rx = hx0 + 9 + (i + 0.5) * (hx1 - hx0 - 18) / rn, ty = i % 2 ? -hy + 5 : hy - 11, rr = mulberry(i * 31 + 7); c.beginPath(); c.moveTo(rx, ty); c.lineTo(rx + (rr() - 0.5) * 3, ty + 3 + rr() * 3); c.lineTo(rx + 3 + rr() * 2, ty + 5); c.lineTo(rx - 2, ty + 7); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,' + (0.7 + 0.3 * g2) + ')'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx0 + 8, 0); c.lineTo(cy0 - 12, -4); c.lineTo(cy0 - 8, 2); c.lineTo(cy0 - 4, -3); c.stroke(); c.beginPath(); c.moveTo(hx1 - 8, 0); c.lineTo(cy0 + 12, 4); c.lineTo(cy0 + 8, -2); c.lineTo(cy0 + 4, 3); c.stroke();
    // noyau énergétique central (hexagone)
    const cr = 8 + (l5 ? 3 : 0) + 2 * g2, cg = c.createRadialGradient(cy0, 0, 0, cy0, 0, cr * 2.2); cg.addColorStop(0, 'rgba(255,255,255,1)'); cg.addColorStop(0.4, 'rgba(120,200,255,.9)'); cg.addColorStop(1, 'rgba(50,100,255,0)'); c.fillStyle = cg; c.beginPath(); c.arc(cy0, 0, cr * 2.2, 0, PI2); c.fill();
    c.fillStyle = '#e8f6ff'; c.strokeStyle = '#6fb6ff'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; i ? c.lineTo(cy0 + Math.cos(a) * cr * 0.7, Math.sin(a) * cr * 0.7) : c.moveTo(cy0 + Math.cos(a) * cr * 0.7, Math.sin(a) * cr * 0.7); } c.closePath(); c.fill(); c.stroke();
    // arcs électriques qui parcourent la surface
    const na = (l5 ? 5 : 3) + Math.round(2 * g2); for (let i = 0; i < na; i++) { const x1 = hx0 + r() * (hx1 - hx0), y1 = (r() - 0.5) * 2 * hy, x2 = x1 + (r() - 0.5) * 30, y2 = (r() - 0.5) * 2 * (hy + 10); const pts = bolt(x1, y1, x2, y2, (r() * 1e5) | 0, 5, 4); c.strokeStyle = '#bfe6ff'; c.lineWidth = 1.6; strokePts(c, pts); c.strokeStyle = '#ffffff'; c.lineWidth = 0.8; strokePts(c, pts); }
    // N5 : couronne de runes qui flotte autour de la tête
    if (l5) { for (let i = 0; i < 8; i++) { const a = time * 1.4 + i * PI / 4, rx = cy0 + Math.cos(a) * 36, ry = Math.sin(a) * 30; c.strokeStyle = 'rgba(190,170,255,.85)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx - 2, ry - 3); c.lineTo(rx + 2, ry - 1); c.lineTo(rx - 1, ry + 2); c.lineTo(rx + 3, ry + 4); c.stroke(); } }
    c.restore(); c.restore();
  }

  function castHammer(f, ab) {
    const g = G(), L = Math.max(4, (ab && ab.lvl) || 4), P = VP.hammer[L >= 5 ? 5 : 4]; if (f.hm) return false;
    const tg = pick(g, f, P.detect); if (!tg) return false;
    const a = Math.atan2(tg.y - f.y, tg.x - f.x); f.face = { x: Math.cos(a), y: Math.sin(a) };
    const tot = VP.hammer.impactAt + VP.hammer.recover + (L >= 5 ? 0.4 : 0.15);
    f.hm = { t: 0, L: L, P: P, tot: tot, hit: false, s2: false, set: new Set(), S: null };
    f.st.root = Math.max(f.st.root || 0, VP.hammer.impactAt + 0.3);
    snd(f, 'el_hcharge'); addE(g, { k: 'cloud', f: f, life: tot + 0.4, R: P.impact, x: f.x, y: f.y, hold: tot,
      update(g, e, dt) { if (!f.alive || !f.hm) { if (e.t < e.hold) e.hold = e.t; } if (f.hm && f.hm.S) { e.x = f.hm.S.x; e.y = f.hm.S.y; } else { e.x = f.x + (f.face ? f.face.x : 1) * 34; e.y = f.y + (f.face ? f.face.y : 0) * 34; } if (e.t >= e.life) e.dead = true; },
      top(c, g, e, time) { cloud(c, e, time, f); } });
    return true;
  }
  function cloud(c, e, time, f) {     // nuage d'orage temporaire au-dessus de la zone ; les éclairs en partent
    const hm = f.hm, t = hm ? hm.t : e.hold + 0.1, I = VP.hammer.impactAt; const a = clamp((t - 0.15) / 0.45, 0, 1) * (hm ? 1 : clamp(1 - (e.t - e.hold) / 0.4, 0, 1)); if (a <= 0.02) return;
    const cx = e.x, cy = e.y - 210, W = e.R * 1.5, flash = hm && t > I && t < I + 0.35 ? (1 - (t - I) / 0.35) : 0, r = mulberry(((e.x | 0) % 97) + 3);
    c.save(); c.globalAlpha = a * 0.8;
    for (let i = 0; i < 12; i++) { const bx = cx + (r() - 0.5) * W, by = cy + (r() - 0.5) * 46, br = 38 + r() * 36 + Math.sin(time * 1.5 + i) * 3; const g2 = c.createRadialGradient(bx, by, 4, bx, by, br); g2.addColorStop(0, 'rgba(' + (34 + Math.round(90 * flash)) + ',' + (42 + Math.round(100 * flash)) + ',' + (78 + Math.round(120 * flash)) + ',.95)'); g2.addColorStop(1, 'rgba(18,22,50,0)'); c.fillStyle = g2; c.beginPath(); c.arc(bx, by, br, 0, PI2); c.fill(); }
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(150,200,255,' + (0.25 + 0.5 * flash) + ')'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const sd = SEED(time) + i * 5; const x1 = cx + (mulberry(sd)() - 0.5) * W * 0.8, y1 = cy + (mulberry(sd + 1)() - 0.5) * 30; drawBolt(c, x1, y1, x1 + (mulberry(sd + 2)() - 0.5) * 70, y1 + 24 + mulberry(sd + 3)() * 24, sd, 1.1, 5, 0, a * 0.6); }
    c.restore();
  }
  function hammerImpact(g, f, hm) {
    const P = hm.P, L = hm.L, S = { x: f.x + (f.face ? f.face.x : 1) * 34, y: f.y + (f.face ? f.face.y : 0) * 34 }; hm.S = S; hm.hit = true;
    const e = addE(g, { k: 'slam', f: f, x: S.x, y: S.y, R: P.impact, L: L, seed: (Math.random() * 1e6) | 0, life: 2.4, cracks: [],
      update(g, e, dt) { if (e.t >= e.life) e.dead = true; },
      ground(c, g, e, time) {
        const u = clamp(e.t / 0.55, 0, 1), fade = clamp(1 - (e.t - 0.9) / 1.4, 0, 1); c.save(); c.globalCompositeOperation = 'lighter';
        // lumière bleue au sol qui s'estompe
        const gl = c.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.R); gl.addColorStop(0, 'rgba(160,210,255,' + 0.3 * fade + ')'); gl.addColorStop(0.7, 'rgba(70,130,255,' + 0.12 * fade + ')'); gl.addColorStop(1, 'rgba(40,70,220,0)'); c.fillStyle = gl; c.beginPath(); c.arc(e.x, e.y, e.R, 0, PI2); c.fill();
        // onde de choc circulaire
        if (u < 1) { const R = e.R * ease(u); c.strokeStyle = 'rgba(255,255,255,' + (1 - u) + ')'; c.lineWidth = 10 * (1 - u) + 2; c.beginPath(); c.arc(e.x, e.y, R, 0, PI2); c.stroke(); c.strokeStyle = 'rgba(110,190,255,' + 0.8 * (1 - u) + ')'; c.lineWidth = 18 * (1 - u) + 2; c.beginPath(); c.arc(e.x, e.y, R * 0.92, 0, PI2); c.stroke(); }
        // fissures électriques qui s'étendent puis s'éteignent
        const ex = clamp(e.t / 0.4, 0, 1); c.lineCap = 'round'; for (const k of e.cracks) { const pts = k.pts, n = Math.max(2, Math.ceil(pts.length * ex)); c.strokeStyle = 'rgba(40,10,60,' + 0.7 * fade + ')'; c.lineWidth = 6; c.globalCompositeOperation = 'source-over'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(120,200,255,' + (0.7 + 0.3 * Math.sin(time * 30 + k.s)) * fade + ')'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); c.strokeStyle = 'rgba(255,255,255,' + fade + ')'; c.lineWidth = 1; c.stroke(); }
        c.restore();
      },
      top(c, g, e, time) { const fl = Math.max(0, 1 - e.t / 0.12) * 0.7; if (fl <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(e.x, e.y, 0, e.x, e.y, 105); gr.addColorStop(0, 'rgba(255,255,255,' + fl + ')'); gr.addColorStop(1, 'rgba(80,140,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(e.x, e.y, 105, 0, PI2); c.fill(); c.restore(); }
    });
    const nc = L >= 5 ? 11 : 8; for (let i = 0; i < nc; i++) { const a = i / nc * PI2 + Math.random() * 0.4, len = P.impact * (0.55 + 0.4 * Math.random()); e.cracks.push({ pts: bolt(S.x, S.y, S.x + Math.cos(a) * len, S.y + Math.sin(a) * len, (Math.random() * 1e6) | 0, 14, 9), s: i }); }
    snd(f, 'el_metal'); g.later(0.06, () => snd(f, 'el_thunder')); g.shake(L >= 5 ? 14 : 11);
    g.fx('ring', S.x, S.y, { r: P.impact, col: '#9fd4ff', life: 0.5, w: 8 }); g.fx('burst', S.x, S.y, { col: '#ffffff', n: 30, life: 0.7 });
    // PHASE 3 : onde au sol, tous les ennemis du grand rayon, un seul coup chacun
    const list = foes(g, f, f.x, f.y, P.impact);   // zone autour du personnage
    for (const t of list) hitOnce(g, f, e, t, 'g', P.ground, { kb: P.knock, x: S.x, y: S.y, stun: P.stun });
    eventEnergy(g, f, S.x, S.y, 5);
    // PHASE 4 : foudre céleste, un éclair par ennemi (au moins P.bolts), synchronisée avec les dégâts
    const tgts = list.slice().sort((a, b) => dist(a, f) - dist(b, f)).slice(0, 12), nb = Math.max(P.bolts, tgts.length);
    for (let i = 0; i < nb; i++) {
      let x, y, tg = tgts[i] || null;
      if (tg) { x = tg.x; y = tg.y; } else { const a = Math.random() * PI2, d = Math.sqrt(Math.random()) * P.impact * 0.85; x = f.x + Math.cos(a) * d; y = f.y + Math.sin(a) * d; }
      const delay = 0.1 + i * 0.07; addE(g, { k: 'sky', f: f, tg: tg, x: x, y: y, delay: delay, fired: false, life: delay + 0.5, seed: (Math.random() * 1e6) | 0, par: e,
        update(g, s, dt) {
          if (s.tg && s.tg.alive && !s.fired) { s.x = s.tg.x; s.y = s.tg.y; }
          if (!s.fired && s.t >= s.delay) {
            s.fired = true; snd({ x: s.x, y: s.y }, 'el_sky', 0.9); g.shake(4); g.fx('burst', s.x, s.y, { col: '#ffffff', n: 14, life: 0.45 }); g.fx('ring', s.x, s.y, { r: 50, col: '#9fd4ff', life: 0.25, w: 5 });
            for (const t of foes(g, f, s.x, s.y, 52)) hitOnce(g, f, s.par, t, 'sky', P.sky, { kb: 160, x: s.x, y: s.y - 30 });
            eventEnergy(g, f, s.x, s.y, 2);
          }
          if (s.t >= s.life) s.dead = true;
        },
        top(c, g, s, time) {
          const u = s.t - s.delay, cy0 = s.y - 230; if (u < -0.12) return; const fl = u < 0 ? 0.3 : clamp(1 - u / 0.34, 0, 1); if (fl <= 0) return;
          c.save(); c.globalCompositeOperation = 'lighter'; drawBolt(c, s.x + (mulberry(s.seed)() - 0.5) * 40, cy0, s.x, s.y, SEED(time) + s.seed, 4.5 * fl + 1, 26, 5, fl);
          const gr = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, 70 * (0.5 + 0.5 * fl)); gr.addColorStop(0, 'rgba(255,255,255,' + fl + ')'); gr.addColorStop(1, 'rgba(70,130,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(s.x, s.y, 70, 0, PI2); c.fill(); c.restore();
        } });
    }
    if (L >= 5) makePrint(g, f, S);
  }

  // ---------- empreinte magnétique (niveau 5) : piège autonome ----------
  function makePrint(g, f, S) {
    const P = VP.hammer[5].print, mine = (g.vt || []).filter(e => e.k === 'print' && e.f === f && !e.dead);
    while (mine.length >= P.max) { const o = mine.shift(); o.life = o.t + 0.01; o.quiet = true; }
    snd(f, 'el_print'); g.fx('ring', S.x, S.y, { r: P.detect, col: '#b09aff', life: 0.6, w: 5 });
    return addE(g, { k: 'print', f: f, x: S.x, y: S.y, life: P.life, tick: 0.2, inside: new Set(), seed: (Math.random() * 1e6) | 0, fil: [],
      update(g, e, dt) {
        if (e.t >= e.life) { if (!e.ended) { e.ended = true; if (!e.quiet) { snd({ x: e.x, y: e.y }, 'el_vanish'); g.fx('ring', e.x, e.y, { r: P.detect * 0.7, col: '#cdbbff', life: 0.5, w: 6 }); g.fx('burst', e.x, e.y, { col: '#ffffff', n: 24, life: 0.7 }); } } if (e.t >= e.life + 0.4) e.dead = true; return; }
        if (e.t < P.rise) return; const w = g.world, list = foes(g, f, e.x, e.y, P.detect), cur = new Set(); e.fil = [];
        e.tick -= dt; const doTick = e.tick <= 0; if (doTick) e.tick = P.tick;
        for (const t of list) {
          cur.add(t); if (!e.inside.has(t)) { snd({ x: t.x, y: t.y }, 'el_mag'); }
          const d = Math.hypot(t.x - e.x, t.y - e.y); if (d > 18) { const nx = t.x + (e.x - t.x) / d * P.pull * dt, ny = t.y + (e.y - t.y) / d * P.pull * dt; if (!w.solidAt(nx, t.y)) t.x = nx; if (!w.solidAt(t.x, ny)) t.y = ny; }
          slow(t, 0.45, 0.25); e.fil.push(t);
          if (doTick) { g.damage(t, P.dmg, f, 'bolt', {}); snd({ x: t.x, y: t.y }, 'el_shock', 0.8); spark(g, t.x, t.y, 6, '#cfe8ff'); eventEnergy(g, f, e.x, e.y, 1.5); }
        }
        e.inside = cur;
      },
      ground(c, g, e, time) { sealDraw(c, e, time, P); },
      top(c, g, e, time) {
        if (!e.fil || e.t >= e.life) return; c.save(); c.globalCompositeOperation = 'lighter'; const sd = SEED(time) + e.seed;
        for (const t of e.fil) if (t.alive) { drawBolt(c, e.x, e.y, t.x, t.y, sd + (t.x | 0), 2.4, 9, 2, 0.95); drawBolt(c, e.x + 16, e.y - 10, t.x, t.y, sd + 5 + (t.y | 0), 1.4, 7, 0, 0.6); }
        c.restore();
      } });
  }
  function sealDraw(c, e, time, P) {
    const rise = clamp(e.t / P.rise, 0, 1), left = e.life - e.t, blink = left < 1.6 ? (0.5 + 0.5 * Math.sin(time * 18)) : 1, end = e.t > e.life ? clamp(1 - (e.t - e.life) / 0.4, 0, 1) : 1, a = rise * blink * end; if (a <= 0.02) return;
    const R = P.detect * (0.6 + 0.4 * ease(rise)), pul = 0.5 + 0.5 * Math.sin(time * 3 + e.seed);
    c.save(); c.translate(e.x, e.y); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a;
    // aura lumineuse : on comprend que la zone est dangereuse
    const ag = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.08); ag.addColorStop(0, 'rgba(120,150,255,' + (0.14 + 0.06 * pul) + ')'); ag.addColorStop(0.75, 'rgba(90,120,255,' + (0.09 + 0.05 * pul) + ')'); ag.addColorStop(1, 'rgba(60,60,220,0)'); c.fillStyle = ag; c.beginPath(); c.arc(0, 0, R * 1.08, 0, PI2); c.fill();
    // cercles concentriques
    c.lineWidth = 2.4; for (const [k, w] of [[1, 3.4], [0.82, 2], [0.58, 2.6], [0.3, 2]]) { c.strokeStyle = k > 0.9 ? 'rgba(190,200,255,.95)' : 'rgba(120,190,255,.85)'; c.lineWidth = w; c.beginPath(); c.arc(0, 0, R * k, 0, PI2); c.stroke(); }
    // cercle externe en tirets qui tourne
    c.save(); c.rotate(time * 0.5); c.setLineDash([10, 8]); c.strokeStyle = 'rgba(210,200,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R * 0.92, 0, PI2); c.stroke(); c.setLineDash([]); c.restore();
    // inscriptions runiques entre les cercles 0,82 et 0,58
    const nr = 18, r0 = mulberry(e.seed | 1); c.strokeStyle = 'rgba(200,225,255,.95)'; c.lineWidth = 1.8; c.lineCap = 'round';
    for (let i = 0; i < nr; i++) { c.save(); c.rotate(i / nr * PI2 + time * 0.12); c.translate(R * 0.7, 0); const k = (r0() * 5) | 0; c.beginPath(); c.moveTo(0, -6); c.lineTo(0, 6); if (k === 0) { c.moveTo(0, -3); c.lineTo(5, 0); } else if (k === 1) { c.moveTo(-4, -5); c.lineTo(4, 0); c.lineTo(-4, 5); } else if (k === 2) { c.moveTo(-4, 0); c.lineTo(4, 0); } else if (k === 3) { c.moveTo(0, 0); c.lineTo(5, -4); c.moveTo(0, 2); c.lineTo(5, 6); } else { c.moveTo(-3, -4); c.lineTo(3, 4); } c.stroke(); c.restore(); }
    // motif géométrique : triangles croisés (sceau)
    c.save(); c.rotate(-time * 0.25); c.strokeStyle = 'rgba(150,170,255,.9)'; c.lineWidth = 2; for (let t = 0; t < 2; t++) { c.beginPath(); for (let i = 0; i < 3; i++) { const an = i * PI2 / 3 + t * PI / 3 - PI / 2, x = Math.cos(an) * R * 0.58, y = Math.sin(an) * R * 0.58; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); c.stroke(); } c.restore();
    // noyau central électrique
    const kr = R * 0.17 * (1 + 0.15 * pul), kg = c.createRadialGradient(0, 0, 0, 0, 0, kr * 2); kg.addColorStop(0, 'rgba(255,255,255,1)'); kg.addColorStop(0.4, 'rgba(120,190,255,.95)'); kg.addColorStop(1, 'rgba(60,100,255,0)'); c.fillStyle = kg; c.beginPath(); c.arc(0, 0, kr * 2, 0, PI2); c.fill();
    // arcs électriques qui circulent sur la surface (changent 10 fois par seconde)
    const sd = Math.floor(time * 10) + e.seed; for (let i = 0; i < 5; i++) { const r = mulberry(sd * 13 + i), a1 = r() * PI2, a2 = a1 + 0.5 + r() * 0.9, k1 = [0.3, 0.58, 0.82, 1][(r() * 4) | 0]; const p = bolt(Math.cos(a1) * R * k1, Math.sin(a1) * R * k1, Math.cos(a2) * R * k1, Math.sin(a2) * R * k1, sd + i, 8, 6); c.strokeStyle = '#bfe6ff'; c.lineWidth = 2; strokePts(c, p); c.strokeStyle = '#ffffff'; c.lineWidth = 0.9; strokePts(c, p); }
    c.restore();
  }

  // ---------- pose du marteau pendant la frappe ----------
  function hammerPose(f, hm, time) {
    const P = VP.hammer, t = hm.t, I = P.impactAt, face = f.face || { x: 1, y: 0 }, fa = Math.atan2(face.y, face.x), hand = { x: f.x + face.x * 12, y: f.y - 2 };
    const lift = 36, up = -PI / 2; let d = up - fa; while (d > PI) d -= PI2; while (d < -PI) d += PI2;
    const S = hm.S || { x: f.x + face.x * 34, y: f.y + face.y * 34 }, k = 1.2;
    const grip = (s) => ({ x: S.x - face.x * (60 * s - 4), y: S.y - face.y * (60 * s - 4) });
    if (t < P.prep) { const u = ease(t / P.prep); return { x: hand.x, y: hand.y - lift * u, ang: fa + d * u, s: 1 + 0.35 * u, glow: 0.3 + 0.3 * u }; }
    if (t < I) { const u = (t - P.prep) / (I - P.prep); return { x: hand.x + Math.sin(time * 55) * 1.2 * u, y: hand.y - lift + Math.cos(time * 63) * 1.2 * u, ang: up + Math.sin(time * 47) * 0.02, s: 1.35 + 0.12 * u, glow: 0.6 + 0.8 * u }; }
    if (t < I + 0.12) { const u = ease((t - I) / 0.12), e = grip(k), a0 = { x: hand.x, y: hand.y - lift }; return { x: a0.x + (e.x - a0.x) * u, y: a0.y + (e.y - a0.y) * u, ang: up + (fa - up + (d < 0 ? 0 : 0)) * u, s: 1.47 - (1.47 - k) * u, glow: 1.4 }; }
    if (t < I + 0.5) { const e = grip(k), u = (t - I - 0.12) / 0.38; return { x: e.x, y: e.y, ang: fa, s: k, glow: 1.2 - 0.6 * u }; }
    const e = grip(k), u = ease(clamp((t - I - 0.5) / Math.max(0.05, hm.tot - I - 0.5), 0, 1)); return { x: e.x + (hand.x - e.x) * u, y: e.y + (hand.y - e.y) * u, ang: fa + u * PI2 * 0.5, s: k - (k - 1) * u, glow: 0.6 };
  }
  function hammerUpdate(g, f, dt) {
    const hm = f.hm, P = VP.hammer; hm.t += dt; if (!f.alive) { f.hm = null; return; }
    if (hm.t < P.impactAt + 0.3) f.st.root = Math.max(f.st.root || 0, 0.08);
    if (!hm.s2 && hm.t >= P.prep) { hm.s2 = true; snd(f, 'el_hcharge2'); g.fx('ring', f.x, f.y, { r: 70, col: '#6fb6ff', life: 0.4, w: 4 }); }
    if (!hm.hit && hm.t >= P.impactAt) { hammerImpact(g, f, hm); g.later(0.4, () => snd(f, 'el_reson', 0.8)); }
    if (hm.t >= hm.tot) f.hm = null;
  }

  // =====================================================================================================
  // BOUCLE PRINCIPALE, DESSIN, DÉFINITION DE LA CAPACITÉ
  // =====================================================================================================
  function update(g, dt) {
    const a = g.vt; if (a && a.length) { for (const e of a) { e.t += dt; if (!e.dead) e.update(g, e, dt); } g.vt = a.filter(e => !e.dead); if (g.vt.length > 260) g.vt.splice(0, g.vt.length - 260); }
    for (const f of g.F) {
      if (!f.slots) continue;
      if (!f.alive) { if (f.orb) f.orb = null; if (f.hm) f.hm = null; f.vtp = false; continue; }
      const sl = slotOf(f), L = sl ? sl.lvl : 0;
      if (f.orbCd > 0) f.orbCd -= dt;
      if (f.orb) { if (!sl && !f.orb.dying) endOrb(g, f, f.orb); orbUpdate(g, f, dt, L || f.orb.L); }
      else if (sl && L >= 4 && !(f.orbCd > 0)) spawnOrb(g, f, L);
      if (f.hm) hammerUpdate(g, f, dt);
      const o = f.orb;
      if (o && !o.dying && o.ready && f.kind !== 'player') { o.rt = (o.rt || 0) + dt; if (o.rt > 7 || foes(g, f, o.x, o.y, VP.orb.boomR * 0.7).length >= 1 && o.rt > 0.8) orbBoom(f); }
    }
  }
  function drawTop(c, g, time) {
    const a = g.vt; if (a) for (const e of a) if (e.top && !e.dead) e.top(c, g, e, time);
    for (const f of g.F) {
      if (!f.alive) continue;
      if (f.orb) drawOrb(c, f, f.orb, time);
      if (f.hm) { const hm = f.hm, p = hammerPose(f, hm, time);
        if (hm.t > VP.hammer.prep && hm.t < VP.hammer.impactAt) { const S = hm.S || { x: f.x + (f.face ? f.face.x : 1) * 34, y: f.y + (f.face ? f.face.y : 0) * 34 }, u = (hm.t - VP.hammer.prep) / (VP.hammer.impactAt - VP.hammer.prep); c.save(); c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(S.x, S.y, 0, S.x, S.y, 90 * u + 20); gr.addColorStop(0, 'rgba(150,210,255,' + 0.5 * u + ')'); gr.addColorStop(1, 'rgba(60,110,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(S.x, S.y, 90 * u + 20, 0, PI2); c.fill(); c.restore(); }
        drawHammer(c, p.x, p.y, p.ang, p.s, hm.L, time, p.glow); }
    }
  }
  function drawGround(c, g, time) { const a = g.vt; if (a) for (const e of a) if (e.ground && !e.dead) e.ground(c, g, e, time); }
  const upd = WB.updateHands, drw = WB.drawHands, trl = WB.drawTrails;
  WB.updateHands = function (dt) { upd(dt); update(WB.G, dt); };
  WB.drawTrails = function (c, g, time) { trl(c, g, time); drawGround(c, g, time); };
  WB.drawHands = function (c, g, time) { drw(c, g, time); drawTop(c, g, time); };
  WB.voltInfo = f => (f && f.orb && !f.orb.dying) ? { pc: Math.round(f.orb.energy), ready: !!f.orb.ready } : null;

  // ---------- définition de la capacité (identifiant interne : bolt) ----------
  const D = A.bolt, HAM = L => VP.hammer[L >= 5 ? 5 : 4];
  D.name = 'Électricité'; D.type = 'aim';
  D.range = L => L <= 1 ? VP.whip.detect : L === 2 ? VP.tp.detect : L === 3 ? VP.orb.detect : HAM(L).detect;
  D.cd = L => [0, VP.whip.cd, VP.tp.cd, VP.orb.cd, VP.hammer[4].cd, VP.hammer[5].cd][clamp(L, 1, 5)] / 0.65;
  D.desc = 'Maître de la foudre. 1 : fouet électrique. 2 : transformation en éclair. 3 : orbe magnétique qui absorbe les attaques. 4 : marteau et foudre céleste. 5 : marteau du jugement et empreinte magnétique.';
  D.cast = function (f, ab) { const L = ab.lvl; if (L <= 1) return !!castWhip(f, ab); if (L === 2) return !!castTp(f, ab); if (L === 3) return castOrb(f, ab); return castHammer(f, ab); };
  D.ai = { max: L => D.range(L), min: 0, cond: (f, ab) => ab.lvl !== 3 || !f.orb };
  WB.VOLT = { VP: VP, bolt: bolt, drawBolt: drawBolt, drawHammer: drawHammer, castWhip: castWhip, castTp: castTp, spawnOrb: spawnOrb, orbBoom: orbBoom, castHammer: castHammer };
})(window.WB);
