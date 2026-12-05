'use strict';
// Outils communs aux capacités de glace : chargement des sprites pixel art, particules d'éclats, neige d'écran.
window.WB = window.WB || {};
(function (WB) {
  const IMG = WB.IMG = {}, FX = WB.FXI = { spike: [64, 96, 9], burst: [64, 64, 6], shard: [16, 16, 6], plates: [128, 128, 4], snow: [96, 64, 4], crack: [96, 96, 3] };
  const files = { spike: 'img/fx_spike.png', burst: 'img/fx_burst.png', shard: 'img/fx_shard.png', plates: 'img/fx_plates.png', snow: 'img/fx_snow.png', crack: 'img/fx_crack.png', colosse8:'img/colosse_walk8.png', gardien1:'img/gardien1_sheet.png', gardien18:'img/gardien1_walk8.png', seigneur1:'img/seigneur1_sheet.png', seigneur18:'img/seigneur1_walk8.png', guerrier8:'img/guerrier_walk8.png', maitre8:'img/maitre_walk8.png', souverain8:'img/souverain_walk8.png', boss8:'img/boss_walk8.png',colosse: 'img/colosse_sheet.png', guerrier: 'img/guerrier_sheet.png', maitre: 'img/maitre_sheet.png', souverain: 'img/souverain_sheet.png', boss: 'img/boss_sheet.png' };
  for (const k in files) { const im = new Image(); im.src = files[k] + '?v=20261204a'; IMG[k] = im; }
  const ok = k => IMG[k] && IMG[k].complete && IMG[k].naturalWidth > 0;
  WB.imgReady = ok;
  // dessine une image d'une feuille ; (x,y) = centre ; ancre 'b' = bas-centre ; pixels nets
  WB.fxSprite = function (c, key, fr, x, y, w, h, alpha, rot, anchor) {
    if (!ok(key)) return; const d = FX[key], fw = d[0], fh = d[1]; fr = Math.max(0, Math.min(d[2] - 1, fr | 0));
    c.save(); c.imageSmoothingEnabled = false; if (alpha != null) c.globalAlpha *= alpha; c.translate(x, y); if (rot) c.rotate(rot);
    c.drawImage(IMG[key], fr * fw, 0, fw, fh, -w / 2, anchor === 'b' ? -h : -h / 2, w, h); c.restore();
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  // particules : éclats (sprite), points de neige
  WB.exShards = function (G, x, y, n, spd, o) {
    o = o || {}; const L = G.exp = G.exp || [];
    for (let i = 0; i < n && L.length < 160; i++) {
      const a = o.dir != null ? o.dir + rnd(-(o.spread || 0.6), o.spread || 0.6) : Math.random() * Math.PI * 2, v = spd * rnd(0.4, 1);
      L.push({ k: 's', x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat || 0.8) - (o.up || 0), g: o.g != null ? o.g : 520, life: rnd(0.5, 0.95), t: 0, fr: (Math.random() * 6) | 0, s: o.s ? o.s * rnd(0.7, 1.3) : rnd(10, 20), rot: Math.random() * 6, vr: rnd(-8, 8) });
    }
  };
  WB.exSnow = function (G, x, y, n, spd, o) {
    o = o || {}; const L = G.exp = G.exp || [];
    for (let i = 0; i < n && L.length < 200; i++) { const a = o.dir != null ? o.dir + rnd(-(o.spread || 0.5), o.spread || 0.5) : Math.random() * 6.283, v = spd * rnd(0.3, 1); L.push({ k: 'd', x: x + rnd(-10, 10), y: y + rnd(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g || 0, life: rnd(0.4, 1.0), t: 0, s: rnd(2, 4) }); }
  };
  WB.EXUP.push(function (G, dt) {
    const L = G.exp; if (!L || !L.length) return;
    for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.rot != null) p.rot += p.vr * dt; if (p.t >= p.life) L.splice(i, 1); }
  });
  WB.EXDRAW.push(function (c, G) {
    const L = G.exp; if (!L || !L.length) return;
    for (const p of L) {
      const a = 1 - p.t / p.life;
      if (p.k === 's') WB.fxSprite(c, 'shard', p.fr, p.x, p.y, p.s, p.s, Math.min(1, a * 1.6), p.rot);
      else { c.globalAlpha = Math.min(1, a * 1.5); c.fillStyle = '#f2faff'; c.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); c.globalAlpha = 1; }
    }
  });
  WB.exSlow = function (t, dur, amt) { if (!t.alive) return; if (t.res && WB.resCC) { dur = WB.resCC(t, 'slowT', dur); if (dur <= 0) return; } t.st.slowT = Math.max(t.st.slowT || 0, dur); t.st.slowMax = Math.max(t.st.slowMax || 0, dur); t.st.slowAmt = Math.max(t.st.slowAmt || 0, amt); };
  WB.exPose = function (f, seq, dur, hold) { f.exPose = { seq: seq, t0: WB.G.t, dur: dur, hold: hold !== false }; };
  // IA minimale : un combattant exclusif non joueur choisit une capacité prête et la lance sur la cible la plus proche
  WB.exAI = function (f, dt) {
    const G = WB.G, ex = f.excl; if (!f.alive || !G.started || G.over) return; f.exAiT = (f.exAiT == null ? 1.2 : f.exAiT) - dt; if (f.exAiT > 0) return;
    const ready = ex.abs.map((a, i) => i).filter(i => WB.exCanCast(f, i)); if (!ready.length) { f.exAiT = 0.3; return; }
    const t = WB.exH.nearestFoe(f, 700); if (!t) { f.exAiT = 0.5; return; }
    f.exAiT = 1.0 + Math.random() * 1.2; const d = WB.exH.dist(f, t) || 1; WB.exCast(f, ready[(Math.random() * ready.length) | 0], { x: (t.x - f.x) / d, y: (t.y - f.y) / d, tx: t.x, ty: t.y, target: t });
  };
})(window.WB);
