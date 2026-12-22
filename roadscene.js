'use strict';
// Road Game : metteur en scène. Joue une courte scène dans le moteur : les personnages marchent vraiment, la caméra les cadre,
// ceux qui parlent ont une bulle au-dessus de la tête (roadbubble.js), le narrateur parle en bas.
// Usage dans une étape d'acte :  upd(G, R, dt) { return WB.roadScene.run(G, R, 'id', () => [ {cam:[a,b]}, {walk:a, to:b, stop:90}, {say:['Prisonnier','...']} ], dt); }
// run() renvoie true quand la scène est finie. Une scène déjà vue n'est pas bloquée : le bouton Passer l'abrège.
window.WB = window.WB || {};
(function (WB) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function resolve(G, R, t) {
    if (!t) return null; if (typeof t === 'function') t = t(G, R);
    if (t === 'player') return G.player; if (t === 'party') return G.player; return t;
  }
  function pt(G, R, t) {   // un point : entité, {x,y} ou liste d'entités (milieu)
    if (Array.isArray(t)) { const a = t.map(q => resolve(G, R, q)).filter(Boolean); if (!a.length) return null; return { x: a.reduce((s, q) => s + q.x, 0) / a.length, y: a.reduce((s, q) => s + q.y, 0) / a.length }; }
    const q = resolve(G, R, t); return q && typeof q.x === 'number' ? q : null;
  }
  function clearV(G) { for (const f of G.F) if (f.scnV) f.scnV = null; }
  function holdAll(G, S) {   // pendant la scène : tout le monde reste en place, sauf les acteurs qui marchent
    for (const f of G.F) { if (!f.alive) continue; if (S.walking && S.walking.has(f)) continue; if (S.steps.hold && S.steps.hold.includes(f)) { f.scnV = { x: 0, y: 0 }; continue; } if (f.kind === 'player' || f.kind === 'bot' || (f.road && (f.road.comp || f.road.cls === 'npc'))) f.scnV = { x: 0, y: 0 }; if (f.team === 0 && f.st) f.st.invuln = Math.max(f.st.invuln || 0, 2); }
  }
  function finish(G, R, S) {
    clearV(G); R.freeze = false; R.camT = null; R.scene = null; R.dlg.length = 0; if (WB.roadSave) { const sv = WB.roadSave(); (sv.scenes = sv.scenes || {})[S.id] = 1; try { WB.ui.commit(); } catch (e) {} }
  }
  WB.roadScene = {
    // build(G,R) renvoie la liste des étapes ; appelée une seule fois, au début
    run: function (G, R, id, build, dt) {
      let S = R.scene;
      if (!S || S.id !== id) { S = R.scene = { id: id, steps: build(G, R), i: 0, t: 0, cin: 0, walking: new Set(), cur: null, skip: false }; R.freeze = true; R.dlg.length = 0; }
      S.cin += dt; S.t += dt; R.freeze = true; S.walking = S.walking || new Set(); S.walking.clear();
      if (S.skip) { finish(G, R, S); return true; }
      const st = S.steps[S.i];
      if (!st) { finish(G, R, S); return true; }
      let done = false;
      if (st.cam !== undefined) { const c = pt(G, R, st.cam); if (c) { if (!R.camT) R.camT = { x: G.player.x, y: G.player.y }; const k = Math.min(1, dt * (st.snap ? 12 : 2.2)); R.camT.x += (c.x - R.camT.x) * k; R.camT.y += (c.y - R.camT.y) * k; done = st.hold ? S.t >= st.hold : dist(R.camT, c) < 30 || S.t > 3; } else done = true; }
      else if (st.walk !== undefined) {
        const a = resolve(G, R, st.walk), to = pt(G, R, st.to), sp = st.speed || 150, stop = st.stop == null ? 12 : st.stop;
        if (!a || !a.alive || !to) done = true; else {
          const d = dist(a, to);
          if (d <= stop || S.t > (st.max || 7)) { done = true; if (st.face) { const fq = pt(G, R, st.face); if (fq) { a.face.x = fq.x - a.x; a.face.y = fq.y - a.y; } } }
          else { const dx = (to.x - a.x) / d, dy = (to.y - a.y) / d; a.scnV = { x: dx * sp, y: dy * sp }; a.face.x = dx; a.face.y = dy; S.walking.add(a); }
        }
      }
      else if (st.face !== undefined) { const a = resolve(G, R, st.face), to = pt(G, R, st.to); if (a && to) { a.face.x = to.x - a.x; a.face.y = to.y - a.y; } done = true; }
      else if (st.say !== undefined) {
        if (!S.cur) { WB.roadKit.say(R, st.say[0], st.say[1], st.dur); S.cur = true; S.t = 0; }
        if (S.next && S.t > 0.35) { R.dlg.length = 0; S.next = false; }
        done = R.dlg.length === 0 && S.cur;
      }
      else if (st.wait !== undefined) done = S.t >= st.wait;
      else if (st.fn) { st.fn(G, R); done = true; }
      else done = true;
      holdAll(G, S);
      if (done) { S.i++; S.t = 0; S.cur = null; for (const f of G.F) if (f.scnV && !S.walking.has(f)) f.scnV = null; }
      return false;
    },
    active: function (R) { return !!(R && R.scene); }
  };
  // bandes noires + bouton Passer ; toucher n'importe où pour passer la réplique courante
  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H, f) {
    prevHud(ctx, G, W, H, f); const R = G.road, S = R && R.scene; if (!S) return;
    const k = Math.min(1, S.cin * 2) * H * 0.09; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, k); ctx.fillRect(0, H - k, W, k);
    const U = WB.ui; U.panel(W - 112, Math.max(14, k + 6), 98, 30, { r: 10, fill: 'rgba(0,0,0,.6)', stroke: '#fff' }); U.text('Passer ▸▸', W - 63, Math.max(14, k + 6) + 20, 14, '#fff', 'center', 3);
  };
  const inp = e => {
    const G = WB.G, R = G && G.road, S = R && R.scene; if (!S) return;
    if (e.type === 'keydown') { if (e.key === 'Escape') S.skip = true; else if (e.key === 'Enter' || e.key === ' ') S.next = true; return; }
    const r = e.target && e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null; if (!r || !r.width) { S.next = true; return; }
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    if (fx > 0.82 && fy < 0.2) S.skip = true; else S.next = true;
  };
  window.addEventListener('pointerdown', inp); window.addEventListener('keydown', inp);
})(window.WB);
