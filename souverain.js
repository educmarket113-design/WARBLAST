'use strict';
// Souverain des Profondeurs Gelées (mini-boss) et Maître Absolu du Royaume des Glaces (boss suprême) : capacités exclusives.
window.WB = window.WB || {};
(function (WB) {
  const H = WB.exH, PI2 = Math.PI * 2, clamp = H.clamp, snd = (n, v) => H.snd(n, v), rnd = (a, b) => a + Math.random() * (b - a);
  const SF = WB.SHEETS.souverain.FR, BF = WB.SHEETS.boss.FR;
  function converge(G, x, y, n, R) { G.exp = G.exp || []; for (let i = 0; i < n && G.exp.length < 190; i++) { const a = Math.random() * PI2, r = R * rnd(0.6, 1); G.exp.push({ k: 'd', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8, vx: -Math.cos(a) * r * 2.6, vy: -Math.sin(a) * r * 2.1, g: 0, life: 0.38, t: 0, s: 3 }); } }
  function bigSpike(c, x, y, u, stay, sc) {   // pic géant (feuille de pics agrandie) : croissance, tenue, bris
    let fr, al = 1; if (u < 0.22) fr = Math.floor(u / 0.22 * 5.99); else if (u < stay) fr = 5; else { fr = 6 + Math.min(2, Math.floor((u - stay) / 0.16)); if (u > stay + 0.5) al = clamp(1 - (u - stay - 0.5) / 0.3, 0, 1); }
    if (al <= 0) return; WB.fxSprite(c, 'spike', fr, x, y + 10, 78 * sc, 117 * sc, al, 0, 'b'); if (u < 0.24) WB.fxSprite(c, 'burst', Math.floor(u / 0.24 * 5.99), x, y, 74 * sc, 74 * sc, 0.9);
  }
  function jag(x0, y0, x1, y1, n, amp) { const p = [[x0, y0]]; for (let i = 1; i < n; i++) { const u = i / n; p.push([x0 + (x1 - x0) * u + rnd(-amp, amp), y0 + (y1 - y0) * u + rnd(-amp, amp)]); } p.push([x1, y1]); return p; }

  // ======================= SOUVERAIN DES PROFONDEURS GELÉES =======================
  // 1. Épée du zéro absolu : cinq perforations successives, puis une entaille finale en croissant.
  const SW = { wind: 0.28, gap: 0.16, count: 5, thrustR: 320, thrustW: 88, thrustDmg: 5.5, slashR: 320, slashHalf: 1.18, slashDur: 0.30, slashDmg: 22 };
  const SW_SLASH_AT = SW.wind + (SW.count - 1) * SW.gap + 0.48;
  const SW_END = SW_SLASH_AT + SW.slashDur;
  WB.exRegister('epee0', { name: 'Épée du zéro absolu', col: '#9be8ff', rech: 7, tier: 'mini', dmg: SW.thrustDmg * SW.count + SW.slashDmg }, function (f, aim, c) {
    const a = Math.atan2(aim.y, aim.x);
    H.add({ k: 'epee0', owner: f, ab: 'epee0', keep: true, x: f.x, y: f.y, ang: a, life: SW_END + 1.45, mul: c.mul, nextPoke: 0, pokeFlash: 0, pokeT: -1, hitFinal: {}, trail: [] });
    WB.gPose(f, [[SF.sword, 0.22], [SF.sword + 1, 0.42], [SF.sword + 2, 0.48]]);
    f.excl.busy = SW_END + 0.28;
    snd('gl_summon', 0.8);
  });
  WB.EXK.epee0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      if (!f.alive) return true;
      e.x = f.x; e.y = f.y;
      if (e.t < SW.wind) {
        const T = H.nearestFoe(f, 700);
        if (T && e.t < SW.wind - 0.04) { const L = H.lead(T, 0.18); e.ang = Math.atan2(L.y - f.y, L.x - f.x); }
        converge(G, f.x, f.y - 40, 1, 52);
      }
      // Les cinq pointes sont espacées : chaque passage peut toucher à nouveau la même cible.
      while (e.nextPoke < SW.count && e.t >= SW.wind + e.nextPoke * SW.gap) {
        const index = e.nextPoke++, T = H.nearestFoe(f, 760), L = T ? H.lead(T, 0.12) : null; if (L) e.ang = Math.atan2(L.y - f.y, L.x - f.x); const a = e.ang, dx = Math.cos(a), dy = Math.sin(a), hitSet = {};
        e.pokeT = e.t; e.pokeFlash = 0.22; e.pokeIndex = index;
        for (const t of H.foes(f)) {
          const rx = t.x - f.x, ry = t.y - f.y, along = rx * dx + ry * dy, side = Math.abs(rx * -dy + ry * dx);
          if (along >= -12 && along <= SW.thrustR + t.r && side <= SW.thrustW + t.r * 0.45 && !hitSet[t.id]) {
            hitSet[t.id] = 1;
            H.hit(f, t, SW.thrustDmg, e, 35, dx, dy);
            WB.exShards(G, t.x, t.y, 5, 210, { s: 11, dir: a, spread: 0.55, up: 65 });
            G.fx('ring', t.x, t.y, { r: 36, col: '#d8f8ff', life: 0.24, w: 3 });
          }
        }
        G.shake(2.2); snd('gl_orbhit', 0.38);
      }
      e.pokeFlash = Math.max(0, e.pokeFlash - dt);
      // Après les cinq perforations rapides, l'épée balaie immédiatement un large arc de cercle.
      if (e.t >= SW_SLASH_AT) {
        const u = clamp((e.t - SW_SLASH_AT) / SW.slashDur, 0, 1);
        if (!e.slashStarted) { const T = H.nearestFoe(f, 760); if (T) { const L = H.lead(T, 0.16); e.ang = Math.atan2(L.y - f.y, L.x - f.x); } }
        e.slashU = u;
        e.cur = e.ang - SW.slashHalf + 2 * SW.slashHalf * u;
        e.trail.push(e.cur); if (e.trail.length > 24) e.trail.shift();
        if (!e.slashStarted) { e.slashStarted = true; G.shake(8); snd('gl_slash', 0.85); }
        for (const t of H.foes(f)) {
          if (e.hitFinal[t.id]) continue;
          const rx = t.x - f.x, ry = t.y - f.y, d = Math.hypot(rx, ry);
          let da = Math.atan2(ry, rx) - e.cur;
          while (da > Math.PI) da -= PI2; while (da < -Math.PI) da += PI2;
          if (d <= SW.slashR + t.r && Math.abs(da) <= 0.18 + t.r / Math.max(180, d) * 0.12) {
            e.hitFinal[t.id] = 1;
            H.hit(f, t, SW.slashDmg, e, 260, Math.cos(e.cur), Math.sin(e.cur));
            WB.exSlow(t, 1.4, 0.48, 'ice');
            WB.exShards(G, t.x, t.y, 13, 380, { s: 15, dir: e.cur, spread: 1.0, up: 125 });
            G.fx('ring', t.x, t.y, { r: 76, col: '#cdf6ff', life: 0.38, w: 6 });
          }
        }
        if (u < 1) WB.exShards(G, f.x + Math.cos(e.cur) * SW.slashR * 0.88, f.y + Math.sin(e.cur) * SW.slashR * 0.88, 2, 260, { s: 12, dir: e.cur, spread: 0.35, up: 75 });
      }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      const f = e.owner;
      c.save(); c.translate(f.x, f.y);
      if (e.t < SW.wind) {
        const u = clamp(e.t / SW.wind, 0, 1), dx = Math.cos(e.ang), dy = Math.sin(e.ang);
        c.globalAlpha = 0.18 + 0.34 * u; c.strokeStyle = '#a8edff'; c.lineWidth = 4; c.setLineDash([13, 10]);
        c.beginPath(); c.moveTo(dx * 28, dy * 28); c.lineTo(dx * SW.thrustR, dy * SW.thrustR); c.stroke(); c.setLineDash([]);
        c.globalAlpha = 0.55 * u; c.fillStyle = '#dffaff'; c.beginPath(); c.arc(0, 0, 38 + 18 * u, 0, PI2); c.fill();
      }
      if (e.pokeFlash > 0) {
        const dx = Math.cos(e.ang), dy = Math.sin(e.ang), u = e.pokeFlash / 0.22;
        c.globalAlpha = 0.9 * u; c.strokeStyle = '#e9fbff'; c.lineWidth = 13 * u + 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(dx * 22, dy * 22); c.lineTo(dx * (SW.thrustR - 10), dy * (SW.thrustR - 10)); c.stroke();
        c.strokeStyle = '#62cfff'; c.lineWidth = 4 * u; c.beginPath(); c.moveTo(dx * 25, dy * 25); c.lineTo(dx * SW.thrustR, dy * SW.thrustR); c.stroke();
      }
      if (e.t >= SW_SLASH_AT) {
        const u = clamp((e.t - SW_SLASH_AT) / SW.slashDur, 0, 1), a0 = e.ang - SW.slashHalf, a1 = a0 + 2 * SW.slashHalf * u;
        c.globalAlpha = 0.22 + 0.58 * (1 - Math.abs(0.5 - u) * 1.2); c.fillStyle = 'rgba(132,224,255,.28)';
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, SW.slashR, a0, a1); c.closePath(); c.fill();
        c.globalAlpha = 0.95; c.strokeStyle = '#effcff'; c.lineWidth = 8; c.lineCap = 'round';
        c.beginPath(); c.arc(0, 0, SW.slashR * 0.92, a0, a1); c.stroke();
        c.strokeStyle = '#5bcaff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, SW.slashR * 0.78, a0, a1); c.stroke();
      }
      c.restore();
    },
    top: function (c, e, time) {
      const f = e.owner; if (!f.alive) return;
      let ang = e.ang, sc = 1, al = 1, reach = 0;
      if (e.t < SW.wind) {
        const u = clamp(e.t / SW.wind, 0, 1); ang += -Math.PI / 2 - 0.35 * u; sc = 0.45 + 0.55 * u; al = 0.45 + 0.55 * u;
      } else if (e.t < SW_SLASH_AT) {
        const u = e.pokeFlash > 0 ? 1 - e.pokeFlash / 0.22 : 0; reach = 10 + 18 * u; ang += (e.pokeIndex % 2 ? -0.08 : 0.08);
      } else {
        const u = clamp((e.t - SW_SLASH_AT) / SW.slashDur, 0, 1); ang += -1.0 + 2.0 * u;
      }
      c.save(); const dx = Math.cos(e.ang), dy = Math.sin(e.ang); c.translate(f.x + dx * 12 - dy * 5, f.y - 18 + dy * 12 + dx * 5); c.rotate(ang); c.globalAlpha = al;
      const L = 210 * sc, W0 = 28 * sc, g = c.createLinearGradient(0, -W0, 0, W0); g.addColorStop(0, '#e6faff'); g.addColorStop(0.5, '#6fd0ff'); g.addColorStop(1, '#1f78c8');
      c.fillStyle = g; c.beginPath(); c.moveTo(10, -W0 * 0.45); c.lineTo(10 + L * 0.8, -W0 * 0.7); c.lineTo(10 + L, 0); c.lineTo(10 + L * 0.8, W0 * 0.7); c.lineTo(10, W0 * 0.45); c.closePath(); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, 0); c.lineTo(10 + L * 0.95, 0); c.stroke();
      for (let k = 1; k <= 4; k++) { const x = 10 + L * k * 0.2; for (const sd of [-1, 1]) { c.fillStyle = '#aef0ff'; c.beginPath(); c.moveTo(x, sd * W0 * 0.65); c.lineTo(x + 14 * sc, sd * (W0 * 0.65 + 20 * sc)); c.lineTo(x + 26 * sc, sd * W0 * 0.6); c.closePath(); c.fill(); c.stroke(); } }
      c.fillStyle = '#eed27a'; c.fillRect(2, -W0 * 0.9, 12, W0 * 1.8); c.restore();
    }
  };
  // 2. Cercle de congélation : cercle lumineux, fissures circulaires qui se propagent, ralentissement puis immobilisation
  const FC = { warn: 0.7, grow: 1.0, R: 310, dur: 3.6, dmg: 14, hold: 0.75, root: 1.7 };
  WB.exRegister('cercle0', { name: 'Cercle de congélation', col: '#a8ecff', rech: 10, tier: 'mini', dmg: FC.dmg }, function (f, aim, c) {
    const cr = []; for (let r = 0; r < 4; r++) { const R = FC.R * (0.25 + r * 0.25), n = 18 + r * 6, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * PI2; const rr = R + rnd(-9, 9); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.9]); } cr.push(pts); }
    const rad = []; for (let i = 0; i < 9; i++) { const a = i / 9 * PI2 + rnd(-0.2, 0.2); rad.push(jag(0, 0, Math.cos(a) * FC.R, Math.sin(a) * FC.R * 0.9, 7, 14)); }
    H.add({ k: 'cercle0', owner: f, ab: 'cercle0', keep: true, x: f.x, y: f.y, life: FC.warn + FC.grow + FC.dur + 0.4, mul: c.mul, cr: cr, rad: rad, ex: {} });
    WB.gPose(f, [[SF.circle, 0.5], [SF.circle + 1, FC.warn + FC.grow]]); f.excl.busy = FC.warn + 0.6; snd('gl_circle', 0.8);
  });
  WB.EXK.cercle0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      if (e.t >= FC.warn) {
        const R = FC.R * clamp((e.t - FC.warn) / FC.grow, 0, 1), end = FC.warn + FC.grow + FC.dur;
        if (!e.started) { e.started = true; G.shake(7); G.fx('ring', e.x, e.y, { r: 120, col: '#cdf6ff', life: 0.5, w: 8 }); }
        if (e.t < end) {
          for (const t of H.foes(f)) { if (Math.hypot(t.x - e.x, t.y - e.y) < R + t.r * 0.2) { const o = e.ex[t.id] = e.ex[t.id] || { t: 0, froze: false }; o.t += dt; WB.exSlow(t, 0.4, 0.55, 'ice'); if (o.t > FC.hold && !o.froze) { o.froze = true; G.status(t, 'root', FC.root, 'ice'); H.hit(f, t, FC.dmg, e, 0, 0, 0); WB.exShards(G, t.x, t.y, 10, 280, { s: 13, up: 100 }); snd('gl_crackle', 0.5); } } }
          if (e.t < FC.warn + FC.grow && Math.random() < 0.7) { const a = Math.random() * PI2; WB.exShards(G, e.x + Math.cos(a) * R, e.y + Math.sin(a) * R * 0.9, 1, 160, { s: 11, up: 120 }); }
        }
      }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      const end = FC.warn + FC.grow + FC.dur;
      if (e.t < FC.warn) { const u = e.t / FC.warn; c.save(); c.translate(e.x, e.y); c.strokeStyle = 'rgba(190,245,255,' + (0.3 + 0.5 * Math.sin(time * 16) * u) + ')'; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.ellipse(0, 0, FC.R, FC.R * 0.9, 0, 0, PI2); c.stroke(); c.setLineDash([]); c.globalAlpha = 0.15 + 0.2 * u; c.fillStyle = '#9be8ff'; c.beginPath(); c.ellipse(0, 0, 60 + 40 * u, 54 + 36 * u, 0, 0, PI2); c.fill(); c.restore(); return; }
      const R = FC.R * clamp((e.t - FC.warn) / FC.grow, 0, 1), fade = e.t > end ? clamp(1 - (e.t - end) / 0.4, 0, 1) : (e.t > end - 1.2 ? (end - e.t) / 1.2 * 0.5 + 0.5 : 1); if (fade <= 0) return;
      c.save(); c.translate(e.x, e.y); c.globalAlpha = 0.28 * fade; const g = c.createRadialGradient(0, 0, 10, 0, 0, R + 1); g.addColorStop(0, 'rgba(235,252,255,.9)'); g.addColorStop(1, 'rgba(120,210,255,.5)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R, R * 0.9, 0, 0, PI2); c.fill();
      c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = fade;
      for (const lw of [[6, 'rgba(40,120,220,.5)'], [2.5, '#effcff']]) { c.lineWidth = lw[0]; c.strokeStyle = lw[1]; c.beginPath(); for (const pts of e.cr) { let on = false; for (const p of pts) { if (Math.hypot(p[0], p[1] / 0.9) > R) { on = false; continue; } if (!on) { c.moveTo(p[0], p[1]); on = true; } else c.lineTo(p[0], p[1]); } } for (const pts of e.rad) { let on = false; for (const p of pts) { if (Math.hypot(p[0], p[1] / 0.9) > R) break; if (!on) { c.moveTo(p[0], p[1]); on = true; } else c.lineTo(p[0], p[1]); } } c.stroke(); }
      c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.globalAlpha = fade * 0.9; c.beginPath(); c.ellipse(0, 0, R, R * 0.9, 0, 0, PI2); c.stroke(); c.restore();
    },
    top: function (c, e, time) { for (const id in e.ex) { const o = e.ex[id]; if (!o.froze) continue; const t = WB.G.F.find(q => q.id == id); if (t && t.alive && t.st.root > 0) { c.save(); c.globalAlpha = 0.45; c.fillStyle = '#bff0ff'; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.moveTo(t.x, t.y - t.r * 2.2); c.lineTo(t.x + t.r * 1.15, t.y - t.r * 0.6); c.lineTo(t.x + t.r, t.y + t.r * 0.9); c.lineTo(t.x - t.r, t.y + t.r * 0.9); c.lineTo(t.x - t.r * 1.15, t.y - t.r * 0.6); c.closePath(); c.fill(); c.stroke(); c.restore(); } } }
  };
  // 3. Déchaînement du glacier : blocs géants successifs sous les positions des joueurs (marquage, secousse, surgissement)
  const GL = { n: 9, gap: 0.42, warn: 1.0, dmg: 40, rad: 82, stay: 1.7 };
  WB.exRegister('glacier0', { name: 'Déchaînement du glacier', col: '#c8f0ff', rech: 11, tier: 'mini', dmg: GL.dmg }, function (f, aim, c) {
    H.add({ k: 'glacier0', owner: f, ab: 'glacier0', keep: true, x: f.x, y: f.y, life: GL.n * GL.gap + GL.warn + GL.stay + 1, mul: c.mul, nx: 0, blocks: [] });
    WB.gPose(f, [[SF.glacier, 0.4], [SF.glacier + 1, GL.n * GL.gap]]); f.excl.busy = 1.2; snd('gl_rumble', 0.9);
  });
  WB.EXK.glacier0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      while (e.nx < GL.n && e.t >= e.nx * GL.gap) { const fs = H.foes(f).filter(t => Math.hypot(t.x - f.x, t.y - f.y) < 900); let x, y; if (fs.length) { const t = fs[e.nx % fs.length]; x = t.x + (e.nx >= fs.length ? rnd(-40, 40) : 0); y = t.y + (e.nx >= fs.length ? rnd(-40, 40) : 0); } else { const a = Math.random() * PI2, r = rnd(100, 300); x = f.x + Math.cos(a) * r; y = f.y + Math.sin(a) * r; } e.blocks.push({ x: x, y: y, t0: e.t, done: false, sc: 1.5 + Math.random() * 0.4, i: e.nx }); e.nx++; }
      for (const b of e.blocks) {
        if (!b.done && e.t >= b.t0 + GL.warn) { b.done = true; b.hitT = e.t; G.shake(8); snd('gl_block', 0.7); for (const t of H.foes(f)) { const d = Math.hypot(t.x - b.x, t.y - b.y); if (d < GL.rad + t.r * 0.4) H.hit(f, t, GL.dmg, e, 400, (t.x - b.x) / (d || 1), (t.y - b.y) / (d || 1)); } WB.exShards(G, b.x, b.y, 16, 460, { s: 16, up: 220 }); G.fx('ring', b.x, b.y, { r: GL.rad + 20, col: '#cdf6ff', life: 0.4, w: 7 }); }
        if (b.done && !b.brk && e.t - b.hitT > GL.stay) { b.brk = true; WB.exShards(G, b.x, b.y, 12, 340, { s: 14, up: 140 }); }
        if (!b.done && e.t - b.t0 > GL.warn - 0.35 && Math.random() < 0.3) WB.exShards(G, b.x + rnd(-30, 30), b.y + rnd(-20, 20), 1, 90, { s: 10, up: 60 });
      }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      for (const b of e.blocks) if (!b.done) { const u = clamp((e.t - b.t0) / GL.warn, 0, 1), sh = u > 0.65 ? Math.sin(time * 70) * 3 * u : 0; c.save(); c.translate(b.x + sh, b.y); c.globalAlpha = 0.3 + 0.5 * u; c.strokeStyle = '#bff3ff'; c.fillStyle = 'rgba(120,215,255,.2)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, GL.rad, GL.rad * 0.7, 0, 0, PI2); c.fill(); c.stroke(); c.globalAlpha = 0.55 * u; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2 + b.i; c.moveTo(Math.cos(a) * 12, Math.sin(a) * 8); c.lineTo(Math.cos(a) * GL.rad * 0.9, Math.sin(a) * GL.rad * 0.6); } c.stroke(); c.restore(); }
    },
    top: function (c, e) {
      const L = e.blocks.filter(b => b.done).sort((p, q) => p.y - q.y);
      for (const b of L) { const u = e.t - b.hitT; for (let k = 0; k < 5; k++) { const a = k / 5 * PI2 + b.i, r = k === 0 ? 0 : 38; bigSpike(c, b.x + Math.cos(a) * r, b.y + Math.sin(a) * r * 0.6 + (k === 0 ? 0 : 6), u - k * 0.02, GL.stay, b.sc * (k === 0 ? 1.45 : 0.95)); } }
    }
  };

  // ======================= MAÎTRE ABSOLU DU ROYAUME DES GLACES (boss suprême) =======================
  // 1. Rayon du zéro absolu
  const RY = { charge: 1.0, lock: 0.25, dur: 2.0, len: 1100, w: 220, tick: 0.16, dmg: 32 };
  WB.exRegister('rayon0', { name: 'Rayon du zéro absolu', col: '#8fe6ff', rech: 10, tier: 'boss', dmg: RY.dmg }, function (f, aim, c) {
    const a = Math.atan2(aim.y, aim.x);
    H.add({ k: 'rayon0', owner: f, ab: 'rayon0', keep: true, x: f.x, y: f.y, ang: a, life: RY.charge + RY.dur + 3, mul: c.mul, fired: false, nt: 0, hit: {} });
    WB.gPose(f, [[BF.ray, RY.charge * 0.5], [BF.ray + 1, RY.charge * 0.5], [BF.ray + 2, RY.dur + 0.3]]); f.excl.busy = RY.charge + RY.dur + 0.2; snd('gl_raycharge', 0.9);
  });
  WB.EXK.rayon0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt; if (!f.alive) return true; e.x = f.x; e.y = f.y - 20;
      if (e.t < RY.charge - RY.lock) { const T = H.nearestFoe(f, 900); if (T) { let da = Math.atan2(T.y - f.y, T.x - f.x) - e.ang; while (da > Math.PI) da -= PI2; while (da < -Math.PI) da += PI2; e.ang += clamp(da, -2.5 * dt, 2.5 * dt); } }
      if (e.t < RY.charge) converge(G, e.x, e.y, 4, 120);
      else if (e.t < RY.charge + RY.dur) {
        if (!e.fired) { e.fired = true; G.shake(12); snd('gl_ray', 1); e.lane = []; }
        const ux = Math.cos(e.ang), uy = Math.sin(e.ang);
        if (e.t >= RY.charge + e.nt * RY.tick) { e.nt++; for (const t of G.F) { if (!t.alive || t.team === f.team || t.st.jump || t.ghost) continue; const rx = t.x - e.x, ry = t.y - e.y, al = rx * ux + ry * uy, pp = -rx * uy + ry * ux; if (al > 0 && al < RY.len && Math.abs(pp) < RY.w / 2 + t.r * 0.5) { H.hit(f, t, RY.dmg, e, 130, ux, uy); WB.exSlow(t, 0.8, 0.45, 'ice'); if (e.nt % 2 === 0) WB.exShards(G, t.x, t.y, 4, 280, { s: 12, up: 90 }); } } if (Math.random() < 0.8) { const s = Math.random() * RY.len; e.lane.push({ x: e.x + ux * s, y: e.y + uy * s }); } }
        WB.exSnow(G, e.x + ux * Math.random() * RY.len, e.y + uy * Math.random() * RY.len, 2, 120, {});
      }
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      const ux = Math.cos(e.ang), uy = Math.sin(e.ang), end = RY.charge + RY.dur;
      c.save(); c.translate(e.x, e.y); c.rotate(e.ang);
      if (e.t < RY.charge) { const u = e.t / RY.charge, lk = e.t > RY.charge - RY.lock; c.globalAlpha = 0.12 + 0.2 * u; c.fillStyle = lk ? '#ff8f8f' : '#9be8ff'; c.fillRect(20, -RY.w / 2, RY.len, RY.w); c.globalAlpha = 0.5 + 0.4 * Math.sin(time * (lk ? 40 : 18)); c.strokeStyle = lk ? '#ffd0d0' : '#e6faff'; c.lineWidth = 3; c.setLineDash(lk ? [] : [14, 10]); c.strokeRect(20, -RY.w / 2, RY.len, RY.w); c.setLineDash([]); }
      else { const a = e.t < end ? 1 : clamp(1 - (e.t - end) / 2.4, 0, 1) * 0.6; if (a > 0) { c.globalAlpha = a * 0.55; const g = c.createLinearGradient(0, -RY.w / 2, 0, RY.w / 2); g.addColorStop(0, 'rgba(120,210,255,0)'); g.addColorStop(0.5, 'rgba(235,252,255,.9)'); g.addColorStop(1, 'rgba(120,210,255,0)'); c.fillStyle = g; c.fillRect(20, -RY.w / 2, RY.len, RY.w); } }
      c.restore();
      if (e.lane && e.t > end) { const a = clamp(1 - (e.t - end) / 2.4, 0, 1); for (const p of e.lane) WB.fxSprite(c, 'crack', 1, p.x, p.y, 110, 110, 0.5 * a); }
    },
    top: function (c, e, time) {
      const f = e.owner; if (!f.alive) return;
      if (e.t < RY.charge) { const u = e.t / RY.charge; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(e.x, e.y, 4, e.x, e.y, 60 + 150 * u); g.addColorStop(0, 'rgba(230,252,255,' + (0.5 + 0.4 * u) + ')'); g.addColorStop(0.4, 'rgba(90,200,255,' + 0.35 * u + ')'); g.addColorStop(1, 'rgba(40,120,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(e.x, e.y, 60 + 150 * u, 0, PI2); c.fill(); c.restore(); return; }
      const end = RY.charge + RY.dur; if (e.t > end) return; const u = (e.t - RY.charge) / RY.dur, k = u < 0.12 ? u / 0.12 : u > 0.85 ? (1 - u) / 0.15 : 1, W0 = RY.w * 0.5 * (0.85 + 0.15 * Math.sin(time * 40)) * k;
      c.save(); c.translate(e.x, e.y); c.rotate(e.ang); c.globalCompositeOperation = 'lighter';
      for (const [w, col, a] of [[1.5, 'rgba(60,150,255,.35)', 1], [1, 'rgba(120,215,255,.55)', 1], [0.55, 'rgba(210,248,255,.85)', 1], [0.22, 'rgba(255,255,255,1)', 1]]) { c.fillStyle = col; c.beginPath(); c.moveTo(10, -W0 * w * 0.5); c.lineTo(RY.len, -W0 * w * 0.8); c.lineTo(RY.len + 30, 0); c.lineTo(RY.len, W0 * w * 0.8); c.lineTo(10, W0 * w * 0.5); c.closePath(); c.fill(); }
      c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const s = ((i * 71 + time * 520) % RY.len), ph = i * 1.9 + time * 7, off = Math.sin(ph) * (W0 + 12); c.save(); c.translate(s, off); c.rotate(ph); c.fillStyle = i % 2 ? '#e8fbff' : '#8fdcff'; c.beginPath(); c.moveTo(0, -9); c.lineTo(5, 0); c.lineTo(0, 9); c.lineTo(-5, 0); c.closePath(); c.fill(); c.restore(); }
      c.restore();
    }
  };
  // Rendu renforcé du rayon : contour lumineux, noyau blanc et particules sur toute sa portée.
  WB.EXDRAW.push(function (c, G, time) {
    for (const e of G.exfx || []) {
      if (e.k !== 'rayon0' || e.t < RY.charge || e.t > RY.charge + RY.dur) continue;
      const u = (e.t - RY.charge) / RY.dur;
      const fade = Math.min(1, u / 0.08, (1 - u) / 0.08);
      const width = RY.w * (0.88 + 0.12 * Math.sin(time * 34));
      c.save(); c.translate(e.x, e.y); c.rotate(e.ang); c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round'; c.shadowColor = '#58cfff'; c.shadowBlur = 34;
      c.strokeStyle = 'rgba(35,145,255,' + (0.62 * fade) + ')'; c.lineWidth = width;
      c.beginPath(); c.moveTo(18, 0); c.lineTo(RY.len, 0); c.stroke();
      c.shadowBlur = 18; c.strokeStyle = 'rgba(155,235,255,' + (0.92 * fade) + ')'; c.lineWidth = width * 0.48;
      c.beginPath(); c.moveTo(18, 0); c.lineTo(RY.len, 0); c.stroke();
      c.shadowBlur = 8; c.strokeStyle = 'rgba(255,255,255,' + fade + ')'; c.lineWidth = Math.max(10, width * 0.16);
      c.beginPath(); c.moveTo(18, 0); c.lineTo(RY.len, 0); c.stroke();
      c.restore();
    }
  });

  // 2. Prison éternelle : plusieurs joueurs désignés, grandes prisons de glace (réutilise la prison de cristal, plus longue et plus grande)
  WB.exRegister('prisons0', { name: 'Prison éternelle', col: '#bdeeff', rech: 12, tier: 'boss', dmg: 36 }, function (f, aim, c) {
    const fs = H.foes(f).filter(t => H.dist(f, t) < 900).sort((a, b) => H.dist(f, a) - H.dist(f, b)).slice(0, 3);
    if (!fs.length) fs.push(null);
    for (const t of fs) H.add({ k: 'cprison', owner: f, ab: 'prisons0', keep: true, x: t ? t.x : f.x + aim.x * 250, y: t ? t.y : f.y + aim.y * 250, tgt: t, life: 1.0 + 4 + 1.3, pdur: 4.0, mul: c.mul, closed: false, ended: false, seed: Math.random() * 99 });
    WB.gPose(f, [[BF.prison, 0.5], [BF.prison + 1, 0.8]]); f.excl.busy = 1.0; snd('gl_prison', 0.6);
  });
  // 3. Pluie de météorites glaciales
  const MT = { n: 13, gap: 0.27, warn: 1.1, dmg: 40, rad: 88, crater: 4 };
  WB.exRegister('meteores0', { name: 'Pluie de météorites glaciales', col: '#d4f2ff', rech: 11, tier: 'boss', dmg: MT.dmg }, function (f, aim, c) {
    H.add({ k: 'meteo', owner: f, ab: 'meteores0', keep: true, x: f.x, y: f.y, life: MT.n * MT.gap + MT.warn + MT.crater + 1, mul: c.mul, nx: 0, ms: [], craters: [] });
    WB.gPose(f, [[BF.meteor, 0.5], [BF.meteor + 1, MT.n * MT.gap]]); f.excl.busy = 1.2; snd('gl_charge', 0.6);
  });
  WB.EXK.meteo = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      while (e.nx < MT.n && e.t >= 0.5 + e.nx * MT.gap) { const fs = H.foes(f).filter(t => Math.hypot(t.x - f.x, t.y - f.y) < 900); let x, y; if (fs.length && e.nx % 2 === 0) { const t = fs[(e.nx / 2 | 0) % fs.length]; x = t.x + rnd(-60, 60); y = t.y + rnd(-60, 60); } else { const a = Math.random() * PI2, r = Math.sqrt(Math.random()) * 560; x = f.x + Math.cos(a) * r; y = f.y + Math.sin(a) * r * 0.85; } e.ms.push({ x: x, y: y, t0: e.t, done: false, rot: rnd(0, 6) }); e.nx++; snd('gl_meteorfall', 0.25); }
      for (const m of e.ms) if (!m.done && e.t >= m.t0 + MT.warn) { m.done = true; m.hitT = e.t; G.shake(8); for (const t of H.foes(f)) { const d = Math.hypot(t.x - m.x, t.y - m.y); if (d < MT.rad + t.r * 0.4) H.hit(f, t, MT.dmg, e, 480, (t.x - m.x) / (d || 1), (t.y - m.y) / (d || 1)); } WB.exShards(G, m.x, m.y, 14, 460, { s: 15, up: 220 }); WB.exSnow(G, m.x, m.y, 10, 300, {}); G.fx('ring', m.x, m.y, { r: MT.rad + 25, col: '#cdf6ff', life: 0.4, w: 8 }); snd('gl_meteor', 0.7); if (e.craters.length < 30) e.craters.push({ x: m.x, y: m.y, until: e.t + MT.crater, seed: m.rot }); }
      if (e.t % 0.25 < dt) for (const cr of e.craters) if (e.t < cr.until) for (const t of H.foes(f)) if (Math.hypot(t.x - cr.x, t.y - cr.y) < MT.rad * 0.85) WB.exSlow(t, 0.5, 0.35, 'ice');
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      for (const cr of e.craters) { const a = clamp((cr.until - e.t) / 1.2, 0, 1); if (a <= 0) continue; WB.fxSprite(c, 'crack', Math.floor(cr.seed) % 3, cr.x, cr.y, MT.rad * 2.4, MT.rad * 2.1, 0.8 * a); c.save(); c.globalAlpha = 0.3 * a; c.fillStyle = '#9be0ff'; c.beginPath(); c.ellipse(cr.x, cr.y, MT.rad * 0.85, MT.rad * 0.6, 0, 0, PI2); c.fill(); c.restore(); }
      for (const m of e.ms) if (!m.done) { const u = clamp((e.t - m.t0) / MT.warn, 0, 1); c.save(); c.globalAlpha = 0.2 + 0.4 * u; c.fillStyle = 'rgba(8,16,40,.55)'; c.beginPath(); c.ellipse(m.x, m.y, MT.rad * (0.35 + 0.65 * u), MT.rad * 0.65 * (0.35 + 0.65 * u), 0, 0, PI2); c.fill(); c.globalAlpha = 0.5 + 0.4 * Math.sin(time * 20); c.strokeStyle = '#ff9a8a'; c.lineWidth = 3; c.beginPath(); c.ellipse(m.x, m.y, MT.rad, MT.rad * 0.65, 0, 0, PI2); c.stroke(); c.restore(); }
    },
    top: function (c, e, time) {
      for (const m of e.ms) if (!m.done) { const p = clamp(((e.t - m.t0) / MT.warn - 0.3) / 0.7, 0, 1); if (p <= 0) continue; const hgt = (1 - p) * (1 - p) * 640, x = m.x + hgt * 0.45, y = m.y - hgt; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(x, y, x + 150 * 0.45, y - 150); g.addColorStop(0, 'rgba(210,248,255,.9)'); g.addColorStop(1, 'rgba(60,160,255,0)'); c.strokeStyle = g; c.lineWidth = 34 * (0.5 + p * 0.5); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 67, y - 150); c.stroke(); c.restore(); WB.fxSprite(c, 'shard', (m.rot * 2 | 0) % 6, x, y, 96 + 30 * p, 96 + 30 * p, 1, m.rot + time * 4); }
      for (const m of e.ms) if (m.done) { const u = e.t - m.hitT; if (u < 0.5) WB.fxSprite(c, 'burst', Math.floor(u / 0.5 * 5.99), m.x, m.y, 230, 230, 1 - u); }
    }
  };
  // 4. Colère du blizzard : tempête sur toute l'arène, visibilité réduite, ralentissement général, rafales qui repoussent
  const CB = { dur: 7.5, wind: 0.8, gust: 1.5, warn: 0.75, dmg: 9 };
  WB.exRegister('colere0', { name: 'Colère du blizzard', col: '#e2f6ff', rech: 16, tier: 'boss', dmg: CB.dmg }, function (f, aim, c) {
    H.add({ k: 'colere', owner: f, ab: 'colere0', keep: true, x: f.x, y: f.y, life: CB.wind + CB.dur + 3, mul: c.mul, gusts: [], ng: 0, seen: {} });
    WB.gPose(f, [[BF.blizz, 0.5], [BF.blizz + 1, CB.dur * 0.6]]); f.excl.busy = 1.2; snd('gl_storm', 1);
  });
  function colAmb(e) { const T = e.t; return T < CB.wind ? T / CB.wind : T < CB.wind + CB.dur ? 1 : clamp(1 - (T - CB.wind - CB.dur) / 2.6, 0, 1); }
  WB.EXK.colere = {
    upd: function (e, dt, f, G) {
      e.life -= dt;
      if (e.t > CB.wind && e.t < CB.wind + CB.dur) {
        if (e.t >= CB.wind + e.ng * CB.gust) { e.ng++; const fs = H.foes(f), T = fs.length ? fs[(Math.random() * fs.length) | 0] : f, a = Math.random() * PI2; e.gusts.push({ ang: a, x: T.x, y: T.y, t0: e.t, hit: {} }); snd('gl_gust', 0.5); }
        for (const t of H.foes(f)) WB.exSlow(t, 0.3, 0.3, 'ice');
        WB.exSnow(G, f.x + rnd(-700, 700), f.y + rnd(-500, 500), 4, 600, { dir: 0.4 + Math.sin(e.t) * 0.6, spread: 0.3 });
      }
      for (const g of e.gusts) { const u = e.t - g.t0 - CB.warn; if (u < 0 || u > 1.3) continue; const s = -900 + u * 1500, ux = Math.cos(g.ang), uy = Math.sin(g.ang); for (const t of H.foes(f)) { const rx = t.x - g.x, ry = t.y - g.y, al = rx * ux + ry * uy, pp = -rx * uy + ry * ux; if (!g.hit[t.id] && Math.abs(pp) < 130 && Math.abs(al - s) < 110) { g.hit[t.id] = 1; H.hit(f, t, CB.dmg, e, 520, ux, uy); WB.exSlow(t, 1.4, 0.45, 'ice'); WB.exShards(G, t.x, t.y, 5, 260, { s: 11, up: 60, dir: g.ang, spread: 0.5 }); } } }
      e.gusts = e.gusts.filter(g => e.t - g.t0 < CB.warn + 1.5);
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      for (const g of e.gusts) if (e.t - g.t0 < CB.warn) { const u = (e.t - g.t0) / CB.warn; c.save(); c.translate(g.x, g.y); c.rotate(g.ang); c.globalAlpha = 0.15 + 0.2 * u; c.fillStyle = '#e8f8ff'; c.fillRect(-1100, -130, 2200, 260); c.globalAlpha = 0.4 + 0.4 * u; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.setLineDash([22, 16]); c.strokeRect(-1100, -130, 2200, 260); for (let k = -1; k <= 1; k += 2) for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 280, 100 * k); c.lineTo(i * 280 + 30, 0); c.lineTo(i * 280, -100 * k); c.stroke(); } c.setLineDash([]); c.restore(); }
    },
    top: function (c, e, time) {
      for (const g of e.gusts) { const u = e.t - g.t0 - CB.warn; if (u < 0 || u > 1.4) continue; const s = -900 + u * 1500; c.save(); c.translate(g.x, g.y); c.rotate(g.ang); c.globalAlpha = 0.65; c.fillStyle = '#f2fbff'; for (let i = 0; i < 16; i++) { const y = ((i * 37.7) % 260) - 130, off = (i * 53) % 140 - 70, l = 100 + (i % 4) * 40; c.fillRect(s + off - l, y, l, 3 + (i % 3)); } c.globalAlpha = 0.18; const gr = c.createLinearGradient(s - 200, 0, s + 60, 0); gr.addColorStop(0, 'rgba(230,248,255,0)'); gr.addColorStop(1, 'rgba(230,248,255,.9)'); c.fillStyle = gr; c.fillRect(s - 200, -130, 260, 260); c.restore(); }
    },
    screen: function (c, e, W, Hh, time) {
      const am = colAmb(e); if (am <= 0) return; c.save(); c.globalAlpha = 0.34 * am; c.fillStyle = '#d6ecff'; c.fillRect(0, 0, W, Hh);
      const g = c.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.18, W / 2, Hh / 2, Math.max(W, Hh) * 0.7); g.addColorStop(0, 'rgba(235,248,255,0)'); g.addColorStop(1, 'rgba(235,248,255,.75)'); c.globalAlpha = am; c.fillStyle = g; c.fillRect(0, 0, W, Hh);
      c.globalAlpha = 0.6 * am; c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 70; i++) { const dirx = i % 3 === 0 ? -1 : 1, sp = 900 + (i % 6) * 170, x = (((i * 91.3 + time * sp * dirx) % (W + 300)) + W + 300) % (W + 300) - 150, y = (i * 47.9 + Math.sin(i * 1.7 + time * 2) * 20) % Hh; c.moveTo(x, y); c.lineTo(x - 46 * dirx, y + 10); } c.stroke(); c.restore();
    }
  };
  // 5. Cataclysme du royaume (ultime) : concentration, fissures, pics géants en rayons (on peut passer entre), explosion finale avec zone sûre près du boss
  const CA = { charge: 3.0, rays: 8, per: 5, step: 120, r0: 150, rg: 0.1, warn: 0.9, spike: 45, R: 560, safe: 130, blast: 62, blastWarn: 1.4, stay: 1.2 };
  WB.exRegister('cata0', { name: 'Cataclysme du royaume', col: '#ffffff', rech: 25, tier: 'boss', dmg: CA.blast }, function (f, aim, c) {
    const a0 = Math.random() * PI2, sp = [];
    for (let r = 0; r < CA.rays; r++) for (let k = 0; k < CA.per; k++) { const a = a0 + r / CA.rays * PI2, d = CA.r0 + k * CA.step; sp.push({ x: 0, y: 0, a: a, d: d, k: k, r: r, t0: null, done: false, at: CA.charge + 0.3 + k * CA.rg + (r % 2) * 0.35 }); }
    H.add({ k: 'cata0', owner: f, ab: 'cata0', keep: true, x: f.x, y: f.y, life: CA.charge + 0.3 + CA.per * CA.rg + CA.warn + CA.blastWarn + 3.5, mul: c.mul, sp: sp, blast: false, cracks: null, lock: false });
    WB.gPose(f, [[BF.cata, 0.8], [BF.cata + 1, CA.charge + 1.2]]); f.excl.busy = CA.charge + 2.8; snd('gl_cata', 1); f.exLift = 1;
  });
  WB.EXK.cata0 = {
    upd: function (e, dt, f, G) {
      e.life -= dt; if (!f.alive) { f.exLift = 0; return true; }
      if (e.t < CA.charge) { e.x = f.x; e.y = f.y; converge(G, f.x, f.y - 40, 5, 200); if (!e.cracks) { e.cracks = []; for (let i = 0; i < 14; i++) { const a = i / 14 * PI2 + rnd(-0.15, 0.15); e.cracks.push(jag(0, 0, Math.cos(a) * 700, Math.sin(a) * 640, 12, 18)); } } if (Math.random() < 0.1) G.shake(4); }
      else if (!e.lock) { e.lock = true; for (const s of e.sp) { s.x = e.x + Math.cos(s.a) * s.d; s.y = e.y + Math.sin(s.a) * s.d * 0.92; } }
      for (const s of e.sp) if (e.lock && !s.done && e.t >= s.at + CA.warn) { s.done = true; s.t0 = e.t; for (const t of H.foes(f)) { const d = Math.hypot(t.x - s.x, t.y - s.y); if (d < 60 + t.r * 0.4) H.hit(f, t, CA.spike, e, 420, (t.x - s.x) / (d || 1), (t.y - s.y) / (d || 1)); } WB.exShards(G, s.x, s.y, 4, 300, { s: 13, up: 180 }); if (s.k === 0) { G.shake(5); snd('gl_lance', 0.5); } }
      const tb = CA.charge + 0.3 + CA.per * CA.rg + 0.35 + CA.warn + 0.3;
      if (e.t >= tb && !e.blast) { e.blast = true; e.tB = e.t; }
      if (e.blast && !e.boom && e.t >= e.tB + CA.blastWarn) { e.boom = true; e.tE = e.t; G.shake(18); snd('gl_catablast', 1); for (const t of H.foes(f)) { const d = Math.hypot(t.x - e.x, t.y - e.y); if (d > CA.safe && d < CA.R + t.r * 0.4) { H.hit(f, t, CA.blast, e, 650, (t.x - e.x) / (d || 1), (t.y - e.y) / (d || 1)); WB.exSlow(t, 2, 0.5, 'ice'); } } for (let i = 0; i < 6; i++) WB.exShards(G, e.x, e.y, 14, 420 + i * 70, { s: 17, up: 260 }); G.fx('ring', e.x, e.y, { r: CA.R, col: '#ffffff', life: 0.8, w: 14 }); G.fx('burst', e.x, e.y, { col: '#e8f6ff', n: 30, life: 0.9 }); f.exLift = 0; }
      if (e.boom && e.t - e.tE < 1.8 && Math.random() < 0.6) { const a = Math.random() * PI2, r = rnd(100, CA.R); WB.exShards(G, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.9, 1, 180, { s: 14, up: 320, g: 380 }); }
      if (e.t > e.life + 99) return true; if (e.life <= 0) f.exLift = 0;
      return e.life <= 0;
    },
    ground: function (c, e, time) {
      const aEnd = e.boom ? clamp(1 - (e.t - e.tE - 0.6) / 2.2, 0, 1) : 1; if (aEnd <= 0) return;
      if (e.cracks) { const u = clamp(e.t / CA.charge, 0, 1) * (e.t < CA.charge ? 1 : 1); c.save(); c.translate(e.x, e.y); c.lineCap = 'round'; c.lineJoin = 'round'; for (const lw of [[7, 'rgba(30,100,220,.55)'], [2.5, '#ffffff']]) { c.lineWidth = lw[0]; c.strokeStyle = lw[1]; c.globalAlpha = aEnd * (0.4 + 0.6 * u); c.beginPath(); for (const pts of e.cracks) { const n = Math.max(2, Math.floor(pts.length * u)); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]); } c.stroke(); } c.restore(); }
      for (const s of e.sp) if (e.lock && !s.done) { const u = clamp((e.t - (s.at)) / CA.warn + 1, 0, 1); c.save(); c.globalAlpha = 0.2 + 0.5 * Math.max(0, u); c.strokeStyle = '#ff9a8a'; c.fillStyle = 'rgba(255,120,100,.18)'; c.lineWidth = 3; c.beginPath(); c.ellipse(s.x, s.y, 54, 34, 0, 0, PI2); c.fill(); c.stroke(); c.restore(); }
      if (e.blast && !e.boom) { const u = clamp((e.t - e.tB) / CA.blastWarn, 0, 1); c.save(); c.translate(e.x, e.y); c.globalAlpha = 0.12 + 0.2 * u * (0.7 + 0.3 * Math.sin(time * 24)); c.fillStyle = '#ff7a6a'; c.beginPath(); c.ellipse(0, 0, CA.R, CA.R * 0.92, 0, 0, PI2); c.moveTo(CA.safe, 0); c.ellipse(0, 0, CA.safe, CA.safe * 0.92, 0, 0, PI2, true); c.fill('evenodd'); c.globalAlpha = 0.7 + 0.3 * Math.sin(time * 20); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, CA.R * u, CA.R * 0.92 * u, 0, 0, PI2); c.stroke(); c.strokeStyle = '#8fffb0'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, CA.safe, CA.safe * 0.92, 0, 0, PI2); c.stroke(); c.restore(); }
    },
    top: function (c, e, time) {
      const L = e.sp.filter(s => s.done).sort((p, q) => p.y - q.y); for (const s of L) bigSpike(c, s.x, s.y, e.t - s.t0, CA.stay, 1.0 + (CA.per - s.k) * 0.05);
      if (e.t < CA.charge) { const u = e.t / CA.charge; c.save(); c.globalCompositeOperation = 'lighter'; const R = 80 + 200 * u, g = c.createRadialGradient(e.x, e.y - 30, 6, e.x, e.y - 30, R); g.addColorStop(0, 'rgba(255,255,255,' + (0.6 + 0.4 * u) + ')'); g.addColorStop(0.35, 'rgba(120,210,255,' + 0.5 * u + ')'); g.addColorStop(1, 'rgba(40,110,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(e.x, e.y - 30, R, 0, PI2); c.fill(); c.restore(); }
      if (e.boom && e.t - e.tE < 0.7) { const u = (e.t - e.tE) / 0.7; WB.fxSprite(c, 'burst', Math.floor(u * 5.99), e.x, e.y, 520 * (0.4 + u), 520 * (0.4 + u), 1 - u * 0.7); }
    },
    screen: function (c, e, W, Hh, time) {
      if (e.t < CA.charge) { const u = e.t / CA.charge; c.save(); c.globalAlpha = 0.18 * u; c.fillStyle = '#0a1a40'; c.fillRect(0, 0, W, Hh); c.restore(); }
      if (e.boom) { const u = e.t - e.tE; if (u < 0.5) { c.save(); c.globalAlpha = 0.85 * (1 - u / 0.5); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, Hh); c.restore(); } }
    }
  };
  // icônes
  const GL2 = WB.EXGLYPH;
  GL2.epee0 = function (c, h) { c.beginPath(); c.moveTo(h * 0.7, -h * 0.85); c.lineTo(h * 0.85, -h * 0.7); c.lineTo(-h * 0.35, h * 0.5); c.lineTo(-h * 0.5, h * 0.35); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-h * 0.7, h * 0.15); c.lineTo(-h * 0.15, h * 0.7); c.stroke(); c.beginPath(); c.moveTo(-h * 0.45, h * 0.45); c.lineTo(-h * 0.85, h * 0.85); c.stroke(); };
  GL2.cercle0 = function (c, h) { for (const r of [0.35, 0.65, 0.95]) { c.beginPath(); c.arc(0, 0, r * h, 0, PI2); c.stroke(); } for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; c.beginPath(); c.moveTo(Math.cos(a) * h * 0.1, Math.sin(a) * h * 0.1); c.lineTo(Math.cos(a) * h * 0.95, Math.sin(a) * h * 0.95); c.stroke(); } };
  GL2.glacier0 = function (c, h) { for (const [x, y, w, t] of [[-0.45, 0.2, 0.4, 0.9], [0.4, 0.4, 0.35, 0.7], [0, 0.7, 0.5, 1.2]]) { c.beginPath(); c.moveTo(x * h - w * h * 0.6, y * h + h * 0.2); c.lineTo(x * h, y * h - t * h * 0.7); c.lineTo(x * h + w * h * 0.6, y * h + h * 0.2); c.closePath(); c.fill(); } };
  GL2.rayon0 = function (c, h) { c.beginPath(); c.moveTo(-h * 0.9, -h * 0.15); c.lineTo(h * 0.9, -h * 0.45); c.lineTo(h * 0.9, h * 0.45); c.lineTo(-h * 0.9, h * 0.15); c.closePath(); c.fill(); c.beginPath(); c.arc(-h * 0.8, 0, h * 0.28, 0, PI2); c.stroke(); };
  GL2.prisons0 = function (c, h) { for (const x of [-0.55, 0.55]) { c.beginPath(); c.moveTo(x * h, -h * 0.7); c.lineTo(x * h + h * 0.38, -h * 0.2); c.lineTo(x * h + h * 0.3, h * 0.7); c.lineTo(x * h - h * 0.3, h * 0.7); c.lineTo(x * h - h * 0.38, -h * 0.2); c.closePath(); c.stroke(); } c.beginPath(); c.arc(0, 0, h * 0.2, 0, PI2); c.fill(); };
  GL2.meteores0 = function (c, h) { c.beginPath(); c.arc(h * 0.25, h * 0.3, h * 0.38, 0, PI2); c.fill(); c.beginPath(); c.moveTo(-h * 0.85, -h * 0.85); c.lineTo(-h * 0.1, 0); c.moveTo(-h * 0.5, -h * 0.9); c.lineTo(h * 0.0, -h * 0.25); c.moveTo(-h * 0.95, -h * 0.4); c.lineTo(-h * 0.45, 0.1 * h); c.stroke(); };
  GL2.colere0 = function (c, h) { for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-h * 0.9, -h * 0.5 + k * h * 0.5); c.bezierCurveTo(-h * 0.2, -h * 0.9 + k * h * 0.5, h * 0.3, h * 0.1 + k * h * 0.5, h * 0.9, -h * 0.3 + k * h * 0.5); c.stroke(); } for (const [x, y] of [[0.6, -0.7], [-0.6, 0.8]]) { c.beginPath(); c.arc(x * h, y * h, h * 0.1, 0, PI2); c.fill(); } };
  GL2.cata0 = function (c, h) { c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? h * 0.4 : h * 0.95, a = i / 16 * PI2 - Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, h * 0.2, 0, PI2); c.fill(); };
})(window.WB);
