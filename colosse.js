'use strict';
// Colosse des Glaciers : gardien en pixel art (corps, armure, maillet dessinés avec SpriteForge, voir img/colosse_sheet.png)
// et ses trois capacités exclusives : Armure glaciaire, Éruption glaciaire, Avalanche.
window.WB = window.WB || {};
(function (WB) {
  const H = WB.exH, PI2 = Math.PI * 2, clamp = H.clamp;
  const FR = { idle: 0, walk: 4, armor: 8, erupt: 11, aval: 15, hurt: 18 };   // index des images dans la feuille
  WB.colossePose = function (f, tl) { let tot = 0; for (const s of tl) tot += s[1]; f.exPose = { tl: tl, t0: WB.G.t, tot: tot }; };
  function poseFrame(p) {
    if (!p) return -1; const t = WB.G.t - p.t0; if (t > p.tot) return -1; let a = 0; for (const s of p.tl) { a += s[1]; if (t <= a) return s[0]; } return -1;
  }
  // dessin du combattant (appelé par WB.drawSpecial)
  WB.drawColosse = function (ctx, x, y, s, o) { return WB.drawGarde(ctx, x, y, s, o, 'colosse'); };
  const snd = (n, v) => H.snd(n, v);
  const fxCol = '#9be8fa';

  // ---------- 1. Armure glaciaire : bouclier orbital persistant jusqu'à sa destruction ----------
  const ARM = { hp: 150, red: 0.9, dur: 0.35, breakRadius: 168, breakDmg: 48, breakKnock: 560, breakStun: 0.75 };
  WB.exArmorHit = function (t, amt) {
    const a = t.exArmor; if (!a || a.hp <= 0) return amt;
    const take = amt * a.red; a.hp -= take; a.flash = 0.18; a.hits = (a.hits || 0) + 1;
    WB.exShards(WB.G, t.x, t.y, 3, 160, { s: 10, up: 60 }); snd('gl_armorhit', 0.4);
    if (a.hp <= 0) { a.hp = 0; a.broken = true; }
    return amt - take;
  };
  WB.exRegister('armure', { name: 'Armure glaciaire', col: '#8fd3ff', rech: 12, tier: 'mini', dmg: 0 }, function (f, aim, c) {
    f.exArmor = { hp: ARM.hp * (1 + 0.1 * ((f.level || 1) - 1)), max: ARM.hp * (1 + 0.1 * ((f.level || 1) - 1)), red: ARM.red, flash: 0 };
    WB.colossePose(f, [[FR.armor, 0.18], [FR.armor + 1, 0.22], [FR.armor + 2, ARM.dur]]);
    H.add({ k: 'armorFx', owner: f, ab: 'armure', keep: true, life: ARM.dur + 1, x: f.x, y: f.y });
    WB.exShards(WB.G, f.x, f.y, 14, 260, { s: 14 }); snd('gl_armor', 0.7); f.excl.busy = 0.3;
  });
  WB.EXK.armorFx = {
    upd: function (e, dt, f, G) {
      e.x = f.x; e.y = f.y; const a = f.exArmor; if (!a || !f.alive) { if (f.exArmor) f.exArmor = null; return true; }
      if (a.flash > 0) a.flash -= dt;
      if (a.hp <= 0) {
        f.exArmor = null; f.exPose = null;
        WB.exShards(G, f.x, f.y, 34, 420, { s: 20, up: 190 });
        G.fx('burst', f.x, f.y, { col: '#cdf6ff', n: 22, life: 0.7 });
        G.fx('ring', f.x, f.y, { r: ARM.breakRadius, col: '#bcecff', life: 0.65, w: 10 });
        for (const t of H.foes(f)) { const dx = t.x - f.x, dy = t.y - f.y, dist = Math.hypot(dx, dy) || 1; if (dist <= ARM.breakRadius + t.r) { H.hit(f, t, ARM.breakDmg, { ab: 'armure', mul: 1 }, ARM.breakKnock, dx / dist, dy / dist); G.status(t, 'stun', ARM.breakStun, 'ice'); } }
        G.shake(10); snd('gl_armorbreak', 0.9); e.burstT = 1; return true;
      }
      return false;
    },
    ground: function (c, e, time) { const f = e.owner, a = f.exArmor; if (!a) return; c.save(); c.globalAlpha = 0.25 + 0.1 * Math.sin(time * 6) + (a.flash > 0 ? 0.3 : 0); const g = c.createRadialGradient(f.x, f.y, 8, f.x, f.y, 70 * f.scale); g.addColorStop(0, 'rgba(160,230,255,.7)'); g.addColorStop(1, 'rgba(60,140,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, 70 * f.scale, 0, PI2); c.fill(); c.restore(); },
    top: function (c, e, time) {
      const f = e.owner, a = f.exArmor; if (!a) return; const pr = a.hp / a.max, sz = 112 * f.scale;
      const alpha = 1;
      WB.fxSprite(c, 'plates', Math.floor(time * 7) % 4, f.x, f.y - 6 * f.scale, sz, sz, 0.42 * alpha);
      c.save(); c.globalAlpha = 0.88; c.strokeStyle = '#bcecff'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(f.x, f.y - 3 * f.scale, 66 * f.scale, 43 * f.scale, 0, 0, PI2); c.stroke();
      for (let i = 0; i < 4; i++) { const a0 = time * 1.9 + i * PI2 / 4, ox = Math.cos(a0) * 66 * f.scale, oy = Math.sin(a0) * 43 * f.scale - 3 * f.scale; c.save(); c.translate(f.x + ox, f.y + oy); c.rotate(a0 + Math.PI / 4); c.fillStyle = pr > 0.3 ? '#bcecff' : '#ffb4a3'; c.strokeStyle = '#f2fdff'; c.beginPath(); c.moveTo(0, -15 * f.scale); c.lineTo(9 * f.scale, 0); c.lineTo(0, 15 * f.scale); c.lineTo(-9 * f.scale, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); }
      c.restore();
      if (pr < 0.6) WB.fxSprite(c, 'crack', 0, f.x, f.y + 4, 62 * f.scale, 62 * f.scale, (0.75 - pr) * 1.1 * alpha);
      if (pr < 0.3) WB.fxSprite(c, 'crack', 2, f.x - 6, f.y - 14, 54 * f.scale, 54 * f.scale, 0.9 * alpha);
      if (a.flash > 0) { c.save(); c.globalAlpha = a.flash * 3; c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y, 36 * f.scale, 0, PI2); c.stroke(); c.restore(); }
      // barre de solidité discrète au-dessus de la tête
      c.save(); c.globalAlpha = 0.9 * alpha; c.fillStyle = 'rgba(8,16,40,.7)'; c.fillRect(f.x - 26, f.y - 78 * f.scale, 52, 6); c.fillStyle = pr > 0.3 ? '#9be8fa' : '#ff9a7a'; c.fillRect(f.x - 25, f.y - 78 * f.scale + 1, 50 * pr, 4); c.restore();
    }
  };

  // ---------- 2. Éruption glaciaire : fissure centrale, trois anneaux de pics qui jaillissent l'un après l'autre ----------
  const ER = { wind: 0.7, dmg: 30, rings: [[8, 85], [12, 165], [16, 245]], gap: 0.17 };
  WB.exRegister('eruption', { name: 'Éruption glaciaire', col: '#7fd0ff', rech: 6.5, tier: 'mini', dmg: ER.dmg }, function (f, aim, c) {
    const e = H.add({ k: 'erupt', owner: f, ab: 'eruption', keep: true, x: f.x, y: f.y, life: ER.wind + 3.2, mul: c.mul, locked: false, spikes: null, slam: false, seed: Math.random() * 9 });
    WB.colossePose(f, [[FR.erupt, 0.35], [FR.erupt + 1, 0.35]]);
    f.excl.busy = ER.wind + 0.55; snd('gl_charge', 0.7);
  });
  function eruptSpikes(e) {
    const L = []; ER.rings.forEach((r, ri) => { for (let k = 0; k < r[0]; k++) { const a = k / r[0] * PI2 + ri * 0.28; L.push({ x: e.x + Math.cos(a) * r[1], y: e.y + Math.sin(a) * r[1] * 0.92, ring: ri, sc: 0.8 + Math.random() * 0.45 + ri * 0.08, done: false }); } });
    return L;
  }
  WB.EXK.erupt = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      if (!e.locked && e.t < ER.wind) { e.x = f.x; e.y = f.y; e.spikes = eruptSpikes(e); }
      if (!e.slam && e.t >= ER.wind) {
        e.slam = true; e.locked = true; e.spikes = eruptSpikes(e); WB.colossePose(f, [[FR.erupt + 2, 0.22], [FR.erupt + 3, 0.5]]); G.shake(9); snd('gl_slam', 0.9);
        G.fx('ring', e.x, e.y, { r: 120, col: '#cdf6ff', life: 0.5, w: 8 }); WB.exShards(G, e.x, e.y, 18, 380, { s: 16, up: 120 }); e.hit = {};
      }
      if (e.slam) for (const s of e.spikes) {
        if (s.done || e.t < ER.wind + s.ring * ER.gap) continue; s.done = true; s.t0 = e.t;
        for (const t of H.foes(f)) { const d = Math.hypot(t.x - s.x, t.y - s.y); if (d < 46 + t.r * 0.4 && !e.hit[t.id]) { e.hit[t.id] = 1; H.hit(f, t, ER.dmg, e, 330, (t.x - s.x) / (d || 1), (t.y - s.y) / (d || 1)); WB.exSlow(t, 1.2, 0.4, 'ice'); } }
        WB.exShards(G, s.x, s.y, 3, 260, { s: 12, up: 160 }); if (Math.random() < 0.35) snd('gl_spike', 0.35);
      }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      const a = e.t < ER.wind ? clamp(e.t / ER.wind, 0, 1) : clamp(1 - (e.t - ER.wind - 1.2) / 1.8, 0, 1);
      WB.fxSprite(c, 'crack', Math.floor(e.seed) % 3, e.x, e.y, 560, 560, 0.85 * a * (e.slam ? 1 : 0.5));
      if (e.t < ER.wind && e.spikes) for (const s of e.spikes) { c.save(); c.globalAlpha = 0.35 + 0.35 * Math.sin(time * 18 + s.ring); c.strokeStyle = fxCol; c.lineWidth = 3; c.beginPath(); c.ellipse(s.x, s.y, 26, 14, 0, 0, PI2); c.stroke(); c.restore(); }
      if (e.t < ER.wind) { c.save(); c.globalAlpha = 0.5 * clamp(e.t / ER.wind, 0, 1); c.strokeStyle = '#ffffff'; c.lineWidth = 4; const R = 260 * (1 - clamp(e.t / ER.wind, 0, 1) * 0.0); c.beginPath(); c.arc(e.x, e.y, 90 + 160 * clamp(e.t / ER.wind, 0, 1), 0, PI2); c.stroke(); c.restore(); }
    },
    top: function (c, e) {
      if (!e.slam || !e.spikes) return;
      const order = e.spikes.filter(s => s.done).sort((p, q) => p.y - q.y);
      for (const s of order) {
        const u = e.t - s.t0, stay = 1.35;
        let fr, al = 1; if (u < 0.2) fr = Math.floor(u / 0.2 * 5.99); else if (u < stay) fr = 5; else { fr = 6 + Math.min(2, Math.floor((u - stay) / 0.16)); if (u > stay + 0.5) al = clamp(1 - (u - stay - 0.5) / 0.3, 0, 1); }
        if (al <= 0) continue; const w = 78 * s.sc, h = 117 * s.sc;
        WB.fxSprite(c, 'spike', fr, s.x, s.y + 10, w, h, al, 0, 'b');
        if (u < 0.22) WB.fxSprite(c, 'burst', Math.floor(u / 0.22 * 5.99), s.x, s.y, 74 * s.sc, 74 * s.sc, 0.9);
      }
    }
  };

  // ---------- 3. Avalanche : neige qui s'accumule, grande vague de neige et de glace qui traverse l'arène ----------
  const AV = { wind: 0.95, len: 820, speed: 640, width: 240, dmg: 52, knock: 760, stun: 1.7 };
  WB.exRegister('avalanche', { name: 'Avalanche', col: '#d8f2ff', rech: 8, tier: 'mini', dmg: AV.dmg }, function (f, aim, c) {
    const d = Math.hypot(aim.x, aim.y) || 1;
    H.add({ k: 'aval', owner: f, ab: 'avalanche', keep: true, x: f.x, y: f.y, dx: aim.x / d, dy: aim.y / d, life: AV.wind + AV.len / AV.speed + 0.9, mul: c.mul, fired: false, seed: Math.random() * 50 });
    WB.colossePose(f, [[FR.aval, AV.wind]]); f.excl.busy = AV.wind + 0.4; snd('gl_charge', 0.6);
  });
  WB.EXK.aval = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      if (e.t < AV.wind) {   // la neige s'accumule devant le colosse
        e.x = f.x; e.y = f.y; const fx = e.x + e.dx * 70, fy = e.y + e.dy * 70 - 10;
        if (Math.random() < 0.9) { const a = Math.random() * PI2, r = 90 + Math.random() * 60; G.exp = G.exp || []; G.exp.push({ k: 'd', x: fx + Math.cos(a) * r, y: fy + Math.sin(a) * r * 0.7, vx: -Math.cos(a) * r * 2.2, vy: -Math.sin(a) * r * 1.5, g: 0, life: 0.45, t: 0, s: 3 }); }
      } else {
        if (!e.fired) { e.fired = true; e.hit = {}; e.x = f.x + e.dx * 60; e.y = f.y + e.dy * 60; WB.colossePose(f, [[FR.aval + 1, 0.3], [FR.aval + 2, 0.5]]); G.shake(8); snd('gl_ava', 0.9); }
        const s = Math.min(AV.len, AV.speed * (e.t - AV.wind)); e.s = s;
        for (const t of H.foes(f)) {
          const rx = t.x - e.x, ry = t.y - e.y, al = rx * e.dx + ry * e.dy, pp = -rx * e.dy + ry * e.dx;
          if (!e.hit[t.id] && Math.abs(pp) < AV.width / 2 + t.r * 0.5 && al > s - 120 && al < s + 30) { e.hit[t.id] = 1; H.hit(f, t, AV.dmg, e, AV.knock, e.dx, e.dy); G.status(t, 'stun', AV.stun, 'ice'); WB.exSlow(t, 1.4, 0.5, 'ice'); G.fx('burst', t.x, t.y, { col: '#e8f6ff', n: 12, life: 0.5 }); WB.exShards(G, t.x, t.y, 6, 320, { s: 14, up: 100 }); snd('gl_avahit', 0.6); }
        }
        if (s < AV.len) { const fx = e.x + e.dx * s, fy = e.y + e.dy * s; WB.exSnow(G, fx - e.dx * 40, fy - e.dy * 40, 6, 260, { dir: Math.atan2(-e.dy, -e.dx), spread: 1.2 }); if (Math.random() < 0.5) WB.exShards(G, fx + (Math.random() - 0.5) * AV.width, fy + (Math.random() - 0.5) * AV.width, 1, 200, { s: 14, up: 120, dir: Math.atan2(e.dy, e.dx), spread: 1.6 }); }
      }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      if (e.t < AV.wind) { const u = e.t / AV.wind; c.save(); c.translate(e.x, e.y); c.rotate(Math.atan2(e.dy, e.dx)); c.globalAlpha = 0.14 + 0.12 * Math.sin(time * 14) + u * 0.1; c.fillStyle = '#d8f2ff'; c.fillRect(40, -AV.width / 2, AV.len, AV.width); c.globalAlpha = 0.7; c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.setLineDash([16, 10]); c.strokeRect(40, -AV.width / 2, AV.len, AV.width); c.restore(); }
      else if (e.s != null) { const a = clamp(1 - (e.t - AV.wind - AV.len / AV.speed) / 0.9, 0, 1) * 0.55; if (a > 0) { c.save(); c.translate(e.x, e.y); c.rotate(Math.atan2(e.dy, e.dx)); c.globalAlpha = a; c.fillStyle = '#e8f6ff'; c.fillRect(0, -AV.width / 2, e.s, AV.width); c.restore(); } }
    },
    top: function (c, e, time) {
      if (!e.fired || e.s == null) return; const s = e.s, fade = clamp(1 - (e.t - AV.wind - AV.len / AV.speed) / 0.7, 0, 1); if (fade <= 0) return;
      for (let row = 2; row >= 0; row--) for (let i = -4; i <= 4; i++) {
        const along = s - row * 44 - Math.abs(Math.sin(i * 7.3 + e.seed)) * 26, perp = i * (AV.width / 8) + Math.sin(i * 3.1 + row) * 8; if (along < -20) continue;
        const px = e.x + e.dx * along - e.dy * perp, py = e.y + e.dy * along + e.dx * perp - Math.abs(Math.sin(time * 10 + i + row * 2)) * 8, sz = (118 + row * 10) * (0.85 + 0.1 * Math.sin(i * 2 + e.seed));
        WB.fxSprite(c, 'snow', (i + row + 8) % 4, px, py, sz, sz * 0.67, fade);
      }
    }
  };

  // icônes de la rangée de capacités
  WB.EXGLYPH.armure = function (c, h) { c.beginPath(); c.moveTo(0, -h * 0.85); c.lineTo(h * 0.7, -h * 0.45); c.lineTo(h * 0.55, h * 0.4); c.lineTo(0, h * 0.85); c.lineTo(-h * 0.55, h * 0.4); c.lineTo(-h * 0.7, -h * 0.45); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0, -h * 0.5); c.lineTo(0, h * 0.5); c.moveTo(-h * 0.4, -h * 0.05); c.lineTo(h * 0.4, -h * 0.05); c.stroke(); };
  WB.EXGLYPH.eruption = function (c, h) { for (const [x, k] of [[-0.55, 0.55], [0, 1], [0.55, 0.65]]) { c.beginPath(); c.moveTo(x * h - h * 0.2, h * 0.8); c.lineTo(x * h, h * 0.8 - h * 1.5 * k); c.lineTo(x * h + h * 0.2, h * 0.8); c.closePath(); c.fill(); } };
  WB.EXGLYPH.avalanche = function (c, h) { for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-h * 0.8, -h * 0.4 + k * h * 0.4); c.bezierCurveTo(-h * 0.3, -h * 0.9 + k * h * 0.4, h * 0.2, h * 0.1 + k * h * 0.4, h * 0.8, -h * 0.3 + k * h * 0.4); c.stroke(); } };
})(window.WB);
