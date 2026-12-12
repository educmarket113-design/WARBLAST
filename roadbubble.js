'use strict';
// Road Game : dialogues en bulles de bande dessinée.
// Un personnage qui parle a une bulle posée au-dessus de sa tête (la pointe vise sa tête). Le narrateur parle en bas de l'écran.
// Si le locuteur n'est pas à l'écran (ou introuvable), la bulle est ancrée sur le joueur plutôt que perdue, sauf pour le narrateur.
window.WB = window.WB || {};
(function (WB) {
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(le|la|les|l')\s*/, '').trim();
  // nom affiché -> test sur l'entité (cls du moteur, rôle de gardien, nom)
  const RULES = [
    [/prisonnier/, f => cls(f) === 'npc' && !f.road.survivor],
    [/survivant/, f => cls(f) === 'npc'],
    [/gardien des tempetes/, f => cls(f) === 'gardien'],
    [/seigneur de la foudre/, f => cls(f) === 'seigneur'],
    [/blizzard/, f => cls(f) === 'blizzard' || (f.road && f.road.guardianRole === 'blizzard')],
    [/gardien du givre|^givre/, f => cls(f) === 'givre' || (f.road && f.road.guardianRole === 'givre')],
    [/froid absolu/, f => cls(f) === 'froid' || (f.road && f.road.guardianRole === 'froid')],
    [/commandant des armees/, f => cls(f) === 'commandant'],
    [/zero eternel|^dieu du zero/, f => cls(f) === 'zero'],
    [/^guerrier/, f => cls(f) === 'c_cmd'],
    [/^sage|gardien du savoir/, f => cls(f) === 'c_sage'],
    [/princesse/, f => cls(f) === 'c_heal']
  ];
  function cls(f) { return f && f.road && f.road.cls; }
  function alive(f) { return f && f.alive !== false && typeof f.x === 'number'; }
  function candidates(G) {
    const R = G.road, out = [];
    for (const f of G.F) if (alive(f)) out.push(f);
    if (R && R.helpers) for (const h of R.helpers) if (alive(h) && out.indexOf(h) < 0) out.push(h);
    return out;
  }
  // renvoie l'entité qui parle, ou null (narrateur ou introuvable)
  WB.roadSpeaker = function (G, who) {
    const key = norm(who); if (!key || key === 'narrateur') return null;
    const list = candidates(G), v = G.view;
    const onScreen = f => !v || (f.x > v.x0 - 40 && f.x < v.x0 + v.w + 40 && f.y > v.y0 - 40 && f.y < v.y0 + v.h + 40);
    let pool = [];
    for (const [re, test] of RULES) if (re.test(key)) { pool = list.filter(test); break; }
    if (!pool.length) pool = list.filter(f => f.name && norm(f.name) === key);
    if (!pool.length) pool = list.filter(f => f.name && key.length > 4 && norm(f.name).indexOf(key) >= 0);
    if (!pool.length) return null;
    const seen = pool.filter(onScreen), me = G.player;
    const arr = seen.length ? seen : pool;
    if (me) arr.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y));
    return arr[0];
  };
  function wrapLines(ctx, s, w) { const words = String(s).split(' '), out = []; let line = ''; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; } if (line) out.push(line); return out; }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  // dessine le dialogue courant ; renvoie true s'il a été dessiné ici
  WB.roadSayBubble = function (ctx, G, W, H, d) {
    const v = G.view; if (!d) return false;
    const al = Math.max(0, Math.min(1, d.t * 5, (d.dur - d.t) * 3.5)), actor = WB.roadSpeaker(G, d.who), narr = norm(d.who) === 'narrateur';
    ctx.save(); ctx.globalAlpha = al; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    if (narr || !v) {   // narrateur : bandeau en bas, texte centré
      const fs = Math.max(13, Math.min(17, W / 56)); ctx.font = 'italic bold ' + fs + 'px sans-serif';
      const maxW = Math.max(220, W * 0.56 - 70), lines = wrapLines(ctx, d.txt, maxW - 44), lh = fs + 5, bh = lines.length * lh + 18, bw = Math.min(maxW, Math.max.apply(null, lines.map(l => ctx.measureText(l).width)) + 44), bx = 66, by = H - 40 - bh;
      ctx.fillStyle = 'rgba(8,10,22,.82)'; ctx.strokeStyle = 'rgba(255,214,120,.55)'; ctx.lineWidth = 2; rrect(ctx, bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, by + 9 + lh / 2 + i * lh)); ctx.restore(); return true;
    }
    // bulle ancrée sur la tête du locuteur (ou sur le joueur s'il n'est pas dans le monde)
    const a = actor || G.player; if (!a) { ctx.restore(); return false; }
    const kx = W / v.w, ky = H / v.h, sc = Math.min(kx, ky);
    const sx = (a.x - v.x0) * kx, headY = (a.y - v.y0) * ky - (a.r || 20) * (a.scale || 1) * 1.55 * sc;
    const fs = Math.max(13, Math.min(16, W / 58)); ctx.font = 'bold ' + fs + 'px sans-serif';
    const lines = wrapLines(ctx, d.txt, Math.min(250, W * 0.36)), lh = fs + 4;
    ctx.font = 'bold ' + (fs - 3) + 'px sans-serif'; let tw = ctx.measureText(String(d.who).toUpperCase()).width; ctx.font = 'bold ' + fs + 'px sans-serif'; for (const l of lines) tw = Math.max(tw, ctx.measureText(l).width);
    const bw = tw + 26, bh = lines.length * lh + 30;
    let bx = Math.max(8, Math.min(W - bw - 8, sx - bw / 2)); const by = Math.max(60, headY - 16 - bh); if (by < 96 && bx + bw > W - 190) bx = Math.max(8, W - 190 - bw); const tipY = Math.max(by + bh + 6, headY - 2);
    ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#10141e'; ctx.lineWidth = 3; rrect(ctx, bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
    const tx = Math.max(bx + 18, Math.min(bx + bw - 18, sx));
    ctx.beginPath(); ctx.moveTo(tx - 9, by + bh - 1); ctx.lineTo(Math.max(bx + 10, Math.min(bx + bw - 10, sx)), tipY); ctx.lineTo(tx + 9, by + bh - 1); ctx.closePath(); ctx.fillStyle = '#fffdf2'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffdf2'; ctx.fillRect(tx - 8, by + bh - 4, 16, 6);
    ctx.fillStyle = '#a02a3a'; ctx.font = 'bold ' + (fs - 3) + 'px sans-serif'; ctx.fillText(String(d.who).toUpperCase(), bx + 13, by + 14);
    ctx.fillStyle = '#10141e'; ctx.font = 'bold ' + fs + 'px sans-serif'; lines.forEach((l, i) => ctx.fillText(l, bx + 13, by + 31 + i * lh));
    ctx.restore(); return true;
  };
})(window.WB);
