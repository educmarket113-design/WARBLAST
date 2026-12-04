'use strict';
// Résistance des mini-boss et des boss suprêmes (Road Game).
// Les capacités gardent leur fonctionnement : elles s'appliquent, mais leurs conséquences sont fortement réduites.
// Référence initiale : dégâts à 5-10 % pour un mini-boss, 1-3 % pour un boss suprême ; contrôles très réduits, avec
// fenêtre d'immunité après un contrôle (aucun contrôle perpétuel possible) ; jamais d'invulnérabilité totale.
window.WB = window.WB || {};
(function (WB) {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  WB.RES = {
    guardian: { damageTaken: 0.75, hitCap: 0.20, ccMax: 0.35, ccImmune: 3.5, knock: 0.12, kcap: 100, slowAmt: 0.18, slowMax: 1.0, holeSec: 3.2, holeCool: 3.2, resistance: 0.25 },
    mini:     { damageTaken: 0.70, hitCap: 0.18, ccMax: 0.25, ccImmune: 4.5, knock: 0.08, kcap: 80,  slowAmt: 0.12, slowMax: 0.8, holeSec: 3.0, holeCool: 3.5, resistance: 0.30 },
    boss:     { damageTaken: 0.60, hitCap: 0.15, ccMax: 0.12, ccImmune: 6.0, knock: 0.03, kcap: 35,  slowAmt: 0.05, slowMax: 0.5, holeSec: 2.4, holeCool: 4.5, resistance: 0.40 }
  };
  WB.resInit = function (f, tier, element, weakness, resistance) {
    const d = WB.specialDefForFighter ? WB.specialDefForFighter(f) : null;
    tier = (d && d.tier) || tier || 'boss';
    const base = WB.RES[tier] || WB.RES.boss;
    const resist = resistance == null ? (d && d.resistance) : resistance;
    f.res = Object.assign({}, base, {
      tier: tier, ccT: 0, immuneT: 0, absorb: 0, holeImm: 0, ccBlocked: 0, hits: 0,
      element: element || (d && d.element) || null, weakness: weakness || (d && d.weakness) || null,
      resistance: resist == null ? base.resistance : resist,
      damageTaken: 1 - (resist == null ? base.resistance : resist)
    });
  };

  // Applique la résistance réelle : 40 % de résistance signifie que la cible reçoit 60 % des dégâts.
  // Le plafond évite seulement les dégâts instantanés extrêmes ; il ne réduit plus chaque attaque à 1-5 %.
  WB.resDmg = function (t, amt, opt) {
    const r = t.res; r.hits++;
    return Math.min(amt * (r.damageTaken == null ? 1 : r.damageTaken), t.maxhp * r.hitCap);
  };
  // durée d'un effet de contrôle au moment où il est appliqué
  WB.resCC = function (t, name, dur) {
    const r = t.res; if (name !== 'stun' && name !== 'frozen' && name !== 'root' && name !== 'slow') return dur * 0.5;
    if (r.immuneT > 0) { r.ccBlocked++; return 0; }
    return Math.min(dur * 0.5, r.ccMax);
  };
  // chaque image : nettoie les contrôles écrits directement dans f.st, gère les fenêtres d'immunité et les projections
  WB.resTick = function (f, dt) {
    const r = f.res, st = f.st; if (!r) return;
    if (r.immuneT > 0) r.immuneT -= dt; if (r.holeImm > 0) r.holeImm -= dt;
    const active = st.frozen > 0 || st.stun > 0 || st.root > 0;
    if (active) {
      if (r.immuneT > 0) { st.frozen = st.stun = st.root = 0; r.ccBlocked++; }
      else { r.ccT += dt; st.frozen = Math.min(st.frozen || 0, r.ccMax); st.stun = Math.min(st.stun || 0, r.ccMax); st.root = Math.min(st.root || 0, r.ccMax); if (r.ccT >= r.ccMax) { st.frozen = st.stun = st.root = 0; r.immuneT = r.ccImmune; r.ccT = 0; } }
    } else r.ccT = 0;
    if (st.slowT > 0) { if (r.immuneT > 0) st.slowT = 0; else { st.slowT = Math.min(st.slowT, r.slowMax); st.slowAmt = Math.min(st.slowAmt || 0.4, r.slowAmt); } }
    const k = Math.hypot(f.kx || 0, f.ky || 0); if (k > r.kcap) { f.kx *= r.kcap / k; f.ky *= r.kcap / k; }
    r.absorb = Math.max(0, r.absorb - dt * 2.5);
  };
  // trou noir : il attire réellement, absorbe visuellement, inflige des dégâts minimes, puis le boss résiste, ressort et reprend le combat
  WB.resHole = function (G, h, t, dx, dy, d, dt) {
    const r = t.res; if (r.holeImm > 0) return;
    if (!h.owner) h.owner = h.f; if (!h.r) h.r = h.pull;   // le trou noir évolué (evolve.js) nomme son lanceur f et son rayon pull
    h.resT = h.resT || {}; const tt = h.resT[t.id] = (h.resT[t.id] || 0) + dt, frac = clamp(tt / r.holeSec, 0, 1);
    const pull = 230 * (1 - 0.85 * frac) * dt, L = d || 1;
    t.x += dx / L * Math.min(pull, d); t.y += dy / L * Math.min(pull, d); G.world.collide(t, G.walls);
    r.absorb = Math.max(r.absorb, clamp(1 - d / Math.max(70, h.r), 0, 1) * (1 - 0.35 * frac));
    G.damage(t, 90 * dt, h.owner, 'hole', { dot: true });
    if (Math.random() < dt * 14) G.fx('burst', t.x + (Math.random() - 0.5) * 40, t.y + (Math.random() - 0.5) * 40, { col: '#b080ff', n: 2, life: 0.4 });
    if (tt >= r.holeSec) {   // il se libère
      const ex = -dx / L, ey = -dy / L, out = h.r + t.r + 26;
      t.x = h.x + ex * out; t.y = h.y + ey * out; G.world.collide(t, G.walls); r.holeImm = r.holeCool; r.absorb = 0; h.resT[t.id] = 0;
      G.fx('ring', t.x, t.y, { r: 70, col: '#b080ff', life: 0.45, w: 6 }); G.shake(4); G.text(t.x, t.y - 50, 'Résiste', '#d9c4ff', 17);
    }
  };
})(window.WB);
