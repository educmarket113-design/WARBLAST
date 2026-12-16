'use strict';
// Capacités animées en plusieurs temps : Glace (flocon puis pointes de cristal qui éclatent), Feu (charge, lancement, pilier de flammes à l'impact),
// Électricité (cercle de charge, foudre dentelée, impact avec éclats). Tout est calculé en fonction du temps : aucun état à mettre à jour.
// Le gameplay (dégâts, portées, délais) n'est pas modifié : ces effets se superposent aux capacités existantes.
(function (WB) {
  const PI2 = Math.PI * 2, SQ = 0.58;   // SQ : écrasement vertical des motifs posés au sol (vue de dessus inclinée)
  const hs = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const cl = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v));
  const ease = u => 1 - Math.pow(1 - cl(u), 3);
  const back = u => { u = cl(u); const c1 = 2.2; return 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };   // dépasse puis se pose
  const seg = (t, a, b) => cl((t - a) / (b - a));   // progression d'une phase entre a et b
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + cl(a) + ')'; };
  function glow(c, x, y, r, col, a) { if (r < 0.6 || a <= 0.01) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); }
  const add = c => { c.save(); c.globalCompositeOperation = 'lighter'; };
  function ell(c, x, y, rx, ry, rot, a0, a1) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, a0 || 0, a1 == null ? PI2 : a1); }

  // ---------------- GLACE ----------------
  function snowflake(c, x, y, R, rot, a) {   // flocon à 6 branches avec ramifications, posé au sol
    c.save(); c.translate(x, y); c.scale(1, SQ); c.rotate(rot); c.lineCap = 'round';
    for (const [w, col, al] of [[7, '#17b6ff', 0.35], [3, '#bff4ff', 0.9], [1.3, '#ffffff', 1]]) {
      c.strokeStyle = rgba(col, al * a); c.lineWidth = w;
      for (let i = 0; i < 6; i++) {
        c.save(); c.rotate(i * PI2 / 6); c.beginPath(); c.moveTo(R * 0.2, 0); c.lineTo(R, 0);
        for (const [p, l] of [[0.45, 0.3], [0.7, 0.22]]) { c.moveTo(R * p, 0); c.lineTo(R * (p + 0.14), R * l); c.moveTo(R * p, 0); c.lineTo(R * (p + 0.14), -R * l); }
        c.stroke(); c.restore();
      }
    }
    c.strokeStyle = rgba('#e8fbff', 0.8 * a); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 6; i++) { const q = i * PI2 / 6; i ? c.lineTo(Math.cos(q) * R * 0.28, Math.sin(q) * R * 0.28) : c.moveTo(Math.cos(q) * R * 0.28, Math.sin(q) * R * 0.28); } c.closePath(); c.stroke();
    c.restore();
  }
  function crystal(c, x, y, h, w, lean, a, k) {   // pointe de cristal à deux facettes, base au sol en (x,y)
    const tx = x + lean * h, ty = y - h;
    add(c); glow(c, x, y - h * 0.35, h * 0.55 + 8, '#1fb6ff', 0.32 * a); c.restore();   // halo bleu autour du cristal
    c.fillStyle = rgba('#27b8ff', 0.7 * a); c.beginPath(); c.moveTo(x - w, y); c.lineTo(tx, ty); c.lineTo(x + w * 0.15, y + w * 0.25); c.closePath(); c.fill();
    c.fillStyle = rgba(k ? '#e8fdff' : '#8fe8ff', 0.75 * a); c.beginPath(); c.moveTo(x + w * 0.15, y + w * 0.25); c.lineTo(tx, ty); c.lineTo(x + w, y); c.closePath(); c.fill();
    c.strokeStyle = rgba('#ffffff', 0.9 * a); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - w, y); c.lineTo(tx, ty); c.lineTo(x + w, y); c.moveTo(tx, ty); c.lineTo(x + w * 0.15, y + w * 0.25); c.stroke();
  }
  function iceNova(c, e) {
    const t = e.t, R = e.r || 160, N = 16, s0 = e._s = e._s != null ? e._s : Math.random() * 100;
    // 1. charge : le flocon se forme sous le lanceur et tourne
    const f1 = back(seg(t, 0, 0.32)), fade = 1 - seg(t, 0.5, 0.85);
    add(c);
    if (fade > 0) { glow(c, e.x, e.y, R * 0.5 * f1, '#17d8ff', 0.28 * fade); snowflake(c, e.x, e.y, R * 0.62 * f1, t * 0.9, fade); }
    for (let i = 0; i < 10; i++) { const ph = seg(t, 0.02, 0.32), ang = i * 0.63 + s0, d = R * (1 - ph) * (0.5 + 0.5 * hs(i + s0)); if (ph < 1) glow(c, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d * SQ, 5, '#eaffff', 0.8 * ph); }   // lumière qui converge
    // 2. onde de choc givrée
    const w = seg(t, 0.3, 0.75);
    if (w > 0 && w < 1) { c.strokeStyle = rgba('#d8fbff', 0.85 * (1 - w)); c.lineWidth = 6 * (1 - w) + 1; ell(c, e.x, e.y, R * ease(w), R * ease(w) * SQ); c.stroke(); glow(c, e.x, e.y, R * ease(w), '#7fe6ff', 0.12 * (1 - w)); }
    c.restore();
    if (e.spikes === false) return;
    // 3. pointes de cristal en couronne : jaillissent en vague, tiennent, puis se brisent
    const L = [];
    for (let i = 0; i < N + 8; i++) {
      const inner = i >= N, a = (inner ? (i - N) / 8 : i / N) * PI2 + hs(i + s0) * 0.3, d = R * (inner ? 0.42 + 0.1 * hs(i) : 0.72 + 0.26 * hs(i + 9));
      L.push({ i: i, x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d * SQ, a: a, inner: inner });
    }
    L.sort((p, q) => p.y - q.y);
    for (const p of L) {
      const dl = 0.3 + (p.a / PI2) * 0.22 + 0.04 * hs(p.i), up = back(seg(t, dl, dl + 0.2)), brk = seg(t, 1.0 + 0.1 * hs(p.i + 3), 1.35 + 0.1 * hs(p.i));
      const H = (p.inner ? 44 : 62 + 40 * hs(p.i + 5)) * up * (1 - brk * 0.9), Wd = (p.inner ? 8 : 11) * (0.5 + 0.5 * up);
      if (H > 1 && brk < 1) { crystal(c, p.x, p.y, H, Wd, (hs(p.i + 2) - 0.5) * 0.3, 1 - brk * 0.6, p.i & 1); if (up < 1) { add(c); glow(c, p.x, p.y, 20 * (1 - up) + 6, '#eaffff', 0.5 * (1 - up)); c.restore(); } }
      if (brk > 0) {   // éclats de verre : projetés puis retombent
        const tau = brk * 0.55; c.save(); c.globalAlpha = 1 - brk;
        for (let k = 0; k < 3; k++) { const ang = hs(p.i * 3 + k) * PI2, v = 90 + 120 * hs(p.i + k * 7), sx = p.x + Math.cos(ang) * v * tau, sy = p.y - 40 - Math.abs(Math.sin(ang)) * 150 * tau + 520 * tau * tau * 0.5;
          c.save(); c.translate(sx, sy); c.rotate(brk * 6 + k); c.fillStyle = rgba('#d8fbff', 0.9); c.beginPath(); c.moveTo(0, -5); c.lineTo(3, 3); c.lineTo(-3, 2); c.closePath(); c.fill(); c.restore(); }
        c.restore();
      }
    }
    // 4. brume froide qui monte et neige qui retombe
    const m = seg(t, 0.9, e.life);
    if (m > 0) { add(c); for (let i = 0; i < 9; i++) { const a = hs(i + s0) * PI2, d = R * 0.85 * Math.sqrt(hs(i + 4)); glow(c, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * SQ - 30 * m - 12 * hs(i), 26 + 14 * hs(i + 2), '#cfefff', 0.22 * Math.sin(m * Math.PI)); } c.restore(); }
  }

  // ---------------- FEU ----------------
  function fireCast(c, e) {   // charge puis lancement : la boule se gonfle, aspire des braises, puis jaillit en gerbe vers l'avant
    const t = e.t, dx = e.dx || 1, dy = e.dy || 0, ox = e.x + dx * 26, oy = e.y + dy * 26 - 4;
    add(c);
    const ch = seg(t, 0, 0.16), rel = seg(t, 0.14, e.life);
    if (rel < 1) {
      const r = (6 + 15 * back(ch)) * (1 - rel * 0.6);
      glow(c, ox, oy, r * 2.6, '#ff3a00', 0.5 * (1 - rel)); glow(c, ox, oy, r * 1.5, '#ff9a00', 0.8 * (1 - rel)); glow(c, ox, oy, r * 0.8, '#fff3b0', 1 - rel * 0.7);
      for (let i = 0; i < 9; i++) { const ph = cl(ch * 1.2 - 0.05 * i), ang = i * 0.7 + e.t * 4, d = 46 * (1 - ph); if (ph < 1 && ph > 0) glow(c, ox + Math.cos(ang) * d, oy + Math.sin(ang) * d * 0.8, 3.5, '#ffd24a', 0.9 * ph); }   // braises aspirées
    }
    if (rel > 0) {   // gerbe de flammes éjectée vers l'avant
      for (let i = 0; i < 7; i++) { const q = i / 7, d = 14 + rel * (50 + 70 * q), sp = (hs(i + e.x) - 0.5) * 0.7 * q; const px = ox + (dx * Math.cos(sp) - dy * Math.sin(sp)) * d, py = oy + (dy * Math.cos(sp) + dx * Math.sin(sp)) * d; glow(c, px, py, 16 * (1 - rel) * (1 - q * 0.4), q < 0.4 ? '#ffe14a' : '#ff5a00', 0.7 * (1 - rel)); }
      c.strokeStyle = rgba('#fff0a0', 0.8 * (1 - rel)); c.lineWidth = 3; ell(c, ox, oy, 12 + 38 * ease(rel), (12 + 38 * ease(rel)) * 0.8); c.stroke();
    }
    c.restore();
  }
  function fireHit(c, e) {   // éclair blanc, onde, pilier de flammes qui monte puis se tord et s'éteint en fumée
    const t = e.t, s0 = e._s = e._s != null ? e._s : Math.random() * 50, x = e.x, y = e.y;
    add(c);
    const fl = 1 - seg(t, 0, 0.16); glow(c, x, y, 70 * (1 - fl * 0.4), '#fff3b0', 0.9 * fl);
    const w = seg(t, 0.02, 0.5); if (w < 1) { c.strokeStyle = rgba('#ffb23a', 0.8 * (1 - w)); c.lineWidth = 5 * (1 - w) + 1; ell(c, x, y + 4, 12 + 58 * ease(w), (12 + 58 * ease(w)) * SQ); c.stroke(); }
    glow(c, x, y + 4, 52, '#ff3a00', 0.35 * (1 - seg(t, 0.5, 1.1)));   // sol brûlé qui luit
    const up = ease(seg(t, 0.05, 0.38)), down = seg(t, 0.55, 1.05), H = 105 * up * (1 - down * 0.85);
    if (H > 3) {
      for (let i = 0; i < 11; i++) {
        const q = i / 10, sway = Math.sin(t * 14 + i * 0.9 + s0) * 9 * q * (1 + down), px = x + sway, py = y - q * H, wd = (24 * (1 - q * 0.75) + 4) * (1 - down * 0.5) * (1 + 0.12 * Math.sin(t * 22 + i));
        glow(c, px, py, wd * 1.5, '#ff2a00', 0.55 * (1 - q * 0.4)); glow(c, px, py, wd, q < 0.45 ? '#ff9a00' : '#ff5a00', 0.8); if (q < 0.65) glow(c, px, py + 3, wd * 0.5, '#fff0a0', 0.9 * (1 - q));
      }
    }
    for (let i = 0; i < 12; i++) { const ph = seg(t, 0.04 + 0.03 * i, 0.9 + 0.05 * i); if (ph > 0 && ph < 1) glow(c, x + (hs(i + s0) - 0.5) * 70 + Math.sin(ph * 9 + i) * 7, y - ph * (60 + 80 * hs(i + 3)), 2.8, '#ffd24a', 0.9 * (1 - ph)); }   // étincelles
    c.restore();
    const sm = seg(t, 0.55, e.life);   // fumée
    if (sm > 0) for (let i = 0; i < 5; i++) { const q = cl(sm * 1.2 - i * 0.1); if (q <= 0) continue; c.fillStyle = 'rgba(40,34,40,' + (0.28 * (1 - q)) + ')'; c.beginPath(); c.arc(x + Math.sin(i * 2 + t * 3) * 14, y - 40 - q * 70 - i * 8, 10 + 16 * q, 0, PI2); c.fill(); }
  }

  // ---------------- ÉLECTRICITÉ ----------------
  function boltPath(x, y, s, top, jit) {
    const pts = [[x + (hs(s) - 0.5) * 20, y - top]]; let py = y - top, px = pts[0][0];
    while (py < y - 30) { py += 28 + 26 * hs(s + py); px += (hs(s * 3 + py) - 0.5) * jit; pts.push([px, py]); }
    pts.push([x, y]); return pts;
  }
  function strokePts(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
  function boltWarn(c, e) {   // cercle runique qui se grave au sol, énergie qui monte, colonne de lumière qui s'affine
    const t = e.t, R = e.r || 56, u = cl(t / e.life), g = ease(seg(u, 0, 0.55));
    add(c);
    glow(c, e.x, e.y, R * 1.3, '#ffe94a', 0.22 * u);
    c.strokeStyle = rgba('#fff7a0', 0.5 + 0.5 * u); c.lineWidth = 2.5; ell(c, e.x, e.y, R * g, R * g * SQ); c.stroke();
    c.strokeStyle = rgba('#4aa8ff', 0.8); c.lineWidth = 1.5; ell(c, e.x, e.y, R * g * 0.62, R * g * 0.62 * SQ); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2 + t * 4, k = i & 1 ? 0.62 : 1; c.strokeStyle = rgba('#ffffff', 0.9 * g); c.lineWidth = 2; c.beginPath(); c.moveTo(e.x + Math.cos(a) * R * g * 0.82, e.y + Math.sin(a) * R * g * 0.82 * SQ); c.lineTo(e.x + Math.cos(a) * R * g * k * 1.08, e.y + Math.sin(a) * R * g * k * 1.08 * SQ); c.stroke(); }
    c.save(); c.translate(e.x, e.y); c.scale(1, SQ); c.rotate(-t * 2.4); c.strokeStyle = rgba('#ffe94a', 0.85 * g); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i / 3 * PI2, r = R * 0.5 * g; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); c.restore();
    for (let i = 0; i < 8; i++) { const ph = (t * 1.6 + hs(i)) % 1, a = hs(i + 4) * PI2, d = R * 0.9 * Math.sqrt(hs(i + 8)); c.strokeStyle = rgba('#fff7a0', 0.8 * (1 - ph)); c.lineWidth = 2; c.beginPath(); c.moveTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * SQ); c.lineTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * SQ - 14 - 30 * ph); c.stroke(); }
    const lw = u * u * 9; if (lw > 0.5) { c.strokeStyle = rgba('#ffffff', 0.35 * u); c.lineWidth = lw; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x, e.y - 320); c.stroke(); }
    c.restore();
  }
  function boltStrike(c, e) {
    const t = e.t, x = e.x, y = e.y, s0 = e._s = e._s != null ? e._s : Math.random() * 90, fk = Math.floor(t * 28);
    add(c);
    const fl = 1 - seg(t, 0, 0.12); glow(c, x, y, 110 * (0.6 + fl * 0.5), '#ffffff', 0.85 * fl); glow(c, x, y, 150, '#4aa8ff', 0.3 * (1 - seg(t, 0, 0.5)));
    const bw = 1 - seg(t, 0.08, 0.4);   // la foudre s'affine puis disparaît, en tremblant
    if (bw > 0) {
      const main = boltPath(x, y, s0 + fk, 460, 46);
      for (const [wd, col, al] of [[22 * bw + 3, '#2f6bff', 0.25], [11 * bw + 2, '#7fd0ff', 0.6], [4.5 * bw + 1, '#ffffff', 1]]) { c.strokeStyle = rgba(col, al); c.lineWidth = wd; c.lineJoin = 'round'; strokePts(c, main); }
      for (let b = 0; b < 3; b++) { const k = 3 + b * 2, o = main[Math.min(main.length - 2, k)], dir = b & 1 ? 1 : -1; const br = [o]; let bx = o[0], by = o[1]; for (let j = 0; j < 4; j++) { bx += dir * (14 + 14 * hs(s0 + fk + b * 9 + j)); by += 18 + 14 * hs(b + j + fk); br.push([bx, by]); } c.strokeStyle = rgba('#bfe8ff', 0.8 * bw); c.lineWidth = 2; strokePts(c, br); }
    }
    const w = seg(t, 0.02, 0.55); if (w < 1) { c.strokeStyle = rgba('#d8f4ff', 0.9 * (1 - w)); c.lineWidth = 5 * (1 - w) + 1; ell(c, x, y, 14 + 90 * ease(w), (14 + 90 * ease(w)) * SQ); c.stroke(); }
    const ck = 1 - seg(t, 0.1, 0.9);   // fissures lumineuses au sol
    if (ck > 0) for (let i = 0; i < 7; i++) { const a = i / 7 * PI2 + hs(i + s0) * 0.5, L = (30 + 40 * hs(i + 3)) * ease(seg(t, 0.02, 0.2)); c.strokeStyle = rgba(i & 1 ? '#7fd0ff' : '#ffffff', 0.85 * ck); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L * 0.5 + (hs(i) - 0.5) * 8, y + Math.sin(a) * L * 0.5 * SQ); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * SQ); c.stroke(); }
    for (let i = 0; i < 16; i++) { const a = hs(i + s0) * PI2, v = 120 + 200 * hs(i + 5), tau = t * 0.9, d = v * tau, a1 = 1 - seg(t, 0.15, 0.7); if (a1 > 0) { c.strokeStyle = rgba(i & 1 ? '#ffffff' : '#7fd0ff', a1); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d * SQ - 26 * tau * 4 + 300 * tau * tau); c.lineTo(x + Math.cos(a) * (d + 10), y + Math.sin(a) * (d + 10) * SQ - 26 * tau * 4 + 300 * tau * tau); c.stroke(); } }
    // arcs résiduels qui rampent au sol
    const af = seg(t, 0.18, 0.8); if (af > 0 && af < 1 && (fk & 1)) for (let i = 0; i < 3; i++) { const a = hs(i + fk * 0.3 + s0) * PI2, r0 = 20 + 20 * hs(i + 7); c.strokeStyle = rgba('#bfe8ff', 0.8 * (1 - af)); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * SQ); c.lineTo(x + Math.cos(a + 0.3) * (r0 + 14) + (hs(fk + i) - 0.5) * 12, y + Math.sin(a + 0.3) * (r0 + 14) * SQ - 6); c.lineTo(x + Math.cos(a + 0.5) * (r0 + 26), y + Math.sin(a + 0.5) * (r0 + 26) * SQ); c.stroke(); }
    c.restore();
    // débris hexagonaux projetés puis retombés
    const db = seg(t, 0.03, 0.8); if (db > 0 && db < 1) for (let i = 0; i < 9; i++) { const a = hs(i + s0 + 2) * PI2, v = 70 + 90 * hs(i + 1), tau = db * 0.85, px = x + Math.cos(a) * v * tau, py = y - 150 * tau * (0.6 + hs(i)) + 360 * tau * tau * 0.8 + Math.sin(a) * 12; c.save(); c.translate(px, py); c.rotate(db * 7 + i); c.fillStyle = rgba(i & 1 ? '#8fdcff' : '#e8fbff', 1 - db); c.beginPath(); for (let k = 0; k < 6; k++) { const q = k / 6 * PI2; k ? c.lineTo(Math.cos(q) * 5, Math.sin(q) * 5) : c.moveTo(5, 0); } c.closePath(); c.fill(); c.restore(); }
  }


  // ---------------- TROU NOIR ----------------
  function drawHole(c, h, time) {
    const open = back(h.age / 0.45), shut = h.closing > 0 ? Math.max(0, h.closing / (h.got >= h.cap ? 0.35 : 0.4)) : 1, u = Math.min(1.08, open) * shut;
    const R = (h.L >= 5 ? h.pull : h.pull * 0.92) * u; if (R < 3) return;
    const core = Math.max(10, h.core * u), x = h.x, y = h.y, sd = h.sd = h.sd != null ? h.sd : Math.random() * 40;
    c.save(); c.translate(x, y);
    // ouverture : onde d'espace qui se propage ; fermeture : implosion lumineuse
    if (h.age < 0.7) { const w = h.age / 0.7; c.strokeStyle = rgba('#d9a8ff', 0.8 * (1 - w)); c.lineWidth = 4 * (1 - w) + 1; ell(c, 0, 0, R * (0.4 + 0.9 * ease(w)), R * (0.4 + 0.9 * ease(w)) * 0.82); c.stroke(); }
    if (h.closing > 0) { const w = 1 - shut; add(c); glow(c, 0, 0, R * (1 - w) + 12, '#ffffff', 0.6 * w); glow(c, 0, 0, R * 0.6, '#ff3fd8', 0.4 * w); c.restore(); }
    // fond sombre, comme une flaque d'ombre qui aspire la lumière
    let g = c.createRadialGradient(0, 0, core * 0.3, 0, 0, R); g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.45, 'rgba(18,0,38,0.78)'); g.addColorStop(1, 'rgba(70,10,130,0)'); c.fillStyle = g; ell(c, 0, 0, R, R * 0.86); c.fill();
    // tentacules d'encre qui ondulent autour du cœur (noir bordé de magenta)
    for (let i = 0; i < 7; i++) {
      const a0 = i / 7 * PI2 + hs(i + sd) * 0.6 + time * 0.35, L = R * (0.46 + 0.4 * hs(i + sd + 3)) * (0.85 + 0.15 * Math.sin(time * 3 + i)), wob = Math.sin(time * 4 + i * 1.7) * 0.5;
      const ex = Math.cos(a0 + wob * 0.4) * L, ey = Math.sin(a0 + wob * 0.4) * L * 0.86, mx = Math.cos(a0 - 0.5 + wob) * L * 0.55, my = Math.sin(a0 - 0.5 + wob) * L * 0.55 * 0.86;
      c.lineCap = 'round'; c.strokeStyle = rgba('#ff3fd8', 0.35); c.lineWidth = 9; c.beginPath(); c.moveTo(Math.cos(a0) * core * 0.6, Math.sin(a0) * core * 0.6); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
      c.strokeStyle = 'rgba(6,0,14,0.95)'; c.lineWidth = 5.5; c.beginPath(); c.moveTo(Math.cos(a0) * core * 0.6, Math.sin(a0) * core * 0.6); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
      c.fillStyle = rgba('#ff5cf0', 0.8); c.beginPath(); c.arc(ex, ey, 2.2, 0, PI2); c.fill();
    }
    // disque d'accrétion : bras spiralés plus rapides près du centre
    add(c);
    for (let arm = 0; arm < 5; arm++) {
      let px = 0, py = 0;
      for (let k = 0; k <= 26; k++) {
        const q = k / 26, rr = core * 0.9 + (R * 0.95 - core * 0.9) * q, ang = arm / 5 * PI2 + q * 3.6 + time * (2.2 + 5.5 * (1 - q)), X = Math.cos(ang) * rr, Y = Math.sin(ang) * rr * 0.86;
        if (k) { c.strokeStyle = rgba(q < 0.35 ? '#ffffff' : q < 0.7 ? '#ff4de0' : '#8a3cff', (0.15 + 0.7 * (1 - q)) * Math.min(1, u)); c.lineWidth = 1 + 2.4 * (1 - q); c.beginPath(); c.moveTo(px, py); c.lineTo(X, Y); c.stroke(); }
        px = X; py = Y;
      }
    }
    // poussière aspirée : traînées tangentielles qui se resserrent
    for (let i = 0; i < 26; i++) {
      const ph = (time * 0.55 + hs(i + sd)) % 1, rr = R * (1 - ph) + core * 0.9 * ph, ang = hs(i + 5) * PI2 + time * 1.4 + ph * 5, X = Math.cos(ang) * rr, Y = Math.sin(ang) * rr * 0.86;
      c.strokeStyle = rgba(i & 1 ? '#ffffff' : '#ff9af0', 0.85 * (0.2 + ph) * Math.min(1, u)); c.lineWidth = 1.6; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - Math.sin(ang) * 7 * (1 + ph), Y + Math.cos(ang) * 6 * (1 + ph)); c.stroke();
    }
    c.restore();
    // horizon des événements : disque noir, anneau de lumière déformée qui palpite
    g = c.createRadialGradient(0, 0, core * 0.2, 0, 0, core * 1.05); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#05000c'); g.addColorStop(1, 'rgba(5,0,12,0)'); c.fillStyle = g; ell(c, 0, 0, core * 1.05, core * 0.9); c.fill();
    add(c); const pul = 1 + 0.06 * Math.sin(time * 9);
    c.strokeStyle = rgba('#ff5cf0', 0.9); c.lineWidth = 3; ell(c, 0, 0, core * pul, core * pul * 0.86); c.stroke();
    c.strokeStyle = rgba('#ffffff', 0.9); c.lineWidth = 1.3; ell(c, 0, 0, core * pul + 3, (core * pul + 3) * 0.86, 0, time * 3, time * 3 + 4.2); c.stroke();
    glow(c, 0, 0, core * 1.9, '#b030ff', 0.28); c.restore();
    c.restore();
    c.save(); c.translate(x, y);
    if (h.L >= 5) { const left = Math.max(0, h.life - h.age) / h.life; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R + 6, -Math.PI / 2, -Math.PI / 2 + PI2 * left); c.stroke(); }
    else if (h.cap > 1) for (let k = 0; k < h.cap; k++) { c.fillStyle = k < h.got ? '#ffffff' : 'rgba(20,0,40,.8)'; c.strokeStyle = '#c8a8ff'; c.lineWidth = 1.5; c.beginPath(); c.arc((k - (h.cap - 1) / 2) * 14, -R - 8, 4.5, 0, PI2); c.fill(); c.stroke(); }
    c.restore();
  }
  WB.drawBlackHoles = function (c, g, time) { if (!g.bh) return; for (const h of g.bh) drawHole(c, h, time); };

  // ---------------- VENT : tornade et rafales ----------------
  function drawTornado(c, w, time) {
    const fade = Math.min(1, (w.life - w.t) / 0.4, w.t / 0.25 + 0.15), grow = ease(w.t / 0.35), H = 120 * grow, sd = w.sd = w.sd != null ? w.sd : Math.random() * 30;
    if (fade <= 0.01) return;
    c.save(); c.globalAlpha = 0.25 * fade; c.fillStyle = '#000'; ell(c, w.x, w.y + 6, 26, 9); c.fill(); c.globalAlpha = 1;
    // poussière au pied qui tourbillonne
    for (let i = 0; i < 8; i++) { const a = w.rot * 0.6 + i * 0.8, d = 22 + 10 * hs(i + sd); c.fillStyle = 'rgba(210,225,215,' + 0.22 * fade + ')'; c.beginPath(); c.arc(w.x + Math.cos(a) * d, w.y + 4 + Math.sin(a) * d * 0.35, 7 + 4 * hs(i), 0, PI2); c.fill(); }
    // silhouette de l'entonnoir : bords qui ondulent
    const prof = u => 7 + 33 * Math.pow(u, 1.35), wob = u => Math.sin(time * 5 + u * 7 + sd) * 3.5 * u;
    c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, y = w.y + 4 - u * H; i ? c.lineTo(w.x - prof(u) + wob(u), y) : c.moveTo(w.x - prof(u) + wob(u), y); } for (let i = 14; i >= 0; i--) { const u = i / 14, y = w.y + 4 - u * H; c.lineTo(w.x + prof(u) + wob(u), y); } c.closePath();
    const gr = c.createLinearGradient(0, w.y + 4, 0, w.y - H); gr.addColorStop(0, 'rgba(95,140,130,0.75)'); gr.addColorStop(1, 'rgba(225,245,240,0.3)'); c.globalAlpha = fade; c.fillStyle = gr; c.fill();
    // filets de vent en hélice : fins, nombreux, à vitesses différentes
    c.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const u = i / 15, y = w.y + 4 - u * H, rx = prof(u), ry = rx * 0.3, ph = w.rot * (1.5 - u * 0.7) + i * 1.7, sx = wob(u);
      c.strokeStyle = i & 1 ? 'rgba(255,255,255,' + 0.85 * fade + ')' : 'rgba(150,225,210,' + 0.8 * fade + ')'; c.lineWidth = 1.2 + 1.2 * (1 - u); c.beginPath(); c.ellipse(w.x + sx, y, rx, ry, 0, ph, ph + 2.2 + 1.2 * hs(i + sd)); c.stroke();
    }
    // débris : feuilles et poussière entraînées vers le haut
    for (let i = 0; i < 16; i++) {
      const ph = (time * 0.7 + hs(i + sd)) % 1, u = ph, a = w.rot * (2 - u) + i * 2.1, rx = prof(u) * (1.05 + 0.2 * hs(i)), X = w.x + Math.cos(a) * rx + wob(u), Y = w.y + 4 - u * H + Math.sin(a) * rx * 0.3;
      c.save(); c.translate(X, Y); c.rotate(a * 2); c.globalAlpha = fade * (1 - u * 0.5); c.fillStyle = i % 3 === 0 ? '#7ab648' : i % 3 === 1 ? '#c9b78a' : '#ffffff'; c.beginPath(); c.ellipse(0, 0, 3.4 - u, 1.6, 0, 0, PI2); c.fill(); c.restore();
    }
    c.restore();
  }
  WB.cineTornado = drawTornado;
  function gust(c, e, u, a, t) {   // souffle : filets courbes qui partent du centre en tourbillonnant, nuage de poussière devant
    const R = e.r, front = R * ease(u * 1.6), half = e.half, n = Math.max(7, Math.round(half * 15)), s0 = e._s = e._s != null ? e._s : Math.random() * 20;
    if (half > 1.2) {   // souffle à 360° : arcs qui tournent en s'éloignant, comme une onde de vent
      c.save(); c.translate(e.x, e.y); c.lineCap = 'round';
      for (let i = 0; i < 18; i++) {
        const f = cl(u * 1.6 - hs(i * 3 + s0) * 0.2), rr = R * ease(f) * (0.4 + 0.6 * hs(i + 1)), a0 = i * PI2 / 18 + t * 2.4 + hs(i + 4), len = 0.5 + 0.9 * hs(i + 7);
        if (rr < 6) continue; const fa = a * (1 - f * 0.4);
        c.strokeStyle = 'rgba(140,220,205,' + 0.4 * fa + ')'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, rr, a0, a0 + len); c.stroke();
        c.strokeStyle = 'rgba(240,255,252,' + 0.9 * fa + ')'; c.lineWidth = 1.5; c.stroke();
        const ex = Math.cos(a0 + len) * rr, ey = Math.sin(a0 + len) * rr; c.beginPath(); c.arc(ex, ey, 3 + 2 * hs(i + 9), a0 + len, a0 + len + 4.2); c.stroke();
      }
      c.strokeStyle = 'rgba(255,255,255,' + 0.55 * a + ')'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, front, 0, PI2); c.stroke();
      c.restore();
      for (let i = 0; i < 8; i++) { const an = hs(i + s0) * PI2, d = front * (0.5 + 0.5 * hs(i + 2)); c.fillStyle = 'rgba(215,225,215,' + 0.2 * a + ')'; c.beginPath(); c.arc(e.x + Math.cos(an) * d, e.y + Math.sin(an) * d, 8 + 10 * u, 0, PI2); c.fill(); }
      return;
    }
    c.save(); c.translate(e.x, e.y); c.rotate(e.ang); c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const q = n === 1 ? 0.5 : i / (n - 1), an = -half + 2 * half * q + (hs(i + s0) - 0.5) * 0.15, lag = hs(i * 3 + s0) * 0.35, f = cl((u * 1.6 - lag * 0.5)), d1 = R * ease(f), d0 = Math.max(0, d1 - R * (0.32 + 0.2 * hs(i)));
      if (d1 < 4) continue; const sw = 0.2 * (hs(i + 5) - 0.5) + Math.sin(t * 9 + i) * 0.03;
      c.strokeStyle = 'rgba(235,255,250,' + 0.9 * a + ')'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(Math.cos(an) * d0, Math.sin(an) * d0); c.quadraticCurveTo(Math.cos(an + sw * 1.8) * (d0 + d1) / 2, Math.sin(an + sw * 1.8) * (d0 + d1) / 2, Math.cos(an + sw) * d1, Math.sin(an + sw) * d1); c.stroke();
      c.strokeStyle = 'rgba(140,220,205,' + 0.45 * a + ')'; c.lineWidth = 4.5; c.stroke();
      if (f > 0.1 && f < 0.95) { const cx = Math.cos(an + sw) * d1, cy = Math.sin(an + sw) * d1; c.strokeStyle = 'rgba(255,255,255,' + 0.8 * a + ')'; c.lineWidth = 1.3; c.beginPath(); c.arc(cx, cy, 4 + 3 * hs(i + 9), t * 10 + i, t * 10 + i + 4); c.stroke(); }   // petit tourbillon en tête
    }
    if (half > 1) { c.strokeStyle = 'rgba(255,255,255,' + 0.5 * a + ')'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, front, -half, half); c.stroke(); }
    c.restore();
    for (let i = 0; i < 6; i++) { const an = e.ang + (hs(i + s0) * 2 - 1) * half, d = front * (0.6 + 0.4 * hs(i + 2)); c.fillStyle = 'rgba(215,225,215,' + 0.2 * a + ')'; c.beginPath(); c.arc(e.x + Math.cos(an) * d, e.y + Math.sin(an) * d, 8 + 10 * u, 0, PI2); c.fill(); }
  }

  // ---------------- EAU : vague ----------------
  function drawTide(c, e, time) {
    const s = cl(e.t / e.T), d = e.D * ease(s), post = e.t > e.T ? seg(e.t, e.T, e.T + 0.3) : 0, W = e.w * 1.15, ca = Math.cos(e.ang), sa = Math.sin(e.ang), sd = e.k * 7 + 3;
    const P = (x, y) => [e.x + ca * x - sa * y, e.y + sa * x + ca * y];   // repère de la vague -> écran
    const rise = back(seg(s, 0, 0.25)), H = (22 + 8 * e.k) * rise * (1 - post * 0.8), fadeAll = 1 - post * 0.7;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    // sillage mouillé derrière la vague
    const tail = Math.max(0, d - 190); let p0 = P(tail, -W * 0.5), p1 = P(d, -W), p2 = P(d, W), p3 = P(tail, W * 0.5);
    c.globalAlpha = 0.28 * fadeAll; c.fillStyle = '#1b5fbf'; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.lineTo(p3[0], p3[1]); c.closePath(); c.fill();
    // rides qui s'élargissent derrière
    for (let i = 1; i <= 3; i++) { const dd = d - 40 * i - 10 * Math.sin(time * 6 + i), ww = W * (1 - 0.1 * i); if (dd < 10) continue; c.globalAlpha = (0.55 - 0.13 * i) * fadeAll; c.strokeStyle = '#bfe9ff'; c.lineWidth = 2; c.beginPath(); for (let j = 0; j <= 10; j++) { const y = (j / 10 * 2 - 1) * ww, x = dd - 18 * (1 - (y / ww) ** 2) * 0 - Math.abs(y) * 0.28, q = P(x + 20 * (1 - (y / ww) ** 2), y); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke(); }
    // mur d'eau : la ligne de front (en arc) est extrudée vers le haut ; face dégradée du bleu profond à la crête claire
    const crest = y => d + 30 * (1 - (y / W) ** 2) * (0.85 + 0.15 * Math.sin(time * 7 + y * 0.2 + sd));
    const N = 26, base = [], top = [], back1 = [];
    for (let j = 0; j <= N; j++) { const y = (j / N * 2 - 1) * W, tw = Math.sin(time * 9 + j * 0.9 + sd) * 2.2, pt = P(crest(y), y), pb = P(Math.max(0, crest(y) - 64), y * 0.9); base.push([pt[0], pt[1]]); top.push([pt[0], pt[1] - H + tw]); back1.push([pb[0], pb[1] - H * 0.82]); }
    let y0 = 1e9, y1 = -1e9; for (const p of top) y0 = Math.min(y0, p[1]); for (const p of base) y1 = Math.max(y1, p[1]);
    // dessus de la vague (arrière de la crête), clair et translucide
    c.globalAlpha = 0.6 * fadeAll; c.fillStyle = '#7fd0ff'; c.beginPath(); top.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let j = N; j >= 0; j--) c.lineTo(back1[j][0], back1[j][1]); c.closePath(); c.fill();
    // face avant
    const gr = c.createLinearGradient(0, y0, 0, y1 + 2); gr.addColorStop(0, '#e8fbff'); gr.addColorStop(0.18, '#7fd3ff'); gr.addColorStop(0.55, '#2a86ea'); gr.addColorStop(1, '#0a3f9e');
    c.globalAlpha = 0.95 * fadeAll; c.fillStyle = gr; c.beginPath(); top.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let j = N; j >= 0; j--) c.lineTo(base[j][0], base[j][1]); c.closePath(); c.fill();
    // filets d'eau qui coulent sur la face, courbes et clairs
    c.lineWidth = 1.5; for (let k = 1; k < 12; k++) { const j = Math.round(k / 12 * N), a0 = base[j], a1 = top[j], wv = Math.sin(time * 5 + k * 2 + sd) * 3; c.globalAlpha = (0.22 + 0.2 * hs(k + sd)) * fadeAll; c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(a0[0], a0[1]); c.quadraticCurveTo((a0[0] + a1[0]) / 2 + wv, (a0[1] + a1[1]) / 2, a1[0], a1[1] + 3); c.stroke(); }
    // ombre au pied de la face : l'eau est sombre là où elle touche le sol
    c.globalAlpha = 0.35 * fadeAll; c.strokeStyle = '#06265f'; c.lineWidth = 5; c.beginPath(); base.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
    // crête d'écume : trait épais irrégulier + lèvres qui s'enroulent vers l'avant
    c.globalAlpha = fadeAll; c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); top.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
    c.lineWidth = 1.8; for (let j = 1; j < N; j += 2) { const p = top[j], rr = 5 + 4 * hs(j + sd), ph = time * 6 + j; c.beginPath(); c.arc(p[0] + ca * 4, p[1] + sa * 4 + 2, rr, ph, ph + 4.2); c.stroke(); }
    c.globalAlpha = 0.5 * fadeAll; c.lineWidth = 1.4; c.beginPath(); top.forEach((p, j) => j ? c.lineTo(p[0], p[1] + H * 0.22) : c.moveTo(p[0], p[1] + H * 0.22)); c.stroke();
    // écume accrochée au pied
    for (let j = 0; j <= N; j += 2) { const p = base[j], r = 4 + 3 * hs(j + sd + 5); c.globalAlpha = 0.55 * fadeAll; c.fillStyle = '#eaf9ff'; c.beginPath(); c.arc(p[0] + Math.sin(time * 4 + j) * 3, p[1] + 1, r, 0, PI2); c.fill(); }
    // mousse et gouttes projetées devant la crête, qui retombent en arc
    for (let i = 0; i < 22; i++) {
      const y = (hs(i + sd) * 2 - 1) * W, ph = (time * 1.5 + hs(i + 9 + sd)) % 1, pt = P(crest(y) + 4 + 34 * ph, y), up = Math.sin(ph * Math.PI) * (16 + 22 * hs(i + 3));
      c.globalAlpha = (1 - ph * 0.6) * fadeAll; c.fillStyle = i & 1 ? '#ffffff' : '#bfe9ff'; c.beginPath(); c.arc(pt[0], pt[1] - H * 0.6 - up, 1.6 + 1.8 * hs(i + 1) * (1 - ph * 0.5), 0, PI2); c.fill();
    }
    if (post > 0) {   // la vague retombe en gerbe d'écume
      for (let i = 0; i < 16; i++) { const y = (hs(i) * 2 - 1) * W, pt = P(d + 10 + 24 * post * hs(i + 4), y), up = Math.sin(post * Math.PI) * (26 + 30 * hs(i + 2)); c.globalAlpha = (1 - post) * 0.9; c.fillStyle = '#eaf9ff'; c.beginPath(); c.arc(pt[0], pt[1] - up, 2.4 + 2 * hs(i + 6), 0, PI2); c.fill(); }
      c.globalAlpha = 0.5 * (1 - post); c.strokeStyle = '#bfe9ff'; c.lineWidth = 3; const m = P(d, 0); ell(c, m[0], m[1], W * (0.4 + 0.9 * post), W * (0.4 + 0.9 * post) * SQ); c.stroke();
    }
    c.restore();
  }
  WB.drawTide = function (ctx, e, time) { drawTide(ctx, e, time); };

  WB.cineCrystal = crystal; WB.cineSnowflake = snowflake;
  WB.cineFx = function (c, e) {
    switch (e.type) {
      case 'cn_ice': case 'cn_flake': if (e.type === 'cn_flake') e.spikes = false; iceNova(c, e); return true;
      case 'cn_firecast': fireCast(c, e); return true;
      case 'cn_firehit': fireHit(c, e); return true;
      case 'cn_warn': boltWarn(c, e); return true;
      case 'cn_bolt': boltStrike(c, e); return true;
      case 'wave': if (e.col === '#d6f4ee') { gust(c, e, cl(e.t / e.life), Math.max(0, 1 - e.t / e.life), e.t); return true; } return false;
    }
    return false;
  };
})(window.WB);
